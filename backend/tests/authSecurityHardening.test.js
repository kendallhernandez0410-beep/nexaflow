const bcrypt = require('bcrypt');

jest.mock('../src/models/userModel');
jest.mock('../src/models/legalAuditModel');
jest.mock('../src/models/tokenRevocationModel');
jest.mock('../src/models/passwordResetModel');
jest.mock('../src/services/mailService');

const userModel = require('../src/models/userModel');
const authService = require('../src/services/authService');

describe('Seguridad de Login (anti-enumeración de correos, roles y estado)', () => {
  const realHash = bcrypt.hashSync('ClaveCorrecta#2026', 4);

  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('correo inexistente y contraseña errónea devuelven el mismo mensaje, código y status 401 ejecutando bcrypt.compare en ambos', async () => {
    const compareSpy = jest.spyOn(bcrypt, 'compare');

    // Caso 1: correo inexistente
    userModel.findByEmail.mockResolvedValueOnce(null);
    let errNotFound;
    try {
      await authService.login({
        correo: 'noexiste@nexaflow.test',
        password: 'CualquierPassword1!',
        tipoPortal: 'candidato',
      });
    } catch (e) {
      errNotFound = e;
    }

    // Caso 2: correo existente pero contraseña errónea
    userModel.findByEmail.mockResolvedValueOnce({
      id: 10,
      nombre_completo: 'Usuario Prueba',
      correo: 'existe@nexaflow.test',
      rol: 'candidato',
      estado: 'activo',
      password_hash: realHash,
    });
    let errWrongPass;
    try {
      await authService.login({
        correo: 'existe@nexaflow.test',
        password: 'PasswordIncorrecta1!',
        tipoPortal: 'candidato',
      });
    } catch (e) {
      errWrongPass = e;
    }

    expect(compareSpy).toHaveBeenCalledTimes(2);
    expect(errNotFound.statusCode).toBe(401);
    expect(errWrongPass.statusCode).toBe(401);
    expect(errNotFound.code).toBe('INVALID_CREDENTIALS');
    expect(errWrongPass.code).toBe('INVALID_CREDENTIALS');
    expect(errNotFound.message).toBe('Credenciales inválidas.');
    expect(errWrongPass.message).toBe(errNotFound.message);

    compareSpy.mockRestore();
  });

  it('con contraseña errónea y tipoPortal incorrecto devuelve 401 y NO revela el rol', async () => {
    userModel.findByEmail.mockResolvedValueOnce({
      id: 11,
      nombre_completo: 'Admin Prueba',
      correo: 'admin@nexaflow.test',
      rol: 'admin',
      estado: 'activo',
      password_hash: realHash,
    });

    await expect(
      authService.login({
        correo: 'admin@nexaflow.test',
        password: 'PasswordErronea!',
        tipoPortal: 'candidato',
      })
    ).rejects.toMatchObject({
      statusCode: 401,
      code: 'INVALID_CREDENTIALS',
      message: 'Credenciales inválidas.',
    });
  });

  it('con contraseña correcta y tipoPortal incorrecto devuelve 403 sin mencionar roles', async () => {
    userModel.findByEmail.mockResolvedValueOnce({
      id: 12,
      nombre_completo: 'Reclutador Prueba',
      correo: 'reclutador@nexaflow.test',
      rol: 'reclutador',
      estado: 'activo',
      password_hash: realHash,
    });

    let err;
    try {
      await authService.login({
        correo: 'reclutador@nexaflow.test',
        password: 'ClaveCorrecta#2026',
        tipoPortal: 'candidato',
      });
    } catch (e) {
      err = e;
    }

    expect(err).toMatchObject({
      statusCode: 403,
      code: 'PORTAL_ROLE_MISMATCH',
      message: 'Esta cuenta no tiene acceso a este portal.',
    });
    expect(err.message.toLowerCase()).not.toContain('reclutador');
    expect(err.message.toLowerCase()).not.toContain('admin');
    expect(err.message.toLowerCase()).not.toContain('candidato');
  });

  it('cuenta inactiva con contraseña errónea da 401 y con contraseña correcta da 403', async () => {
    const inactiveUser = {
      id: 13,
      nombre_completo: 'Cuenta Inactiva',
      correo: 'inactiva@nexaflow.test',
      rol: 'candidato',
      estado: 'inactivo',
      password_hash: realHash,
    };

    userModel.findByEmail.mockResolvedValueOnce(inactiveUser);
    await expect(
      authService.login({
        correo: 'inactiva@nexaflow.test',
        password: 'PasswordErronea!',
        tipoPortal: 'candidato',
      })
    ).rejects.toMatchObject({
      statusCode: 401,
      code: 'INVALID_CREDENTIALS',
      message: 'Credenciales inválidas.',
    });

    userModel.findByEmail.mockResolvedValueOnce(inactiveUser);
    await expect(
      authService.login({
        correo: 'inactiva@nexaflow.test',
        password: 'ClaveCorrecta#2026',
        tipoPortal: 'candidato',
      })
    ).rejects.toMatchObject({
      statusCode: 403,
      code: 'ACCOUNT_INACTIVE',
    });
  });

  it("modo 'auto' sigue detectando correctamente el portal con credenciales válidas", async () => {
    userModel.findByEmail.mockResolvedValueOnce({
      id: 14,
      nombre_completo: 'Admin Auto',
      correo: 'admin.auto@nexaflow.test',
      rol: 'admin',
      estado: 'activo',
      password_hash: realHash,
    });

    const result = await authService.login({
      correo: 'admin.auto@nexaflow.test',
      password: 'ClaveCorrecta#2026',
      tipoPortal: 'auto',
    });

    expect(result.rol).toBe('admin');
    expect(result.tipoPortal).toBe('reclutador-admin');
    expect(result.token).toBeTruthy();
  });
});

describe('Seguridad de Cookies en producción (COOKIE_SAMESITE)', () => {
  const ORIGINAL_ENV = { ...process.env };

  afterEach(() => {
    process.env = { ...ORIGINAL_ENV };
    jest.resetModules();
  });

  it('en producción la cookie sale por defecto con sameSite "lax" y secure true', async () => {
    jest.resetModules();
    process.env.NODE_ENV = 'production';
    process.env.JWT_SECRET = 'secreto_de_prueba_con_mas_de_32_caracteres_ok';
    delete process.env.COOKIE_SAMESITE;

    jest.doMock('../src/services/authService', () => ({
      login: jest.fn().mockResolvedValue({
        token: 'jwt-prod-token',
        expiresIn: '8h',
        rol: 'candidato',
        tipoPortal: 'candidato',
      }),
    }));

    const prodAuthController = require('../src/controllers/authController');
    const res = {
      cookie: jest.fn(),
      status: jest.fn().mockReturnThis(),
      json: jest.fn().mockReturnThis(),
    };
    const next = jest.fn();

    await prodAuthController.loginDual(
      { body: { correo: 'user@nexaflow.test', password: 'Password123!' } },
      res,
      next
    );

    expect(res.cookie).toHaveBeenCalledWith(
      'nexaflow_token',
      'jwt-prod-token',
      expect.objectContaining({
        httpOnly: true,
        sameSite: 'lax',
        secure: true,
        path: '/',
      })
    );
  });

  it('si COOKIE_SAMESITE="none" fuerza secure: true incluso fuera de producción', async () => {
    jest.resetModules();
    process.env.NODE_ENV = 'development';
    process.env.COOKIE_SAMESITE = 'none';

    jest.doMock('../src/services/authService', () => ({
      login: jest.fn().mockResolvedValue({
        token: 'jwt-none-token',
        expiresIn: '8h',
        rol: 'candidato',
        tipoPortal: 'candidato',
      }),
    }));

    const devAuthController = require('../src/controllers/authController');
    const res = {
      cookie: jest.fn(),
      status: jest.fn().mockReturnThis(),
      json: jest.fn().mockReturnThis(),
    };
    const next = jest.fn();

    await devAuthController.loginDual(
      { body: { correo: 'user@nexaflow.test', password: 'Password123!' } },
      res,
      next
    );

    expect(res.cookie).toHaveBeenCalledWith(
      'nexaflow_token',
      'jwt-none-token',
      expect.objectContaining({
        httpOnly: true,
        sameSite: 'none',
        secure: true,
      })
    );
  });
});
