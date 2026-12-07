const express = require('express');
const { body } = require('express-validator');
const aiAgentsController = require('../controllers/aiAgentsController');
const authMiddleware = require('../middlewares/authMiddleware');
const roleMiddleware = require('../middlewares/roleMiddleware');
const validateMiddleware = require('../middlewares/validateMiddleware');
const { aiLimiter } = require('../middlewares/rateLimitMiddleware');
const { uploadDocumentImage } = require('../middlewares/uploadImageMiddleware');

const router = express.Router();

// Protección de cuota de IA (máx. 20 peticiones cada 10 minutos) y autenticación JWT
router.use(aiLimiter);
router.use(authMiddleware);

// Agente 1: Analizador de CV (Candidatos, Reclutadores y Admin)
router.post(
  '/cv-analyzer',
  roleMiddleware('candidato', 'reclutador', 'admin'),
  validateMiddleware([
    body('cvTexto').trim().notEmpty().withMessage('cvTexto es obligatorio.'),
    body('vacanteTitulo').trim().notEmpty().withMessage('vacanteTitulo es obligatorio.'),
    body('vacanteRequisitos').trim().notEmpty().withMessage('vacanteRequisitos es obligatorio.'),
  ]),
  aiAgentsController.analyzeCv
);

// Agente 2: Redactor de Vacantes (Reclutador / Admin)
router.post(
  '/job-writer',
  roleMiddleware('reclutador', 'admin'),
  validateMiddleware([
    body('puesto').trim().notEmpty().withMessage('puesto es obligatorio.'),
    body('requisitosBasicos').notEmpty().withMessage('requisitosBasicos es obligatorio.'),
  ]),
  aiAgentsController.writeJob
);

// Agente 3: Comparador de Candidatos hasta 3 (Reclutador / Admin)
router.post(
  '/candidate-comparator',
  roleMiddleware('reclutador', 'admin'),
  validateMiddleware([
    body('vacanteTitulo').trim().notEmpty().withMessage('vacanteTitulo es obligatorio.'),
    body('vacanteRequisitos').trim().notEmpty().withMessage('vacanteRequisitos es obligatorio.'),
    body('candidatos')
      .isArray({ min: 2, max: 3 })
      .withMessage('Debe proporcionar entre 2 y 3 candidatos para comparar.'),
  ]),
  aiAgentsController.compareCandidates
);

// Agente 4: Generador de Pruebas Técnicas JSON (Reclutador / Admin)
router.post(
  '/tech-test-generator',
  roleMiddleware('reclutador', 'admin'),
  validateMiddleware([
    body('puesto').trim().notEmpty().withMessage('puesto es obligatorio.'),
    body('cantidadPreguntas').optional().isInt({ min: 3, max: 20 }),
  ]),
  aiAgentsController.generateTechTest
);

// Agente 5: Coach de Carrera (Candidato / Admin)
router.post(
  '/career-coach',
  roleMiddleware('candidato', 'admin'),
  validateMiddleware([
    body('cvTexto').trim().notEmpty().withMessage('cvTexto es obligatorio.'),
  ]),
  aiAgentsController.careerCoach
);

// Agente 6: Simulador de Entrevista (Candidato / Reclutador / Admin)
router.post(
  '/interview-simulator',
  roleMiddleware('candidato', 'reclutador', 'admin'),
  validateMiddleware([
    body('puesto').trim().notEmpty().withMessage('puesto es obligatorio.'),
  ]),
  aiAgentsController.simulateInterview
);

// Agente 7: Reportero Analítico del Embudo (Reclutador / Admin)
router.post(
  '/analytics-reporter',
  roleMiddleware('reclutador', 'admin'),
  validateMiddleware([
    body('periodo').optional().isString(),
    body('metricasEmbudo').optional().isArray(),
  ]),
  aiAgentsController.analyticsReport
);

// Agente 8: Auditor de Cumplimiento Ley N.º 8968 y Sesgos (Reclutador / Admin)
router.post(
  '/compliance-auditor',
  roleMiddleware('reclutador', 'admin'),
  validateMiddleware([
    body('texto').trim().notEmpty().withMessage('texto es obligatorio.'),
  ]),
  aiAgentsController.auditCompliance
);

// Recalcular ajuste IA de una postulación en MySQL (Reclutador / Admin)
router.post(
  '/analizar-candidato/:id_postulacion',
  roleMiddleware('reclutador', 'admin'),
  aiAgentsController.analyzeCandidateApplication
);

// Visión Artificial: Escáner de documentos tributarios (Reclutador / Admin)
router.post(
  '/escanear-documento',
  roleMiddleware('reclutador', 'admin'),
  uploadDocumentImage,
  aiAgentsController.scanDocument
);

// Generador de Contenido Multimedia: Banner gráfico 1200x628px (Reclutador / Admin)
router.post(
  '/generar-banner',
  roleMiddleware('reclutador', 'admin'),
  validateMiddleware([
    body('titulo').trim().notEmpty().withMessage('El título de la vacante es obligatorio.'),
  ]),
  aiAgentsController.generateJobBanner
);

// Bitácora de uso de Agentes de IA
router.get('/audit-logs', roleMiddleware('reclutador', 'admin'), aiAgentsController.getAiAuditLogs);

module.exports = router;
