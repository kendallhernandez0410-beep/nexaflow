const roleMiddleware = require('../src/middlewares/roleMiddleware');

describe('roleMiddleware', () => {
  it('debe retornar 401 si req.user no está presente', () => {
    const middleware = roleMiddleware('admin', 'reclutador');
    const req = {};
    const res = {};
    const next = jest.fn();

    middleware(req, res, next);

    const err = next.mock.calls[0][0];
    expect(err.statusCode).toBe(401);
    expect(err.code).toBe('UNAUTHENTICATED');
  });

  it('debe retornar 403 si el rol del usuario no tiene permiso', () => {
    const middleware = roleMiddleware('reclutador', 'admin');
    const req = { user: { id: 'u1', rol: 'candidato' } };
    const res = {};
    const next = jest.fn();

    middleware(req, res, next);

    const err = next.mock.calls[0][0];
    expect(err.statusCode).toBe(403);
    expect(err.code).toBe('FORBIDDEN_ROLE');
  });

  it('debe permitir el acceso si el rol coincide (case-insensitive)', () => {
    const middleware = roleMiddleware('reclutador', 'admin');
    const req = { user: { id: 'u2', rol: 'ADMIN' } };
    const res = {};
    const next = jest.fn();

    middleware(req, res, next);

    expect(next).toHaveBeenCalledWith();
  });
});
