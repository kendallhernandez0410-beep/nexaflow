const db = require('../config/db');

const getExecutor = (client) => client || db;

const aiAuditModel = {
  async logUsage(
    {
      usuarioId = null,
      agente,
      modelo,
      promptResumen = null,
      entrada = {},
      salida = {},
      estado = 'exito',
      errorMensaje = null,
    },
    client
  ) {
    const executor = getExecutor(client);
    const entradaResumen =
      promptResumen || JSON.stringify(entrada || {}).slice(0, 1000);
    const salidaResumen =
      estado === 'error'
        ? `ERROR: ${errorMensaje || 'Fallo en agente IA'}`
        : JSON.stringify(salida || {}).slice(0, 2000);

    const { rows: insertResult } = await executor.query(
      `
      INSERT INTO bitacora_agentes_ia (
        id_usuario,
        nombre_agente,
        entrada_resumen,
        salida_resumen,
        modelo_usado
      )
      VALUES (?, ?, ?, ?, ?)
      `,
      [usuarioId, agente, entradaResumen, salidaResumen, modelo]
    );

    const { rows } = await executor.query(
      `
      SELECT id_log AS id, id_usuario AS usuario_id, nombre_agente AS agente,
             modelo_usado AS modelo, fecha_ejecucion AS creado_en
      FROM bitacora_agentes_ia
      WHERE id_log = ?
      LIMIT 1
      `,
      [insertResult.insertId]
    );
    return rows[0];
  },

  async findRecent({ agente = null, usuarioId = null, idEmpresa = null, limit = 50 } = {}, client) {
    const safeLimit = Math.min(Math.max(Number(limit) || 50, 1), 200);
    const sql = `
      SELECT b.id_log AS id, b.id_usuario AS usuario_id, b.nombre_agente AS agente,
             b.entrada_resumen AS prompt_resumen, b.salida_resumen,
             b.modelo_usado AS modelo, b.fecha_ejecucion AS creado_en
      FROM bitacora_agentes_ia b
      LEFT JOIN usuarios u ON u.id_usuario = b.id_usuario
      WHERE (? IS NULL OR b.nombre_agente = ?)
        AND (? IS NULL OR b.id_usuario = ?)
        AND (? IS NULL OR u.id_empresa = ?)
      ORDER BY b.fecha_ejecucion DESC
      LIMIT ${safeLimit}
    `;
    const { rows } = await getExecutor(client).query(sql, [
      agente,
      agente,
      usuarioId,
      usuarioId,
      idEmpresa,
      idEmpresa,
    ]);
    return rows;
  },
};

module.exports = aiAuditModel;
