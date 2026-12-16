import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Send, X, Trash2, Sparkles } from 'lucide-react';
import axiosClient from '../../api/axiosClient';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';

interface ChatItem {
  id: string;
  rol: 'user' | 'assistant';
  contenido: string;
  modelo?: string;
  fuentesRag?: string[];
}

interface RoleBotConfig {
  chatbotKey: 'admin_copilot' | 'portal_reclutador' | 'portal_candidato';
  endpoint: string;
  headerTitle: string;
  headerSubtitle: string;
  buttonLabel: string;
  welcomeMessage: string;
  resetMessage: string;
  placeholder: string;
  quickPrompts: string[];
}

const cleanChatText = (text: string): string =>
  String(text || '')
    .replace(/\*\*(.*?)\*\*/g, '$1')
    .replace(/__(.*?)__/g, '$1')
    .replace(/^\s*\*\s+/gm, '- ')
    .replace(/^#{1,6}\s+/gm, '')
    .replace(/\*/g, '')
    .replace(/`/g, '');

const getRoleBotConfig = (rol?: string): RoleBotConfig => {
  if (rol === 'admin') {
    return {
      chatbotKey: 'admin_copilot',
      endpoint: '/ai/admin-chat',
      headerTitle: 'Nexo · Asistente Admin',
      headerSubtitle: 'Asistente Ejecutivo en vivo',
      buttonLabel: 'Nexo · Admin IA',
      welcomeMessage:
        'Hola, soy Nexo, tu asistente ejecutivo de NexaFlow. Solo respondo consultas sobre la plataforma: métricas de vacantes, postulaciones, indicadores financieros, cumplimiento legal y políticas internas. ¿Qué deseas consultar?',
      resetMessage:
        'Conversación reiniciada. Soy Nexo: pregúntame sobre el embudo, vacantes, indicadores financieros, cumplimiento legal o el panel de Administración.',
      placeholder: 'Consulta sobre NexaFlow, métricas o auditoría...',
      quickPrompts: [
        '¿Cuál es el estado actual del embudo y vacantes?',
        'Resumen de auditoría Ley N.º 8968',
        '¿Qué agentes de IA se han usado más?',
      ],
    };
  }

  if (rol === 'reclutador') {
    return {
      chatbotKey: 'portal_reclutador',
      endpoint: '/agents/portal-chat',
      headerTitle: 'Nexo · Guía Reclutador',
      headerSubtitle: 'Asistente del Portal de Reclutamiento',
      buttonLabel: 'Nexo · Reclutador',
      welcomeMessage:
        'Hola, soy Nexo, tu asistente de NexaFlow. Solo respondo preguntas sobre el uso de esta página: publicar vacantes, Embudo Kanban, entrevistas, Comparador de Candidatos, Banners, CV Ciego y Archivo. ¿En qué te ayudo?',
      resetMessage:
        'Conversación reiniciada. Soy Nexo: pregúntame cómo usar cualquier herramienta del Portal de Reclutamiento.',
      placeholder: 'Pregunta cómo usar el portal de reclutamiento...',
      quickPrompts: [
        '¿Cómo diseño y guardo un banner de vacante?',
        '¿Cómo funciona el Embudo Kanban?',
        '¿Para qué sirve el módulo Archivo y CV Ciego?',
      ],
    };
  }

  return {
    chatbotKey: 'portal_candidato',
    endpoint: '/agents/portal-chat',
    headerTitle: 'Nexo · Guía Candidato',
    headerSubtitle: 'Asistente del Portal del Candidato',
    buttonLabel: 'Nexo · Ayuda',
    welcomeMessage:
      'Hola, soy Nexo, tu asistente de NexaFlow. Solo respondo dudas sobre esta página: cómo postular con CV en PDF, usar Mi Ruta Profesional, Coach IA, entrevistas o tus derechos ARCO. ¿En qué te ayudo?',
    resetMessage:
      'Conversación reiniciada. Soy Nexo: pregúntame sobre vacantes, postulaciones, Mi Ruta Profesional, Coach IA o Privacidad ARCO.',
    placeholder: 'Pregunta sobre vacantes, postulación o tu ruta...',
    quickPrompts: [
      '¿Cómo postulo a una vacante con mi CV en PDF?',
      '¿Cómo funciona Mi Ruta Profesional?',
      '¿Dónde reviso mis entrevistas y derechos ARCO?',
    ],
  };
};

const AdminChatbotWidget: React.FC = () => {
  const { user } = useAuth();
  const toast = useToast();

  const config = useMemo(() => getRoleBotConfig(user?.rol), [user?.rol]);

  const [open, setOpen] = useState(false);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [historyLoadedFor, setHistoryLoadedFor] = useState<string | null>(null);
  const [messages, setMessages] = useState<ChatItem[]>([
    {
      id: 'welcome',
      rol: 'assistant',
      contenido: config.welcomeMessage,
      modelo: 'Nexo',
    },
  ]);

  const scrollRef = useRef<HTMLDivElement | null>(null);

  // Reiniciar mensaje de bienvenida si cambia el usuario/rol
  useEffect(() => {
    setMessages([
      {
        id: 'welcome',
        rol: 'assistant',
        contenido: config.welcomeMessage,
        modelo: 'Nexo',
      },
    ]);
    setHistoryLoadedFor(null);
  }, [config.chatbotKey, config.welcomeMessage, user?.id]);

  // Cargar historial persistente del rol al abrir el chat
  useEffect(() => {
    const loadKey = `${user?.id || ''}:${config.chatbotKey}`;
    if (!open || !user?.id || historyLoadedFor === loadKey) return;
    let active = true;
    axiosClient
      .get(`/agents/chat-historial/${config.chatbotKey}?limite=20`)
      .then(({ data }) => {
        if (!active) return;
        const rows = Array.isArray(data?.data) ? data.data : [];
        if (rows.length > 0) {
          const saved: ChatItem[] = rows.map(
            (r: { id_mensaje: number; rol: 'user' | 'assistant'; contenido: string }) => ({
              id: `db-${r.id_mensaje}`,
              rol: r.rol,
              contenido: r.contenido,
              modelo: r.rol === 'assistant' ? 'Nexo' : undefined,
            })
          );
          setMessages((prev) => [prev[0], ...saved]);
        }
        setHistoryLoadedFor(loadKey);
      })
      .catch(() => {
        if (active) setHistoryLoadedFor(loadKey);
      });
    return () => {
      active = false;
    };
  }, [open, historyLoadedFor, user?.id, config.chatbotKey]);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages, open, loading]);

  if (!user) {
    return null;
  }

  const sendMessage = async (textOverride?: string) => {
    const text = (textOverride ?? input).trim();
    if (!text || loading) return;

    const userMsg: ChatItem = {
      id: `u-${Date.now()}`,
      rol: 'user',
      contenido: text,
    };

    const nextHistory = [...messages, userMsg];
    setMessages(nextHistory);
    if (!textOverride) setInput('');
    setLoading(true);

    try {
      const payloadHistory = nextHistory
        .filter((m) => m.id !== 'welcome')
        .slice(-8)
        .map((m) => ({ rol: m.rol, contenido: m.contenido }));

      const { data } = await axiosClient.post(config.endpoint, {
        mensaje: text,
        historial: payloadHistory.slice(0, -1),
      });

      const resData = data?.data || {};
      const assistantMsg: ChatItem = {
        id: `a-${Date.now()}`,
        rol: 'assistant',
        contenido: resData.respuesta || 'No se recibió respuesta en este momento.',
        modelo: 'Nexo',
        fuentesRag: Array.isArray(resData.fuentes_rag) ? resData.fuentes_rag : [],
      };
      setMessages((prev) => [...prev, assistantMsg]);
    } catch (err: unknown) {
      const apiErr = err as { response?: { data?: { error?: { message?: string } } } };
      toast.error(
        'Error en Nexo',
        apiErr?.response?.data?.error?.message || 'No fue posible procesar tu consulta en este momento.'
      );
      setMessages((prev) => [
        ...prev,
        {
          id: `err-${Date.now()}`,
          rol: 'assistant',
          contenido: 'No pude completar tu consulta en este momento. Intenta nuevamente en unos segundos.',
          modelo: 'Nexo',
        },
      ]);
    } finally {
      setLoading(false);
    }
  };

  const clearConversation = () => {
    setMessages([
      {
        id: 'welcome',
        rol: 'assistant',
        contenido: config.resetMessage,
        modelo: 'Nexo',
      },
    ]);
  };

  return (
    <div className="fixed bottom-5 right-5 z-50 flex flex-col items-end">
      {open && (
        <div className="mb-3 flex h-[520px] w-[360px] max-w-[calc(100vw-2rem)] flex-col overflow-hidden rounded-2xl border border-indigo-200 bg-white shadow-2xl shadow-indigo-950/20">
          {/* Header institucional */}
          <div className="flex items-center justify-between bg-[#1E1B4B] px-4 py-3 text-white">
            <div className="flex items-center gap-2.5">
              <img
                src="/nexo-mascot.jpg"
                alt="Mascota Nexo — Asistente NexaFlow"
                className="h-9 w-9 rounded-full border-2 border-[#818CF8]/70 bg-[#1E1B4B] object-cover shadow-sm"
              />
              <div>
                <p className="text-xs font-extrabold leading-tight">{config.headerTitle}</p>
                <p className="flex items-center gap-1 text-[10px] text-indigo-200">
                  <Sparkles className="h-3 w-3 text-[#818CF8]" /> {config.headerSubtitle}
                </p>
              </div>
            </div>
            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={clearConversation}
                className="rounded-lg p-1.5 text-indigo-200 hover:bg-white/10 hover:text-white"
                title="Limpiar conversación"
              >
                <Trash2 className="h-3.5 w-3.5" />
              </button>
              <button
                type="button"
                onClick={() => setOpen(false)}
                className="rounded-lg p-1.5 text-indigo-200 hover:bg-white/10 hover:text-white"
                title="Cerrar"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          </div>

          {/* Chips de preguntas rápidas */}
          <div className="flex flex-wrap gap-1.5 border-b border-indigo-100 bg-nexa-soft px-3 py-2.5 dark:!border-slate-700 dark:!bg-slate-900">
            {config.quickPrompts.map((q) => (
              <button
                key={q}
                type="button"
                disabled={loading}
                onClick={() => sendMessage(q)}
                className="rounded-full border border-indigo-200 bg-indigo-50 px-3 py-1.5 text-[11px] font-semibold text-nexa-deep transition-colors hover:border-[#4338CA] hover:bg-indigo-100 disabled:opacity-50 dark:!border-indigo-400/50 dark:!bg-indigo-950/90 dark:!text-indigo-100 dark:hover:!border-indigo-300 dark:hover:!bg-indigo-800"
              >
                {q}
              </button>
            ))}
          </div>

          {/* Historial de mensajes */}
          <div ref={scrollRef} className="flex-1 space-y-3 overflow-y-auto bg-slate-50/70 p-3">
            {messages.map((msg) => (
              <div
                key={msg.id}
                className={`flex flex-col ${msg.rol === 'user' ? 'items-end' : 'items-start'}`}
              >
                <div
                  className={`max-w-[88%] whitespace-pre-line rounded-2xl px-3.5 py-2.5 text-xs leading-relaxed ${
                    msg.rol === 'user'
                      ? 'rounded-br-sm bg-[#4338CA] text-white'
                      : 'rounded-bl-sm border border-indigo-100 bg-white text-slate-800 shadow-sm'
                  }`}
                >
                  {msg.rol === 'assistant' ? cleanChatText(msg.contenido) : msg.contenido}
                </div>
                {msg.rol === 'assistant' && msg.modelo && (
                  <div className="mt-1 flex flex-wrap items-center gap-1.5 px-1">
                    <span className="inline-flex items-center gap-1 font-mono text-[10px] text-slate-400">
                      <Sparkles className="h-2.5 w-2.5 text-[#818CF8]" />
                      {msg.modelo}
                    </span>
                    {msg.fuentesRag && msg.fuentesRag.length > 0 && (
                      <span className="rounded bg-indigo-50 px-1.5 py-0.5 text-[9px] font-semibold text-nexa-primary">
                        Fuentes: {msg.fuentesRag.join(', ')}
                      </span>
                    )}
                  </div>
                )}
              </div>
            ))}

            {loading && (
              <div className="flex items-start">
                <div className="rounded-2xl rounded-bl-sm border border-indigo-100 bg-white px-3.5 py-2 text-xs text-slate-500">
                  Nexo está analizando tu consulta...
                </div>
              </div>
            )}
          </div>

          {/* Input */}
          <form
            onSubmit={(e) => {
              e.preventDefault();
              sendMessage();
            }}
            className="flex items-center gap-2 border-t border-indigo-100 bg-white p-2.5"
          >
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder={config.placeholder}
              className="input-field flex-1 py-2 text-xs"
              disabled={loading}
            />
            <button
              type="submit"
              disabled={loading || !input.trim()}
              className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#4338CA] text-white transition-colors hover:bg-[#1E1B4B] disabled:opacity-50"
              aria-label="Enviar consulta"
            >
              <Send className="h-4 w-4" />
            </button>
          </form>
        </div>
      )}

      {/* Botón flotante institucional (#1E1B4B) con mascota Nexo */}
      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        className="flex items-center gap-2.5 rounded-full border border-[#818CF8]/40 bg-[#1E1B4B] py-2 pl-2 pr-4 text-xs font-extrabold text-white shadow-xl shadow-indigo-950/30 transition-transform hover:scale-[1.03] hover:bg-[#4338CA]"
      >
        <img
          src="/nexo-mascot.jpg"
          alt="Nexo"
          className="h-8 w-8 rounded-full border border-[#818CF8]/60 bg-[#1E1B4B] object-cover"
        />
        <span>{config.buttonLabel}</span>
      </button>
    </div>
  );
};

export default AdminChatbotWidget;
