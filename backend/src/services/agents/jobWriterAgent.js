const { runAgent } = require('../aiClient');

/**
 * Agente 2: jobWriterAgent
 * Redacta descripciones de vacantes profesionales, inclusivas y claras a partir de requisitos básicos.
 */
const runJobWriterAgent = async ({
  puesto,
  requisitosBasicos,
  modalidad = 'Híbrido',
  ubicacion = 'Costa Rica',
  rangoSalarial = null,
  usuarioId = null,
}) => {
  const systemPrompt = `Eres un redactor senior de atracción de talento para NexaFlow.
Redacta descripciones de vacantes profesionales, atractivas, libres de sesgos discriminatorios y conformes a buenas prácticas laborales en Costa Rica.
Devuelve ÚNICAMENTE un JSON válido con esta estructura exacta:
{
  "tituloOptimizado": string,
  "resumenPuesto": string,
  "responsabilidades": string[],
  "requisitosIndispensables": string[],
  "requisitosDeseables": string[],
  "beneficiosSugeridos": string[],
  "llamadoAccion": string
}`;

  const userPrompt = `Puesto: ${puesto}
Modalidad: ${modalidad}
Ubicación: ${ubicacion}
Rango salarial: ${rangoSalarial || 'Competitivo según experiencia'}
Requisitos básicos:
${Array.isArray(requisitosBasicos) ? requisitosBasicos.join(', ') : requisitosBasicos}`;

  return runAgent({
    id_usuario: usuarioId,
    nombre_agente: 'jobWriterAgent',
    proveedorPreferido: 'gemini',
    systemPrompt,
    userPrompt,
    jsonMode: true,
    temperature: 0.5,
    inputPayload: { puesto, modalidad, ubicacion, rangoSalarial, requisitosBasicos },
  });
};

module.exports = { runJobWriterAgent };
