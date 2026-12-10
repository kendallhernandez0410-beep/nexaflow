const { runAgent } = require('../aiClient');
const {
  CHART_METRICS,
  VALID_CHART_TYPES,
  listAvailableMetrics,
  validateMetricParams,
  verifyVacancyBelongsToCompany,
} = require('./chartMetrics');

/**
 * Redacta una frase corta determinista sobre los datos ya calculados
 * (sin enviar filas de BD nuevamente al LLM ni inventar cifras).
 */
const buildDataSummary = ({ metricDef, etiquetas, valores, parametros }) => {
  if (!etiquetas.length) {
    return `No se encontraron registros para "${metricDef.id}" con los filtros seleccionados.`;
  }

  const total = valores.reduce((acc, v) => acc + v, 0);
  let maxIdx = 0;
  for (let i = 1; i < valores.length; i += 1) {
    if (valores[i] > valores[maxIdx]) maxIdx = i;
  }

  const periodoTexto = parametros.dias ? ` en los últimos ${parametros.dias} días` : '';
  const topLabel = etiquetas[maxIdx];
  const topVal = valores[maxIdx];

  if (metricDef.unidad === '%' || metricDef.unidad === 'días') {
    const avg = (total / valores.length).toFixed(1);
    return `Promedio general de ${avg} ${metricDef.unidad}${periodoTexto}; el valor más alto corresponde a "${topLabel}" (${topVal} ${metricDef.unidad}).`;
  }

  return `Se registran ${total} ${metricDef.unidad}${periodoTexto} en ${etiquetas.length} categoría(s); lidera "${topLabel}" con ${topVal} ${metricDef.unidad}.`;
};

const buildFriendlyFallback = (motivo, { modelo = null, bitacoraId = null } = {}) => ({
  valido: false,
  mensaje: `${motivo} Puedes consultar cualquiera de las métricas disponibles del catálogo.`,
  metricasDisponibles: listAvailableMetrics(),
  titulo: 'Consulta fuera del catálogo de métricas',
  tipoGrafica: 'bar',
  etiquetas: [],
  series: [],
  resumen: motivo,
  modelo,
  bitacoraId,
});

/**
 * Agente 15: chartAgent
 * Convierte una pregunta en lenguaje natural en una gráfica segura seleccionando
 * únicamente una métrica del catálogo cerrado `chartMetrics.js` (el modelo NUNCA escribe SQL).
 */
const runChartAgent = async ({ pregunta, idEmpresa = null, usuarioId = null }) => {
  const cleanQuestion = String(pregunta || '').trim().slice(0, 300);
  const availableMetrics = listAvailableMetrics();

  const catalogPromptText = availableMetrics
    .map(
      (m) =>
        `- ${m.id}: ${m.descripcion} (parámetros permitidos: ${m.parametrosPermitidos.join(', ') || 'ninguno'}; gráfica sugerida: ${m.tipoPorDefecto})`
    )
    .join('\n');

  const systemPrompt = `Eres un selector de métricas analíticas para NexaFlow Costa Rica.
REGLA ESTRICTA DE SEGURIDAD: NUNCA generes SQL ni código. ÚNICAMENTE elige una métrica del catálogo cerrado y sus parámetros numéricos permitidos.
Catálogo de métricas disponibles:
${catalogPromptText}

Devuelve ÚNICAMENTE JSON válido con esta estructura exacta:
{
  "metrica": string (uno de los ids exactos del catálogo, o "desconocida" si la pregunta no corresponde a ninguna métrica),
  "parametros": {
    "dias"?: number (entero entre 1 y 365, solo si la métrica lo permite),
    "idVacante"?: number (entero positivo, solo si la métrica lo permite y el usuario menciona un id de vacante)
  },
  "tipoGrafica": "bar" | "line" | "pie",
  "titulo": string (título breve en español para la gráfica)
}`;

  const userPrompt = `Pregunta del usuario: ${cleanQuestion}`;

  const agentRes = await runAgent({
    id_usuario: usuarioId,
    nombre_agente: 'chartAgent',
    proveedorPreferido: 'gemini',
    systemPrompt,
    userPrompt,
    jsonMode: true,
    temperature: 0.1,
    inputPayload: { pregunta: cleanQuestion, idEmpresa },
  });

  const decision = agentRes?.resultado && typeof agentRes.resultado === 'object' ? agentRes.resultado : {};
  const metricaId = String(decision.metrica || '').trim();
  const metricDef = CHART_METRICS[metricaId];

  // 1. Validar métrica contra catálogo cerrado (si es desconocida, NO ejecutar ninguna consulta SQL)
  if (!metricDef) {
    return buildFriendlyFallback(
      'No se encontró una métrica compatible en el catálogo cerrado para esa pregunta.',
      { modelo: agentRes?.modelo || null, bitacoraId: agentRes?.bitacoraId || null }
    );
  }

  // 2. Validar tipo de gráfica permitido
  const tipoGrafica = String(decision.tipoGrafica || '').trim().toLowerCase();
  if (!VALID_CHART_TYPES.includes(tipoGrafica)) {
    return buildFriendlyFallback(
      `El tipo de gráfica "${decision.tipoGrafica || ''}" no es válido (solo se permite bar, line o pie).`,
      { modelo: agentRes?.modelo || null, bitacoraId: agentRes?.bitacoraId || null }
    );
  }

  // 3. Validar parámetros permitidos y rangos (sin ejecutar SQL si son inválidos)
  const paramCheck = validateMetricParams(metricDef, decision.parametros);
  if (!paramCheck.valid) {
    return buildFriendlyFallback(paramCheck.reason, {
      modelo: agentRes?.modelo || null,
      bitacoraId: agentRes?.bitacoraId || null,
    });
  }

  // 4. Si se indicó idVacante, verificar que pertenezca a la empresa del usuario
  if (paramCheck.params.idVacante !== undefined) {
    const belongs = await verifyVacancyBelongsToCompany(paramCheck.params.idVacante, idEmpresa);
    if (!belongs) {
      return buildFriendlyFallback(
        'La vacante indicada no existe o no pertenece a tu empresa.',
        { modelo: agentRes?.modelo || null, bitacoraId: agentRes?.bitacoraId || null }
      );
    }
  }

  // 5. Ejecutar ÚNICAMENTE la consulta parametrizada predefinida del catálogo
  const rows = await metricDef.query({
    idEmpresa,
    ...paramCheck.params,
  });

  const etiquetas = rows.map((r) => r.etiqueta);
  const valores = rows.map((r) => r.valor);
  const titulo =
    String(decision.titulo || '').trim().slice(0, 120) || metricDef.descripcion;

  const resumen = buildDataSummary({
    metricDef,
    etiquetas,
    valores,
    parametros: paramCheck.params,
  });

  return {
    valido: true,
    metrica: metricDef.id,
    parametros: paramCheck.params,
    titulo,
    tipoGrafica,
    etiquetas,
    series: [
      {
        nombre: metricDef.serieNombre,
        datos: valores,
      },
    ],
    resumen,
    modelo: agentRes?.modelo || null,
    proveedor: agentRes?.proveedor || null,
    bitacoraId: agentRes?.bitacoraId || null,
  };
};

module.exports = { runChartAgent };
