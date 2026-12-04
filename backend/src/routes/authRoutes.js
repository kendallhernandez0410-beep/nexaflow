const express = require('express');
const { body } = require('express-validator');
const authController = require('../controllers/authController');
const authMiddleware = require('../middlewares/authMiddleware');
const validateMiddleware = require('../middlewares/validateMiddleware');
const { authLimiter } = require('../middlewares/rateLimitMiddleware');

const router = express.Router();

// Registro con aceptación obligatoria de Política de Privacidad (Ley N.º 8968)
router.post(
  '/register',
  authLimiter,
  validateMiddleware([
    body('nombreCompleto').trim().notEmpty().withMessage('El nombre completo es obligatorio.'),
    body('correo').isEmail().withMessage('Debe proporcionar un correo electrónico válido.'),
    body('password')
      .isLength({ min: 8 })
      .withMessage('La contraseña debe tener al menos 8 caracteres.'),
    body('rol')
      .optional()
      .isIn(['candidato', 'reclutador', 'admin'])
      .withMessage('Rol inválido (candidato, reclutador, admin).'),
    body('aceptoPoliticaPrivacidad')
      .custom((value) => value === true)
      .withMessage('Debe aceptar explícitamente la Política de Privacidad (Ley N.º 8968).'),
  ]),
  authController.register
);

// Login dual específico por portal
router.post(
  '/login/candidato',
  authLimiter,
  validateMiddleware([
    body('correo').isEmail().withMessage('Correo electrónico inválido.'),
    body('password').notEmpty().withMessage('La contraseña es requerida.'),
  ]),
  authController.loginCandidate
);

router.post(
  '/login/reclutador-admin',
  authLimiter,
  validateMiddleware([
    body('correo').isEmail().withMessage('Correo electrónico inválido.'),
    body('password').notEmpty().withMessage('La contraseña es requerida.'),
  ]),
  authController.loginRecruiterAdmin
);

// Login dual unificado indicando tipoPortal en el body
router.post(
  '/login',
  authLimiter,
  validateMiddleware([
    body('correo').isEmail().withMessage('Correo electrónico inválido.'),
    body('password').notEmpty().withMessage('La contraseña es requerida.'),
    body('tipoPortal')
      .isIn(['candidato', 'reclutador-admin'])
      .withMessage("tipoPortal debe ser 'candidato' o 'reclutador-admin'."),
  ]),
  authController.loginDual
);

// Perfil autenticado
router.get('/me', authMiddleware, authController.getProfile);

// Derechos ARCO (Ley N.º 8968)
router.get('/arco/export', authMiddleware, authController.exportArcoData);

const arcoDeleteValidation = validateMiddleware([
  body('modo')
    .optional()
    .isIn(['anonimizar', 'eliminar'])
    .withMessage("El modo debe ser 'anonimizar' o 'eliminar'."),
  body('motivo').optional().isString().isLength({ max: 300 }),
  body('password').optional().isString(),
]);

router.delete('/arco/account', authMiddleware, arcoDeleteValidation, authController.deleteOrAnonymizeAccount);
router.delete('/arco/delete', authMiddleware, arcoDeleteValidation, authController.deleteOrAnonymizeAccount);

module.exports = router;
