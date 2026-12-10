const PDFDocument = require('pdfkit');
const { runAgent } = require('../aiClient');
const { AppError } = require('../../middlewares/errorHandler');
const { getDocumentTemplate, VALID_DOCUMENT_TYPES } = require('../../templates/documents');

const DRAFT_WATERMARK_TEXT = 'BORRADOR — requiere revisión del reclutador';

/**
 * Escapa y sanea cualquier cadena de texto antes de insertarla en el PDF:
 * elimina caracteres de control, etiquetas HTML y caracteres Unicode bidireccionales inseguros.
 */
const sanitizePdfText = (value, maxLength = 1200) => {
  if (value === null || value === undefined) return '';
  return String(value)
    .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, '')
    .replace(/[\u202A-\u202E\u2066-\u2069]/g, '')
    .replace(/[<>]/g, '')
    .replace(/\r\n/g, '\n')
    .trim()
    .slice(0, maxLength);
};

const sanitizeFileSlug = (value) =>
  String(value || 'documento')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-zA-Z0-9_-]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .toLowerCase()
    .slice(0, 48) || 'documento';

const formatCostaRicaDate = (date = new Date()) =>
  date.toLocaleDateString('es-CR', {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  });

/**
 * Construye el PDF en memoria usando PDFKit (sin guardar archivos en disco).
 */
const buildDocumentPdfBuffer = ({
  tituloDocumento,
  empresaNombre,
  fechaEmision,
  bloqueFactual,
  cortesia,
}) =>
  new Promise((resolve, reject) => {
    const doc = new PDFDocument({
      size: 'LETTER',
      margins: { top: 56, bottom: 64, left: 56, right: 56 },
      info: {
        Title: sanitizePdfText(tituloDocumento, 120),
        Author: sanitizePdfText(empresaNombre, 120),
        Subject: DRAFT_WATERMARK_TEXT,
      },
    });

    const chunks = [];
    doc.on('data', (chunk) => chunks.push(chunk));
    doc.on('end', () => resolve(Buffer.concat(chunks)));
    doc.on('error', reject);

    const safeEmpresa = sanitizePdfText(empresaNombre, 160);
    const safeTitulo = sanitizePdfText(tituloDocumento, 160);
    const safeFecha = sanitizePdfText(fechaEmision, 80);

    // Encabezado corporativo NexaFlow (#1E1B4B)
    doc.rect(0, 0, doc.page.width, 86).fill('#1E1B4B');
    doc
      .fillColor('#FFFFFF')
      .font('Helvetica-Bold')
      .fontSize(16)
      .text(safeEmpresa, 56, 24, { width: doc.page.width - 112 });
    doc
      .fillColor('#C7D2FE')
      .font('Helvetica')
      .fontSize(11)
      .text(safeTitulo, 56, 48, { width: doc.page.width - 112 });

    // Banda visible de marca de borrador obligatoria
    doc.rect(56, 102, doc.page.width - 112, 26).fill('#FEF3C7').stroke('#F59E0B');
    doc
      .fillColor('#92400E')
      .font('Helvetica-Bold')
      .fontSize(10)
      .text(DRAFT_WATERMARK_TEXT, 56, 110, {
        width: doc.page.width - 112,
        align: 'center',
      });

    // Fecha de emisión
    doc
      .fillColor('#475569')
      .font('Helvetica')
      .fontSize(9.5)
      .text(`Costa Rica, ${safeFecha}`, 56, 142, { align: 'right', width: doc.page.width - 112 });

    doc.y = 166;

    // Saludo y párrafo principal (cortesía generada por IA)
    doc
      .fillColor('#0F172A')
      .font('Helvetica-Bold')
      .fontSize(11)
      .text(sanitizePdfText(cortesia.saludo, 240));
    doc.moveDown(0.7);

    doc
      .fillColor('#1E293B')
      .font('Helvetica')
      .fontSize(10.5)
      .text(sanitizePdfText(cortesia.parrafo_principal, 1200), {
        align: 'left',
        lineGap: 3,
      });
    doc.moveDown(1);

    // Bloque factual desde BD y condiciones validadas
    const boxStartY = doc.y;
    const rows = Array.isArray(bloqueFactual?.filas) ? bloqueFactual.filas : [];
    const boxHeight = 32 + rows.length * 19;

    doc
      .roundedRect(56, boxStartY, doc.page.width - 112, boxHeight, 6)
      .fill('#EEF2FF')
      .stroke('#C7D2FE');

    doc
      .fillColor('#1E1B4B')
      .font('Helvetica-Bold')
      .fontSize(10.5)
      .text(sanitizePdfText(bloqueFactual?.tituloSeccion || 'Resumen Factual', 120), 68, boxStartY + 10);

    let rowY = boxStartY + 28;
    for (const row of rows) {
      const etiqueta = sanitizePdfText(row.etiqueta, 80);
      const valor = sanitizePdfText(row.valor, 220);
      doc
        .fillColor('#334155')
        .font('Helvetica-Bold')
        .fontSize(9.5)
        .text(`${etiqueta}: `, 68, rowY, { continued: true, width: doc.page.width - 136 });
      doc.fillColor('#0F172A').font('Helvetica').text(valor);
      rowY += 19;
    }

    doc.y = boxStartY + boxHeight + 16;

    // Párrafo de cierre y despedida
    doc
      .fillColor('#1E293B')
      .font('Helvetica')
      .fontSize(10.5)
      .text(sanitizePdfText(cortesia.parrafo_cierre, 1000), {
        align: 'left',
        lineGap: 3,
      });
    doc.moveDown(1.2);

    doc
      .fillColor('#0F172A')
      .font('Helvetica-Bold')
      .fontSize(10.5)
      .text(sanitizePdfText(cortesia.despedida, 300), { lineGap: 2 });

    // Pie de página con empresa, fecha y marca de borrador
    const footerY = doc.page.height - 46;
    doc
      .moveTo(56, footerY - 8)
      .lineTo(doc.page.width - 56, footerY - 8)
      .strokeColor('#CBD5E1')
      .lineWidth(0.7)
      .stroke();
    doc
      .fillColor('#64748B')
      .font('Helvetica')
      .fontSize(8.5)
      .text(
        `${safeEmpresa}  ·  ${safeFecha}  ·  ${DRAFT_WATERMARK_TEXT}`,
        56,
        footerY,
        { width: doc.page.width - 112, align: 'center' }
      );

    doc.end();
  });

/**
 * Agente 13: documentAgent
 * Genera en memoria un borrador PDF (oferta laboral, carta de rechazo o carta de bienvenida)
 * combinando datos factuales de MySQL con texto de cortesía redactado por IA.
 */
const runDocumentAgent = async ({
  postulacion,
  tipo,
  condiciones = {},
  usuarioId = null,
}) => {
  const template = getDocumentTemplate(tipo);
  if (!template) {
    throw new AppError(
      `Tipo de documento inválido. Valores permitidos: ${VALID_DOCUMENT_TYPES.join(', ')}.`,
      400,
      'INVALID_DOCUMENT_TYPE'
    );
  }

  const safeCondiciones = condiciones && typeof condiciones === 'object' ? condiciones : {};

  // Validar campos obligatorios de condiciones sin inventar salarios ni fechas
  for (const campo of template.camposObligatoriosCondiciones) {
    const val = safeCondiciones[campo];
    if (val === undefined || val === null || String(val).trim() === '') {
      throw new AppError(
        `Falta un dato obligatorio para generar el documento (${tipo}): ${campo}.`,
        400,
        'MISSING_DOCUMENT_FIELD'
      );
    }
  }

  const datosBd = {
    idPostulacion: postulacion.id_postulacion,
    candidatoNombre: postulacion.candidato_nombre,
    vacanteTitulo: postulacion.vacante_titulo,
    vacanteModalidad: postulacion.vacante_modalidad,
    vacanteUbicacion: postulacion.vacante_ubicacion,
    empresaNombre: postulacion.empresa_nombre,
    empresaCedula: postulacion.empresa_cedula,
  };

  if (!datosBd.candidatoNombre || !datosBd.vacanteTitulo || !datosBd.empresaNombre) {
    throw new AppError(
      'Faltan datos factuales obligatorios en la base de datos (candidato, vacante o empresa).',
      400,
      'MISSING_FACTUAL_DATA'
    );
  }

  const systemPrompt = `Eres un redactor de Talento Humano para NexaFlow Costa Rica.
${template.instruccionesIa}
Devuelve ÚNICAMENTE un JSON válido con esta estructura exacta:
{
  "saludo": string,
  "parrafo_principal": string,
  "parrafo_cierre": string,
  "despedida": string
}`;

  // Solo enviamos contexto mínimo necesario; runAgent aplica maskPii() automáticamente
  const userPrompt = `Tipo de documento: ${template.tituloDocumento}
Empresa: ${datosBd.empresaNombre}
Puesto: ${datosBd.vacanteTitulo}
Modalidad: ${safeCondiciones.modalidad || datosBd.vacanteModalidad || 'Híbrido'}
Ubicación: ${datosBd.vacanteUbicacion || 'Costa Rica'}
Nombre de pila o referencia del destinatario: ${datosBd.candidatoNombre}`;

  const agentResponse = await runAgent({
    id_usuario: usuarioId,
    nombre_agente: 'documentAgent',
    proveedorPreferido: 'gemini',
    systemPrompt,
    userPrompt,
    jsonMode: true,
    temperature: 0.35,
    inputPayload: {
      idPostulacion: datosBd.idPostulacion,
      tipo,
      puesto: datosBd.vacanteTitulo,
      empresa: datosBd.empresaNombre,
    },
  });

  const fallback = template.fallbackCortesia({ datosBd });
  const raw = agentResponse?.resultado && typeof agentResponse.resultado === 'object'
    ? agentResponse.resultado
    : {};

  const cortesia = {
    saludo: raw.saludo || fallback.saludo,
    parrafo_principal: raw.parrafo_principal || fallback.parrafo_principal,
    parrafo_cierre: raw.parrafo_cierre || fallback.parrafo_cierre,
    despedida: raw.despedida || fallback.despedida,
  };

  const bloqueFactual = template.construirBloqueFactual({
    datosBd,
    condiciones: safeCondiciones,
  });

  const fechaEmision = formatCostaRicaDate(new Date());
  const pdfBuffer = await buildDocumentPdfBuffer({
    tituloDocumento: template.tituloDocumento,
    empresaNombre: datosBd.empresaNombre,
    fechaEmision,
    bloqueFactual,
    cortesia,
  });

  const fileName = `${template.filePrefix}-${datosBd.idPostulacion}-${sanitizeFileSlug(
    datosBd.candidatoNombre
  )}.pdf`;

  return {
    pdfBuffer,
    fileName,
    tipo,
    modelo: agentResponse?.modelo || null,
    proveedor: agentResponse?.proveedor || null,
    bitacoraId: agentResponse?.bitacoraId || null,
    marcaBorrador: DRAFT_WATERMARK_TEXT,
  };
};

module.exports = {
  runDocumentAgent,
  sanitizePdfText,
  DRAFT_WATERMARK_TEXT,
};
