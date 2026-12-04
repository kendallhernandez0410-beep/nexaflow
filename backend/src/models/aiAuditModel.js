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
    const sql = `
      INSERT INTO bitacora_agentes_ia (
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
      VALUES ($1, $2, $3, $4, $5::jsonb, $6::jsonb, $7, $8, $9, $10, $11, $12)
      RETURNING id, agente, modelo, tokens_totales, latencia_ms, estado, creado_en
    `;
    const params = [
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
    ];
    const { rows } = await getExecutor(client).query(sql, params);
    return rows[0];
  },

  async findRecent({ agente = null, usuarioId = null, limit = 50 } = {}, client) {
    const safeLimit = Math.min(Math.max(Number(limit) || 50, 1), 200);
    const sql = `
      SELECT id, usuario_id, agente, modelo, prompt_resumen,
             tokens_entrada, tokens_salida, tokens_totales,
             latencia_ms, estado, error_mensaje, creado_en
      FROM bitacora_agentes_ia
      WHERE ($1::varchar IS NULL OR agente = $1)
        AND ($2::uuid IS NULL OR usuario_id = $2)
      ORDER BY creado_en DESC
      LIMIT $3
    `;
    const { rows } = await getExecutor(client).query(sql, [agente, usuarioId, safeLimit]);
    return rows;
  },
};

module.exports = aiAuditModel;
