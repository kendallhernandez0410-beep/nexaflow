const authService = require('../services/authService');
const userModel = require('../models/userModel');
const env = require('../config/env');
const { AppError } = require('../middlewares/errorHandler');

const AUTH_COOKIE_NAME = 'nexaflow_token';

const resolveCookieSameSite = () => {
  const raw = String(env.auth?.cookieSameSite || 'lax').trim().toLowerCase();
  return ['lax', 'strict', 'none'].includes(raw) ? raw : 'lax';
};

const getAuthCookieOptions = () => {
  const sameSite = resolveCookieSameSite();
  const secure = sameSite === 'none' ? true : env.nodeEnv === 'production';
  return {
    httpOnly: true,
    secure,
    sameSite,
    maxAge: 8 * 60 * 60 * 1000,
    path: '/',
  };
};

const setAuthCookie = (res, token) => {
  if (token && typeof res.cookie === 'function') {
    res.cookie(AUTH_COOKIE_NAME, token, getAuthCookieOptions());
  }
};

const clearAuthCookie = (res) => {
  if (typeof res.clearCookie === 'function') {
    const { httpOnly, secure, sameSite, path } = getAuthCookieOptions();
    res.clearCookie(AUTH_COOKIE_NAME, {
      httpOnly,
      secure,
      sameSite,
      path,
    });
  }
};

const extractClientMeta = (req) => {
  const forwarded = req.headers['x-forwarded-for'];
  const forwardedIp =
    typeof forwarded === 'string' ? forwarded.split(',')[0].trim() : null;

  return {
    ipOrigen: forwardedIp || req.ip || null,
    userAgent: req.headers['user-agent'] || null,
  };
};

const authController = {
  async register(req, res, next) {
    try {
      const { ipOrigen, userAgent } = extractClientMeta(req);
      const result = await authService.register({
        nombreCompleto: req.body.nombreCompleto,
        correo: req.body.correo,
        password: req.body.password,
        telefono: req.body.telefono,
        cedula: req.body.cedula,
        aceptoPoliticaPrivacidad: req.body.aceptoPoliticaPrivacidad,
        ipOrigen,
        userAgent,
      });

      setAuthCookie(res, result.token);

      return res.status(201).json({
        ok: true,
        mensaje: 'Usuario registrado exitosamente con consentimiento Ley N.º 8968.',
        data: result,
      });
    } catch (error) {
      return next(error);
    }
  },

  async loginCandidate(req, res, next) {
    try {
      const result = await authService.login({
        correo: req.body.correo,
        password: req.body.password,
        tipoPortal: 'candidato',
      });

      setAuthCookie(res, result.token);

      return res.status(200).json({
        ok: true,
        mensaje: 'Inicio de sesión exitoso (Portal Candidato).',
        data: result,
      });
    } catch (error) {
      return next(error);
    }
  },

  async loginRecruiterAdmin(req, res, next) {
    try {
      const result = await authService.login({
        correo: req.body.correo,
        password: req.body.password,
        tipoPortal: 'reclutador-admin',
      });

      setAuthCookie(res, result.token);

      return res.status(200).json({
        ok: true,
        mensaje: 'Inicio de sesión exitoso (Portal Reclutador/Admin).',
        data: result,
      });
    } catch (error) {
      return next(error);
    }
  },

  async loginDual(req, res, next) {
    try {
      const result = await authService.login({
        correo: req.body.correo,
        password: req.body.password,
        tipoPortal: req.body.tipoPortal || 'auto',
      });

      setAuthCookie(res, result.token);

      return res.status(200).json({
        ok: true,
        mensaje: `Inicio de sesión exitoso (${result.tipoPortal}).`,
        data: result,
      });
    } catch (error) {
      return next(error);
    }
  },

  async getProfile(req, res, next) {
    try {
      const user = await userModel.findById(req.user.id);
      if (!user) {
        return next(new AppError('Usuario no encontrado.', 404, 'USER_NOT_FOUND'));
      }

      return res.status(200).json({
        ok: true,
        data: user,
      });
    } catch (error) {
      return next(error);
    }
  },

  async exportArcoData(req, res, next) {
    try {
      const { ipOrigen, userAgent } = extractClientMeta(req);
      const dossier = await authService.exportArcoDossier({
        usuarioId: req.user.id,
        ipOrigen,
        userAgent,
      });

      res.setHeader(
        'Content-Disposition',
        `attachment; filename="nexaflow-expediente-arco-${req.user.id}.json"`
      );

      return res.status(200).json({
        ok: true,
        data: dossier,
      });
    } catch (error) {
      return next(error);
    }
  },

  async logout(req, res, next) {
    try {
      await authService.logout({
        jti: req.user.jti,
        usuarioId: req.user.id,
        exp: req.user.exp,
      });
      clearAuthCookie(res);
      return res.status(200).json({
        ok: true,
        mensaje: 'Sesión cerrada y token revocado en el servidor.',
      });
    } catch (error) {
      return next(error);
    }
  },

  async deleteOrAnonymizeAccount(req, res, next) {
    try {
      const { ipOrigen, userAgent } = extractClientMeta(req);
      const result = await authService.deleteOrAnonymizeAccount({
        usuarioId: req.user.id,
        password: req.body.password,
        modo: req.body.modo || 'anonimizar',
        motivo: req.body.motivo,
        ipOrigen,
        userAgent,
      });

      clearAuthCookie(res);

      return res.status(200).json({
        ok: true,
        mensaje:
          result.modo === 'eliminar'
            ? 'Cuenta eliminada definitivamente conforme a derechos ARCO.'
            : 'Cuenta anonimizada exitosamente conforme a derechos ARCO.',
        data: result,
      });
    } catch (error) {
      return next(error);
    }
  },

  async forgotPassword(req, res, next) {
    try {
      const result = await authService.requestPasswordReset({
        correo: req.body.correo,
      });

      return res.status(200).json({
        ok: true,
        mensaje:
          'Si el correo existe en NexaFlow, se ha enviado un enlace de recuperación (válido por 30 minutos).',
        data: {
          enviado: Boolean(result.notificacionCorreo?.enviado),
          motivo: result.notificacionCorreo?.motivo || null,
        },
      });
    } catch (error) {
      return next(error);
    }
  },

  async resetPassword(req, res, next) {
    try {
      await authService.resetPassword({
        token: req.body.token,
        newPassword: req.body.newPassword,
      });

      return res.status(200).json({
        ok: true,
        mensaje: 'Contraseña restablecida exitosamente. Ya puedes iniciar sesión.',
      });
    } catch (error) {
      return next(error);
    }
  },
};

module.exports = authController;
