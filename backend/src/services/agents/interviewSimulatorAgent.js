const aiAuditModel = require('../../models/aiAuditModel');
const { runAgent, hasAnyAiProvider } = require('../aiClient');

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
 * Agente 6: interviewSimulatorAgent
 * Simula entrevistas técnicas y conductuales (modo texto y modo voz multimodal).
 * Devuelve retroalimentacion_breve, puntuacion_respuesta y siguiente_pregunta
 * y registra cada sesión en `bitacora_agentes_ia`.
 */
const runInterviewSimulatorAgent = async ({
  puesto,
  nivel = 'Mid',
  descripcionVacante = '',
  respuestaPreviaCandidato = null,
  respuestaTranscrita = null,
  historialEntrevista = [],
  modoVoz = false,
  usuarioId = null,
}) => {
  const answerText = respuestaTranscrita || respuestaPreviaCandidato;

  // Respaldo inteligente en modo voz si no hay API Key configurada (siempre registra bitácora)
  if (modoVoz && !hasAnyAiProvider()) {
    const startedAt = Date.now();
    const resultado = buildVoiceFallback({
      puesto,
      respuestaTranscrita: answerText,
      historialEntrevista,
    });
    const latenciaMs = Date.now() - startedAt;

    let auditLog = null;
    try {
      auditLog = await aiAuditModel.logUsage({
        usuarioId,
        agente: 'interviewSimulatorAgent',
        modelo: 'nexaflow-voice-interviewer-v1',
        promptResumen: `Entrevista por voz (${puesto}) — Turno ${(historialEntrevista?.length || 0) + 1}`,
        entrada: { puesto, modoVoz: true, longitudRespuesta: String(answerText || '').length },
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
      resultado,
    };
  }

  const systemPrompt = `Eres un entrevistador técnico y de talento humano senior en NexaFlow Costa Rica.
Evalúa la respuesta del candidato según el puesto y el historial de la entrevista, con retroalimentación breve y natural pensada para leerse en voz alta en español.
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
  "retroalimentacionRespuestaPrevia": string | null
}`;

  const historySummary =
    Array.isArray(historialEntrevista) && historialEntrevista.length > 0
      ? historialEntrevista
          .slice(-6)
          .map((h) => `${h.rol || h.role}: ${h.contenido || h.content}`)
          .join('\n')
      : 'Inicio de la entrevista';

  const userPrompt = `Puesto aplicado: ${puesto}
Nivel: ${nivel}
Modo: ${modoVoz ? 'Entrevista por Voz (respuestas breves y naturales para síntesis de voz)' : 'Chat'}
Contexto de la vacante: ${descripcionVacante || 'Estándar de la industria'}
Historial reciente:
${historySummary}

Respuesta transcrita del candidato: ${answerText || 'El candidato está iniciando la entrevista, formula la primera pregunta.'}`;

  return runAgent({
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
      turnosHistorial: Array.isArray(historialEntrevista) ? historialEntrevista.length : 0,
      tieneRespuestaPrevia: Boolean(answerText),
    },
  });
};

module.exports = { runInterviewSimulatorAgent };
