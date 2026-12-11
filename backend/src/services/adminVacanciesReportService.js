const cron = require('node-cron');
const db = require('../config/db');
const env = require('../config/env');
const reportModel = require('../models/reportModel');

const TWENTY_FOUR_HOURS_MS = 24 * 60 * 60 * 1000;
const COSTA_RICA_TIMEZONE = 'America/Costa_Rica';
const DAILY_CRON_EXPRESSION = '5 0 * * *'; // 00:05 hora de Costa Rica

// Candado en memoria por alcance para evitar ejecuciones concurrentes en la misma instancia
const inFlightByScope = new Map();
let scheduledTask = null;

/**
 * Obtiene la fecha de corte YYYY-MM-DD en zona horaria America/Costa_Rica.
 */
const getCostaRicaDateString = (date = new Date()) => {
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone: COSTA_RICA_TIMEZONE,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).formatToParts(date);
  const year = parts.find((p) => p.type === 'year')?.value;
  const month = parts.find((p) => p.type === 'month')?.value;
  const day = parts.find((p) => p.type === 'day')?.value;
  return `${year}-${month}-${day}`;
};

const computeNextUpdateIso = (generadoEn) => {
  const baseMs = new Date(generadoEn).getTime();
  if (Number.isNaN(baseMs)) {
    return new Date(Date.now() + TWENTY_FOUR_HOURS_MS).toISOString();
  }
  return new Date(baseMs + TWENTY_FOUR_HOURS_MS).toISOString();
};

const isReportStale = (report, now = new Date()) => {
  if (!report || !report.generadoEn) return true;
  const generatedMs = new Date(report.generadoEn).getTime();
  if (Number.isNaN(generatedMs)) return true;
  return now.getTime() - generatedMs >= TWENTY_FOUR_HOURS_MS;
};

const formatReportResponse = (storedReport, { aviso = null, desactualizado = false } = {}) => {
  const datos = storedReport?.datos || {};
  return {
    generadoEn: storedReport.generadoEn,
    proximaActualizacion: computeNextUpdateIso(storedReport.generadoEn),
    alcance: storedReport.idEmpresa !== null && storedReport.idEmpresa !== undefined ? 'empresa' : 'global',
    fechaCorte: storedReport.fechaCorte,
    ...(aviso ? { aviso, desactualizado } : {}),
    kpis: datos.kpis || {
      vacantesDisponibles: 0,
      postulacionesTotales: 0,
      postulacionesUltimas24h: 0,
      postulacionesUltimos7d: 0,
      promedioPostulacionesPorVacante: 0,
      vacantesSinPostulaciones: 0,
    },
    porEtapa: Array.isArray(datos.porEtapa) ? datos.porEtapa : [],
    topVacantes: Array.isArray(datos.topVacantes) ? datos.topVacantes : [],
    porDia: Array.isArray(datos.porDia) ? datos.porDia : [],
  };
};

/**
 * Candado distribuido ligero sobre MySQL (`GET_LOCK` / `RELEASE_LOCK`) para entornos
 * multi-instancia; si la BD no está disponible o es simulada, continúa con el candado en memoria.
 */
const withDistributedLock = async (lockName, taskFn) => {
  let acquiredDbLock = false;
  try {
    const res = await db.query('SELECT GET_LOCK(?, 2) AS acquired', [lockName]);
    acquiredDbLock = Number(res?.rows?.[0]?.acquired || 0) === 1;
  } catch (_) {
    acquiredDbLock = false;
  }

  try {
    return await taskFn();
  } finally {
    if (acquiredDbLock) {
      try {
        await db.query('SELECT RELEASE_LOCK(?)', [lockName]);
      } catch (_) {
        // Silenciar liberación secundaria
      }
    }
  }
};

/**
 * Genera el snapshot SQL del alcance y lo persiste de forma idempotente (UNIQUE por alcance + fecha_corte).
 */
const generateAndStoreReport = async (idEmpresa = null, { now = new Date() } = {}) => {
  const scopedId =
    idEmpresa !== null && idEmpresa !== undefined && Number.isInteger(Number(idEmpresa))
      ? Number(idEmpresa)
      : null;
  const scopeKey = scopedId !== null ? `empresa_${scopedId}` : 'global';

  if (inFlightByScope.has(scopeKey)) {
    return inFlightByScope.get(scopeKey);
  }

  const promise = withDistributedLock(`nexaflow_report_vp_${scopeKey}`, async () => {
    const snapshot = await reportModel.getVacanciesApplicationsSnapshot(scopedId);
    const fechaCorte = getCostaRicaDateString(now);
    const stored = await reportModel.upsertVacanciesApplicationsReport({
      idEmpresa: scopedId,
      fechaCorte,
      generadoEn: now,
      datos: snapshot,
    });
    return (
      stored || {
        idEmpresa: scopedId,
        fechaCorte,
        generadoEn: now.toISOString(),
        datos: snapshot,
      }
    );
  }).finally(() => {
    inFlightByScope.delete(scopeKey);
  });

  inFlightByScope.set(scopeKey, promise);
  return promise;
};

/**
 * Obtiene el reporte más reciente para el alcance dado.
 * - Si tiene menos de 24 h y `forceRefresh` es false -> devuelve el guardado sin regenerar.
 * - Si no existe o superó las 24 h (o `forceRefresh` es true) -> regenera y persiste.
 * - Si la regeneración falla y existe un reporte previo -> devuelve el último guardado con aviso.
 */
const getOrRefreshVacanciesReport = async (
  idEmpresa = null,
  { forceRefresh = false, now = new Date() } = {}
) => {
  const latest = await reportModel.getLatestVacanciesApplicationsReport(idEmpresa);

  if (!forceRefresh && latest && !isReportStale(latest, now)) {
    return formatReportResponse(latest);
  }

  try {
    const fresh = await generateAndStoreReport(idEmpresa, { now });
    return formatReportResponse(fresh);
  } catch (error) {
    if (latest) {
      return formatReportResponse(latest, {
        aviso: `datos de ${latest.fechaCorte} (no fue posible regenerar en este momento)`,
        desactualizado: true,
      });
    }
    throw error;
  }
};

/**
 * Ejecuta el barrido diario para el alcance global (`null`) y cada empresa registrada.
 *
 * Nota opcional (documentada, NO activada):
 * Si en el futuro se desea disparar desde n8n (WF-03 daily_sync), puede exponerse
 * `POST /api/webhooks/n8n/generar-reporte-vacantes` validando el header
 * `x-nexaflow-webhook-secret` contra `env.n8n.webhookSecret` e invocando `runDailyReportJob()`.
 */
const runDailyReportJob = async ({ now = new Date() } = {}) => {
  const results = [];
  let companyIds = [];
  try {
    companyIds = await reportModel.listCompanyIds();
  } catch (error) {
    console.warn('[Cron Reportes] No se pudieron listar empresas:', error.message);
  }

  const scopes = [null, ...companyIds];
  for (const scopeId of scopes) {
    try {
      const stored = await generateAndStoreReport(scopeId, { now });
      results.push({ idEmpresa: scopeId, ok: true, fechaCorte: stored.fechaCorte });
    } catch (error) {
      console.warn(
        `[Cron Reportes] Error generando reporte para alcance ${scopeId ?? 'global'}:`,
        error.message
      );
      results.push({ idEmpresa: scopeId, ok: false, error: error.message });
    }
  }
  return results;
};

const startDailyReportScheduler = () => {
  if (env.nodeEnv === 'test' || scheduledTask) {
    return scheduledTask;
  }

  scheduledTask = cron.schedule(
    DAILY_CRON_EXPRESSION,
    () => {
      runDailyReportJob().catch((error) => {
        console.warn('[Cron Reportes] Fallo en tarea diaria:', error.message);
      });
    },
    {
      scheduled: true,
      timezone: COSTA_RICA_TIMEZONE,
    }
  );

  console.log(
    `[Cron Reportes] Tarea diaria programada (${DAILY_CRON_EXPRESSION}, ${COSTA_RICA_TIMEZONE}).`
  );
  return scheduledTask;
};

const stopDailyReportScheduler = () => {
  if (scheduledTask) {
    scheduledTask.stop();
    scheduledTask = null;
  }
};

module.exports = {
  TWENTY_FOUR_HOURS_MS,
  COSTA_RICA_TIMEZONE,
  DAILY_CRON_EXPRESSION,
  getCostaRicaDateString,
  computeNextUpdateIso,
  isReportStale,
  formatReportResponse,
  generateAndStoreReport,
  getOrRefreshVacanciesReport,
  runDailyReportJob,
  startDailyReportScheduler,
  stopDailyReportScheduler,
};
