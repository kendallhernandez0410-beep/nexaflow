const jwt = require('jsonwebtoken');
const env = require('../config/env');
const userModel = require('../models/userModel');
const tokenRevocationModel = require('../models/tokenRevocationModel');
const { AppError } = require('./errorHandler');

/**
 * Middleware de autenticación JWT con:
 * 1. Verificación de firma y expiración.
 * 2. Validación de revocación real en MySQL (`tokens_revocados`).
 * 3. Revalidación de rol y estado actual del usuario en MySQL (`usuarios`).
 */
const authMiddleware = async (req, res, next) => {
  const cookieToken = req.cookies?.nexaflow_token;
  const authHeader = req.headers?.authorization;
  const bearerToken =
    authHeader && authHeader.startsWith('Bearer ') ? authHeader.slice(7).trim() : null;

  const token = cookieToken || bearerToken;

  if (!token) {
    return next(
      new AppError(
        'Token de autenticación requerido (cookie httpOnly o encabezado Authorization Bearer).',
        401,
        'AUTH_TOKEN_MISSING'
      )
    );
  }

  try {
    const decoded = jwt.verify(token, env.auth.jwtSecret);

    if (!decoded || !decoded.sub || !decoded.rol) {
      return next(new AppError('Payload del token inválido.', 401, 'INVALID_TOKEN_PAYLOAD'));
    }

    // 1. Verificar revocación real de sesión (logout)
    if (decoded.jti) {
      const revoked = await tokenRevocationModel.isRevoked(decoded.jti);
      if (revoked) {
        return next(
          new AppError(
            'La sesión fue cerrada y el token ha sido revocado.',
            401,
            'TOKEN_REVOKED'
          )
        );
      }
    }

    // 2. Revalidar rol y estado activo desde la base de datos
    const dbUser = await userModel.findById(decoded.sub);
    if (!dbUser) {
      return next(new AppError('Usuario no encontrado o eliminado.', 401, 'USER_NOT_FOUND'));
    }

    if (dbUser.estado && dbUser.estado !== 'activo') {
      return next(
        new AppError(
          'La cuenta se encuentra suspendida o inactiva.',
          403,
          'ACCOUNT_INACTIVE'
        )
      );
    }

    req.user = {
      id: dbUser.id,
      idEmpresa: dbUser.id_empresa ?? null,
      correo: dbUser.correo || decoded.correo,
      rol: dbUser.rol || decoded.rol,
      tipoPortal: decoded.tipoPortal || null,
      jti: decoded.jti || null,
      exp: decoded.exp || null,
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
