const express = require('express');
const authMiddleware = require('../middlewares/authMiddleware');
const roleMiddleware = require('../middlewares/roleMiddleware');
const reportController = require('../controllers/reportController');

const router = express.Router();

const REFRESH_COOLDOWN_MS = 10 * 60 * 1000; // 10 minutos por usuario
const refreshCooldownByUser = new Map();

const adminRefreshCooldownMiddleware = (req, res, next) => {
  const userKey = String(req.user?.id ?? req.user?.correo ?? 'anon');
  const now = Date.now();
  const lastRunAt = refreshCooldownByUser.get(userKey);

  if (lastRunAt && now - lastRunAt < REFRESH_COOLDOWN_MS) {
    const retryAfterSeconds = Math.ceil((REFRESH_COOLDOWN_MS - (now - lastRunAt)) / 1000);
    res.setHeader('Retry-After', String(retryAfterSeconds));
    return res.status(429).json({
      ok: false,
      error: {
        code: 'REPORT_REFRESH_COOLDOWN',
        message: `Solo puedes actualizar este reporte una vez cada 10 minutos. Intenta nuevamente en ${Math.ceil(
          retryAfterSeconds / 60
        )} minuto(s).`,
        retryAfterSeconds,
      },
    });
  }

  refreshCooldownByUser.set(userKey, now);
  return next();
};

// GET /api/reportes/exportar-csv (solo reclutador y admin)
router.get(
  '/exportar-csv',
  authMiddleware,
  roleMiddleware('reclutador', 'admin'),
  reportController.exportCsv
);

// GET /api/reportes/ia-monitor (monitor en vivo de los agentes IA)
router.get(
  '/ia-monitor',
  authMiddleware,
  roleMiddleware('reclutador', 'admin'),
  reportController.getAiMonitor
);

// GET /api/reportes/vacantes-postulaciones (solo admin)
router.get(
  '/vacantes-postulaciones',
  authMiddleware,
  roleMiddleware('admin'),
  reportController.getVacanciesApplicationsReport
);

// POST /api/reportes/vacantes-postulaciones/actualizar (solo admin, máx 1 vez cada 10 min por usuario)
router.post(
  '/vacantes-postulaciones/actualizar',
  authMiddleware,
  roleMiddleware('admin'),
  adminRefreshCooldownMiddleware,
  reportController.refreshVacanciesApplicationsReport
);

// GET /api/reportes/analitica-ia (solo admin: consumo detallado de agentes IA, proveedores y tokens)
router.get(
  '/analitica-ia',
  authMiddleware,
  roleMiddleware('admin'),
  reportController.getAiConsumptionAnalytics
);

router.resetRefreshCooldowns = () => {
  refreshCooldownByUser.clear();
};

module.exports = router;
