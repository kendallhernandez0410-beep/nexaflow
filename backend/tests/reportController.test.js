jest.mock('../src/models/reportModel');

const reportModel = require('../src/models/reportModel');
const reportController = require('../src/controllers/reportController');

const createMockRes = () => {
  const res = {};
  res.status = jest.fn().mockReturnValue(res);
  res.json = jest.fn().mockReturnValue(res);
  res.send = jest.fn().mockReturnValue(res);
  res.setHeader = jest.fn().mockReturnValue(res);
  return res;
};

describe('reportController (exportación CSV y monitor en vivo de IA)', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('exportCsv debe generar CSV con BOM UTF-8 y escapar comas y comillas', async () => {
    reportModel.getCsvReportRows.mockResolvedValue([
      {
        vacante: 'Desarrollador "Full Stack", Senior',
        area: 'Ingeniería',
        modalidad: 'Híbrido',
        etapa: 'Entrevista',
        total_postulaciones: 4,
        puntaje_promedio_ia: 91.5,
        puntaje_maximo_ia: 96,
        puntaje_minimo_ia: 85,
      },
    ]);

    const req = { user: { id: 2, rol: 'reclutador', idEmpresa: 1 } };
    const res = createMockRes();
    const next = jest.fn();

    await reportController.exportCsv(req, res, next);

    expect(reportModel.getCsvReportRows).toHaveBeenCalledWith({ idEmpresa: 1 });

    expect(res.setHeader).toHaveBeenCalledWith('Content-Type', 'text/csv; charset=utf-8');
    expect(res.setHeader).toHaveBeenCalledWith(
      'Content-Disposition',
      'attachment; filename="reporte_nexaflow.csv"'
    );
    expect(res.status).toHaveBeenCalledWith(200);
    const csv = res.send.mock.calls[0][0];
    expect(csv.startsWith('\uFEFFVacante,Area,Modalidad,Etapa')).toBe(true);
    expect(csv).toContain('"Desarrollador ""Full Stack"", Senior"');
    expect(next).not.toHaveBeenCalled();
  });

  it('getAiMonitor debe devolver métricas agregadas y ejecuciones recientes', async () => {
    const mockData = {
      resumen: { total_ejecuciones: 12, agentes_activos: 6, proveedores_activos: 3 },
      porAgente: [{ nombre_agente: 'cvAnalyzerAgent', total: 5 }],
      porProveedor: [{ proveedor: 'gemini', modelo_usado: 'gemini:gemma-4-31b-it', total: 7 }],
      recientes: [],
    };
    reportModel.getAiMonitorMetrics.mockResolvedValue(mockData);

    const req = { user: { id: 3, rol: 'admin', idEmpresa: null } };
    const res = createMockRes();
    const next = jest.fn();

    await reportController.getAiMonitor(req, res, next);

    expect(reportModel.getAiMonitorMetrics).toHaveBeenCalledWith({
      idEmpresa: null,
      isAdmin: true,
    });

    expect(res.status).toHaveBeenCalledWith(200);
    expect(res.json).toHaveBeenCalledWith({ ok: true, data: mockData });
    expect(next).not.toHaveBeenCalled();
  });

  it('getAiMonitor debe delegar errores inesperados a next(error)', async () => {
    const dbErr = new Error('DB timeout');
    reportModel.getAiMonitorMetrics.mockRejectedValue(dbErr);

    const next = jest.fn();
    await reportController.getAiMonitor(
      { user: { id: 3, rol: 'admin', idEmpresa: null } },
      createMockRes(),
      next
    );

    expect(next).toHaveBeenCalledWith(dbErr);
  });
});
