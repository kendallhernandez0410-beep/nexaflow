const { runAgent } = require('../aiClient');
const { prepareCvForModel } = require('../../utils/maskPii');

/**
 * Agente 5: careerCoachAgent
 * Analiza el perfil/CV del candidato (enmascarado con prepareCvForModel)
 * y sugiere mejoras accionables sin registrar contenido del CV en bitácora.
 */
const runCareerCoachAgent = async ({
  cvTexto,
  objetivoProfesional = '',
  habilidadesActuales = [],
  usuarioId = null,
  candidateName = null,
}) => {
  const safeCvText = prepareCvForModel(cvTexto, {
    hideName: true,
    candidateName,
    maxLength: 8000,
  });

  const systemPrompt = `Eres un coach de carrera senior especializado en tecnología y empleabilidad para NexaFlow.
Analiza el perfil del candidato y entrega recomendaciones claras, constructivas y priorizadas para mejorar su CV.
Devuelve ÚNICAMENTE un JSON válido con esta estructura exacta:
{
  "puntajeCvActual": number (0 a 100),
  "puntosFuertes": string[],
  "mejorasPrioritarias": [
    { "seccion": string, "recomendacion": string, "impacto": "alto" | "medio" | "bajo" }
  ],
  "palabrasClaveSugeridas": string[],
  "planAccion30Dias": string[]
}`;

  const userPrompt = `Objetivo profesional: ${objetivoProfesional || 'No especificado'}
Habilidades declaradas: ${Array.isArray(habilidadesActuales) ? habilidadesActuales.join(', ') : habilidadesActuales}

CV actual (anonimizado):
${safeCvText}`;

  return runAgent({
    id_usuario: usuarioId,
    nombre_agente: 'careerCoachAgent',
    proveedorPreferido: 'openrouter',
    systemPrompt,
    userPrompt,
    promptResumenSeguro: `careerCoachAgent: evaluación de CV (${safeCvText.length} chars) para objetivo "${String(objetivoProfesional || 'general').slice(0, 80)}"`,
    jsonMode: true,
    temperature: 0.4,
    inputPayload: { objetivoProfesional, cvLongitud: safeCvText.length },
  });
};

module.exports = { runCareerCoachAgent };
