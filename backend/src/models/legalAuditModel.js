const { randomUUID } = require('crypto');
const db = require('../config/db');

const getExecutor = (client) => client || db;

const legalAuditModel = {
  async record(
    {
      usuarioId = null,
      accion,
      leyReferencia = 'Ley N.º 8968 (Costa Rica)',
      versionPolitica = null,
      ipOrigen = null,
      userAgent = null,
      detalles = {},
    },
    client
  ) {
    const id = randomUUID();
    const executor = getExecutor(client);

    await executor.query(
      `
      INSERT INTO auditoria_legal (
        id,
        usuario_id,
        accion,
        ley_referencia,
        version_politica,
        ip_origen,
        user_agent,
        detalles
      )
      VALUES (?, ?, ?, ?, ?, ?, ?, ?)
      `,
      [
        id,
        usuarioId,
        accion,
        leyReferencia,
        versionPolitica,
        ipOrigen,
        userAgent,
        JSON.stringify(detalles),
      ]
    );

    const { rows } = await executor.query(
      `
      SELECT id, usuario_id, accion, ley_referencia, version_politica, creado_en
      FROM auditoria_legal
      WHERE id = ?
      LIMIT 1
      `,
      [id]
    );

    return rows[0];
  },

  async findByUserId(usuarioId, client) {
    const sql = `
      SELECT id, usuario_id, accion, ley_referencia, version_politica,
             ip_origen, user_agent, detalles, creado_en
      FROM auditoria_legal
      WHERE usuario_id = ?
      ORDER BY creado_en DESC
    `;
    const { rows } = await getExecutor(client).query(sql, [usuarioId]);
    return rows;
  },
};

module.exports = legalAuditModel;
