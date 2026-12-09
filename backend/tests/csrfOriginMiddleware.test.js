const csrfOriginMiddleware = require('../src/middlewares/csrfOriginMiddleware');

describe('csrfOriginMiddleware (protección CSRF para cookies httpOnly)', () => {
  it('permite peticiones GET sin verificar Origin', () => {
    const next = jest.fn();
    csrfOriginMiddleware(
      { method: 'GET', cookies: { nexaflow_token: 'jwt' }, headers: { origin: 'https://evil.example' } },
      {},
      next
    );
    expect(next).toHaveBeenCalledWith();
  });

  it('permite mutaciones sin cookie de sesión (clientes Bearer o webhooks)', () => {
    const next = jest.fn();
    csrfOriginMiddleware(
      { method: 'POST', cookies: {}, headers: { origin: 'https://external.example' } },
      {},
      next
    );
    expect(next).toHaveBeenCalledWith();
  });

  it('bloquea con 403 CSRF_ORIGIN_DENIED una mutación con cookie desde un origen externo', () => {
    const next = jest.fn();
    csrfOriginMiddleware(
      {
        method: 'POST',
        cookies: { nexaflow_token: 'jwt-valido' },
        headers: { origin: 'https://sitio-malicioso.com' },
      },
      {},
      next
    );
    expect(next).toHaveBeenCalledWith(
      expect.objectContaining({ statusCode: 403, code: 'CSRF_ORIGIN_DENIED' })
    );
  });

  it('permite una mutación con cookie desde el origen autorizado http://localhost:5173', () => {
    const next = jest.fn();
    csrfOriginMiddleware(
      {
        method: 'DELETE',
        cookies: { nexaflow_token: 'jwt-valido' },
        headers: { origin: 'http://localhost:5173' },
      },
      {},
      next
    );
    expect(next).toHaveBeenCalledWith();
  });
});
