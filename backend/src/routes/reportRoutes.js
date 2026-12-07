const express = require('express');
const authMiddleware = require('../middlewares/authMiddleware');
const roleMiddleware = require('../middlewares/roleMiddleware');
const reportController = require('../controllers/reportController');

const router = express.Router();

// GET /api/reportes/exportar-csv (solo reclutador y admin)
router.get(
  '/exportar-csv',
  authMiddleware,
  roleMiddleware('reclutador', 'admin'),
  reportController.exportCsv
);

// GET /api/reportes/ia-monitor (monitor en vivo de los 10 agentes IA)
router.get(
  '/ia-monitor',
  authMiddleware,
  roleMiddleware('reclutador', 'admin'),
  reportController.getAiMonitor
);

module.exports = router;
