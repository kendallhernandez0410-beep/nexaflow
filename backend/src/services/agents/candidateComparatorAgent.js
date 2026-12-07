const { runAgent } = require('../aiClient');
const { AppError } = require('../../middlewares/errorHandler');

/**
 * Agente 3: candidateComparatorAgent
 * Compara hasta 3 candidatos de una vacante y entrega pros, contras y recomendación final.
 */
const runCandidateComparatorAgent = async ({
  vacanteTitulo,
  vacanteRequisitos,
  candidatos,
  usuarioId = null,
}) => {
  if (!Array.isArray(candidatos) || candidatos.length < 2 || candidatos.length > 3) {
    throw new AppError(
      'candidateComparatorAgent requiere entre 2 y 3 candidatos para realizar la comparación.',
      400,
      'INVALID_CANDIDATES_COUNT'
    );
  }

  const systemPrompt = `Eres un comité técnico de selección en NexaFlow.
Compara de manera objetiva, sin sesgos discriminatorios, a los candidatos propuestos frente a la vacante.
Devuelve ÚNICAMENTE un JSON válido con esta estructura exacta:
{
  "comparativa": [
    {
      "candidatoId": string,
      "nombre": string,
      "puntajeAjuste": number,
      "pros": string[],
      "contras": string[]
    }
  ],
  "recomendacionFinal": {
    "candidatoRecomendadoId": string,
    "nombre": string,
    "justificacion": string
  }
}`;

  const userPrompt = `Vacante: ${vacanteTitulo}
Requisitos: ${vacanteRequisitos}

Candidatos a comparar:
${JSON.stringify(candidatos, null, 2)}`;

  return runAgent({
    id_usuario: usuarioId,
    nombre_agente: 'candidateComparatorAgent',
    proveedorPreferido: 'groq',
    systemPrompt,
    userPrompt,
    jsonMode: true,
    temperature: 0.2,
    inputPayload: {
      vacanteTitulo,
      cantidadCandidatos: candidatos.length,
      candidatoIds: candidatos.map((c) => c.id || c.nombre),
    },
  });
};

module.exports = { runCandidateComparatorAgent };
