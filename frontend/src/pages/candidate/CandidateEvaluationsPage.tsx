import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ClipboardCheck, PlayCircle, CheckCircle2, X, Award } from 'lucide-react';
import EmptyState from '../../components/ui/EmptyState';
import { useAppData } from '../../context/AppDataContext';
import { useToast } from '../../context/ToastContext';
import { TechEvaluation } from '../../types';

const CandidateEvaluationsPage: React.FC = () => {
  const navigate = useNavigate();
  const { evaluations, completeEvaluation } = useAppData();
  const toast = useToast();

  const [activeEval, setActiveEval] = useState<TechEvaluation | null>(null);
  const [answers, setAnswers] = useState<Record<number, 'A' | 'B' | 'C' | 'D'>>({});
  const [submittedScore, setSubmittedScore] = useState<number | null>(null);

  const openQuiz = (ev: TechEvaluation) => {
    setActiveEval(ev);
    setAnswers({});
    setSubmittedScore(null);
  };

  const handleSubmitQuiz = () => {
    if (!activeEval) return;
    const total = activeEval.preguntas.length;
    const correct = activeEval.preguntas.filter(
      (q) => answers[q.id] === q.respuestaCorrecta
    ).length;
    const score = Math.round((correct / Math.max(1, total)) * 100);
    setSubmittedScore(score);
    completeEvaluation(activeEval.id, score);
    toast.success('Evaluación enviada', `Tu calificación fue de ${score}%.`);
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-extrabold text-nexa-slate">Evaluaciones Técnicas</h1>
        <p className="text-sm text-slate-500">
          Completa tus pruebas técnicas asignadas y consulta tu calificación inmediata.
        </p>
      </div>

      {evaluations.length === 0 ? (
        <EmptyState
          icon={<ClipboardCheck className="h-6 w-6" />}
          title="No tienes evaluaciones técnicas pendientes"
          description="Cuando avances en tus procesos, aquí aparecerán tus pruebas técnicas asignadas para resolver y obtener calificación inmediata."
          actionLabel="Practicar con Coach IA"
          onAction={() => navigate('/ayuda')}
        />
      ) : (
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        {evaluations.map((ev) => (
          <div key={ev.id} className="card-nexa flex flex-col justify-between gap-4">
            <div>
              <div className="flex items-center justify-between gap-2">
                <span className="rounded-full bg-nexa-soft px-2.5 py-0.5 text-[11px] font-bold text-nexa-primary">
                  Nivel {ev.nivel} · {ev.tiempoMinutos} min
                </span>
                <span
                  className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold ${
                    ev.estado === 'Completada'
                      ? 'bg-emerald-100 text-emerald-700'
                      : 'bg-amber-100 text-amber-700'
                  }`}
                >
                  {ev.estado}
                </span>
              </div>
              <h2 className="mt-2.5 text-base font-bold text-nexa-slate">{ev.titulo}</h2>
              <p className="text-xs text-slate-500">
                Puesto: {ev.puesto} · {ev.preguntas.length} preguntas
              </p>
            </div>

            <div className="flex items-center justify-between border-t border-slate-100 pt-3">
              {ev.calificacion !== undefined ? (
                <span className="inline-flex items-center gap-1.5 text-sm font-extrabold text-emerald-600">
                  <Award className="h-4 w-4" /> Nota: {ev.calificacion}%
                </span>
              ) : (
                <span className="text-xs text-slate-500">Lista para iniciar</span>
              )}

              <button type="button" onClick={() => openQuiz(ev)} className="btn-primary text-xs">
                {ev.estado === 'Completada' ? (
                  <>
                    <ClipboardCheck className="h-4 w-4" /> Repetir práctica
                  </>
                ) : (
                  <>
                    <PlayCircle className="h-4 w-4" /> Responder prueba
                  </>
                )}
              </button>
            </div>
          </div>
        ))}
      </div>
      )}

      {/* Modal interactivo de evaluación */}
      {activeEval && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-nexa-deep/70 p-4 backdrop-blur-sm">
          <div className="flex max-h-[90vh] w-full max-w-2xl flex-col overflow-hidden rounded-2xl bg-white shadow-2xl">
            <div className="flex items-center justify-between bg-nexa-deep px-6 py-4 text-white">
              <div>
                <h2 className="text-base font-bold">{activeEval.titulo}</h2>
                <p className="text-xs text-indigo-200">
                  {activeEval.puesto} · {activeEval.preguntas.length} preguntas
                </p>
              </div>
              <button
                type="button"
                onClick={() => setActiveEval(null)}
                className="rounded-lg p-1.5 text-indigo-200 hover:bg-white/10"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="space-y-5 overflow-y-auto p-6">
              {submittedScore !== null && (
                <div className="flex items-center justify-between rounded-xl border border-emerald-200 bg-emerald-50 p-4">
                  <div className="flex items-center gap-2.5">
                    <CheckCircle2 className="h-6 w-6 text-emerald-600" />
                    <div>
                      <p className="text-sm font-extrabold text-emerald-900">
                        Calificación obtenida: {submittedScore}%
                      </p>
                      <p className="text-xs text-emerald-700">
                        Revisa debajo las respuestas correctas y su explicación técnica.
                      </p>
                    </div>
                  </div>
                </div>
              )}

              {activeEval.preguntas.map((q, index) => (
                <div key={q.id} className="rounded-xl border border-slate-200 p-4">
                  <p className="text-xs font-bold uppercase tracking-wide text-nexa-primary">
                    Pregunta {index + 1} · {q.tema}
                  </p>
                  <p className="mt-1 text-sm font-semibold text-nexa-slate">{q.enunciado}</p>

                  <div className="mt-3 space-y-2">
                    {(['A', 'B', 'C', 'D'] as const).map((letter) => {
                      const selected = answers[q.id] === letter;
                      const isCorrect = q.respuestaCorrecta === letter;
                      let stateStyle = 'border-slate-200 bg-white hover:border-indigo-300';
                      if (submittedScore !== null) {
                        if (isCorrect) stateStyle = 'border-emerald-500 bg-emerald-50';
                        else if (selected && !isCorrect) stateStyle = 'border-rose-400 bg-rose-50';
                      } else if (selected) {
                        stateStyle = 'border-nexa-primary bg-nexa-soft';
                      }

                      return (
                        <button
                          key={letter}
                          type="button"
                          disabled={submittedScore !== null}
                          onClick={() => setAnswers((prev) => ({ ...prev, [q.id]: letter }))}
                          className={`flex w-full items-center gap-2.5 rounded-lg border px-3 py-2 text-left text-xs transition-colors ${stateStyle}`}
                        >
                          <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-md bg-nexa-deep font-bold text-white">
                            {letter}
                          </span>
                          <span className="text-nexa-slate">{q.opciones[letter]}</span>
                        </button>
                      );
                    })}
                  </div>

                  {submittedScore !== null && (
                    <p className="mt-2.5 rounded-lg bg-slate-50 p-2.5 text-xs text-slate-600">
                      <strong>Explicación:</strong> {q.explicacion}
                    </p>
                  )}
                </div>
              ))}
            </div>

            <div className="flex justify-end gap-2.5 border-t border-slate-100 bg-slate-50 px-6 py-3.5">
              <button
                type="button"
                onClick={() => setActiveEval(null)}
                className="btn-secondary"
              >
                Cerrar
              </button>
              {submittedScore === null && (
                <button
                  type="button"
                  disabled={Object.keys(answers).length < activeEval.preguntas.length}
                  onClick={handleSubmitQuiz}
                  className="btn-primary"
                >
                  Finalizar y calificar
                </button>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default CandidateEvaluationsPage;
