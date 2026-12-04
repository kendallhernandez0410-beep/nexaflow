const { executeAgent } = require('./aiClient');

/**
 * Agente 6: interviewSimulatorAgent
 * Simula preguntas de entrevista técnica y conductual según el puesto aplicado.
 */
const runInterviewSimulatorAgent = async ({
  puesto,
  nivel = 'Mid',
  descripcionVacante = '',
  respuestaPreviaCandidato = null,
  usuarioId = null,
}) => {
  const systemPrompt = `Eres un entrevistador técnico y de talento humano senior en NexaFlow.
Genera una simulación realista de entrevista con preguntas técnicas y conductuales (metodología STAR), criterios de evaluación y retroalimentación si se provee una respuesta previa.
Devuelve ÚNICAMENTE un JSON válido con esta estructura exacta:
{
  "puesto": string,
  "preguntasTecnicas": [
    { "pregunta": string, "queEvalua": string, "pistaRespuestaIdeal": string }
  ],
  "preguntasConductuales": [
    { "pregunta": string, "competencia": string, "guiaStar": string }
  ],
  "retroalimentacionRespuestaPrevia": string | null
}`;

  const userPrompt = `Puesto aplicado: ${puesto}
Nivel: ${nivel}
Contexto de la vacante: ${descripcionVacante || 'Estándar de la industria'}
Respuesta previa del candidato (opcional): ${respuestaPreviaCandidato || 'Ninguna'}`;

  return executeAgent({
    agentName: 'interviewSimulatorAgent',
    usuarioId,
    systemPrompt,
    userPrompt,
    inputPayload: { puesto, nivel, tieneRespuestaPrevia: Boolean(respuestaPreviaCandidato) },
    expectJson: true,
    temperature: 0.5,
  });
};

module.exports = { runInterviewSimulatorAgent };
