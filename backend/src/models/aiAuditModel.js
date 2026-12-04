const { randomUUID } = require('crypto');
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
      tokensEntrada = 0,
      tokensSalida = 0,
      tokensTotales = 0,
      latenciaMs = 0,
      estado = 'exito',
      errorMensaje = null,
    },
    client
  ) {
    const id = randomUUID();
    const executor = getExecutor(client);

    await executor.query(
      `
      INSERT INTO bitacora_agentes_ia (
        id,
        usuario_id,
        agente,
        modelo,
        prompt_resumen,
        entrada,
        salida,
        tokens_entrada,
        tokens_salida,
        tokens_totales,
        latencia_ms,
        estado,
        error_mensaje
      )
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      `,
      [
        id,
        usuarioId,
        agente,
        modelo,
        promptResumen,
        JSON.stringify(entrada),
        JSON.stringify(salida),
        tokensEntrada,
        tokensSalida,
        tokensTotales,
        latenciaMs,
        estado,
        errorMensaje,
      ]
    );

    const { rows } = await executor.query(
      `
      SELECT id, agente, modelo, tokens_totales, latencia_ms, estado, creado_en
      FROM bitacora_agentes_ia
      WHERE id = ?
      LIMIT 1
      `,
      [id]
    );
    return rows[0];
  },

  async findRecent({ agente = null, usuarioId = null, limit = 50 } = {}, client) {
    const safeLimit = Math.min(Math.max(Number(limit) || 50, 1), 200);
    const sql = `
      SELECT id, usuario_id, agente, modelo, prompt_resumen,
             tokens_entrada, tokens_salida, tokens_totales,
             latencia_ms, estado, error_mensaje, creado_en
      FROM bitacora_agentes_ia
      WHERE (? IS NULL OR agente = ?)
        AND (? IS NULL OR usuario_id = ?)
      ORDER BY creado_en DESC
      LIMIT ${safeLimit}
    `;
    const { rows } = await getExecutor(client).query(sql, [
      agente,
      agente,
      usuarioId,
      usuarioId,
    ]);
    return rows;
  },
};

module.exports = aiAuditModel;
