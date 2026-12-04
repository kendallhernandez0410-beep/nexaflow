const agents = require('../services/agents');
const aiAuditModel = require('../models/aiAuditModel');
const jobModel = require('../models/jobModel');
const reportModel = require('../models/reportModel');

const aiAgentsController = {
  // Agente 1: Analizador de CV
  async analyzeCv(req, res, next) {
    try {
      const data = await agents.runCvAnalyzerAgent({
        cvTexto: req.body.cvTexto,
        vacanteTitulo: req.body.vacanteTitulo,
        vacanteRequisitos: req.body.vacanteRequisitos,
        usuarioId: req.user.id,
      });
      return res.status(200).json({ ok: true, data });
    } catch (error) {
      return next(error);
    }
  },

  // Agente 2: Redactor de Vacantes
  async writeJob(req, res, next) {
    try {
      const data = await agents.runJobWriterAgent({
        puesto: req.body.puesto,
        requisitosBasicos: req.body.requisitosBasicos,
        modalidad: req.body.modalidad,
        ubicacion: req.body.ubicacion,
        rangoSalarial: req.body.rangoSalarial,
        usuarioId: req.user.id,
      });
      return res.status(200).json({ ok: true, data });
    } catch (error) {
      return next(error);
    }
  },

  // Agente 3: Comparador de Candidatos (hasta 3)
  async compareCandidates(req, res, next) {
    try {
      const data = await agents.runCandidateComparatorAgent({
        vacanteTitulo: req.body.vacanteTitulo,
        vacanteRequisitos: req.body.vacanteRequisitos,
        candidatos: req.body.candidatos,
        usuarioId: req.user.id,
      });
      return res.status(200).json({ ok: true, data });
    } catch (error) {
      return next(error);
    }
  },

  // Agente 4: Generador de Pruebas Técnicas JSON
  async generateTechTest(req, res, next) {
    try {
      const data = await agents.runTechTestGeneratorAgent({
        puesto: req.body.puesto,
        nivel: req.body.nivel,
        tecnologias: req.body.tecnologias,
        cantidadPreguntas: req.body.cantidadPreguntas,
        usuarioId: req.user.id,
      });
      return res.status(200).json({ ok: true, data });
    } catch (error) {
      return next(error);
    }
  },

  // Agente 5: Coach de Carrera para Candidatos
  async careerCoach(req, res, next) {
    try {
      const data = await agents.runCareerCoachAgent({
        cvTexto: req.body.cvTexto,
        objetivoProfesional: req.body.objetivoProfesional,
        habilidadesActuales: req.body.habilidadesActuales,
        usuarioId: req.user.id,
      });
      return res.status(200).json({ ok: true, data });
    } catch (error) {
      return next(error);
    }
  },

  // Agente 6: Simulador de Entrevista
  async simulateInterview(req, res, next) {
    try {
      const data = await agents.runInterviewSimulatorAgent({
        puesto: req.body.puesto,
        nivel: req.body.nivel,
        descripcionVacante: req.body.descripcionVacante,
        respuestaPreviaCandidato: req.body.respuestaPreviaCandidato,
        usuarioId: req.user.id,
      });
      return res.status(200).json({ ok: true, data });
    } catch (error) {
      return next(error);
    }
  },

  // Agente 7: Reportero Analítico del Embudo (conectado a métricas reales de MySQL)
  async analyticsReport(req, res, next) {
    try {
      let datosCompletos = null;
      let metricasEmbudo = req.body.metricasEmbudo;

      try {
        datosCompletos = await reportModel.getComprehensiveMetrics(req.body.vacanteId || null);
        if (!metricasEmbudo || !metricasEmbudo.length) {
          metricasEmbudo = datosCompletos.embudo;
        }
      } catch (_) {
        if (!metricasEmbudo) {
          metricasEmbudo = await jobModel.getFunnelMetrics(req.body.vacanteId || null);
        }
      }

      const data = await agents.runAnalyticsReporterAgent({
        periodo: req.body.periodo || 'Diciembre 2026',
        tipoReporte: req.body.tipoReporte || 'ejecutivo',
        metricasEmbudo,
        datosCompletos,
        contextoAdicional: req.body.contextoAdicional,
        instruccionPersonalizada: req.body.instruccionPersonalizada,
        usuarioId: req.user.id,
      });

      return res.status(200).json({
        ok: true,
        data: {
          ...data,
          metricasBase: datosCompletos,
        },
      });
    } catch (error) {
      return next(error);
    }
  },

  // Métricas en vivo de MySQL para el dashboard de reportes
  async getAnalyticsMetrics(req, res, next) {
    try {
      const metrics = await reportModel.getComprehensiveMetrics(req.query.vacanteId || null);
      return res.status(200).json({ ok: true, data: metrics });
    } catch (error) {
      return next(error);
    }
  },

  // Agente 8: Auditor de Cumplimiento Ley N.º 8968 y Sesgos
  async auditCompliance(req, res, next) {
    try {
      const data = await agents.runComplianceAuditorAgent({
        texto: req.body.texto,
        tipoDocumento: req.body.tipoDocumento,
        usuarioId: req.user.id,
      });
      return res.status(200).json({ ok: true, data });
    } catch (error) {
      return next(error);
    }
  },

  // Consulta de bitácora de uso de agentes IA (solo reclutador/admin)
  async getAiAuditLogs(req, res, next) {
    try {
      const logs = await aiAuditModel.findRecent({
        agente: req.query.agente || null,
        usuarioId: req.query.usuarioId || null,
        limit: req.query.limit,
      });
      return res.status(200).json({ ok: true, data: logs });
    } catch (error) {
      return next(error);
    }
  },
};

module.exports = aiAgentsController;
