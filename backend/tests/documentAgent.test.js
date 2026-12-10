jest.mock('../src/config/db', () => ({
  query: jest.fn(),
  testConnection: jest.fn(),
}));

jest.mock('../src/models/userModel');
jest.mock('../src/models/tokenRevocationModel');

jest.mock('../src/services/aiClient', () => {
  const actual = jest.requireActual('../src/services/aiClient');
  return {
    ...actual,
    runAgent: jest.fn(),
  };
});

const jwt = require('jsonwebtoken');
const pdfParse = require('pdf-parse');
const env = require('../src/config/env');
const db = require('../src/config/db');
const userModel = require('../src/models/userModel');
const tokenRevocationModel = require('../src/models/tokenRevocationModel');
const aiAgentsRoutes = require('../src/routes/aiAgentsRoutes');
const { runAgent } = require('../src/services/aiClient');
const { DRAFT_WATERMARK_TEXT } = require('../src/services/agents/documentAgent');

const makeToken = ({ id, rol, idEmpresa = null }) =>
  jwt.sign(
    {
      sub: id,
      rol,
      idEmpresa,
      jti: `jti-doc-${id}-${Date.now()}`,
    },
    env.auth.jwtSecret,
    { expiresIn: '1h' }
  );

const invokeAgentsRoute = ({ method = 'POST', url = '/generar-documento', headers = {}, body = {} }) =>
  new Promise((resolve) => {
    const responseHeaders = {};
    const req = {
      method: method.toUpperCase(),
      url,
      originalUrl: `/api/agents${url}`,
      ip: '127.0.0.1',
      headers,
      cookies: {},
      body,
      query: {},
      params: {},
      app: { get: () => false },
    };
    const res = {
      statusCode: 200,
      setHeader(name, value) {
        responseHeaders[String(name).toLowerCase()] = value;
      },
      getHeader(name) {
        return responseHeaders[String(name).toLowerCase()];
      },
      status(code) {
        this.statusCode = code;
        return this;
      },
      send(payload) {
        resolve({ status: this.statusCode, headers: responseHeaders, body: payload });
        return this;
      },
      json(payload) {
        resolve({ status: this.statusCode, headers: responseHeaders, body: payload });
        return this;
      },
    };

    aiAgentsRoutes.handle(req, res, (err) => {
      if (err) {
        resolve({
          status: err.statusCode || 500,
          headers: responseHeaders,
          error: err,
        });
        return;
      }
      resolve({ status: 404, headers: responseHeaders, body: null });
    });
  });

describe('Agente 13: documentAgent (POST /api/agents/generar-documento)', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    tokenRevocationModel.isRevoked.mockResolvedValue(false);
  });

  const mockAuthUser = ({ id, rol, idEmpresa = 1 }) => {
    userModel.findById.mockResolvedValue({
      id,
      id_empresa: idEmpresa,
      nombre: rol === 'candidato' ? 'Laura Solís' : 'Carlos Rivera',
      correo: rol === 'candidato' ? 'laura@correo.cr' : 'reclutador@empresa.cr',
      estado: 'activo',
      rol,
    });
  };

  it('reclutador ok: genera PDF borrador de oferta laboral con datos factuales de BD y marca de borrador', async () => {
    const token = makeToken({ id: 2, rol: 'reclutador', idEmpresa: 1 });
    mockAuthUser({ id: 2, rol: 'reclutador', idEmpresa: 1 });

    db.query.mockResolvedValueOnce([
      [
        {
          id_postulacion: 15,
          etapa_actual: 'Oferta',
          candidato_nombre: 'Laura María Solís',
          candidato_correo: 'laura@correo.cr',
          id_vacante: 1,
          id_empresa: 1,
          vacante_titulo: 'Desarrolladora Full Stack Senior',
          vacante_modalidad: 'Híbrido',
          vacante_ubicacion: 'San José, Escazú',
          vacante_moneda: 'CRC',
          empresa_nombre: 'Soluciones Digitales CR S.A.',
          empresa_cedula: '3-101-745821',
        },
      ],
    ]);

    runAgent.mockResolvedValueOnce({
      agente: 'documentAgent',
      modelo: 'gemini:gemma-4-31b-it',
      proveedor: 'gemini',
      bitacoraId: 99,
      resultado: {
        saludo: 'Estimada Laura María Solís,',
        parrafo_principal:
          'Nos complace compartir esta propuesta formal para integrarse a nuestro equipo.',
        parrafo_cierre: 'Quedamos atentos a su confirmación por los canales oficiales.',
        despedida: 'Atentamente,\nTalento Humano',
      },
    });

    const res = await invokeAgentsRoute({
      headers: { authorization: `Bearer ${token}` },
      body: {
        idPostulacion: 15,
        tipo: 'oferta',
        condiciones: {
          salario: '₡2,100,000 mensuales',
          fechaInicio: '2026-01-15',
          jornada: 'Tiempo completo (L-V)',
          modalidad: 'Híbrido',
        },
      },
    });

    expect(res.status).toBe(200);
    expect(res.headers['content-type']).toMatch(/application\/pdf/);
    expect(res.headers['content-disposition']).toMatch(/attachment; filename="oferta-laboral-15-/);
    expect(Buffer.isBuffer(res.body)).toBe(true);
    expect(runAgent).toHaveBeenCalledWith(
      expect.objectContaining({
        id_usuario: 2,
        nombre_agente: 'documentAgent',
      })
    );

    const parsedPdf = await pdfParse(res.body);
    expect(parsedPdf.text).toContain(DRAFT_WATERMARK_TEXT);
    expect(parsedPdf.text).toContain('Soluciones Digitales CR S.A.');
    expect(parsedPdf.text).toContain('Desarrolladora Full Stack Senior');
    expect(parsedPdf.text).toContain('2026-01-15');
  });

  it('candidato recibe 403 Forbidden al intentar generar documentos', async () => {
    const token = makeToken({ id: 1, rol: 'candidato', idEmpresa: null });
    mockAuthUser({ id: 1, rol: 'candidato', idEmpresa: null });

    const res = await invokeAgentsRoute({
      headers: { authorization: `Bearer ${token}` },
      body: {
        idPostulacion: 15,
        tipo: 'rechazo',
      },
    });

    expect(res.status).toBe(403);
    expect(runAgent).not.toHaveBeenCalled();
  });

  it('postulación de otra empresa devuelve 404 (aislamiento multi-tenant)', async () => {
    const token = makeToken({ id: 2, rol: 'reclutador', idEmpresa: 1 });
    mockAuthUser({ id: 2, rol: 'reclutador', idEmpresa: 1 });
    db.query.mockResolvedValueOnce([[]]);

    const res = await invokeAgentsRoute({
      headers: { authorization: `Bearer ${token}` },
      body: {
        idPostulacion: 999,
        tipo: 'bienvenida',
      },
    });

    expect(res.status).toBe(404);
    expect(runAgent).not.toHaveBeenCalled();
  });

  it('tipo de documento inválido devuelve 400 Bad Request', async () => {
    const token = makeToken({ id: 2, rol: 'reclutador', idEmpresa: 1 });
    mockAuthUser({ id: 2, rol: 'reclutador', idEmpresa: 1 });

    const res = await invokeAgentsRoute({
      headers: { authorization: `Bearer ${token}` },
      body: {
        idPostulacion: 15,
        tipo: 'contrato_invalido',
      },
    });

    expect(res.status).toBe(400);
    expect(runAgent).not.toHaveBeenCalled();
  });

  it('oferta sin salario obligatorio devuelve 400 indicando el dato faltante sin inventarlo', async () => {
    const token = makeToken({ id: 2, rol: 'reclutador', idEmpresa: 1 });
    mockAuthUser({ id: 2, rol: 'reclutador', idEmpresa: 1 });

    db.query.mockResolvedValueOnce([
      [
        {
          id_postulacion: 15,
          etapa_actual: 'Oferta',
          candidato_nombre: 'Laura María Solís',
          candidato_correo: 'laura@correo.cr',
          id_vacante: 1,
          id_empresa: 1,
          vacante_titulo: 'Desarrolladora Full Stack Senior',
          vacante_modalidad: 'Híbrido',
          vacante_ubicacion: 'San José, Escazú',
          vacante_moneda: 'CRC',
          empresa_nombre: 'Soluciones Digitales CR S.A.',
          empresa_cedula: '3-101-745821',
        },
      ],
    ]);

    const res = await invokeAgentsRoute({
      headers: { authorization: `Bearer ${token}` },
      body: {
        idPostulacion: 15,
        tipo: 'oferta',
        condiciones: {
          fechaInicio: '2026-01-15',
        },
      },
    });

    expect(res.status).toBe(400);
    expect(res.error?.message).toMatch(/salario/i);
    expect(runAgent).not.toHaveBeenCalled();
  });
});
