jest.mock('../src/models/userModel');
jest.mock('../src/models/tokenRevocationModel');

const jwt = require('jsonwebtoken');
const authMiddleware = require('../src/middlewares/authMiddleware');
const env = require('../src/config/env');
const userModel = require('../src/models/userModel');
const tokenRevocationModel = require('../src/models/tokenRevocationModel');

describe('authMiddleware', () => {
  const buildReq = (authHeader) => ({
    headers: authHeader ? { authorization: authHeader } : {},
  });

  beforeEach(() => {
    jest.clearAllMocks();
    tokenRevocationModel.isRevoked.mockResolvedValue(false);
    userModel.findById.mockResolvedValue({
      id: 'uuid-123',
      id_empresa: 1,
      correo: 'reclutador@nexaflow.cr',
      rol: 'reclutador',
      estado: 'activo',
    });
  });

  it('debe rechazar con 401 cuando falta el header Authorization', async () => {
    const req = buildReq();
    const res = {};
    const next = jest.fn();

    await authMiddleware(req, res, next);

    expect(next).toHaveBeenCalledTimes(1);
    const err = next.mock.calls[0][0];
    expect(err.statusCode).toBe(401);
    expect(err.code).toBe('AUTH_TOKEN_MISSING');
  });

  it('debe rechazar con 401 cuando el token JWT es inválido', async () => {
    const req = buildReq('Bearer token_invalido_123');
    const res = {};
    const next = jest.fn();

    await authMiddleware(req, res, next);

    expect(next).toHaveBeenCalledTimes(1);
    const err = next.mock.calls[0][0];
    expect(err.statusCode).toBe(401);
    expect(err.code).toBe('INVALID_TOKEN');
  });

  it('debe rechazar con 401 cuando el token JWT está expirado', async () => {
    const expiredToken = jwt.sign(
      { jti: 'jti-exp', sub: 'user-1', rol: 'candidato' },
      env.auth.jwtSecret,
      { expiresIn: -10 }
    );
    const req = buildReq(`Bearer ${expiredToken}`);
    const res = {};
    const next = jest.fn();

    await authMiddleware(req, res, next);

    const err = next.mock.calls[0][0];
    expect(err.statusCode).toBe(401);
    expect(err.code).toBe('TOKEN_EXPIRED');
  });

  it('debe rechazar con 401 cuando el token JWT fue revocado en logout', async () => {
    tokenRevocationModel.isRevoked.mockResolvedValueOnce(true);
    const revokedToken = jwt.sign(
      { jti: 'jti-revoked', sub: 'uuid-123', rol: 'reclutador', tipoPortal: 'reclutador-admin' },
      env.auth.jwtSecret,
      { expiresIn: '1h' }
    );
    const req = buildReq(`Bearer ${revokedToken}`);
    const res = {};
    const next = jest.fn();

    await authMiddleware(req, res, next);

    const err = next.mock.calls[0][0];
    expect(err.statusCode).toBe(401);
    expect(err.code).toBe('TOKEN_REVOKED');
  });

  it('debe rechazar con 403 cuando la cuenta está suspendida o inactiva en BD', async () => {
    userModel.findById.mockResolvedValueOnce({
      id: 'uuid-123',
      correo: 'reclutador@nexaflow.cr',
      rol: 'reclutador',
      estado: 'suspendido',
    });
    const validToken = jwt.sign(
      { jti: 'jti-inact', sub: 'uuid-123', rol: 'reclutador', tipoPortal: 'reclutador-admin' },
      env.auth.jwtSecret,
      { expiresIn: '1h' }
    );
    const req = buildReq(`Bearer ${validToken}`);
    const res = {};
    const next = jest.fn();

    await authMiddleware(req, res, next);

    const err = next.mock.calls[0][0];
    expect(err.statusCode).toBe(403);
    expect(err.code).toBe('ACCOUNT_INACTIVE');
  });

  it('debe inyectar req.user revalidado contra BD y continuar cuando el token JWT es válido', async () => {
    const validToken = jwt.sign(
      {
        jti: 'jti-ok',
        sub: 'uuid-123',
        rol: 'reclutador',
        tipoPortal: 'reclutador-admin',
      },
      env.auth.jwtSecret,
      { expiresIn: '1h' }
    );
    const req = buildReq(`Bearer ${validToken}`);
    const res = {};
    const next = jest.fn();

    await authMiddleware(req, res, next);

    expect(next).toHaveBeenCalledWith();
    expect(req.user).toEqual({
      id: 'uuid-123',
      idEmpresa: 1,
      correo: 'reclutador@nexaflow.cr',
      rol: 'reclutador',
      tipoPortal: 'reclutador-admin',
      jti: 'jti-ok',
      exp: expect.any(Number),
    });
  });

  it('debe autenticar correctamente cuando el JWT llega en cookie httpOnly nexaflow_token', async () => {
    const validToken = jwt.sign(
      {
        jti: 'jti-cookie',
        sub: 'uuid-123',
        rol: 'reclutador',
        tipoPortal: 'reclutador-admin',
      },
      env.auth.jwtSecret,
      { expiresIn: '1h' }
    );
    const req = { headers: {}, cookies: { nexaflow_token: validToken } };
    const res = {};
    const next = jest.fn();

    await authMiddleware(req, res, next);

    expect(next).toHaveBeenCalledWith();
    expect(req.user.id).toBe('uuid-123');
    expect(req.user.jti).toBe('jti-cookie');
  });
});
