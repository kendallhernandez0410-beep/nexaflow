const reportModel = require('../models/reportModel');
const adminVacanciesReportService = require('../services/adminVacanciesReportService');
const { requireStaffCompany } = require('../utils/tenantScope');

const escapeCsvCell = (value) => {
  if (value === null || value === undefined) return '';
  const str = String(value);
  if (/[",\r\n]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
};

const reportController = {
  /**
   * GET /api/reportes/exportar-csv
   * Exporta el resumen real de postulaciones por etapa, vacante y puntaje promedio IA desde MySQL.
   */
  async exportCsv(req, res, next) {
    try {
      const idEmpresa = requireStaffCompany(req, { allowGlobalAdmin: true });
      const rows = await reportModel.getCsvReportRows({ idEmpresa });

      const headers = [
        'Vacante',
        'Area',
        'Modalidad',
        'Etapa',
        'Total Postulaciones',
        'Puntaje Promedio IA',
        'Puntaje Maximo IA',
        'Puntaje Minimo IA',
      ];

      const lines = [
        headers.join(','),
        ...rows.map((r) =>
          [
            r.vacante,
            r.area,
            r.modalidad,
            r.etapa,
            r.total_postulaciones,
            r.puntaje_promedio_ia ?? '',
            r.puntaje_maximo_ia ?? '',
            r.puntaje_minimo_ia ?? '',
          ]
            .map(escapeCsvCell)
            .join(',')
        ),
      ];

      // BOM UTF-8 para compatibilidad inmediata con Excel en español
      const csvContent = `\uFEFF${lines.join('\r\n')}\r\n`;

      res.setHeader('Content-Type', 'text/csv; charset=utf-8');
      res.setHeader('Content-Disposition', 'attachment; filename="reporte_nexaflow.csv"');
      return res.status(200).send(csvContent);
    } catch (error) {
      return next(error);
    }
  },

  /**
   * GET /api/reportes/ia-monitor
   * Métricas en vivo y bitácora reciente de los 10 agentes de IA y failover multi-proveedor.
   */
  async getAiMonitor(req, res, next) {
    try {
      const idEmpresa = requireStaffCompany(req, { allowGlobalAdmin: true });
      const data = await reportModel.getAiMonitorMetrics({ idEmpresa });
      return res.status(200).json({
        ok: true,
        data,
      });
    } catch (error) {
      return next(error);
    }
  },

  /**
   * GET /api/reportes/vacantes-postulaciones (solo admin)
   * Devuelve el snapshot diario más reciente (regenerándolo si superó 24h o no existe).
   */
  async getVacanciesApplicationsReport(req, res, next) {
    try {
      const idEmpresa = requireStaffCompany(req, { allowGlobalAdmin: true });
      const data = await adminVacanciesReportService.getOrRefreshVacanciesReport(idEmpresa, {
        forceRefresh: false,
      });
      return res.status(200).json({
        ok: true,
        data,
      });
    } catch (error) {
      return next(error);
    }
  },

  /**
   * POST /api/reportes/vacantes-postulaciones/actualizar (solo admin, máx 1 vez cada 10 min)
   * Fuerza la regeneración inmediata del reporte para el alcance del admin.
   */
  async refreshVacanciesApplicationsReport(req, res, next) {
    try {
      const idEmpresa = requireStaffCompany(req, { allowGlobalAdmin: true });
      const data = await adminVacanciesReportService.getOrRefreshVacanciesReport(idEmpresa, {
        forceRefresh: true,
      });
      return res.status(200).json({
        ok: true,
        data,
      });
    } catch (error) {
      return next(error);
    }
  },

  /**
   * GET /api/reportes/analitica-ia (solo admin)
   * Analítica detallada de consumo de IA (ejecuciones, tokens estimados, proveedores, tendencia 14d).
   */
  async getAiConsumptionAnalytics(req, res, next) {
    try {
      const idEmpresa = requireStaffCompany(req, { allowGlobalAdmin: true });
      const data = await reportModel.getAiConsumptionAnalytics({ idEmpresa });
      return res.status(200).json({
        ok: true,
        data,
      });
    } catch (error) {
      return next(error);
    }
  },
};

module.exports = reportController;
