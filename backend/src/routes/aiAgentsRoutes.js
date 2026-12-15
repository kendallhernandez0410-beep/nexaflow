const express = require('express');
const { body, param, validationResult } = require('express-validator');
const { AppError } = require('../middlewares/errorHandler');
const aiAgentsController = require('../controllers/aiAgentsController');
const ragController = require('../controllers/ragController');
const authMiddleware = require('../middlewares/authMiddleware');
const roleMiddleware = require('../middlewares/roleMiddleware');
const validateMiddleware = require('../middlewares/validateMiddleware');
const { aiLimiter } = require('../middlewares/rateLimitMiddleware');
const { uploadDocumentImage } = require('../middlewares/uploadImageMiddleware');
const { optionalCvMemoryUpload } = require('../middlewares/uploadCvMiddleware');
const { requireLey8968Consent } = require('../middlewares/consentMiddleware');

const router = express.Router();

// Protección de cuota de IA (máx. 20 peticiones cada 10 minutos) y autenticación JWT
router.use(aiLimiter);
router.use(authMiddleware);

// Agente 1: Analizador de CV (Candidatos, Reclutadores y Admin) — soporta texto o archivo CV PDF en memoria
router.post(
  '/cv-analyzer',
  roleMiddleware('candidato', 'reclutador', 'admin'),
  requireLey8968Consent('analisis_cv_ia'),
  optionalCvMemoryUpload,
  aiAgentsController.analyzeCv
);

// Agente 2 + Agente 8 encadenados: Redactor de Vacantes + Auditoría Ley N.º 8968 (Reclutador / Admin)
const jobWriterValidation = validateMiddleware([
  body('puesto').trim().notEmpty().withMessage('puesto es obligatorio.'),
  body('requisitosBasicos').notEmpty().withMessage('requisitosBasicos es obligatorio.'),
]);
router.post(
  '/job-writer',
  roleMiddleware('reclutador', 'admin'),
  jobWriterValidation,
  aiAgentsController.writeJob
);
router.post(
  '/redactar-vacante',
  roleMiddleware('reclutador', 'admin'),
  jobWriterValidation,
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

// Agente 5: Coach de Carrera (Candidato / Admin) — acepta texto o archivo CV (PDF)
router.post(
  '/career-coach',
  roleMiddleware('candidato', 'admin'),
  requireLey8968Consent('coach_carrera_cv_ia'),
  optionalCvMemoryUpload,
  aiAgentsController.careerCoach
);

// Asistente Chatbot de Postulación (autocompleta campos del formulario y orienta al candidato)
router.post(
  '/asistente-postulacion',
  roleMiddleware('candidato', 'reclutador', 'admin'),
  requireLey8968Consent('asistente_postulacion_ia'),
  validateMiddleware([
    body('mensaje').trim().notEmpty().isLength({ max: 600 }).withMessage('mensaje es obligatorio (máx. 600 caracteres).'),
    body('vacanteTitulo').trim().notEmpty().withMessage('vacanteTitulo es obligatorio.'),
  ]),
  aiAgentsController.applicationAssistant
);

// Agente 6: Simulador de Entrevista con RAG + Memoria (Candidato / Reclutador / Admin)
const interviewValidation = validateMiddleware([
  body('puesto').trim().notEmpty().withMessage('puesto es obligatorio.'),
]);
router.post(
  '/interview-simulator',
  roleMiddleware('candidato', 'reclutador', 'admin'),
  interviewValidation,
  aiAgentsController.simulateInterview
);
router.post(
  '/simular-entrevista',
  roleMiddleware('candidato', 'reclutador', 'admin'),
  interviewValidation,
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
  requireLey8968Consent('recalculo_ajuste_cv_ia'),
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

// Guardar Banner PNG generado en Google Drive + Archivo NexaFlow (Reclutador / Admin)
router.post(
  '/guardar-banner',
  roleMiddleware('reclutador', 'admin'),
  express.json({ limit: '8mb' }),
  validateMiddleware([
    body('titulo').trim().notEmpty().withMessage('El título es obligatorio.'),
    body('imagenBase64').notEmpty().withMessage('imagenBase64 es obligatoria.'),
  ]),
  aiAgentsController.saveGeneratedBanner
);

// Base de Conocimiento RAG (Google Drive → MySQL)
router.post(
  '/rag/sincronizar-drive',
  roleMiddleware('reclutador', 'admin'),
  validateMiddleware([
    body('driveUrl')
      .optional()
      .isString()
      .trim()
      .notEmpty()
      .withMessage('driveUrl debe ser una URL o ID válido.'),
    body('nombreDocumento')
      .optional()
      .isString()
      .trim()
      .isLength({ max: 200 })
      .withMessage('nombreDocumento no puede superar 200 caracteres.'),
    body('categoria')
      .optional()
      .isIn(['entrevistas', 'politicas_empresa', 'legal_cr', 'general'])
      .withMessage('categoria inválida.'),
  ]),
  ragController.syncDriveDocument
);

router.get(
  '/rag/documentos',
  roleMiddleware('reclutador', 'admin'),
  ragController.listDocuments
);

router.delete(
  '/rag/documentos/:drive_file_id',
  roleMiddleware('admin'),
  validateMiddleware([
    param('drive_file_id')
      .trim()
      .matches(/^[a-zA-Z0-9_-]{8,120}$/)
      .withMessage('drive_file_id inválido.'),
  ]),
  ragController.deleteDocument
);

// Archivar e indexar CVs de candidatos o PDFs en la base RAG (`documentos_rag`)
router.post(
  '/rag/indexar-cv',
  roleMiddleware('reclutador', 'admin'),
  optionalCvMemoryUpload,
  ragController.indexCvToRag
);

// Agente 11: Copiloto Ejecutivo exclusivo para Administrador (MySQL en vivo + RAG)
router.post(
  '/admin-chat',
  roleMiddleware('admin'),
  validateMiddleware([
    body('mensaje')
      .trim()
      .notEmpty()
      .withMessage('mensaje es obligatorio.')
      .isLength({ max: 2000 })
      .withMessage('El mensaje no puede superar los 2000 caracteres.'),
    body('historial').optional().isArray().withMessage('historial debe ser un arreglo.'),
  ]),
  aiAgentsController.adminChat
);

// Agente 12: Reporte Ejecutivo de Uso de IA y Vacantes Publicadas (Admin / Reclutador)
router.get(
  '/reporte-ia-publicaciones',
  roleMiddleware('admin', 'reclutador'),
  aiAgentsController.getAiActivityReport
);

// Agente 13: Generador de Documentos PDF RR.HH. (oferta, rechazo, bienvenida) — Reclutador / Admin
const validateDocumentRequest = async (req, res, next) => {
  const rules = [
    body('idPostulacion')
      .isInt({ min: 1 })
      .withMessage('idPostulacion debe ser un entero positivo.'),
    body('tipo')
      .trim()
      .isIn(['oferta', 'rechazo', 'bienvenida'])
      .withMessage('tipo debe ser oferta, rechazo o bienvenida.'),
    body('condiciones')
      .optional()
      .isObject()
      .withMessage('condiciones debe ser un objeto.'),
    body('condiciones.salario')
      .optional({ values: 'falsy' })
      .isLength({ max: 120 })
      .withMessage('salario no puede superar 120 caracteres.'),
    body('condiciones.fechaInicio')
      .optional({ values: 'falsy' })
      .isLength({ max: 80 })
      .withMessage('fechaInicio no puede superar 80 caracteres.'),
    body('condiciones.jornada')
      .optional({ values: 'falsy' })
      .isLength({ max: 120 })
      .withMessage('jornada no puede superar 120 caracteres.'),
    body('condiciones.modalidad')
      .optional({ values: 'falsy' })
      .isLength({ max: 80 })
      .withMessage('modalidad no puede superar 80 caracteres.'),
  ];

  for (const rule of rules) {
    await rule.run(req);
  }

  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    const formatted = errors.array().map((err) => ({
      campo: err.path || err.param,
      mensaje: err.msg,
      ubicacion: err.location,
    }));
    return next(
      new AppError('Error de validación en los datos del documento.', 400, 'VALIDATION_ERROR', formatted)
    );
  }
  return next();
};

router.post(
  '/generar-documento',
  roleMiddleware('reclutador', 'admin'),
  validateDocumentRequest,
  aiAgentsController.generateDocument
);

// Agente 14: CV Ciego (anonimización en 2 capas para evaluación por mérito) — Reclutador / Admin
router.post(
  '/cv-ciego/:idPostulacion',
  roleMiddleware('reclutador', 'admin'),
  requireLey8968Consent('anonimizacion_cv_ciego', { auditOnEntry: false }),
  validateMiddleware([
    param('idPostulacion')
      .isInt({ min: 1 })
      .withMessage('idPostulacion debe ser un entero positivo.'),
  ]),
  aiAgentsController.generateBlindCv
);

// Agente 15: Generador seguro de gráficas analíticas desde lenguaje natural — Reclutador / Admin
router.post(
  '/graficos',
  roleMiddleware('reclutador', 'admin'),
  validateMiddleware([
    body('pregunta')
      .trim()
      .notEmpty()
      .withMessage('pregunta es obligatoria.')
      .isLength({ max: 300 })
      .withMessage('La pregunta no puede superar los 300 caracteres.'),
  ]),
  aiAgentsController.generateChart
);

// Chatbot guía de plataforma para los 3 roles (solo responde temas sobre NexaFlow)
router.post(
  '/portal-chat',
  roleMiddleware('candidato', 'reclutador', 'admin'),
  validateMiddleware([
    body('mensaje')
      .trim()
      .notEmpty()
      .withMessage('mensaje es obligatorio.')
      .isLength({ max: 600 })
      .withMessage('El mensaje no puede superar los 600 caracteres.'),
  ]),
  aiAgentsController.portalChat
);

// Historial persistente de chatbots en MySQL (`historial_chatbots_ia`)
router.get(
  '/chat-historial/:chatbot',
  validateMiddleware([
    param('chatbot')
      .isIn([
        'admin_copilot',
        'asistente_postulacion',
        'simulador_entrevista',
        'portal_candidato',
        'portal_reclutador',
      ])
      .withMessage('Tipo de chatbot inválido.'),
  ]),
  aiAgentsController.getChatbotHistory
);

// Bitácora de uso de Agentes de IA
router.get('/audit-logs', roleMiddleware('reclutador', 'admin'), aiAgentsController.getAiAuditLogs);

module.exports = router;
