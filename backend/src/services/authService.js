const { randomUUID, randomBytes } = require('crypto');
const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');
const db = require('../config/db');
const env = require('../config/env');
const userModel = require('../models/userModel');
const legalAuditModel = require('../models/legalAuditModel');
const tokenRevocationModel = require('../models/tokenRevocationModel');
const passwordResetModel = require('../models/passwordResetModel');
const mailService = require('./mailService');
const { AppError } = require('../middlewares/errorHandler');

const ALLOWED_ROLES = ['candidato', 'reclutador', 'admin'];

// Hash bcrypt constante creado al iniciar el módulo para mitigar enumeración por tiempo
const DUMMY_PASSWORD_HASH = bcrypt.hashSync(
  randomBytes(24).toString('hex'),
  env.auth.bcryptSaltRounds
);

const PORTAL_ROLE_MAP = {
  candidato: ['candidato'],
  'reclutador-admin': ['reclutador', 'admin'],
};

const signAccessToken = (user, tipoPortal) =>
  jwt.sign(
    {
      jti: randomUUID(),
      sub: user.id,
      rol: user.rol,
      tipoPortal,
    },
    env.auth.jwtSecret,
    { expiresIn: env.auth.jwtExpiresIn }
  );

const authService = {
  /**
   * Registro de usuario con validación obligatoria de Política de Privacidad (Ley N.º 8968),
   * encriptación bcrypt y registro atómico en auditoria_legal.
   */
  async register({
    nombreCompleto,
    correo,
    password,
    rol = 'candidato',
    telefono = null,
    cedula = null,
    aceptoPoliticaPrivacidad,
    ipOrigen = null,
    userAgent = null,
  }) {
    if (aceptoPoliticaPrivacidad !== true) {
      throw new AppError(
        'Debe aceptar explícitamente la Política de Privacidad conforme a la Ley N.º 8968 para registrarse.',
        400,
        'PRIVACY_POLICY_REQUIRED'
      );
    }

    // Registro público SIEMPRE asigna el rol 'candidato' en el servidor (evita escalación de privilegios)
    const normalizedRole = 'candidato';

    const normalizedEmail = String(correo || '').trim().toLowerCase();
    const existingUser = await userModel.findByEmail(normalizedEmail);
    if (existingUser) {
      throw new AppError(
        'Ya existe una cuenta registrada con ese correo electrónico.',
        409,
        'EMAIL_ALREADY_EXISTS'
      );
    }

    const passwordHash = await bcrypt.hash(password, env.auth.bcryptSaltRounds);
    const policyVersion = env.legal.privacyPolicyVersion;

    const { user, legalAudit } = await db.withTransaction(async (client) => {
      const createdUser = await userModel.create(
        {
          nombreCompleto: String(nombreCompleto || '').trim(),
          correo: normalizedEmail,
          passwordHash,
          rol: normalizedRole,
          telefono,
          cedula,
          aceptoPoliticaPrivacidad: true,
          versionPoliticaPrivacidad: policyVersion,
        },
        client
      );

      const auditEntry = await legalAuditModel.record(
        {
          usuarioId: createdUser.id,
          accion: 'ACEPTACION_LEY_8968',
          leyReferencia: 'Ley N.º 8968 (Costa Rica)',
          versionPolitica: policyVersion,
          ipOrigen,
          userAgent,
          detalles: {
            correo: createdUser.correo,
            rol: createdUser.rol,
            consentimiento_informado: true,
          },
        },
        client
      );

      return { user: createdUser, legalAudit: auditEntry };
    });

    const tipoPortal = normalizedRole === 'candidato' ? 'candidato' : 'reclutador-admin';
    const token = signAccessToken(user, tipoPortal);

    return {
      token,
      expiresIn: env.auth.jwtExpiresIn,
      usuario: user,
      auditoriaLegal: legalAudit,
    };
  },

  /**
   * Login unificado / dual:
   * - tipoPortal omitido o 'auto' -> detecta automáticamente el rol (candidato, reclutador o admin) por correo
   * - tipoPortal = 'candidato' -> permite únicamente rol 'candidato'
   * - tipoPortal = 'reclutador-admin' -> permite roles 'reclutador' y 'admin'
   */
  async login({ correo, password, tipoPortal = 'auto' }) {
    const isAutoPortal = !tipoPortal || tipoPortal === 'auto';
    const allowedRolesForPortal = isAutoPortal ? null : PORTAL_ROLE_MAP[tipoPortal];
    if (!isAutoPortal && !allowedRolesForPortal) {
      throw new AppError(
        "Tipo de portal inválido. Use 'auto', 'candidato' o 'reclutador-admin'.",
        400,
        'INVALID_PORTAL_TYPE'
      );
    }

    const normalizedEmail = String(correo || '').trim().toLowerCase();
    const candidatePassword = String(password || '');
    const user = await userModel.findByEmail(normalizedEmail);

    // (a) Si el usuario no existe, ejecutar bcrypt.compare igualmente para equiparar tiempos
    if (!user) {
      await bcrypt.compare(candidatePassword, DUMMY_PASSWORD_HASH);
      throw new AppError('Credenciales inválidas.', 401, 'INVALID_CREDENTIALS');
    }

    // (b) Verificar SIEMPRE la contraseña antes de evaluar estado o portal
    const passwordMatches = await bcrypt.compare(candidatePassword, user.password_hash);
    if (!passwordMatches) {
      throw new AppError('Credenciales inválidas.', 401, 'INVALID_CREDENTIALS');
    }

    // (c) Solo con credenciales válidas evaluar estado de la cuenta y acceso al portal
    if (user.estado !== 'activo') {
      throw new AppError(
        'La cuenta se encuentra inactiva o fue anonimizada mediante derechos ARCO.',
        403,
        'ACCOUNT_INACTIVE'
      );
    }

    if (allowedRolesForPortal && !allowedRolesForPortal.includes(user.rol)) {
      throw new AppError(
        'Esta cuenta no tiene acceso a este portal.',
        403,
        'PORTAL_ROLE_MISMATCH'
      );
    }

    const resolvedPortal = isAutoPortal
      ? user.rol === 'candidato'
        ? 'candidato'
        : 'reclutador-admin'
      : tipoPortal;

    const token = signAccessToken(user, resolvedPortal);

    return {
      token,
      expiresIn: env.auth.jwtExpiresIn,
      rol: user.rol,
      tipoPortal: resolvedPortal,
      usuario: {
        id: user.id,
        nombre_completo: user.nombre_completo,
        correo: user.correo,
        rol: user.rol,
        estado: user.estado,
      },
    };
  },

  /**
   * Derecho ARCO (Acceso / Portabilidad):
   * Exporta el expediente completo del usuario en JSON y registra el acceso en auditoria_legal.
   */
  async exportArcoDossier({ usuarioId, ipOrigen = null, userAgent = null }) {
    const dossier = await userModel.getArcoDossier(usuarioId);
    if (!dossier) {
      throw new AppError('Usuario no encontrado.', 404, 'USER_NOT_FOUND');
    }

    const auditRecord = await legalAuditModel.record({
      usuarioId,
      accion: 'ARCO_DESCARGA_EXPEDIENTE',
      leyReferencia: 'Ley N.º 8968 - Derechos ARCO (Acceso)',
      versionPolitica: env.legal.privacyPolicyVersion,
      ipOrigen,
      userAgent,
      detalles: {
        total_postulaciones: dossier.postulaciones.length,
        total_auditorias: dossier.auditoria_legal.length,
        total_interacciones_ia: dossier.interacciones_ia.length,
      },
    });

    return {
      metadata: {
        generado_en: new Date().toISOString(),
        marco_legal: 'Ley N.º 8968 de Protección de la Persona frente al Tratamiento de sus Datos Personales (Costa Rica)',
        auditoria_id: auditRecord.id,
      },
      expediente: dossier,
    };
  },

  /**
   * Cierre de sesión real: revoca el jti del token en MySQL (`tokens_revocados`).
   */
  async logout({ jti, usuarioId, exp }) {
    if (jti) {
      const expiraEn = exp ? new Date(exp * 1000) : new Date(Date.now() + 8 * 3600 * 1000);
      await tokenRevocationModel.revoke({ jti, usuarioId, expiraEn });
    }
    return { revocado: true };
  },

  /**
   * Derecho ARCO (Cancelación / Oposición):
   * Valida contraseña con bcrypt y anonimiza o elimina definitivamente la cuenta con auditoría.
   */
  async deleteOrAnonymizeAccount({
    usuarioId,
    password,
    modo = 'anonimizar',
    motivo = 'Solicitud del titular (Derechos ARCO)',
    ipOrigen = null,
    userAgent = null,
  }) {
    const normalizedMode = String(modo).toLowerCase();
    if (!['anonimizar', 'eliminar'].includes(normalizedMode)) {
      throw new AppError(
        "Modo ARCO inválido. Use 'anonimizar' o 'eliminar'.",
        400,
        'INVALID_ARCO_MODE'
      );
    }

    const existing = await userModel.findAuthById(usuarioId);
    if (!existing) {
      throw new AppError('Usuario no encontrado.', 404, 'USER_NOT_FOUND');
    }

    if (!password) {
      throw new AppError(
        'Debe confirmar su contraseña actual para ejecutar la baja definitiva ARCO.',
        400,
        'PASSWORD_CONFIRMATION_REQUIRED'
      );
    }

    const validPassword = await bcrypt.compare(password, existing.password_hash);
    if (!validPassword) {
      throw new AppError(
        'La contraseña de confirmación es incorrecta.',
        401,
        'INVALID_PASSWORD'
      );
    }

      const resultadoTransaccion = await db.withTransaction(async (client) => {
        const accion =
          normalizedMode === 'eliminar'
            ? 'ARCO_ELIMINACION_DEFINITIVA'
            : 'ARCO_ANONIMIZACION';

        const auditEntry = await legalAuditModel.record(
          {
            usuarioId: normalizedMode === 'eliminar' ? null : usuarioId,
            accion,
            leyReferencia: 'Ley N.º 8968 - Derechos ARCO (Cancelación)',
            versionPolitica: env.legal.privacyPolicyVersion,
            ipOrigen,
            userAgent,
            detalles: {
              usuario_id_referencia: usuarioId,
              modo: normalizedMode,
              motivo,
              ejecutado_en: new Date().toISOString(),
            },
          },
          client
        );

        let resultado;
        if (normalizedMode === 'eliminar') {
          resultado = await userModel.hardDeleteAccount(usuarioId, client);
        } else {
          resultado = await userModel.anonymizeAccount(usuarioId, client);
        }

        return {
          modo: normalizedMode,
          usuarioId,
          resultado,
          auditoriaLegal: auditEntry,
        };
      });

      const notificacionCorreo = await mailService.sendArcoDeletionNotice({
        to: existing.correo,
        nombre: existing.nombre_completo,
        modo: normalizedMode,
        auditoriaId: resultadoTransaccion.auditoriaLegal?.id,
      });

      return {
        ...resultadoTransaccion,
        notificacionCorreo,
      };
    },

  /**
   * Solicitud de recuperación de contraseña por correo SMTP.
   * Nunca revela si el correo existe ni devuelve el token en la respuesta HTTP.
   */
  async requestPasswordReset({ correo }) {
    const user = await userModel.findByEmail(correo);
    if (!user || user.estado !== 'activo') {
      return {
        procesado: true,
        notificacionCorreo: { enviado: false, motivo: 'SILENT_RESPONSE' },
      };
    }

    const rawToken = randomBytes(32).toString('hex');
    await passwordResetModel.createToken({
      usuarioId: user.id,
      rawToken,
      expiresInMinutes: 30,
    });

    const notificacionCorreo = await mailService.sendPasswordResetEmail({
      to: user.correo,
      nombre: user.nombre_completo,
      resetToken: rawToken,
    });

    return {
      procesado: true,
      notificacionCorreo,
    };
  },

  /**
   * Restablecimiento de contraseña validando token SHA-256 no expirado y de un solo uso.
   */
  async resetPassword({ token, newPassword }) {
    const record = await passwordResetModel.findValidToken(token);
    if (!record) {
      throw new AppError(
        'El enlace o código de recuperación es inválido o ya expiró.',
        400,
        'INVALID_OR_EXPIRED_RESET_TOKEN'
      );
    }

    const newHash = await bcrypt.hash(newPassword, env.auth.bcryptSaltRounds);
    await userModel.updatePasswordHash(record.id_usuario, newHash);
    await passwordResetModel.markAsUsed(record.id_token);

    return { restablecida: true };
  },
};

module.exports = authService;
