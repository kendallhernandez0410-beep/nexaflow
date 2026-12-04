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
      WHERE LOWER(correo) = LOWER($1)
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
      WHERE id = $1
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
    const sql = `
      INSERT INTO usuarios (
        nombre_completo,
        correo,
        password_hash,
        rol,
        telefono,
        cedula,
        acepto_politica_privacidad,
        version_politica_privacidad,
        fecha_aceptacion_politica
      )
      VALUES ($1, LOWER($2), $3, $4, $5, $6, $7, $8, NOW())
      RETURNING id, nombre_completo, correo, rol, telefono, cedula,
                acepto_politica_privacidad, version_politica_privacidad,
                fecha_aceptacion_politica, estado, creado_en
    `;
    const params = [
      nombreCompleto,
      correo,
      passwordHash,
      rol,
      telefono,
      cedula,
      aceptoPoliticaPrivacidad,
      versionPoliticaPrivacidad,
    ];
    const { rows } = await getExecutor(client).query(sql, params);
    return rows[0];
  },

  async getArcoDossier(usuarioId, client) {
    const executor = getExecutor(client);

    const userRes = await executor.query(
      `
      SELECT id, nombre_completo, correo, rol, telefono, cedula, cv_texto,
             habilidades, acepto_politica_privacidad, version_politica_privacidad,
             fecha_aceptacion_politica, estado, creado_en, actualizado_en
      FROM usuarios
      WHERE id = $1
      `,
      [usuarioId]
    );

    if (!userRes.rows[0]) {
      return null;
    }

    const [applicationsRes, legalAuditsRes, aiLogsRes] = await Promise.all([
      executor.query(
        `
        SELECT p.id, p.vacante_id, v.titulo AS vacante_titulo, p.etapa_kanban,
               p.puntaje_compatibilidad, p.cv_snapshot, p.notas, p.creado_en, p.actualizado_en
        FROM postulaciones p
        LEFT JOIN vacantes v ON v.id = p.vacante_id
        WHERE p.candidato_id = $1
        ORDER BY p.creado_en DESC
        `,
        [usuarioId]
      ),
      executor.query(
        `
        SELECT id, accion, ley_referencia, version_politica, ip_origen, detalles, creado_en
        FROM auditoria_legal
        WHERE usuario_id = $1
        ORDER BY creado_en DESC
        `,
        [usuarioId]
      ),
      executor.query(
        `
        SELECT id, agente, modelo, prompt_resumen, estado, creado_en
        FROM bitacora_agentes_ia
        WHERE usuario_id = $1
        ORDER BY creado_en DESC
        `,
        [usuarioId]
      ),
    ]);

    return {
      usuario: userRes.rows[0],
      postulaciones: applicationsRes.rows,
      auditoria_legal: legalAuditsRes.rows,
      interacciones_ia: aiLogsRes.rows,
    };
  },

  async anonymizeAccount(usuarioId, client) {
    const anonymizedEmail = `anon_${usuarioId}@anonimizado.nexaflow.invalid`;
    const sql = `
      UPDATE usuarios
      SET nombre_completo = 'Usuario Anonimizado (ARCO)',
          correo = $2,
          password_hash = 'ANONIMIZADO',
          telefono = NULL,
          cedula = NULL,
          cv_texto = NULL,
          habilidades = '[]'::jsonb,
          estado = 'anonimizado',
          actualizado_en = NOW()
      WHERE id = $1
      RETURNING id, estado, actualizado_en
    `;
    const { rows } = await getExecutor(client).query(sql, [usuarioId, anonymizedEmail]);
    return rows[0] || null;
  },

  async hardDeleteAccount(usuarioId, client) {
    const sql = `
      DELETE FROM usuarios
      WHERE id = $1
      RETURNING id
    `;
    const { rows } = await getExecutor(client).query(sql, [usuarioId]);
    return rows[0] || null;
  },
};

module.exports = userModel;
