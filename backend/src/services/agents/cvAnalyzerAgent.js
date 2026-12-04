const { executeAgent } = require('./aiClient');

/**
 * Agente 1: cvAnalyzerAgent
 * Extrae habilidades del texto del CV y calcula el porcentaje de compatibilidad con la vacante.
 */
const runCvAnalyzerAgent = async ({ cvTexto, vacanteTitulo, vacanteRequisitos, usuarioId = null }) => {
  const systemPrompt = `Eres un experto en reclutamiento técnico y análisis de currículums para NexaFlow.
Analiza el CV frente a la vacante y devuelve ÚNICAMENTE un JSON válido con esta estructura exacta:
{
  "porcentajeCompatibilidad": number (0 a 100),
  "habilidadesTecnicas": string[],
  "habilidadesBlandas": string[],
  "fortalezasClave": string[],
  "brechasIdentificadas": string[],
  "resumenEjecutivo": string
}`;

  const userPrompt = `Vacante: ${vacanteTitulo}
Requisitos de la vacante:
${vacanteRequisitos}

Texto del CV del candidato:
${cvTexto}`;

  return executeAgent({
    agentName: 'cvAnalyzerAgent',
    usuarioId,
    systemPrompt,
    userPrompt,
    inputPayload: { vacanteTitulo, vacanteRequisitos, cvLongitud: cvTexto.length },
    expectJson: true,
    temperature: 0.2,
  });
};

module.exports = { runCvAnalyzerAgent };
