const { randomUUID } = require('crypto');
const db = require('../config/db');

const getExecutor = (client) => client || db;

const userModel = {
  async findByEmail(correo, client) {
    const sql = `
      SELECT id, nombre_completo, correo, password_hash, rol, telefono, cedula,
             cv_texto, habilidades, acepto_politica_privacidad,
             version_politica_privacidad, fecha_aceptacion_politica,
             estado, creado_en, actualizado_en
      FROM usuarios
      WHERE LOWER(correo) = LOWER(?)
      LIMIT 1
    `;
    const { rows } = await getExecutor(client).query(sql, [correo]);
    return rows[0] || null;
  },

  async findById(id, client) {
    const sql = `
      SELECT id, nombre_completo, correo, rol, telefono, cedula,
             cv_texto, habilidades, acepto_politica_privacidad,
             version_politica_privacidad, fecha_aceptacion_politica,
             estado, creado_en, actualizado_en
      FROM usuarios
      WHERE id = ?
      LIMIT 1
    `;
    const { rows } = await getExecutor(client).query(sql, [id]);
    return rows[0] || null;
  },

  async create(
    {
      nombreCompleto,
      correo,
      passwordHash,
      rol,
      telefono = null,
      cedula = null,
      aceptoPoliticaPrivacidad,
      versionPoliticaPrivacidad,
    },
    client
  ) {
    const id = randomUUID();
    const executor = getExecutor(client);

    await executor.query(
      `
      INSERT INTO usuarios (
        id,
        nombre_completo,
        correo,
        password_hash,
        rol,
        telefono,
        cedula,
        habilidades,
        acepto_politica_privacidad,
        version_politica_privacidad,
        fecha_aceptacion_politica
      )
      VALUES (?, ?, LOWER(?), ?, ?, ?, ?, ?, ?, ?, NOW())
      `,
      [
        id,
        nombreCompleto,
        correo,
        passwordHash,
        rol,
        telefono,
        cedula,
        JSON.stringify([]),
        aceptoPoliticaPrivacidad ? 1 : 0,
        versionPoliticaPrivacidad,
      ]
    );

    return this.findById(id, client);
  },

  async getArcoDossier(usuarioId, client) {
    const executor = getExecutor(client);
    const usuario = await this.findById(usuarioId, client);

    if (!usuario) {
      return null;
    }

    const [applicationsRes, legalAuditsRes, aiLogsRes] = await Promise.all([
      executor.query(
        `
        SELECT p.id, p.vacante_id, v.titulo AS vacante_titulo, p.etapa_kanban,
               p.puntaje_compatibilidad, p.cv_snapshot, p.notas, p.creado_en, p.actualizado_en
        FROM postulaciones p
        LEFT JOIN vacantes v ON v.id = p.vacante_id
        WHERE p.candidato_id = ?
        ORDER BY p.creado_en DESC
        `,
        [usuarioId]
      ),
      executor.query(
        `
        SELECT id, accion, ley_referencia, version_politica, ip_origen, detalles, creado_en
        FROM auditoria_legal
        WHERE usuario_id = ?
        ORDER BY creado_en DESC
        `,
        [usuarioId]
      ),
      executor.query(
        `
        SELECT id, agente, modelo, prompt_resumen, estado, creado_en
        FROM bitacora_agentes_ia
        WHERE usuario_id = ?
        ORDER BY creado_en DESC
        `,
        [usuarioId]
      ),
    ]);

    return {
      usuario,
      postulaciones: applicationsRes.rows,
      auditoria_legal: legalAuditsRes.rows,
      interacciones_ia: aiLogsRes.rows,
    };
  },

  async anonymizeAccount(usuarioId, client) {
    const anonymizedEmail = `anon_${usuarioId}@anonimizado.nexaflow.invalid`;
    const executor = getExecutor(client);

    await executor.query(
      `
      UPDATE usuarios
      SET nombre_completo = 'Usuario Anonimizado (ARCO)',
          correo = ?,
          password_hash = 'ANONIMIZADO',
          telefono = NULL,
          cedula = NULL,
          cv_texto = NULL,
          habilidades = ?,
          estado = 'anonimizado',
          actualizado_en = NOW()
      WHERE id = ?
      `,
      [anonymizedEmail, JSON.stringify([]), usuarioId]
    );

    const { rows } = await executor.query(
      'SELECT id, estado, actualizado_en FROM usuarios WHERE id = ? LIMIT 1',
      [usuarioId]
    );
    return rows[0] || null;
  },

  async hardDeleteAccount(usuarioId, client) {
    const executor = getExecutor(client);
    const { rows } = await executor.query('DELETE FROM usuarios WHERE id = ?', [usuarioId]);
    if (rows && rows.affectedRows === 0) {
      return null;
    }
    return { id: usuarioId };
  },
};

module.exports = userModel;
