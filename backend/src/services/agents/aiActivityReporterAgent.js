const { runAgent } = require('../aiClient');

/**
 * Agente 12: aiActivityReporterAgent
 * Analiza métricas reales de `bitacora_agentes_ia`, `vacantes` y `postulaciones`
 * para emitir un Informe Ejecutivo de Gobernanza IA y Publicaciones.
 */
const runAiActivityReporterAgent = async ({ estadisticasCrudas, usuarioId = null }) => {
  const systemPrompt = `Eres un Director de Analítica y Gobernanza de IA en "NexaFlow Costa Rica".
Analiza las estadísticas reales extraídas de MySQL sobre el uso de los agentes de IA y el desempeño de las vacantes publicadas.
No inventes cifras: cita únicamente los números reales proporcionados.
Devuelve ÚNICAMENTE un JSON válido con esta estructura exacta:
{
  "titulo_informe": string (ej. "Informe Ejecutivo de Gobernanza IA y Publicaciones — NexaFlow CR"),
  "resumen_ejecutivo": string (análisis gerencial en 1 párrafo claro),
  "agente_estrella": string (nombre del agente más utilizado y su impacto operativo),
  "analisis_publicaciones": string (evaluación de las ofertas publicadas, áreas con mayor demanda y calidad de candidatos según puntaje IA),
  "hallazgos_clave": string[] (lista de 3 a 4 puntos accionables),
  "recomendaciones_optimizacion": string[] (lista de 2 a 3 sugerencias para mejorar conversión o consumo de modelos)
}`;

  const userPrompt = `Estadísticas reales de MySQL (bitacora_agentes_ia, vacantes y postulaciones):
${JSON.stringify(estadisticasCrudas, null, 2)}

Redacta el informe ejecutivo en español profesional de Costa Rica.`;

  return runAgent({
    id_usuario: usuarioId,
    nombre_agente: 'aiActivityReporterAgent',
    proveedorPreferido: 'openrouter',
    systemPrompt,
    userPrompt,
    jsonMode: true,
    temperature: 0.3,
    inputPayload: {
      totalEjecucionesIa: estadisticasCrudas?.bitacoraIa?.total_ejecuciones ?? 0,
      totalVacantes: estadisticasCrudas?.vacantes?.total ?? 0,
    },
  });
};

module.exports = { runAiActivityReporterAgent };
