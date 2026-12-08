const express = require('express');
const { body } = require('express-validator');
const authMiddleware = require('../middlewares/authMiddleware');
const roleMiddleware = require('../middlewares/roleMiddleware');
const validateMiddleware = require('../middlewares/validateMiddleware');
const atsController = require('../controllers/atsController');

const router = express.Router();

router.use(authMiddleware);

// Vacantes CRUD
router.get('/vacantes', atsController.getVacancies);
router.post(
  '/vacantes',
  roleMiddleware('reclutador', 'admin'),
  validateMiddleware([
    body('titulo').trim().notEmpty().withMessage('El título es obligatorio.'),
    body('descripcion').trim().notEmpty().withMessage('La descripción es obligatoria.'),
  ]),
  atsController.createVacancy
);
router.patch(
  '/vacantes/:id/estado',
  roleMiddleware('reclutador', 'admin'),
  validateMiddleware([
    body('estado').isIn(['Activa', 'Pausada', 'Cerrada']).withMessage('Estado de vacante inválido.'),
  ]),
  atsController.updateVacancyStatus
);
router.delete('/vacantes/:id', roleMiddleware('reclutador', 'admin'), atsController.deleteVacancy);

// Candidatos & Postulaciones
router.get('/candidatos', roleMiddleware('reclutador', 'admin'), atsController.getCandidates);
router.get('/candidatos/:id_postulacion/cv', roleMiddleware('reclutador', 'admin'), atsController.downloadCandidateCv);
router.get('/postulaciones/mias', roleMiddleware('candidato', 'admin'), atsController.getMyApplications);
router.patch(
  '/postulaciones/:id/etapa',
  roleMiddleware('reclutador', 'admin'),
  validateMiddleware([
    body('etapa').isIn(['Postulados', 'Preselección', 'Entrevista', 'Oferta']),
  ]),
  atsController.updateApplicationStage
);

// Vacantes guardadas
router.get('/vacantes-guardadas', roleMiddleware('candidato', 'admin'), atsController.getSavedVacancies);
router.post('/vacantes-guardadas/:vacanteId', roleMiddleware('candidato', 'admin'), atsController.toggleSavedVacancy);

// Entrevistas
router.get('/entrevistas', atsController.getInterviews);
router.post('/entrevistas', roleMiddleware('reclutador', 'admin'), atsController.createInterview);
router.patch('/entrevistas/:id/estado', roleMiddleware('reclutador', 'admin'), atsController.updateInterviewStatus);

// Evaluaciones
router.get('/evaluaciones', atsController.getEvaluations);
router.post('/evaluaciones', roleMiddleware('reclutador', 'admin'), atsController.createEvaluation);
router.post('/evaluaciones/:id/responder', roleMiddleware('candidato', 'admin'), atsController.submitEvaluation);

// Mensajes
router.get('/mensajes', atsController.getMessages);
router.post(
  '/mensajes',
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
router.get('/legal/auditoria', roleMiddleware('reclutador', 'admin'), atsController.getLegalAudits);
router.get('/usuarios', roleMiddleware('reclutador', 'admin'), atsController.getUsers);
router.patch('/usuarios/:id/rol', roleMiddleware('admin'), atsController.updateUserRole);
router.patch('/usuarios/:id/estado', roleMiddleware('admin'), atsController.updateUserStatus);

module.exports = router;
