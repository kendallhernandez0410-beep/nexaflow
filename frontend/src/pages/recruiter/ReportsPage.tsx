import React, { useEffect, useState } from 'react';
import {
  BarChart3,
  Sparkles,
  Download,
  FileJson,
  Printer,
  CheckCircle2,
  AlertTriangle,
  Lightbulb,
  RefreshCw,
} from 'lucide-react';
import axiosClient from '../../api/axiosClient';
import { useAppData } from '../../context/AppDataContext';
import { useToast } from '../../context/ToastContext';
import LoadingSpinner from '../../components/LoadingSpinner';
import { KanbanStage } from '../../types';

type ReportType = 'ejecutivo' | 'candidatos' | 'vacantes' | 'cumplimiento';

interface GeneratedReportPayload {
  agente: string;
  modelo: string;
  latenciaMs: number;
  resultado: {
    tituloReporte?: string;
    tipoReporte?: string;
    resumenEjecutivo: string;
    indicadoresDestacados: string[];
    cuellosDeBotella: string[];
    recomendacionesAccionables: string[];
    reporteNarrativo: string;
  };
}

interface LiveMetrics {
  resumenGeneral?: {
    total_candidatos?: number;
    vacantes_activas?: number;
    total_postulaciones?: number;
    promedio_compatibilidad_ia?: number;
  };
  embudo?: Array<{ etapa_kanban: string; total: number; promedio_compatibilidad?: number }>;
  topCandidatos?: Array<{
    nombre: string;
    ubicacion: string;
    vacante: string;
    etapa_actual: string;
    puntaje_ia: number;
  }>;
}

const REPORT_TYPES: Array<{ id: ReportType; label: string; desc: string }> = [
  { id: 'ejecutivo', label: 'Ejecutivo General', desc: 'Resumen del embudo, conversión y KPIs' },
  { id: 'candidatos', label: 'Talento & Ajuste IA', desc: 'Top perfiles y compatibilidad promedio' },
  { id: 'vacantes', label: 'Vacantes & Salarios', desc: 'Demanda por área y bandas CRC/USD' },
  { id: 'cumplimiento', label: 'Cumplimiento Ley 8968', desc: 'Auditoría legal, ARCO y sesgos' },
];

const STAGES: KanbanStage[] = ['Postulados', 'Preselección', 'Entrevista', 'Oferta'];

const ReportsPage: React.FC = () => {
  const { candidates, jobs } = useAppData();
  const toast = useToast();

  const [tipoReporte, setTipoReporte] = useState<ReportType>('ejecutivo');
  const [periodo, setPeriodo] = useState('Diciembre 2026');
  const [instruccion, setInstruccion] = useState('');
  const [liveMetrics, setLiveMetrics] = useState<LiveMetrics | null>(null);
  const [loadingMetrics, setLoadingMetrics] = useState(false);

  const [loading, setLoading] = useState(false);
  const [report, setReport] = useState<GeneratedReportPayload | null>(null);

  const fetchMetrics = async () => {
    setLoadingMetrics(true);
    try {
      const { data } = await axiosClient.get('/agents/analytics-metrics');
      setLiveMetrics(data.data);
    } catch {
      // Modo demo local si no hay sesión JWT contra MySQL
      setLiveMetrics(null);
    } finally {
      setLoadingMetrics(false);
    }
  };

  useEffect(() => {
    fetchMetrics();
  }, []);

  const funnelRows =
    liveMetrics?.embudo && liveMetrics.embudo.length > 0
      ? liveMetrics.embudo
      : STAGES.map((stage) => ({
          etapa_kanban: stage,
          total: candidates.filter((c) => c.etapa === stage).length,
        }));

  const maxCount = Math.max(1, ...funnelRows.map((m) => Number(m.total || 0)));

  const totalCandidatos = liveMetrics?.resumenGeneral?.total_candidatos ?? candidates.length;
  const vacantesActivas =
    liveMetrics?.resumenGeneral?.vacantes_activas ?? jobs.filter((j) => j.estado === 'Activa').length;
  const totalPostulaciones =
    liveMetrics?.resumenGeneral?.total_postulaciones ??
    funnelRows.reduce((acc, r) => acc + Number(r.total || 0), 0);
  const promedioIa =
    liveMetrics?.resumenGeneral?.promedio_compatibilidad_ia ??
    Math.round(
      candidates.reduce((acc, c) => acc + c.compatibilidadIa, 0) / Math.max(1, candidates.length)
    );

  const handleGenerateReport = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    setLoading(true);
    try {
      const { data } = await axiosClient.post('/agents/analytics-reporter', {
        periodo,
        tipoReporte,
        instruccionPersonalizada: instruccion.trim() || undefined,
        metricasEmbudo: funnelRows,
      });
      setReport(data.data);
      if (data.data?.metricasBase) {
        setLiveMetrics(data.data.metricasBase);
      }
      toast.success('Reporte IA generado', `Procesado con ${data.data?.modelo || 'analyticsReporterAgent'}.`);
    } catch {
      const titleMap: Record<ReportType, string> = {
        ejecutivo: 'Reporte Ejecutivo General del Embudo de Selección',
        candidatos: 'Reporte de Talento, Compatibilidad IA y Top Candidatos',
        vacantes: 'Reporte de Demanda por Vacante y Bandas Salariales',
        cumplimiento: 'Reporte de Cumplimiento Legal Ley N.º 8968',
      };
      setReport({
        agente: 'analyticsReporterAgent',
        modelo: 'modo-respaldo-local',
        latenciaMs: 120,
        resultado: {
          tituloReporte: titleMap[tipoReporte],
          tipoReporte,
          resumenEjecutivo: `${titleMap[tipoReporte]} (${periodo}): ${totalPostulaciones} postulaciones analizadas con compatibilidad IA promedio de ${promedioIa}%.`,
          indicadoresDestacados: [
            `${totalCandidatos} candidatos registrados en la base de talento.`,
            `${vacantesActivas} vacantes activas en seguimiento.`,
            `Ajuste IA promedio del embudo: ${promedioIa}%.`,
          ],
          cuellosDeBotella: [
            'Concentración de perfiles en etapa de Preselección pendientes de evaluación técnica.',
          ],
          recomendacionesAccionables: [
            'Priorizar entrevistas con candidatos con ajuste IA mayor a 90%.',
            'Automatizar notificaciones Kanban y recordatorios mediante n8n.',
            'Mantener auditoría preventiva con complianceAuditorAgent (Ley N.º 8968).',
          ],
          reporteNarrativo: `Durante ${periodo}, NexaFlow Costa Rica gestionó ${totalPostulaciones} postulaciones en ${vacantesActivas} vacantes activas. El puntaje promedio de compatibilidad IA alcanzó ${promedioIa}%.${instruccion ? `\n\nEnfoque solicitado: "${instruccion}".` : ''}`,
        },
      });
      toast.info('Reporte generado en modo local', 'Inicia sesión con MySQL activo para métricas en vivo.');
    } finally {
      setLoading(false);
    }
  };

  const downloadMarkdown = () => {
    if (!report) return;
    const r = report.resultado;
    const md = `# ${r.tituloReporte || 'Reporte Ejecutivo NexaFlow'}\n\n` +
      `- **Periodo:** ${periodo}\n` +
      `- **Agente IA:** ${report.agente} (${report.modelo})\n` +
      `- **Generado:** ${new Date().toLocaleString('es-CR')}\n\n` +
      `## Resumen Ejecutivo\n${r.resumenEjecutivo}\n\n` +
      `## Indicadores Destacados\n${r.indicadoresDestacados.map((i) => `- ${i}`).join('\n')}\n\n` +
      `## Cuellos de Botella\n${r.cuellosDeBotella.map((c) => `- ${c}`).join('\n')}\n\n` +
      `## Recomendaciones Accionables\n${r.recomendacionesAccionables.map((rec) => `- ${rec}`).join('\n')}\n\n` +
      `## Reporte Narrativo\n${r.reporteNarrativo}\n`;

    const blob = new Blob([md], { type: 'text/markdown;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `nexaflow-reporte-${tipoReporte}-${periodo.replace(/\s+/g, '-').toLowerCase()}.md`;
    a.click();
    URL.revokeObjectURL(url);
    toast.success('Reporte exportado en Markdown (.md)');
  };

  const downloadJson = () => {
    if (!report) return;
    const blob = new Blob([JSON.stringify(report, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `nexaflow-reporte-${tipoReporte}.json`;
    a.click();
    URL.revokeObjectURL(url);
    toast.success('Reporte exportado en JSON (.json)');
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-extrabold text-nexa-slate">
            IA Generadora de Reportes & People Analytics
          </h1>
          <p className="text-sm text-slate-500">
            Analiza datos reales de MySQL con <code>analyticsReporterAgent</code> y exporta reportes
            ejecutivos al instante.
          </p>
        </div>
        <button
          type="button"
          onClick={fetchMetrics}
          disabled={loadingMetrics}
          className="btn-secondary shrink-0 text-xs"
        >
          <RefreshCw className={`h-3.5 w-3.5 ${loadingMetrics ? 'animate-spin' : ''}`} />
          Sincronizar MySQL
        </button>
      </div>

      {/* KPIs en vivo */}
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <div className="card-nexa p-4">
          <p className="text-[11px] font-bold uppercase text-slate-500">Candidatos</p>
          <p className="mt-1 text-2xl font-extrabold text-nexa-deep">{totalCandidatos}</p>
        </div>
        <div className="card-nexa p-4">
          <p className="text-[11px] font-bold uppercase text-slate-500">Vacantes Activas</p>
          <p className="mt-1 text-2xl font-extrabold text-nexa-primary">{vacantesActivas}</p>
        </div>
        <div className="card-nexa p-4">
          <p className="text-[11px] font-bold uppercase text-slate-500">Postulaciones</p>
          <p className="mt-1 text-2xl font-extrabold text-nexa-deep">{totalPostulaciones}</p>
        </div>
        <div className="card-nexa p-4">
          <p className="text-[11px] font-bold uppercase text-slate-500">Compatibilidad IA</p>
          <p className="mt-1 text-2xl font-extrabold text-emerald-600">{promedioIa}%</p>
        </div>
      </div>

      {/* Configurador de Reporte IA */}
      <form onSubmit={handleGenerateReport} className="card-nexa space-y-4">
        <div className="flex items-center gap-2">
          <Sparkles className="h-5 w-5 text-nexa-primary" />
          <h2 className="text-base font-bold text-nexa-slate">Configurar Reporte con IA</h2>
        </div>

        <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-4">
          {REPORT_TYPES.map((rt) => (
            <button
              key={rt.id}
              type="button"
              onClick={() => setTipoReporte(rt.id)}
              className={`rounded-xl border-2 p-3 text-left transition-all ${
                tipoReporte === rt.id
                  ? 'border-nexa-primary bg-nexa-soft text-nexa-deep'
                  : 'border-slate-200 bg-white text-slate-600 hover:border-indigo-200'
              }`}
            >
              <p className="text-xs font-extrabold">{rt.label}</p>
              <p className="mt-0.5 text-[11px] opacity-80">{rt.desc}</p>
            </button>
          ))}
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
          <input
            type="text"
            value={periodo}
            onChange={(e) => setPeriodo(e.target.value)}
            placeholder="Periodo (ej. Diciembre 2026)"
            className="input-field"
          />
          <input
            type="text"
            value={instruccion}
            onChange={(e) => setInstruccion(e.target.value)}
            placeholder="Instrucción opcional para la IA (ej. enfócate en perfiles TI)..."
            className="input-field sm:col-span-2"
          />
        </div>

        <div className="flex justify-end">
          <button type="submit" disabled={loading} className="btn-primary">
            <Sparkles className="h-4 w-4" />
            {loading ? 'Generando reporte IA...' : 'Generar Reporte con IA'}
          </button>
        </div>
      </form>

      {loading && <LoadingSpinner label="Analizando métricas con analyticsReporterAgent..." />}

      {/* Resultado estructurado del Reporte IA */}
      {report && (
        <div className="card-nexa space-y-5 border-indigo-200">
          <div className="flex flex-col justify-between gap-3 border-b border-indigo-100 pb-4 sm:flex-row sm:items-center">
            <div>
              <span className="rounded-full bg-nexa-soft px-2.5 py-0.5 text-[11px] font-bold text-nexa-primary">
                {report.modelo} · {report.latenciaMs} ms
              </span>
              <h2 className="mt-2 text-lg font-extrabold text-nexa-deep">
                {report.resultado.tituloReporte || 'Reporte Ejecutivo NexaFlow'}
              </h2>
            </div>

            <div className="flex flex-wrap gap-2">
              <button type="button" onClick={downloadMarkdown} className="btn-secondary text-xs">
                <Download className="h-3.5 w-3.5" /> .MD
              </button>
              <button type="button" onClick={downloadJson} className="btn-secondary text-xs">
                <FileJson className="h-3.5 w-3.5" /> .JSON
              </button>
              <button
                type="button"
                onClick={() => window.print()}
                className="btn-primary text-xs"
              >
                <Printer className="h-3.5 w-3.5" /> Imprimir / PDF
              </button>
            </div>
          </div>

          <div className="rounded-xl bg-nexa-soft/70 p-4 text-sm font-medium text-nexa-deep">
            {report.resultado.resumenEjecutivo}
          </div>

          <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
            <div className="rounded-xl border border-emerald-200 bg-emerald-50/50 p-4">
              <h3 className="flex items-center gap-1.5 text-xs font-extrabold uppercase text-emerald-800">
                <CheckCircle2 className="h-4 w-4" /> Indicadores Destacados
              </h3>
              <ul className="mt-2 space-y-1.5 text-xs text-emerald-950">
                {report.resultado.indicadoresDestacados.map((item) => (
                  <li key={item}>• {item}</li>
                ))}
              </ul>
            </div>

            <div className="rounded-xl border border-amber-200 bg-amber-50/50 p-4">
              <h3 className="flex items-center gap-1.5 text-xs font-extrabold uppercase text-amber-800">
                <AlertTriangle className="h-4 w-4" /> Cuellos de Botella
              </h3>
              <ul className="mt-2 space-y-1.5 text-xs text-amber-950">
                {report.resultado.cuellosDeBotella.map((item) => (
                  <li key={item}>• {item}</li>
                ))}
              </ul>
            </div>

            <div className="rounded-xl border border-indigo-200 bg-nexa-soft/50 p-4">
              <h3 className="flex items-center gap-1.5 text-xs font-extrabold uppercase text-nexa-primary">
                <Lightbulb className="h-4 w-4" /> Recomendaciones Accionables
              </h3>
              <ul className="mt-2 space-y-1.5 text-xs text-nexa-deep">
                {report.resultado.recomendacionesAccionables.map((item) => (
                  <li key={item}>• {item}</li>
                ))}
              </ul>
            </div>
          </div>

          <div className="rounded-xl border border-slate-200 bg-slate-50 p-4">
            <h3 className="text-xs font-extrabold uppercase text-slate-500">
              Análisis Narrativo Completo
            </h3>
            <p className="mt-2 whitespace-pre-line text-sm leading-relaxed text-slate-700">
              {report.resultado.reporteNarrativo}
            </p>
          </div>
        </div>
      )}

      {/* Barras de conversión del embudo */}
      <div className="card-nexa space-y-4">
        <div className="flex items-center gap-2">
          <BarChart3 className="h-5 w-5 text-nexa-primary" />
          <h2 className="text-base font-bold text-nexa-slate">Conversión por Etapa del Embudo</h2>
        </div>

        <div className="space-y-3">
          {funnelRows.map((m) => {
            const total = Number(m.total || 0);
            const pct = Math.round((total / maxCount) * 100);
            return (
              <div key={m.etapa_kanban}>
                <div className="mb-1 flex justify-between text-xs font-semibold text-nexa-slate">
                  <span>{m.etapa_kanban}</span>
                  <span>{total} postulaciones</span>
                </div>
                <div className="h-3 w-full overflow-hidden rounded-full bg-nexa-soft">
                  <div
                    className="h-full rounded-full bg-nexa-primary transition-all"
                    style={{ width: `${Math.max(8, pct)}%` }}
                  />
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};

export default ReportsPage;
