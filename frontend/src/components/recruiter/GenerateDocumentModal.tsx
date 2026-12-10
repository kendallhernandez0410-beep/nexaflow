import React, { useEffect, useState } from 'react';
import { FileText, Loader2, X, Download, AlertCircle } from 'lucide-react';
import axiosClient from '../../api/axiosClient';
import { useToast } from '../../context/ToastContext';
import { CandidateProfileRow } from '../../types';

export type DocumentType = 'oferta' | 'rechazo' | 'bienvenida';

interface GenerateDocumentModalProps {
  candidate: CandidateProfileRow | null;
  initialType?: DocumentType;
  onClose: () => void;
}

const DOC_TYPE_OPTIONS: Array<{ value: DocumentType; label: string; desc: string }> = [
  {
    value: 'oferta',
    label: 'Oferta laboral',
    desc: 'Propuesta formal con salario, fecha de inicio, jornada y modalidad.',
  },
  {
    value: 'rechazo',
    label: 'Carta de rechazo',
    desc: 'Comunicación respetuosa de cierre de proceso conforme a la Ley N.º 8968.',
  },
  {
    value: 'bienvenida',
    label: 'Carta de bienvenida',
    desc: 'Mensaje formal de incorporación y bienvenida al equipo.',
  },
];

const parseBlobErrorMessage = async (error: unknown): Promise<string> => {
  const errObj = error as { response?: { data?: Blob | { mensaje?: string; error?: string } } };
  const data = errObj?.response?.data;
  if (data instanceof Blob) {
    try {
      const text = await data.text();
      const parsed = JSON.parse(text);
      return (
        parsed?.error?.message ||
        parsed?.mensaje ||
        parsed?.error ||
        'No se pudo generar el documento PDF.'
      );
    } catch {
      return 'No se pudo generar el documento PDF.';
    }
  }
  if (data && typeof data === 'object') {
    return data.mensaje || data.error || 'No se pudo generar el documento PDF.';
  }
  return 'Error de conexión al generar el documento PDF.';
};

const GenerateDocumentModal: React.FC<GenerateDocumentModalProps> = ({
  candidate,
  initialType = 'oferta',
  onClose,
}) => {
  const toast = useToast();
  const [tipo, setTipo] = useState<DocumentType>(initialType);
  const [salario, setSalario] = useState('');
  const [fechaInicio, setFechaInicio] = useState('');
  const [jornada, setJornada] = useState('Tiempo completo (Lunes a Viernes)');
  const [modalidad, setModalidad] = useState('Híbrido');
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    if (!candidate) return;
    setTipo(initialType);
    setErrorMsg(null);
  }, [candidate, initialType]);

  if (!candidate) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);

    const numericId = Number(candidate.id);
    if (!Number.isInteger(numericId) || numericId <= 0) {
      setErrorMsg('Esta postulación no tiene un identificador numérico válido en MySQL.');
      return;
    }

    if (tipo === 'oferta') {
      if (!salario.trim()) {
        setErrorMsg('El salario es obligatorio para generar la oferta laboral.');
        return;
      }
      if (!fechaInicio.trim()) {
        setErrorMsg('La fecha de inicio es obligatoria para generar la oferta laboral.');
        return;
      }
    }

    setLoading(true);
    try {
      const condiciones: Record<string, string> = {};
      if (salario.trim()) condiciones.salario = salario.trim();
      if (fechaInicio.trim()) condiciones.fechaInicio = fechaInicio.trim();
      if (jornada.trim()) condiciones.jornada = jornada.trim();
      if (modalidad.trim()) condiciones.modalidad = modalidad.trim();

      const response = await axiosClient.post(
        '/agents/generar-documento',
        {
          idPostulacion: numericId,
          tipo,
          condiciones,
        },
        { responseType: 'blob' }
      );

      const disposition = String(response.headers?.['content-disposition'] || '');
      const match = disposition.match(/filename="?([^"]+)"?/i);
      const fileName = match?.[1] || `${tipo}-${numericId}.pdf`;

      const pdfBlob = new Blob([response.data], { type: 'application/pdf' });
      const url = window.URL.createObjectURL(pdfBlob);
      const link = document.createElement('a');
      link.href = url;
      link.download = fileName;
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.URL.revokeObjectURL(url);

      toast.success(
        'Documento borrador generado',
        `Se descargó ${fileName} con marca de revisión del reclutador.`
      );
      onClose();
    } catch (err) {
      const msg = await parseBlobErrorMessage(err);
      setErrorMsg(msg);
      toast.error('Error al generar documento', msg);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-[60] flex items-center justify-center bg-nexa-deep/75 p-4 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-label={`Generar documento para ${candidate.nombre}`}
    >
      <div className="w-full max-w-lg overflow-hidden rounded-2xl border border-indigo-200 bg-white shadow-2xl">
        <div className="flex items-center justify-between bg-nexa-deep px-5 py-4 text-white">
          <div className="flex items-center gap-2.5">
            <FileText className="h-5 w-5 text-nexa-glow" />
            <div>
              <h3 className="text-sm font-extrabold">Generar documento PDF (IA)</h3>
              <p className="text-xs text-indigo-200">
                {candidate.nombre} · {candidate.vacanteTitulo}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-indigo-200 hover:bg-white/10 hover:text-white"
            aria-label="Cerrar generador de documentos"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4 p-5">
          {/* Menú de tipos */}
          <div>
            <label className="mb-1.5 block text-xs font-bold text-nexa-slate">
              Tipo de documento
            </label>
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
              {DOC_TYPE_OPTIONS.map((opt) => (
                <button
                  key={opt.value}
                  type="button"
                  onClick={() => {
                    setTipo(opt.value);
                    setErrorMsg(null);
                  }}
                  className={`rounded-xl border p-2.5 text-left transition-colors ${
                    tipo === opt.value
                      ? 'border-nexa-primary bg-nexa-soft text-nexa-primary'
                      : 'border-slate-200 bg-white text-slate-600 hover:border-indigo-200'
                  }`}
                >
                  <p className="text-xs font-bold">{opt.label}</p>
                </button>
              ))}
            </div>
            <p className="mt-1.5 text-[11px] text-slate-500">
              {DOC_TYPE_OPTIONS.find((o) => o.value === tipo)?.desc}
            </p>
          </div>

          {/* Formulario corto de condiciones */}
          {tipo !== 'rechazo' && (
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              {tipo === 'oferta' && (
                <div>
                  <label className="mb-1 block text-xs font-semibold text-nexa-slate">
                    Salario ofrecido <span className="text-rose-600">*</span>
                  </label>
                  <input
                    type="text"
                    required
                    value={salario}
                    onChange={(e) => setSalario(e.target.value)}
                    placeholder="Ej. ₡1,950,000 mensuales"
                    className="input-field text-xs"
                  />
                </div>
              )}

              <div>
                <label className="mb-1 block text-xs font-semibold text-nexa-slate">
                  Fecha de inicio {tipo === 'oferta' && <span className="text-rose-600">*</span>}
                </label>
                <input
                  type="date"
                  required={tipo === 'oferta'}
                  value={fechaInicio}
                  onChange={(e) => setFechaInicio(e.target.value)}
                  className="input-field text-xs"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold text-nexa-slate">Jornada</label>
                <input
                  type="text"
                  value={jornada}
                  onChange={(e) => setJornada(e.target.value)}
                  placeholder="Ej. Tiempo completo (L-V)"
                  className="input-field text-xs"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold text-nexa-slate">Modalidad</label>
                <select
                  value={modalidad}
                  onChange={(e) => setModalidad(e.target.value)}
                  className="input-field text-xs"
                >
                  <option value="Híbrido">Híbrido</option>
                  <option value="Remoto">Remoto</option>
                  <option value="Presencial">Presencial</option>
                </select>
              </div>
            </div>
          )}

          <div className="rounded-xl border border-amber-200 bg-amber-50/80 px-3 py-2 text-[11px] text-amber-900">
            El PDF incluirá la marca <strong>BORRADOR — requiere revisión del reclutador</strong> y
            se descargará directamente sin almacenarse en el servidor.
          </div>

          {errorMsg && (
            <div className="flex items-start gap-2 rounded-xl border border-rose-200 bg-rose-50 p-3 text-xs text-rose-700">
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
              <span>{errorMsg}</span>
            </div>
          )}

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              disabled={loading}
              onClick={onClose}
              className="btn-secondary text-xs"
            >
              Cancelar
            </button>
            <button type="submit" disabled={loading} className="btn-primary text-xs">
              {loading ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" /> Generando PDF...
                </>
              ) : (
                <>
                  <Download className="h-4 w-4" /> Descargar PDF borrador
                </>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default GenerateDocumentModal;
