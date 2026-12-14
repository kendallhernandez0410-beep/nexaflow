import React, { useState } from 'react';
import {
  Bot,
  Sparkles,
  Send,
  Mic,
  MicOff,
  Volume2,
  VolumeX,
  MessageSquare,
  AlertTriangle,
  Award,
  RotateCcw,
  Upload,
  FileText,
  X,
} from 'lucide-react';
import axiosClient from '../../api/axiosClient';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { useVoiceInterview } from '../../hooks/useVoiceInterview';
import LoadingSpinner from '../../components/LoadingSpinner';

type InteractionMode = 'chat' | 'voice';

interface AiChatEntry {
  id: string;
  role: 'user' | 'assistant';
  agentLabel?: string;
  content: string;
  score?: number;
}

// El Coach de Carrera no es un chat: analiza un CV y devuelve un informe estructurado.
interface CoachResult {
  puntajeCvActual: number;
  puntosFuertes: string[];
  mejorasPrioritarias: Array<{
    seccion: string;
    recomendacion: string;
    impacto: 'alto' | 'medio' | 'bajo';
  }>;
  palabrasClaveSugeridas: string[];
  planAccion30Dias: string[];
  modo: 'ia' | 'respaldo';
}

const COACH_FALLBACK: CoachResult = {
  puntajeCvActual: 0,
  puntosFuertes: [],
  mejorasPrioritarias: [
    {
      seccion: 'Logros',
      recomendacion: 'Cuantifica tus logros con métricas (% de mejora, tiempos reducidos).',
      impacto: 'alto',
    },
    {
      seccion: 'Encabezado',
      recomendacion: 'Destaca tecnologías clave al inicio del CV: React, TypeScript, Node.js, MySQL.',
      impacto: 'medio',
    },
    {
      seccion: 'Portafolio',
      recomendacion: 'Incluye enlace a GitHub o portafolio técnico.',
      impacto: 'bajo',
    },
  ],
  palabrasClaveSugeridas: [],
  planAccion30Dias: [],
  modo: 'respaldo',
};

const IMPACTO_CLASES: Record<CoachResult['mejorasPrioritarias'][number]['impacto'], string> = {
  alto: 'bg-rose-100 text-rose-700',
  medio: 'bg-amber-100 text-amber-700',
  bajo: 'bg-slate-100 text-slate-600',
};

const INITIAL_VOICE_QUESTION =
  '¡Bienvenido a tu entrevista simulada en NexaFlow! Cuéntame brevemente sobre tu experiencia principal y por qué te interesa este puesto.';

const CandidateAiHelpPage: React.FC = () => {
  const { user } = useAuth();
  const toast = useToast();

  // Selector superior: Modo Chat vs Modo Entrevista por Voz
  const [interactionMode, setInteractionMode] = useState<InteractionMode>('chat');

  // Estado compartido
  const [puesto, setPuesto] = useState('Desarrollador Full Stack Senior');
  const [loading, setLoading] = useState(false);

  // Estado del Coach de Carrera (formulario + archivo CV PDF/TXT + informe estructurado)
  const [cvDraft, setCvDraft] = useState<string>(user?.cv_texto || '');
  const [cvFile, setCvFile] = useState<File | null>(null);
  const [objetivoCoach, setObjetivoCoach] = useState<string>('');
  const [coachLoading, setCoachLoading] = useState(false);
  const [coachResult, setCoachResult] = useState<CoachResult | null>(null);

  // Estado Modo Chat (solo Simulador de Entrevista)
  const [inputText, setInputText] = useState('');
  const [history, setHistory] = useState<AiChatEntry[]>([
    {
      id: 'welcome',
      role: 'assistant',
      agentLabel: 'Simulador de Entrevista',
      content:
        'Escribe tu respuesta de práctica para recibir retroalimentación y la siguiente pregunta. Para mejorar tu CV usa el Coach de Carrera de arriba.',
    },
  ]);

  // Estado Modo Entrevista por Voz
  const voice = useVoiceInterview('es-CR');
  const [currentQuestion, setCurrentQuestion] = useState(INITIAL_VOICE_QUESTION);
  const [lastFeedback, setLastFeedback] = useState<{
    retroalimentacion_breve: string;
    puntuacion_respuesta: number;
  } | null>(null);
  const [voiceHistory, setVoiceHistory] = useState<
    Array<{ rol: 'entrevistador' | 'candidato'; contenido: string; puntuacion?: number }>
  >([{ rol: 'entrevistador', contenido: INITIAL_VOICE_QUESTION }]);

  const handleSelectCvFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0] || null;
    if (!file) return;
    if (file.size > 5 * 1024 * 1024) {
      toast.warning('Archivo demasiado grande', 'El CV debe pesar máximo 5 MB.');
      e.target.value = '';
      return;
    }
    setCvFile(file);
  };

  const handleAnalyzeCv = async () => {
    const cv = cvDraft.trim();
    if (!cv && !cvFile) {
      toast.warning('Falta tu CV', 'Sube tu CV en PDF/TXT o pega el texto para analizarlo.');
      return;
    }

    setCoachLoading(true);
    try {
      let responseData;
      if (cvFile) {
        const formData = new FormData();
        formData.append('cv', cvFile);
        formData.append('objetivoProfesional', objetivoCoach.trim() || puesto);
        if (cv) formData.append('cvTexto', cv);
        formData.append('habilidadesActuales', JSON.stringify(user?.habilidades || []));
        const res = await axiosClient.post('/agents/career-coach', formData, {
          headers: { 'Content-Type': 'multipart/form-data' },
        });
        responseData = res.data;
      } else {
        const res = await axiosClient.post('/agents/career-coach', {
          cvTexto: cv,
          objetivoProfesional: objetivoCoach.trim() || puesto,
          habilidadesActuales: user?.habilidades || [],
        });
        responseData = res.data;
      }

      const r = responseData.data?.resultado ?? {};
      setCoachResult({
        puntajeCvActual: Number(r.puntajeCvActual ?? 0),
        puntosFuertes: Array.isArray(r.puntosFuertes) ? r.puntosFuertes : [],
        mejorasPrioritarias: Array.isArray(r.mejorasPrioritarias) ? r.mejorasPrioritarias : [],
        palabrasClaveSugeridas: Array.isArray(r.palabrasClaveSugeridas)
          ? r.palabrasClaveSugeridas
          : [],
        planAccion30Dias: Array.isArray(r.planAccion30Dias) ? r.planAccion30Dias : [],
        modo: 'ia',
      });
      toast.success(
        'CV analizado con IA',
        cvFile ? `Se analizó tu archivo "${cvFile.name}".` : 'Revisa tu informe de mejoras.'
      );
    } catch {
      setCoachResult(COACH_FALLBACK);
      toast.info('Análisis en modo respaldo');
    } finally {
      setCoachLoading(false);
    }
  };

  const handleAskChat = async (e: React.FormEvent) => {
    e.preventDefault();
    const answer = inputText.trim();
    if (!answer) {
      toast.warning('Escribe tu respuesta', 'Responde a la pregunta o pide una nueva.');
      return;
    }

    setHistory((prev) => [
      ...prev,
      { id: `u-${Date.now()}`, role: 'user', content: answer },
    ]);
    setInputText('');
    setLoading(true);

    try {
      const { data } = await axiosClient.post('/agents/interview-simulator', {
        puesto,
        nivel: 'Senior',
        respuestaPreviaCandidato: answer,
      });
      const r = data.data?.resultado;
      const formatted = `${r?.retroalimentacion_breve ? `Retroalimentación (${r.puntuacion_respuesta ?? 85}/100): ${r.retroalimentacion_breve}\n\n` : ''}Preguntas técnicas:\n• ${(r?.preguntasTecnicas || []).map((p: { pregunta: string }) => p.pregunta).join('\n• ')}\n\nPreguntas conductuales (STAR):\n• ${(r?.preguntasConductuales || []).map((p: { pregunta: string }) => p.pregunta).join('\n• ')}`;
      setHistory((prev) => [
        ...prev,
        {
          id: `a-${Date.now()}`,
          role: 'assistant',
          agentLabel: 'Simulador de Entrevista',
          content: formatted,
        },
      ]);
    } catch {
      setHistory((prev) => [
        ...prev,
        {
          id: `a-${Date.now()}`,
          role: 'assistant',
          agentLabel: 'Simulador de Entrevista (respaldo)',
          content: `Simulación para ${puesto} (modo local):\n• Técnica: ¿Cómo diseñarías autenticación JWT segura con control de roles en servidor?\n• Conductual (STAR): Cuéntame de una ocasión donde resolviste un cuello de botella crítico en producción.`,
        },
      ]);
      toast.info('Respuesta en modo respaldo');
    } finally {
      setLoading(false);
    }
  };

  const handleSubmitVoiceAnswer = async () => {
    const fullAnswer = `${voice.transcript} ${voice.interimTranscript}`.trim();
    if (!fullAnswer) {
      toast.warning(
        'Sin respuesta transcrita',
        'Presiona el micrófono para hablar o escribe tu respuesta en el cuadro.'
      );
      return;
    }

    if (voice.isListening) {
      voice.stopListening();
    }

    const updatedHistory = [
      ...voiceHistory,
      { rol: 'candidato' as const, contenido: fullAnswer },
    ];
    setVoiceHistory(updatedHistory);
    voice.resetTranscript();
    setLoading(true);

    try {
      const { data } = await axiosClient.post('/agents/interview-simulator', {
        puesto,
        nivel: 'Senior',
        respuestaTranscrita: fullAnswer,
        historialEntrevista: updatedHistory,
        modoVoz: true,
      });

      const r = data.data?.resultado;
      const retro =
        r?.retroalimentacion_breve ||
        'Buena respuesta estructurada. Recuerda incluir resultados medibles.';
      const score = Number(r?.puntuacion_respuesta ?? 85);
      const nextQ =
        r?.siguiente_pregunta ||
        '¿Qué desafíos técnicos has superado recientemente y qué aprendiste de ellos?';

      setLastFeedback({ retroalimentacion_breve: retro, puntuacion_respuesta: score });
      setCurrentQuestion(nextQ);
      setVoiceHistory((prev) => [
        ...prev,
        {
          rol: 'entrevistador',
          contenido: `${retro} — Siguiente pregunta: ${nextQ}`,
          puntuacion: score,
        },
      ]);

      if (voice.autoSpeak) {
        voice.speak(`${retro}. Siguiente pregunta: ${nextQ}`);
      }
      toast.success('Respuesta evaluada', `Puntuación: ${score}/100`);
    } catch {
      const fallbackRetro = `Buena claridad al responder para ${puesto}. Refuerza tu respuesta mencionando un impacto cuantificable.`;
      const fallbackScore = 84;
      const fallbackNext =
        '¿Cómo garantizas la seguridad y el cumplimiento de protección de datos en tus proyectos?';

      setLastFeedback({
        retroalimentacion_breve: fallbackRetro,
        puntuacion_respuesta: fallbackScore,
      });
      setCurrentQuestion(fallbackNext);
      setVoiceHistory((prev) => [
        ...prev,
        {
          rol: 'entrevistador',
          contenido: `${fallbackRetro} — Siguiente pregunta: ${fallbackNext}`,
          puntuacion: fallbackScore,
        },
      ]);

      if (voice.autoSpeak) {
        voice.speak(`${fallbackRetro}. Siguiente pregunta: ${fallbackNext}`);
      }
      toast.info('Evaluación completada (modo respaldo)');
    } finally {
      setLoading(false);
    }
  };

  const handleResetVoiceSession = () => {
    voice.stopListening();
    voice.stopSpeaking();
    voice.resetTranscript();
    setLastFeedback(null);
    setCurrentQuestion(INITIAL_VOICE_QUESTION);
    setVoiceHistory([{ rol: 'entrevistador', contenido: INITIAL_VOICE_QUESTION }]);
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-extrabold text-nexa-slate">Centro de Ayuda & Coach IA</h1>
          <p className="text-sm text-slate-500">
            Recibe recomendaciones para mejorar tu CV o practica entrevistas técnicas por texto o
            por voz.
          </p>
        </div>

        {/* Selector de modo superior: Modo Chat / Modo Entrevista por Voz */}
        <div className="inline-flex rounded-xl border border-indigo-200 bg-nexa-soft p-1">
          <button
            type="button"
            onClick={() => {
              voice.stopListening();
              voice.stopSpeaking();
              setInteractionMode('chat');
            }}
            className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-2 text-xs font-bold transition-colors ${
              interactionMode === 'chat'
                ? 'bg-nexa-primary text-white shadow-sm'
                : 'text-nexa-deep hover:bg-white/70'
            }`}
          >
            <MessageSquare className="h-3.5 w-3.5" /> Modo Chat
          </button>
          <button
            type="button"
            onClick={() => setInteractionMode('voice')}
            className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-2 text-xs font-bold transition-colors ${
              interactionMode === 'voice'
                ? 'bg-nexa-primary text-white shadow-sm'
                : 'text-nexa-deep hover:bg-white/70'
            }`}
          >
            <Mic className="h-3.5 w-3.5" /> Modo Entrevista por Voz (Micrófono)
          </button>
        </div>
      </div>

      {/* ==================== MODO CHAT ==================== */}
      {interactionMode === 'chat' && (
        <>
          {/* Coach de Carrera: análisis de CV por formulario, con informe estructurado */}
          <section className="card-nexa space-y-4">
            <div className="flex items-center gap-2">
              <Sparkles className="h-5 w-5 text-nexa-primary" />
              <h2 className="text-sm font-extrabold text-nexa-slate">Coach de Carrera (CV)</h2>
            </div>
            <p className="text-xs text-slate-500">
              Sube tu CV en PDF (o pega el texto) y recibe un informe con puntaje, fortalezas,
              mejoras priorizadas y un plan de 30 días.
            </p>

            <input
              type="text"
              value={objetivoCoach}
              onChange={(e) => setObjetivoCoach(e.target.value)}
              placeholder={`Objetivo profesional (opcional, por defecto: ${puesto})`}
              className="input-field"
            />

            {/* Subida de archivo CV (PDF / TXT) */}
            <div className="rounded-xl border-2 border-dashed border-indigo-200 bg-nexa-soft/40 p-4 dark:border-slate-700 dark:bg-slate-800/50">
              <div className="flex flex-col items-start justify-between gap-3 sm:flex-row sm:items-center">
                <div className="flex items-center gap-3">
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-nexa-primary/10 text-nexa-primary">
                    {cvFile ? <FileText className="h-5 w-5" /> : <Upload className="h-5 w-5" />}
                  </div>
                  <div>
                    <p className="text-xs font-bold text-nexa-slate">
                      {cvFile ? cvFile.name : 'Subir archivo de CV (PDF o TXT, máx. 5 MB)'}
                    </p>
                    <p className="text-[11px] text-slate-500 dark:text-slate-400">
                      {cvFile
                        ? `${Math.max(1, Math.round(cvFile.size / 1024))} KB · Listo para analizar con IA`
                        : 'La IA leerá el contenido de tu archivo sin almacenarlo en disco.'}
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <label className="btn-secondary cursor-pointer text-xs">
                    <Upload className="h-3.5 w-3.5" />
                    {cvFile ? 'Cambiar archivo' : 'Seleccionar CV'}
                    <input
                      type="file"
                      accept=".pdf,.txt,application/pdf,text/plain"
                      onChange={handleSelectCvFile}
                      className="hidden"
                    />
                  </label>
                  {cvFile && (
                    <button
                      type="button"
                      onClick={() => setCvFile(null)}
                      aria-label="Quitar archivo CV"
                      className="rounded-lg border border-slate-200 p-2 text-slate-500 hover:bg-rose-50 hover:text-rose-600 dark:border-slate-700"
                    >
                      <X className="h-4 w-4" />
                    </button>
                  )}
                </div>
              </div>
            </div>

            <textarea
              rows={5}
              value={cvDraft}
              onChange={(e) => setCvDraft(e.target.value)}
              placeholder="O pega aquí el texto de tu CV (opcional si ya subiste un archivo)..."
              className="input-field"
            />
            <button
              type="button"
              disabled={coachLoading}
              onClick={handleAnalyzeCv}
              className="btn-primary"
            >
              <Sparkles className="h-4 w-4" /> Analizar mi CV
            </button>

            {coachLoading && <LoadingSpinner label="Analizando tu CV con IA..." />}

            {coachResult && !coachLoading && (
              <div className="space-y-4 rounded-xl border border-indigo-100 p-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className="text-sm font-extrabold text-nexa-slate">
                    Puntaje actual del CV:{' '}
                    <span className="text-nexa-primary">
                      {coachResult.puntajeCvActual > 0 ? `${coachResult.puntajeCvActual}/100` : 'No disponible'}
                    </span>
                  </p>
                  {coachResult.modo === 'respaldo' && (
                    <span className="text-[11px] font-semibold text-amber-600">
                      Modo respaldo: configura una API key de IA para un análisis en vivo.
                    </span>
                  )}
                </div>

                {coachResult.puntosFuertes.length > 0 && (
                  <div>
                    <p className="mb-1 text-xs font-bold text-nexa-deep">Puntos fuertes</p>
                    <ul className="list-disc space-y-1 pl-5 text-xs text-slate-700">
                      {coachResult.puntosFuertes.map((p) => (
                        <li key={p}>{p}</li>
                      ))}
                    </ul>
                  </div>
                )}

                {coachResult.mejorasPrioritarias.length > 0 && (
                  <div>
                    <p className="mb-2 text-xs font-bold text-nexa-deep">Mejoras prioritarias</p>
                    <ul className="space-y-2">
                      {coachResult.mejorasPrioritarias.map((m, i) => (
                        <li
                          key={`${m.seccion}-${i}`}
                          className="flex items-start gap-3 rounded-lg bg-nexa-soft/60 p-3 text-xs text-slate-700"
                        >
                          <span
                            className={`shrink-0 rounded-full px-2 py-0.5 text-[10px] font-bold uppercase ${IMPACTO_CLASES[m.impacto] ?? IMPACTO_CLASES.bajo}`}
                          >
                            {m.impacto}
                          </span>
                          <span>
                            <span className="font-bold">{m.seccion}:</span> {m.recomendacion}
                          </span>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}

                {coachResult.palabrasClaveSugeridas.length > 0 && (
                  <div>
                    <p className="mb-1 text-xs font-bold text-nexa-deep">Palabras clave sugeridas</p>
                    <div className="flex flex-wrap gap-1.5">
                      {coachResult.palabrasClaveSugeridas.map((k) => (
                        <span
                          key={k}
                          className="rounded-full bg-indigo-50 px-2.5 py-0.5 text-[11px] font-semibold text-nexa-deep"
                        >
                          {k}
                        </span>
                      ))}
                    </div>
                  </div>
                )}

                {coachResult.planAccion30Dias.length > 0 && (
                  <div>
                    <p className="mb-1 text-xs font-bold text-nexa-deep">Plan de acción 30 días</p>
                    <ol className="list-decimal space-y-1 pl-5 text-xs text-slate-700">
                      {coachResult.planAccion30Dias.map((p) => (
                        <li key={p}>{p}</li>
                      ))}
                    </ol>
                  </div>
                )}
              </div>
            )}
          </section>

          {/* Simulador de Entrevista: el único agente conversacional de este modo */}
          <div className="card-nexa flex h-[56vh] flex-col overflow-hidden p-0">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-indigo-100 bg-nexa-soft/70 px-4 py-3">
              <div className="flex items-center gap-2">
                <Bot className="h-5 w-5 text-nexa-primary" />
                <span className="text-xs font-bold text-nexa-deep">
                  Simulador de Entrevista (chat)
                </span>
              </div>
              <input
                type="text"
                value={puesto}
                onChange={(e) => setPuesto(e.target.value)}
                placeholder="Puesto objetivo"
                className="rounded-lg border border-indigo-200 bg-white px-2.5 py-1 text-xs text-nexa-slate focus:border-nexa-primary focus:outline-none"
              />
            </div>

            <div className="flex-1 space-y-3 overflow-y-auto p-4">
              {history.map((item) => (
                <div
                  key={item.id}
                  className={`flex flex-col ${item.role === 'user' ? 'items-end' : 'items-start'}`}
                >
                  {item.agentLabel && (
                    <span className="mb-1 text-[11px] font-bold text-nexa-primary">
                      {item.agentLabel}
                    </span>
                  )}
                  <div
                    className={`max-w-[90%] whitespace-pre-line rounded-2xl px-4 py-3 text-sm ${
                      item.role === 'user'
                        ? 'bg-nexa-primary text-white'
                        : 'bg-nexa-soft text-nexa-slate'
                    }`}
                  >
                    {item.content}
                  </div>
                </div>
              ))}
              {loading && <LoadingSpinner label="Generando respuesta con IA..." />}
            </div>

            <form onSubmit={handleAskChat} className="flex gap-2 border-t border-indigo-100 p-3">
              <input
                type="text"
                value={inputText}
                onChange={(e) => setInputText(e.target.value)}
                placeholder="Escribe tu respuesta de práctica o solicita preguntas..."
                className="input-field"
              />
              <button type="submit" disabled={loading} className="btn-primary shrink-0">
                <Send className="h-4 w-4" /> Enviar
              </button>
            </form>
          </div>
        </>
      )}

      {/* ==================== MODO ENTREVISTA POR VOZ ==================== */}
      {interactionMode === 'voice' && (
        <div className="space-y-4">
          {/* Barra de configuración de voz y puesto */}
          <div className="card-nexa flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
            <div className="flex flex-1 flex-wrap items-center gap-2.5">
              <label className="text-xs font-bold text-nexa-deep">Puesto a practicar:</label>
              <input
                type="text"
                value={puesto}
                onChange={(e) => setPuesto(e.target.value)}
                className="input-field max-w-xs py-1.5 text-xs"
              />
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <label className="inline-flex cursor-pointer items-center gap-2 text-xs font-semibold text-nexa-deep">
                <input
                  type="checkbox"
                  checked={voice.autoSpeak}
                  onChange={(e) => {
                    voice.setAutoSpeak(e.target.checked);
                    if (!e.target.checked) voice.stopSpeaking();
                  }}
                  className="h-4 w-4 rounded border-indigo-300 text-nexa-primary accent-nexa-primary"
                />
                <span>Leer respuestas en voz alta</span>
              </label>

              {voice.isSpeaking ? (
                <button
                  type="button"
                  onClick={voice.stopSpeaking}
                  className="btn-secondary px-2.5 py-1.5 text-xs"
                >
                  <VolumeX className="h-3.5 w-3.5" /> Silenciar
                </button>
              ) : (
                <button
                  type="button"
                  disabled={!voice.ttsSupported}
                  onClick={() => voice.speak(currentQuestion)}
                  className="btn-secondary px-2.5 py-1.5 text-xs"
                >
                  <Volume2 className="h-3.5 w-3.5" /> Escuchar pregunta
                </button>
              )}

              <button
                type="button"
                onClick={handleResetVoiceSession}
                className="rounded-lg border border-slate-200 p-1.5 text-slate-500 hover:bg-slate-50"
                title="Reiniciar entrevista"
              >
                <RotateCcw className="h-4 w-4" />
              </button>
            </div>
          </div>

          {/* Aviso visual de respaldo si no hay soporte de micrófono o permiso denegado */}
          {(!voice.sttSupported || voice.micError) && (
            <div className="flex items-start gap-2.5 rounded-xl border border-amber-200 bg-amber-50 p-3.5 text-xs text-amber-900">
              <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" />
              <div>
                <p className="font-bold">Aviso de micrófono (Web Speech API)</p>
                <p className="mt-0.5">
                  {voice.micError ||
                    'Tu navegador actual no soporta reconocimiento de voz nativo. Puedes usar Chrome/Edge para dictar con micrófono o escribir tu respuesta directamente en el cuadro inferior.'}
                </p>
              </div>
            </div>
          )}

          {/* Pregunta actual del entrevistador IA + retroalimentación */}
          <div className="rounded-2xl bg-nexa-deep p-6 text-white shadow-md">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-indigo-500/30 px-3 py-1 text-xs font-bold text-indigo-200">
                <Bot className="h-3.5 w-3.5" /> Entrevistador NexaFlow (es-CR)
              </span>
              {lastFeedback && (
                <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/25 px-3 py-1 text-xs font-extrabold text-emerald-300">
                  <Award className="h-3.5 w-3.5" /> Última respuesta:{' '}
                  {lastFeedback.puntuacion_respuesta}/100
                </span>
              )}
            </div>

            {lastFeedback && (
              <div className="mt-3 rounded-xl bg-white/10 p-3 text-xs leading-relaxed text-indigo-100">
                <strong className="text-nexa-glow">Retroalimentación:</strong>{' '}
                {lastFeedback.retroalimentacion_breve}
              </div>
            )}

            <p className="mt-4 text-base font-bold leading-relaxed sm:text-lg">
              &ldquo;{currentQuestion}&rdquo;
            </p>
          </div>

          {/* Controles de Micrófono y Transcripción en tiempo real */}
          <div className="card-nexa space-y-4">
            <div className="flex flex-col items-center gap-3 py-2 text-center">
              <button
                type="button"
                disabled={loading || !voice.sttSupported}
                onClick={voice.isListening ? voice.stopListening : voice.startListening}
                className={`flex h-20 w-20 items-center justify-center rounded-full text-white shadow-lg transition-all focus:outline-none focus:ring-4 disabled:cursor-not-allowed disabled:opacity-50 ${
                  voice.isListening
                    ? 'animate-pulse bg-rose-600 shadow-rose-500/40 ring-4 ring-rose-300'
                    : 'bg-nexa-primary hover:bg-nexa-glow focus:ring-nexa-glow/40'
                }`}
                aria-label={voice.isListening ? 'Detener micrófono' : 'Hablar respuesta'}
              >
                {voice.isListening ? (
                  <MicOff className="h-8 w-8" />
                ) : (
                  <Mic className="h-8 w-8" />
                )}
              </button>

              <p className="text-xs font-bold text-nexa-deep">
                {voice.isListening
                  ? 'Escuchando en español (es-CR)... haz clic para pausar'
                  : 'Presiona el micrófono para responder hablando'}
              </p>
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-600">
                Transcripción en tiempo real (puedes editarla o escribir aquí):
              </label>
              <textarea
                rows={4}
                value={
                  voice.interimTranscript
                    ? `${voice.transcript} ${voice.interimTranscript}`.trim()
                    : voice.transcript
                }
                onChange={(e) => voice.setTranscript(e.target.value)}
                placeholder="Tu respuesta hablada aparecerá aquí en tiempo real..."
                className="input-field"
              />
            </div>

            {loading && <LoadingSpinner label="Evaluando respuesta y preparando siguiente pregunta..." />}

            <div className="flex flex-wrap items-center justify-between gap-2">
              <button
                type="button"
                onClick={voice.resetTranscript}
                className="btn-secondary text-xs"
              >
                Limpiar texto
              </button>
              <button
                type="button"
                disabled={loading}
                onClick={handleSubmitVoiceAnswer}
                className="btn-primary text-xs"
              >
                <Send className="h-4 w-4" /> Enviar respuesta y continuar entrevista
              </button>
            </div>
          </div>

          {/* Historial de turnos de la entrevista */}
          {voiceHistory.length > 1 && (
            <div className="card-nexa space-y-2.5">
              <h3 className="text-xs font-extrabold uppercase tracking-wide text-slate-500">
                Historial de la sesión ({voiceHistory.length} intervenciones)
              </h3>
              <div className="max-h-56 space-y-2 overflow-y-auto text-xs">
                {voiceHistory.map((turn, idx) => (
                  <div
                    key={`${turn.rol}-${idx}`}
                    className={`rounded-xl p-3 ${
                      turn.rol === 'candidato'
                        ? 'bg-nexa-primary text-white'
                        : 'bg-nexa-soft text-nexa-deep'
                    }`}
                  >
                    <span className="font-bold capitalize">{turn.rol}:</span> {turn.contenido}
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
};

export default CandidateAiHelpPage;
