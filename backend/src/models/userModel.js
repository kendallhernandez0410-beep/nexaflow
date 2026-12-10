const db = require('../config/db');

const getExecutor = (client) => client || db;

const userModel = {
  async findByEmail(correo, client) {
    const sql = `
      SELECT u.id_usuario AS id,
             u.id_empresa,
             u.nombre AS nombre_completo,
             u.correo,
             u.hash_clave AS password_hash,
             r.nombre AS rol,
             u.estado,
             u.fecha_registro AS creado_en,
             c.id_candidato,
             c.cedula,
             c.telefono,
             c.ubicacion,
             c.titular,
             c.resumen AS cv_texto,
             c.habilidades_json AS habilidades,
             c.url_cv_pdf
      FROM usuarios u
      INNER JOIN roles r ON r.id_rol = u.id_rol
      LEFT JOIN candidatos c ON c.id_usuario = u.id_usuario
      WHERE LOWER(u.correo) = LOWER(?)
      LIMIT 1
    `;
    const { rows } = await getExecutor(client).query(sql, [correo]);
    return rows[0] || null;
  },

  async findById(id, client) {
    const sql = `
      SELECT u.id_usuario AS id,
             u.id_empresa,
             u.nombre AS nombre_completo,
             u.correo,
             r.nombre AS rol,
             u.estado,
             u.fecha_registro AS creado_en,
             c.id_candidato,
             c.cedula,
             c.telefono,
             c.ubicacion,
             c.titular,
             c.resumen AS cv_texto,
             c.habilidades_json AS habilidades,
             c.url_cv_pdf
      FROM usuarios u
      INNER JOIN roles r ON r.id_rol = u.id_rol
      LEFT JOIN candidatos c ON c.id_usuario = u.id_usuario
      WHERE u.id_usuario = ?
      LIMIT 1
    `;
    const { rows } = await getExecutor(client).query(sql, [id]);
    return rows[0] || null;
  },

  async findAuthById(id, client) {
    const sql = `
      SELECT u.id_usuario AS id,
             u.id_empresa,
             u.nombre AS nombre_completo,
             u.correo,
             u.hash_clave AS password_hash,
             r.nombre AS rol,
             u.estado
      FROM usuarios u
      INNER JOIN roles r ON r.id_rol = u.id_rol
      WHERE u.id_usuario = ?
      LIMIT 1
    `;
    const { rows } = await getExecutor(client).query(sql, [id]);
    return rows[0] || null;
  },

  async updatePasswordHash(id, passwordHash, client) {
    await getExecutor(client).query(
      'UPDATE usuarios SET hash_clave = ? WHERE id_usuario = ?',
      [passwordHash, id]
    );
  },

  async create(
    {
      nombreCompleto,
      correo,
      passwordHash,
      rol = 'candidato',
      telefono = null,
      cedula = null,
    },
    client
  ) {
    const executor = getExecutor(client);

    const roleRes = await executor.query(
      'SELECT id_rol FROM roles WHERE nombre = ? LIMIT 1',
      [rol]
    );
    const idRol = roleRes.rows[0]?.id_rol || 1;

    const { rows: insertResult } = await executor.query(
      `
      INSERT INTO usuarios (id_rol, nombre, correo, hash_clave, estado)
      VALUES (?, ?, LOWER(?), ?, 'activo')
      `,
      [idRol, nombreCompleto, correo, passwordHash]
    );

    const userId = insertResult.insertId;

    if (rol === 'candidato') {
      const cleanCedula = typeof cedula === 'string' && cedula.trim() ? cedula.trim() : null;
      const cleanTelefono = typeof telefono === 'string' && telefono.trim() ? telefono.trim() : null;
      await executor.query(
        `
        INSERT INTO candidatos (id_usuario, cedula, telefono, habilidades_json)
        VALUES (?, ?, ?, ?)
        `,
        [userId, cleanCedula, cleanTelefono, JSON.stringify([])]
      );
    }

    return this.findById(userId, client);
  },

  async getArcoDossier(usuarioId, client) {
    const executor = getExecutor(client);
    const usuario = await this.findById(usuarioId, client);

    if (!usuario) {
      return null;
    }

    const [applicationsRes, legalAuditsRes, aiLogsRes] = await Promise.all([
      usuario.id_candidato
        ? executor.query(
            `
            SELECT p.id_postulacion AS id,
                   p.id_vacante AS vacante_id,
                   v.titulo AS vacante_titulo,
                   p.etapa_actual AS etapa_kanban,
                   p.puntaje_ia AS puntaje_compatibilidad,
                   p.notas_reclutador AS notas,
                   p.fecha_envio AS creado_en
            FROM postulaciones p
            INNER JOIN vacantes v ON v.id_vacante = p.id_vacante
            WHERE p.id_candidato = ?
            ORDER BY p.fecha_envio DESC
            `,
            [usuario.id_candidato]
          )
        : Promise.resolve({ rows: [] }),
      executor.query(
        `
        SELECT id_registro AS id, tipo_accion AS accion, ip_origen, detalle, marca_tiempo AS creado_en
        FROM auditoria_legal
        WHERE id_usuario = ?
        ORDER BY marca_tiempo DESC
        `,
        [usuarioId]
      ),
      executor.query(
        `
        SELECT id_log AS id, nombre_agente AS agente, modelo_usado AS modelo,
               entrada_resumen AS prompt_resumen, fecha_ejecucion AS creado_en
        FROM bitacora_agentes_ia
        WHERE id_usuario = ?
        ORDER BY fecha_ejecucion DESC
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
      SET nombre = 'Usuario Anonimizado (ARCO)',
          correo = ?,
          hash_clave = 'ANONIMIZADO',
          estado = 'eliminado'
      WHERE id_usuario = ?
      `,
      [anonymizedEmail, usuarioId]
    );

    await executor.query(
      `
      UPDATE candidatos
      SET cedula = NULL,
          telefono = NULL,
          ubicacion = NULL,
          titular = NULL,
          resumen = NULL,
          habilidades_json = ?,
          url_cv_pdf = NULL
      WHERE id_usuario = ?
      `,
      [JSON.stringify([]), usuarioId]
    );

    const { rows } = await executor.query(
      'SELECT id_usuario AS id, estado FROM usuarios WHERE id_usuario = ? LIMIT 1',
      [usuarioId]
    );
    return rows[0] || null;
  },

  async hardDeleteAccount(usuarioId, client) {
    const executor = getExecutor(client);
    const { rows } = await executor.query('DELETE FROM usuarios WHERE id_usuario = ?', [usuarioId]);
    if (rows && rows.affectedRows === 0) {
      return null;
    }
    return { id: usuarioId };
  },
};

module.exports = userModel;
