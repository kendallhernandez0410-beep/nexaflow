import React, { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import {
    Briefcase,
    FileUp,
    Loader2,
    Send,
    ShieldCheck,
    X,
    AlertCircle,
    CheckCircle2,
    Sparkles,
    Bot,
    Wand2,
    ChevronDown,
    ChevronUp,
} from 'lucide-react';
import axiosClient from '../../api/axiosClient';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { JobVacancy } from '../../types';

export interface SubmittedApplicationData {
    id?: string;
    compatibilidadIa?: number;
    cvNombreArchivo?: string;
}

interface ApplyJobModalProps {
    job: JobVacancy | null;
    onClose: () => void;
    onSubmitted: (job: JobVacancy, submitted: SubmittedApplicationData) => void;
}

interface CvPreviewAnalysis {
    porcentaje: number;
    probabilidad: 'Alta' | 'Media' | 'Baja';
    veredicto: string;
    resumen: string;
    fortalezas: string[];
    brechas: string[];
}

interface AssistantSuggestions {
    experienciaAnos?: string | null;
    disponibilidad?: string | null;
    expectativaSalarial?: string | null;
    resumenExperiencia?: string | null;
    motivacion?: string | null;
}

interface AssistantMessage {
    id: string;
    role: 'user' | 'assistant';
    content: string;
    sugerencias?: AssistantSuggestions;
}

const ApplyJobModal: React.FC<ApplyJobModalProps> = ({ job, onClose, onSubmitted }) => {
    const { user } = useAuth();
    const toast = useToast();

    const [experienciaAnos, setExperienciaAnos] = useState('1 a 2 años');
    const [disponibilidad, setDisponibilidad] = useState('Inmediata');
    const [expectativaSalarial, setExpectativaSalarial] = useState('');
    const [resumenExperiencia, setResumenExperiencia] = useState('');
    const [motivacion, setMotivacion] = useState('');
    const [cvFile, setCvFile] = useState<File | null>(null);
    const [analyzingCv, setAnalyzingCv] = useState(false);
    const [cvAnalysis, setCvAnalysis] = useState<CvPreviewAnalysis | null>(null);
    const [cvAnalysisError, setCvAnalysisError] = useState<string | null>(null);
    const [aceptoCompartir, setAceptoCompartir] = useState(true);
    const [loading, setLoading] = useState(false);
    const [errorMsg, setErrorMsg] = useState<string | null>(null);

    // Chatbot asistente para autocompletar el formulario
    const [chatOpen, setChatOpen] = useState(true);
    const [chatInput, setChatInput] = useState('');
    const [chatLoading, setChatLoading] = useState(false);
    const [chatMessages, setChatMessages] = useState<AssistantMessage[]>([]);

    useEffect(() => {
        if (!job) return;
        const rootEl = document.getElementById('root');
        const prevBodyOverflow = document.body.style.overflow;
        const prevHtmlOverflow = document.documentElement.style.overflow;
        const prevRootOverflow = rootEl ? rootEl.style.overflow : '';
        document.body.style.overflow = 'hidden';
        document.documentElement.style.overflow = 'hidden';
        if (rootEl) rootEl.style.overflow = 'hidden';
        return () => {
            document.body.style.overflow = prevBodyOverflow;
            document.documentElement.style.overflow = prevHtmlOverflow;
            if (rootEl) rootEl.style.overflow = prevRootOverflow;
        };
    }, [job]);

    useEffect(() => {
        if (!job) return;
        setResumenExperiencia(user?.cv_texto || '');
        setMotivacion('');
        setExpectativaSalarial('');
        setCvFile(null);
        setCvAnalysis(null);
        setCvAnalysisError(null);
        setAnalyzingCv(false);
        setAceptoCompartir(true);
        setErrorMsg(null);
        setChatOpen(true);
        setChatInput('');
        setChatMessages([
            {
                id: 'welcome',
                role: 'assistant',
                content: `Hola, puedo ayudarte a completar tu postulación para "${job.titulo}" y sugerirte textos o expectativa salarial. Escríbeme o usa un botón rápido.`,
            },
        ]);
    }, [job, user?.cv_texto]);

    if (!job) return null;

    const applySuggestionsToForm = (sug?: AssistantSuggestions) => {
        if (!sug) return 0;
        let applied = 0;
        if (sug.experienciaAnos) {
            setExperienciaAnos(sug.experienciaAnos);
            applied += 1;
        }
        if (sug.disponibilidad) {
            setDisponibilidad(sug.disponibilidad);
            applied += 1;
        }
        if (sug.expectativaSalarial) {
            setExpectativaSalarial(sug.expectativaSalarial);
            applied += 1;
        }
        if (sug.resumenExperiencia) {
            setResumenExperiencia(sug.resumenExperiencia);
            applied += 1;
        }
        if (sug.motivacion) {
            setMotivacion(sug.motivacion);
            applied += 1;
        }
        if (applied > 0) {
            toast.success('Campos autocompletados', `Se rellenaron ${applied} campo(s) del formulario.`);
        }
        return applied;
    };

    const hasAnySuggestion = (sug?: AssistantSuggestions) =>
        Boolean(
            sug &&
            (sug.experienciaAnos ||
                sug.disponibilidad ||
                sug.expectativaSalarial ||
                sug.resumenExperiencia ||
                sug.motivacion)
        );

    const handleAskAssistant = async (promptText: string, autoApply = false) => {
        const clean = promptText.trim();
        if (!clean || chatLoading) return;

        const userMsg: AssistantMessage = {
            id: `u-${Date.now()}`,
            role: 'user',
            content: clean,
        };
        const nextHistory = [...chatMessages, userMsg];
        setChatMessages(nextHistory);
        setChatInput('');
        setChatLoading(true);

    try {
      const salaryRef =
        job.salarioMinCrc || job.salarioMaxCrc
          ? `CRC ${job.salarioMinCrc ?? ''} - ${job.salarioMaxCrc ?? ''}`
          : '';
      const cvContext = [
        resumenExperiencia.trim(),
        cvAnalysis ? `Resumen del CV analizado: ${cvAnalysis.resumen}. Fortalezas: ${cvAnalysis.fortalezas.join(', ')}` : '',
        user?.habilidades?.length ? `Habilidades del perfil: ${user.habilidades.join(', ')}` : '',
      ]
        .filter(Boolean)
        .join('\n');

            const { data } = await axiosClient.post('/agents/asistente-postulacion', {
                mensaje: clean,
                vacanteTitulo: job.titulo,
                vacanteEmpresa: job.empresa,
                vacanteDescripcion: job.descripcion,
                vacanteArea: job.area,
                vacanteModalidad: job.modalidad,
                vacanteSalario: salaryRef,
                cvTexto: cvContext,
                historial: nextHistory.slice(-6).map((m) => ({ role: m.role, content: m.content })),
            });

            const payload = data?.data || {};
            const sugerencias: AssistantSuggestions | undefined = payload.sugerencias;
            const botMsg: AssistantMessage = {
                id: `a-${Date.now()}`,
                role: 'assistant',
                content: payload.respuesta || 'Aquí tienes mis sugerencias para tu postulación.',
                sugerencias,
            };
            setChatMessages((prev) => [...prev, botMsg]);

            if (autoApply && hasAnySuggestion(sugerencias)) {
                applySuggestionsToForm(sugerencias);
            }
        } catch {
            setChatMessages((prev) => [
                ...prev,
                {
                    id: `e-${Date.now()}`,
                    role: 'assistant',
                    content: 'No pude consultar al asistente en este momento. Intenta nuevamente en unos segundos.',
                },
            ]);
        } finally {
            setChatLoading(false);
        }
    };

    const runInstantCvAnalysis = async (file: File) => {
        setAnalyzingCv(true);
        setCvAnalysis(null);
        setCvAnalysisError(null);
        try {
            const formData = new FormData();
            formData.append('cv', file);
            formData.append('vacanteTitulo', job.titulo);
            formData.append(
                'vacanteRequisitos',
                `${job.descripcion || job.titulo} (${job.area}, ${job.modalidad}, ${job.ubicacion})`
            );
            if (resumenExperiencia.trim()) {
                formData.append('cvTexto', resumenExperiencia.trim());
            }

            const { data } = await axiosClient.post('/agents/cv-analyzer', formData, {
                headers: { 'Content-Type': 'multipart/form-data' },
            });

            const payload = data?.data || {};
            const out = payload.resultado || {};
            const pct = Math.max(0, Math.min(100, Math.round(Number(out.porcentajeCompatibilidad) || 0)));
            const probabilidad: 'Alta' | 'Media' | 'Baja' =
                payload.probabilidad || (pct >= 75 ? 'Alta' : pct >= 50 ? 'Media' : 'Baja');
            const veredicto =
                payload.veredicto || (pct >= 75 ? 'Cumple' : pct >= 50 ? 'Cumple parcialmente' : 'No cumple');

            setCvAnalysis({
                porcentaje: pct,
                probabilidad,
                veredicto,
                resumen: out.resumenEjecutivo || `Compatibilidad estimada de ${pct}% para ${job.titulo}.`,
                fortalezas: Array.isArray(out.fortalezasClave) ? out.fortalezasClave.slice(0, 3) : [],
                brechas: Array.isArray(out.brechasIdentificadas) ? out.brechasIdentificadas.slice(0, 3) : [],
            });
        } catch (err: unknown) {
            const apiErr = err as { response?: { data?: { error?: { message?: string } } } };
            setCvAnalysisError(
                apiErr?.response?.data?.error?.message ||
                'No se pudo analizar el PDF automáticamente; igual puedes enviar tu postulación.'
            );
        } finally {
            setAnalyzingCv(false);
        }
    };

    const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0] || null;
        if (!file) {
            setCvFile(null);
            setCvAnalysis(null);
            setCvAnalysisError(null);
            return;
        }
        if (file.type !== 'application/pdf' && !file.name.toLowerCase().endsWith('.pdf')) {
            setErrorMsg('El currículum debe estar en formato PDF.');
            e.target.value = '';
            return;
        }
        if (file.size > 5 * 1024 * 1024) {
            setErrorMsg('El archivo PDF no puede superar los 5 MB.');
            e.target.value = '';
            return;
        }
        setErrorMsg(null);
        setCvFile(file);
        runInstantCvAnalysis(file);
    };

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setErrorMsg(null);

        if (!aceptoCompartir) {
            setErrorMsg('Debes autorizar el envío de tu perfil y datos para esta vacante (Ley N.º 8968).');
            return;
        }

        if (!cvFile && !resumenExperiencia.trim()) {
            setErrorMsg('Completa tu resumen de experiencia o adjunta tu CV en PDF para postular.');
            return;
        }

        const combinedCvText = [
            resumenExperiencia.trim(),
            `Años de experiencia: ${experienciaAnos}.`,
            `Disponibilidad: ${disponibilidad}.`,
            expectativaSalarial.trim() ? `Expectativa salarial: ${expectativaSalarial.trim()}.` : '',
            motivacion.trim() ? `Motivación: ${motivacion.trim()}` : '',
        ]
            .filter(Boolean)
            .join('\n');

        setLoading(true);
        try {
            const formData = new FormData();
            formData.append('id_vacante', String(job.id));
            formData.append('cvTexto', combinedCvText);
            if (cvFile) {
                formData.append('cv', cvFile);
            }

            const { data } = await axiosClient.post('/postulaciones', formData, {
                headers: { 'Content-Type': 'multipart/form-data' },
            });

            const resData = data?.data || {};
            const puntajeIa =
                typeof resData.puntaje_ia === 'number'
                    ? resData.puntaje_ia
                    : typeof resData.postulacion?.puntaje_ia === 'number'
                        ? resData.postulacion.puntaje_ia
                        : undefined;
            const serverId = resData.postulacion?.id_postulacion || resData.id_postulacion;

            onSubmitted(job, {
                id: serverId ? String(serverId) : undefined,
                compatibilidadIa: puntajeIa,
                cvNombreArchivo: cvFile?.name,
            });

            toast.success(
                '¡Postulación enviada con éxito!',
                puntajeIa !== undefined
                    ? `Te postulaste a ${job.titulo}. Compatibilidad IA inicial: ${puntajeIa}%.`
                    : `Tu postulación a ${job.titulo} quedó registrada.`
            );
            onClose();
        } catch (err: unknown) {
            const errObj = err as {
                response?: { data?: { error?: { message?: string }; mensaje?: string } };
            };
            const msg =
                errObj?.response?.data?.error?.message ||
                errObj?.response?.data?.mensaje ||
                'No se pudo enviar tu postulación. Intenta nuevamente.';
            setErrorMsg(msg);
            toast.error('Error al postular', msg);
        } finally {
            setLoading(false);
        }
    };

    const modalContent = (
        <div
            className="fixed inset-0 z-[100] m-0 flex h-dvh w-screen flex-col overflow-hidden bg-white dark:bg-slate-900"
            role="dialog"
            aria-modal="true"
            aria-label={`Formulario de postulación para ${job.titulo}`}
        >
            <div className="flex h-full w-full flex-col overflow-hidden bg-white dark:bg-slate-900">
                {/* Encabezado */}
                <div className="flex items-start justify-between gap-3 bg-nexa-deep px-6 py-4 text-white">
                    <div className="flex items-start gap-2.5">
                        <Briefcase className="mt-0.5 h-5 w-5 shrink-0 text-nexa-glow" />
                        <div>
                            <h2 className="text-base font-extrabold">Formulario de Postulación</h2>
                            <p className="mt-0.5 text-xs text-indigo-200">
                                {job.titulo} · {job.empresa} ({job.modalidad})
                            </p>
                        </div>
                    </div>
                    <button
                        type="button"
                        onClick={onClose}
                        className="rounded-lg p-1.5 text-indigo-200 hover:bg-white/10 hover:text-white"
                        aria-label="Cerrar formulario de postulación"
                    >
                        <X className="h-4 w-4" />
                    </button>
                </div>

                {/* Cuerpo en 2 columnas: Formulario a la izquierda + Chatbot asistente fijo a la derecha */}
                <div className="flex min-h-0 flex-1 flex-col lg:flex-row">
                {/* Formulario */}
                <form onSubmit={handleSubmit} className="no-scrollbar flex-1 space-y-4 overflow-y-auto p-5 sm:p-6">
                    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                        <div>
                            <label className="mb-1 block text-xs font-semibold text-nexa-slate">
                                Años de experiencia *
                            </label>
                            <select
                                value={experienciaAnos}
                                onChange={(e) => setExperienciaAnos(e.target.value)}
                                className="input-field text-xs"
                            >
                                <option value="Menos de 1 año">Menos de 1 año</option>
                                <option value="1 a 2 años">1 a 2 años</option>
                                <option value="3 a 5 años">3 a 5 años</option>
                                <option value="Más de 5 años">Más de 5 años</option>
                            </select>
                        </div>

                        <div>
                            <label className="mb-1 block text-xs font-semibold text-nexa-slate">
                                Disponibilidad de ingreso *
                            </label>
                            <select
                                value={disponibilidad}
                                onChange={(e) => setDisponibilidad(e.target.value)}
                                className="input-field text-xs"
                            >
                                <option value="Inmediata">Inmediata</option>
                                <option value="15 días">15 días</option>
                                <option value="30 días">30 días</option>
                                <option value="A convenir">A convenir</option>
                            </select>
                        </div>
                    </div>

                    <div>
                        <label className="mb-1 block text-xs font-semibold text-nexa-slate">
                            Expectativa salarial mensual (opcional)
                        </label>
                        <input
                            type="text"
                            value={expectativaSalarial}
                            onChange={(e) => setExpectativaSalarial(e.target.value)}
                            className="input-field text-xs"
                        />
                    </div>

                    <div>
                        <label className="mb-1 block text-xs font-semibold text-nexa-slate">
                            Resumen de experiencia y habilidades clave *
                        </label>
                        <textarea
                            rows={3}
                            required={!cvFile}
                            value={resumenExperiencia}
                            onChange={(e) => setResumenExperiencia(e.target.value)}
                            className="input-field text-xs"
                        />
                    </div>

                    <div>
                        <label className="mb-1 block text-xs font-semibold text-nexa-slate">
                            ¿Por qué te interesa esta vacante? (opcional)
                        </label>
                        <textarea
                            rows={2}
                            value={motivacion}
                            onChange={(e) => setMotivacion(e.target.value)}
                            className="input-field text-xs"
                        />
                    </div>

                    {/* Adjuntar CV PDF */}
                    <div>
                        <label className="mb-1 block text-xs font-semibold text-nexa-slate">
                            Currículum en PDF (opcional, máx. 5 MB)
                        </label>
                        <label className="flex cursor-pointer items-center justify-between gap-2 rounded-xl border border-dashed border-indigo-300 bg-nexa-soft/60 px-4 py-3 text-xs text-nexa-deep transition-colors hover:bg-nexa-soft">
                            <span className="flex items-center gap-2 font-semibold">
                                {cvFile ? (
                                    <>
                                        <CheckCircle2 className="h-4 w-4 text-emerald-600" />
                                        {cvFile.name} ({Math.max(1, Math.round(cvFile.size / 1024))} KB)
                                    </>
                                ) : (
                                    <>
                                        <FileUp className="h-4 w-4 text-nexa-primary" />
                                        Seleccionar archivo PDF...
                                    </>
                                )}
                            </span>
                            <input
                                type="file"
                                accept=".pdf,application/pdf"
                                onChange={handleFileChange}
                                className="hidden"
                            />
                        </label>

                        {/* Análisis automático inmediato con IA al subir el CV */}
                        {analyzingCv && (
                            <div className="mt-2.5 flex items-center gap-2 rounded-xl border border-indigo-200 bg-indigo-50/70 px-3.5 py-2.5 text-xs text-nexa-deep dark:border-slate-700 dark:bg-slate-800/70 dark:text-indigo-200">
                                <Loader2 className="h-4 w-4 animate-spin text-nexa-primary" />
                                <span>Analizando tu CV automáticamente frente a esta vacante...</span>
                            </div>
                        )}

                        {cvAnalysisError && !analyzingCv && (
                            <p className="mt-2 text-[11px] text-amber-600 dark:text-amber-300">
                                {cvAnalysisError}
                            </p>
                        )}

                        {cvAnalysis && !analyzingCv && (
                            <div className="mt-2.5 space-y-2.5 rounded-xl border border-indigo-200 bg-indigo-50/60 p-3.5 text-xs dark:border-slate-700 dark:bg-slate-800/70">
                                <div className="flex flex-wrap items-center justify-between gap-2">
                                    <span className="inline-flex items-center gap-1.5 font-bold text-nexa-slate">
                                        <Sparkles className="h-3.5 w-3.5 text-nexa-primary" />
                                        Compatibilidad estimada con el puesto
                                    </span>
                                    <span
                                        className={`rounded-full px-2.5 py-0.5 text-[11px] font-extrabold ${cvAnalysis.probabilidad === 'Alta'
                                            ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-500/20 dark:text-emerald-200'
                                            : cvAnalysis.probabilidad === 'Media'
                                                ? 'bg-amber-100 text-amber-800 dark:bg-amber-500/20 dark:text-amber-200'
                                                : 'bg-rose-100 text-rose-800 dark:bg-rose-500/20 dark:text-rose-200'
                                            }`}
                                    >
                                        {cvAnalysis.porcentaje}% · Probabilidad {cvAnalysis.probabilidad}
                                    </span>
                                </div>

                                <div className="h-2 w-full overflow-hidden rounded-full bg-white dark:bg-slate-900">
                                    <div
                                        className={`h-full rounded-full transition-all duration-500 ${cvAnalysis.probabilidad === 'Alta'
                                            ? 'bg-emerald-500'
                                            : cvAnalysis.probabilidad === 'Media'
                                                ? 'bg-amber-500'
                                                : 'bg-rose-500'
                                            }`}
                                        style={{ width: `${cvAnalysis.porcentaje}%` }}
                                    />
                                </div>

                                <p className="text-[11px] leading-relaxed text-slate-700 dark:text-slate-300">
                                    {cvAnalysis.resumen}
                                </p>

                                {(cvAnalysis.fortalezas.length > 0 || cvAnalysis.brechas.length > 0) && (
                                    <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                                        {cvAnalysis.fortalezas.length > 0 && (
                                            <div className="rounded-lg bg-emerald-50/80 p-2 text-[11px] dark:bg-emerald-500/10">
                                                <p className="font-bold text-emerald-800 dark:text-emerald-200">
                                                    Puntos a favor
                                                </p>
                                                <ul className="mt-0.5 list-disc pl-4 text-emerald-900 dark:text-emerald-100">
                                                    {cvAnalysis.fortalezas.map((f, i) => (
                                                        <li key={i}>{f}</li>
                                                    ))}
                                                </ul>
                                            </div>
                                        )}
                                        {cvAnalysis.brechas.length > 0 && (
                                            <div className="rounded-lg bg-rose-50/80 p-2 text-[11px] dark:bg-rose-500/10">
                                                <p className="font-bold text-rose-800 dark:text-rose-200">
                                                    Áreas por reforzar
                                                </p>
                                                <ul className="mt-0.5 list-disc pl-4 text-rose-900 dark:text-rose-100">
                                                    {cvAnalysis.brechas.map((b, i) => (
                                                        <li key={i}>{b}</li>
                                                    ))}
                                                </ul>
                                            </div>
                                        )}
                                    </div>
                                )}
                            </div>
                        )}
                    </div>

                    <label className="flex cursor-pointer items-start gap-2.5 rounded-xl border border-indigo-100 bg-nexa-soft/50 p-3 text-xs text-slate-700">
                        <input
                            type="checkbox"
                            checked={aceptoCompartir}
                            onChange={(e) => setAceptoCompartir(e.target.checked)}
                            className="mt-0.5 h-4 w-4 rounded border-indigo-300 text-nexa-primary"
                        />
                        <span>
                            <strong className="inline-flex items-center gap-1 text-nexa-deep">
                                <ShieldCheck className="h-3.5 w-3.5 text-nexa-primary" /> Ley N.º 8968:
                            </strong>{' '}
                            Autorizo el envío de mis datos y CV a <strong>{job.empresa}</strong> para este proceso
                            de selección.
                        </span>
                    </label>

                    {errorMsg && (
                        <div className="flex items-start gap-2 rounded-xl border border-rose-200 bg-rose-50 p-3 text-xs text-rose-700">
                            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                            <span>{errorMsg}</span>
                        </div>
                    )}

                    <div className="flex justify-end gap-2 border-t border-slate-100 pt-4">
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
                                    <Loader2 className="h-4 w-4 animate-spin" /> Enviando postulación...
                                </>
                            ) : (
                                <>
                                    <Send className="h-4 w-4" /> Enviar postulación
                                </>
                            )}
                        </button>
                    </div>
                </form>

                {/* Panel lateral derecho: Chatbot Asistente IA siempre visible */}
                <aside className="flex w-full shrink-0 flex-col border-t border-indigo-100 bg-slate-50/90 dark:border-slate-800 dark:bg-slate-950/70 lg:w-80 lg:border-l lg:border-t-0">
                    <button
                        type="button"
                        onClick={() => setChatOpen((prev) => !prev)}
                        className="flex items-center justify-between gap-2 border-b border-indigo-100 px-4 py-3 text-left text-xs font-extrabold text-nexa-deep dark:border-slate-800 dark:text-indigo-200 lg:cursor-default"
                    >
                        <span className="flex items-center gap-2">
                            <Bot className="h-4 w-4 text-nexa-primary" />
                            Asistente IA · Autocompletar
                        </span>
                        <span className="lg:hidden">
                            {chatOpen ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
                        </span>
                    </button>

                    <div className={`${chatOpen ? 'flex' : 'hidden lg:flex'} min-h-0 flex-1 flex-col p-3.5`}>
                        {/* Acciones rápidas */}
                        <div className="mb-3 flex flex-wrap gap-1.5">
                            <button
                                type="button"
                                disabled={chatLoading}
                                onClick={() =>
                                    handleAskAssistant(
                                        'Autocompleta mi expectativa salarial, resumen de experiencia y motivación para esta vacante.',
                                        true
                                    )
                                }
                                className="inline-flex items-center gap-1 rounded-full bg-nexa-primary px-2.5 py-1 text-[11px] font-semibold text-white hover:bg-nexa-deep disabled:opacity-60"
                            >
                                <Wand2 className="h-3 w-3" /> Autocompletar todo
                            </button>
                            <button
                                type="button"
                                disabled={chatLoading}
                                onClick={() =>
                                    handleAskAssistant(
                                        '¿Qué expectativa salarial mensual razonable debería poner para este puesto en Costa Rica?',
                                        false
                                    )
                                }
                                className="rounded-full border border-indigo-200 bg-white px-2.5 py-1 text-[11px] font-semibold text-nexa-slate hover:bg-nexa-soft dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
                            >
                                Sugerir salario
                            </button>
                            <button
                                type="button"
                                disabled={chatLoading}
                                onClick={() =>
                                    handleAskAssistant(
                                        'Redacta una motivación breve y profesional de por qué me interesa esta vacante.',
                                        false
                                    )
                                }
                                className="rounded-full border border-indigo-200 bg-white px-2.5 py-1 text-[11px] font-semibold text-nexa-slate hover:bg-nexa-soft dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
                            >
                                Redactar motivación
                            </button>
                        </div>

                        {/* Mensajes del chat */}
                        <div className="no-scrollbar max-h-56 flex-1 space-y-2 overflow-y-auto pr-1 lg:max-h-none">
                            {chatMessages.map((m) => (
                                <div
                                    key={m.id}
                                    className={`rounded-xl px-3 py-2 text-[11px] leading-relaxed ${
                                        m.role === 'user'
                                            ? 'ml-5 bg-nexa-primary text-white'
                                            : 'mr-3 bg-white text-slate-700 ring-1 ring-slate-200 dark:bg-slate-900 dark:text-slate-200 dark:ring-slate-700'
                                    }`}
                                >
                                    <p className="whitespace-pre-line">
                                        {m.role === 'assistant'
                                            ? m.content
                                                  .replace(/\*\*(.*?)\*\*/g, '$1')
                                                  .replace(/^\s*\*\s+/gm, '- ')
                                                  .replace(/\*/g, '')
                                            : m.content}
                                    </p>
                                    {m.role === 'assistant' && hasAnySuggestion(m.sugerencias) && (
                                        <button
                                            type="button"
                                            onClick={() => applySuggestionsToForm(m.sugerencias)}
                                            className="mt-2 inline-flex items-center gap-1 rounded-md bg-emerald-600 px-2.5 py-1 text-[11px] font-bold text-white hover:bg-emerald-700"
                                        >
                                            <Wand2 className="h-3 w-3" /> Aplicar al formulario
                                        </button>
                                    )}
                                </div>
                            ))}
                            {chatLoading && (
                                <div className="flex items-center gap-1.5 text-[11px] text-slate-500">
                                    <Loader2 className="h-3.5 w-3.5 animate-spin text-nexa-primary" />
                                    Preparando sugerencias...
                                </div>
                            )}
                        </div>

                        {/* Entrada de texto */}
                        <div className="mt-3 flex gap-1.5 border-t border-indigo-100 pt-3 dark:border-slate-800">
                            <input
                                type="text"
                                value={chatInput}
                                onChange={(e) => setChatInput(e.target.value)}
                                onKeyDown={(e) => {
                                    if (e.key === 'Enter') {
                                        e.preventDefault();
                                        handleAskAssistant(chatInput, false);
                                    }
                                }}
                                placeholder="Pide ayuda para llenar un campo..."
                                className="input-field flex-1 text-xs"
                            />
                            <button
                                type="button"
                                disabled={chatLoading || !chatInput.trim()}
                                onClick={() => handleAskAssistant(chatInput, false)}
                                className="btn-primary shrink-0 px-2.5 text-xs"
                                aria-label="Enviar consulta al asistente"
                            >
                                <Send className="h-3.5 w-3.5" />
                            </button>
                        </div>
                    </div>
                </aside>
                </div>
            </div>
        </div>
    );

    return typeof document !== 'undefined' ? createPortal(modalContent, document.body) : modalContent;
};

export default ApplyJobModal;
