const express = require('express');
const authMiddleware = require('../middlewares/authMiddleware');
const roleMiddleware = require('../middlewares/roleMiddleware');
const haciendaController = require('../controllers/haciendaController');

const router = express.Router();

router.use(authMiddleware);

// 1. Consulta de contribuyentes / cédulas (GET /api/hacienda/contribuyente/:cedula)
router.get(
  '/contribuyente/:cedula',
  roleMiddleware('reclutador', 'admin'),
  haciendaController.getContribuyente
);

// 2. Búsqueda de códigos CABYS (GET /api/hacienda/cabys?q=... o ?codigo=...)
router.get('/cabys', roleMiddleware('reclutador', 'admin'), haciendaController.searchCabys);

// 3. Consulta de exoneraciones (GET /api/hacienda/exoneracion/:autorizacion)
router.get(
  '/exoneracion/:autorizacion',
  roleMiddleware('reclutador', 'admin'),
  haciendaController.getExoneracion
);

// 4. Tipo de cambio USD/CRC gratuito (GET /api/hacienda/tipo-cambio)
router.get('/tipo-cambio', haciendaController.getTipoCambio);

module.exports = router;
