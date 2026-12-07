const express = require('express');
const authRoutes = require('./authRoutes');
const externalRoutes = require('./externalRoutes');
const aiAgentsRoutes = require('./aiAgentsRoutes');
const applicationRoutes = require('./applicationRoutes');
const reportRoutes = require('./reportRoutes');
const webhookRoutes = require('./webhookRoutes');
const atsRoutes = require('./atsRoutes');
const haciendaRoutes = require('./haciendaRoutes');

const router = express.Router();

router.get('/health', (req, res) => {
  res.status(200).json({
    ok: true,
    servicio: 'NexaFlow Backend API',
    estado: 'activo',
    timestamp: new Date().toISOString(),
  });
});

router.use('/auth', authRoutes);
router.use('/external', externalRoutes);
router.use('/agents', aiAgentsRoutes);
router.use('/ai', aiAgentsRoutes);
router.use('/postulaciones', applicationRoutes);
router.use('/reportes', reportRoutes);
router.use('/webhooks', webhookRoutes);
router.use('/hacienda', haciendaRoutes);
router.use('/', atsRoutes);

module.exports = router;
