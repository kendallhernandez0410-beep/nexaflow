const express = require('express');
const { body, param } = require('express-validator');
const externalController = require('../controllers/externalController');
const authMiddleware = require('../middlewares/authMiddleware');
const roleMiddleware = require('../middlewares/roleMiddleware');
const validateMiddleware = require('../middlewares/validateMiddleware');

const router = express.Router();

// Tipo de cambio BCCR (CRC/USD)
router.get('/bccr/exchange-rate', authMiddleware, externalController.getExchangeRate);

// Consulta estado tributario Ministerio de Hacienda CR (cédula física/jurídica)
router.get(
  '/hacienda/:identificacion',
  authMiddleware,
  roleMiddleware('reclutador', 'admin'),
  validateMiddleware([
    param('identificacion')
      .trim()
      .notEmpty()
      .withMessage('Debe indicar la identificación tributaria.'),
  ]),
  externalController.getHaciendaStatus
);

// Disparar webhook saliente hacia n8n
router.post(
  '/webhooks/n8n/trigger',
  authMiddleware,
  roleMiddleware('reclutador', 'admin'),
  validateMiddleware([
    body('evento')
      .isIn(['cv_processing', 'kanban_update', 'daily_sync'])
      .withMessage('Evento n8n inválido (cv_processing, kanban_update, daily_sync).'),
    body('payload').optional().isObject().withMessage('payload debe ser un objeto JSON.'),
  ]),
  externalController.triggerN8nWebhook
);

// Recibir webhook entrante desde n8n (validado mediante header x-nexaflow-webhook-secret)
router.post(
  '/webhooks/n8n/receive/:evento',
  validateMiddleware([
    param('evento')
      .isIn(['cv_processing', 'kanban_update', 'daily_sync'])
      .withMessage('Evento entrante inválido (cv_processing, kanban_update, daily_sync).'),
  ]),
  externalController.receiveN8nWebhook
);

module.exports = router;
