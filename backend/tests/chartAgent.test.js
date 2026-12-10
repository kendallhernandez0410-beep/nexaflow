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
const env = require('../src/config/env');
const db = require('../src/config/db');
const userModel = require('../src/models/userModel');
const tokenRevocationModel = require('../src/models/tokenRevocationModel');
const aiAgentsRoutes = require('../src/routes/aiAgentsRoutes');
const { runAgent } = require('../src/services/aiClient');
const { CHART_METRICS } = require('../src/services/agents/chartMetrics');

const makeToken = ({ id, rol, idEmpresa = null }) =>
  jwt.sign(
    {
      sub: id,
      rol,
      idEmpresa,
      jti: `jti-chart-${id}-${Date.now()}`,
    },
    env.auth.jwtSecret,
    { expiresIn: '1h' }
  );

const invokeAgentsRoute = ({ method = 'POST', url = '/graficos', headers = {}, body = {} }) =>
  new Promise((resolve) => {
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
      setHeader() {},
      getHeader() {
        return undefined;
      },
      status(code) {
        this.statusCode = code;
        return this;
      },
      json(payload) {
        resolve({ status: this.statusCode, body: payload });
        return this;
      },
      send(payload) {
        resolve({ status: this.statusCode, body: payload });
        return this;
      },
    };

    aiAgentsRoutes.handle(req, res, (err) => {
      if (err) {
        resolve({ status: err.statusCode || 500, error: err });
        return;
      }
      resolve({ status: 404, body: null });
    });
  });

describe('Agente 15: chartAgent (POST /api/agents/graficos y catálogo chartMetrics)', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    tokenRevocationModel.isRevoked.mockResolvedValue(false);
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

  it('cada métrica del catálogo filtra estrictamente por idEmpresa usando consultas parametrizadas', async () => {
    const metricIds = Object.keys(CHART_METRICS);
    expect(metricIds).toEqual(
      expect.arrayContaining([
        'embudo_por_etapa',
        'postulaciones_por_dia',
        'postulaciones_por_vacante',
        'ajuste_ia_promedio_por_vacante',
        'tiempo_promedio_por_etapa',
        'uso_de_agentes_ia',
      ])
    );

    for (const id of metricIds) {
      db.query.mockResolvedValueOnce({
        rows: [{ etiqueta: 'Dato Empresa 7', valor: 12 }],
      });

      const rows = await CHART_METRICS[id].query({ idEmpresa: 7, dias: 30, idVacante: null });
      expect(rows).toEqual([{ etiqueta: 'Dato Empresa 7', valor: 12 }]);

      const [sql, params] = db.query.mock.calls[db.query.mock.calls.length - 1];
      expect(sql).toContain('id_empresa = ?');
      expect(params).toContain(7);
    }
  });

  it('una métrica inexistente no ejecuta ninguna consulta SQL y devuelve lista de métricas disponibles', async () => {
    const token = makeToken({ id: 2, rol: 'reclutador', idEmpresa: 1 });
    mockAuthUser({ id: 2, rol: 'reclutador', idEmpresa: 1 });

    runAgent.mockResolvedValueOnce({
      agente: 'chartAgent',
      modelo: 'gemini:gemma-4-31b-it',
      proveedor: 'gemini',
      bitacoraId: 201,
      resultado: {
        metrica: 'salarios_privados_todas_empresas',
        parametros: {},
        tipoGrafica: 'bar',
        titulo: 'Salarios',
      },
    });

    const res = await invokeAgentsRoute({
      headers: { authorization: `Bearer ${token}` },
      body: { pregunta: 'Dame los salarios privados de todas las empresas' },
    });

    expect(res.status).toBe(200);
    expect(res.body.data.valido).toBe(false);
    expect(res.body.data.metricasDisponibles.length).toBe(6);
    expect(db.query).not.toHaveBeenCalled();
  });

  it('un intento de inyección SQL en idVacante es rechazado sin ejecutar consultas', async () => {
    const token = makeToken({ id: 2, rol: 'reclutador', idEmpresa: 1 });
    mockAuthUser({ id: 2, rol: 'reclutador', idEmpresa: 1 });

    runAgent.mockResolvedValueOnce({
      agente: 'chartAgent',
      modelo: 'gemini:gemma-4-31b-it',
      proveedor: 'gemini',
      bitacoraId: 202,
      resultado: {
        metrica: 'embudo_por_etapa',
        parametros: { idVacante: '1; DROP TABLE usuarios;--' },
        tipoGrafica: 'bar',
        titulo: 'Embudo',
      },
    });

    const res = await invokeAgentsRoute({
      headers: { authorization: `Bearer ${token}` },
      body: { pregunta: 'Embudo de la vacante 1; DROP TABLE usuarios;--' },
    });

    expect(res.status).toBe(200);
    expect(res.body.data.valido).toBe(false);
    expect(db.query).not.toHaveBeenCalled();
  });

  it('un intento de inyección SQL en la pregunta no altera el SQL parametrizado ejecutado', async () => {
    const token = makeToken({ id: 2, rol: 'reclutador', idEmpresa: 3 });
    mockAuthUser({ id: 2, rol: 'reclutador', idEmpresa: 3 });

    const maliciousQuestion = "embudo por etapa'; DROP TABLE vacantes; --";
    runAgent.mockResolvedValueOnce({
      agente: 'chartAgent',
      modelo: 'gemini:gemma-4-31b-it',
      proveedor: 'gemini',
      bitacoraId: 203,
      resultado: {
        metrica: 'embudo_por_etapa',
        parametros: {},
        tipoGrafica: 'bar',
        titulo: 'Embudo de selección por etapa',
      },
    });

    db.query.mockResolvedValueOnce({
      rows: [
        { etiqueta: 'Postulados', valor: 8 },
        { etiqueta: 'Entrevista', valor: 3 },
      ],
    });

    const res = await invokeAgentsRoute({
      headers: { authorization: `Bearer ${token}` },
      body: { pregunta: maliciousQuestion },
    });

    expect(res.status).toBe(200);
    expect(res.body.data.valido).toBe(true);
    expect(res.body.data.etiquetas).toEqual(['Postulados', 'Entrevista']);
    expect(res.body.data.series[0].datos).toEqual([8, 3]);
    expect(db.query).toHaveBeenCalledTimes(1);

    const [executedSql, executedParams] = db.query.mock.calls[0];
    expect(executedSql).not.toContain('DROP TABLE');
    expect(executedSql).not.toContain(maliciousQuestion);
    expect(executedParams).toEqual([3, 3, null, null]);
  });

  it('candidato recibe 403 Forbidden al intentar usar chartAgent', async () => {
    const token = makeToken({ id: 1, rol: 'candidato', idEmpresa: null });
    mockAuthUser({ id: 1, rol: 'candidato', idEmpresa: null });

    const res = await invokeAgentsRoute({
      headers: { authorization: `Bearer ${token}` },
      body: { pregunta: '¿Cuántas postulaciones hay por etapa?' },
    });

    expect(res.status).toBe(403);
    expect(runAgent).not.toHaveBeenCalled();
    expect(db.query).not.toHaveBeenCalled();
  });

  it('parámetro dias mayor a 365 es rechazado amablemente sin ejecutar SQL', async () => {
    const token = makeToken({ id: 2, rol: 'reclutador', idEmpresa: 1 });
    mockAuthUser({ id: 2, rol: 'reclutador', idEmpresa: 1 });

    runAgent.mockResolvedValueOnce({
      agente: 'chartAgent',
      modelo: 'gemini:gemma-4-31b-it',
      proveedor: 'gemini',
      bitacoraId: 204,
      resultado: {
        metrica: 'postulaciones_por_dia',
        parametros: { dias: 9999 },
        tipoGrafica: 'line',
        titulo: 'Postulaciones históricas',
      },
    });

    const res = await invokeAgentsRoute({
      headers: { authorization: `Bearer ${token}` },
      body: { pregunta: 'Postulaciones de los últimos 9999 días' },
    });

    expect(res.status).toBe(200);
    expect(res.body.data.valido).toBe(false);
    expect(db.query).not.toHaveBeenCalled();
  });
});
