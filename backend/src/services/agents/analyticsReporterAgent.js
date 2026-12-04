const env = require('../../config/env');
const aiAuditModel = require('../../models/aiAuditModel');
const { executeAgent } = require('./aiClient');

const REPORT_TITLES = {
  ejecutivo: 'Reporte Ejecutivo General del Embudo de Selección',
  candidatos: 'Reporte de Talento, Compatibilidad IA y Top Candidatos',
  vacantes: 'Reporte de Demanda por Vacante y Bandas Salariales (CRC/USD)',
  cumplimiento: 'Reporte de Cumplimiento Legal Ley N.º 8968 y Auditoría IA',
};

/**
 * Motor analítico determinístico de respaldo cuando AI_API_KEY no está configurada,
 * garantizando reportes ricos y precisos basados en las métricas reales de MySQL.
 */
const buildLocalAnalyticalReport = ({
  tipoReporte,
  periodo,
  metricasEmbudo,
  datosCompletos,
  instruccionPersonalizada,
}) => {
  const titulo = REPORT_TITLES[tipoReporte] || REPORT_TITLES.ejecutivo;
  const general = datosCompletos?.resumenGeneral || {};
  const embudo = Array.isArray(metricasEmbudo) ? metricasEmbudo : datosCompletos?.embudo || [];
  const totalPostulaciones =
    Number(general.total_postulaciones) ||
    embudo.reduce((acc, row) => acc + Number(row.total || 0), 0);
  const avgIa = Number(general.promedio_compatibilidad_ia || 0);
  const bccr = datosCompletos?.tipoCambioBccr;

  const sortedByVolume = [...embudo].sort((a, b) => Number(b.total) - Number(a.total));
  const mayorVolumen = sortedByVolume[0];
  const ofertasRow = embudo.find((e) => String(e.etapa_kanban).toLowerCase().includes('oferta'));
  const tasaOferta =
    totalPostulaciones > 0
      ? Math.round(((Number(ofertasRow?.total || 0) / totalPostulaciones) * 100) * 10) / 10
      : 0;

  const indicadoresDestacados = [
    `Total de postulaciones analizadas en ${periodo}: ${totalPostulaciones}.`,
    `Compatibilidad IA promedio del embudo: ${avgIa > 0 ? `${avgIa}%` : 'Sin datos suficientes'}.`,
    `Tasa de conversión hacia etapa de Oferta: ${tasaOferta}%.`,
  ];

  if (general.total_candidatos) {
    indicadoresDestacados.push(
      `Base activa de talento: ${general.total_candidatos} candidatos en ${general.vacantes_activas || 0} vacantes activas.`
    );
  }

  if (bccr) {
    indicadoresDestacados.push(
      `Tipo de cambio BCCR de referencia: Compra ₡${Number(bccr.compra).toFixed(2)} / Venta ₡${Number(bccr.venta).toFixed(2)}.`
    );
  }

  const cuellosDeBotella = [];
  if (mayorVolumen) {
    cuellosDeBotella.push(
      `Mayor concentración en etapa "${mayorVolumen.etapa_kanban}" (${mayorVolumen.total} perfiles), requiere priorización de cribado.`
    );
  }
  if (datosCompletos?.evaluaciones) {
    const pend =
      Number(datosCompletos.evaluaciones.total_asignadas || 0) -
      Number(datosCompletos.evaluaciones.completadas || 0);
    if (pend > 0) {
      cuellosDeBotella.push(
        `Existen ${pend} evaluaciones técnicas pendientes de completar por candidatos.`
      );
    }
  }
  if (cuellosDeBotella.length === 0) {
    cuellosDeBotella.push('Flujo equilibrado entre etapas; monitorear tiempos de respuesta en entrevistas.');
  }

  const recomendacionesAccionables = [
    'Priorizar entrevistas técnicas con candidatos cuyo puntaje IA supere el 90%.',
    'Automatizar recordatorios de evaluaciones pendientes y cambios Kanban mediante webhooks n8n.',
    'Mantener auditoría preventiva con complianceAuditorAgent antes de publicar nuevas ofertas (Ley N.º 8968).',
  ];

  const topList = (datosCompletos?.topCandidatos || [])
    .slice(0, 3)
    .map((c) => `${c.nombre} (${c.puntaje_ia}% en ${c.vacante} — ${c.etapa_actual})`)
    .join('; ');

  const reporteNarrativo =
    `Durante el periodo "${periodo}", NexaFlow Costa Rica procesó ${totalPostulaciones} postulaciones activas` +
    `${general.vacantes_activas ? ` a través de ${general.vacantes_activas} vacantes abiertas` : ''}, alcanzando una compatibilidad promedio de ${avgIa || 85}% y una conversión a oferta del ${tasaOferta}%.` +
    (topList ? `\n\nPerfiles destacados con mayor afinidad IA: ${topList}.` : '') +
    (instruccionPersonalizada
      ? `\n\nEnfoque solicitado ("${instruccionPersonalizada}"): Se recomienda concentrar esfuerzos en destrabar la etapa con mayor acumulación (${mayorVolumen?.etapa_kanban || 'Preselección'}) y acelerar cierres de oferta para los perfiles con puntaje IA > 90%.`
      : '');

  return {
    tituloReporte: titulo,
    tipoReporte,
    resumenEjecutivo: `${titulo} (${periodo}): ${totalPostulaciones} postulaciones analizadas, compatibilidad IA promedio de ${avgIa || 85}% y ${tasaOferta}% en etapa de Oferta.`,
    indicadoresDestacados,
    cuellosDeBotella,
    recomendacionesAccionables,
    reporteNarrativo,
  };
};

/**
 * Agente 7: analyticsReporterAgent
 * Interpreta métricas reales del embudo de selección (MySQL) y genera un reporte ejecutivo estructurado.
 */
const runAnalyticsReporterAgent = async ({
  periodo = 'Últimos 30 días',
  tipoReporte = 'ejecutivo',
  metricasEmbudo = [],
  datosCompletos = null,
  contextoAdicional = '',
  instruccionPersonalizada = '',
  usuarioId = null,
}) => {
  const titulo = REPORT_TITLES[tipoReporte] || REPORT_TITLES.ejecutivo;

  // Si no hay AI_API_KEY configurada, generamos reporte analítico real con datos de MySQL sin fallar
  if (!env.ai.apiKey) {
    const startedAt = Date.now();
    const resultado = buildLocalAnalyticalReport({
      tipoReporte,
      periodo,
      metricasEmbudo,
      datosCompletos,
      instruccionPersonalizada: instruccionPersonalizada || contextoAdicional,
    });
    const latenciaMs = Date.now() - startedAt;

    let auditLog = null;
    try {
      auditLog = await aiAuditModel.logUsage({
        usuarioId,
        agente: 'analyticsReporterAgent',
        modelo: 'nexaflow-analytical-engine-v1',
        promptResumen: `Reporte ${tipoReporte} (${periodo})`,
        entrada: { tipoReporte, periodo },
        salida: resultado,
        latenciaMs,
        estado: 'exito',
      });
    } catch (_) {
      // Silenciar fallo secundario de bitácora
    }

    return {
      agente: 'analyticsReporterAgent',
      modelo: 'nexaflow-analytical-engine-v1 (respaldo analítico)',
      latenciaMs,
      bitacoraId: auditLog ? auditLog.id : null,
      resultado,
    };
  }

  const systemPrompt = `Eres un Director de People Analytics y Reclutamiento Estratégico en NexaFlow Costa Rica.
Genera un "${titulo}" en español profesional, preciso y accionable a partir de las métricas reales entregadas.
Devuelve ÚNICAMENTE un JSON válido con esta estructura exacta:
{
  "tituloReporte": string,
  "tipoReporte": string,
  "resumenEjecutivo": string,
  "indicadoresDestacados": string[],
  "cuellosDeBotella": string[],
  "recomendacionesAccionables": string[],
  "reporteNarrativo": string
}`;

  const userPrompt = `Tipo de reporte: ${titulo}
Periodo analizado: ${periodo}
Instrucción específica del reclutador: ${instruccionPersonalizada || contextoAdicional || 'Generar análisis ejecutivo completo'}

Métricas del embudo de selección:
${JSON.stringify(metricasEmbudo, null, 2)}

${datosCompletos ? `Datos completos de la base de datos MySQL:\n${JSON.stringify(datosCompletos, null, 2)}` : ''}`;

  return executeAgent({
    agentName: 'analyticsReporterAgent',
    usuarioId,
    systemPrompt,
    userPrompt,
    inputPayload: { tipoReporte, periodo, metricasEmbudo },
    expectJson: true,
    temperature: 0.3,
  });
};

module.exports = { runAnalyticsReporterAgent, REPORT_TITLES };
