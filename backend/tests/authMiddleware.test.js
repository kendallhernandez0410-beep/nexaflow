const jwt = require('jsonwebtoken');
const authMiddleware = require('../src/middlewares/authMiddleware');
const env = require('../src/config/env');

describe('authMiddleware', () => {
  const buildReq = (authHeader) => ({
    headers: authHeader ? { authorization: authHeader } : {},
  });

  it('debe rechazar con 401 cuando falta el header Authorization', () => {
    const req = buildReq();
    const res = {};
    const next = jest.fn();

    authMiddleware(req, res, next);

    expect(next).toHaveBeenCalledTimes(1);
    const err = next.mock.calls[0][0];
    expect(err.statusCode).toBe(401);
    expect(err.code).toBe('AUTH_TOKEN_MISSING');
  });

  it('debe rechazar con 401 cuando el token JWT es inválido', () => {
    const req = buildReq('Bearer token_invalido_123');
    const res = {};
    const next = jest.fn();

    authMiddleware(req, res, next);

    expect(next).toHaveBeenCalledTimes(1);
    const err = next.mock.calls[0][0];
    expect(err.statusCode).toBe(401);
    expect(err.code).toBe('INVALID_TOKEN');
  });

  it('debe rechazar con 401 cuando el token JWT está expirado', () => {
    const expiredToken = jwt.sign(
      { sub: 'user-1', correo: 'ana@nexaflow.cr', rol: 'candidato' },
      env.auth.jwtSecret,
      { expiresIn: -10 }
    );
    const req = buildReq(`Bearer ${expiredToken}`);
    const res = {};
    const next = jest.fn();

    authMiddleware(req, res, next);

    const err = next.mock.calls[0][0];
    expect(err.statusCode).toBe(401);
    expect(err.code).toBe('TOKEN_EXPIRED');
  });

  it('debe inyectar req.user y continuar cuando el token JWT es válido', () => {
    const validToken = jwt.sign(
      {
        sub: 'uuid-123',
        correo: 'reclutador@nexaflow.cr',
        rol: 'reclutador',
        tipoPortal: 'reclutador-admin',
      },
      env.auth.jwtSecret,
      { expiresIn: '1h' }
    );
    const req = buildReq(`Bearer ${validToken}`);
    const res = {};
    const next = jest.fn();

    authMiddleware(req, res, next);

    expect(next).toHaveBeenCalledWith();
    expect(req.user).toEqual({
      id: 'uuid-123',
      correo: 'reclutador@nexaflow.cr',
      rol: 'reclutador',
      tipoPortal: 'reclutador-admin',
    });
  });
});
