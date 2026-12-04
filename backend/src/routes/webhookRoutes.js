const express = require('express');
const { body } = require('express-validator');
const validateMiddleware = require('../middlewares/validateMiddleware');
const externalController = require('../controllers/externalController');

const router = express.Router();

// WF-01: Actualización de puntaje IA y notas desde n8n
router.patch(
  '/n8n/puntaje-cv',
  validateMiddleware([
    body('id_postulacion').isInt({ min: 1 }).withMessage('id_postulacion numérico requerido.'),
    body('puntaje_ia').isInt({ min: 0, max: 100 }).withMessage('puntaje_ia debe estar entre 0 y 100.'),
    body('notas_reclutador').optional().isString(),
  ]),
  externalController.updateCvScoreFromN8n
);

// WF-03: Sincronización diaria BCCR + verificación de retención 12 meses Ley N.º 8968
router.post('/n8n/sincronizar-bccr', externalController.syncBccrAndRetentionFromN8n);

module.exports = router;
