const db = require('../../config/db');

const VALID_CHART_TYPES = ['bar', 'line', 'pie'];
const MAX_DAYS = 365;

const extractRows = (result) => {
  if (!result) return [];
  if (Array.isArray(result.rows)) return result.rows;
  if (Array.isArray(result) && Array.isArray(result[0])) return result[0];
  return [];
};

/**
 * Verifica que `idVacante` pertenezca a `idEmpresa` (si hay alcance de empresa).
 */
const verifyVacancyBelongsToCompany = async (idVacante, idEmpresa) => {
  if (idVacante === null || idVacante === undefined) return true;
  const res = await db.query(
    'SELECT id_vacante FROM vacantes WHERE id_vacante = ? AND (? IS NULL OR id_empresa = ?) LIMIT 1',
    [idVacante, idEmpresa, idEmpresa]
  );
  const rows = extractRows(res);
  return rows.length > 0;
};

/**
 * Valida estrictamente los parámetros elegidos por el modelo IA contra los permitidos por la métrica.
 * Nunca interpola texto del usuario en SQL.
 */
const validateMetricParams = (metricDef, rawParams = {}) => {
  const safeInput = rawParams && typeof rawParams === 'object' && !Array.isArray(rawParams) ? rawParams : {};
  const allowed = new Set(metricDef.parametrosPermitidos);
  const clean = {};

  for (const key of Object.keys(safeInput)) {
    const val = safeInput[key];
    if (val === undefined || val === null || val === '') continue;

    if (!allowed.has(key)) {
      return {
        valid: false,
        reason: `El parámetro "${key}" no está permitido para la métrica "${metricDef.id}".`,
      };
    }

    if (key === 'dias') {
      const strVal = String(val).trim();
      if (!/^\d+$/.test(strVal)) {
        return { valid: false, reason: 'El parámetro "dias" debe ser un entero positivo.' };
      }
      const num = Number(strVal);
      if (!Number.isInteger(num) || num < 1 || num > MAX_DAYS) {
        return {
          valid: false,
          reason: `El parámetro "dias" debe estar entre 1 y ${MAX_DAYS}.`,
        };
      }
      clean.dias = num;
    } else if (key === 'idVacante') {
      const strVal = String(val).trim();
      if (!/^\d+$/.test(strVal)) {
        return { valid: false, reason: 'El parámetro "idVacante" debe ser un entero positivo.' };
      }
      const num = Number(strVal);
      if (!Number.isInteger(num) || num < 1) {
        return { valid: false, reason: 'El parámetro "idVacante" debe ser un entero positivo.' };
      }
      clean.idVacante = num;
    }
  }

  return { valid: true, params: clean };
};

/**
 * Catálogo cerrado de métricas SQL parametrizadas para `chartAgent`.
 * El modelo IA NUNCA escribe SQL ni accede a MySQL: solo selecciona un `id` de este catálogo.
 */
const CHART_METRICS = {
  embudo_por_etapa: {
    id: 'embudo_por_etapa',
    descripcion: 'Cantidad de postulaciones agrupadas por etapa del embudo Kanban.',
    parametrosPermitidos: ['idVacante'],
    tipoPorDefecto: 'bar',
    serieNombre: 'Postulaciones',
    unidad: 'postulaciones',
    async query({ idEmpresa = null, idVacante = null }) {
      const res = await db.query(
        `SELECT p.etapa_actual AS etiqueta, COUNT(*) AS valor
         FROM postulaciones p
         INNER JOIN vacantes v ON v.id_vacante = p.id_vacante
         WHERE (? IS NULL OR v.id_empresa = ?)
           AND (? IS NULL OR p.id_vacante = ?)
         GROUP BY p.etapa_actual
         ORDER BY FIELD(p.etapa_actual, 'Postulados', 'Preselección', 'Entrevista', 'Oferta')`,
        [idEmpresa, idEmpresa, idVacante, idVacante]
      );
      return extractRows(res).map((r) => ({
        etiqueta: String(r.etiqueta),
        valor: Number(r.valor || 0),
      }));
    },
  },

  postulaciones_por_dia: {
    id: 'postulaciones_por_dia',
    descripcion: 'Evolución diaria de postulaciones recibidas en los últimos N días (máx. 365).',
    parametrosPermitidos: ['dias', 'idVacante'],
    tipoPorDefecto: 'line',
    serieNombre: 'Postulaciones diarias',
    unidad: 'postulaciones',
    async query({ idEmpresa = null, dias = 30, idVacante = null }) {
      const safeDays = Math.min(MAX_DAYS, Math.max(1, Number(dias) || 30));
      const res = await db.query(
        `SELECT DATE_FORMAT(p.fecha_envio, '%Y-%m-%d') AS etiqueta, COUNT(*) AS valor
         FROM postulaciones p
         INNER JOIN vacantes v ON v.id_vacante = p.id_vacante
         WHERE (? IS NULL OR v.id_empresa = ?)
           AND (? IS NULL OR p.id_vacante = ?)
           AND p.fecha_envio >= DATE_SUB(NOW(), INTERVAL ? DAY)
         GROUP BY DATE_FORMAT(p.fecha_envio, '%Y-%m-%d')
         ORDER BY etiqueta ASC`,
        [idEmpresa, idEmpresa, idVacante, idVacante, safeDays]
      );
      return extractRows(res).map((r) => ({
        etiqueta: String(r.etiqueta),
        valor: Number(r.valor || 0),
      }));
    },
  },

  postulaciones_por_vacante: {
    id: 'postulaciones_por_vacante',
    descripcion: 'Cantidad total de postulaciones recibidas por cada vacante.',
    parametrosPermitidos: ['dias'],
    tipoPorDefecto: 'bar',
    serieNombre: 'Postulantes',
    unidad: 'postulaciones',
    async query({ idEmpresa = null, dias = null }) {
      const safeDays = dias ? Math.min(MAX_DAYS, Math.max(1, Number(dias))) : null;
      const res = await db.query(
        `SELECT v.titulo AS etiqueta, COUNT(p.id_postulacion) AS valor
         FROM vacantes v
         LEFT JOIN postulaciones p
           ON p.id_vacante = v.id_vacante
          AND (? IS NULL OR p.fecha_envio >= DATE_SUB(NOW(), INTERVAL ? DAY))
         WHERE (? IS NULL OR v.id_empresa = ?)
         GROUP BY v.id_vacante, v.titulo
         ORDER BY valor DESC
         LIMIT 12`,
        [safeDays, safeDays, idEmpresa, idEmpresa]
      );
      return extractRows(res).map((r) => ({
        etiqueta: String(r.etiqueta),
        valor: Number(r.valor || 0),
      }));
    },
  },

  ajuste_ia_promedio_por_vacante: {
    id: 'ajuste_ia_promedio_por_vacante',
    descripcion: 'Porcentaje promedio de compatibilidad IA obtenido por los postulantes en cada vacante.',
    parametrosPermitidos: ['dias'],
    tipoPorDefecto: 'bar',
    serieNombre: 'Ajuste IA promedio (%)',
    unidad: '%',
    async query({ idEmpresa = null, dias = null }) {
      const safeDays = dias ? Math.min(MAX_DAYS, Math.max(1, Number(dias))) : null;
      const res = await db.query(
        `SELECT v.titulo AS etiqueta, ROUND(AVG(p.puntaje_ia), 1) AS valor
         FROM vacantes v
         INNER JOIN postulaciones p ON p.id_vacante = v.id_vacante
         WHERE (? IS NULL OR v.id_empresa = ?)
           AND p.puntaje_ia IS NOT NULL
           AND (? IS NULL OR p.fecha_envio >= DATE_SUB(NOW(), INTERVAL ? DAY))
         GROUP BY v.id_vacante, v.titulo
         ORDER BY valor DESC
         LIMIT 12`,
        [idEmpresa, idEmpresa, safeDays, safeDays]
      );
      return extractRows(res).map((r) => ({
        etiqueta: String(r.etiqueta),
        valor: Number(r.valor || 0),
      }));
    },
  },

  tiempo_promedio_por_etapa: {
    id: 'tiempo_promedio_por_etapa',
    descripcion: 'Días promedio transcurridos desde la postulación para los candidatos en cada etapa Kanban.',
    parametrosPermitidos: ['idVacante'],
    tipoPorDefecto: 'bar',
    serieNombre: 'Días promedio',
    unidad: 'días',
    async query({ idEmpresa = null, idVacante = null }) {
      const res = await db.query(
        `SELECT p.etapa_actual AS etiqueta,
                ROUND(AVG(GREATEST(0, TIMESTAMPDIFF(HOUR, p.fecha_envio, NOW())) / 24), 1) AS valor
         FROM postulaciones p
         INNER JOIN vacantes v ON v.id_vacante = p.id_vacante
         WHERE (? IS NULL OR v.id_empresa = ?)
           AND (? IS NULL OR p.id_vacante = ?)
         GROUP BY p.etapa_actual
         ORDER BY FIELD(p.etapa_actual, 'Postulados', 'Preselección', 'Entrevista', 'Oferta')`,
        [idEmpresa, idEmpresa, idVacante, idVacante]
      );
      return extractRows(res).map((r) => ({
        etiqueta: String(r.etiqueta),
        valor: Number(r.valor || 0),
      }));
    },
  },

  uso_de_agentes_ia: {
    id: 'uso_de_agentes_ia',
    descripcion: 'Cantidad de ejecuciones registradas por cada agente de IA en la bitácora.',
    parametrosPermitidos: ['dias'],
    tipoPorDefecto: 'pie',
    serieNombre: 'Ejecuciones IA',
    unidad: 'ejecuciones',
    async query({ idEmpresa = null, dias = null }) {
      const safeDays = dias ? Math.min(MAX_DAYS, Math.max(1, Number(dias))) : null;
      const res = await db.query(
        `SELECT b.nombre_agente AS etiqueta, COUNT(*) AS valor
         FROM bitacora_agentes_ia b
         LEFT JOIN usuarios u ON u.id_usuario = b.id_usuario
         WHERE (? IS NULL OR u.id_empresa = ?)
           AND (? IS NULL OR b.fecha_ejecucion >= DATE_SUB(NOW(), INTERVAL ? DAY))
         GROUP BY b.nombre_agente
         ORDER BY valor DESC
         LIMIT 12`,
        [idEmpresa, idEmpresa, safeDays, safeDays]
      );
      return extractRows(res).map((r) => ({
        etiqueta: String(r.etiqueta),
        valor: Number(r.valor || 0),
      }));
    },
  },
};

const listAvailableMetrics = () =>
  Object.values(CHART_METRICS).map((m) => ({
    id: m.id,
    descripcion: m.descripcion,
    parametrosPermitidos: m.parametrosPermitidos,
    tipoPorDefecto: m.tipoPorDefecto,
  }));

module.exports = {
  CHART_METRICS,
  VALID_CHART_TYPES,
  MAX_DAYS,
  listAvailableMetrics,
  validateMetricParams,
  verifyVacancyBelongsToCompany,
};
