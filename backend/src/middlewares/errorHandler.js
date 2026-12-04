const env = require('../config/env');

class AppError extends Error {
  constructor(message, statusCode = 500, code = 'INTERNAL_ERROR', details = null) {
    super(message);
    this.name = 'AppError';
    this.statusCode = statusCode;
    this.code = code;
    this.details = details;
    this.isOperational = true;
    Error.captureStackTrace(this, this.constructor);
  }
}

const notFoundHandler = (req, res, next) => {
  next(new AppError(`Ruta no encontrada: ${req.method} ${req.originalUrl}`, 404, 'ROUTE_NOT_FOUND'));
};

// eslint-disable-next-line no-unused-vars
const errorHandler = (err, req, res, next) => {
  let statusCode = err.statusCode || 500;
  let code = err.code || 'INTERNAL_ERROR';
  let message = err.message || 'Error interno del servidor';
  let details = err.details || null;

  // Mapeo de errores frecuentes de MySQL / SQL
  if (err.code === 'ER_DUP_ENTRY' || err.code === '23505') {
    statusCode = 409;
    code = 'DUPLICATE_RESOURCE';
    message = 'El recurso ya existe en la base de datos.';
  } else if (err.code === 'ER_TRUNCATED_WRONG_VALUE' || err.code === '22P02') {
    statusCode = 400;
    code = 'INVALID_IDENTIFIER';
    message = 'Identificador o formato de parámetro inválido.';
  } else if (
    err.code === 'ER_NO_REFERENCED_ROW_2' ||
    err.code === 'ER_ROW_IS_REFERENCED_2' ||
    err.code === '23503'
  ) {
    statusCode = 400;
    code = 'FOREIGN_KEY_VIOLATION';
    message = 'Referencia inválida a un recurso relacionado.';
  }

  // Errores de JWT
  if (err.name === 'JsonWebTokenError') {
    statusCode = 401;
    code = 'INVALID_TOKEN';
    message = 'Token de autenticación inválido.';
  } else if (err.name === 'TokenExpiredError') {
    statusCode = 401;
    code = 'TOKEN_EXPIRED';
    message = 'El token de autenticación ha expirado.';
  }

  const payload = {
    ok: false,
    error: {
      code,
      message,
      ...(details ? { details } : {}),
    },
  };

  if (env.nodeEnv === 'development' && err.stack) {
    payload.error.stack = err.stack;
  }

  return res.status(statusCode).json(payload);
};

module.exports = {
  AppError,
  notFoundHandler,
  errorHandler,
};
