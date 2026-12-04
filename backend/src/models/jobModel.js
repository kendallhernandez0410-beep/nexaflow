const { randomUUID } = require('crypto');
const db = require('../config/db');

const getExecutor = (client) => client || db;

const jobModel = {
  async findJobById(vacanteId, client) {
    const sql = `
      SELECT id, reclutador_id, titulo, descripcion, requisitos,
             salario_min_crc, salario_max_crc, moneda, ubicacion, estado,
             creado_en, actualizado_en
      FROM vacantes
      WHERE id = ?
      LIMIT 1
    `;
    const { rows } = await getExecutor(client).query(sql, [vacanteId]);
    return rows[0] || null;
  },

  async updateApplicationKanbanStage({ postulacionId, nuevaEtapa, notas = null }, client) {
    const executor = getExecutor(client);
    await executor.query(
      `
      UPDATE postulaciones
      SET etapa_kanban = ?,
          notas = COALESCE(?, notas),
          actualizado_en = NOW()
      WHERE id = ?
      `,
      [nuevaEtapa, notas, postulacionId]
    );

    const { rows } = await executor.query(
      `
      SELECT id, vacante_id, candidato_id, etapa_kanban, puntaje_compatibilidad, actualizado_en
      FROM postulaciones
      WHERE id = ?
      LIMIT 1
      `,
      [postulacionId]
    );
    return rows[0] || null;
  },

  async getFunnelMetrics(vacanteId = null, client) {
    const sql = `
      SELECT etapa_kanban,
             COUNT(*) AS total,
             ROUND(AVG(puntaje_compatibilidad), 2) AS promedio_compatibilidad
      FROM postulaciones
      WHERE (? IS NULL OR vacante_id = ?)
      GROUP BY etapa_kanban
      ORDER BY total DESC
    `;
    const { rows } = await getExecutor(client).query(sql, [vacanteId, vacanteId]);
    return rows;
  },

  async logWebhookEvent(
    { direccion, evento, origen = 'n8n', payload = {}, estado = 'procesado', respuesta = {} },
    client
  ) {
    const id = randomUUID();
    const executor = getExecutor(client);

    await executor.query(
      `
      INSERT INTO webhook_eventos (id, direccion, evento, origen, payload, estado, respuesta)
      VALUES (?, ?, ?, ?, ?, ?, ?)
      `,
      [id, direccion, evento, origen, JSON.stringify(payload), estado, JSON.stringify(respuesta)]
    );

    const { rows } = await executor.query(
      `
      SELECT id, direccion, evento, origen, estado, creado_en
      FROM webhook_eventos
      WHERE id = ?
      LIMIT 1
      `,
      [id]
    );
    return rows[0];
  },
};

module.exports = jobModel;
