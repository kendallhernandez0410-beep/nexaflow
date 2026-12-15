const legalAuditModel = require('../models/legalAuditModel');
const env = require('../config/env');
const { AppError } = require('./errorHandler');

/**
 * Middleware de cumplimiento Ley N.º 8968:
 * Exige que el usuario autenticado tenga consentimiento informado vigente
 * (`consentimiento_registro` en `auditoria_legal`) antes de procesar un CV con IA,
 * y registra el evento de tratamiento en `auditoria_legal` SIN guardar contenido del CV ni PII.
 */
const requireLey8968Consent =
  (finalidad = 'procesamiento_cv_ia', { auditOnEntry = true } = {}) =>
  async (req, res, next) => {
    try {
      const usuarioId = req.user?.id;
      if (!usuarioId) {
        return next(new AppError('Autenticación requerida.', 401, 'UNAUTHORIZED'));
      }

      const hasConsent = await legalAuditModel.hasAcceptedConsent(usuarioId);
      if (!hasConsent) {
        return next(
          new AppError(
            'Debe contar con consentimiento informado vigente de la Ley N.º 8968 antes de procesar un CV con IA.',
            403,
            'LEY_8968_CONSENT_REQUIRED'
          )
        );
      }

      if (auditOnEntry) {
        try {
          await legalAuditModel.record({
            usuarioId,
            accion: 'PROCESAMIENTO_CV_IA',
            leyReferencia: 'Ley N.º 8968 (Costa Rica)',
            versionPolitica: env.legal.privacyPolicyVersion,
            ipOrigen: req.ip || null,
            userAgent: req.headers?.['user-agent'] || null,
            detalles: {
              finalidad,
              ruta: req.originalUrl || req.path || null,
              metodo: req.method || 'POST',
            },
          });
        } catch (_) {
          // No bloquear la operación si el registro secundario falla
        }
      }

      return next();
    } catch (error) {
      return next(error);
    }
  };

module.exports = { requireLey8968Consent };
