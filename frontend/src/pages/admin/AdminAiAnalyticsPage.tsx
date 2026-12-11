import React, { useCallback, useEffect, useState } from 'react';
import {
  Cpu,
  Activity,
  Zap,
  Users,
  RefreshCw,
  Download,
  BarChart3,
  PieChart,
  Clock,
  AlertCircle,
} from 'lucide-react';
import axiosClient from '../../api/axiosClient';
import KpiCard from '../../components/KpiCard';
import { LineChart, DonutChart, HorizontalBarChart } from '../../components/charts/NexaCharts';
import { useToast } from '../../context/ToastContext';

interface AiConsumptionData {
  alcance: 'empresa' | 'global';
  resumen: {
    totalEjecuciones: number;
    ejecuciones24h: number;
    ejecuciones7d: number;
    agentesActivos: number;
    proveedoresActivos: number;
    usuariosActivos: number;
    tokensEstimados: number;
  };
  porAgente: Array<{
    nombreAgente: string;
    total: number;
    tokensEstimados: number;
    ultimaEjecucion: string;
  }>;
  porProveedor: Array<{
    proveedor: string;
    modeloUsado: string;
    total: number;
  }>;
  porDia: Array<{ fecha: string; total: number }>;
  porUsuario: Array<{ usuario: string; total: number }>;
  recientes: Array<{
    idLog: number;
    nombreAgente: string;
    modeloUsado: string;
    usuario: string;
    tokensEstimados: number;
    fechaEjecucion: string;
  }>;
}

type AnalyticsTab = 'overview' | 'breakdown' | 'logs';

const PROVIDER_COLORS = ['#6366F1', '#10B981', '#F59E0B', '#0EA5E9', '#EC4899'];

const formatDateTime = (iso?: string) => {
  if (!iso) return '—';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '—';
  return d.toLocaleString('es-CR', {
    month: 'short',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
  });
};

const AdminAiAnalyticsPage: React.FC = () => {
  const toast = useToast();
  const [data, setData] = useState<AiConsumptionData | null>(null);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [tab, setTab] = useState<AnalyticsTab>('overview');

  const fetchAnalytics = useCallback(async () => {
    setLoading(true);
    setErrorMsg(null);
    try {
      const res = await axiosClient.get('/reportes/analitica-ia');
      if (res.data?.ok && res.data.data) {
        setData(res.data.data as AiConsumptionData);
      } else {
        setErrorMsg('No se pudo cargar la analítica de consumo de IA.');
      }
    } catch (err: unknown) {
      const apiErr = err as { response?: { data?: { error?: { message?: string } } } };
      setErrorMsg(
        apiErr?.response?.data?.error?.message || 'Error al consultar el consumo de IA.'
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchAnalytics();
  }, [fetchAnalytics]);

  const handleExportCsv = () => {
    if (!data) return;
    const rows = [
      ['Agente', 'Ejecuciones', 'Tokens Estimados', 'Ultima Ejecucion'].join(','),
      ...data.porAgente.map((a) =>
        [
          `"${a.nombreAgente.replace(/"/g, '""')}"`,
          a.total,
          a.tokensEstimados,
          `"${a.ultimaEjecucion || ''}"`,
        ].join(',')
      ),
    ];
    const blob = new Blob([`\uFEFF${rows.join('\r\n')}\r\n`], {
      type: 'text/csv;charset=utf-8;',
    });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'consumo-ia-nexaflow.csv';
    link.click();
    URL.revokeObjectURL(url);
    toast.success('Consumo exportado', 'consumo-ia-nexaflow.csv');
  };

  // Agrupar consumo por proveedor para la dona
  const providerGrouped = (data?.porProveedor || []).reduce<Record<string, number>>((acc, item) => {
    const key = item.proveedor || 'otro';
    acc[key] = (acc[key] || 0) + item.total;
    return acc;
  }, {});
  const providerDonutData = Object.entries(providerGrouped).map(([label, value], idx) => ({
    label,
    value,
    color: PROVIDER_COLORS[idx % PROVIDER_COLORS.length],
  }));

  return (
    <div className="space-y-4">
      {/* Encabezado compacto */}
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="text-xl font-extrabold text-nexa-slate">Analítica de Consumo IA</h1>
            {data && (
              <span className="rounded-full bg-amber-100 px-2.5 py-0.5 text-[11px] font-bold text-amber-800 dark:bg-amber-500/20 dark:text-amber-200">
                Alcance: {data.alcance === 'global' ? 'Global' : 'Empresa'}
              </span>
            )}
          </div>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Monitoreo en vivo de ejecuciones, tokens estimados, proveedores LLM y consumo por agente.
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={handleExportCsv}
            disabled={!data || data.porAgente.length === 0}
            className="btn-secondary text-xs"
          >
            <Download className="h-3.5 w-3.5" /> Exportar CSV
          </button>
          <button
            type="button"
            onClick={fetchAnalytics}
            disabled={loading}
            className="btn-primary text-xs"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />
            Actualizar
          </button>
        </div>
      </div>

      {/* Estado de carga */}
      {loading && (
        <div className="space-y-3" aria-busy="true">
          <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
            {Array.from({ length: 4 }).map((_, idx) => (
              <div
                key={idx}
                className="h-20 animate-pulse rounded-xl border border-slate-200 bg-slate-100 dark:border-slate-800 dark:bg-slate-800/60"
              />
            ))}
          </div>
          <div className="h-52 animate-pulse rounded-xl border border-slate-200 bg-slate-100 dark:border-slate-800 dark:bg-slate-800/60" />
        </div>
      )}

      {/* Estado de error */}
      {!loading && errorMsg && (
        <div
          role="alert"
          className="flex items-center justify-between gap-3 rounded-xl border border-rose-200 bg-rose-50 p-4 text-xs text-rose-800 dark:border-rose-500/30 dark:bg-rose-500/10 dark:text-rose-200"
        >
          <span className="flex items-center gap-2">
            <AlertCircle className="h-4 w-4 shrink-0" /> {errorMsg}
          </span>
          <button type="button" onClick={fetchAnalytics} className="btn-secondary text-xs">
            Reintentar
          </button>
        </div>
      )}

      {/* Contenido principal */}
      {!loading && !errorMsg && data && (
        <div className="space-y-4">
          {/* 4 KPIs de consumo */}
          <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
            <KpiCard
              label="Ejecuciones totales"
              value={data.resumen.totalEjecuciones}
              subtitle={`${data.resumen.agentesActivos} agentes utilizados`}
              icon={<Cpu className="h-4 w-4" />}
            />
            <KpiCard
              label="Consumo últimas 24 h"
              value={data.resumen.ejecuciones24h}
              subtitle={`${data.resumen.ejecuciones7d} en últimos 7 días`}
              icon={<Activity className="h-4 w-4" />}
            />
            <KpiCard
              label="Tokens estimados"
              value={data.resumen.tokensEstimados.toLocaleString('es-CR')}
              subtitle="Entrada + salida auditada"
              icon={<Zap className="h-4 w-4" />}
            />
            <KpiCard
              label="Proveedores activos"
              value={data.resumen.proveedoresActivos}
              subtitle={`${data.resumen.usuariosActivos} usuarios consumiendo IA`}
              icon={<Users className="h-4 w-4" />}
            />
          </div>

          {/* Pestañas compactas */}
          <div
            role="tablist"
            aria-label="Vistas de analítica IA"
            className="flex flex-wrap gap-2 border-b border-indigo-100 pb-2.5 dark:border-slate-800"
          >
            <button
              type="button"
              role="tab"
              aria-selected={tab === 'overview'}
              onClick={() => setTab('overview')}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-bold ${
                tab === 'overview'
                  ? 'bg-nexa-primary text-white'
                  : 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300'
              }`}
            >
              <Activity className="h-3.5 w-3.5" /> Tendencia y Proveedores
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={tab === 'breakdown'}
              onClick={() => setTab('breakdown')}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-bold ${
                tab === 'breakdown'
                  ? 'bg-nexa-primary text-white'
                  : 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300'
              }`}
            >
              <BarChart3 className="h-3.5 w-3.5" /> Por Agente y Usuario
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={tab === 'logs'}
              onClick={() => setTab('logs')}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-bold ${
                tab === 'logs'
                  ? 'bg-nexa-primary text-white'
                  : 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300'
              }`}
            >
              <Clock className="h-3.5 w-3.5" /> Bitácora Reciente
            </button>
          </div>

          {/* Pestaña 1: Tendencia 14d + Dona por proveedor */}
          {tab === 'overview' && (
            <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
              <div className="card-nexa space-y-2">
                <div className="flex items-center gap-2">
                  <Activity className="h-4 w-4 text-nexa-primary" />
                  <h2 className="text-sm font-bold text-nexa-slate">
                    Consumo diario de IA (últimos 14 días)
                  </h2>
                </div>
                <LineChart
                  data={data.porDia.map((d) => ({ label: d.fecha, value: d.total }))}
                  height={160}
                  ariaLabel="Tendencia diaria de ejecuciones de IA en los últimos 14 días"
                />
              </div>

              <div className="card-nexa space-y-2">
                <div className="flex items-center gap-2">
                  <PieChart className="h-4 w-4 text-nexa-primary" />
                  <h2 className="text-sm font-bold text-nexa-slate">
                    Distribución por Proveedor LLM
                  </h2>
                </div>
                <DonutChart data={providerDonutData} centerLabel="Llamadas" />
              </div>
            </div>
          )}

          {/* Pestaña 2: Por Agente + Por Usuario */}
          {tab === 'breakdown' && (
            <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
              <div className="card-nexa space-y-3">
                <div className="flex items-center gap-2">
                  <Cpu className="h-4 w-4 text-nexa-primary" />
                  <h2 className="text-sm font-bold text-nexa-slate">Consumo por Agente de IA</h2>
                </div>
                <HorizontalBarChart
                  data={data.porAgente.map((a, idx) => ({
                    label: a.nombreAgente,
                    value: a.total,
                    color: PROVIDER_COLORS[idx % PROVIDER_COLORS.length],
                  }))}
                />
              </div>

              <div className="card-nexa space-y-3">
                <div className="flex items-center gap-2">
                  <Users className="h-4 w-4 text-nexa-primary" />
                  <h2 className="text-sm font-bold text-nexa-slate">
                    Top Usuarios con mayor consumo IA
                  </h2>
                </div>
                <HorizontalBarChart
                  data={data.porUsuario.map((u, idx) => ({
                    label: u.usuario,
                    value: u.total,
                    color: PROVIDER_COLORS[(idx + 1) % PROVIDER_COLORS.length],
                  }))}
                />
              </div>
            </div>
          )}

          {/* Pestaña 3: Tabla de bitácora reciente */}
          {tab === 'logs' && (
            <div className="card-nexa space-y-3">
              <div className="flex items-center gap-2">
                <Clock className="h-4 w-4 text-nexa-primary" />
                <h2 className="text-sm font-bold text-nexa-slate">
                  Últimas 20 ejecuciones registradas
                </h2>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full min-w-[560px] text-left text-xs">
                  <thead>
                    <tr className="border-b border-indigo-100 text-[11px] uppercase tracking-wide text-slate-500 dark:border-slate-700 dark:text-slate-400">
                      <th className="py-2 pr-3">Fecha</th>
                      <th className="px-2 py-2">Agente</th>
                      <th className="px-2 py-2">Modelo</th>
                      <th className="px-2 py-2">Usuario</th>
                      <th className="py-2 pl-2 text-right">Tokens est.</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                    {data.recientes.map((item) => (
                      <tr
                        key={item.idLog}
                        className="hover:bg-nexa-soft/50 dark:hover:bg-slate-800/50"
                      >
                        <td className="py-2 pr-3 text-slate-500 dark:text-slate-400">
                          {formatDateTime(item.fechaEjecucion)}
                        </td>
                        <td className="px-2 py-2 font-semibold text-nexa-slate">
                          {item.nombreAgente}
                        </td>
                        <td className="px-2 py-2 text-slate-600 dark:text-slate-300">
                          {item.modeloUsado}
                        </td>
                        <td className="px-2 py-2 text-slate-600 dark:text-slate-300">
                          {item.usuario}
                        </td>
                        <td className="py-2 pl-2 text-right font-bold text-nexa-primary dark:text-indigo-300">
                          {item.tokensEstimados}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
};

export default AdminAiAnalyticsPage;
