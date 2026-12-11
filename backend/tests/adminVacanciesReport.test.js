const { EventEmitter } = require('events');

jest.mock('../src/config/db', () => ({
  query: jest.fn(),
}));

jest.mock('../src/middlewares/authMiddleware', () =>
  jest.fn((req, _res, next) => {
    req.user = req.mockUser || { id: 1, rol: 'admin', idEmpresa: null };
    next();
  })
);

const db = require('../src/config/db');
const reportModel = require('../src/models/reportModel');
const adminReportService = require('../src/services/adminVacanciesReportService');
const reportRoutes = require('../src/routes/reportRoutes');

const invokeRouter = (router, { method = 'GET', url = '/', user = null } = {}) =>
  new Promise((resolve) => {
    const req = new EventEmitter();
    req.method = method;
    req.url = url;
    req.originalUrl = url;
    req.headers = {};
    req.body = {};
    req.query = {};
    req.params = {};
    req.mockUser = user;

    const res = {
      statusCode: 200,
      headers: {},
      body: null,
      setHeader(k, v) {
        this.headers[k.toLowerCase()] = v;
        return this;
      },
      status(code) {
        this.statusCode = code;
        return this;
      },
      json(payload) {
        this.body = payload;
        resolve(this);
        return this;
      },
      send(payload) {
        this.body = payload;
        resolve(this);
        return this;
      },
    };

    router.handle(req, res, (err) => {
      if (err) {
        res.statusCode = err.statusCode || 500;
        res.body = { ok: false, error: { code: err.code || 'INTERNAL_ERROR', message: err.message } };
      }
      resolve(res);
    });
  });

describe('Reporte Admin 24h de Vacantes y Postulaciones', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    reportRoutes.resetRefreshCooldowns();
  });

  describe('Permisos RBAC y rate limit de 10 minutos (API)', () => {
    it('rechaza con 403 a reclutador y candidato en GET y POST /actualizar', async () => {
      const recruiterGet = await invokeRouter(reportRoutes, {
        method: 'GET',
        url: '/vacantes-postulaciones',
        user: { id: 10, rol: 'reclutador', idEmpresa: 1 },
      });
      expect(recruiterGet.statusCode).toBe(403);

      const candidateGet = await invokeRouter(reportRoutes, {
        method: 'GET',
        url: '/vacantes-postulaciones',
        user: { id: 20, rol: 'candidato', idEmpresa: null },
      });
      expect(candidateGet.statusCode).toBe(403);

      const recruiterPost = await invokeRouter(reportRoutes, {
        method: 'POST',
        url: '/vacantes-postulaciones/actualizar',
        user: { id: 10, rol: 'reclutador', idEmpresa: 1 },
      });
      expect(recruiterPost.statusCode).toBe(403);
    });

    it('permite a admin global obtener el reporte (200) con alcance global', async () => {
      const freshIso = new Date().toISOString();
      jest.spyOn(reportModel, 'getLatestVacanciesApplicationsReport').mockResolvedValueOnce({
        id: 1,
        idEmpresa: null,
        fechaCorte: '2026-12-11',
        generadoEn: freshIso,
        datos: {
          kpis: {
            vacantesDisponibles: 12,
            postulacionesTotales: 8,
            postulacionesUltimas24h: 2,
            postulacionesUltimos7d: 6,
            promedioPostulacionesPorVacante: 0.67,
            vacantesSinPostulaciones: 4,
          },
          porEtapa: [
            { etapa: 'Postulados', total: 2 },
            { etapa: 'Preselección', total: 2 },
            { etapa: 'Entrevista', total: 2 },
            { etapa: 'Oferta', total: 2 },
          ],
          topVacantes: [],
          porDia: [],
        },
      });

      const res = await invokeRouter(reportRoutes, {
        method: 'GET',
        url: '/vacantes-postulaciones',
        user: { id: 1, rol: 'admin', idEmpresa: null },
      });

      expect(res.statusCode).toBe(200);
      expect(res.body.ok).toBe(true);
      expect(res.body.data.alcance).toBe('global');
      expect(res.body.data.kpis.vacantesDisponibles).toBe(12);
      expect(reportModel.getLatestVacanciesApplicationsReport).toHaveBeenCalledWith(null);
      jest.restoreAllMocks();
    });

    it('responde 429 si el mismo admin intenta actualizar más de una vez en 10 minutos', async () => {
      const spy = jest
        .spyOn(adminReportService, 'getOrRefreshVacanciesReport')
        .mockResolvedValue({
          generadoEn: new Date().toISOString(),
          proximaActualizacion: new Date(Date.now() + 86400000).toISOString(),
          alcance: 'global',
          kpis: {
            vacantesDisponibles: 4,
            postulacionesTotales: 10,
            postulacionesUltimas24h: 1,
            postulacionesUltimos7d: 5,
            promedioPostulacionesPorVacante: 2.5,
            vacantesSinPostulaciones: 1,
          },
          porEtapa: [],
          topVacantes: [],
          porDia: [],
        });

      const first = await invokeRouter(reportRoutes, {
        method: 'POST',
        url: '/vacantes-postulaciones/actualizar',
        user: { id: 99, rol: 'admin', idEmpresa: null },
      });
      expect(first.statusCode).toBe(200);

      const second = await invokeRouter(reportRoutes, {
        method: 'POST',
        url: '/vacantes-postulaciones/actualizar',
        user: { id: 99, rol: 'admin', idEmpresa: null },
      });
      expect(second.statusCode).toBe(429);
      expect(second.body.error.code).toBe('REPORT_REFRESH_COOLDOWN');
      expect(spy).toHaveBeenCalledTimes(1);
      spy.mockRestore();
    });
  });

  describe('Cálculo parametrizado y aislamiento multi-empresa (reportModel)', () => {
    it('calcula conteos exactos, incluye todas las etapas (incluso con 0) y 30 días continuos', async () => {
      const todayKey = new Date().toISOString().slice(0, 10);
      db.query
        .mockResolvedValueOnce({ rows: [{ vacantes_disponibles: 4, vacantes_sin_postulaciones: 1 }] })
        .mockResolvedValueOnce({
          rows: [{ postulaciones_totales: 10, postulaciones_24h: 3, postulaciones_7d: 7 }],
        })
        .mockResolvedValueOnce({
          rows: [
            { etapa: 'Postulados', total: 6 },
            { etapa: 'Oferta', total: 4 },
          ],
        })
        .mockResolvedValueOnce({
          rows: [
            {
              id_vacante: 1,
              titulo: 'Backend Senior',
              area: 'Ingeniería',
              modalidad: 'Remoto',
              ubicacion: 'San José',
              dias_publicada: 12,
              total_postulaciones: 6,
              ajuste_ia_promedio: 91.5,
            },
          ],
        })
        .mockResolvedValueOnce({
          rows: [{ fecha: todayKey, total: 3 }],
        });

      const snapshot = await reportModel.getVacanciesApplicationsSnapshot(1);

      // Verifica aislamiento por empresa A (idEmpresa = 1) en todas las consultas SQL
      expect(db.query).toHaveBeenCalledTimes(5);
      for (const call of db.query.mock.calls) {
        expect(call[0]).toContain('v.id_empresa = ?');
        expect(call[1]).toEqual([1]);
      }

      expect(snapshot.kpis).toEqual({
        vacantesDisponibles: 4,
        postulacionesTotales: 10,
        postulacionesUltimas24h: 3,
        postulacionesUltimos7d: 7,
        promedioPostulacionesPorVacante: 2.5,
        vacantesSinPostulaciones: 1,
      });

      // Todas las 4 etapas presentes, incluso las que tienen 0
      expect(snapshot.porEtapa).toEqual([
        { etapa: 'Postulados', total: 6 },
        { etapa: 'Preselección', total: 0 },
        { etapa: 'Entrevista', total: 0 },
        { etapa: 'Oferta', total: 4 },
      ]);

      expect(snapshot.topVacantes).toHaveLength(1);
      expect(snapshot.topVacantes[0]).toMatchObject({
        idVacante: 1,
        titulo: 'Backend Senior',
        postulaciones: 6,
        diasPublicada: 12,
        ajusteIaPromedio: 91.5,
      });

      // 30 días continuos con 0 en días sin datos
      expect(snapshot.porDia).toHaveLength(30);
      const todayEntry = snapshot.porDia.find((d) => d.fecha === todayKey);
      expect(todayEntry.total).toBe(3);
      expect(snapshot.porDia.filter((d) => d.total === 0).length).toBe(29);
    });

    it('admin global (idEmpresa = null) consulta todas las empresas sin filtro id_empresa', async () => {
      db.query
        .mockResolvedValueOnce({ rows: [{ vacantes_disponibles: 12, vacantes_sin_postulaciones: 4 }] })
        .mockResolvedValueOnce({
          rows: [{ postulaciones_totales: 25, postulaciones_24h: 4, postulaciones_7d: 15 }],
        })
        .mockResolvedValueOnce({ rows: [] })
        .mockResolvedValueOnce({ rows: [] })
        .mockResolvedValueOnce({ rows: [] });

      const snapshot = await reportModel.getVacanciesApplicationsSnapshot(null);

      expect(snapshot.kpis.vacantesDisponibles).toBe(12);
      for (const call of db.query.mock.calls) {
        expect(call[0]).not.toContain('v.id_empresa = ?');
        expect(call[1]).toEqual([]);
      }
    });
  });

  describe('Ciclo de 24 horas, idempotencia diaria y respaldo ante fallos', () => {
    const sampleSnapshot = {
      kpis: {
        vacantesDisponibles: 5,
        postulacionesTotales: 10,
        postulacionesUltimas24h: 2,
        postulacionesUltimos7d: 8,
        promedioPostulacionesPorVacante: 2,
        vacantesSinPostulaciones: 1,
      },
      porEtapa: [
        { etapa: 'Postulados', total: 4 },
        { etapa: 'Preselección', total: 3 },
        { etapa: 'Entrevista', total: 2 },
        { etapa: 'Oferta', total: 1 },
      ],
      topVacantes: [],
      porDia: [],
    };

    it('NO regenera si el último reporte guardado tiene menos de 24 horas', async () => {
      const now = new Date('2026-12-11T18:00:00.000Z');
      const fiveHoursAgo = new Date(now.getTime() - 5 * 60 * 60 * 1000).toISOString();

      const getLatestSpy = jest
        .spyOn(reportModel, 'getLatestVacanciesApplicationsReport')
        .mockResolvedValueOnce({
          id: 7,
          idEmpresa: 1,
          fechaCorte: '2026-12-11',
          generadoEn: fiveHoursAgo,
          datos: sampleSnapshot,
        });
      const snapshotSpy = jest.spyOn(reportModel, 'getVacanciesApplicationsSnapshot');

      const result = await adminReportService.getOrRefreshVacanciesReport(1, { now });

      expect(result.alcance).toBe('empresa');
      expect(result.generadoEn).toBe(fiveHoursAgo);
      expect(snapshotSpy).not.toHaveBeenCalled();

      getLatestSpy.mockRestore();
      snapshotSpy.mockRestore();
    });

    it('SÍ regenera si el último reporte guardado tiene más de 24 horas', async () => {
      const now = new Date('2026-12-11T18:00:00.000Z');
      const staleIso = new Date(now.getTime() - 25 * 60 * 60 * 1000).toISOString();

      const getLatestSpy = jest
        .spyOn(reportModel, 'getLatestVacanciesApplicationsReport')
        .mockResolvedValueOnce({
          id: 7,
          idEmpresa: null,
          fechaCorte: '2026-12-10',
          generadoEn: staleIso,
          datos: sampleSnapshot,
        });
      const snapshotSpy = jest
        .spyOn(reportModel, 'getVacanciesApplicationsSnapshot')
        .mockResolvedValueOnce(sampleSnapshot);
      const upsertSpy = jest
        .spyOn(reportModel, 'upsertVacanciesApplicationsReport')
        .mockResolvedValueOnce({
          id: 8,
          idEmpresa: null,
          fechaCorte: '2026-12-11',
          generadoEn: now.toISOString(),
          datos: sampleSnapshot,
        });
      db.query.mockResolvedValue({ rows: [{ acquired: 1 }] });

      const result = await adminReportService.getOrRefreshVacanciesReport(null, { now });

      expect(snapshotSpy).toHaveBeenCalledTimes(1);
      expect(upsertSpy).toHaveBeenCalledTimes(1);
      expect(result.generadoEn).toBe(now.toISOString());

      getLatestSpy.mockRestore();
      snapshotSpy.mockRestore();
      upsertSpy.mockRestore();
    });

    it('si la regeneración falla, devuelve el último reporte guardado con aviso en lugar de error', async () => {
      const now = new Date('2026-12-11T18:00:00.000Z');
      const staleIso = new Date(now.getTime() - 26 * 60 * 60 * 1000).toISOString();

      const getLatestSpy = jest
        .spyOn(reportModel, 'getLatestVacanciesApplicationsReport')
        .mockResolvedValueOnce({
          id: 7,
          idEmpresa: null,
          fechaCorte: '2026-12-10',
          generadoEn: staleIso,
          datos: sampleSnapshot,
        });
      const snapshotSpy = jest
        .spyOn(reportModel, 'getVacanciesApplicationsSnapshot')
        .mockRejectedValueOnce(new Error('DB timeout'));
      db.query.mockResolvedValue({ rows: [{ acquired: 1 }] });

      const result = await adminReportService.getOrRefreshVacanciesReport(null, { now });

      expect(result.generadoEn).toBe(staleIso);
      expect(result.desactualizado).toBe(true);
      expect(result.aviso).toContain('datos de 2026-12-10');

      getLatestSpy.mockRestore();
      snapshotSpy.mockRestore();
    });

    it('ejecutar la tarea diaria dos veces el mismo día usa upsert idempotente sin duplicar filas', async () => {
      const storedRows = new Map();
      const now1 = new Date('2026-12-11T06:05:00.000Z'); // 00:05 CR
      const now2 = new Date('2026-12-11T12:00:00.000Z'); // 06:00 CR (mismo día CR)

      const listSpy = jest.spyOn(reportModel, 'listCompanyIds').mockResolvedValue([1, 2]);
      const snapshotSpy = jest
        .spyOn(reportModel, 'getVacanciesApplicationsSnapshot')
        .mockResolvedValue(sampleSnapshot);
      const upsertSpy = jest
        .spyOn(reportModel, 'upsertVacanciesApplicationsReport')
        .mockImplementation(async ({ idEmpresa, fechaCorte, generadoEn, datos }) => {
          const uniqueKey = `${idEmpresa ?? 'global'}:${fechaCorte}`;
          const row = {
            id: storedRows.size + 1,
            idEmpresa,
            fechaCorte,
            generadoEn: generadoEn.toISOString(),
            datos,
          };
          storedRows.set(uniqueKey, row);
          return row;
        });
      db.query.mockResolvedValue({ rows: [{ acquired: 1 }] });

      await adminReportService.runDailyReportJob({ now: now1 });
      await adminReportService.runDailyReportJob({ now: now2 });

      // 3 alcances (global + empresa 1 + empresa 2), nunca 6 filas duplicadas
      expect(storedRows.size).toBe(3);
      expect(Array.from(storedRows.keys()).sort()).toEqual([
        '1:2026-12-11',
        '2:2026-12-11',
        'global:2026-12-11',
      ]);

      listSpy.mockRestore();
      snapshotSpy.mockRestore();
      upsertSpy.mockRestore();
    });
  });
});
