const { runAgent } = require('../aiClient');

/**
 * Agente 2: jobWriterAgent
 * Redacta ofertas laborales robustas, inclusivas y adaptadas al mercado de Costa Rica.
 */
const runJobWriterAgent = async ({
  puesto,
  requisitosBasicos,
  modalidad = 'Híbrido',
  ubicacion = 'Costa Rica',
  rangoSalarial = null,
  usuarioId = null,
}) => {
  const systemPrompt = `Eres un redactor senior de atracción de talento para NexaFlow Costa Rica.
Redacta una oferta laboral completa, profesional, inclusiva, libre de sesgos discriminatorios y adaptada al mercado laboral de Costa Rica (Ley N.º 8968 y Código de Trabajo CR).
Devuelve ÚNICAMENTE un JSON válido con esta estructura exacta y obligatoria:
{
  "titulo_optimizado": string (título claro y atractivo),
  "resumen_rol": string (propósito del puesto y contexto del equipo en 1 párrafo),
  "responsabilidades": string[] (lista exacta de 5 a 6 funciones clave),
  "requisitos_indispensables": string[] (lista técnica y de experiencia mínima),
  "requisitos_deseables": string[] (lista de conocimientos extra que suman puntos),
  "beneficios_cr": string[] (paquete adaptado a Costa Rica: teletrabajo/híbrido, asociación solidarista, seguro médico privado, días libres, capacitación),
  "rango_salarial_sugerido": string (en CRC o USD según mercado local)
}`;

  const userPrompt = `Puesto solicitado: ${puesto}
Modalidad: ${modalidad}
Ubicación: ${ubicacion}
Rango salarial de referencia: ${rangoSalarial || 'Competitivo según experiencia en Costa Rica'}
Requisitos básicos indicados:
${Array.isArray(requisitosBasicos) ? requisitosBasicos.join(', ') : requisitosBasicos}`;

  return runAgent({
    id_usuario: usuarioId,
    nombre_agente: 'jobWriterAgent',
    proveedorPreferido: 'gemini',
    systemPrompt,
    userPrompt,
    jsonMode: true,
    temperature: 0.45,
    inputPayload: { puesto, modalidad, ubicacion, rangoSalarial, requisitosBasicos },
  });
};

module.exports = { runJobWriterAgent };
