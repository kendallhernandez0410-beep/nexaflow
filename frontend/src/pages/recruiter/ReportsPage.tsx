import React, { useState } from 'react';
import { BarChart3, Sparkles, Download } from 'lucide-react';
import axiosClient from '../../api/axiosClient';
import { useAppData } from '../../context/AppDataContext';
import { useToast } from '../../context/ToastContext';
import LoadingSpinner from '../../components/LoadingSpinner';
import { KanbanStage } from '../../types';

const STAGES: KanbanStage[] = ['Postulados', 'Preselección', 'Entrevista', 'Oferta'];

const ReportsPage: React.FC = () => {
  const { candidates } = useAppData();
  const toast = useToast();

  const [loading, setLoading] = useState(false);
  const [narrative, setNarrative] = useState<string>('');

  const metrics = STAGES.map((stage) => ({
    etapa_kanban: stage,
    total: candidates.filter((c) => c.etapa === stage).length,
  }));

  const maxCount = Math.max(1, ...metrics.map((m) => m.total));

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
    } catch {
      setNarrative(
        `Resumen Ejecutivo (modo respaldo — configura AI_API_KEY en backend/.env para IA en vivo):\n\nEl embudo actual registra ${candidates.length} candidatos activos distribuidos en 4 etapas. La tasa de avance hacia Entrevista/Oferta refleja un filtrado técnico efectivo asistido por IA.\n\nRecomendaciones:\n• Automatizar recordatorios de entrevista vía n8n.\n• Priorizar candidatos con ajuste IA superior al 85% para reducir el tiempo de contratación.`
      );
      toast.info('Reporte generado en modo respaldo');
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

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-extrabold text-nexa-slate">Reportes y People Analytics</h1>
          <p className="text-sm text-slate-500">
            Métricas de conversión del embudo, análisis ejecutivo con IA y exportación a CSV.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <button type="button" onClick={handleExportCsv} className="btn-secondary shrink-0">
            <Download className="h-4 w-4" /> Exportar CSV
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
    </div>
  );
};

export default ReportsPage;
