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

// Login unificado: detecta automáticamente el rol (candidato, reclutador o admin) según el correo
router.post(
  '/login',
  authLimiter,
  validateMiddleware([
    body('correo').isEmail().withMessage('Correo electrónico inválido.'),
    body('password').notEmpty().withMessage('La contraseña es requerida.'),
    body('tipoPortal')
      .optional()
      .isIn(['auto', 'candidato', 'reclutador-admin'])
      .withMessage("tipoPortal debe ser 'auto', 'candidato' o 'reclutador-admin'."),
  ]),
  authController.loginDual
);

// Perfil autenticado y cierre de sesión con revocación real de JWT
router.get('/me', authMiddleware, authController.getProfile);
router.post('/logout', authMiddleware, authController.logout);

// Recuperación segura de contraseña por correo SMTP (rate-limited, sin revelar si el correo existe)
router.post(
  '/forgot-password',
  authLimiter,
  validateMiddleware([
    body('correo').isEmail().withMessage('Debe proporcionar un correo electrónico válido.'),
  ]),
  authController.forgotPassword
);

router.post(
  '/reset-password',
  authLimiter,
  validateMiddleware([
    body('token').trim().isLength({ min: 16 }).withMessage('Token de recuperación inválido.'),
    body('newPassword')
      .isLength({ min: 8 })
      .withMessage('La nueva contraseña debe tener al menos 8 caracteres.'),
  ]),
  authController.resetPassword
);

// Derechos ARCO (Ley N.º 8968)
router.get('/arco/export', authMiddleware, authController.exportArcoData);

const arcoDeleteValidation = validateMiddleware([
  body('password').notEmpty().withMessage('Debe confirmar su contraseña actual.'),
  body('modo')
    .optional()
    .isIn(['anonimizar', 'eliminar'])
    .withMessage("El modo debe ser 'anonimizar' o 'eliminar'."),
  body('motivo').optional().isString().isLength({ max: 300 }),
]);

router.delete('/arco/account', authMiddleware, arcoDeleteValidation, authController.deleteOrAnonymizeAccount);
router.delete('/arco/delete', authMiddleware, arcoDeleteValidation, authController.deleteOrAnonymizeAccount);

module.exports = router;
