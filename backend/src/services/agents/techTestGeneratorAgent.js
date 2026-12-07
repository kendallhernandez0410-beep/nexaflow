const { runAgent } = require('../aiClient');

/**
 * Agente 4: techTestGeneratorAgent
 * Genera cuestionarios técnicos de opción múltiple en JSON según el puesto y nivel.
 */
const runTechTestGeneratorAgent = async ({
  puesto,
  nivel = 'Mid',
  tecnologias = [],
  cantidadPreguntas = 5,
  usuarioId = null,
}) => {
  const safeCount = Math.min(Math.max(Number(cantidadPreguntas) || 5, 3), 20);

  const systemPrompt = `Eres un arquitecto de software especializado en evaluaciones técnicas para NexaFlow.
Genera un cuestionario técnico de opción múltiple (4 opciones por pregunta: A, B, C, D) con una única respuesta correcta y explicación técnica.
Devuelve ÚNICAMENTE un JSON válido con esta estructura exacta:
{
  "puesto": string,
  "nivel": string,
  "tiempoSugeridoMinutos": number,
  "preguntas": [
    {
      "id": number,
      "tema": string,
      "enunciado": string,
      "opciones": { "A": string, "B": string, "C": string, "D": string },
      "respuestaCorrecta": "A" | "B" | "C" | "D",
      "explicacion": string
    }
  ]
}`;

  const userPrompt = `Puesto: ${puesto}
Nivel de experiencia: ${nivel}
Tecnologías clave: ${Array.isArray(tecnologias) ? tecnologias.join(', ') : tecnologias}
Cantidad exacta de preguntas: ${safeCount}`;

  return runAgent({
    id_usuario: usuarioId,
    nombre_agente: 'techTestGeneratorAgent',
    proveedorPreferido: 'gemini',
    systemPrompt,
    userPrompt,
    jsonMode: true,
    temperature: 0.4,
    inputPayload: { puesto, nivel, tecnologias, cantidadPreguntas: safeCount },
  });
};

module.exports = { runTechTestGeneratorAgent };
