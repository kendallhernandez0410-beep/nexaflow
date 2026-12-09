jest.mock('../src/models/jobModel');
jest.mock('../src/models/atsModel');
jest.mock('../src/services/agents/cvAnalyzerAgent');
jest.mock('../src/services/externalApisService', () => {
  const actual = jest.requireActual('../src/services/externalApisService');
  return {
    ...actual,
    dispatchN8nEventAsync: jest.fn(),
  };
});

const axios = require('axios');
const env = require('../src/config/env');
const jobModel = require('../src/models/jobModel');
const atsModel = require('../src/models/atsModel');
const { runCvAnalyzerAgent } = require('../src/services/agents/cvAnalyzerAgent');
const externalApisService = require('../src/services/externalApisService');
const applicationController = require('../src/controllers/applicationController');
const atsController = require('../src/controllers/atsController');

const createMockRes = () => {
  const res = {};
  res.status = jest.fn().mockReturnValue(res);
  res.json = jest.fn().mockReturnValue(res);
  return res;
};

describe('Disparo automático n8n en createApplication (WF-01 cv_processing)', () => {
  const originalBaseUrl = env.n8n.baseUrl;

  beforeEach(() => {
    jest.clearAllMocks();
    jobModel.findJobById.mockResolvedValue({
      id: 1,
      titulo: 'Full Stack Senior',
      descripcion: 'React y Node.js',
      area: 'Ingeniería',
      modalidad: 'Híbrido',
    });
    jobModel.findCandidateByUserId.mockResolvedValue({
      id_candidato: 10,
      nombre: 'Laura Solís',
      correo: 'laura.solis@correo.cr',
      resumen: 'Ingeniera con 6 años en React, TypeScript y Node.js.',
      url_cv_pdf: '/uploads/cv/CV_Laura_Solis_Mendez.pdf',
    });
    runCvAnalyzerAgent.mockResolvedValue({
      resultado: { porcentajeCompatibilidad: 92, resumenEjecutivo: 'Excelente perfil' },
    });
    jobModel.upsertApplication.mockResolvedValue({ id: 55, etapa_actual: 'Postulados' });
  });

  afterEach(() => {
    env.n8n.baseUrl = originalBaseUrl;
  });

  it('crear postulación dispara una vez el evento cv_processing con el payload de WF-01', async () => {
    const req = {
      user: { id: 1, correo: 'laura.solis@correo.cr' },
      body: { id_vacante: 1 },
    };
    const res = createMockRes();
    const next = jest.fn();

    await applicationController.createApplication(req, res, next);

    expect(res.status).toHaveBeenCalledWith(201);
    expect(next).not.toHaveBeenCalled();
    expect(externalApisService.dispatchN8nEventAsync).toHaveBeenCalledTimes(1);
    expect(externalApisService.dispatchN8nEventAsync).toHaveBeenCalledWith(
      'cv_processing',
      expect.objectContaining({
        id_postulacion: 55,
        titulo_vacante: 'Full Stack Senior',
        correo_candidato: 'laura.solis@correo.cr',
      })
    );
  });

  it('si el envío a n8n lanza error en fire-and-forget, la respuesta HTTP 201 sigue siendo exitosa', async () => {
    const warnSpy = jest.spyOn(console, 'warn').mockImplementation(() => {});
    const realExternal = jest.requireActual('../src/services/externalApisService');
    const postSpy = jest.spyOn(axios, 'post').mockRejectedValueOnce(new Error('n8n ECONNREFUSED'));
    env.n8n.baseUrl = 'https://n8n.nexaflow.cr/webhook';

    externalApisService.dispatchN8nEventAsync.mockImplementationOnce((evento, payload) =>
      realExternal.dispatchN8nEventAsync(evento, payload)
    );

    const req = {
      user: { id: 1, correo: 'laura.solis@correo.cr' },
      body: { id_vacante: 1 },
    };
    const res = createMockRes();
    const next = jest.fn();

    await applicationController.createApplication(req, res, next);
    await new Promise((r) => setImmediate(r));

    expect(res.status).toHaveBeenCalledWith(201);
    expect(next).not.toHaveBeenCalled();
    expect(warnSpy).toHaveBeenCalled();

    postSpy.mockRestore();
    warnSpy.mockRestore();
  });

  it('sin N8N_WEBHOOK_BASE_URL configurada no realiza ninguna llamada HTTP a n8n', () => {
    const realExternal = jest.requireActual('../src/services/externalApisService');
    const postSpy = jest.spyOn(axios, 'post');
    env.n8n.baseUrl = '';

    const ret = realExternal.dispatchN8nEventAsync('cv_processing', { id_postulacion: 55 });

    expect(ret).toBeNull();
    expect(postSpy).not.toHaveBeenCalled();
    postSpy.mockRestore();
  });
});

describe('Disparo automático n8n en updateApplicationStage (WF-02 kanban_update)', () => {
  const originalBaseUrl = env.n8n.baseUrl;

  beforeEach(() => {
    jest.clearAllMocks();
    atsModel.updateApplicationStage.mockResolvedValue({
      id: 77,
      etapa: 'Entrevista',
      puesto: 'Full Stack Senior',
      nombre_candidato: 'Laura Solís',
      correo_candidato: 'laura.solis@correo.cr',
      fecha_entrevista: '2026-12-10 10:00',
      enlace_sala: 'https://meet.google.com/nexaflow-cr-1',
    });
  });

  afterEach(() => {
    env.n8n.baseUrl = originalBaseUrl;
  });

  it('cambiar etapa en Kanban dispara una vez kanban_update con el payload de WF-02', async () => {
    const req = {
      user: { id: 2, rol: 'reclutador', idEmpresa: 1 },
      params: { id: '77' },
      body: { etapa: 'Entrevista' },
    };
    const res = createMockRes();
    const next = jest.fn();

    await atsController.updateApplicationStage(req, res, next);

    expect(res.status).toHaveBeenCalledWith(200);
    expect(next).not.toHaveBeenCalled();
    expect(externalApisService.dispatchN8nEventAsync).toHaveBeenCalledTimes(1);
    expect(externalApisService.dispatchN8nEventAsync).toHaveBeenCalledWith(
      'kanban_update',
      expect.objectContaining({
        id_postulacion: 77,
        nueva_etapa: 'Entrevista',
        puesto: 'Full Stack Senior',
        correo_candidato: 'laura.solis@correo.cr',
      })
    );
  });

  it('si el envío a n8n falla durante cambio de etapa, la respuesta HTTP 200 sigue siendo exitosa', async () => {
    const warnSpy = jest.spyOn(console, 'warn').mockImplementation(() => {});
    const realExternal = jest.requireActual('../src/services/externalApisService');
    const postSpy = jest.spyOn(axios, 'post').mockRejectedValueOnce(new Error('timeout of 5000ms exceeded'));
    env.n8n.baseUrl = 'https://n8n.nexaflow.cr/webhook';

    externalApisService.dispatchN8nEventAsync.mockImplementationOnce((evento, payload) =>
      realExternal.dispatchN8nEventAsync(evento, payload)
    );

    const req = {
      user: { id: 2, rol: 'reclutador', idEmpresa: 1 },
      params: { id: '77' },
      body: { etapa: 'Entrevista' },
    };
    const res = createMockRes();
    const next = jest.fn();

    await atsController.updateApplicationStage(req, res, next);
    await new Promise((r) => setImmediate(r));

    expect(res.status).toHaveBeenCalledWith(200);
    expect(next).not.toHaveBeenCalled();
    expect(warnSpy).toHaveBeenCalled();

    postSpy.mockRestore();
    warnSpy.mockRestore();
  });
});
