import axiosClient from '../api/axiosClient';
import { CandidateProfileRow } from '../types';

const sanitizePdfText = (value: string): string =>
  value
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^\x20-\x7E]/g, ' ')
    .replace(/\\/g, '\\\\')
    .replace(/\(/g, '\\(')
    .replace(/\)/g, '\\)');

/**
 * Genera un PDF 1.4 válido en el navegador como respaldo si el backend no responde,
 * evitando que Chrome muestre "Se ha producido un error al cargar el documento PDF".
 */
export const buildFallbackPdfBlob = (lines: string[]): Blob => {
  const ops: string[] = ['BT'];
  let y = 745;
  lines.forEach((line, idx) => {
    if (y < 60) return;
    const size = idx === 0 ? 15 : idx === 1 ? 13 : 10;
    ops.push(`/F1 ${size} Tf`);
    ops.push(`1 0 0 1 50 ${y} Tm`);
    ops.push(`(${sanitizePdfText(line)}) Tj`);
    y -= size + 9;
  });
  ops.push('ET');

  const stream = ops.join('\n');
  const objects = [
    '1 0 obj\n<< /Type /Catalog /Pages 2 0 R >>\nendobj\n',
    '2 0 obj\n<< /Type /Pages /Kids [3 0 R] /Count 1 >>\nendobj\n',
    '3 0 obj\n<< /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] /Contents 4 0 R /Resources << /Font << /F1 5 0 R >> >> >>\nendobj\n',
    `4 0 obj\n<< /Length ${stream.length} >>\nstream\n${stream}\nendstream\nendobj\n`,
    '5 0 obj\n<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>\nendobj\n',
  ];

  let pdf = '%PDF-1.4\n';
  const offsets: number[] = [0];
  for (const obj of objects) {
    offsets.push(pdf.length);
    pdf += obj;
  }
  const xrefOffset = pdf.length;
  pdf += `xref\n0 ${objects.length + 1}\n0000000000 65535 f \n`;
  for (let i = 1; i < offsets.length; i += 1) {
    pdf += `${String(offsets[i]).padStart(10, '0')} 00000 n \n`;
  }
  pdf += `trailer\n<< /Size ${objects.length + 1} /Root 1 0 R >>\nstartxref\n${xrefOffset}\n%%EOF\n`;

  return new Blob([pdf], { type: 'application/pdf' });
};

export const downloadCandidateCvPdf = async (
  candidate: CandidateProfileRow,
  mode: 'download' | 'preview' = 'download'
): Promise<void> => {
  const safeFile = `CV_${candidate.nombre
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-zA-Z0-9]+/g, '_')}.pdf`;

  let pdfBlob: Blob | null = null;

  if (/^\d+$/.test(candidate.id)) {
    try {
      const response = await axiosClient.get(`/candidatos/${candidate.id}/cv`, {
        params: { download: mode === 'download' ? '1' : '0' },
        responseType: 'blob',
      });
      if (response.data && response.data.size > 100) {
        pdfBlob = new Blob([response.data], { type: 'application/pdf' });
      }
    } catch {
      pdfBlob = null;
    }
  }

  if (!pdfBlob) {
    pdfBlob = buildFallbackPdfBlob([
      'NEXAFLOW COSTA RICA - CURRICULUM VITAE',
      candidate.nombre,
      candidate.puestoObjetivo || candidate.vacanteTitulo,
      `${candidate.ubicacion} | ${candidate.correo}${candidate.telefono ? ` | ${candidate.telefono}` : ''}`,
      `Vacante aplicada: ${candidate.vacanteTitulo} (Ajuste IA: ${candidate.compatibilidadIa}%)`,
      `Habilidades: ${candidate.habilidades.join(', ')}`,
      `Resumen: ${(candidate.cvTexto || '').slice(0, 95)}`,
      'Cumplimiento Ley N. 8968 de Costa Rica.',
    ]);
  }

  const objectUrl = URL.createObjectURL(pdfBlob);
  if (mode === 'preview') {
    window.open(objectUrl, '_blank', 'noopener,noreferrer');
  } else {
    const link = document.createElement('a');
    link.href = objectUrl;
    link.download = safeFile;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  }
  window.setTimeout(() => URL.revokeObjectURL(objectUrl), 60000);
};
