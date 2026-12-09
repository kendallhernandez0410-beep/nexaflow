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
  async listVacancies(idEmpresa = null) {
    const whereClause = idEmpresa ? 'WHERE v.id_empresa = ?' : '';
    const params = idEmpresa ? [idEmpresa] : [];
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
      ${whereClause}
      ORDER BY v.fecha_publicacion DESC, v.id_vacante DESC
      `,
      params
    );
    return rows;
  },

  async createVacancy({
    idEmpresa,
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
    if (!idEmpresa) {
      throw new Error('idEmpresa es obligatorio para crear una vacante.');
    }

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

  async updateVacancyStatus(idVacante, estado, idEmpresa) {
    const { rows: updateRes } = await db.query(
      'UPDATE vacantes SET estado = ? WHERE id_vacante = ? AND id_empresa = ?',
      [estado, idVacante, idEmpresa]
    );
    if (!updateRes || updateRes.affectedRows === 0) return null;

    const { rows } = await db.query(
      'SELECT id_vacante AS id, estado FROM vacantes WHERE id_vacante = ? AND id_empresa = ? LIMIT 1',
      [idVacante, idEmpresa]
    );
    return rows[0] || null;
  },

  async deleteVacancy(idVacante, idEmpresa) {
    const { rows } = await db.query(
      'DELETE FROM vacantes WHERE id_vacante = ? AND id_empresa = ?',
      [idVacante, idEmpresa]
    );
    return Boolean(rows && rows.affectedRows > 0);
  },

  // ---------------- CANDIDATOS & POSTULACIONES ----------------
  async listCandidatesWithApplications(idEmpresa) {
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
      WHERE v.id_empresa = ?
      ORDER BY p.puntaje_ia DESC, p.fecha_envio DESC
      `,
      [idEmpresa]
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

  async updateApplicationStage(idPostulacion, etapaActual, idEmpresa) {
    const { rows: updateRes } = await db.query(
      `
      UPDATE postulaciones p
      INNER JOIN vacantes v ON v.id_vacante = p.id_vacante
      SET p.etapa_actual = ?
      WHERE p.id_postulacion = ? AND v.id_empresa = ?
      `,
      [etapaActual, idPostulacion, idEmpresa]
    );
    if (!updateRes || updateRes.affectedRows === 0) return null;

    const { rows } = await db.query(
      `
      SELECT p.id_postulacion AS id,
             p.etapa_actual AS etapa,
             v.titulo AS puesto,
             u.nombre AS nombre_candidato,
             u.correo AS correo_candidato,
             (
               SELECT DATE_FORMAT(en.fecha_hora, '%Y-%m-%d %H:%i')
               FROM entrevistas en
               WHERE en.id_postulacion = p.id_postulacion
               ORDER BY en.fecha_hora DESC
               LIMIT 1
             ) AS fecha_entrevista,
             (
               SELECT en.enlace_sala
               FROM entrevistas en
               WHERE en.id_postulacion = p.id_postulacion
               ORDER BY en.fecha_hora DESC
               LIMIT 1
             ) AS enlace_sala
      FROM postulaciones p
      INNER JOIN candidatos c ON c.id_candidato = p.id_candidato
      INNER JOIN usuarios u ON u.id_usuario = c.id_usuario
      INNER JOIN vacantes v ON v.id_vacante = p.id_vacante
      WHERE p.id_postulacion = ?
      LIMIT 1
      `,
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
  async listInterviews(usuarioId, rol, idEmpresa = null) {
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
      WHERE ${isStaff ? 'v.id_empresa = ?' : 'c.id_usuario = ?'}
      ORDER BY en.fecha_hora ASC
    `;
    const { rows } = await db.query(sql, [isStaff ? idEmpresa : usuarioId]);
    return rows;
  },

  async createInterview({ idPostulacion, fechaHora, modalidad = 'Virtual', enlaceSala, entrevistador, idEmpresa }) {
    const { rows: ownerRows } = await db.query(
      `
      SELECT p.id_postulacion
      FROM postulaciones p
      INNER JOIN vacantes v ON v.id_vacante = p.id_vacante
      WHERE p.id_postulacion = ? AND v.id_empresa = ?
      LIMIT 1
      `,
      [idPostulacion, idEmpresa]
    );
    if (!ownerRows[0]) return null;

    const { rows: insertRes } = await db.query(
      `
      INSERT INTO entrevistas (id_postulacion, fecha_hora, modalidad, enlace_sala, entrevistador, estado)
      VALUES (?, ?, ?, ?, ?, 'Pendiente')
      `,
      [idPostulacion, fechaHora, modalidad, enlaceSala || null, entrevistador]
    );
    return { id: insertRes.insertId };
  },

  async updateInterviewStatus(idEntrevista, estado, idEmpresa) {
    const { rows: updateRes } = await db.query(
      `
      UPDATE entrevistas en
      INNER JOIN postulaciones p ON p.id_postulacion = en.id_postulacion
      INNER JOIN vacantes v ON v.id_vacante = p.id_vacante
      SET en.estado = ?
      WHERE en.id_entrevista = ? AND v.id_empresa = ?
      `,
      [estado, idEntrevista, idEmpresa]
    );
    if (!updateRes || updateRes.affectedRows === 0) return null;
    return { id: idEntrevista, estado };
  },

  // ---------------- EVALUACIONES ----------------
  async listEvaluations(usuarioId, rol, idEmpresa = null) {
    const isCandidate = rol === 'candidato';
    if (isCandidate) {
      const { rows } = await db.query(
        `
        SELECT DISTINCT ev.id_evaluacion AS id,
               ev.titulo,
               ev.area,
               ev.duracion_minutos,
               ev.preguntas_json,
               COALESCE(re.estado, 'Pendiente') AS estado,
               re.puntaje_obtenido AS calificacion
        FROM evaluaciones ev
        INNER JOIN candidatos c ON c.id_usuario = ?
        INNER JOIN postulaciones p ON p.id_candidato = c.id_candidato
        INNER JOIN vacantes v ON v.id_vacante = p.id_vacante AND v.id_empresa = ev.id_empresa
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
      SELECT id_evaluacion AS id, id_empresa, titulo, area, duracion_minutos, preguntas_json, fecha_creacion
      FROM evaluaciones
      WHERE id_empresa = ?
      ORDER BY id_evaluacion DESC
      `,
      [idEmpresa]
    );
    return rows.map((r) => ({
      ...r,
      estado: 'Pendiente',
      preguntas: parseJsonSafe(r.preguntas_json, []),
    }));
  },

  async createEvaluation({ idEmpresa, titulo, area = 'Ingeniería de Software', duracionMinutos = 20, preguntas = [] }) {
    if (!idEmpresa) {
      throw new Error('idEmpresa es obligatorio para crear una evaluación.');
    }

    const { rows: insertRes } = await db.query(
      `
      INSERT INTO evaluaciones (id_empresa, titulo, area, duracion_minutos, preguntas_json)
      VALUES (?, ?, ?, ?, ?)
      `,
      [idEmpresa, titulo, area, duracionMinutos, JSON.stringify(preguntas)]
    );
    return { id: insertRes.insertId, idEmpresa, titulo, area, duracionMinutos, preguntas };
  },

  async saveEvaluationResult(usuarioId, idEvaluacion, { respuestas = null, puntajeCliente = null } = {}) {
    const { rows: candRows } = await db.query(
      'SELECT id_candidato FROM candidatos WHERE id_usuario = ? LIMIT 1',
      [usuarioId]
    );
    if (!candRows[0]) return { error: 'CANDIDATE_NOT_FOUND', statusCode: 404 };
    const idCandidato = candRows[0].id_candidato;

    // 1. Verificar que la evaluación exista
    const { rows: evalRows } = await db.query(
      'SELECT id_evaluacion, id_empresa, preguntas_json FROM evaluaciones WHERE id_evaluacion = ? LIMIT 1',
      [idEvaluacion]
    );
    if (!evalRows[0]) return { error: 'EVALUATION_NOT_FOUND', statusCode: 404 };
    const evaluation = evalRows[0];

    // 2. Verificar que esté asignada al candidato por una postulación suya a la empresa dueña
    const { rows: assignRows } = await db.query(
      `
      SELECT p.id_postulacion
      FROM postulaciones p
      INNER JOIN vacantes v ON v.id_vacante = p.id_vacante
      WHERE p.id_candidato = ? AND v.id_empresa = ?
      LIMIT 1
      `,
      [idCandidato, evaluation.id_empresa]
    );
    if (!assignRows[0]) {
      return { error: 'EVALUATION_NOT_ASSIGNED', statusCode: 403 };
    }

    // 3. Verificar que no esté ya completada (no sobrescribir resultados)
    const { rows: existingRows } = await db.query(
      `
      SELECT id_resultado, estado, puntaje_obtenido
      FROM resultados_evaluaciones
      WHERE id_evaluacion = ? AND id_candidato = ?
      LIMIT 1
      `,
      [idEvaluacion, idCandidato]
    );
    if (existingRows[0] && existingRows[0].estado === 'Completada') {
      return { error: 'EVALUATION_ALREADY_COMPLETED', statusCode: 409 };
    }

    // 4. Calcular puntaje en el servidor si existen preguntas calificables con respuestaCorrecta
    const preguntas = parseJsonSafe(evaluation.preguntas_json, []);
    const gradableQuestions = Array.isArray(preguntas)
      ? preguntas.filter((q) => q && typeof q.respuestaCorrecta === 'string' && q.respuestaCorrecta.trim())
      : [];

    let puntajeObtenido;
    let autoevaluado = false;

    if (gradableQuestions.length > 0) {
      if (!respuestas || (typeof respuestas !== 'object' && !Array.isArray(respuestas))) {
        return { error: 'ANSWERS_REQUIRED', statusCode: 400 };
      }

      let aciertos = 0;
      gradableQuestions.forEach((q, idx) => {
        const expected = String(q.respuestaCorrecta).trim().toUpperCase();
        let given;
        if (Array.isArray(respuestas)) {
          const byId = respuestas.find((r) => r && String(r.id) === String(q.id));
          given = byId ? byId.respuesta ?? byId.opcion : respuestas[idx];
        } else {
          given = respuestas[q.id] ?? respuestas[String(q.id)] ?? respuestas[idx];
        }
        if (typeof given === 'string' && given.trim().toUpperCase() === expected) {
          aciertos += 1;
        }
      });

      puntajeObtenido = Math.round((aciertos / gradableQuestions.length) * 100);
    } else {
      // Sin banco de respuestas correctas: validar rango 0-100 y marcar como autoevaluado
      const parsed = Number(puntajeCliente);
      if (!Number.isFinite(parsed) || parsed < 0 || parsed > 100) {
        return { error: 'INVALID_SCORE_RANGE', statusCode: 400 };
      }
      puntajeObtenido = Math.round(parsed);
      autoevaluado = true;
    }

    if (existingRows[0]) {
      await db.query(
        `
        UPDATE resultados_evaluaciones
        SET puntaje_obtenido = ?, estado = 'Completada', fecha_fin = NOW()
        WHERE id_resultado = ? AND estado <> 'Completada'
        `,
        [puntajeObtenido, existingRows[0].id_resultado]
      );
    } else {
      await db.query(
        `
        INSERT INTO resultados_evaluaciones (id_evaluacion, id_candidato, puntaje_obtenido, estado, fecha_fin)
        VALUES (?, ?, ?, 'Completada', NOW())
        `,
        [idEvaluacion, idCandidato, puntajeObtenido]
      );
    }

    return { idEvaluacion, idCandidato, puntajeObtenido, estado: 'Completada', autoevaluado };
  },

  // ---------------- MENSAJES ----------------
  async listMessages(usuarioId, rol, idEmpresa = null) {
    const isStaff = rol === 'reclutador' || rol === 'admin';
    const sql = isStaff
      ? `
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
        INNER JOIN postulaciones p ON p.id_postulacion = m.id_postulacion
        INNER JOIN vacantes v ON v.id_vacante = p.id_vacante
        WHERE v.id_empresa = ?
        ORDER BY m.fecha_envio ASC
      `
      : `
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
        WHERE m.id_emisor = ? OR m.id_receptor = ?
        ORDER BY m.fecha_envio ASC
      `;
    const { rows } = await db.query(sql, isStaff ? [idEmpresa] : [usuarioId, usuarioId]);
    return rows;
  },

  async getMessageContext(idPostulacion, idReceptor) {
    const [appRes, recRes] = await Promise.all([
      db.query(
        `
        SELECT p.id_postulacion,
               c.id_usuario AS candidato_usuario_id,
               v.id_empresa AS vacante_empresa_id
        FROM postulaciones p
        INNER JOIN candidatos c ON c.id_candidato = p.id_candidato
        INNER JOIN vacantes v ON v.id_vacante = p.id_vacante
        WHERE p.id_postulacion = ?
        LIMIT 1
        `,
        [idPostulacion]
      ),
      db.query(
        `
        SELECT u.id_usuario, u.id_empresa, r.nombre AS rol, u.estado
        FROM usuarios u
        INNER JOIN roles r ON r.id_rol = u.id_rol
        WHERE u.id_usuario = ?
        LIMIT 1
        `,
        [idReceptor]
      ),
    ]);

    return {
      application: appRes.rows[0] || null,
      receptor: recRes.rows[0] || null,
    };
  },

  async createMessage({ idEmisor, idReceptor, idPostulacion, contenido }) {
    if (!idReceptor || !idPostulacion) {
      throw new Error('idReceptor e idPostulacion son obligatorios.');
    }
    const { rows: insertRes } = await db.query(
      `
      INSERT INTO mensajes (id_emisor, id_receptor, id_postulacion, contenido, leido)
      VALUES (?, ?, ?, ?, FALSE)
      `,
      [idEmisor, idReceptor, idPostulacion, contenido]
    );
    return { id: insertRes.insertId, idReceptor, idPostulacion, contenido };
  },

  // ---------------- AUDITORÍA LEGAL & USUARIOS ----------------
  async listLegalAudits(limit = 50, idEmpresa = null) {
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
      WHERE u.id_empresa = ?
      ORDER BY a.marca_tiempo DESC
      LIMIT ${safeLimit}
      `,
      [idEmpresa]
    );
    return rows;
  },

  async listUsers(idEmpresa) {
    const { rows } = await db.query(
      `
      SELECT u.id_usuario AS id,
             u.id_empresa,
             u.nombre,
             u.correo,
             r.nombre AS rol,
             u.estado,
             u.fecha_registro
      FROM usuarios u
      INNER JOIN roles r ON r.id_rol = u.id_rol
      WHERE u.id_empresa = ?
      ORDER BY u.id_usuario ASC
      `,
      [idEmpresa]
    );
    return rows;
  },

  async updateUserRole(idUsuario, rolNombre, idEmpresa) {
    const { rows: roleRows } = await db.query(
      'SELECT id_rol FROM roles WHERE nombre = ? LIMIT 1',
      [rolNombre]
    );
    if (!roleRows[0]) return { invalidRole: true };

    const { rows: updateRes } = await db.query(
      'UPDATE usuarios SET id_rol = ? WHERE id_usuario = ? AND id_empresa = ?',
      [roleRows[0].id_rol, idUsuario, idEmpresa]
    );
    if (!updateRes || updateRes.affectedRows === 0) return null;
    return { id: idUsuario, rol: rolNombre };
  },

  async updateUserStatus(idUsuario, estado, idEmpresa) {
    const { rows: updateRes } = await db.query(
      'UPDATE usuarios SET estado = ? WHERE id_usuario = ? AND id_empresa = ?',
      [estado, idUsuario, idEmpresa]
    );
    if (!updateRes || updateRes.affectedRows === 0) return null;
    return { id: idUsuario, estado };
  },
};

module.exports = atsModel;
