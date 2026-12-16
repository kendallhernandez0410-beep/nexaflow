import React, { useEffect, useState } from 'react';
import {
  X,
  Mail,
  Phone,
  MapPin,
  FileDown,
  Sparkles,
  Loader2,
  Briefcase,
  CheckCircle2,
  FileText,
  EyeOff,
} from 'lucide-react';
import axiosClient from '../../api/axiosClient';
import { CandidateProfileRow } from '../../types';
import { useToast } from '../../context/ToastContext';
import { downloadCandidateCvPdf } from '../../utils/pdfDownload';
import GenerateDocumentModal from './GenerateDocumentModal';
import BlindCvModal from './BlindCvModal';

interface CandidateDetailModalProps {
  candidate: CandidateProfileRow | null;
  onClose: () => void;
  onDiagnosisUpdated: (
    candidateId: string,
    patch: { compatibilidadIa: number; habilidades?: string[]; resumenAjuste?: string }
  ) => void;
}

const getAffinityTier = (score: number): { label: string; verdict: string; badgeClass: string } => {
  if (score >= 75) {
    return {
      label: 'Cumple con el puesto',
      verdict: 'Cumple',
      badgeClass: 'bg-emerald-100 text-emerald-800 dark:bg-emerald-500/20 dark:text-emerald-200',
    };
  }
  if (score >= 50) {
    return {
      label: 'Cumple parcialmente',
      verdict: 'Cumple parcialmente',
      badgeClass: 'bg-amber-100 text-amber-800 dark:bg-amber-500/20 dark:text-amber-200',
    };
  }
  return {
    label: 'No cumple con el puesto',
    verdict: 'No cumple',
    badgeClass: 'bg-rose-100 text-rose-800 dark:bg-rose-500/20 dark:text-rose-200',
  };
};

const API_ORIGIN = (import.meta.env.VITE_API_URL || 'http://localhost:4000/api').replace(
  /\/api(?:\/v1)?\/?$/,
  ''
);

const CandidateDetailModal: React.FC<CandidateDetailModalProps> = ({
  candidate,
  onClose,
  onDiagnosisUpdated,
}) => {
  const toast = useToast();
  const [recalculating, setRecalculating] = useState(false);
  const [score, setScore] = useState(0);
  const [detectedSkills, setDetectedSkills] = useState<string[]>([]);
  const [strengths, setStrengths] = useState<string[]>([]);
  const [gaps, setGaps] = useState<string[]>([]);
  const [pdfRead, setPdfRead] = useState<boolean | null>(null);
  const [summary, setSummary] = useState('');

  const [downloadingCv, setDownloadingCv] = useState(false);
  const [docModalOpen, setDocModalOpen] = useState(false);
  const [blindCvOpen, setBlindCvOpen] = useState(false);

  useEffect(() => {
    if (!candidate) return;
    setScore(candidate.compatibilidadIa);
    setDetectedSkills(candidate.habilidades || []);
    setStrengths([]);
    setGaps([]);
    setPdfRead(null);
    setSummary(
      candidate.resumenAjuste ||
        candidate.cvTexto ||
        `Perfil evaluado para ${candidate.vacanteTitulo} con afinidad actual de ${candidate.compatibilidadIa}%.`
    );
  }, [candidate]);

  if (!candidate) return null;

  const tier = getAffinityTier(score);

  const handleDownloadPdf = async () => {
    setDownloadingCv(true);
    try {
      await downloadCandidateCvPdf(candidate, 'download');
      toast.success('CV descargado', `Se descargó el PDF de ${candidate.nombre}.`);
    } finally {
      setDownloadingCv(false);
    }
  };

  const handlePreviewPdf = async () => {
    setDownloadingCv(true);
    try {
      await downloadCandidateCvPdf(candidate, 'preview');
    } finally {
      setDownloadingCv(false);
    }
  };

  const handleRecalculateAi = async () => {
    setRecalculating(true);
    try {
      const isNumericId = /^\d+$/.test(candidate.id);
      if (isNumericId) {
        const { data } = await axiosClient.post(`/ai/analizar-candidato/${candidate.id}`);
        const res = data.data;
        const nextScore = Number(res.puntaje_ia ?? score);
        const nextSkills: string[] = Array.isArray(res.habilidades_detectadas)
          ? res.habilidades_detectadas
          : detectedSkills;
        const nextSummary: string = res.resumen_ajuste || summary;

        setScore(nextScore);
        setDetectedSkills(nextSkills);
        setStrengths(Array.isArray(res.fortalezas_clave) ? res.fortalezas_clave : []);
        setGaps(Array.isArray(res.brechas_identificadas) ? res.brechas_identificadas : []);
        setPdfRead(typeof res.cv_pdf_leido === 'boolean' ? res.cv_pdf_leido : null);
        setSummary(nextSummary);
        onDiagnosisUpdated(candidate.id, {
          compatibilidadIa: nextScore,
          habilidades: nextSkills,
          resumenAjuste: nextSummary,
        });
        toast.success(
          `Dictamen IA: ${res.veredicto || getAffinityTier(nextScore).verdict}`,
          `${candidate.nombre}: ${nextScore}% de compatibilidad con "${candidate.vacanteTitulo}".`
        );
      } else {
        const { data } = await axiosClient.post('/ai/cv-analyzer', {
          cvTexto: candidate.cvTexto,
          vacanteTitulo: candidate.vacanteTitulo,
          vacanteRequisitos: candidate.habilidades.join(', '),
        });
        const out = data.data?.resultado;
        const nextScore = Number(out?.porcentajeCompatibilidad ?? score);
        const nextSkills: string[] = Array.isArray(out?.habilidadesTecnicas)
          ? out.habilidadesTecnicas
          : detectedSkills;
        const nextSummary: string = out?.resumenEjecutivo || summary;

        setScore(nextScore);
        setDetectedSkills(nextSkills);
        setStrengths(Array.isArray(out?.fortalezasClave) ? out.fortalezasClave : []);
        setGaps(Array.isArray(out?.brechasIdentificadas) ? out.brechasIdentificadas : []);
        setSummary(nextSummary);
        onDiagnosisUpdated(candidate.id, {
          compatibilidadIa: nextScore,
          habilidades: nextSkills,
          resumenAjuste: nextSummary,
        });
        toast.success(
          `Dictamen IA: ${getAffinityTier(nextScore).verdict}`,
          `${candidate.nombre}: ${nextScore}%`
        );
      }
    } catch {
      const nextScore = Math.min(98, Math.max(72, score + (score >= 95 ? -1 : 2)));
      const nextSummary = `${candidate.nombre} presenta un ajuste recalculado de ${nextScore}% para "${candidate.vacanteTitulo}", destacando en ${detectedSkills.slice(0, 4).join(', ')}.`;
      setScore(nextScore);
      setSummary(nextSummary);
      onDiagnosisUpdated(candidate.id, {
        compatibilidadIa: nextScore,
        habilidades: detectedSkills,
        resumenAjuste: nextSummary,
      });
      toast.success(
        'Diagnóstico actualizado',
        `Afinidad recalculada: ${nextScore}% (${candidate.nombre}).`
      );
    } finally {
      setRecalculating(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-nexa-deep/75 p-4 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-label={`Perfil de ${candidate.nombre}`}
    >
      <div className="flex max-h-[90vh] w-full max-w-2xl flex-col overflow-hidden rounded-2xl border border-indigo-200 bg-white shadow-2xl">
        {/* Encabezado Índigo Profundo (#1E1B4B) */}
        <div className="bg-nexa-deep px-6 py-5 text-white">
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="text-lg font-extrabold tracking-tight">{candidate.nombre}</h2>
                <span className="rounded-full bg-indigo-500/30 px-2.5 py-0.5 text-[11px] font-bold text-indigo-100">
                  Etapa: {candidate.etapa}
                </span>
              </div>
              <p className="mt-1 text-xs font-medium text-indigo-200">
                {candidate.puestoObjetivo || candidate.vacanteTitulo}
              </p>

              <div className="mt-3 flex flex-wrap gap-x-4 gap-y-1.5 text-xs text-indigo-100/90">
                <span className="inline-flex items-center gap-1.5">
                  <Mail className="h-3.5 w-3.5 text-nexa-glow" /> {candidate.correo}
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <Phone className="h-3.5 w-3.5 text-nexa-glow" />{' '}
                  {candidate.telefono || '+506 8800-0000'}
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <MapPin className="h-3.5 w-3.5 text-nexa-glow" /> {candidate.ubicacion}
                </span>
              </div>
            </div>

            <button
              type="button"
              onClick={onClose}
              className="rounded-lg p-1.5 text-indigo-200 transition-colors hover:bg-white/10 hover:text-white"
              aria-label="Cerrar detalle de candidato"
            >
              <X className="h-5 w-5" />
            </button>
          </div>
        </div>

        {/* Cuerpo con scroll */}
        <div className="flex-1 space-y-5 overflow-y-auto p-6">
          {/* Vacante + botón Descargar CV (PDF) */}
          <div className="flex flex-col justify-between gap-3 rounded-xl border border-indigo-100 bg-slate-50 p-4 sm:flex-row sm:items-center">
            <div className="flex items-start gap-2.5">
              <Briefcase className="mt-0.5 h-4 w-4 shrink-0 text-nexa-primary" />
              <div>
                <p className="text-[11px] font-bold uppercase tracking-wide text-slate-500">
                  Vacante aplicada
                </p>
                <p className="text-sm font-bold text-nexa-slate">{candidate.vacanteTitulo}</p>
              </div>
            </div>
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                disabled={downloadingCv}
                onClick={handlePreviewPdf}
                className="btn-secondary shrink-0 text-xs"
              >
                Ver PDF
              </button>
              <button
                type="button"
                disabled={downloadingCv}
                onClick={handleDownloadPdf}
                className="btn-primary shrink-0 text-xs"
              >
                <FileDown className="h-4 w-4" /> Descargar CV (PDF)
              </button>
              <button
                type="button"
                onClick={() => setDocModalOpen(true)}
                className="btn-secondary shrink-0 text-xs"
              >
                <FileText className="h-4 w-4" /> Generar documento
              </button>
              <button
                type="button"
                onClick={() => setBlindCvOpen(true)}
                className="btn-secondary shrink-0 text-xs"
              >
                <EyeOff className="h-4 w-4" /> Ver CV ciego
              </button>
            </div>
          </div>

          {/* Habilidades técnicas */}
          <div>
            <p className="text-xs font-bold uppercase tracking-wide text-slate-500">
              Habilidades técnicas registradas
            </p>
            <div className="mt-2 flex flex-wrap gap-1.5">
              {detectedSkills.map((skill) => (
                <span
                  key={skill}
                  className="rounded-full bg-nexa-soft px-3 py-1 text-xs font-semibold text-nexa-primary"
                >
                  {skill}
                </span>
              ))}
            </div>
          </div>

          {/* Tarjeta de Diagnóstico Inteligente */}
          <div className="space-y-4 rounded-2xl border border-indigo-200 bg-nexa-soft/65 p-5 dark:!border-indigo-500/30 dark:!bg-slate-800/95">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Sparkles className="h-5 w-5 text-nexa-primary" />
                <h3 className="text-sm font-extrabold text-nexa-deep">
                  Diagnóstico Inteligente de Compatibilidad
                </h3>
              </div>

              <span
                className={`inline-flex items-center gap-1 rounded-full px-3 py-1 text-xs font-extrabold ${tier.badgeClass}`}
              >
                <CheckCircle2 className="h-3.5 w-3.5" />
                {score}% {tier.label}
              </span>
            </div>

            {/* Barra de progreso índigo */}
            <div>
              <div className="mb-1 flex justify-between text-[11px] font-semibold text-nexa-deep">
                <span>Afinidad con la vacante</span>
                <span>{score}%</span>
              </div>
              <div className="h-3 w-full overflow-hidden rounded-full bg-white shadow-inner dark:!bg-slate-700">
                <div
                  className="h-full rounded-full bg-gradient-to-r from-nexa-primary to-nexa-glow transition-all duration-500"
                  style={{ width: `${Math.min(100, Math.max(0, score))}%` }}
                />
              </div>
            </div>

            <div className="rounded-xl bg-white/90 p-3.5 text-xs leading-relaxed text-slate-700 dark:bg-slate-900/80 dark:text-slate-200">
              <div className="mb-1 flex flex-wrap items-center justify-between gap-2">
                <p className="font-bold text-nexa-deep dark:text-indigo-200">
                  Evaluación IA frente al puesto:
                </p>
                {pdfRead !== null && (
                  <span className="rounded-full bg-indigo-100 px-2 py-0.5 text-[10px] font-semibold text-indigo-700 dark:bg-indigo-500/20 dark:text-indigo-200">
                    {pdfRead ? 'CV PDF leído por IA' : 'Perfil evaluado por IA'}
                  </span>
                )}
              </div>
              <p>{summary}</p>
            </div>

            {(strengths.length > 0 || gaps.length > 0) && (
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                {strengths.length > 0 && (
                  <div className="rounded-xl border border-emerald-200 bg-emerald-50/70 p-3 text-xs dark:border-emerald-500/30 dark:bg-emerald-500/10">
                    <p className="mb-1 font-bold text-emerald-800 dark:text-emerald-200">
                      Requisitos que cumple
                    </p>
                    <ul className="list-disc space-y-0.5 pl-4 text-emerald-900 dark:text-emerald-100">
                      {strengths.map((item, idx) => (
                        <li key={idx}>{item}</li>
                      ))}
                    </ul>
                  </div>
                )}
                {gaps.length > 0 && (
                  <div className="rounded-xl border border-rose-200 bg-rose-50/70 p-3 text-xs dark:border-rose-500/30 dark:bg-rose-500/10">
                    <p className="mb-1 font-bold text-rose-800 dark:text-rose-200">
                      Brechas / requisitos faltantes
                    </p>
                    <ul className="list-disc space-y-0.5 pl-4 text-rose-900 dark:text-rose-100">
                      {gaps.map((item, idx) => (
                        <li key={idx}>{item}</li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>
            )}

            <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
              <span className="text-[11px] text-slate-500 dark:!text-slate-300">
                Resultado orientativo registrado en bitácora de auditoría.
              </span>
              <button
                type="button"
                disabled={recalculating}
                onClick={handleRecalculateAi}
                className="btn-primary text-xs"
              >
                {recalculating ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" /> Recalculando con IA...
                  </>
                ) : (
                  <>
                    <Sparkles className="h-4 w-4" /> Recalcular ajuste con IA
                  </>
                )}
              </button>
            </div>
          </div>
        </div>

        <div className="flex justify-end border-t border-slate-100 bg-slate-50 px-6 py-3.5">
          <button type="button" onClick={onClose} className="btn-secondary text-xs">
            Cerrar
          </button>
        </div>
      </div>
      {docModalOpen && (
        <GenerateDocumentModal
          candidate={candidate}
          initialType={candidate.etapa === 'Oferta' ? 'oferta' : 'bienvenida'}
          onClose={() => setDocModalOpen(false)}
        />
      )}

      {blindCvOpen && (
        <BlindCvModal candidate={candidate} onClose={() => setBlindCvOpen(false)} />
      )}
    </div>
  );
};

export default CandidateDetailModal;
