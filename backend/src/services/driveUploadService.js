const crypto = require('crypto');
const fs = require('fs');
const path = require('path');
const axios = require('axios');
const db = require('../config/db');
const env = require('../config/env');
const { AppError } = require('../middlewares/errorHandler');

const BANNERS_DIR = path.resolve(__dirname, '../../uploads/banners');

const base64UrlEncode = (input) =>
  Buffer.from(input)
    .toString('base64')
    .replace(/=/g, '')
    .replace(/\+/g, '-')
    .replace(/\//g, '_');

/**
 * Obtiene un access_token de Google OAuth2 usando Service Account JSON (RS256) sin dependencias externas.
 */
const getServiceAccountAccessToken = async (serviceAccount) => {
  const now = Math.floor(Date.now() / 1000);
  const header = base64UrlEncode(JSON.stringify({ alg: 'RS256', typ: 'JWT' }));
  const claimSet = base64UrlEncode(
    JSON.stringify({
      iss: serviceAccount.client_email,
      scope: 'https://www.googleapis.com/auth/drive.file',
      aud: 'https://oauth2.googleapis.com/token',
      exp: now + 3600,
      iat: now,
    })
  );

  const unsignedJwt = `${header}.${claimSet}`;
  const signer = crypto.createSign('RSA-SHA256');
  signer.update(unsignedJwt);
  const signature = signer
    .sign(serviceAccount.private_key, 'base64')
    .replace(/=/g, '')
    .replace(/\+/g, '-')
    .replace(/\//g, '_');

  const assertion = `${unsignedJwt}.${signature}`;
  const { data } = await axios.post(
    'https://oauth2.googleapis.com/token',
    new URLSearchParams({
      grant_type: 'urn:ietf:params:oauth:grant-type:jwt-bearer',
      assertion,
    }).toString(),
    {
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      timeout: 15000,
    }
  );

  if (!data?.access_token) {
    throw new Error('Google OAuth2 no devolvió access_token.');
  }
  return data.access_token;
};

/**
 * Sube un archivo PNG a Google Drive usando:
 * 1) GOOGLE_DRIVE_UPLOAD_WEBHOOK_URL (Google Apps Script Web App), o
 * 2) GOOGLE_DRIVE_SERVICE_ACCOUNT_JSON + GOOGLE_DRIVE_FOLDER_ID (Google Drive API v3).
 */
const uploadPngToGoogleDrive = async ({ fileName, buffer, folderId = '' }) => {
  const targetFolder = String(folderId || env.googleDrive?.folderId || '').trim();

  // Opción 1: Webhook de Google Apps Script (ideal para cuentas personales de Google Drive)
  const webhookUrl = String(env.googleDrive?.uploadWebhookUrl || '').trim();
  if (webhookUrl) {
    const { data } = await axios.post(
      webhookUrl,
      {
        fileName,
        mimeType: 'image/png',
        base64: buffer.toString('base64'),
        folderId: targetFolder || undefined,
      },
      {
        headers: { 'Content-Type': 'application/json' },
        timeout: 25000,
        maxRedirects: 5,
      }
    );

    const driveFileId = data?.fileId || data?.id || null;
    const driveUrl =
      data?.webViewLink ||
      data?.url ||
      (driveFileId ? `https://drive.google.com/file/d/${driveFileId}/view` : null);

    return {
      uploadedToDrive: Boolean(driveFileId || driveUrl),
      driveFileId,
      driveUrl,
      provider: 'google_apps_script',
    };
  }

  // Opción 2: Google Drive API v3 con Service Account
  const rawSa = String(env.googleDrive?.serviceAccountJson || '').trim();
  if (rawSa) {
    const serviceAccount = JSON.parse(rawSa);
    const accessToken = await getServiceAccountAccessToken(serviceAccount);

    const metadata = {
      name: fileName,
      mimeType: 'image/png',
      ...(targetFolder ? { parents: [targetFolder] } : {}),
    };

    const boundary = `nexaflow_boundary_${Date.now()}`;
    const part1 = Buffer.from(
      `--${boundary}\r\nContent-Type: application/json; charset=UTF-8\r\n\r\n${JSON.stringify(metadata)}\r\n--${boundary}\r\nContent-Type: image/png\r\n\r\n`,
      'utf8'
    );
    const part2 = Buffer.from(`\r\n--${boundary}--`, 'utf8');
    const multipartBody = Buffer.concat([part1, buffer, part2]);

    const { data } = await axios.post(
      'https://www.googleapis.com/upload/drive/v3/files?uploadType=multipart&fields=id,webViewLink',
      multipartBody,
      {
        headers: {
          Authorization: `Bearer ${accessToken}`,
          'Content-Type': `multipart/related; boundary=${boundary}`,
        },
        timeout: 25000,
      }
    );

    return {
      uploadedToDrive: Boolean(data?.id),
      driveFileId: data?.id || null,
      driveUrl: data?.webViewLink || (data?.id ? `https://drive.google.com/file/d/${data.id}/view` : null),
      provider: 'google_drive_v3',
    };
  }

  return {
    uploadedToDrive: false,
    driveFileId: null,
    driveUrl: null,
    provider: null,
  };
};

/**
 * Decodifica un PNG base64, lo guarda localmente, lo sube a Google Drive si está configurado
 * y registra la referencia en `documentos_rag` para que aparezca en el módulo Archivo.
 */
const saveBannerImage = async ({
  titulo,
  nombreArchivo = '',
  imagenBase64,
  copy = null,
  idEmpresa = null,
}) => {
  const cleanTitle = String(titulo || 'Banner NexaFlow').trim().slice(0, 140);
  const rawBase64 = String(imagenBase64 || '').replace(/^data:image\/png;base64,/i, '').trim();

  if (!rawBase64) {
    throw new AppError('La imagen PNG en base64 es obligatoria.', 400, 'BANNER_IMAGE_REQUIRED');
  }

  const buffer = Buffer.from(rawBase64, 'base64');
  if (buffer.length < 32 || buffer.length > 6 * 1024 * 1024) {
    throw new AppError('La imagen PNG excede el límite permitido (máx. 6 MB) o es inválida.', 400, 'INVALID_BANNER_IMAGE');
  }

  // Verificar firma mágica PNG (89 50 4E 47)
  if (buffer[0] !== 0x89 || buffer[1] !== 0x50 || buffer[2] !== 0x4e || buffer[3] !== 0x47) {
    throw new AppError('El archivo debe ser una imagen PNG válida.', 400, 'INVALID_PNG_SIGNATURE');
  }

  const safeSlug = (nombreArchivo || cleanTitle)
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-zA-Z0-9_-]+/g, '_')
    .replace(/^_+|_+$/g, '')
    .slice(0, 50);
  const finalFileName = `${safeSlug || 'NexaFlow_Banner'}_${Date.now()}.png`;

  // 1. Respaldo en disco del servidor (/uploads/banners)
  try {
    fs.mkdirSync(BANNERS_DIR, { recursive: true });
    fs.writeFileSync(path.join(BANNERS_DIR, finalFileName), buffer);
  } catch (_) {
    // No bloquear si el sistema de archivos es efímero
  }

  // 2. Subida a Google Drive (si está configurado webhook o Service Account)
  let driveResult = { uploadedToDrive: false, driveFileId: null, driveUrl: null, provider: null };
  let driveError = null;
  try {
    driveResult = await uploadPngToGoogleDrive({
      fileName: finalFileName,
      buffer,
    });
  } catch (err) {
    driveError = err.message || 'No se pudo subir a Google Drive.';
  }

  // 3. Registrar en `documentos_rag` para trazabilidad en el módulo Archivo
  const ragDocId = driveResult.driveFileId || `banner_${Date.now()}`;
  const ragDocName = `Banner: ${cleanTitle}`;
  const ragSummary = [
    `Banner social 1200x628 generado para la vacante: ${cleanTitle}`,
    `Archivo PNG: ${finalFileName}`,
    driveResult.driveUrl ? `Google Drive: ${driveResult.driveUrl}` : 'Almacenado en Archivo NexaFlow (pendiente vincular carpeta Google Drive)',
    copy?.headline ? `Titular: ${copy.headline}` : '',
    Array.isArray(copy?.bullets) && copy.bullets.length ? `Puntos clave: ${copy.bullets.join(' | ')}` : '',
  ]
    .filter(Boolean)
    .join('\n');

  try {
    await db.query(
      `INSERT INTO documentos_rag (id_empresa, drive_file_id, nombre_documento, categoria, contenido_fragmento, numero_fragmento)
       VALUES (?, ?, ?, 'general', ?, 1)`,
      [idEmpresa, ragDocId.slice(0, 180), ragDocName.slice(0, 200), ragSummary]
    );
  } catch (_) {
    // No bloquear la respuesta si falla el registro secundario en documentos_rag
  }

  return {
    guardadoEnDrive: driveResult.uploadedToDrive,
    driveFileId: driveResult.driveFileId,
    driveUrl: driveResult.driveUrl,
    archivoLocalUrl: `/uploads/banners/${finalFileName}`,
    nombreArchivo: finalFileName,
    titulo: cleanTitle,
    driveError,
  };
};

module.exports = {
  uploadPngToGoogleDrive,
  saveBannerImage,
};
