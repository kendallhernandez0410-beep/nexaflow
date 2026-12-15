const { runAgent } = require('../aiClient');
const { prepareCvForModel } = require('../../utils/maskPii');

/**
 * Agente 1: cvAnalyzerAgent
 * Extrae habilidades del texto del CV (previamente enmascarado con prepareCvForModel)
 * y calcula el porcentaje de compatibilidad con la vacante sin registrar contenido del CV en bitácora.
 */
const runCvAnalyzerAgent = async ({
  cvTexto,
  vacanteTitulo,
  vacanteRequisitos,
  usuarioId = null,
  candidateName = null,
  extraPii = {},
}) => {
  const safeCvText = prepareCvForModel(cvTexto, {
    hideName: true,
    candidateName,
    extraPii,
    maxLength: 8000,
  });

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

Texto del CV del candidato (anonimizado):
${safeCvText}`;

  return runAgent({
    id_usuario: usuarioId,
    nombre_agente: 'cvAnalyzerAgent',
    proveedorPreferido: 'groq',
    systemPrompt,
    userPrompt,
    promptResumenSeguro: `cvAnalyzerAgent: análisis de compatibilidad CV (${safeCvText.length} chars) para vacante "${String(vacanteTitulo || '').slice(0, 80)}"`,
    jsonMode: true,
    temperature: 0.2,
    inputPayload: { vacanteTitulo, cvLongitud: safeCvText.length },
  });
};

module.exports = { runCvAnalyzerAgent };
