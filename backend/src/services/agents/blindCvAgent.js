const fs = require('fs');
const path = require('path');
const PDFDocument = require('pdfkit');
const pdfParse = require('pdf-parse/lib/pdf-parse');
const { runAgent, maskPii } = require('../aiClient');
const { sanitizePdfText } = require('./documentAgent');
const { AppError } = require('../../middlewares/errorHandler');

const BLIND_CV_NOTICE = 'Versión anonimizada generada con IA; verifica antes de compartir';
const NAME_STOPWORDS = new Set(['de', 'del', 'la', 'las', 'los', 'el', 'y', 'san', 'santa']);

const normalizeForCompare = (value) =>
  String(value || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase();

const escapeRegex = (str) => str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

/**
 * Extrae texto de un PDF de CV en disco reutilizando `pdf-parse` + respaldo literal `Tj`
 * (mismo patrón que applicationController.js), restringido a backend/uploads/cv.
 */
const extractCvTextFromDisk = async (urlCvPdf) => {
  if (!urlCvPdf || typeof urlCvPdf !== 'string') return '';
  const uploadsRoot = path.resolve(__dirname, '../../../uploads/cv');
  const fileName = path.basename(urlCvPdf);
  const candidatePath = path.resolve(uploadsRoot, fileName);

  if (!candidatePath.startsWith(uploadsRoot) || !fs.existsSync(candidatePath)) {
    return '';
  }

  try {
    const pdfBuffer = fs.readFileSync(candidatePath);
    let rawText = '';
    try {
      const parsed = await pdfParse(pdfBuffer);
      rawText = String(parsed.text || '').replace(/\s+/g, ' ').trim();
    } catch (_) {
      rawText = '';
    }

    if (!rawText) {
      const matches = pdfBuffer.toString('latin1').match(/\(([^()]{2,})\)\s*Tj/g) || [];
      rawText = matches
        .map((m) => m.replace(/^\(|\)\s*Tj$/g, ''))
        .join(' ')
        .replace(/\s+/g, ' ')
        .trim();
    }
    return rawText;
  } catch (_) {
    return '';
  }
};

/**
 * Capa A (determinista): maskPii + expresiones regulares para URLs de redes,
 * correos, teléfonos, cédulas, direcciones físicas y datos directos del candidato.
 */
const anonymizeDeterministic = (rawText, candidatePii = {}) => {
  if (!rawText) return '';
  let text = maskPii(String(rawText));

  // URLs, redes sociales y handles
  text = text
    .replace(/\bhttps?:\/\/[^\s)]+/gi, '[URL_REDACTADA]')
    .replace(/\b(?:www\.)?(?:linkedin\.com|github\.com|gitlab\.com|instagram\.com|facebook\.com|twitter\.com|x\.com|behance\.net|dribbble\.com)\/[^\s,)]+/gi, '[RED_SOCIAL_REDACTADA]')
    .replace(/(^|\s)@[a-zA-Z0-9._-]{3,}/g, '$1[USUARIO_REDACTADO]');

  // Direcciones físicas frecuentes en Costa Rica
  text = text.replace(
    /\b(?:barrio|residencial|condominio|urbanizaci[oó]n|calle|avenida|av\.|distrito|cant[oó]n|provincia)\s+[A-Za-zÁÉÍÓÚÑáéíóúñ0-9\s.,#-]{3,50}/gi,
    '[DIRECCION_REDACTADA]'
  );
  text = text.replace(
    /\b\d+\s*(?:m|mts|metros)\s+(?:norte|sur|este|oeste)[^\n.;,]{0,40}/gi,
    '[DIRECCION_REDACTADA]'
  );

  // Eliminación directa de correo, teléfono y cédula reales si quedaran variantes
  if (candidatePii.correo) {
    text = text.replace(new RegExp(escapeRegex(candidatePii.correo), 'gi'), '[EMAIL_REDACTADO]');
  }
  if (candidatePii.telefono) {
    const digits = String(candidatePii.telefono).replace(/\D/g, '');
    if (digits.length >= 8) {
      const last8 = digits.slice(-8);
      text = text.replace(new RegExp(escapeRegex(candidatePii.telefono), 'gi'), '[TELEFONO_REDACTADO]');
      text = text.replace(new RegExp(`${last8.slice(0, 4)}[\\s-]?${last8.slice(4)}`, 'g'), '[TELEFONO_REDACTADO]');
    }
  }
  if (candidatePii.cedula) {
    text = text.replace(new RegExp(escapeRegex(candidatePii.cedula), 'gi'), '[CEDULA_REDACTADA]');
  }

  return text;
};

/**
 * Verificación obligatoria antes de responder: comprueba que el resultado final
 * no contenga nombre, apellidos, correo ni teléfono reales del candidato.
 */
const detectLeakedPii = (outputText, candidatePii = {}) => {
  const normalizedOutput = normalizeForCompare(outputText);
  const digitsOutput = String(outputText || '').replace(/\D/g, '');
  const leaks = [];

  if (candidatePii.correo) {
    const normEmail = normalizeForCompare(candidatePii.correo);
    if (normEmail && normalizedOutput.includes(normEmail)) {
      leaks.push('correo');
    }
  }

  if (candidatePii.telefono) {
    const phoneDigits = String(candidatePii.telefono).replace(/\D/g, '');
    const corePhone = phoneDigits.length >= 8 ? phoneDigits.slice(-8) : phoneDigits;
    if (corePhone.length >= 8 && digitsOutput.includes(corePhone)) {
      leaks.push('telefono');
    }
  }

  if (candidatePii.nombre) {
    const fullNameNorm = normalizeForCompare(candidatePii.nombre).trim();
    if (fullNameNorm && normalizedOutput.includes(fullNameNorm)) {
      leaks.push('nombre_completo');
    } else {
      const tokens = fullNameNorm
        .split(/\s+/)
        .filter((t) => t.length >= 3 && !NAME_STOPWORDS.has(t));
      for (const token of tokens) {
        const wordRegex = new RegExp(`\\b${escapeRegex(token)}\\b`, 'i');
        if (wordRegex.test(normalizedOutput)) {
          leaks.push('nombre_o_apellido');
          break;
        }
      }
    }
  }

  return Array.from(new Set(leaks));
};

/**
 * Genera el PDF del CV Ciego en memoria usando PDFKit (sin guardar en disco).
 */
const buildBlindCvPdfBuffer = ({ alias, vacanteTitulo, cvCiego }) =>
  new Promise((resolve, reject) => {
    const doc = new PDFDocument({
      size: 'LETTER',
      margins: { top: 52, bottom: 56, left: 52, right: 52 },
      info: {
        Title: `${alias} - CV Ciego`,
        Author: 'NexaFlow Costa Rica',
        Subject: 'CV Ciego anonimizado para evaluacion por merito',
      },
    });

    const chunks = [];
    doc.on('data', (c) => chunks.push(c));
    doc.on('end', () => resolve(Buffer.concat(chunks)));
    doc.on('error', reject);

    // Encabezado NexaFlow (#1E1B4B)
    doc.rect(0, 0, doc.page.width, 80).fill('#1E1B4B');
    doc
      .fillColor('#FFFFFF')
      .font('Helvetica-Bold')
      .fontSize(16)
      .text(sanitizePdfText(alias, 80), 52, 22);
    doc
      .fillColor('#C7D2FE')
      .font('Helvetica')
      .fontSize(10.5)
      .text(`Evaluación por Mérito · ${sanitizePdfText(vacanteTitulo, 140)}`, 52, 46);

    // Aviso obligatorio
    doc.rect(52, 94, doc.page.width - 104, 24).fill('#EEF2FF').stroke('#818CF8');
    doc
      .fillColor('#1E1B4B')
      .font('Helvetica-Bold')
      .fontSize(9.5)
      .text(BLIND_CV_NOTICE, 52, 102, { width: doc.page.width - 104, align: 'center' });

    doc.y = 134;

    const addSection = (title, itemsOrText) => {
      doc
        .fillColor('#4338CA')
        .font('Helvetica-Bold')
        .fontSize(11)
        .text(sanitizePdfText(title, 80));
      doc.moveDown(0.3);
      if (Array.isArray(itemsOrText)) {
        for (const item of itemsOrText) {
          doc
            .fillColor('#0F172A')
            .font('Helvetica')
            .fontSize(10)
            .text(`• ${sanitizePdfText(item, 400)}`, { indent: 8, lineGap: 2 });
        }
      } else {
        doc
          .fillColor('#0F172A')
          .font('Helvetica')
          .fontSize(10)
          .text(sanitizePdfText(itemsOrText, 1400), { lineGap: 2.5 });
      }
      doc.moveDown(0.8);
    };

    if (cvCiego.titular_profesional) {
      addSection('Perfil Profesional', cvCiego.titular_profesional);
    }
    if (cvCiego.resumen_merito) {
      addSection('Resumen Basado en Mérito', cvCiego.resumen_merito);
    }
    if (Array.isArray(cvCiego.habilidades) && cvCiego.habilidades.length > 0) {
      addSection('Habilidades Técnicas y Competencias', cvCiego.habilidades.join('  ·  '));
    }
    if (Array.isArray(cvCiego.experiencia) && cvCiego.experiencia.length > 0) {
      addSection('Experiencia Relevante', cvCiego.experiencia);
    }
    if (Array.isArray(cvCiego.educacion) && cvCiego.educacion.length > 0) {
      addSection('Educación y Certificaciones', cvCiego.educacion);
    }
    if (Array.isArray(cvCiego.logros) && cvCiego.logros.length > 0) {
      addSection('Logros Destacados', cvCiego.logros);
    }

    const footerY = doc.page.height - 42;
    doc
      .fillColor('#64748B')
      .font('Helvetica')
      .fontSize(8.5)
      .text(
        `${sanitizePdfText(alias, 60)}  ·  Ley N.º 8968 (Selección sin sesgo)  ·  ${BLIND_CV_NOTICE}`,
        52,
        footerY,
        { width: doc.page.width - 104, align: 'center' }
      );

    doc.end();
  });

/**
 * Agente 14: blindCvAgent
 * Genera una versión anonimizada (CV Ciego) en dos capas:
 * (a) Determinista (maskPii + regex de URLs/direcciones/PII)
 * (b) IA (elimina nombre, foto, edad, fecha nacimiento, género, estado civil y nacionalidad)
 * + Verificación obligatoria post-IA (responde 422 si se filtra algún dato real).
 */
const runBlindCvAgent = async ({ postulacion, usuarioId = null }) => {
  const alias = `Candidato #${postulacion.id_postulacion}`;

  const candidatePii = {
    nombre: postulacion.candidato_nombre || '',
    correo: postulacion.candidato_correo || '',
    telefono: postulacion.candidato_telefono || '',
    cedula: postulacion.candidato_cedula || '',
  };

  let habilidades = [];
  if (Array.isArray(postulacion.habilidades_json)) {
    habilidades = postulacion.habilidades_json;
  } else if (typeof postulacion.habilidades_json === 'string') {
    try {
      habilidades = JSON.parse(postulacion.habilidades_json);
    } catch (_) {
      habilidades = [];
    }
  }

  // Reutiliza la extracción de texto PDF existente + respaldo del perfil en BD
  const diskPdfText = await extractCvTextFromDisk(postulacion.url_cv_pdf);
  const rawCombinedCv = [
    postulacion.titular ? `Titular: ${postulacion.titular}` : '',
    postulacion.resumen ? `Resumen: ${postulacion.resumen}` : '',
    habilidades.length > 0 ? `Habilidades: ${habilidades.join(', ')}` : '',
    diskPdfText ? `Texto extraído del CV PDF:\n${diskPdfText}` : '',
  ]
    .filter(Boolean)
    .join('\n\n');

  if (!rawCombinedCv.trim()) {
    throw new AppError(
      'La postulación no tiene texto de CV ni resumen disponible para anonimizar.',
      400,
      'CV_CONTENT_EMPTY'
    );
  }

  // Capa A: anonimización determinista antes de invocar al modelo IA
  const deterministicCleanText = anonymizeDeterministic(rawCombinedCv, candidatePii);

  const systemPrompt = `Eres un especialista en selección sin sesgo y cumplimiento de la Ley N.º 8968 de Costa Rica para NexaFlow.
Recibirás un CV previamente pre-limpiado. Tu tarea es producir una versión 100% ANONIMIZADA ("CV Ciego") identificada únicamente como "${alias}".
Debes ELIMINAR por completo cualquier mención a:
- Nombre, apellidos, apodos o iniciales del candidato.
- Fotografía, edad, fecha de nacimiento, género, estado civil, nacionalidad o lugar de nacimiento.
- Correos electrónicos, teléfonos, cédulas, direcciones físicas o enlaces a redes sociales.
Debes CONSERVAR y estructurar únicamente el mérito profesional: experiencia, habilidades, educación y logros.
Devuelve ÚNICAMENTE JSON válido con esta estructura exacta:
{
  "titular_profesional": string,
  "resumen_merito": string,
  "experiencia": string[],
  "habilidades": string[],
  "educacion": string[],
  "logros": string[]
}`;

  const userPrompt = `Identificador anónimo: ${alias}
Vacante de referencia: ${postulacion.vacante_titulo || 'Puesto en evaluación'}
Contenido del CV pre-anonimizado:
${deterministicCleanText.slice(0, 6000)}`;

  // Capa B: anonimización semántica por IA (runAgent registra bitacora_agentes_ia como blindCvAgent sin contenido del CV)
  const agentRes = await runAgent({
    id_usuario: usuarioId,
    nombre_agente: 'blindCvAgent',
    proveedorPreferido: 'gemini',
    systemPrompt,
    userPrompt,
    promptResumenSeguro: `blindCvAgent: anonimización CV Ciego para ${alias} (postulación #${postulacion.id_postulacion})`,
    jsonMode: true,
    temperature: 0.2,
    inputPayload: {
      idPostulacion: postulacion.id_postulacion,
      alias,
      finalidad: 'seleccion_sin_sesgo',
    },
  });

  const out = agentRes?.resultado && typeof agentRes.resultado === 'object' ? agentRes.resultado : {};
  const cvCiego = {
    titular_profesional: String(out.titular_profesional || postulacion.titular || 'Perfil Profesional'),
    resumen_merito: String(out.resumen_merito || ''),
    experiencia: Array.isArray(out.experiencia) ? out.experiencia.map(String) : [],
    habilidades: Array.isArray(out.habilidades) && out.habilidades.length > 0
      ? out.habilidades.map(String)
      : habilidades.map(String),
    educacion: Array.isArray(out.educacion) ? out.educacion.map(String) : [],
    logros: Array.isArray(out.logros) ? out.logros.map(String) : [],
  };

  const textoPlano = [
    alias,
    cvCiego.titular_profesional,
    cvCiego.resumen_merito,
    ...cvCiego.experiencia,
    ...cvCiego.habilidades,
    ...cvCiego.educacion,
    ...cvCiego.logros,
  ]
    .filter(Boolean)
    .join('\n');

  // Verificación obligatoria post-IA contra datos reales de BD
  const leakedFields = detectLeakedPii(textoPlano, candidatePii);
  if (leakedFields.length > 0) {
    throw new AppError(
      'La verificación de anonimización detectó datos identificables del candidato en el resultado generado. El documento fue bloqueado por seguridad.',
      422,
      'BLIND_CV_PII_LEAK_DETECTED'
    );
  }

  const pdfBuffer = await buildBlindCvPdfBuffer({
    alias,
    vacanteTitulo: postulacion.vacante_titulo || 'Proceso de Selección',
    cvCiego,
  });

  return {
    alias,
    idPostulacion: postulacion.id_postulacion,
    aviso: BLIND_CV_NOTICE,
    cvCiego,
    textoPlano,
    pdfBuffer,
    fileName: `cv-ciego-candidato-${postulacion.id_postulacion}.pdf`,
    modelo: agentRes?.modelo || null,
    proveedor: agentRes?.proveedor || null,
    bitacoraId: agentRes?.bitacoraId || null,
  };
};

module.exports = {
  runBlindCvAgent,
  anonymizeDeterministic,
  detectLeakedPii,
  BLIND_CV_NOTICE,
};
