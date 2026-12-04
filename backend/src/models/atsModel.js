const db = require('../config/db');

const parseJsonSafe = (val, fallback) => {
  if (Array.isArray(val) || (val && typeof val === 'object')) return val;
  if (typeof val === 'string') {
    try {
      return JSON.parse(val);
    } catch {
      return fallback;
    }
  }
  return fallback;
};

const atsModel = {
  // ---------------- VACANTES ----------------
  async listVacancies() {
    const { rows } = await db.query(
      `
      SELECT v.id_vacante AS id,
             v.id_empresa,
             e.nombre AS empresa,
             v.titulo,
             v.descripcion,
             v.area,
             v.modalidad,
             v.ubicacion,
             v.salario_min,
             v.salario_max,
             v.moneda,
             v.estado,
             v.fecha_publicacion
      FROM vacantes v
      INNER JOIN empresas e ON e.id_empresa = v.id_empresa
      ORDER BY v.fecha_publicacion DESC, v.id_vacante DESC
      `
    );
    return rows;
  },

  async createVacancy({
    idEmpresa = 1,
    titulo,
    descripcion,
    area = 'Ingeniería de Software',
    modalidad = 'Híbrido',
    ubicacion = 'San José',
    salarioMin = null,
    salarioMax = null,
    moneda = 'CRC',
    estado = 'Activa',
  }) {
    const { rows: insertRes } = await db.query(
      `
      INSERT INTO vacantes (
        id_empresa, titulo, descripcion, area, modalidad, ubicacion,
        salario_min, salario_max, moneda, estado
      )
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      `,
      [idEmpresa, titulo, descripcion, area, modalidad, ubicacion, salarioMin, salarioMax, moneda, estado]
    );
    const { rows } = await db.query(
      `
      SELECT v.id_vacante AS id, v.id_empresa, e.nombre AS empresa, v.titulo,
             v.descripcion, v.area, v.modalidad, v.ubicacion, v.salario_min,
             v.salario_max, v.moneda, v.estado, v.fecha_publicacion
      FROM vacantes v
      INNER JOIN empresas e ON e.id_empresa = v.id_empresa
      WHERE v.id_vacante = ?
      `,
      [insertRes.insertId]
    );
    return rows[0];
  },

  async updateVacancyStatus(idVacante, estado) {
    await db.query('UPDATE vacantes SET estado = ? WHERE id_vacante = ?', [estado, idVacante]);
    const { rows } = await db.query(
      'SELECT id_vacante AS id, estado FROM vacantes WHERE id_vacante = ? LIMIT 1',
      [idVacante]
    );
    return rows[0] || null;
  },

  async deleteVacancy(idVacante) {
    const { rows } = await db.query('DELETE FROM vacantes WHERE id_vacante = ?', [idVacante]);
    return rows.affectedRows > 0;
  },

  // ---------------- CANDIDATOS & POSTULACIONES ----------------
  async listCandidatesWithApplications() {
    const { rows } = await db.query(
      `
      SELECT p.id_postulacion AS postulacion_id,
             c.id_candidato AS candidato_id,
             u.id_usuario,
             u.nombre,
             u.correo,
             c.titular AS puesto_objetivo,
             c.telefono,
             c.ubicacion,
             c.resumen AS cv_texto,
             c.habilidades_json,
             c.url_cv_pdf,
             v.id_vacante AS vacante_id,
             v.titulo AS vacante_titulo,
             p.etapa_actual AS etapa,
             COALESCE(p.puntaje_ia, 80) AS compatibilidad_ia,
             p.notas_reclutador AS resumen_ajuste
      FROM postulaciones p
      INNER JOIN candidatos c ON c.id_candidato = p.id_candidato
      INNER JOIN usuarios u ON u.id_usuario = c.id_usuario
      INNER JOIN vacantes v ON v.id_vacante = p.id_vacante
      ORDER BY p.puntaje_ia DESC, p.fecha_envio DESC
      `
    );
    return rows.map((r) => ({
      ...r,
      habilidades: parseJsonSafe(r.habilidades_json, []),
    }));
  },

  async listMyApplications(usuarioId) {
    const { rows } = await db.query(
      `
      SELECT p.id_postulacion AS id,
             p.id_vacante AS vacante_id,
             v.titulo AS vacante_titulo,
             e.nombre AS empresa,
             p.etapa_actual AS etapa,
             DATE_FORMAT(p.fecha_envio, '%Y-%m-%d') AS fecha_postulacion,
             COALESCE(p.puntaje_ia, 80) AS compatibilidad_ia,
             c.url_cv_pdf
      FROM postulaciones p
      INNER JOIN candidatos c ON c.id_candidato = p.id_candidato
      INNER JOIN vacantes v ON v.id_vacante = p.id_vacante
      INNER JOIN empresas e ON e.id_empresa = v.id_empresa
      WHERE c.id_usuario = ?
      ORDER BY p.fecha_envio DESC
      `,
      [usuarioId]
    );
    return rows;
  },

  async updateApplicationStage(idPostulacion, etapaActual) {
    await db.query(
      'UPDATE postulaciones SET etapa_actual = ? WHERE id_postulacion = ?',
      [etapaActual, idPostulacion]
    );
    const { rows } = await db.query(
      'SELECT id_postulacion AS id, etapa_actual AS etapa FROM postulaciones WHERE id_postulacion = ? LIMIT 1',
      [idPostulacion]
    );
    return rows[0] || null;
  },

  async listSavedVacancyIds(usuarioId) {
    const { rows } = await db.query(
      `
      SELECT vg.id_vacante
      FROM vacantes_guardadas vg
      INNER JOIN candidatos c ON c.id_candidato = vg.id_candidato
      WHERE c.id_usuario = ?
      `,
      [usuarioId]
    );
    return rows.map((r) => String(r.id_vacante));
  },

  async toggleSavedVacancy(usuarioId, idVacante) {
    const { rows: candRows } = await db.query(
      'SELECT id_candidato FROM candidatos WHERE id_usuario = ? LIMIT 1',
      [usuarioId]
    );
    if (!candRows[0]) return { saved: false };
    const idCandidato = candRows[0].id_candidato;

    const { rows: existing } = await db.query(
      'SELECT id_guardada FROM vacantes_guardadas WHERE id_candidato = ? AND id_vacante = ? LIMIT 1',
      [idCandidato, idVacante]
    );

    if (existing[0]) {
      await db.query('DELETE FROM vacantes_guardadas WHERE id_guardada = ?', [existing[0].id_guardada]);
      return { saved: false };
    }

    await db.query(
      'INSERT INTO vacantes_guardadas (id_candidato, id_vacante) VALUES (?, ?)',
      [idCandidato, idVacante]
    );
    return { saved: true };
  },

  // ---------------- ENTREVISTAS ----------------
  async listInterviews(usuarioId, rol) {
    const isStaff = rol === 'reclutador' || rol === 'admin';
    const sql = `
      SELECT en.id_entrevista AS id,
             en.id_postulacion,
             en.fecha_hora,
             en.modalidad,
             en.enlace_sala,
             en.entrevistador,
             en.estado,
             u.nombre AS candidato_nombre,
             v.titulo AS vacante_titulo
      FROM entrevistas en
      INNER JOIN postulaciones p ON p.id_postulacion = en.id_postulacion
      INNER JOIN candidatos c ON c.id_candidato = p.id_candidato
      INNER JOIN usuarios u ON u.id_usuario = c.id_usuario
      INNER JOIN vacantes v ON v.id_vacante = p.id_vacante
      ${isStaff ? '' : 'WHERE c.id_usuario = ?'}
      ORDER BY en.fecha_hora ASC
    `;
    const { rows } = await db.query(sql, isStaff ? [] : [usuarioId]);
    return rows;
  },

  async createInterview({ idPostulacion, fechaHora, modalidad = 'Virtual', enlaceSala, entrevistador }) {
    const { rows: insertRes } = await db.query(
      `
      INSERT INTO entrevistas (id_postulacion, fecha_hora, modalidad, enlace_sala, entrevistador, estado)
      VALUES (?, ?, ?, ?, ?, 'Pendiente')
      `,
      [idPostulacion, fechaHora, modalidad, enlaceSala || null, entrevistador]
    );
    return { id: insertRes.insertId };
  },

  async updateInterviewStatus(idEntrevista, estado) {
    await db.query('UPDATE entrevistas SET estado = ? WHERE id_entrevista = ?', [estado, idEntrevista]);
    return { id: idEntrevista, estado };
  },

  // ---------------- EVALUACIONES ----------------
  async listEvaluations(usuarioId, rol) {
    const isCandidate = rol === 'candidato';
    if (isCandidate) {
      const { rows } = await db.query(
        `
        SELECT ev.id_evaluacion AS id,
               ev.titulo,
               ev.area,
               ev.duracion_minutos,
               ev.preguntas_json,
               COALESCE(re.estado, 'Pendiente') AS estado,
               re.puntaje_obtenido AS calificacion
        FROM evaluaciones ev
        LEFT JOIN candidatos c ON c.id_usuario = ?
        LEFT JOIN resultados_evaluaciones re
          ON re.id_evaluacion = ev.id_evaluacion AND re.id_candidato = c.id_candidato
        ORDER BY ev.id_evaluacion DESC
        `,
        [usuarioId]
      );
      return rows.map((r) => ({ ...r, preguntas: parseJsonSafe(r.preguntas_json, []) }));
    }

    const { rows } = await db.query(
      `
      SELECT id_evaluacion AS id, titulo, area, duracion_minutos, preguntas_json, fecha_creacion
      FROM evaluaciones
      ORDER BY id_evaluacion DESC
      `
    );
    return rows.map((r) => ({
      ...r,
      estado: 'Pendiente',
      preguntas: parseJsonSafe(r.preguntas_json, []),
    }));
  },

  async createEvaluation({ titulo, area = 'Ingeniería de Software', duracionMinutos = 20, preguntas = [] }) {
    const { rows: insertRes } = await db.query(
      `
      INSERT INTO evaluaciones (titulo, area, duracion_minutos, preguntas_json)
      VALUES (?, ?, ?, ?)
      `,
      [titulo, area, duracionMinutos, JSON.stringify(preguntas)]
    );
    return { id: insertRes.insertId, titulo, area, duracionMinutos, preguntas };
  },

  async saveEvaluationResult(usuarioId, idEvaluacion, puntajeObtenido) {
    const { rows: candRows } = await db.query(
      'SELECT id_candidato FROM candidatos WHERE id_usuario = ? LIMIT 1',
      [usuarioId]
    );
    if (!candRows[0]) return null;
    const idCandidato = candRows[0].id_candidato;

    await db.query(
      `
      INSERT INTO resultados_evaluaciones (id_evaluacion, id_candidato, puntaje_obtenido, estado, fecha_fin)
      VALUES (?, ?, ?, 'Completada', NOW())
      ON DUPLICATE KEY UPDATE
        puntaje_obtenido = VALUES(puntaje_obtenido),
        estado = 'Completada',
        fecha_fin = NOW()
      `,
      [idEvaluacion, idCandidato, puntajeObtenido]
    );
    return { idEvaluacion, idCandidato, puntajeObtenido, estado: 'Completada' };
  },

  // ---------------- MENSAJES ----------------
  async listMessages(usuarioId, rol) {
    const isStaff = rol === 'reclutador' || rol === 'admin';
    const sql = `
      SELECT m.id_mensaje AS id,
             m.id_postulacion,
             m.contenido,
             m.leido,
             m.fecha_envio,
             u.nombre AS nombre_remitente,
             r.nombre AS rol_remitente
      FROM mensajes m
      INNER JOIN usuarios u ON u.id_usuario = m.id_emisor
      INNER JOIN roles r ON r.id_rol = u.id_rol
      ${isStaff ? '' : 'WHERE m.id_emisor = ? OR m.id_receptor = ?'}
      ORDER BY m.fecha_envio ASC
    `;
    const { rows } = await db.query(sql, isStaff ? [] : [usuarioId, usuarioId]);
    return rows;
  },

  async createMessage({ idEmisor, idReceptor = 2, idPostulacion = null, contenido }) {
    const { rows: insertRes } = await db.query(
      `
      INSERT INTO mensajes (id_emisor, id_receptor, id_postulacion, contenido, leido)
      VALUES (?, ?, ?, ?, FALSE)
      `,
      [idEmisor, idReceptor, idPostulacion, contenido]
    );
    return { id: insertRes.insertId, contenido };
  },

  // ---------------- AUDITORÍA LEGAL & USUARIOS ----------------
  async listLegalAudits(limit = 50) {
    const safeLimit = Math.min(Math.max(Number(limit) || 50, 1), 200);
    const { rows } = await db.query(
      `
      SELECT a.id_registro AS id,
             DATE_FORMAT(a.marca_tiempo, '%Y-%m-%d %H:%i') AS fecha,
             COALESCE(u.correo, 'sistema@nexaflow-cr.app') AS usuario,
             a.tipo_accion AS accion,
             a.ip_origen AS ip,
             a.detalle
      FROM auditoria_legal a
      LEFT JOIN usuarios u ON u.id_usuario = a.id_usuario
      ORDER BY a.marca_tiempo DESC
      LIMIT ${safeLimit}
      `
    );
    return rows;
  },

  async listUsers() {
    const { rows } = await db.query(
      `
      SELECT u.id_usuario AS id,
             u.nombre,
             u.correo,
             r.nombre AS rol,
             u.estado,
             u.fecha_registro
      FROM usuarios u
      INNER JOIN roles r ON r.id_rol = u.id_rol
      ORDER BY u.id_usuario ASC
      `
    );
    return rows;
  },

  async updateUserRole(idUsuario, rolNombre) {
    const { rows: roleRows } = await db.query(
      'SELECT id_rol FROM roles WHERE nombre = ? LIMIT 1',
      [rolNombre]
    );
    if (!roleRows[0]) return null;
    await db.query('UPDATE usuarios SET id_rol = ? WHERE id_usuario = ?', [
      roleRows[0].id_rol,
      idUsuario,
    ]);
    return { id: idUsuario, rol: rolNombre };
  },

  async updateUserStatus(idUsuario, estado) {
    await db.query('UPDATE usuarios SET estado = ? WHERE id_usuario = ?', [estado, idUsuario]);
    return { id: idUsuario, estado };
  },
};

module.exports = atsModel;
