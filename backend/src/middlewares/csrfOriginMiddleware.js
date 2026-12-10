const env = require('../config/env');
const { AppError } = require('./errorHandler');

const SAFE_METHODS = new Set(['GET', 'HEAD', 'OPTIONS']);

const getAllowedOrigins = () => {
  const configured = String(env.corsOrigin || '')
    .split(',')
    .map((o) => o.trim().replace(/\/$/, ''))
    .filter(Boolean);

  if (process.env.RENDER_EXTERNAL_URL) {
    configured.push(String(process.env.RENDER_EXTERNAL_URL).trim().replace(/\/$/, ''));
  }

  if (env.nodeEnv !== 'production') {
    configured.push('http://localhost:5173', 'http://localhost:5174', 'http://localhost:4000');
  }
  return new Set(configured);
};

/**
 * Protección CSRF (Defense-in-Depth) para sesiones basadas en cookies httpOnly.
 * En peticiones que modifican estado (POST/PUT/PATCH/DELETE) con cookie `nexaflow_token`,
 * exige que el encabezado `Origin` o `Referer` coincida con un origen permitido.
 */
const csrfOriginMiddleware = (req, res, next) => {
  if (SAFE_METHODS.has(req.method)) return next();

  // Solo aplica cuando la autenticación viene por cookie (los clientes Bearer/webhooks no son vulnerables a CSRF)
  const hasAuthCookie = Boolean(req.cookies?.nexaflow_token);
  if (!hasAuthCookie) return next();

  const originHeader = req.headers?.origin;
  const refererHeader = req.headers?.referer;
  const allowedOrigins = getAllowedOrigins();

  const extractOrigin = (urlStr) => {
    try {
      return new URL(urlStr).origin;
    } catch {
      return null;
    }
  };

  const requestOrigin = originHeader
    ? originHeader.replace(/\/$/, '')
    : refererHeader
      ? extractOrigin(refererHeader)
      : null;

  if (!requestOrigin || !allowedOrigins.has(requestOrigin)) {
    return next(
      new AppError(
        'Solicitud bloqueada por protección CSRF: origen no autorizado.',
        403,
        'CSRF_ORIGIN_DENIED'
      )
    );
  }

  return next();
};

module.exports = csrfOriginMiddleware;
