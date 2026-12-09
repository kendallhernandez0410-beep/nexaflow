jest.mock('../src/config/db');
jest.mock('../src/models/reportModel');
jest.mock('../src/services/agents');

const db = require('../src/config/db');
const reportModel = require('../src/models/reportModel');
const agents = require('../src/services/agents');
const aiAgentsController = require('../src/controllers/aiAgentsController');
const reportController = require('../src/controllers/reportController');
const driveRagService = require('../src/services/driveRagService');

const createMockRes = () => {
  const res = {};
  res.status = jest.fn().mockReturnValue(res);
  res.json = jest.fn().mockReturnValue(res);
  return res;
};

describe('Aislamiento multi-empresa en IA, Reportes y RAG', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('POST /api/ai/analizar-candidato/:id_postulacion devuelve 403 si reclutador intenta analizar postulación de otra empresa', async () => {
    db.query.mockResolvedValueOnce({ rows: [] });

    const req = {
      user: { id: 2, rol: 'reclutador', idEmpresa: 1 },
      params: { id_postulacion: '99' },
    };
    const next = jest.fn();

    await aiAgentsController.analyzeCandidateApplication(req, createMockRes(), next);

    expect(db.query).toHaveBeenCalledWith(
      expect.stringContaining('AND v.id_empresa = ?'),
      [99, 1]
    );
    expect(next).toHaveBeenCalledWith(
      expect.objectContaining({
        statusCode: 403,
        code: 'FORBIDDEN_COMPANY_APPLICATION',
      })
    );
  });

  it('GET /api/ai/reporte-ia-publicaciones filtra por idEmpresa para reclutador y admin con empresa, y es global solo para admin sin empresa', async () => {
    reportModel.getAiActivityAndVacanciesStats.mockResolvedValue({
      bitacoraIa: { total_ejecuciones: 5, por_agente: [], por_modelo: [], ultimas_10: [] },
      vacantes: { total: 2, activas: 2, pausadas: 0, cerradas: 0 },
    });
    agents.runAiActivityReporterAgent.mockResolvedValue({
      modelo: 'openrouter:openrouter/free',
      bitacoraId: 12,
      resultado: { titulo_informe: 'Informe' },
    });

    const nextRec = jest.fn();
    await aiAgentsController.getAiActivityReport(
      { user: { id: 2, rol: 'reclutador', idEmpresa: 1 } },
      createMockRes(),
      nextRec
    );
    expect(reportModel.getAiActivityAndVacanciesStats).toHaveBeenCalledWith({ idEmpresa: 1 });
    expect(nextRec).not.toHaveBeenCalled();

    const nextCompanyAdmin = jest.fn();
    await aiAgentsController.getAiActivityReport(
      { user: { id: 3, rol: 'admin', idEmpresa: 2 } },
      createMockRes(),
      nextCompanyAdmin
    );
    expect(reportModel.getAiActivityAndVacanciesStats).toHaveBeenCalledWith({ idEmpresa: 2 });
    expect(nextCompanyAdmin).not.toHaveBeenCalled();

    const nextGlobalAdmin = jest.fn();
    await aiAgentsController.getAiActivityReport(
      { user: { id: 4, rol: 'admin', idEmpresa: null } },
      createMockRes(),
      nextGlobalAdmin
    );
    expect(reportModel.getAiActivityAndVacanciesStats).toHaveBeenCalledWith({ idEmpresa: null });
    expect(nextGlobalAdmin).not.toHaveBeenCalled();

    const nextRecNoCompany = jest.fn();
    await aiAgentsController.getAiActivityReport(
      { user: { id: 5, rol: 'reclutador', idEmpresa: null } },
      createMockRes(),
      nextRecNoCompany
    );
    expect(nextRecNoCompany).toHaveBeenCalledWith(
      expect.objectContaining({ statusCode: 403, code: 'COMPANY_SCOPE_REQUIRED' })
    );
  });

  it('GET /api/reportes/ia-monitor: admin con empresa ve solo su empresa; admin sin empresa ve global; reclutador sin empresa recibe 403', async () => {
    reportModel.getAiMonitorMetrics.mockResolvedValue({
      resumen: { total_ejecuciones: 3, agentes_activos: 2, proveedores_activos: 1 },
      porAgente: [],
      porProveedor: [],
      recientes: [],
    });

    const nextCompanyAdmin = jest.fn();
    await reportController.getAiMonitor(
      { user: { id: 3, rol: 'admin', idEmpresa: 1 } },
      createMockRes(),
      nextCompanyAdmin
    );
    expect(reportModel.getAiMonitorMetrics).toHaveBeenCalledWith({ idEmpresa: 1 });
    expect(nextCompanyAdmin).not.toHaveBeenCalled();

    const nextGlobalAdmin = jest.fn();
    await reportController.getAiMonitor(
      { user: { id: 4, rol: 'admin', idEmpresa: null } },
      createMockRes(),
      nextGlobalAdmin
    );
    expect(reportModel.getAiMonitorMetrics).toHaveBeenCalledWith({ idEmpresa: null });
    expect(nextGlobalAdmin).not.toHaveBeenCalled();

    const nextRecNoCompany = jest.fn();
    await reportController.getAiMonitor(
      { user: { id: 5, rol: 'reclutador', idEmpresa: null } },
      createMockRes(),
      nextRecNoCompany
    );
    expect(nextRecNoCompany).toHaveBeenCalledWith(
      expect.objectContaining({ statusCode: 403, code: 'COMPANY_SCOPE_REQUIRED' })
    );
  });

  it('buscarContextoRAG filtra estrictamente por (id_empresa = ? OR id_empresa IS NULL) cuando se indica empresa', async () => {
    db.query.mockResolvedValueOnce({
      rows: [
        {
          id_fragmento: 1,
          id_empresa: 1,
          drive_file_id: 'doc-emp-1',
          nombre_documento: 'Manual Privado Empresa 1',
          categoria: 'politicas_empresa',
          numero_chunk: 1,
          contenido: 'Política interna Empresa 1.',
        },
      ],
    });

    const res = await driveRagService.buscarContextoRAG(
      'política interna',
      'politicas_empresa',
      4,
      1
    );

    expect(db.query).toHaveBeenCalledWith(
      expect.stringContaining('(id_empresa = ? OR id_empresa IS NULL)'),
      ['política interna', 1, 'politicas_empresa', 'política interna']
    );
    expect(res.fuentes).toEqual(['Manual Privado Empresa 1']);
  });
});
