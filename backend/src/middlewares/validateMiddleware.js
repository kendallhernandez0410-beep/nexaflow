const { validationResult } = require('express-validator');
const { AppError } = require('./errorHandler');

/**
 * Ejecuta cadenas de validación de express-validator y estandariza los errores 422.
 * Uso: router.post('/ruta', validateMiddleware([body('correo').isEmail()]), controller)
 * También funciona como middleware final directo si las reglas se pasaron antes.
 */
const handleValidationErrors = (req, res, next) => {
  const errors = validationResult(req);

  if (!errors.isEmpty()) {
    const formatted = errors.array().map((err) => ({
      campo: err.path || err.param,
      mensaje: err.msg,
      ubicacion: err.location,
    }));

    return next(
      new AppError(
        'Error de validación en los datos enviados.',
        422,
        'VALIDATION_ERROR',
        formatted
      )
    );
  }

  return next();
};

const validateMiddleware = (validations = []) => {
  if (!Array.isArray(validations)) {
    return handleValidationErrors;
  }

  return async (req, res, next) => {
    try {
      for (const validation of validations) {
        await validation.run(req);
      }
      return handleValidationErrors(req, res, next);
    } catch (error) {
      return next(error);
    }
  };
};

validateMiddleware.handleValidationErrors = handleValidationErrors;

module.exports = validateMiddleware;
