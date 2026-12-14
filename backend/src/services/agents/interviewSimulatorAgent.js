const aiAuditModel = require('../../models/aiAuditModel');
const chatbotHistoryModel = require('../../models/chatbotHistoryModel');
const { runAgent, hasAnyAiProvider } = require('../aiClient');
const {
  buscarContextoRAG,
  obtenerHistorialEntrevista,
  guardarTurnoEntrevista,
} = require('../driveRagService');

const VOICE_QUESTION_BANK = [
  '¿Cómo estructurarías la autenticación y el control de permisos por rol en una aplicación crítica para el puesto?',
  'Cuéntame de una ocasión compleja en un proyecto (usando situación, tarea, acción y resultado) donde resolviste un problema técnico o de equipo bajo presión.',
  '¿Qué estrategias utilizas para asegurar la calidad del código, el rendimiento y la protección de datos personales como la Ley N.º 8968?',
  'Si te incorporas a este equipo la próxima semana, ¿cómo abordarías tus primeros 30 días para generar impacto medible?',
];

const buildVoiceFallback = ({ puesto, respuestaTranscrita, historialEntrevista = [] }) => {
  const text = String(respuestaTranscrita || '').trim();
  const wordCount = text ? text.split(/\s+/).length : 0;
  const hasImpactKeywords = /(logre|mejore|reduje|implemente|disene|equipo|cliente|seguridad|pruebas|sql|api|react|node)/i.test(
    text
  );

  let puntuacion = 78;
  if (wordCount >= 25) puntuacion += 8;
  if (wordCount >= 45) puntuacion += 5;
  if (hasImpactKeywords) puntuacion += 6;
  puntuacion = Math.min(97, Math.max(65, puntuacion));

  const turnIndex = Array.isArray(historialEntrevista) ? historialEntrevista.length : 0;
  const siguientePregunta = VOICE_QUESTION_BANK[turnIndex % VOICE_QUESTION_BANK.length];

  const retroalimentacion =
    wordCount < 12
      ? `Buen punto de partida para ${puesto}. Te recomiendo ampliar tu respuesta usando el método STAR (Situación, Tarea, Acción y Resultado) con un ejemplo concreto.`
      : `Excelente claridad en tu respuesta para ${puesto}. Se percibe buen criterio práctico; para destacar aún más, incluye una métrica o resultado cuantificable de tu aporte.`;

  return {
    puesto,
    retroalimentacion_breve: retroalimentacion,
    puntuacion_respuesta: puntuacion,
    siguiente_pregunta: siguientePregunta,
    preguntasTecnicas: [
      {
        pregunta: siguientePregunta,
        queEvalua: 'Criterio técnico y resolución de problemas',
        pistaRespuestaIdeal: 'Explica arquitectura, trade-offs y validación.',
      },
    ],
    preguntasConductuales: [
      {
        pregunta: VOICE_QUESTION_BANK[1],
        competencia: 'Liderazgo y resolución bajo presión',
        guiaStar: 'Situación, Tarea, Acción y Resultado medible.',
      },
    ],
    retroalimentacionRespuestaPrevia: retroalimentacion,
  };
};

/**
 * Agente 6: interviewSimulatorAgent (con RAG desde Google Drive + Memoria persistente en MySQL)
 * Simula entrevistas técnicas y conductuales (modo texto y modo voz multimodal).
 */
const runInterviewSimulatorAgent = async ({
  puesto,
  nivel = 'Mid',
  descripcionVacante = '',
  respuestaPreviaCandidato = null,
  respuestaTranscrita = null,
  historialEntrevista = [],
  modoVoz = false,
  idVacante = null,
  usuarioId = null,
}) => {
  const answerText = respuestaTranscrita || respuestaPreviaCandidato;

  // 1. Recuperar contexto RAG de criterios y preguntas estándar desde `documentos_rag`
  let ragContext = { contextoTexto: '', fragmentos: [], fuentes: [] };
  try {
    ragContext = await buscarContextoRAG(`${puesto} ${answerText || ''}`.trim(), 'entrevistas', 4);
  } catch (_) {
    // No bloquear la entrevista si la tabla RAG está vacía o inaccesible en tests
  }

  // 2. Recuperar los últimos 10 mensajes del candidato desde `historial_entrevistas_ia`
  let persistedHistory = [];
  if (usuarioId) {
    try {
      persistedHistory = await obtenerHistorialEntrevista(usuarioId, 10);
    } catch (_) {
      persistedHistory = [];
    }
  }

  const effectiveHistory =
    persistedHistory.length > 0
      ? persistedHistory
      : Array.isArray(historialEntrevista)
        ? historialEntrevista.slice(-10)
        : [];

  // Respaldo inteligente en modo voz si no hay API Key configurada (siempre registra bitácora)
  if (modoVoz && !hasAnyAiProvider()) {
    const startedAt = Date.now();
    const resultado = buildVoiceFallback({
      puesto,
      respuestaTranscrita: answerText,
      historialEntrevista: effectiveHistory,
    });
    const latenciaMs = Date.now() - startedAt;

    const fallbackReply = `${resultado.retroalimentacion_breve} | Siguiente pregunta: ${resultado.siguiente_pregunta}`;
    try {
      await guardarTurnoEntrevista({
        usuarioId,
        idVacante,
        mensajeUsuario: answerText,
        respuestaIa: fallbackReply,
      });
    } catch (_) {
      // Silenciar fallo secundario de memoria
    }

    try {
      await chatbotHistoryModel.saveExchange({
        usuarioId,
        chatbot: 'simulador_entrevista',
        contextoId: puesto,
        mensajeUsuario: answerText,
        respuestaIa: fallbackReply,
        modeloUsado: 'nexaflow-voice-interviewer-v1',
      });
    } catch (_) {
      // Silenciar fallo secundario de historial unificado
    }

    let auditLog = null;
    try {
      auditLog = await aiAuditModel.logUsage({
        usuarioId,
        agente: 'interviewSimulatorAgent',
        modelo: 'nexaflow-voice-interviewer-v1',
        promptResumen: `Entrevista por voz (${puesto}) — Turno ${effectiveHistory.length + 1}`,
        entrada: {
          puesto,
          modoVoz: true,
          longitudRespuesta: String(answerText || '').length,
          fuentesRag: ragContext.fuentes,
        },
        salida: resultado,
        latenciaMs,
        estado: 'exito',
      });
    } catch (_) {
      // Silenciar fallo secundario de bitácora
    }

    return {
      agente: 'interviewSimulatorAgent',
      modelo: 'nexaflow-voice-interviewer-v1',
      latenciaMs,
      bitacoraId: auditLog ? auditLog.id : null,
      fuentesRag: ragContext.fuentes,
      mensajesEnMemoria: effectiveHistory.length,
      resultado,
    };
  }

  const systemPrompt = `Eres un entrevistador técnico y de talento humano senior en NexaFlow Costa Rica.
Evalúa la respuesta del candidato según el puesto, la rúbrica oficial de la empresa (si hay contexto RAG disponible) y el historial persistente de la entrevista, sin repetir preguntas ya hechas.
Usa retroalimentación breve y natural pensada para leerse en voz alta en español.
Devuelve ÚNICAMENTE un JSON válido con esta estructura exacta:
{
  "puesto": string,
  "retroalimentacion_breve": string,
  "puntuacion_respuesta": number (entero de 0 a 100),
  "siguiente_pregunta": string,
  "preguntasTecnicas": [
    { "pregunta": string, "queEvalua": string, "pistaRespuestaIdeal": string }
  ],
  "preguntasConductuales": [
    { "pregunta": string, "competencia": string, "guiaStar": string }
  ],
  "retroalimentacionRespuestaPrevia": string | null,
  "fuentesConsultadas": string[]
}`;

  const historySummary =
    effectiveHistory.length > 0
      ? effectiveHistory
          .map((h) => `${h.rol || h.role}: ${h.contenido || h.content}`)
          .join('\n')
      : 'Inicio de la entrevista';

  const ragBlock = ragContext.contextoTexto
    ? `\nCriterios y preguntas estándar de la empresa (RAG Google Drive — cita las fuentes en fuentesConsultadas):\n${ragContext.contextoTexto}\n`
    : '\nCriterios estándar de la empresa (RAG): Sin documentos sincronizados aún; usa mejores prácticas de ingeniería.\n';

  const userPrompt = `Puesto aplicado: ${puesto}
Nivel: ${nivel}
Modo: ${modoVoz ? 'Entrevista por Voz (respuestas breves y naturales para síntesis de voz)' : 'Chat'}
Contexto de la vacante: ${descripcionVacante || 'Estándar de la industria'}
${ragBlock}
Memoria reciente de la entrevista (últimos ${effectiveHistory.length} mensajes — NO repitas preguntas previas):
${historySummary}

Respuesta del candidato: ${answerText || 'El candidato está iniciando la entrevista, formula la primera pregunta.'}`;

  const agentResponse = await runAgent({
    id_usuario: usuarioId,
    nombre_agente: 'interviewSimulatorAgent',
    proveedorPreferido: 'groq',
    systemPrompt,
    userPrompt,
    jsonMode: true,
    temperature: 0.45,
    inputPayload: {
      puesto,
      nivel,
      modoVoz,
      turnosHistorial: effectiveHistory.length,
      fuentesRag: ragContext.fuentes,
      tieneRespuestaPrevia: Boolean(answerText),
    },
  });

  // 3. Guardar turno (usuario + asistente) en `historial_entrevistas_ia` y `historial_chatbots_ia`
  if (agentResponse?.resultado) {
    const r = agentResponse.resultado;
    const assistantText = [r.retroalimentacion_breve, r.siguiente_pregunta]
      .filter(Boolean)
      .join(' | ');

    if (usuarioId) {
      try {
        await guardarTurnoEntrevista({
          usuarioId,
          idVacante,
          mensajeUsuario: answerText,
          respuestaIa: assistantText,
        });
      } catch (_) {
        // No interrumpir respuesta si falla el guardado de historial
      }
    }

    try {
      await chatbotHistoryModel.saveExchange({
        usuarioId,
        chatbot: 'simulador_entrevista',
        contextoId: puesto,
        mensajeUsuario: answerText,
        respuestaIa: assistantText,
        modeloUsado: agentResponse?.modelo || null,
      });
    } catch (_) {
      // No interrumpir respuesta si falla el guardado unificado
    }
  }

  return {
    ...agentResponse,
    fuentesRag: ragContext.fuentes,
    mensajesEnMemoria: effectiveHistory.length,
  };
};

module.exports = { runInterviewSimulatorAgent };
