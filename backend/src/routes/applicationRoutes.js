const express = require('express');
const authMiddleware = require('../middlewares/authMiddleware');
const roleMiddleware = require('../middlewares/roleMiddleware');
const { uploadCvPdf } = require('../middlewares/uploadCvMiddleware');
const { requireLey8968Consent } = require('../middlewares/consentMiddleware');
const applicationController = require('../controllers/applicationController');

const router = express.Router();

// POST /api/postulaciones — Subida de CV en PDF (máx 5 MB) + consentimiento Ley 8968 + pdf-parse + cvAnalyzerAgent
router.post(
  '/',
  authMiddleware,
  roleMiddleware('candidato', 'admin'),
  requireLey8968Consent('evaluacion_cv_postulacion'),
  uploadCvPdf,
  applicationController.createApplication
);

module.exports = router;
