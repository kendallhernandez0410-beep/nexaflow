const crypto = require('crypto');
const db = require('../config/db');

const hashToken = (rawToken) =>
  crypto.createHash('sha256').update(String(rawToken)).digest('hex');

const passwordResetModel = {
  hashToken,

  async createToken({ usuarioId, rawToken, expiresInMinutes = 30 }) {
    const tokenHash = hashToken(rawToken);
    const expiraEn = new Date(Date.now() + expiresInMinutes * 60 * 1000);

    // Invalidar tokens previos no usados del mismo usuario
    await db.query(
      'UPDATE tokens_recuperacion SET usado = 1 WHERE id_usuario = ? AND usado = 0',
      [usuarioId]
    );

    await db.query(
      `INSERT INTO tokens_recuperacion (id_usuario, token_hash, expira_en, usado)
       VALUES (?, ?, ?, 0)`,
      [usuarioId, tokenHash, expiraEn]
    );

    return { expiraEn };
  },

  async findValidToken(rawToken) {
    const tokenHash = hashToken(rawToken);
    const { rows } = await db.query(
      `SELECT id_token, id_usuario, expira_en, usado
       FROM tokens_recuperacion
       WHERE token_hash = ? AND usado = 0 AND expira_en > NOW()
       LIMIT 1`,
      [tokenHash]
    );
    return rows[0] || null;
  },

  async markAsUsed(idToken) {
    await db.query('UPDATE tokens_recuperacion SET usado = 1 WHERE id_token = ?', [idToken]);
  },
};

module.exports = passwordResetModel;
