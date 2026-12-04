/**
 * Generador minimalista de documentos PDF 1.4 100% válidos para Chrome/Edge/Adobe Reader
 * (sin dependencias externas, con offsets XRef exactos en bytes).
 */
const sanitizePdfText = (value) =>
  String(value || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^\x20-\x7E]/g, ' ')
    .replace(/\\/g, '\\\\')
    .replace(/\(/g, '\\(')
    .replace(/\)/g, '\\)');

const wrapLine = (text, maxChars = 78) => {
  const words = String(text || '').split(/\s+/).filter(Boolean);
  const lines = [];
  let current = '';
  for (const word of words) {
    if ((current + ' ' + word).trim().length > maxChars) {
      if (current) lines.push(current);
      current = word;
    } else {
      current = current ? `${current} ${word}` : word;
    }
  }
  if (current) lines.push(current);
  return lines.length > 0 ? lines : [''];
};

const buildCandidateCvPdf = ({
  nombre,
  titular = '',
  correo = '',
  telefono = '',
  ubicacion = 'Costa Rica',
  vacante = '',
  puntajeIa = null,
  habilidades = [],
  resumen = '',
}) => {
  const contentLines = [
    { text: 'NEXAFLOW COSTA RICA - CURRICULUM VITAE', size: 15, bold: true },
    { text: nombre || 'Candidato', size: 13, bold: true },
    { text: titular || 'Profesional en Tecnologia', size: 11, bold: false },
    {
      text: `${ubicacion} | ${correo}${telefono ? ` | ${telefono}` : ''}`,
      size: 10,
      bold: false,
    },
    { text: '--------------------------------------------------------------------------', size: 10, bold: false },
  ];

  if (vacante) {
    contentLines.push({
      text: `Vacante aplicada: ${vacante}${puntajeIa !== null && puntajeIa !== undefined ? ` (Ajuste IA: ${puntajeIa}%)` : ''}`,
      size: 10,
      bold: true,
    });
  }

  const skillList = Array.isArray(habilidades) ? habilidades.join(', ') : String(habilidades || '');
  if (skillList) {
    contentLines.push({ text: 'Habilidades Tecnicas:', size: 11, bold: true });
    for (const wrapped of wrapLine(skillList, 80)) {
      contentLines.push({ text: wrapped, size: 10, bold: false });
    }
  }

  if (resumen) {
    contentLines.push({ text: 'Resumen Profesional:', size: 11, bold: true });
    for (const wrapped of wrapLine(resumen, 80)) {
      contentLines.push({ text: wrapped, size: 10, bold: false });
    }
  }

  contentLines.push({ text: ' ', size: 10, bold: false });
  contentLines.push({
    text: 'Documento gestionado bajo la Ley N. 8968 de Proteccion de Datos Personales (Costa Rica).',
    size: 9,
    bold: false,
  });

  const ops = ['BT'];
  let y = 745;
  for (const line of contentLines) {
    if (y < 60) break;
    const font = line.bold ? '/F2' : '/F1';
    ops.push(`${font} ${line.size} Tf`);
    ops.push(`1 0 0 1 50 ${y} Tm`);
    ops.push(`(${sanitizePdfText(line.text)}) Tj`);
    y -= line.size + 8;
  }
  ops.push('ET');

  const streamContent = ops.join('\n');
  const streamBytes = Buffer.byteLength(streamContent, 'latin1');

  const objects = [
    '1 0 obj\n<< /Type /Catalog /Pages 2 0 R >>\nendobj\n',
    '2 0 obj\n<< /Type /Pages /Kids [3 0 R] /Count 1 >>\nendobj\n',
    '3 0 obj\n<< /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] /Contents 4 0 R /Resources << /Font << /F1 5 0 R /F2 6 0 R >> >> >>\nendobj\n',
    `4 0 obj\n<< /Length ${streamBytes} >>\nstream\n${streamContent}\nendstream\nendobj\n`,
    '5 0 obj\n<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>\nendobj\n',
    '6 0 obj\n<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold /Encoding /WinAnsiEncoding >>\nendobj\n',
  ];

  const chunks = [];
  const offsets = [0];
  let currentOffset = 0;

  const pushChunk = (str) => {
    const buf = Buffer.from(str, 'latin1');
    chunks.push(buf);
    currentOffset += buf.length;
  };

  pushChunk('%PDF-1.4\n%\xE2\xE3\xCF\xD3\n');

  for (const obj of objects) {
    offsets.push(currentOffset);
    pushChunk(obj);
  }

  const xrefOffset = currentOffset;
  pushChunk(`xref\n0 ${objects.length + 1}\n`);
  pushChunk('0000000000 65535 f \n');
  for (let i = 1; i < offsets.length; i += 1) {
    pushChunk(`${String(offsets[i]).padStart(10, '0')} 00000 n \n`);
  }

  pushChunk(
    `trailer\n<< /Size ${objects.length + 1} /Root 1 0 R >>\nstartxref\n${xrefOffset}\n%%EOF\n`
  );

  return Buffer.concat(chunks);
};

module.exports = { buildCandidateCvPdf };
