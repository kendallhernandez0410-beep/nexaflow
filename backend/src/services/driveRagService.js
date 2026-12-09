const axios = require('axios');
const pdfParse = require('pdf-parse');
const db = require('../config/db');
const env = require('../config/env');
const { AppError } = require('../middlewares/errorHandler');

const VALID_CATEGORIES = ['entrevistas', 'politicas_empresa', 'legal_cr', 'general'];

/**
 * Extrae el fileId de una URL de Google Docs / Google Drive o devuelve el ID directo.
 */
const extractDriveFileId = (driveUrlOId) => {
  const raw = String(driveUrlOId || '').trim();
  if (!raw) return null;

  // https://docs.google.com/document/d/<ID>/... o https://drive.google.com/file/d/<ID>/...
  const pathMatch = raw.match(/\/(?:document|file|spreadsheets|presentation)\/d\/([a-zA-Z0-9_-]{8,})/);
  if (pathMatch) return pathMatch[1];

  // ?id=<ID> o &id=<ID>
  const queryMatch = raw.match(/[?&]id=([a-zA-Z0-9_-]{8,})/);
  if (queryMatch) return queryMatch[1];

  // ID directo
  if (/^[a-zA-Z0-9_-]{8,120}$/.test(raw)) return raw;

  return null;
};

/**
 * Divide un texto limpio en fragmentos de ~600 caracteres con solapamiento de 100 caracteres.
 */
const splitIntoChunks = (rawText, chunkSize = 600, overlap = 100) => {
  const cleaned = String(rawText || '')
    .replace(/\r\n/g, '\n')
    .replace(/[ \t]+/g, ' ')
    .replace(/\n{3,}/g, '\n\n')
    .trim();

  if (!cleaned) return [];
  if (cleaned.length <= chunkSize) return [cleaned];

  const step = Math.max(100, chunkSize - overlap);
  const chunks = [];
  let start = 0;

  while (start < cleaned.length) {
    let end = Math.min(start + chunkSize, cleaned.length);

    // Intentar cortar en un espacio o salto de línea cercano para no partir palabras
    if (end < cleaned.length) {
      const lastSpace = cleaned.lastIndexOf(' ', end);
      if (lastSpace > start + Math.floor(chunkSize * 0.6)) {
        end = lastSpace;
      }
    }

    const slice = cleaned.slice(start, end).trim();
    if (slice) chunks.push(slice);

    if (end >= cleaned.length) break;
    start = Math.max(start + step, end - overlap);
  }

  return chunks;
};

const looksLikeHtmlLoginWall = (text, contentType = '') => {
  const ct = String(contentType || '').toLowerCase();
  if (ct.includes('text/html')) return true;
  const sample = String(text || '').slice(0, 400).toLowerCase();
  return sample.includes('<!doctype html') || sample.includes('<html') || sample.includes('accounts.google.com');
};

const extractTextFromResponse = async (response) => {
  const contentType = String(response.headers?.['content-type'] || '').toLowerCase();
  const buffer = Buffer.isBuffer(response.data) ? response.data : Buffer.from(response.data || '');

  // Detectar PDF por header o firma mágica %PDF
  const isPdf =
    contentType.includes('application/pdf') ||
    buffer.slice(0, 4).toString('utf8') === '%PDF';

  if (isPdf) {
    const parsed = await pdfParse(buffer);
    return String(parsed.text || '').trim();
  }

  const text = buffer.toString('utf8').trim();
  if (looksLikeHtmlLoginWall(text, contentType)) {
    return null;
  }
  return text;
};

/**
 * Descarga un documento desde Google Docs / Drive (público o usando GOOGLE_DRIVE_API_KEY).
 */
const downloadDriveDocument = async (fileId) => {
  const attempts = [
    `https://docs.google.com/document/d/${encodeURIComponent(fileId)}/export?format=txt`,
    `https://drive.google.com/uc?export=download&id=${encodeURIComponent(fileId)}`,
  ];

  if (env.googleDrive?.apiKey) {
    const key = encodeURIComponent(env.googleDrive.apiKey);
    attempts.push(
      `https://www.googleapis.com/drive/v3/files/${encodeURIComponent(fileId)}/export?mimeType=text/plain&key=${key}`,
      `https://www.googleapis.com/drive/v3/files/${encodeURIComponent(fileId)}?alt=media&key=${key}`
    );
  }

  let lastError = null;
  for (const url of attempts) {
    try {
      const response = await axios.get(url, {
        responseType: 'arraybuffer',
        timeout: 12000,
        maxRedirects: 5,
        validateStatus: (status) => status >= 200 && status < 300,
      });

      const extracted = await extractTextFromResponse(response);
      if (extracted && extracted.length >= 20) {
        return extracted;
      }
    } catch (err) {
      lastError = err;
    }
  }

  return { error: lastError ? lastError.message : 'Documento privado o inaccesible sin permisos públicos.' };
};

/**
 * Sincroniza un documento de Google Drive hacia MySQL (`documentos_rag`).
 */
const sincronizarDocumentoDrive = async ({
  driveUrlOId,
  nombreDocumento,
  categoria = 'entrevistas',
  textoManualFallback = '',
  idEmpresa = null,
}) => {
  const fileId = extractDriveFileId(driveUrlOId);
  if (!fileId) {
    throw new AppError(
      'URL o ID de Google Drive inválido. Pega un enlace de Google Docs/Drive o un fileId válido.',
      400,
      'INVALID_DRIVE_FILE_ID'
    );
  }

  const cleanName = String(nombreDocumento || '').trim() || `Documento Drive (${fileId.slice(0, 8)})`;
  const normalizedCat = VALID_CATEGORIES.includes(categoria) ? categoria : 'entrevistas';
  const normalizedEmpresa = idEmpresa ? Number(idEmpresa) : null;

  let contenidoTexto = null;
  let origenDescarga = 'google_drive';

  const downloaded = await downloadDriveDocument(fileId);
  if (typeof downloaded === 'string' && downloaded.trim().length > 0) {
    contenidoTexto = downloaded;
  } else if (String(textoManualFallback || '').trim().length >= 20) {
    contenidoTexto = String(textoManualFallback).trim();
    origenDescarga = 'texto_manual_fallback';
  } else {
    throw new AppError(
      `No se pudo descargar el documento desde Google Drive (${downloaded?.error || 'archivo privado'}). Asegúrate de compartirlo como "Cualquier persona con el enlace (Lector)", configurar GOOGLE_DRIVE_API_KEY o pegar el texto en el campo de respaldo manual.`,
      422,
      'DRIVE_DOWNLOAD_FAILED'
    );
  }

  const chunks = splitIntoChunks(contenidoTexto, 600, 100);
  if (chunks.length === 0) {
    throw new AppError('El documento no contiene texto indexable.', 422, 'EMPTY_RAG_DOCUMENT');
  }

  await db.withTransaction(async (client) => {
    if (normalizedEmpresa) {
      await client.query(
        'DELETE FROM documentos_rag WHERE drive_file_id = ? AND id_empresa = ?',
        [fileId, normalizedEmpresa]
      );
    } else {
      await client.query(
        'DELETE FROM documentos_rag WHERE drive_file_id = ? AND id_empresa IS NULL',
        [fileId]
      );
    }

    for (let i = 0; i < chunks.length; i += 1) {
      await client.query(
        `
        INSERT INTO documentos_rag (id_empresa, drive_file_id, nombre_documento, categoria, numero_chunk, contenido)
        VALUES (?, ?, ?, ?, ?, ?)
        `,
        [normalizedEmpresa, fileId, cleanName, normalizedCat, i + 1, chunks[i]]
      );
    }
  });

  return {
    drive_file_id: fileId,
    id_empresa: normalizedEmpresa,
    nombre_documento: cleanName,
    categoria: normalizedCat,
    fragmentos_indexados: chunks.length,
    caracteres_totales: contenidoTexto.length,
    origen: origenDescarga,
    fecha_sincronizacion: new Date().toISOString(),
  };
};

/**
 * Busca los fragmentos más relevantes en `documentos_rag` usando FULLTEXT
 * con aislamiento multi-empresa: `(id_empresa = ? OR id_empresa IS NULL)`.
 */
const buscarContextoRAG = async (consulta, categoria = null, limite = 4, idEmpresa = null) => {
  const cleanQuery = String(consulta || '').trim();
  const safeLimit = Math.min(Math.max(Number(limite) || 4, 1), 10);
  const validCat = categoria && VALID_CATEGORIES.includes(categoria) ? categoria : null;
  const normalizedEmpresa = idEmpresa ? Number(idEmpresa) : null;

  const tenantClause = normalizedEmpresa
    ? '(id_empresa = ? OR id_empresa IS NULL)'
    : 'id_empresa IS NULL';
  const tenantParams = normalizedEmpresa ? [normalizedEmpresa] : [];

  let rows = [];

  if (cleanQuery.length >= 3) {
    try {
      const sql = validCat
        ? `
          SELECT id_fragmento, id_empresa, drive_file_id, nombre_documento, categoria, numero_chunk, contenido,
                 MATCH(contenido, nombre_documento) AGAINST(? IN NATURAL LANGUAGE MODE) AS relevancia
          FROM documentos_rag
          WHERE ${tenantClause}
            AND categoria = ?
            AND MATCH(contenido, nombre_documento) AGAINST(? IN NATURAL LANGUAGE MODE)
          ORDER BY relevancia DESC, numero_chunk ASC
          LIMIT ${safeLimit}
        `
        : `
          SELECT id_fragmento, id_empresa, drive_file_id, nombre_documento, categoria, numero_chunk, contenido,
                 MATCH(contenido, nombre_documento) AGAINST(? IN NATURAL LANGUAGE MODE) AS relevancia
          FROM documentos_rag
          WHERE ${tenantClause}
            AND MATCH(contenido, nombre_documento) AGAINST(? IN NATURAL LANGUAGE MODE)
          ORDER BY relevancia DESC, numero_chunk ASC
          LIMIT ${safeLimit}
        `;
      const params = validCat
        ? [cleanQuery, ...tenantParams, validCat, cleanQuery]
        : [cleanQuery, ...tenantParams, cleanQuery];
      const res = await db.query(sql, params);
      rows = res.rows || [];
    } catch (_) {
      rows = [];
    }
  }

  // Fallback a LIKE si la consulta es corta o FULLTEXT no devolvió coincidencias
  if (rows.length === 0) {
    const keyword = cleanQuery.split(/\s+/).find((w) => w.length >= 3) || cleanQuery;
    if (keyword) {
      const likePattern = `%${keyword}%`;
      const sql = validCat
        ? `
          SELECT id_fragmento, id_empresa, drive_file_id, nombre_documento, categoria, numero_chunk, contenido
          FROM documentos_rag
          WHERE ${tenantClause}
            AND categoria = ?
            AND (contenido LIKE ? OR nombre_documento LIKE ?)
          ORDER BY fecha_sincronizacion DESC, numero_chunk ASC
          LIMIT ${safeLimit}
        `
        : `
          SELECT id_fragmento, id_empresa, drive_file_id, nombre_documento, categoria, numero_chunk, contenido
          FROM documentos_rag
          WHERE ${tenantClause}
            AND (contenido LIKE ? OR nombre_documento LIKE ?)
          ORDER BY fecha_sincronizacion DESC, numero_chunk ASC
          LIMIT ${safeLimit}
        `;
      const params = validCat
        ? [...tenantParams, validCat, likePattern, likePattern]
        : [...tenantParams, likePattern, likePattern];
      const res = await db.query(sql, params);
      rows = res.rows || [];
    }
  }

  // Si aún no hay coincidencias pero existen documentos en la categoría, traer los primeros fragmentos base
  if (rows.length === 0 && validCat) {
    const res = await db.query(
      `
      SELECT id_fragmento, id_empresa, drive_file_id, nombre_documento, categoria, numero_chunk, contenido
      FROM documentos_rag
      WHERE ${tenantClause}
        AND categoria = ?
      ORDER BY fecha_sincronizacion DESC, numero_chunk ASC
      LIMIT ${safeLimit}
      `,
      [...tenantParams, validCat]
    );
    rows = res.rows || [];
  }

  const fuentes = Array.from(new Set(rows.map((r) => r.nombre_documento)));
  const contextoTexto =
    rows.length > 0
      ? rows
          .map(
            (r) =>
              `[Fuente: ${r.nombre_documento} | Fragmento #${r.numero_chunk}]\n${r.contenido}`
          )
          .join('\n\n')
      : '';

  return {
    contextoTexto,
    fragmentos: rows,
    fuentes,
  };
};

const listarDocumentosRAG = async ({ idEmpresa = null, isAdmin = false } = {}) => {
  const scopeByCompany = Boolean(!isAdmin && idEmpresa);
  const whereClause = scopeByCompany ? 'WHERE (id_empresa = ? OR id_empresa IS NULL)' : '';
  const params = scopeByCompany ? [Number(idEmpresa)] : [];
  const { rows } = await db.query(
    `
    SELECT
      drive_file_id,
      MAX(id_empresa) AS id_empresa,
      MAX(nombre_documento) AS nombre_documento,
      MAX(categoria) AS categoria,
      COUNT(*) AS total_fragmentos,
      MAX(fecha_sincronizacion) AS fecha_sincronizacion
    FROM documentos_rag
    ${whereClause}
    GROUP BY drive_file_id
    ORDER BY fecha_sincronizacion DESC
    `,
    params
  );
  return rows;
};

const eliminarDocumentoRAG = async (driveFileId) => {
  const { rows } = await db.query('DELETE FROM documentos_rag WHERE drive_file_id = ?', [
    driveFileId,
  ]);
  return Boolean(rows && rows.affectedRows > 0);
};

// ---------------- MEMORIA PERSISTENTE DE ENTREVISTAS ----------------
const obtenerHistorialEntrevista = async (usuarioId, limite = 10) => {
  if (!usuarioId) return [];
  const safeLimit = Math.min(Math.max(Number(limite) || 10, 1), 30);
  const { rows } = await db.query(
    `
    SELECT id_mensaje, rol, contenido, id_vacante, fecha
    FROM historial_entrevistas_ia
    WHERE id_usuario = ?
    ORDER BY fecha DESC, id_mensaje DESC
    LIMIT ${safeLimit}
    `,
    [usuarioId]
  );
  return rows.reverse();
};

const guardarTurnoEntrevista = async ({
  usuarioId,
  idVacante = null,
  mensajeUsuario = null,
  respuestaIa = null,
}) => {
  if (!usuarioId) return;
  if (mensajeUsuario && String(mensajeUsuario).trim()) {
    await db.query(
      `INSERT INTO historial_entrevistas_ia (id_usuario, id_vacante, rol, contenido)
       VALUES (?, ?, 'user', ?)`,
      [usuarioId, idVacante || null, String(mensajeUsuario).trim()]
    );
  }
  if (respuestaIa && String(respuestaIa).trim()) {
    await db.query(
      `INSERT INTO historial_entrevistas_ia (id_usuario, id_vacante, rol, contenido)
       VALUES (?, ?, 'assistant', ?)`,
      [usuarioId, idVacante || null, String(respuestaIa).trim()]
    );
  }
};

module.exports = {
  VALID_CATEGORIES,
  extractDriveFileId,
  splitIntoChunks,
  downloadDriveDocument,
  sincronizarDocumentoDrive,
  buscarContextoRAG,
  listarDocumentosRAG,
  eliminarDocumentoRAG,
  obtenerHistorialEntrevista,
  guardarTurnoEntrevista,
};
