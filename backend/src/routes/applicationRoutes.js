const express = require('express');
const authMiddleware = require('../middlewares/authMiddleware');
const roleMiddleware = require('../middlewares/roleMiddleware');
const { uploadCvPdf } = require('../middlewares/uploadCvMiddleware');
const applicationController = require('../controllers/applicationController');

const router = express.Router();

// POST /api/postulaciones — Subida de CV en PDF (máx 5 MB) + pdf-parse + cvAnalyzerAgent
router.post(
  '/',
  authMiddleware,
  roleMiddleware('candidato', 'admin'),
  uploadCvPdf,
  applicationController.createApplication
);

module.exports = router;
