import React, { useState } from 'react';
import { Bot, Sparkles, Send, MessageSquareCode } from 'lucide-react';
import axiosClient from '../../api/axiosClient';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import LoadingSpinner from '../../components/LoadingSpinner';

type AgentMode = 'careerCoachAgent' | 'interviewSimulatorAgent';

interface AiChatEntry {
  id: string;
  role: 'user' | 'assistant';
  agentLabel?: string;
  content: string;
}

const CandidateAiHelpPage: React.FC = () => {
  const { user } = useAuth();
  const toast = useToast();

  const [mode, setMode] = useState<AgentMode>('careerCoachAgent');
  const [puesto, setPuesto] = useState('Desarrollador Full Stack Senior');
  const [inputText, setInputText] = useState('');
  const [loading, setLoading] = useState(false);
  const [history, setHistory] = useState<AiChatEntry[]>([
    {
      id: 'welcome',
      role: 'assistant',
      agentLabel: 'NexaFlow IA',
      content:
        '¡Hola! Selecciona entre Coach de Carrera (mejoras para tu CV) o Simulador de Entrevista (preguntas técnicas y conductuales STAR). Recuerda que las respuestas de IA son orientativas.',
    },
  ]);

  const handleAskAgent = async (e: React.FormEvent) => {
    e.preventDefault();
    const promptText = inputText.trim() || user?.cv_texto || '';
    if (!promptText) {
      toast.warning('Ingresa texto', 'Escribe tu consulta, CV o respuesta de entrevista.');
      return;
    }

    setHistory((prev) => [
      ...prev,
      { id: `u-${Date.now()}`, role: 'user', content: promptText },
    ]);
    setInputText('');
    setLoading(true);

    try {
      if (mode === 'careerCoachAgent') {
        const { data } = await axiosClient.post('/agents/career-coach', {
          cvTexto: promptText,
          objetivoProfesional: puesto,
          habilidadesActuales: user?.habilidades || [],
        });
        const r = data.data?.resultado;
        const formatted = `Puntaje actual estimado: ${r?.puntajeCvActual ?? 82}/100\n\nPuntos fuertes:\n• ${(r?.puntosFuertes || []).join('\n• ')}\n\nMejoras prioritarias:\n• ${(r?.mejorasPrioritarias || []).map((m: { seccion: string; recomendacion: string }) => `${m.seccion}: ${m.recomendacion}`).join('\n• ')}`;
        setHistory((prev) => [
          ...prev,
          { id: `a-${Date.now()}`, role: 'assistant', agentLabel: 'Coach de Carrera', content: formatted },
        ]);
      } else {
        const { data } = await axiosClient.post('/agents/interview-simulator', {
          puesto,
          nivel: 'Senior',
          respuestaPreviaCandidato: promptText,
        });
        const r = data.data?.resultado;
        const formatted = `Preguntas técnicas:\n• ${(r?.preguntasTecnicas || []).map((p: { pregunta: string }) => p.pregunta).join('\n• ')}\n\nPreguntas conductuales (STAR):\n• ${(r?.preguntasConductuales || []).map((p: { pregunta: string }) => p.pregunta).join('\n• ')}${r?.retroalimentacionRespuestaPrevia ? `\n\nRetroalimentación: ${r.retroalimentacionRespuestaPrevia}` : ''}`;
        setHistory((prev) => [
          ...prev,
          {
            id: `a-${Date.now()}`,
            role: 'assistant',
            agentLabel: 'Simulador de Entrevista',
            content: formatted,
          },
        ]);
      }
    } catch {
      const fallback =
        mode === 'careerCoachAgent'
          ? 'Sugerencia (modo local — configura AI_API_KEY en backend/.env para IA en vivo):\n• Cuantifica tus logros con métricas (% de mejora, tiempos reducidos).\n• Destaca tecnologías clave al inicio del CV: React, TypeScript, Node.js, PostgreSQL.\n• Incluye enlace a GitHub o portafolio técnico.'
          : `Simulación para ${puesto} (modo local — configura AI_API_KEY en backend/.env para IA en vivo):\n• Técnica: ¿Cómo diseñarías autenticación JWT segura con control de roles en servidor?\n• Conductual (STAR): Cuéntame de una ocasión donde resolviste un cuello de botella crítico en producción.`;
      setHistory((prev) => [
        ...prev,
        {
          id: `a-${Date.now()}`,
          role: 'assistant',
          agentLabel:
            mode === 'careerCoachAgent'
              ? 'Coach de Carrera (respaldo)'
              : 'Simulador de Entrevista (respaldo)',
          content: fallback,
        },
      ]);
      toast.info('Respuesta en modo respaldo', 'Configura AI_API_KEY en backend/.env para respuestas en vivo.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-2xl font-extrabold text-nexa-slate">Centro de Ayuda & Coach IA</h1>
        <p className="text-sm text-slate-500">
          Recibe recomendaciones para mejorar tu CV y practica entrevistas técnicas y conductuales.
        </p>
      </div>

      {/* Selector de agente */}
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <button
          type="button"
          onClick={() => setMode('careerCoachAgent')}
          className={`flex items-center gap-3 rounded-xl border-2 p-4 text-left transition-all ${
            mode === 'careerCoachAgent'
              ? 'border-nexa-primary bg-nexa-soft text-nexa-deep'
              : 'border-slate-200 bg-white text-slate-600'
          }`}
        >
          <Sparkles className="h-5 w-5 text-nexa-primary" />
          <div>
            <p className="text-sm font-bold">Coach de Carrera (CV)</p>
            <p className="text-xs opacity-80">Analiza tu perfil y sugiere mejoras priorizadas.</p>
          </div>
        </button>

        <button
          type="button"
          onClick={() => setMode('interviewSimulatorAgent')}
          className={`flex items-center gap-3 rounded-xl border-2 p-4 text-left transition-all ${
            mode === 'interviewSimulatorAgent'
              ? 'border-nexa-primary bg-nexa-soft text-nexa-deep'
              : 'border-slate-200 bg-white text-slate-600'
          }`}
        >
          <MessageSquareCode className="h-5 w-5 text-nexa-primary" />
          <div>
            <p className="text-sm font-bold">Simulador de Entrevista</p>
            <p className="text-xs opacity-80">Preguntas técnicas y conductuales STAR por puesto.</p>
          </div>
        </button>
      </div>

      {/* Chat IA */}
      <div className="card-nexa flex h-[56vh] flex-col overflow-hidden p-0">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-indigo-100 bg-nexa-soft/70 px-4 py-3">
          <div className="flex items-center gap-2">
            <Bot className="h-5 w-5 text-nexa-primary" />
            <span className="text-xs font-bold text-nexa-deep">
              Modo activo:{' '}
              {mode === 'careerCoachAgent' ? 'Coach de Carrera' : 'Simulador de Entrevista'}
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

        <form onSubmit={handleAskAgent} className="flex gap-2 border-t border-indigo-100 p-3">
          <input
            type="text"
            value={inputText}
            onChange={(e) => setInputText(e.target.value)}
            placeholder={
              mode === 'careerCoachAgent'
                ? 'Pega texto de tu CV o haz clic en Enviar para usar tu perfil...'
                : 'Escribe tu respuesta de práctica o solicita preguntas...'
            }
            className="input-field"
          />
          <button type="submit" disabled={loading} className="btn-primary shrink-0">
            <Send className="h-4 w-4" /> Enviar
          </button>
        </form>
      </div>
    </div>
  );
};

export default CandidateAiHelpPage;
