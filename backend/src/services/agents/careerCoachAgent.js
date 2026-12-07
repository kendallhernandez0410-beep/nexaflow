const { runAgent } = require('../aiClient');

/**
 * Agente 5: careerCoachAgent
 * Analiza el perfil/CV del candidato y sugiere mejoras accionables para potenciar su empleabilidad.
 */
const runCareerCoachAgent = async ({
  cvTexto,
  objetivoProfesional = '',
  habilidadesActuales = [],
  usuarioId = null,
}) => {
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

CV actual:
${cvTexto}`;

  return runAgent({
    id_usuario: usuarioId,
    nombre_agente: 'careerCoachAgent',
    proveedorPreferido: 'openrouter',
    systemPrompt,
    userPrompt,
    jsonMode: true,
    temperature: 0.4,
    inputPayload: { objetivoProfesional, cvLongitud: cvTexto.length },
  });
};

module.exports = { runCareerCoachAgent };
