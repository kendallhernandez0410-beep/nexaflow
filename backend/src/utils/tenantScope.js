const { AppError } = require('../middlewares/errorHandler');

/**
 * Obtiene el `idEmpresa` obligatorio para usuarios de staff (`reclutador` / `admin`).
 * Si `allowGlobalAdmin` es true y el usuario tiene rol `admin` sin empresa asignada,
 * retorna `null` para indicar alcance global de plataforma SaaS.
 */
const requireStaffCompany = (req, { allowGlobalAdmin = false } = {}) => {
  const rol = req.user?.rol;
  const idEmpresa = req.user?.idEmpresa ? Number(req.user.idEmpresa) : null;

  if (allowGlobalAdmin && rol === 'admin' && !idEmpresa) {
    return null;
  }

  if (!idEmpresa) {
    throw new AppError(
      'El usuario reclutador/admin no tiene una empresa asignada.',
      403,
      'COMPANY_SCOPE_REQUIRED'
    );
  }

  return idEmpresa;
};

module.exports = { requireStaffCompany };
