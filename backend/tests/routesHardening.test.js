jest.mock('../src/models/userModel');
jest.mock('../src/models/tokenRevocationModel');

const jwt = require('jsonwebtoken');
const env = require('../src/config/env');
const atsRoutes = require('../src/routes/atsRoutes');
const { notFoundHandler } = require('../src/middlewares/errorHandler');
const userModel = require('../src/models/userModel');
const tokenRevocationModel = require('../src/models/tokenRevocationModel');

const runRouter = (router, { method, url, headers = {} }) =>
  new Promise((resolve) => {
    const req = {
      method: method.toUpperCase(),
      url,
      originalUrl: `/api${url}`,
      headers,
      cookies: {},
      body: {},
      query: {},
      params: {},
    };
    const res = {
      statusCode: 200,
      status(code) {
        this.statusCode = code;
        return this;
      },
      json(payload) {
        resolve({ status: this.statusCode, body: payload });
        return this;
      },
    };

    router.handle(req, res, (err) => {
      if (err) {
        resolve({ status: err.statusCode || 500, error: err });
        return;
      }
      notFoundHandler(req, res, (notFoundErr) => {
        resolve({ status: notFoundErr.statusCode || 404, error: notFoundErr });
      });
    });
  });

describe('Endurecimiento de rutas: 404 real en rutas desconocidas y validación de :id numérico', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    tokenRevocationModel.isRevoked.mockResolvedValue(false);
    userModel.findById.mockResolvedValue({
      id: 2,
      id_empresa: 1,
      correo: 'reclutador@nexaflow.cr',
      rol: 'reclutador',
      estado: 'activo',
    });
  });

  it('una ruta desconocida sin autenticación debe responder 404 (y no 401)', async () => {
    const res = await runRouter(atsRoutes, {
      method: 'GET',
      url: '/ruta-inexistente-prueba',
    });

    expect(res.status).toBe(404);
    expect(res.error.code).toBe('ROUTE_NOT_FOUND');
  });

  it('un parámetro :id no numérico en DELETE /vacantes/:id debe responder 422', async () => {
    const token = jwt.sign(
      { jti: 'jti-1', sub: 2, rol: 'reclutador', tipoPortal: 'reclutador-admin' },
      env.auth.jwtSecret,
      { expiresIn: '1h' }
    );

    const res = await runRouter(atsRoutes, {
      method: 'DELETE',
      url: '/vacantes/no-es-numero',
      headers: { authorization: `Bearer ${token}` },
    });

    expect(res.status).toBe(422);
    expect(res.error.code).toBe('VALIDATION_ERROR');
  });

  it('un parámetro :id_postulacion no numérico en GET /candidatos/:id_postulacion/cv debe responder 422', async () => {
    const token = jwt.sign(
      { jti: 'jti-2', sub: 2, rol: 'reclutador', tipoPortal: 'reclutador-admin' },
      env.auth.jwtSecret,
      { expiresIn: '1h' }
    );

    const res = await runRouter(atsRoutes, {
      method: 'GET',
      url: '/candidatos/abc/cv',
      headers: { authorization: `Bearer ${token}` },
    });

    expect(res.status).toBe(422);
    expect(res.error.code).toBe('VALIDATION_ERROR');
  });
});
