const db = require('../config/db');

const getExecutor = (client) => client || db;

const jobModel = {
  async findJobById(vacanteId, client) {
    const sql = `
      SELECT id, reclutador_id, titulo, descripcion, requisitos,
             salario_min_crc, salario_max_crc, moneda, ubicacion, estado,
             creado_en, actualizado_en
      FROM vacantes
      WHERE id = $1
      LIMIT 1
    `;
    const { rows } = await getExecutor(client).query(sql, [vacanteId]);
    return rows[0] || null;
  },

  async updateApplicationKanbanStage({ postulacionId, nuevaEtapa, notas = null }, client) {
    const sql = `
      UPDATE postulaciones
      SET etapa_kanban = $2,
          notas = COALESCE($3, notas),
          actualizado_en = NOW()
      WHERE id = $1
      RETURNING id, vacante_id, candidato_id, etapa_kanban, puntaje_compatibilidad, actualizado_en
    `;
    const { rows } = await getExecutor(client).query(sql, [postulacionId, nuevaEtapa, notas]);
    return rows[0] || null;
  },

  async getFunnelMetrics(vacanteId = null, client) {
    const sql = `
      SELECT etapa_kanban,
             COUNT(*)::int AS total,
             ROUND(AVG(puntaje_compatibilidad), 2) AS promedio_compatibilidad
      FROM postulaciones
      WHERE ($1::uuid IS NULL OR vacante_id = $1)
      GROUP BY etapa_kanban
      ORDER BY total DESC
    `;
    const { rows } = await getExecutor(client).query(sql, [vacanteId]);
    return rows;
  },

  async logWebhookEvent({ direccion, evento, origen = 'n8n', payload = {}, estado = 'procesado', respuesta = {} }, client) {
    const sql = `
      INSERT INTO webhook_eventos (direccion, evento, origen, payload, estado, respuesta)
      VALUES ($1, $2, $3, $4::jsonb, $5, $6::jsonb)
      RETURNING id, direccion, evento, origen, estado, creado_en
    `;
    const params = [
      direccion,
      evento,
      origen,
      JSON.stringify(payload),
      estado,
      JSON.stringify(respuesta),
    ];
    const { rows } = await getExecutor(client).query(sql, params);
    return rows[0];
  },
};

module.exports = jobModel;
