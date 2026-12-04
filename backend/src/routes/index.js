const express = require('express');
const authRoutes = require('./authRoutes');
const externalRoutes = require('./externalRoutes');
const aiAgentsRoutes = require('./aiAgentsRoutes');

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

module.exports = router;
