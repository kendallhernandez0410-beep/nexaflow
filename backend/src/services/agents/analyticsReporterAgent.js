const { runAgent } = require('../aiClient');

/**
 * Agente 7: analyticsReporterAgent
 * Interpreta métricas del embudo de selección y genera un reporte ejecutivo en lenguaje natural.
 */
const runAnalyticsReporterAgent = async ({
  periodo = 'Últimos 30 días',
  metricasEmbudo,
  contextoAdicional = '',
  usuarioId = null,
}) => {
  const systemPrompt = `Eres un analista de People Analytics y reclutamiento estratégico para NexaFlow.
Interpreta las métricas del embudo de selección (tasas de conversión, cuellos de botella, tiempos y compatibilidad) y redacta un reporte ejecutivo claro en español.
Devuelve ÚNICAMENTE un JSON válido con esta estructura exacta:
{
  "resumenEjecutivo": string,
  "indicadoresDestacados": string[],
  "cuellosDeBotella": string[],
  "recomendacionesAccionables": string[],
  "reporteNarrativo": string
}`;

  const userPrompt = `Periodo analizado: ${periodo}
Contexto adicional: ${contextoAdicional || 'N/A'}
Métricas del embudo de selección:
${JSON.stringify(metricasEmbudo, null, 2)}`;

  return runAgent({
    id_usuario: usuarioId,
    nombre_agente: 'analyticsReporterAgent',
    proveedorPreferido: 'gemini',
    systemPrompt,
    userPrompt,
    jsonMode: true,
    temperature: 0.3,
    inputPayload: { periodo, metricasEmbudo },
  });
};

module.exports = { runAnalyticsReporterAgent };
