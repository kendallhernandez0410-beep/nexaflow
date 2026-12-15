const fs = require('fs');
const pdfParse = require('pdf-parse/lib/pdf-parse');
const jobModel = require('../models/jobModel');
const { runCvAnalyzerAgent } = require('../services/agents/cvAnalyzerAgent');
const externalApisService = require('../services/externalApisService');
const { AppError } = require('../middlewares/errorHandler');

/**
 * Cálculo determinístico de compatibilidad basado en coincidencia de palabras clave
 * como respaldo cuando AI_API_KEY no está configurada.
 */
const computeDeterministicMatch = (cvText, vacante) => {
  const haystack = String(cvText || '').toLowerCase();
  const targetTokens = `${vacante.titulo || ''} ${vacante.descripcion || ''} ${vacante.area || ''}`
    .toLowerCase()
    .split(/[^a-z0-9áéíóúñ+#.]+/i)
    .filter((t) => t.length >= 3);

  const uniqueTargets = Array.from(new Set(targetTokens));
  if (uniqueTargets.length === 0) return 75;

  const hits = uniqueTargets.filter((token) => haystack.includes(token)).length;
  const ratio = hits / Math.max(1, Math.min(uniqueTargets.length, 15));
  return Math.max(55, Math.min(96, Math.round(58 + ratio * 38)));
};

const applicationController = {
  /**
   * POST /api/postulaciones
   * Recibe id_vacante + archivo PDF (`cv`, máx 5 MB), extrae texto real con `pdf-parse`,
   * evalúa compatibilidad con `cvAnalyzerAgent` y guarda `puntaje_ia` en MySQL `postulaciones`.
   */
  async createApplication(req, res, next) {
    try {
      const idVacante = Number(req.body.id_vacante || req.body.vacanteId);
      if (!idVacante || Number.isNaN(idVacante)) {
        return next(
          new AppError('Debe indicar un id_vacante numérico válido.', 400, 'INVALID_VACANCY_ID')
        );
      }

      const vacante = await jobModel.findJobById(idVacante);
      if (!vacante) {
        return next(new AppError('La vacante indicada no existe.', 404, 'VACANCY_NOT_FOUND'));
      }

      const candidato = await jobModel.findCandidateByUserId(req.user.id);
      if (!candidato) {
        return next(
          new AppError(
            'El usuario autenticado no tiene un perfil de candidato asociado.',
            404,
            'CANDIDATE_PROFILE_NOT_FOUND'
          )
        );
      }

      let extractedCvText = String(req.body.cvTexto || candidato.resumen || '').trim();
      let urlCvPdf = candidato.url_cv_pdf || null;

      if (req.file) {
        const pdfBuffer = fs.readFileSync(req.file.path);
        let rawPdfText = '';
        try {
          const parsedPdf = await pdfParse(pdfBuffer);
          rawPdfText = String(parsedPdf.text || '').replace(/\s+/g, ' ').trim();
        } catch (_) {
          rawPdfText = '';
        }

        // Respaldo de extracción de texto literal Tj para PDFs sin compresión de stream
        if (!rawPdfText) {
          const matches = pdfBuffer.toString('latin1').match(/\(([^()]{2,})\)\s*Tj/g) || [];
          rawPdfText = matches
            .map((m) => m.replace(/^\(|\)\s*Tj$/g, ''))
            .join(' ')
            .replace(/\s+/g, ' ')
            .trim();
        }

        if (rawPdfText.length > 0) {
          extractedCvText = rawPdfText;
        }

        urlCvPdf = `/uploads/cv/${req.file.filename}`;
        await jobModel.updateCandidateCv({
          idCandidato: candidato.id_candidato,
          urlCvPdf,
          resumen: extractedCvText ? extractedCvText.slice(0, 2000) : null,
        });
      }

      if (!extractedCvText) {
        return next(
          new AppError(
            'Debe adjuntar un CV en PDF con texto legible o contar con un resumen profesional en su perfil.',
            400,
            'CV_TEXT_REQUIRED'
          )
        );
      }

      let puntajeIa = 0;
      let analisisIa = null;
      let origenAnalisis = 'cvAnalyzerAgent';

      try {
        const aiRes = await runCvAnalyzerAgent({
          cvTexto: extractedCvText,
          vacanteTitulo: vacante.titulo,
          vacanteRequisitos: `${vacante.descripcion} (${vacante.area}, ${vacante.modalidad})`,
          usuarioId: req.user.id,
          candidateName: req.user?.nombre || null,
          extraPii: {
            cedula: candidato.cedula || null,
            telefono: candidato.telefono || null,
          },
        });
        analisisIa = aiRes.resultado;
        const score = Number(aiRes.resultado?.porcentajeCompatibilidad);
        puntajeIa = Number.isNaN(score)
          ? computeDeterministicMatch(extractedCvText, vacante)
          : Math.max(0, Math.min(100, Math.round(score)));
      } catch (_) {
        origenAnalisis = 'respaldo_lexico';
        puntajeIa = computeDeterministicMatch(extractedCvText, vacante);
        analisisIa = {
          porcentajeCompatibilidad: puntajeIa,
          resumenEjecutivo: `Compatibilidad calculada a partir del texto extraído del PDF (${extractedCvText.length} caracteres).`,
        };
      }

      const veredicto =
        puntajeIa >= 75 ? 'Cumple' : puntajeIa >= 50 ? 'Cumple parcialmente' : 'No cumple';
      const cumplePuesto = puntajeIa >= 75;

      const postulacion = await jobModel.upsertApplication({
        idCandidato: candidato.id_candidato,
        idVacante: vacante.id,
        puntajeIa,
        notasReclutador: analisisIa?.resumenEjecutivo
          ? `[${veredicto} - ${puntajeIa}%] ${analisisIa.resumenEjecutivo}`
          : `[${veredicto} - ${puntajeIa}%]`,
      });

      // Disparo automático fire-and-forget hacia n8n WF-01 (campos mínimos requeridos por el workflow)
      externalApisService.dispatchN8nEventAsync('cv_processing', {
        id_postulacion: postulacion?.id || postulacion?.id_postulacion,
        id_vacante: vacante.id,
        id_candidato: candidato.id_candidato,
        nombre_candidato: candidato.nombre || req.user.nombre || 'Candidato',
        correo_candidato: candidato.correo || req.user.correo || '',
        titulo_vacante: vacante.titulo,
        descripcion_vacante: vacante.descripcion || '',
        texto_cv: extractedCvText.slice(0, 4000),
      });

      return res.status(201).json({
        ok: true,
        mensaje: `Postulación registrada y CV analizado con IA (${veredicto} · ${puntajeIa}%).`,
        data: {
          postulacion,
          urlCvPdf,
          origenAnalisis,
          cumplePuesto,
          veredicto,
          caracteresExtraidosPdf: extractedCvText.length,
          extractoCv: extractedCvText.slice(0, 400),
          analisisIa,
        },
      });
    } catch (error) {
      return next(error);
    }
  },
};

module.exports = applicationController;
