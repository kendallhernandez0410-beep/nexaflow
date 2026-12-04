const rateLimit = require('express-rate-limit');

/**
 * Limitador de autenticación: máximo 10 intentos cada 15 minutos
 * para /api/auth/login* y /api/auth/register.
 */
const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 10,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    ok: false,
    error: {
      code: 'AUTH_RATE_LIMIT_EXCEEDED',
      message:
        'Demasiados intentos de autenticación desde esta IP. Intenta nuevamente en 15 minutos.',
    },
  },
});

/**
 * Limitador de agentes de IA: máximo 20 peticiones cada 10 minutos
 * en /api/ai/* y /api/agents/* para proteger las cuotas de los modelos.
 */
const aiLimiter = rateLimit({
  windowMs: 10 * 60 * 1000,
  max: 20,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    ok: false,
    error: {
      code: 'AI_RATE_LIMIT_EXCEEDED',
      message:
        'Has superado el límite de 20 peticiones de IA en 10 minutos. Espera unos minutos antes de reintentar.',
    },
  },
});

module.exports = {
  authLimiter,
  aiLimiter,
};
