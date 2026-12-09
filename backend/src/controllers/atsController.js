const fs = require('fs');
const path = require('path');
const db = require('../config/db');
const atsModel = require('../models/atsModel');
const externalApisService = require('../services/externalApisService');
const { buildCandidateCvPdf } = require('../utils/pdfBuilder');
const { AppError } = require('../middlewares/errorHandler');

const requireStaffCompany = (req) => {
  const idEmpresa = req.user?.idEmpresa ? Number(req.user.idEmpresa) : null;
  if (!idEmpresa) {
    throw new AppError(
      'El usuario reclutador/admin no tiene una empresa asignada.',
      403,
      'COMPANY_SCOPE_REQUIRED'
    );
  }
  return idEmpresa;
};

const atsController = {
  // Vacantes
  async getVacancies(req, res, next) {
    try {
      const isStaff = req.user.rol === 'reclutador' || req.user.rol === 'admin';
      const idEmpresa = isStaff ? requireStaffCompany(req) : null;
      const data = await atsModel.listVacancies(idEmpresa);
      return res.status(200).json({ ok: true, data });
    } catch (error) {
      return next(error);
    }
  },

  async createVacancy(req, res, next) {
    try {
      const idEmpresa = requireStaffCompany(req);
      const data = await atsModel.createVacancy({
        idEmpresa,
        titulo: req.body.titulo,
        descripcion: req.body.descripcion,
        area: req.body.area,
        modalidad: req.body.modalidad,
        ubicacion: req.body.ubicacion,
        salarioMin: req.body.salarioMinCrc ?? req.body.salarioMin ?? null,
        salarioMax: req.body.salarioMaxCrc ?? req.body.salarioMax ?? null,
        moneda: req.body.moneda || 'CRC',
        estado: req.body.estado || 'Activa',
      });
      return res.status(201).json({ ok: true, data });
    } catch (error) {
      return next(error);
    }
  },

  async updateVacancyStatus(req, res, next) {
    try {
      const idEmpresa = requireStaffCompany(req);
      const updated = await atsModel.updateVacancyStatus(
        Number(req.params.id),
        req.body.estado,
        idEmpresa
      );
      if (!updated) return next(new AppError('Vacante no encontrada.', 404, 'VACANCY_NOT_FOUND'));
      return res.status(200).json({ ok: true, data: updated });
    } catch (error) {
      return next(error);
    }
  },

  async deleteVacancy(req, res, next) {
    try {
      const idEmpresa = requireStaffCompany(req);
      const deleted = await atsModel.deleteVacancy(Number(req.params.id), idEmpresa);
      if (!deleted) return next(new AppError('Vacante no encontrada.', 404, 'VACANCY_NOT_FOUND'));
      return res.status(200).json({ ok: true, mensaje: 'Vacante eliminada.' });
    } catch (error) {
      return next(error);
    }
  },

  // Candidatos & Postulaciones
  async getCandidates(req, res, next) {
    try {
      const idEmpresa = requireStaffCompany(req);
      const data = await atsModel.listCandidatesWithApplications(idEmpresa);
      return res.status(200).json({ ok: true, data });
    } catch (error) {
      return next(error);
    }
  },

  async getMyApplications(req, res, next) {
    try {
      const data = await atsModel.listMyApplications(req.user.id);
      return res.status(200).json({ ok: true, data });
    } catch (error) {
      return next(error);
    }
  },

  async updateApplicationStage(req, res, next) {
    try {
      const idEmpresa = requireStaffCompany(req);
      const updated = await atsModel.updateApplicationStage(
        Number(req.params.id),
        req.body.etapa_actual || req.body.etapa,
        idEmpresa
      );
      if (!updated) return next(new AppError('Postulación no encontrada.', 404, 'APPLICATION_NOT_FOUND'));

      // Disparo automático fire-and-forget hacia n8n WF-02 (campos mínimos requeridos por el workflow)
      externalApisService.dispatchN8nEventAsync('kanban_update', {
        id_postulacion: updated.id,
        nueva_etapa: updated.etapa,
        puesto: updated.puesto || '',
        nombre_candidato: updated.nombre_candidato || '',
        correo_candidato: updated.correo_candidato || '',
        fecha_entrevista: updated.fecha_entrevista || null,
        enlace_sala: updated.enlace_sala || null,
      });

      return res.status(200).json({ ok: true, data: { id: updated.id, etapa: updated.etapa } });
    } catch (error) {
      return next(error);
    }
  },

  async getSavedVacancies(req, res, next) {
    try {
      const data = await atsModel.listSavedVacancyIds(req.user.id);
      return res.status(200).json({ ok: true, data });
    } catch (error) {
      return next(error);
    }
  },

  async toggleSavedVacancy(req, res, next) {
    try {
      const data = await atsModel.toggleSavedVacancy(req.user.id, Number(req.params.vacanteId));
      return res.status(200).json({ ok: true, data });
    } catch (error) {
      return next(error);
    }
  },

  // Entrevistas
  async getInterviews(req, res, next) {
    try {
      const isStaff = req.user.rol === 'reclutador' || req.user.rol === 'admin';
      const idEmpresa = isStaff ? requireStaffCompany(req) : null;
      const data = await atsModel.listInterviews(req.user.id, req.user.rol, idEmpresa);
      return res.status(200).json({ ok: true, data });
    } catch (error) {
      return next(error);
    }
  },

  async createInterview(req, res, next) {
    try {
      const idEmpresa = requireStaffCompany(req);
      const idPostulacion = Number(req.body.idPostulacion);
      if (!Number.isInteger(idPostulacion) || idPostulacion <= 0) {
        return next(new AppError('idPostulacion válido es obligatorio.', 400, 'INVALID_APPLICATION_ID'));
      }
      const data = await atsModel.createInterview({
        idPostulacion,
        idEmpresa,
        fechaHora: req.body.fechaHora || `${req.body.fecha || '2026-12-08'} 10:00:00`,
        modalidad: req.body.modalidad || 'Virtual',
        enlaceSala: req.body.enlaceSala,
        entrevistador: req.body.entrevistador || 'Equipo Reclutamiento NexaFlow',
      });
      if (!data) {
        return next(new AppError('Postulación no encontrada.', 404, 'APPLICATION_NOT_FOUND'));
      }
      return res.status(201).json({ ok: true, data });
    } catch (error) {
      return next(error);
    }
  },

  async updateInterviewStatus(req, res, next) {
    try {
      const idEmpresa = requireStaffCompany(req);
      const data = await atsModel.updateInterviewStatus(
        Number(req.params.id),
        req.body.estado,
        idEmpresa
      );
      if (!data) {
        return next(new AppError('Entrevista no encontrada.', 404, 'INTERVIEW_NOT_FOUND'));
      }
      return res.status(200).json({ ok: true, data });
    } catch (error) {
      return next(error);
    }
  },

  // Evaluaciones
  async getEvaluations(req, res, next) {
    try {
      const isStaff = req.user.rol === 'reclutador' || req.user.rol === 'admin';
      const idEmpresa = isStaff ? requireStaffCompany(req) : null;
      const data = await atsModel.listEvaluations(req.user.id, req.user.rol, idEmpresa);
      return res.status(200).json({ ok: true, data });
    } catch (error) {
      return next(error);
    }
  },

  async createEvaluation(req, res, next) {
    try {
      const idEmpresa = requireStaffCompany(req);
      const data = await atsModel.createEvaluation({
        idEmpresa,
        titulo: req.body.titulo,
        area: req.body.area || req.body.puesto || 'Ingeniería de Software',
        duracionMinutos: Number(req.body.tiempoMinutos || req.body.duracionMinutos) || 20,
        preguntas: Array.isArray(req.body.preguntas) ? req.body.preguntas : [],
      });
      return res.status(201).json({ ok: true, data });
    } catch (error) {
      return next(error);
    }
  },

  async submitEvaluation(req, res, next) {
    try {
      const data = await atsModel.saveEvaluationResult(req.user.id, Number(req.params.id), {
        respuestas: req.body.respuestas ?? null,
        puntajeCliente: req.body.puntajeObtenido ?? req.body.score ?? null,
      });

      if (!data) {
        return next(new AppError('No se pudo registrar la evaluación.', 404, 'EVALUATION_NOT_FOUND'));
      }
      if (data.error) {
        const messages = {
          CANDIDATE_NOT_FOUND: 'Perfil de candidato no encontrado.',
          EVALUATION_NOT_FOUND: 'Evaluación no encontrada.',
          EVALUATION_NOT_ASSIGNED: 'No tienes permiso para responder una evaluación no asignada a tus postulaciones.',
          EVALUATION_ALREADY_COMPLETED: 'Esta evaluación ya fue completada y no puede sobrescribirse.',
          ANSWERS_REQUIRED: 'Debes enviar las respuestas para calcular el puntaje en el servidor.',
          INVALID_SCORE_RANGE: 'El puntaje autoevaluado debe estar entre 0 y 100.',
        };
        return next(
          new AppError(messages[data.error] || 'Error al registrar evaluación.', data.statusCode, data.error)
        );
      }

      return res.status(200).json({ ok: true, data });
    } catch (error) {
      return next(error);
    }
  },

  // Mensajes
  async getMessages(req, res, next) {
    try {
      const isStaff = req.user.rol === 'reclutador' || req.user.rol === 'admin';
      const idEmpresa = isStaff ? requireStaffCompany(req) : null;
      const data = await atsModel.listMessages(req.user.id, req.user.rol, idEmpresa);
      return res.status(200).json({ ok: true, data });
    } catch (error) {
      return next(error);
    }
  },

  async createMessage(req, res, next) {
    try {
      const idReceptor = Number(req.body.idReceptor);
      const idPostulacion = Number(req.body.idPostulacion);
      const contenido = String(req.body.contenido || '').trim();

      if (!Number.isInteger(idReceptor) || idReceptor <= 0) {
        return next(new AppError('idReceptor válido es obligatorio.', 400, 'INVALID_RECEPTOR'));
      }
      if (!Number.isInteger(idPostulacion) || idPostulacion <= 0) {
        return next(new AppError('idPostulacion válido es obligatorio.', 400, 'INVALID_APPLICATION_ID'));
      }
      if (!contenido || contenido.length > 2000) {
        return next(
          new AppError('El contenido del mensaje debe tener entre 1 y 2000 caracteres.', 400, 'INVALID_MESSAGE_CONTENT')
        );
      }

      const { application, receptor } = await atsModel.getMessageContext(idPostulacion, idReceptor);
      if (!application) {
        return next(new AppError('Postulación no encontrada.', 404, 'APPLICATION_NOT_FOUND'));
      }
      if (!receptor || receptor.estado !== 'activo') {
        return next(new AppError('Receptor inválido o inactivo.', 400, 'INVALID_RECEPTOR'));
      }

      if (req.user.rol === 'candidato') {
        if (Number(application.candidato_usuario_id) !== Number(req.user.id)) {
          return next(
            new AppError('No puedes enviar mensajes sobre una postulación ajena.', 403, 'FORBIDDEN_APPLICATION')
          );
        }
        const isStaffReceptor = receptor.rol === 'reclutador' || receptor.rol === 'admin';
        if (!isStaffReceptor || Number(receptor.id_empresa) !== Number(application.vacante_empresa_id)) {
          return next(
            new AppError(
              'El receptor debe ser un reclutador o administrador de la empresa dueña de la vacante.',
              403,
              'INVALID_RECEPTOR_SCOPE'
            )
          );
        }
      } else {
        const idEmpresa = requireStaffCompany(req);
        if (Number(application.vacante_empresa_id) !== Number(idEmpresa)) {
          return next(new AppError('Postulación no encontrada.', 404, 'APPLICATION_NOT_FOUND'));
        }
        if (Number(receptor.id_usuario) !== Number(application.candidato_usuario_id)) {
          return next(
            new AppError(
              'Solo puedes escribir al candidato titular de esa postulación.',
              403,
              'INVALID_RECEPTOR_SCOPE'
            )
          );
        }
      }

      const data = await atsModel.createMessage({
        idEmisor: req.user.id,
        idReceptor,
        idPostulacion,
        contenido,
      });
      return res.status(201).json({ ok: true, data });
    } catch (error) {
      return next(error);
    }
  },

  // Auditoría Legal & Usuarios Internos
  async getLegalAudits(req, res, next) {
    try {
      const idEmpresa = requireStaffCompany(req);
      const data = await atsModel.listLegalAudits(req.query.limit, idEmpresa);
      return res.status(200).json({ ok: true, data });
    } catch (error) {
      return next(error);
    }
  },

  async getUsers(req, res, next) {
    try {
      const idEmpresa = requireStaffCompany(req);
      const data = await atsModel.listUsers(idEmpresa);
      return res.status(200).json({ ok: true, data });
    } catch (error) {
      return next(error);
    }
  },

  async updateUserRole(req, res, next) {
    try {
      const idEmpresa = requireStaffCompany(req);
      const data = await atsModel.updateUserRole(Number(req.params.id), req.body.rol, idEmpresa);
      if (!data) return next(new AppError('Usuario no encontrado.', 404, 'USER_NOT_FOUND'));
      if (data.invalidRole) return next(new AppError('Rol inválido.', 400, 'INVALID_ROLE'));
      return res.status(200).json({ ok: true, data });
    } catch (error) {
      return next(error);
    }
  },

  async updateUserStatus(req, res, next) {
    try {
      const idEmpresa = requireStaffCompany(req);
      const data = await atsModel.updateUserStatus(Number(req.params.id), req.body.estado, idEmpresa);
      if (!data) return next(new AppError('Usuario no encontrado.', 404, 'USER_NOT_FOUND'));
      return res.status(200).json({ ok: true, data });
    } catch (error) {
      return next(error);
    }
  },

  // Descargar / visualizar CV en PDF de una postulación (archivo real en disco o generado al vuelo desde MySQL)
  async downloadCandidateCv(req, res, next) {
    try {
      const idEmpresa = requireStaffCompany(req);
      const idPostulacion = Number(req.params.id_postulacion);
      const { rows } = await db.query(
        `
        SELECT u.nombre, u.correo, c.telefono, c.ubicacion, c.titular,
               c.resumen, c.habilidades_json, c.url_cv_pdf,
               v.titulo AS vacante, p.puntaje_ia
        FROM postulaciones p
        INNER JOIN candidatos c ON c.id_candidato = p.id_candidato
        INNER JOIN usuarios u ON u.id_usuario = c.id_usuario
        INNER JOIN vacantes v ON v.id_vacante = p.id_vacante
        WHERE p.id_postulacion = ? AND v.id_empresa = ?
        LIMIT 1
        `,
        [idPostulacion, idEmpresa]
      );

      const rec = rows[0];
      if (!rec) {
        return next(new AppError('Candidato o postulación no encontrada.', 404, 'CV_NOT_FOUND'));
      }

      const safeFileName = `CV_${String(rec.nombre || 'Candidato')
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '')
        .replace(/[^a-zA-Z0-9]+/g, '_')}.pdf`;

      const disposition = req.query.download === '1' ? 'attachment' : 'inline';
      res.setHeader('Content-Type', 'application/pdf');
      res.setHeader('Content-Disposition', `${disposition}; filename="${safeFileName}"`);

      if (rec.url_cv_pdf) {
        const diskPath = path.resolve(__dirname, '../..', rec.url_cv_pdf.replace(/^\/+/, ''));
        if (fs.existsSync(diskPath)) {
          return res.status(200).send(fs.readFileSync(diskPath));
        }
      }

      let habilidades = [];
      if (Array.isArray(rec.habilidades_json)) habilidades = rec.habilidades_json;
      else if (typeof rec.habilidades_json === 'string') {
        try {
          habilidades = JSON.parse(rec.habilidades_json);
        } catch {
          habilidades = [];
        }
      }

      const pdfBuffer = buildCandidateCvPdf({
        nombre: rec.nombre,
        titular: rec.titular,
        correo: rec.correo,
        telefono: rec.telefono,
        ubicacion: rec.ubicacion,
        vacante: rec.vacante,
        puntajeIa: rec.puntaje_ia,
        habilidades,
        resumen: rec.resumen,
      });

      return res.status(200).send(pdfBuffer);
    } catch (error) {
      return next(error);
    }
  },
};

module.exports = atsController;
