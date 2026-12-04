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
    const sql = `
      INSERT INTO auditoria_legal (
        usuario_id,
        accion,
        ley_referencia,
        version_politica,
        ip_origen,
        user_agent,
        detalles
      )
      VALUES ($1, $2, $3, $4, $5, $6, $7::jsonb)
      RETURNING id, usuario_id, accion, ley_referencia, version_politica, creado_en
    `;
    const params = [
      usuarioId,
      accion,
      leyReferencia,
      versionPolitica,
      ipOrigen,
      userAgent,
      JSON.stringify(detalles),
    ];
    const { rows } = await getExecutor(client).query(sql, params);
    return rows[0];
  },

  async findByUserId(usuarioId, client) {
    const sql = `
      SELECT id, usuario_id, accion, ley_referencia, version_politica,
             ip_origen, user_agent, detalles, creado_en
      FROM auditoria_legal
      WHERE usuario_id = $1
      ORDER BY creado_en DESC
    `;
    const { rows } = await getExecutor(client).query(sql, [usuarioId]);
    return rows;
  },
};

module.exports = legalAuditModel;
