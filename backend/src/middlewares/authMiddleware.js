const jwt = require('jsonwebtoken');
const env = require('../config/env');
const { AppError } = require('./errorHandler');

/**
 * Middleware de autenticación JWT.
 * Verifica el header Authorization: Bearer <token> e inyecta req.user.
 */
const authMiddleware = (req, res, next) => {
  const authHeader = req.headers.authorization;

  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return next(
      new AppError(
        'Token de autenticación requerido en el encabezado Authorization (Bearer).',
        401,
        'AUTH_TOKEN_MISSING'
      )
    );
  }

  const token = authHeader.slice(7).trim();

  if (!token) {
    return next(new AppError('Token de autenticación vacío.', 401, 'AUTH_TOKEN_EMPTY'));
  }

  try {
    const decoded = jwt.verify(token, env.auth.jwtSecret);

    if (!decoded || !decoded.sub || !decoded.rol) {
      return next(new AppError('Payload del token inválido.', 401, 'INVALID_TOKEN_PAYLOAD'));
    }

    req.user = {
      id: decoded.sub,
      correo: decoded.correo,
      rol: decoded.rol,
      tipoPortal: decoded.tipoPortal || null,
    };

    return next();
  } catch (error) {
    if (error.name === 'TokenExpiredError') {
      return next(new AppError('El token de sesión ha expirado.', 401, 'TOKEN_EXPIRED'));
    }
    return next(new AppError('Token de autenticación inválido.', 401, 'INVALID_TOKEN'));
  }
};

module.exports = authMiddleware;
