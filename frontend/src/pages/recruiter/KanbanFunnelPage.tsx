import React, { useState } from 'react';
import { ArrowRight, ArrowLeft, FileText } from 'lucide-react';
import axiosClient from '../../api/axiosClient';
import GenerateDocumentModal from '../../components/recruiter/GenerateDocumentModal';
import { useAppData } from '../../context/AppDataContext';
import { useToast } from '../../context/ToastContext';
import { CandidateProfileRow, KanbanStage } from '../../types';

const COLUMNS: KanbanStage[] = ['Postulados', 'Preselección', 'Entrevista', 'Oferta'];

const STAGE_TO_API: Record<KanbanStage, string> = {
  Postulados: 'postulado',
  Preselección: 'revision_cv',
  Entrevista: 'entrevista',
  Oferta: 'oferta',
};

const KanbanFunnelPage: React.FC = () => {
  const { candidates, moveCandidateStage } = useAppData();
  const toast = useToast();
  const [syncingId, setSyncingId] = useState<string | null>(null);
  const [docCandidate, setDocCandidate] = useState<CandidateProfileRow | null>(null);

  const handleMove = async (candidateId: string, candidateName: string, nextStage: KanbanStage) => {
    setSyncingId(candidateId);
    moveCandidateStage(candidateId, nextStage);

    try {
      await axiosClient.post('/external/webhooks/n8n/trigger', {
        evento: 'kanban_update',
        payload: {
          postulacionId: candidateId,
          candidato: candidateName,
          nuevaEtapa: STAGE_TO_API[nextStage],
        },
      });
      toast.success('Etapa sincronizada', `${candidateName} movido a ${nextStage} (notificado a n8n).`);
    } catch {
      toast.info('Etapa actualizada localmente', `${candidateName} movido a ${nextStage}.`);
    } finally {
      setSyncingId(null);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-extrabold text-nexa-slate">Embudo Kanban de Selección</h1>
        <p className="text-sm text-slate-500">
          Mueve candidatos entre las 4 columnas y dispara la notificación automática vía API / n8n.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-4">
        {COLUMNS.map((col, colIdx) => {
          const cards = candidates.filter((c) => c.etapa === col);
          return (
            <div
              key={col}
              className="flex flex-col rounded-2xl border border-indigo-100 bg-nexa-soft/50 p-3.5"
            >
              <div className="mb-3 flex items-center justify-between px-1">
                <h2 className="text-sm font-extrabold text-nexa-deep">{col}</h2>
                <span className="rounded-full bg-nexa-primary px-2.5 py-0.5 text-xs font-bold text-white">
                  {cards.length}
                </span>
              </div>

              <div className="flex-1 space-y-3">
                {cards.map((cand) => (
                  <div
                    key={cand.id}
                    className="rounded-xl border border-indigo-100 bg-white p-3.5 shadow-xs"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <p className="text-sm font-bold text-nexa-slate">{cand.nombre}</p>
                      <span className="rounded-md bg-emerald-100 px-2 py-0.5 text-[11px] font-extrabold text-emerald-700">
                        {cand.compatibilidadIa}%
                      </span>
                    </div>
                    <p className="mt-1 text-xs text-slate-500">{cand.vacanteTitulo}</p>

                    <div className="mt-3 flex items-center justify-between gap-2 border-t border-slate-100 pt-2.5">
                      <button
                        type="button"
                        disabled={colIdx === 0 || syncingId === cand.id}
                        onClick={() => handleMove(cand.id, cand.nombre, COLUMNS[colIdx - 1])}
                        className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-2 py-1 text-[11px] font-semibold text-slate-600 hover:bg-slate-50 disabled:opacity-35"
                      >
                        <ArrowLeft className="h-3 w-3" /> Atrás
                      </button>

                      <button
                        type="button"
                        disabled={colIdx === COLUMNS.length - 1 || syncingId === cand.id}
                        onClick={() => handleMove(cand.id, cand.nombre, COLUMNS[colIdx + 1])}
                        className="inline-flex items-center gap-1 rounded-lg bg-nexa-primary px-2.5 py-1 text-[11px] font-semibold text-white hover:bg-nexa-glow disabled:opacity-35"
                      >
                        Avanzar <ArrowRight className="h-3 w-3" />
                      </button>
                    </div>

                    {col === 'Oferta' && (
                      <button
                        type="button"
                        onClick={() => setDocCandidate(cand)}
                        className="mt-2.5 flex w-full items-center justify-center gap-1.5 rounded-lg border border-indigo-200 bg-nexa-soft px-2.5 py-1.5 text-[11px] font-bold text-nexa-primary transition-colors hover:bg-indigo-100"
                      >
                        <FileText className="h-3.5 w-3.5" />
                        Generar documento
                      </button>
                    )}
                  </div>
                ))}

                {cards.length === 0 && (
                  <div className="rounded-xl border border-dashed border-indigo-200 py-8 text-center text-xs text-slate-400">
                    Sin candidatos en {col}
                  </div>
                )}
              </div>
            </div>
          );
        })}
      </div>
      <GenerateDocumentModal
        candidate={docCandidate}
        initialType="oferta"
        onClose={() => setDocCandidate(null)}
      />
    </div>
  );
};

export default KanbanFunnelPage;
