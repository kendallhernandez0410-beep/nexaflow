const fs = require('fs');
const path = require('path');
const db = require('../config/db');
const atsModel = require('../models/atsModel');
const { buildCandidateCvPdf } = require('../utils/pdfBuilder');
const { AppError } = require('../middlewares/errorHandler');

const atsController = {
  // Vacantes
  async getVacancies(req, res, next) {
    try {
      const data = await atsModel.listVacancies();
      return res.status(200).json({ ok: true, data });
    } catch (error) {
      return next(error);
    }
  },

  async createVacancy(req, res, next) {
    try {
      const data = await atsModel.createVacancy({
        idEmpresa: Number(req.body.idEmpresa) || 1,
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
      const updated = await atsModel.updateVacancyStatus(Number(req.params.id), req.body.estado);
      if (!updated) return next(new AppError('Vacante no encontrada.', 404, 'VACANCY_NOT_FOUND'));
      return res.status(200).json({ ok: true, data: updated });
    } catch (error) {
      return next(error);
    }
  },

  async deleteVacancy(req, res, next) {
    try {
      const deleted = await atsModel.deleteVacancy(Number(req.params.id));
      if (!deleted) return next(new AppError('Vacante no encontrada.', 404, 'VACANCY_NOT_FOUND'));
      return res.status(200).json({ ok: true, mensaje: 'Vacante eliminada.' });
    } catch (error) {
      return next(error);
    }
  },

  // Candidatos & Postulaciones
  async getCandidates(req, res, next) {
    try {
      const data = await atsModel.listCandidatesWithApplications();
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
      const updated = await atsModel.updateApplicationStage(
        Number(req.params.id),
        req.body.etapa_actual || req.body.etapa
      );
      if (!updated) return next(new AppError('Postulación no encontrada.', 404, 'APPLICATION_NOT_FOUND'));
      return res.status(200).json({ ok: true, data: updated });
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
      const data = await atsModel.listInterviews(req.user.id, req.user.rol);
      return res.status(200).json({ ok: true, data });
    } catch (error) {
      return next(error);
    }
  },

  async createInterview(req, res, next) {
    try {
      const data = await atsModel.createInterview({
        idPostulacion: Number(req.body.idPostulacion) || 1,
        fechaHora: req.body.fechaHora || `${req.body.fecha || '2026-12-08'} 10:00:00`,
        modalidad: req.body.modalidad || 'Virtual',
        enlaceSala: req.body.enlaceSala,
        entrevistador: req.body.entrevistador || 'Equipo Reclutamiento NexaFlow',
      });
      return res.status(201).json({ ok: true, data });
    } catch (error) {
      return next(error);
    }
  },

  async updateInterviewStatus(req, res, next) {
    try {
      const data = await atsModel.updateInterviewStatus(Number(req.params.id), req.body.estado);
      return res.status(200).json({ ok: true, data });
    } catch (error) {
      return next(error);
    }
  },

  // Evaluaciones
  async getEvaluations(req, res, next) {
    try {
      const data = await atsModel.listEvaluations(req.user.id, req.user.rol);
      return res.status(200).json({ ok: true, data });
    } catch (error) {
      return next(error);
    }
  },

  async createEvaluation(req, res, next) {
    try {
      const data = await atsModel.createEvaluation({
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
      const data = await atsModel.saveEvaluationResult(
        req.user.id,
        Number(req.params.id),
        Number(req.body.puntajeObtenido ?? req.body.score ?? 0)
      );
      return res.status(200).json({ ok: true, data });
    } catch (error) {
      return next(error);
    }
  },

  // Mensajes
  async getMessages(req, res, next) {
    try {
      const data = await atsModel.listMessages(req.user.id, req.user.rol);
      return res.status(200).json({ ok: true, data });
    } catch (error) {
      return next(error);
    }
  },

  async createMessage(req, res, next) {
    try {
      const data = await atsModel.createMessage({
        idEmisor: req.user.id,
        idReceptor: Number(req.body.idReceptor) || (req.user.rol === 'candidato' ? 2 : 1),
        idPostulacion: req.body.idPostulacion ? Number(req.body.idPostulacion) : 1,
        contenido: req.body.contenido,
      });
      return res.status(201).json({ ok: true, data });
    } catch (error) {
      return next(error);
    }
  },

  // Auditoría Legal & Usuarios Internos
  async getLegalAudits(req, res, next) {
    try {
      const data = await atsModel.listLegalAudits(req.query.limit);
      return res.status(200).json({ ok: true, data });
    } catch (error) {
      return next(error);
    }
  },

  async getUsers(req, res, next) {
    try {
      const data = await atsModel.listUsers();
      return res.status(200).json({ ok: true, data });
    } catch (error) {
      return next(error);
    }
  },

  async updateUserRole(req, res, next) {
    try {
      const data = await atsModel.updateUserRole(Number(req.params.id), req.body.rol);
      if (!data) return next(new AppError('Rol inválido.', 400, 'INVALID_ROLE'));
      return res.status(200).json({ ok: true, data });
    } catch (error) {
      return next(error);
    }
  },

  async updateUserStatus(req, res, next) {
    try {
      const data = await atsModel.updateUserStatus(Number(req.params.id), req.body.estado);
      return res.status(200).json({ ok: true, data });
    } catch (error) {
      return next(error);
    }
  },

  // Descargar / visualizar CV en PDF de una postulación (archivo real en disco o generado al vuelo desde MySQL)
  async downloadCandidateCv(req, res, next) {
    try {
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
        WHERE p.id_postulacion = ?
        LIMIT 1
        `,
        [idPostulacion]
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
