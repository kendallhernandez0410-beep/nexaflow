jest.mock('../src/config/db', () => ({
  query: jest.fn(),
  testConnection: jest.fn(),
}));

jest.mock('../src/models/userModel');
jest.mock('../src/models/tokenRevocationModel');
jest.mock('../src/models/legalAuditModel', () => ({
  record: jest.fn(),
  hasAcceptedConsent: jest.fn().mockResolvedValue(true),
}));

jest.mock('../src/services/aiClient', () => {
  const actual = jest.requireActual('../src/services/aiClient');
  return {
    ...actual,
    runAgent: jest.fn(),
  };
});

const jwt = require('jsonwebtoken');
const pdfParse = require('pdf-parse/lib/pdf-parse');
const env = require('../src/config/env');
const db = require('../src/config/db');
const userModel = require('../src/models/userModel');
const tokenRevocationModel = require('../src/models/tokenRevocationModel');
const legalAuditModel = require('../src/models/legalAuditModel');
const aiAgentsRoutes = require('../src/routes/aiAgentsRoutes');
const { runAgent } = require('../src/services/aiClient');
const { BLIND_CV_NOTICE } = require('../src/services/agents/blindCvAgent');

const makeToken = ({ id, rol, idEmpresa = null }) =>
  jwt.sign(
    {
      sub: id,
      rol,
      idEmpresa,
      jti: `jti-blind-${id}-${Date.now()}`,
    },
    env.auth.jwtSecret,
    { expiresIn: '1h' }
  );

const invokeAgentsRoute = ({ method = 'POST', url = '/cv-ciego/22', headers = {}, body = {}, query = {} }) =>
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
      query,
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

const SAMPLE_APPLICATION_ROW = {
  id_postulacion: 22,
  etapa_actual: 'Preselección',
  candidato_nombre: 'Persona Ficticia Prueba',
  candidato_correo: 'persona.ficticia@ejemplo.test',
  candidato_cedula: '1-0000-0000',
  candidato_telefono: '+506 8800-1234',
  titular: 'Ingeniería de Software Full Stack',
  resumen:
    'Contacto: persona.ficticia@ejemplo.test Tel +506 8800-1234 https://linkedin.com/in/persona-ficticia Barrio Escalante, 200 metros norte de la iglesia. 6 años diseñando APIs en Node.js, React y MySQL.',
  habilidades_json: JSON.stringify(['Node.js', 'React', 'MySQL', 'TypeScript']),
  url_cv_pdf: null,
  id_vacante: 1,
  id_empresa: 1,
  vacante_titulo: 'Desarrollador Full Stack Senior',
};

describe('Agente 14: blindCvAgent (POST /api/agents/cv-ciego/:idPostulacion)', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    tokenRevocationModel.isRevoked.mockResolvedValue(false);
    legalAuditModel.record.mockResolvedValue({ id: 501 });
  });

  const mockAuthUser = ({ id, rol, idEmpresa = 1 }) => {
    userModel.findById.mockResolvedValue({
      id,
      id_empresa: idEmpresa,
      nombre: rol === 'candidato' ? 'Cuenta Candidato' : 'Cuenta Staff',
      correo: rol === 'candidato' ? 'cand@ejemplo.test' : 'staff@ejemplo.test',
      estado: 'activo',
      rol,
    });
  };

  it('reclutador ok: genera CV ciego como Candidato #22 con PDF en memoria, sin correo ni teléfono, y audita en auditoria_legal', async () => {
    const token = makeToken({ id: 2, rol: 'reclutador', idEmpresa: 1 });
    mockAuthUser({ id: 2, rol: 'reclutador', idEmpresa: 1 });
    db.query.mockResolvedValueOnce([[SAMPLE_APPLICATION_ROW]]);

    runAgent.mockResolvedValueOnce({
      agente: 'blindCvAgent',
      modelo: 'gemini:gemma-4-31b-it',
      proveedor: 'gemini',
      bitacoraId: 120,
      resultado: {
        titular_profesional: 'Ingeniería de Software Full Stack',
        resumen_merito: '6 años diseñando APIs escalables en Node.js, React y MySQL.',
        experiencia: ['Arquitectura y desarrollo backend con Node.js y Express'],
        habilidades: ['Node.js', 'React', 'MySQL', 'TypeScript'],
        educacion: ['Ingeniería en Computación'],
        logros: ['Reducción de latencia en consultas SQL críticas en 40%'],
      },
    });

    const res = await invokeAgentsRoute({
      headers: { authorization: `Bearer ${token}` },
      url: '/cv-ciego/22',
    });

    expect(res.status).toBe(200);
    expect(res.body.ok).toBe(true);
    expect(res.body.data.alias).toBe('Candidato #22');
    expect(res.body.data.aviso).toBe(BLIND_CV_NOTICE);

    // El prompt enviado a la IA ya debe ir sin correo ni teléfono tras la capa determinista
    const aiCallArgs = runAgent.mock.calls[0][0];
    expect(aiCallArgs.nombre_agente).toBe('blindCvAgent');
    expect(aiCallArgs.userPrompt).not.toContain('persona.ficticia@ejemplo.test');
    expect(aiCallArgs.userPrompt).not.toContain('8800-1234');
    expect(aiCallArgs.userPrompt).not.toContain('linkedin.com/in/persona-ficticia');

    // Ni la salida de texto ni el PDF contienen correo, teléfono ni nombre real
    expect(res.body.data.textoPlano).not.toContain('persona.ficticia@ejemplo.test');
    expect(res.body.data.textoPlano).not.toContain('8800-1234');
    expect(res.body.data.textoPlano).not.toMatch(/Persona Ficticia/i);

    const pdfBuffer = Buffer.from(res.body.data.pdfBase64, 'base64');
    const parsedPdf = await pdfParse(pdfBuffer);
    expect(parsedPdf.text).toContain('Candidato #22');
    expect(parsedPdf.text).toContain(BLIND_CV_NOTICE);
    expect(parsedPdf.text).not.toContain('persona.ficticia@ejemplo.test');
    expect(parsedPdf.text).not.toContain('8800-1234');

    // Registra en auditoria_legal finalidad selección sin sesgo SIN guardar contenido del CV
    expect(legalAuditModel.record).toHaveBeenCalledWith(
      expect.objectContaining({
        usuarioId: 2,
        accion: 'ANONIMIZACION_CV_CIEGO',
        detalles: expect.objectContaining({
          finalidad: 'seleccion_sin_sesgo',
          id_postulacion: 22,
          agente: 'blindCvAgent',
        }),
      })
    );
    const auditSerialized = JSON.stringify(legalAuditModel.record.mock.calls[0][0]);
    expect(auditSerialized).not.toContain('Reducción de latencia');
    expect(auditSerialized).not.toContain('persona.ficticia@ejemplo.test');
  });

  it('candidato recibe 403 Forbidden al solicitar CV ciego', async () => {
    const token = makeToken({ id: 1, rol: 'candidato', idEmpresa: null });
    mockAuthUser({ id: 1, rol: 'candidato', idEmpresa: null });

    const res = await invokeAgentsRoute({
      headers: { authorization: `Bearer ${token}` },
      url: '/cv-ciego/22',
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
      url: '/cv-ciego/999',
    });

    expect(res.status).toBe(404);
    expect(runAgent).not.toHaveBeenCalled();
    expect(legalAuditModel.record).not.toHaveBeenCalled();
  });

  it('si el modelo simulado devuelve el nombre real del candidato, bloquea la entrega y responde 422', async () => {
    const token = makeToken({ id: 2, rol: 'reclutador', idEmpresa: 1 });
    mockAuthUser({ id: 2, rol: 'reclutador', idEmpresa: 1 });
    db.query.mockResolvedValueOnce([[SAMPLE_APPLICATION_ROW]]);

    runAgent.mockResolvedValueOnce({
      agente: 'blindCvAgent',
      modelo: 'gemini:gemma-4-31b-it',
      proveedor: 'gemini',
      bitacoraId: 121,
      resultado: {
        titular_profesional: 'Perfil de Persona Ficticia Prueba',
        resumen_merito: 'Experiencia en Node.js y MySQL.',
        experiencia: [],
        habilidades: ['Node.js'],
        educacion: [],
        logros: [],
      },
    });

    const res = await invokeAgentsRoute({
      headers: { authorization: `Bearer ${token}` },
      url: '/cv-ciego/22',
    });

    expect(res.status).toBe(422);
    expect(res.error?.code).toBe('BLIND_CV_PII_LEAK_DETECTED');
    expect(legalAuditModel.record).not.toHaveBeenCalled();
  });

  it('si el modelo simulado devuelve correo o teléfono real, bloquea la entrega y responde 422', async () => {
    const token = makeToken({ id: 2, rol: 'reclutador', idEmpresa: 1 });
    mockAuthUser({ id: 2, rol: 'reclutador', idEmpresa: 1 });
    db.query.mockResolvedValueOnce([[SAMPLE_APPLICATION_ROW]]);

    runAgent.mockResolvedValueOnce({
      agente: 'blindCvAgent',
      modelo: 'gemini:gemma-4-31b-it',
      proveedor: 'gemini',
      bitacoraId: 122,
      resultado: {
        titular_profesional: 'Full Stack Developer',
        resumen_merito: 'Escribir a persona.ficticia@ejemplo.test o llamar al 8800-1234.',
        experiencia: [],
        habilidades: ['Node.js'],
        educacion: [],
        logros: [],
      },
    });

    const res = await invokeAgentsRoute({
      headers: { authorization: `Bearer ${token}` },
      url: '/cv-ciego/22',
    });

    expect(res.status).toBe(422);
    expect(res.error?.code).toBe('BLIND_CV_PII_LEAK_DETECTED');
  });
});
