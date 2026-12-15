const db = require('../config/db');

const VALID_CHATBOTS = new Set([
  'admin_copilot',
  'asistente_postulacion',
  'simulador_entrevista',
  'portal_candidato',
  'portal_reclutador',
]);

const chatbotHistoryModel = {
  /**
   * Guarda un turno completo (mensaje del usuario + respuesta de la IA) en `historial_chatbots_ia`.
   */
  async saveExchange({
    usuarioId = null,
    chatbot,
    contextoId = null,
    mensajeUsuario = '',
    respuestaIa = '',
    modeloUsado = null,
  }) {
    if (!VALID_CHATBOTS.has(chatbot)) return;
    const cleanUser = String(mensajeUsuario || '').trim();
    const cleanAssistant = String(respuestaIa || '').trim();
    const safeContext = contextoId ? String(contextoId).slice(0, 120) : null;
    const safeModel = modeloUsado ? String(modeloUsado).slice(0, 120) : null;

    if (cleanUser) {
      await db.query(
        `INSERT INTO historial_chatbots_ia (id_usuario, chatbot, contexto_id, rol, contenido, modelo_usado)
         VALUES (?, ?, ?, 'user', ?, NULL)`,
        [usuarioId, chatbot, safeContext, cleanUser.slice(0, 4000)]
      );
    }

    if (cleanAssistant) {
      await db.query(
        `INSERT INTO historial_chatbots_ia (id_usuario, chatbot, contexto_id, rol, contenido, modelo_usado)
         VALUES (?, ?, ?, 'assistant', ?, ?)`,
        [usuarioId, chatbot, safeContext, cleanAssistant.slice(0, 6000), safeModel]
      );
    }
  },

  /**
   * Recupera los últimos mensajes guardados de un chatbot para el usuario autenticado.
   */
  async getHistory({ usuarioId, chatbot, contextoId = null, limite = 20 }) {
    if (!usuarioId || !VALID_CHATBOTS.has(chatbot)) return [];
    const safeLimit = Math.max(1, Math.min(50, Number(limite) || 20));
    const whereContext = contextoId ? ' AND contexto_id = ?' : '';
    const params = contextoId
      ? [usuarioId, chatbot, String(contextoId).slice(0, 120), safeLimit]
      : [usuarioId, chatbot, safeLimit];

    const { rows } = await db.query(
      `
      SELECT id_mensaje, chatbot, contexto_id, rol, contenido, modelo_usado, fecha
      FROM historial_chatbots_ia
      WHERE id_usuario = ? AND chatbot = ?${whereContext}
      ORDER BY id_mensaje DESC
      LIMIT ?
      `,
      params
    );

    return (rows || []).reverse();
  },
};

module.exports = chatbotHistoryModel;
