const express = require('express');
const { body, param } = require('express-validator');
const authMiddleware = require('../middlewares/authMiddleware');
const roleMiddleware = require('../middlewares/roleMiddleware');
const validateMiddleware = require('../middlewares/validateMiddleware');
const atsController = require('../controllers/atsController');

const router = express.Router();

const idParamValidation = (paramName = 'id') =>
  validateMiddleware([
    param(paramName).isInt({ min: 1 }).withMessage(`El parámetro '${paramName}' debe ser un entero positivo.`),
  ]);

// Vacantes CRUD
router.get('/vacantes', authMiddleware, atsController.getVacancies);
router.post(
  '/vacantes',
  authMiddleware,
  roleMiddleware('reclutador', 'admin'),
  validateMiddleware([
    body('titulo').trim().notEmpty().withMessage('El título es obligatorio.'),
    body('descripcion').trim().notEmpty().withMessage('La descripción es obligatoria.'),
  ]),
  atsController.createVacancy
);
router.patch(
  '/vacantes/:id/estado',
  authMiddleware,
  roleMiddleware('reclutador', 'admin'),
  validateMiddleware([
    param('id').isInt({ min: 1 }).withMessage("El parámetro 'id' debe ser un entero positivo."),
    body('estado').isIn(['Activa', 'Pausada', 'Cerrada']).withMessage('Estado de vacante inválido.'),
  ]),
  atsController.updateVacancyStatus
);
router.delete(
  '/vacantes/:id',
  authMiddleware,
  roleMiddleware('reclutador', 'admin'),
  idParamValidation('id'),
  atsController.deleteVacancy
);

// Candidatos & Postulaciones
router.get('/candidatos', authMiddleware, roleMiddleware('reclutador', 'admin'), atsController.getCandidates);
router.get(
  '/candidatos/:id_postulacion/cv',
  authMiddleware,
  roleMiddleware('reclutador', 'admin'),
  idParamValidation('id_postulacion'),
  atsController.downloadCandidateCv
);
router.get('/postulaciones/mias', authMiddleware, roleMiddleware('candidato', 'admin'), atsController.getMyApplications);
router.patch(
  '/postulaciones/:id/etapa',
  authMiddleware,
  roleMiddleware('reclutador', 'admin'),
  validateMiddleware([
    param('id').isInt({ min: 1 }).withMessage("El parámetro 'id' debe ser un entero positivo."),
    body('etapa').isIn(['Postulados', 'Preselección', 'Entrevista', 'Oferta']),
  ]),
  atsController.updateApplicationStage
);

// Vacantes guardadas
router.get('/vacantes-guardadas', authMiddleware, roleMiddleware('candidato', 'admin'), atsController.getSavedVacancies);
router.post(
  '/vacantes-guardadas/:vacanteId',
  authMiddleware,
  roleMiddleware('candidato', 'admin'),
  idParamValidation('vacanteId'),
  atsController.toggleSavedVacancy
);

// Entrevistas
router.get('/entrevistas', authMiddleware, atsController.getInterviews);
router.post('/entrevistas', authMiddleware, roleMiddleware('reclutador', 'admin'), atsController.createInterview);
router.patch(
  '/entrevistas/:id/estado',
  authMiddleware,
  roleMiddleware('reclutador', 'admin'),
  validateMiddleware([
    param('id').isInt({ min: 1 }).withMessage("El parámetro 'id' debe ser un entero positivo."),
    body('estado')
      .isIn(['Pendiente', 'Confirmada', 'Completada', 'Cancelada'])
      .withMessage('Estado de entrevista inválido.'),
  ]),
  atsController.updateInterviewStatus
);

// Evaluaciones
router.get('/evaluaciones', authMiddleware, atsController.getEvaluations);
router.post('/evaluaciones', authMiddleware, roleMiddleware('reclutador', 'admin'), atsController.createEvaluation);
router.post(
  '/evaluaciones/:id/responder',
  authMiddleware,
  roleMiddleware('candidato', 'admin'),
  idParamValidation('id'),
  atsController.submitEvaluation
);

// Mensajes
router.get('/mensajes', authMiddleware, atsController.getMessages);
router.post(
  '/mensajes',
  authMiddleware,
  validateMiddleware([
    body('idReceptor').isInt({ min: 1 }).withMessage('idReceptor debe ser un entero positivo.'),
    body('idPostulacion').isInt({ min: 1 }).withMessage('idPostulacion debe ser un entero positivo.'),
    body('contenido')
      .trim()
      .notEmpty()
      .withMessage('Contenido obligatorio.')
      .isLength({ max: 2000 })
      .withMessage('El mensaje no puede superar los 2000 caracteres.'),
  ]),
  atsController.createMessage
);

// Auditoría legal & Usuarios internos
router.get('/legal/auditoria', authMiddleware, roleMiddleware('reclutador', 'admin'), atsController.getLegalAudits);
router.get('/usuarios', authMiddleware, roleMiddleware('reclutador', 'admin'), atsController.getUsers);
router.patch(
  '/usuarios/:id/rol',
  authMiddleware,
  roleMiddleware('admin'),
  validateMiddleware([
    param('id').isInt({ min: 1 }).withMessage("El parámetro 'id' debe ser un entero positivo."),
    body('rol').isIn(['candidato', 'reclutador', 'admin']).withMessage('Rol inválido.'),
  ]),
  atsController.updateUserRole
);
router.patch(
  '/usuarios/:id/estado',
  authMiddleware,
  roleMiddleware('admin'),
  validateMiddleware([
    param('id').isInt({ min: 1 }).withMessage("El parámetro 'id' debe ser un entero positivo."),
    body('estado').isIn(['activo', 'inactivo', 'eliminado']).withMessage('Estado de usuario inválido.'),
  ]),
  atsController.updateUserStatus
);

module.exports = router;
