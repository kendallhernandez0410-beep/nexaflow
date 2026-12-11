import React, { useCallback, useEffect, useState } from 'react';
import {
  Briefcase,
  Users,
  Clock,
  TrendingUp,
  AlertCircle,
  RefreshCw,
  BarChart3,
  LineChart as LineChartIcon,
  Table2,
  AlertTriangle,
} from 'lucide-react';
import axiosClient from '../../api/axiosClient';
import KpiCard from '../KpiCard';
import { VerticalBarChart, HorizontalBarChart, LineChart } from '../charts/NexaCharts';
import { useToast } from '../../context/ToastContext';

interface VacanciesApplicationsReportData {
  generadoEn: string;
  proximaActualizacion: string;
  alcance: 'empresa' | 'global';
  fechaCorte?: string;
  aviso?: string;
  desactualizado?: boolean;
  kpis: {
    vacantesDisponibles: number;
    postulacionesTotales: number;
    postulacionesUltimas24h: number;
    postulacionesUltimos7d: number;
    promedioPostulacionesPorVacante: number;
    vacantesSinPostulaciones: number;
  };
  porEtapa: Array<{ etapa: string; total: number }>;
  topVacantes: Array<{
    idVacante: number;
    titulo: string;
    area: string;
    modalidad: string;
    ubicacion: string;
    postulaciones: number;
    diasPublicada: number;
    ajusteIaPromedio: number | null;
  }>;
  porDia: Array<{ fecha: string; total: number }>;
}

const STAGE_COLORS = ['#818CF8', '#6366F1', '#4338CA', '#10B981'];

const formatLocalDateTime = (iso?: string) => {
  if (!iso) return '—';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '—';
  return d.toLocaleString('es-CR', {
    year: 'numeric',
    month: 'short',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
  });
};

const AdminVacanciesApplicationsReport: React.FC = () => {
  const toast = useToast();
  const [report, setReport] = useState<VacanciesApplicationsReportData | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const fetchReport = useCallback(async () => {
    setLoading(true);
    setErrorMsg(null);
    try {
      const { data } = await axiosClient.get('/reportes/vacantes-postulaciones');
      if (data?.ok && data.data) {
        setReport(data.data as VacanciesApplicationsReportData);
      } else {
        setErrorMsg('No se pudo cargar el reporte de vacantes y postulaciones.');
      }
    } catch (err: unknown) {
      const apiErr = err as { response?: { data?: { error?: { message?: string } } } };
      setErrorMsg(
        apiErr?.response?.data?.error?.message ||
          'No se pudo obtener el reporte de vacantes y postulaciones.'
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchReport();
  }, [fetchReport]);

  const handleManualRefresh = async () => {
    setRefreshing(true);
    try {
      const { data } = await axiosClient.post('/reportes/vacantes-postulaciones/actualizar');
      if (data?.ok && data.data) {
        setReport(data.data as VacanciesApplicationsReportData);
        setErrorMsg(null);
        toast.success('Reporte actualizado', 'Se recalculó el snapshot de vacantes y postulaciones.');
      }
    } catch (err: unknown) {
      const apiErr = err as {
        response?: { status?: number; data?: { error?: { message?: string } } };
      };
      const message =
        apiErr?.response?.data?.error?.message ||
        'No se pudo actualizar el reporte en este momento.';
      if (apiErr?.response?.status === 429) {
        toast.warning('Límite de actualización', message);
      } else {
        toast.error('Error al actualizar', message);
      }
    } finally {
      setRefreshing(false);
    }
  };

  return (
    <section
      aria-labelledby="admin-vacancies-report-heading"
      className="space-y-5 rounded-2xl border border-indigo-100 bg-white/80 p-5 shadow-xs dark:border-slate-800 dark:bg-slate-900/70"
    >
      {/* Encabezado + marcas de actualización + botón Actualizar ahora */}
      <div className="flex flex-col justify-between gap-3 border-b border-indigo-100 pb-4 dark:border-slate-800 sm:flex-row sm:items-center">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <h2
              id="admin-vacancies-report-heading"
              className="text-lg font-extrabold text-nexa-slate"
            >
              Vacantes y postulaciones
            </h2>
            {report && (
              <span className="rounded-full bg-amber-100 px-2.5 py-0.5 text-[11px] font-bold text-amber-800 dark:bg-amber-500/20 dark:text-amber-200">
                Alcance: {report.alcance === 'global' ? 'Global' : 'Empresa'}
              </span>
            )}
          </div>
          <div
            className="mt-1 flex flex-wrap gap-x-4 gap-y-1 text-xs text-slate-500 dark:text-slate-400"
            aria-live="polite"
          >
            <span>
              Última actualización:{' '}
              <strong className="text-nexa-slate">{formatLocalDateTime(report?.generadoEn)}</strong>
            </span>
            <span>
              Próxima actualización:{' '}
              <strong className="text-nexa-slate">
                {formatLocalDateTime(report?.proximaActualizacion)}
              </strong>
            </span>
          </div>
        </div>

        <button
          type="button"
          onClick={handleManualRefresh}
          disabled={loading || refreshing}
          aria-label="Actualizar ahora el reporte de vacantes y postulaciones"
          className="btn-primary shrink-0 self-start text-xs focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-nexa-glow focus-visible:ring-offset-2 sm:self-auto"
        >
          <RefreshCw className={`h-4 w-4 ${refreshing ? 'animate-spin' : ''}`} />
          {refreshing ? 'Actualizando...' : 'Actualizar ahora'}
        </button>
      </div>

      {/* Aviso de respaldo si la regeneración falló */}
      {report?.aviso && (
        <div
          role="status"
          className="flex items-center gap-2.5 rounded-xl border border-amber-200 bg-amber-50 px-4 py-2.5 text-xs text-amber-900 dark:border-amber-500/30 dark:bg-amber-500/10 dark:text-amber-200"
        >
          <AlertTriangle className="h-4 w-4 shrink-0" />
          <span>Aviso: {report.aviso}</span>
        </div>
      )}

      {/* Estado de carga (esqueleto) */}
      {loading && (
        <div className="space-y-4" aria-busy="true" aria-label="Cargando reporte de vacantes y postulaciones">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-5">
            {Array.from({ length: 5 }).map((_, idx) => (
              <div
                key={idx}
                className="h-24 animate-pulse rounded-2xl border border-slate-200 bg-slate-100 dark:border-slate-800 dark:bg-slate-800/60"
              />
            ))}
          </div>
          <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
            <div className="h-56 animate-pulse rounded-2xl border border-slate-200 bg-slate-100 dark:border-slate-800 dark:bg-slate-800/60" />
            <div className="h-56 animate-pulse rounded-2xl border border-slate-200 bg-slate-100 dark:border-slate-800 dark:bg-slate-800/60" />
          </div>
        </div>
      )}

      {/* Estado de error con reintento */}
      {!loading && errorMsg && (
        <div
          role="alert"
          className="flex flex-col items-start justify-between gap-3 rounded-xl border border-rose-200 bg-rose-50 p-4 text-xs text-rose-800 dark:border-rose-500/30 dark:bg-rose-500/10 dark:text-rose-200 sm:flex-row sm:items-center"
        >
          <div className="flex items-center gap-2.5">
            <AlertCircle className="h-4 w-4 shrink-0" />
            <span>{errorMsg}</span>
          </div>
          <button
            type="button"
            onClick={fetchReport}
            className="btn-secondary shrink-0 text-xs focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-nexa-glow"
          >
            Reintentar
          </button>
        </div>
      )}

      {/* Estado vacío */}
      {!loading && !errorMsg && report && report.kpis.vacantesDisponibles === 0 && (
        <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-slate-300 px-4 py-10 text-center dark:border-slate-700">
          <Briefcase className="h-8 w-8 text-slate-400" />
          <p className="mt-2 text-sm font-bold text-nexa-slate">Aún no hay vacantes disponibles</p>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            Publica una vacante activa para comenzar a monitorear el volumen de postulaciones cada 24 horas.
          </p>
        </div>
      )}

      {/* Contenido principal del reporte */}
      {!loading && !errorMsg && report && report.kpis.vacantesDisponibles > 0 && (
        <div className="space-y-5">
          {/* 5 Tarjetas KPI */}
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-5">
            <KpiCard
              label="Vacantes disponibles"
              value={report.kpis.vacantesDisponibles}
              subtitle="Estado Activa"
              icon={<Briefcase className="h-5 w-5" />}
            />
            <KpiCard
              label="Postulaciones totales"
              value={report.kpis.postulacionesTotales}
              subtitle={`${report.kpis.postulacionesUltimos7d} en últimos 7 días`}
              icon={<Users className="h-5 w-5" />}
            />
            <KpiCard
              label="Nuevas en 24 h"
              value={report.kpis.postulacionesUltimas24h}
              subtitle="Recibidas hoy"
              icon={<Clock className="h-5 w-5" />}
            />
            <KpiCard
              label="Promedio por vacante"
              value={report.kpis.promedioPostulacionesPorVacante}
              subtitle="Postulaciones / vacante"
              icon={<TrendingUp className="h-5 w-5" />}
            />
            <KpiCard
              label="Sin postulaciones"
              value={report.kpis.vacantesSinPostulaciones}
              subtitle="Vacantes disponibles con 0"
              icon={<AlertCircle className="h-5 w-5" />}
            />
          </div>

          {/* Fila 1: Barras por etapa + Línea de últimos 30 días */}
          <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
            <div className="card-nexa flex flex-col justify-between space-y-3">
              <div className="flex items-center gap-2">
                <BarChart3 className="h-4 w-4 text-nexa-primary" />
                <h3 className="text-sm font-bold text-nexa-slate">
                  Postulaciones por etapa del embudo
                </h3>
              </div>
              <VerticalBarChart
                data={report.porEtapa.map((item, idx) => ({
                  label: item.etapa,
                  value: item.total,
                  color: STAGE_COLORS[idx % STAGE_COLORS.length],
                }))}
                height={190}
              />
            </div>

            <div className="card-nexa flex flex-col justify-between space-y-3">
              <div className="flex items-center gap-2">
                <LineChartIcon className="h-4 w-4 text-nexa-primary" />
                <h3 className="text-sm font-bold text-nexa-slate">
                  Tendencia de postulaciones — últimos 30 días
                </h3>
              </div>
              <LineChart
                data={report.porDia.map((d) => ({ label: d.fecha, value: d.total }))}
                height={190}
                ariaLabel="Gráfica de línea de postulaciones recibidas en los últimos 30 días"
              />
            </div>
          </div>

          {/* Fila 2: Top 10 barras horizontales + Tabla de vacantes disponibles */}
          <div className="grid grid-cols-1 gap-5 xl:grid-cols-12">
            <div className="card-nexa space-y-3 xl:col-span-5">
              <div className="flex items-center gap-2">
                <Briefcase className="h-4 w-4 text-nexa-primary" />
                <h3 className="text-sm font-bold text-nexa-slate">
                  Top 10 vacantes con más postulaciones
                </h3>
              </div>
              <div className="max-h-72 overflow-y-auto pr-1">
                <HorizontalBarChart
                  data={report.topVacantes.map((v, idx) => ({
                    label: v.titulo,
                    value: v.postulaciones,
                    color: idx < 3 ? '#4338CA' : '#818CF8',
                  }))}
                />
              </div>
            </div>

            <div className="card-nexa space-y-3 xl:col-span-7">
              <div className="flex items-center gap-2">
                <Table2 className="h-4 w-4 text-nexa-primary" />
                <h3 className="text-sm font-bold text-nexa-slate">
                  Detalle de vacantes disponibles (Top 10)
                </h3>
              </div>
              <div
                className="max-h-72 overflow-auto"
                tabIndex={0}
                aria-label="Tabla de vacantes disponibles"
              >
                <table className="w-full min-w-[520px] text-left text-xs">
                  <thead className="sticky top-0 bg-white dark:bg-slate-900">
                    <tr className="border-b border-indigo-100 text-[11px] uppercase tracking-wide text-slate-500 dark:border-slate-700 dark:text-slate-400">
                      <th className="py-2 pr-3">Vacante</th>
                      <th className="px-2 py-2">Modalidad</th>
                      <th className="px-2 py-2 text-right">Postul.</th>
                      <th className="px-2 py-2 text-right">Días</th>
                      <th className="py-2 pl-2 text-right">IA prom.</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                    {report.topVacantes.map((v) => (
                      <tr
                        key={v.idVacante}
                        className="hover:bg-nexa-soft/50 dark:hover:bg-slate-800/50"
                      >
                        <td className="max-w-[220px] truncate py-2 pr-3 font-semibold text-nexa-slate" title={v.titulo}>
                          {v.titulo}
                        </td>
                        <td className="px-2 py-2 text-slate-500 dark:text-slate-400">
                          {v.modalidad}
                        </td>
                        <td className="px-2 py-2 text-right font-bold text-nexa-primary dark:text-indigo-300">
                          {v.postulaciones}
                        </td>
                        <td className="px-2 py-2 text-right text-slate-600 dark:text-slate-300">
                          {v.diasPublicada} d
                        </td>
                        <td className="py-2 pl-2 text-right font-semibold text-nexa-slate">
                          {v.ajusteIaPromedio !== null ? `${v.ajusteIaPromedio}%` : '—'}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        </div>
      )}
    </section>
  );
};

export default AdminVacanciesApplicationsReport;
