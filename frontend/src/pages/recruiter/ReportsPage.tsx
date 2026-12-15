import React, { useCallback, useEffect, useState } from 'react';
import { BarChart3, Sparkles, Download, FileText, Cpu, RefreshCw, Activity } from 'lucide-react';
import axiosClient from '../../api/axiosClient';
import { useAppData } from '../../context/AppDataContext';
import { useToast } from '../../context/ToastContext';
import LoadingSpinner from '../../components/LoadingSpinner';
import { KanbanStage } from '../../types';

const STAGES: KanbanStage[] = ['Postulados', 'Preselección', 'Entrevista', 'Oferta'];

interface AiMonitorData {
  resumen: {
    total_ejecuciones: number;
    agentes_activos: number;
    proveedores_activos: number;
  };
  porAgente: Array<{
    nombre_agente: string;
    total: number;
    ultima_ejecucion: string;
  }>;
  porProveedor: Array<{
    proveedor: string;
    modelo_usado: string;
    total: number;
  }>;
  recientes: Array<{
    id_log: number;
    nombre_agente: string;
    modelo_usado: string;
    usuario: string;
    entrada_resumen: string | null;
    fecha_ejecucion: string;
  }>;
}

interface AiActivityReportPayload {
  estadisticas_crudas: {
    bitacoraIa: {
      total_ejecuciones: number;
      por_agente: Array<{ nombre_agente: string; modelo_usado: string; total: number }>;
      por_modelo: Array<{ proveedor: string; modelo_usado: string; total: number }>;
    };
    vacantes: {
      total: number;
      activas: number;
      pausadas: number;
      cerradas: number;
    };
  };
  informe_ia: {
    titulo_informe?: string;
    resumen_ejecutivo?: string;
    agente_estrella?: string;
    analisis_publicaciones?: string;
    hallazgos_clave?: string[];
    recomendaciones_optimizacion?: string[];
  };
  modelo_usado?: string | null;
}

const ReportsPage: React.FC = () => {
  const { candidates, jobs } = useAppData();
  const toast = useToast();

  const [loading, setLoading] = useState(false);
  const [narrative, setNarrative] = useState<string>('');
  const [aiMonitor, setAiMonitor] = useState<AiMonitorData | null>(null);
  const [loadingMonitor, setLoadingMonitor] = useState(false);
  const [activityReport, setActivityReport] = useState<AiActivityReportPayload | null>(null);
  const [loadingActivityReport, setLoadingActivityReport] = useState(false);

  const metrics = STAGES.map((stage) => ({
    etapa_kanban: stage,
    total: candidates.filter((c) => c.etapa === stage).length,
  }));

  const maxCount = Math.max(1, ...metrics.map((m) => m.total));

  const fetchAiMonitor = useCallback(async () => {
    setLoadingMonitor(true);
    try {
      const { data } = await axiosClient.get('/reportes/ia-monitor');
      if (data?.ok && data.data) {
        setAiMonitor(data.data as AiMonitorData);
      }
    } catch {
      // Silenciar si la API no está disponible
    } finally {
      setLoadingMonitor(false);
    }
  }, []);

  useEffect(() => {
    fetchAiMonitor();
  }, [fetchAiMonitor]);

  const handleGenerateReport = async () => {
    setLoading(true);
    try {
      const { data } = await axiosClient.post('/agents/analytics-reporter', {
        periodo: 'Diciembre 2026',
        metricasEmbudo: metrics,
      });
      const r = data.data?.resultado;
      setNarrative(
        `${r?.resumenEjecutivo || ''}\n\n${r?.reporteNarrativo || ''}\n\nRecomendaciones:\n• ${(r?.recomendacionesAccionables || []).join('\n• ')}`
      );
      toast.success('Reporte ejecutivo generado', 'Análisis completado con inteligencia artificial.');
      fetchAiMonitor();
    } catch {
      setNarrative(
        `Resumen Ejecutivo:\n\nEl embudo actual registra ${candidates.length} candidatos activos distribuidos en 4 etapas y ${jobs.length} vacantes registradas. La tasa de avance hacia Entrevista/Oferta refleja un filtrado técnico efectivo asistido por IA.\n\nRecomendaciones:\n• Automatizar recordatorios de entrevista vía n8n.\n• Priorizar candidatos con ajuste IA superior al 85% para reducir el tiempo de contratación.`
      );
      toast.info('Reporte generado con métricas locales');
    } finally {
      setLoading(false);
    }
  };

  const handleExportCsv = async () => {
    try {
      const response = await axiosClient.get('/reportes/exportar-csv', { responseType: 'blob' });
      const blob = new Blob([response.data], { type: 'text/csv;charset=utf-8' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = 'reporte_nexaflow.csv';
      a.click();
      URL.revokeObjectURL(url);
      toast.success('Reporte CSV descargado', 'reporte_nexaflow.csv');
    } catch {
      const csv =
        '\uFEFFEtapa,Total Candidatos\r\n' +
        metrics.map((m) => `"${m.etapa_kanban}",${m.total}`).join('\r\n') +
        '\r\n';
      const blob = new Blob([csv], { type: 'text/csv;charset=utf-8' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = 'reporte_nexaflow.csv';
      a.click();
      URL.revokeObjectURL(url);
      toast.info('CSV exportado en modo local');
    }
  };

  const handleExportExecutivePdf = () => {
    const popup = window.open('', '_blank', 'width=960,height=720');
    if (!popup) {
      toast.warning('Ventana bloqueada', 'Permite ventanas emergentes para exportar el Reporte PDF.');
      return;
    }

    const fecha = new Date().toLocaleDateString('es-CR', {
      year: 'numeric',
      month: 'long',
      day: 'numeric',
    });

    const escapeHtml = (val: unknown) =>
      String(val ?? '')
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&#39;');

    const funnelRows = metrics
      .map(
        (m) =>
          `<tr><td style="padding:10px;border-bottom:1px solid #E2E8F0;font-weight:600;">${escapeHtml(m.etapa_kanban)}</td><td style="padding:10px;border-bottom:1px solid #E2E8F0;text-align:right;font-weight:700;color:#4338CA;">${Number(m.total)}</td></tr>`
      )
      .join('');

    const aiRows = (aiMonitor?.porAgente || [])
      .slice(0, 10)
      .map(
        (a) =>
          `<tr><td style="padding:8px;border-bottom:1px solid #E2E8F0;">${escapeHtml(a.nombre_agente)}</td><td style="padding:8px;border-bottom:1px solid #E2E8F0;text-align:right;font-weight:600;">${Number(a.total)}</td></tr>`
      )
      .join('');

    const html = `<!doctype html>
<html lang="es">
<head>
  <meta charset="utf-8" />
  <title>Reporte Ejecutivo — NexaFlow Costa Rica</title>
  <style>
    body { font-family: Inter, 'Segoe UI', Arial, sans-serif; color: #0F172A; margin: 0; padding: 32px; background: #FFFFFF; }
    .header { background: linear-gradient(135deg, #1E1B4B 0%, #4338CA 100%); color: #FFFFFF; padding: 28px 32px; border-radius: 16px; display: flex; justify-content: space-between; align-items: center; }
    .header h1 { margin: 0; font-size: 24px; letter-spacing: -0.02em; }
    .header p { margin: 6px 0 0; font-size: 13px; color: #C7D2FE; }
    .kpis { display: grid; grid-template-columns: repeat(3, 1fr); gap: 16px; margin: 24px 0; }
    .kpi { border: 1px solid #E0E7FF; background: #EEF2FF; border-radius: 12px; padding: 16px; }
    .kpi-label { font-size: 11px; text-transform: uppercase; font-weight: 700; color: #4338CA; }
    .kpi-value { font-size: 26px; font-weight: 800; color: #1E1B4B; margin-top: 4px; }
    h2 { font-size: 16px; color: #1E1B4B; margin: 24px 0 12px; border-left: 4px solid #4338CA; padding-left: 10px; }
    table { width: 100%; border-collapse: collapse; font-size: 13px; }
    th { text-align: left; padding: 10px; background: #F8FAFC; border-bottom: 2px solid #E2E8F0; color: #475569; }
    .narrative { background: #F8FAFC; border: 1px solid #E2E8F0; border-radius: 12px; padding: 16px; white-space: pre-line; font-size: 13px; line-height: 1.6; }
    .footer { margin-top: 32px; font-size: 11px; color: #64748B; text-align: center; border-top: 1px solid #E2E8F0; padding-top: 12px; }
  </style>
</head>
<body>
  <div class="header">
    <div>
      <h1>NexaFlow Costa Rica — Reporte Ejecutivo ATS</h1>
      <p>Conectamos talento, impulsamos futuro. · Generado el ${fecha}</p>
    </div>
    <div style="font-size:12px;text-align:right;">
      <strong>Cumplimiento Ley N.º 8968</strong><br/>People Analytics &amp; 10 Agentes IA
    </div>
  </div>

  <div class="kpis">
    <div class="kpi"><div class="kpi-label">Vacantes Activas</div><div class="kpi-value">${jobs.filter((v) => v.estado === 'Activa').length}</div></div>
    <div class="kpi"><div class="kpi-label">Candidatos en Embudo</div><div class="kpi-value">${candidates.length}</div></div>
    <div class="kpi"><div class="kpi-label">Ejecuciones IA Auditadas</div><div class="kpi-value">${aiMonitor?.resumen?.total_ejecuciones ?? 0}</div></div>
  </div>

  <h2>Embudo de Selección (Kanban)</h2>
  <table>
    <thead><tr><th>Etapa</th><th style="text-align:right;">Candidatos</th></tr></thead>
    <tbody>${funnelRows}</tbody>
  </table>

  ${
    narrative
      ? `<h2>Análisis Ejecutivo Generado por IA</h2><div class="narrative">${narrative
          .replace(/</g, '&lt;')
          .replace(/>/g, '&gt;')}</div>`
      : ''
  }

  ${
    aiRows
      ? `<h2>Trazabilidad de Agentes de IA (bitacora_agentes_ia)</h2><table><thead><tr><th>Agente</th><th style="text-align:right;">Ejecuciones</th></tr></thead><tbody>${aiRows}</tbody></table>`
      : ''
  }

  <div class="footer">NexaFlow Costa Rica · Documento institucional generado desde /panel/reportes</div>
  <script>window.onload = () => { window.print(); };</script>
</body>
</html>`;

    popup.document.open();
    popup.document.write(html);
    popup.document.close();
  };

  const handleGenerateActivityReport = async () => {
    setLoadingActivityReport(true);
    try {
      const { data } = await axiosClient.get('/ai/reporte-ia-publicaciones');
      if (data?.ok && data.data) {
        setActivityReport(data.data as AiActivityReportPayload);
        toast.success(
          'Informe de Gobernanza IA generado',
          'Análisis completado con métricas reales de la plataforma.'
        );
        fetchAiMonitor();
      }
    } catch {
      toast.error(
        'No se pudo generar el informe IA',
        'Verifica tu conexión con el backend y tus llaves de IA.'
      );
    } finally {
      setLoadingActivityReport(false);
    }
  };

  const handleDownloadActivityCsv = () => {
    if (!activityReport) return;
    const rows = activityReport.estadisticas_crudas.bitacoraIa.por_agente || [];
    const lines = [
      'Agente,Modelo / Proveedor,Ejecuciones',
      ...rows.map((r) => `"${r.nombre_agente}","${r.modelo_usado}",${r.total}`),
    ];
    const blob = new Blob([`\uFEFF${lines.join('\r\n')}\r\n`], {
      type: 'text/csv;charset=utf-8',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'reporte_gobernanza_ia_nexaflow.csv';
    a.click();
    URL.revokeObjectURL(url);
    toast.success('CSV descargado', 'reporte_gobernanza_ia_nexaflow.csv');
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-extrabold text-nexa-slate">Reportes y People Analytics</h1>
          <p className="text-sm text-slate-500">
            Métricas de conversión, análisis ejecutivo con IA, monitor de los 10 agentes y exportación CSV/PDF.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <button type="button" onClick={handleExportCsv} className="btn-secondary shrink-0">
            <Download className="h-4 w-4" /> Exportar CSV
          </button>
          <button type="button" onClick={handleExportExecutivePdf} className="btn-secondary shrink-0">
            <FileText className="h-4 w-4" /> Reporte PDF
          </button>
          <button
            type="button"
            disabled={loading}
            onClick={handleGenerateReport}
            className="btn-primary shrink-0"
          >
            <Sparkles className="h-4 w-4" /> Generar Reporte Ejecutivo
          </button>
        </div>
      </div>

      {/* Barras de conversión */}
      <div className="card-nexa space-y-4">
        <div className="flex items-center gap-2">
          <BarChart3 className="h-5 w-5 text-nexa-primary" />
          <h2 className="text-base font-bold text-nexa-slate">Conversión por Etapa del Embudo</h2>
        </div>

        <div className="space-y-3">
          {metrics.map((m) => {
            const pct = Math.round((m.total / maxCount) * 100);
            const handleGenerateActivityReport = async () => {
    setLoadingActivityReport(true);
    try {
      const { data } = await axiosClient.get('/ai/reporte-ia-publicaciones');
      if (data?.ok && data.data) {
        setActivityReport(data.data as AiActivityReportPayload);
        toast.success(
          'Informe de Gobernanza IA generado',
          'Análisis completado con métricas reales de la plataforma.'
        );
        fetchAiMonitor();
      }
    } catch {
      toast.error(
        'No se pudo generar el informe IA',
        'Verifica tu conexión con el backend y tus llaves de IA.'
      );
    } finally {
      setLoadingActivityReport(false);
    }
  };

  const handleDownloadActivityCsv = () => {
    if (!activityReport) return;
    const rows = activityReport.estadisticas_crudas.bitacoraIa.por_agente || [];
    const lines = [
      'Agente,Modelo / Proveedor,Ejecuciones',
      ...rows.map((r) => `"${r.nombre_agente}","${r.modelo_usado}",${r.total}`),
    ];
    const blob = new Blob([`\uFEFF${lines.join('\r\n')}\r\n`], {
      type: 'text/csv;charset=utf-8',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'reporte_gobernanza_ia_nexaflow.csv';
    a.click();
    URL.revokeObjectURL(url);
    toast.success('CSV descargado', 'reporte_gobernanza_ia_nexaflow.csv');
  };

  return (
              <div key={m.etapa_kanban}>
                <div className="mb-1 flex justify-between text-xs font-semibold text-nexa-slate">
                  <span>{m.etapa_kanban}</span>
                  <span>{m.total} candidatos</span>
                </div>
                <div className="h-3 w-full overflow-hidden rounded-full bg-nexa-soft">
                  <div
                    className="h-full rounded-full bg-nexa-primary transition-all"
                    style={{ width: `${Math.max(10, pct)}%` }}
                  />
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {loading && <LoadingSpinner label="Generando reporte ejecutivo con IA..." />}

      {narrative && (
        <div className="card-nexa border-indigo-200 bg-nexa-soft/40">
          <h3 className="text-sm font-extrabold text-nexa-deep">
            Reporte Ejecutivo en Lenguaje Natural
          </h3>
          <p className="mt-2 whitespace-pre-line text-sm leading-relaxed text-slate-700">
            {narrative}
          </p>
        </div>
      )}

      {/* Sección destacada: Auditoría y Reporte Inteligente de Uso de IA y Vacantes Publicadas */}
      <div className="card-nexa space-y-5 border-indigo-200">
        <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
          <div>
            <h2 className="text-base font-extrabold text-nexa-deep">
              Auditoría y Reporte Inteligente: Uso de IA y Vacantes Publicadas
            </h2>
            <p className="text-xs text-slate-500">
              El agente <code>aiActivityReporterAgent</code> audita <code>bitacora_agentes_ia</code>, vacantes y postulaciones en tiempo real.
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            {activityReport && (
              <button
                type="button"
                onClick={handleDownloadActivityCsv}
                className="btn-secondary shrink-0 text-xs"
              >
                <Download className="h-3.5 w-3.5" /> Descargar Reporte (.CSV)
              </button>
            )}
            <button
              type="button"
              disabled={loadingActivityReport}
              onClick={handleGenerateActivityReport}
              className="inline-flex shrink-0 items-center gap-2 rounded-xl bg-[#4338CA] px-4 py-2.5 text-xs font-bold text-white shadow-sm transition-colors hover:bg-[#1E1B4B] disabled:opacity-60"
            >
              <Sparkles className="h-4 w-4" />
              {loadingActivityReport
                ? 'Analizando IA y Vacantes...'
                : 'Generar Informe Ejecutivo con IA'}
            </button>
          </div>
        </div>

        {loadingActivityReport && (
          <LoadingSpinner label="Auditando actividad de IA y publicaciones..." />
        )}

        {activityReport && (
          <div className="space-y-4">
            {/* 3 KPIs rápidos */}
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
              <div className="rounded-xl border border-indigo-100 bg-[#EEF2FF] p-3.5">
                <p className="text-[11px] font-bold uppercase text-[#4338CA]">
                  Total Ejecuciones IA
                </p>
                <p className="mt-1 text-2xl font-extrabold text-[#1E1B4B]">
                  {activityReport.estadisticas_crudas.bitacoraIa.total_ejecuciones}
                </p>
              </div>
              <div className="rounded-xl border border-indigo-100 bg-[#EEF2FF] p-3.5">
                <p className="text-[11px] font-bold uppercase text-[#4338CA]">
                  Agente Más Utilizado
                </p>
                <p className="mt-1 truncate text-base font-extrabold text-[#1E1B4B]">
                  {activityReport.estadisticas_crudas.bitacoraIa.por_agente[0]?.nombre_agente ||
                    'N/D'}
                </p>
              </div>
              <div className="rounded-xl border border-indigo-100 bg-[#EEF2FF] p-3.5">
                <p className="text-[11px] font-bold uppercase text-[#4338CA]">
                  Vacantes Publicadas Activas
                </p>
                <p className="mt-1 text-2xl font-extrabold text-[#1E1B4B]">
                  {activityReport.estadisticas_crudas.vacantes.activas} /{' '}
                  {activityReport.estadisticas_crudas.vacantes.total}
                </p>
              </div>
            </div>

            {/* Dictamen Ejecutivo de la IA */}
            <div className="rounded-xl border border-indigo-200 bg-white p-4 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className="text-sm font-extrabold text-[#1E1B4B]">
                  {activityReport.informe_ia.titulo_informe ||
                    'Informe Ejecutivo de Gobernanza IA y Publicaciones — NexaFlow CR'}
                </h3>
                {activityReport.modelo_usado && (
                  <span className="rounded-full bg-indigo-50 px-2.5 py-0.5 font-mono text-[10px] font-semibold text-[#4338CA]">
                    {activityReport.modelo_usado}
                  </span>
                )}
              </div>

              {activityReport.informe_ia.resumen_ejecutivo && (
                <p className="text-xs leading-relaxed text-slate-700">
                  {activityReport.informe_ia.resumen_ejecutivo}
                </p>
              )}

              {activityReport.informe_ia.agente_estrella && (
                <p className="rounded-lg bg-[#EEF2FF]/70 px-3 py-2 text-xs text-[#1E1B4B]">
                  <strong>Agente estrella:</strong> {activityReport.informe_ia.agente_estrella}
                </p>
              )}

              {activityReport.informe_ia.analisis_publicaciones && (
                <p className="text-xs leading-relaxed text-slate-700">
                  <strong>Análisis de publicaciones:</strong>{' '}
                  {activityReport.informe_ia.analisis_publicaciones}
                </p>
              )}

              <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
                {Array.isArray(activityReport.informe_ia.hallazgos_clave) &&
                  activityReport.informe_ia.hallazgos_clave.length > 0 && (
                    <div className="rounded-lg border border-slate-100 bg-slate-50 p-3">
                      <p className="mb-1.5 text-[11px] font-extrabold uppercase text-[#1E1B4B]">
                        Hallazgos Clave
                      </p>
                      <ul className="list-disc space-y-1 pl-4 text-xs text-slate-700">
                        {activityReport.informe_ia.hallazgos_clave.map((item, i) => (
                          <li key={i}>{item}</li>
                        ))}
                      </ul>
                    </div>
                  )}

                {Array.isArray(activityReport.informe_ia.recomendaciones_optimizacion) &&
                  activityReport.informe_ia.recomendaciones_optimizacion.length > 0 && (
                    <div className="rounded-lg border border-indigo-100 bg-[#EEF2FF]/40 p-3">
                      <p className="mb-1.5 text-[11px] font-extrabold uppercase text-[#4338CA]">
                        Recomendaciones de Optimización
                      </p>
                      <ul className="list-disc space-y-1 pl-4 text-xs text-slate-700">
                        {activityReport.informe_ia.recomendaciones_optimizacion.map((item, i) => (
                          <li key={i}>{item}</li>
                        ))}
                      </ul>
                    </div>
                  )}
              </div>
            </div>

            {/* Tabla compacta por agente y modelo */}
            <div className="overflow-x-auto rounded-xl border border-slate-200">
              <table className="min-w-full divide-y divide-slate-200 text-left text-xs">
                <thead className="bg-slate-50 text-[11px] font-bold uppercase text-slate-500">
                  <tr>
                    <th className="px-3 py-2">Agente IA</th>
                    <th className="px-3 py-2">Modelo / Proveedor</th>
                    <th className="px-3 py-2 text-right">Ejecuciones</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 bg-white">
                  {activityReport.estadisticas_crudas.bitacoraIa.por_agente.map((row, idx) => (
                    <tr key={`${row.nombre_agente}-${idx}`} className="hover:bg-slate-50">
                      <td className="px-3 py-2 font-semibold text-nexa-deep">
                        {row.nombre_agente}
                      </td>
                      <td className="px-3 py-2 font-mono text-[11px] text-nexa-primary">
                        {row.modelo_usado}
                      </td>
                      <td className="px-3 py-2 text-right font-bold text-nexa-slate">
                        {row.total}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>

      {/* Monitor en vivo de los 10 Agentes de IA (bitacora_agentes_ia) */}
      <div className="card-nexa space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Cpu className="h-5 w-5 text-nexa-primary" />
            <div>
              <h2 className="text-base font-bold text-nexa-slate">
                Monitor en Vivo — 10 Agentes de IA y Failover Multi-Proveedor
              </h2>
              <p className="text-xs text-slate-500">
                Lectura directa de <code className="font-mono">bitacora_agentes_ia</code> (Google Gemini, OpenRouter y Groq).
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={fetchAiMonitor}
            disabled={loadingMonitor}
            className="btn-secondary text-xs"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${loadingMonitor ? 'animate-spin' : ''}`} />
            Actualizar
          </button>
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
          <div className="rounded-xl border border-indigo-100 bg-nexa-soft/50 p-3.5">
            <p className="text-[11px] font-bold uppercase text-nexa-primary">Total Ejecuciones IA</p>
            <p className="mt-1 text-2xl font-extrabold text-nexa-deep">
              {aiMonitor?.resumen?.total_ejecuciones ?? 0}
            </p>
          </div>
          <div className="rounded-xl border border-indigo-100 bg-nexa-soft/50 p-3.5">
            <p className="text-[11px] font-bold uppercase text-nexa-primary">Agentes Utilizados</p>
            <p className="mt-1 text-2xl font-extrabold text-nexa-deep">
              {aiMonitor?.resumen?.agentes_activos ?? 0} / 10
            </p>
          </div>
          <div className="rounded-xl border border-indigo-100 bg-nexa-soft/50 p-3.5">
            <p className="text-[11px] font-bold uppercase text-nexa-primary">Proveedores Activos</p>
            <p className="mt-1 text-2xl font-extrabold text-nexa-deep">
              {aiMonitor?.resumen?.proveedores_activos ?? 0}
            </p>
          </div>
        </div>

        {aiMonitor && aiMonitor.porProveedor.length > 0 && (
          <div className="flex flex-wrap gap-2">
            {aiMonitor.porProveedor.map((p) => (
              <span
                key={p.modelo_usado}
                className="inline-flex items-center gap-1.5 rounded-full border border-indigo-200 bg-indigo-50 px-3 py-1 text-xs font-semibold text-nexa-deep"
              >
                <Activity className="h-3.5 w-3.5 text-nexa-primary" />
                {p.modelo_usado}: <strong>{p.total}</strong>
              </span>
            ))}
          </div>
        )}

        <div className="overflow-x-auto rounded-xl border border-slate-200">
          <table className="min-w-full divide-y divide-slate-200 text-left text-xs">
            <thead className="bg-slate-50 text-[11px] font-bold uppercase text-slate-500">
              <tr>
                <th className="px-3 py-2.5">Agente</th>
                <th className="px-3 py-2.5">Proveedor : Modelo</th>
                <th className="px-3 py-2.5">Usuario</th>
                <th className="px-3 py-2.5">Fecha</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 bg-white">
              {aiMonitor && aiMonitor.recientes.length > 0 ? (
                aiMonitor.recientes.map((item) => (
                  <tr key={item.id_log} className="hover:bg-slate-50">
                    <td className="px-3 py-2 font-semibold text-nexa-deep">{item.nombre_agente}</td>
                    <td className="px-3 py-2 font-mono text-[11px] text-nexa-primary">
                      {item.modelo_usado}
                    </td>
                    <td className="px-3 py-2 text-slate-600">{item.usuario}</td>
                    <td className="px-3 py-2 text-slate-500">
                      {new Date(item.fecha_ejecucion).toLocaleString('es-CR')}
                    </td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan={4} className="px-3 py-6 text-center text-slate-400">
                    Aún no hay ejecuciones registradas en bitacora_agentes_ia. Prueba cualquier agente IA para ver el registro en vivo.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};

export default ReportsPage;
