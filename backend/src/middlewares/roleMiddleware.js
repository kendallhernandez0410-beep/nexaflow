const { AppError } = require('./errorHandler');

/**
 * Middleware de autorización RBAC en servidor.
 * Valida que el rol del usuario autenticado esté dentro de los roles permitidos.
 * @param {...string} allowedRoles Roles permitidos (ej. 'candidato', 'reclutador', 'admin')
 */
const roleMiddleware = (...allowedRoles) => {
  const normalizedAllowed = allowedRoles.flat().map((role) => String(role).toLowerCase());

  return (req, res, next) => {
    if (!req.user || !req.user.rol) {
      return next(
        new AppError(
          'No autenticado. Debe pasar por authMiddleware antes de validar roles.',
          401,
          'UNAUTHENTICATED'
        )
      );
    }

    const userRole = String(req.user.rol).toLowerCase();

    if (!normalizedAllowed.includes(userRole)) {
      return next(
        new AppError(
          `Acceso denegado. Rol '${req.user.rol}' no autorizado para este recurso.`,
          403,
          'FORBIDDEN_ROLE',
          { allowedRoles: normalizedAllowed, currentRole: userRole }
        )
      );
    }

    return next();
  };
};

module.exports = roleMiddleware;
