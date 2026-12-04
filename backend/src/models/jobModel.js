const db = require('../config/db');

const getExecutor = (client) => client || db;

const STAGE_ENUM_MAP = {
  postulado: 'Postulados',
  revision_cv: 'Preselección',
  preseleccion: 'Preselección',
  entrevista: 'Entrevista',
  oferta: 'Oferta',
  Postulados: 'Postulados',
  Preselección: 'Preselección',
  Entrevista: 'Entrevista',
  Oferta: 'Oferta',
};

const jobModel = {
  async findJobById(vacanteId, client) {
    const sql = `
      SELECT v.id_vacante AS id, v.id_empresa, e.nombre AS empresa, v.titulo,
             v.descripcion, v.area, v.modalidad, v.ubicacion,
             v.salario_min, v.salario_max, v.moneda, v.estado, v.fecha_publicacion
      FROM vacantes v
      INNER JOIN empresas e ON e.id_empresa = v.id_empresa
      WHERE v.id_vacante = ?
      LIMIT 1
    `;
    const { rows } = await getExecutor(client).query(sql, [vacanteId]);
    return rows[0] || null;
  },

  async updateApplicationKanbanStage({ postulacionId, nuevaEtapa, notas = null }, client) {
    const executor = getExecutor(client);
    const mappedStage = STAGE_ENUM_MAP[nuevaEtapa] || 'Postulados';

    await executor.query(
      `
      UPDATE postulaciones
      SET etapa_actual = ?,
          notas_reclutador = COALESCE(?, notas_reclutador)
      WHERE id_postulacion = ?
      `,
      [mappedStage, notas, postulacionId]
    );

    const { rows } = await executor.query(
      `
      SELECT id_postulacion AS id, id_vacante AS vacante_id, id_candidato AS candidato_id,
             etapa_actual AS etapa_kanban, puntaje_ia AS puntaje_compatibilidad
      FROM postulaciones
      WHERE id_postulacion = ?
      LIMIT 1
      `,
      [postulacionId]
    );
    return rows[0] || null;
  },

  async getFunnelMetrics(vacanteId = null, client) {
    const sql = `
      SELECT etapa_actual AS etapa_kanban,
             COUNT(*) AS total,
             ROUND(AVG(puntaje_ia), 2) AS promedio_compatibilidad
      FROM postulaciones
      WHERE (? IS NULL OR id_vacante = ?)
      GROUP BY etapa_actual
      ORDER BY total DESC
    `;
    const { rows } = await getExecutor(client).query(sql, [vacanteId, vacanteId]);
    return rows;
  },

  async recordBccrRate({ compra, venta }, client) {
    const executor = getExecutor(client);
    const { rows: insertResult } = await executor.query(
      'INSERT INTO tipo_cambio_bccr (compra, venta) VALUES (?, ?)',
      [compra, venta]
    );
    return { id: insertResult.insertId, compra, venta };
  },

  async getLatestBccrRate(client) {
    const executor = getExecutor(client);
    const { rows } = await executor.query(
      `
      SELECT id_registro AS id, compra, venta, fecha_consulta
      FROM tipo_cambio_bccr
      ORDER BY fecha_consulta DESC, id_registro DESC
      LIMIT 1
      `
    );
    return rows[0] || null;
  },

  async findCandidateByUserId(usuarioId, client) {
    const executor = getExecutor(client);
    const { rows } = await executor.query(
      `
      SELECT id_candidato, id_usuario, cedula, telefono, ubicacion, titular, resumen, url_cv_pdf
      FROM candidatos
      WHERE id_usuario = ?
      LIMIT 1
      `,
      [usuarioId]
    );
    return rows[0] || null;
  },

  async updateCandidateCv({ idCandidato, urlCvPdf, resumen = null }, client) {
    const executor = getExecutor(client);
    await executor.query(
      `
      UPDATE candidatos
      SET url_cv_pdf = ?,
          resumen = COALESCE(?, resumen)
      WHERE id_candidato = ?
      `,
      [urlCvPdf, resumen, idCandidato]
    );
  },

  async upsertApplication(
    { idCandidato, idVacante, puntajeIa = null, notasReclutador = null },
    client
  ) {
    const executor = getExecutor(client);
    await executor.query(
      `
      INSERT INTO postulaciones (id_candidato, id_vacante, etapa_actual, puntaje_ia, notas_reclutador)
      VALUES (?, ?, 'Postulados', ?, ?)
      ON DUPLICATE KEY UPDATE
        puntaje_ia = VALUES(puntaje_ia),
        notas_reclutador = COALESCE(VALUES(notas_reclutador), notas_reclutador)
      `,
      [idCandidato, idVacante, puntajeIa, notasReclutador]
    );

    const { rows } = await executor.query(
      `
      SELECT p.id_postulacion AS id,
             p.id_candidato,
             p.id_vacante,
             v.titulo AS vacante_titulo,
             p.etapa_actual,
             p.puntaje_ia,
             p.notas_reclutador,
             p.fecha_envio
      FROM postulaciones p
      INNER JOIN vacantes v ON v.id_vacante = p.id_vacante
      WHERE p.id_candidato = ? AND p.id_vacante = ?
      LIMIT 1
      `,
      [idCandidato, idVacante]
    );
    return rows[0] || null;
  },

  async logWebhookEvent({ direccion, evento, origen = 'n8n', payload = {}, estado = 'procesado' }) {
    // Registro ligero en memoria/log compatible con el esquema 3FN
    return {
      direccion,
      evento,
      origen,
      estado,
      timestamp: new Date().toISOString(),
      payloadKeys: Object.keys(payload || {}),
    };
  },
};

module.exports = jobModel;
