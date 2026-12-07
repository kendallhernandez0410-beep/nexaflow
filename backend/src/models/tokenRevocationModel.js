const db = require('../config/db');

const tokenRevocationModel = {
  async revoke({ jti, usuarioId = null, expiraEn }) {
    if (!jti) return false;
    const expiryDate = expiraEn instanceof Date ? expiraEn : new Date(expiraEn || Date.now() + 8 * 3600 * 1000);
    await db.query(
      `
      INSERT IGNORE INTO tokens_revocados (jti, id_usuario, expira_en)
      VALUES (?, ?, ?)
      `,
      [jti, usuarioId, expiryDate]
    );
    return true;
  },

  async isRevoked(jti) {
    if (!jti) return false;
    const { rows } = await db.query(
      'SELECT jti FROM tokens_revocados WHERE jti = ? LIMIT 1',
      [jti]
    );
    return Boolean(rows[0]);
  },
};

module.exports = tokenRevocationModel;
