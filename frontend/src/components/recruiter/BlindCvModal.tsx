import React, { useEffect, useState } from 'react';
import { EyeOff, Download, Loader2, ShieldAlert, X, AlertCircle, CheckCircle2 } from 'lucide-react';
import axiosClient from '../../api/axiosClient';
import { useToast } from '../../context/ToastContext';
import { CandidateProfileRow } from '../../types';

interface BlindCvPayload {
  alias: string;
  idPostulacion: number;
  aviso: string;
  cvCiego: {
    titular_profesional: string;
    resumen_merito: string;
    experiencia: string[];
    habilidades: string[];
    educacion: string[];
    logros: string[];
  };
  fileName: string;
  pdfBase64: string;
  modelo?: string | null;
}

interface BlindCvModalProps {
  candidate: CandidateProfileRow | null;
  onClose: () => void;
}

const DEFAULT_NOTICE = 'Versión anonimizada generada con IA; verifica antes de compartir';

const BlindCvModal: React.FC<BlindCvModalProps> = ({ candidate, onClose }) => {
  const toast = useToast();
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [blindData, setBlindData] = useState<BlindCvPayload | null>(null);

  useEffect(() => {
    if (!candidate) return;
    const numericId = Number(candidate.id);
    if (!Number.isInteger(numericId) || numericId <= 0) {
      setErrorMsg('Esta postulación no tiene un identificador numérico válido en MySQL.');
      return;
    }

    let active = true;
    const fetchBlindCv = async () => {
      setLoading(true);
      setErrorMsg(null);
      setBlindData(null);
      try {
        const { data } = await axiosClient.post(`/agents/cv-ciego/${numericId}`);
        if (active && data?.ok && data.data) {
          setBlindData(data.data as BlindCvPayload);
        }
      } catch (err: unknown) {
        const errObj = err as {
          response?: { data?: { error?: { message?: string }; mensaje?: string } };
        };
        const msg =
          errObj?.response?.data?.error?.message ||
          errObj?.response?.data?.mensaje ||
          'No se pudo generar el CV ciego en este momento.';
        if (active) {
          setErrorMsg(msg);
          toast.error('CV ciego no disponible', msg);
        }
      } finally {
        if (active) setLoading(false);
      }
    };

    fetchBlindCv();
    return () => {
      active = false;
    };
  }, [candidate, toast]);

  if (!candidate) return null;

  const handleDownloadPdf = () => {
    if (!blindData?.pdfBase64) return;
    const binary = window.atob(blindData.pdfBase64);
    const bytes = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i += 1) {
      bytes[i] = binary.charCodeAt(i);
    }
    const blob = new Blob([bytes], { type: 'application/pdf' });
    const url = window.URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = blindData.fileName || `cv-ciego-candidato-${blindData.idPostulacion}.pdf`;
    document.body.appendChild(link);
    link.click();
    link.remove();
    window.URL.revokeObjectURL(url);
    toast.success('PDF anonimizado descargado', `${blindData.alias} listo para evaluación por mérito.`);
  };

  return (
    <div
      className="fixed inset-0 z-[60] flex items-center justify-center bg-nexa-deep/75 p-4 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-label="Panel de lectura de CV ciego"
    >
      <div className="flex max-h-[90vh] w-full max-w-2xl flex-col overflow-hidden rounded-2xl border border-indigo-200 bg-white shadow-2xl">
        {/* Header */}
        <div className="flex items-center justify-between bg-nexa-deep px-5 py-4 text-white">
          <div className="flex items-center gap-2.5">
            <EyeOff className="h-5 w-5 text-nexa-glow" />
            <div>
              <h3 className="text-sm font-extrabold">
                {blindData?.alias || `Candidato #${candidate.id}`} — CV Ciego (Evaluación por Mérito)
              </h3>
              <p className="text-xs text-indigo-200">
                Selección sin sesgo · Cumplimiento Ley N.º 8968
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-indigo-200 hover:bg-white/10 hover:text-white"
            aria-label="Cerrar CV ciego"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Aviso obligatorio */}
        <div className="flex items-center gap-2 border-b border-amber-200 bg-amber-50 px-5 py-2.5 text-xs font-semibold text-amber-900">
          <ShieldAlert className="h-4 w-4 shrink-0 text-amber-600" />
          <span>{blindData?.aviso || DEFAULT_NOTICE}</span>
        </div>

        {/* Panel de lectura */}
        <div className="flex-1 space-y-4 overflow-y-auto p-5">
          {loading && (
            <div className="flex flex-col items-center justify-center gap-2 py-12 text-slate-500">
              <Loader2 className="h-6 w-6 animate-spin text-nexa-primary" />
              <p className="text-xs font-semibold">
                Anonimizando CV en dos capas y verificando ausencia de PII...
              </p>
            </div>
          )}

          {errorMsg && !loading && (
            <div className="flex items-start gap-2.5 rounded-xl border border-rose-200 bg-rose-50 p-4 text-xs text-rose-700">
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
              <span>{errorMsg}</span>
            </div>
          )}

          {blindData && !loading && (
            <div className="space-y-4">
              <div className="rounded-xl border border-indigo-100 bg-nexa-soft/60 p-4">
                <p className="text-[11px] font-bold uppercase tracking-wide text-nexa-primary">
                  {blindData.alias}
                </p>
                <h4 className="mt-1 text-base font-extrabold text-nexa-slate">
                  {blindData.cvCiego.titular_profesional}
                </h4>
                {blindData.cvCiego.resumen_merito && (
                  <p className="mt-2 text-xs leading-relaxed text-slate-700">
                    {blindData.cvCiego.resumen_merito}
                  </p>
                )}
              </div>

              {blindData.cvCiego.habilidades.length > 0 && (
                <div>
                  <h5 className="text-xs font-bold uppercase tracking-wide text-slate-500">
                    Habilidades técnicas y competencias
                  </h5>
                  <div className="mt-2 flex flex-wrap gap-1.5">
                    {blindData.cvCiego.habilidades.map((skill) => (
                      <span
                        key={skill}
                        className="rounded-full bg-nexa-soft px-3 py-1 text-xs font-semibold text-nexa-primary"
                      >
                        {skill}
                      </span>
                    ))}
                  </div>
                </div>
              )}

              {blindData.cvCiego.experiencia.length > 0 && (
                <div>
                  <h5 className="text-xs font-bold uppercase tracking-wide text-slate-500">
                    Experiencia relevante
                  </h5>
                  <ul className="mt-2 space-y-1.5 text-xs text-slate-700">
                    {blindData.cvCiego.experiencia.map((item, idx) => (
                      <li key={idx} className="flex items-start gap-2">
                        <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-nexa-primary" />
                        <span>{item}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              {blindData.cvCiego.educacion.length > 0 && (
                <div>
                  <h5 className="text-xs font-bold uppercase tracking-wide text-slate-500">
                    Educación y certificaciones
                  </h5>
                  <ul className="mt-2 list-disc space-y-1 pl-5 text-xs text-slate-700">
                    {blindData.cvCiego.educacion.map((item, idx) => (
                      <li key={idx}>{item}</li>
                    ))}
                  </ul>
                </div>
              )}

              {blindData.cvCiego.logros.length > 0 && (
                <div>
                  <h5 className="text-xs font-bold uppercase tracking-wide text-slate-500">
                    Logros destacados
                  </h5>
                  <ul className="mt-2 list-disc space-y-1 pl-5 text-xs text-slate-700">
                    {blindData.cvCiego.logros.map((item, idx) => (
                      <li key={idx}>{item}</li>
                    ))}
                  </ul>
                </div>
              )}
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="flex items-center justify-between gap-2 border-t border-slate-100 bg-slate-50 px-5 py-3.5">
          <span className="text-[11px] text-slate-500">
            No almacenado en disco ni BD · Auditoría Ley N.º 8968 registrada
          </span>
          <div className="flex items-center gap-2">
            <button type="button" onClick={onClose} className="btn-secondary text-xs">
              Cerrar
            </button>
            <button
              type="button"
              disabled={!blindData || loading}
              onClick={handleDownloadPdf}
              className="btn-primary text-xs"
            >
              <Download className="h-4 w-4" /> Descargar PDF ciego
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default BlindCvModal;
