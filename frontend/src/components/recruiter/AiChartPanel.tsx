import React, { useRef, useState } from 'react';
import { BarChart3, Download, ImageDown, Loader2, Sparkles, AlertCircle, Info } from 'lucide-react';
import axiosClient from '../../api/axiosClient';
import { useToast } from '../../context/ToastContext';

interface ChartSeries {
  nombre: string;
  datos: number[];
}

interface ChartMetricInfo {
  id: string;
  descripcion: string;
}

interface ChartResult {
  valido: boolean;
  mensaje?: string;
  metricasDisponibles?: ChartMetricInfo[];
  metrica?: string;
  titulo: string;
  tipoGrafica: 'bar' | 'line' | 'pie';
  etiquetas: string[];
  series: ChartSeries[];
  resumen: string;
  modelo?: string | null;
}

const EXAMPLE_QUESTIONS = [
  '¿Cuántas postulaciones hay por etapa del embudo?',
  'Muéstrame las postulaciones por día de los últimos 30 días',
  '¿Cuál es el ajuste IA promedio por vacante?',
  '¿Qué agentes de IA se han usado más?',
];

const PALETTE = ['#4338CA', '#818CF8', '#0EA5E9', '#10B981', '#F59E0B', '#EC4899', '#1E1B4B', '#6366F1'];

const truncateLabel = (str: string, max = 18) =>
  str.length > max ? `${str.slice(0, max - 1)}…` : str;

const AiChartPanel: React.FC = () => {
  const toast = useToast();
  const svgRef = useRef<SVGSVGElement | null>(null);

  const [pregunta, setPregunta] = useState('');
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [result, setResult] = useState<ChartResult | null>(null);

  const executeQuery = async (text: string) => {
    const clean = text.trim();
    if (!clean) return;

    setPregunta(clean);
    setLoading(true);
    setErrorMsg(null);

    try {
      const { data } = await axiosClient.post('/agents/graficos', { pregunta: clean });
      if (data?.ok && data.data) {
        setResult(data.data as ChartResult);
      }
    } catch (err: unknown) {
      const errObj = err as {
        code?: string;
        message?: string;
        response?: { status?: number; data?: { error?: { message?: string }; mensaje?: string } };
      };
      const msg =
        errObj?.response?.data?.error?.message ||
        errObj?.response?.data?.mensaje ||
        (errObj?.code === 'ECONNABORTED'
          ? 'La consulta tardó demasiado en responder. Intenta nuevamente.'
          : errObj?.response?.status
            ? `Error HTTP ${errObj.response.status} al generar la gráfica.`
            : 'No se pudo generar la gráfica en este momento.');
      setErrorMsg(msg);
      toast.error('Error al consultar datos', msg);
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    executeQuery(pregunta);
  };

  const handleDownloadCsv = () => {
    if (!result || !result.etiquetas.length) return;
    const serie = result.series[0] || { nombre: 'Valor', datos: [] };
    const rows = [
      ['Etiqueta', serie.nombre].join(','),
      ...result.etiquetas.map((label, idx) => {
        const safeLabel = `"${String(label).replace(/"/g, '""')}"`;
        return `${safeLabel},${serie.datos[idx] ?? 0}`;
      }),
    ];
    const blob = new Blob([`\uFEFF${rows.join('\r\n')}\r\n`], {
      type: 'text/csv;charset=utf-8;',
    });
    const url = window.URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `grafica-${result.metrica || 'nexaflow'}.csv`;
    document.body.appendChild(link);
    link.click();
    link.remove();
    window.URL.revokeObjectURL(url);
    toast.success('CSV descargado', 'Datos de la gráfica exportados correctamente.');
  };

  const handleDownloadPng = () => {
    const svgEl = svgRef.current;
    if (!svgEl || !result) return;

    const serializer = new XMLSerializer();
    const svgString = serializer.serializeToString(svgEl);
    const svgBlob = new Blob([svgString], { type: 'image/svg+xml;charset=utf-8' });
    const url = window.URL.createObjectURL(svgBlob);

    const img = new Image();
    img.onload = () => {
      const canvas = document.createElement('canvas');
      canvas.width = 960;
      canvas.height = 480;
      const ctx = canvas.getContext('2d');
      if (ctx) {
        ctx.fillStyle = '#FFFFFF';
        ctx.fillRect(0, 0, canvas.width, canvas.height);
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
        const pngUrl = canvas.toDataURL('image/png');
        const link = document.createElement('a');
        link.href = pngUrl;
        link.download = `grafica-${result.metrica || 'nexaflow'}.png`;
        document.body.appendChild(link);
        link.click();
        link.remove();
        toast.success('Imagen PNG descargada', 'Gráfica exportada en alta resolución.');
      }
      window.URL.revokeObjectURL(url);
    };
    img.src = url;
  };

  const renderSvgChart = () => {
    if (!result || !result.valido || result.etiquetas.length === 0) return null;
    const labels = result.etiquetas;
    const values = result.series[0]?.datos || [];
    const maxVal = Math.max(1, ...values);

    if (result.tipoGrafica === 'pie') {
      const total = Math.max(1, values.reduce((a, b) => a + b, 0));
      let cumulative = 0;
      const cx = 190;
      const cy = 165;
      const r = 115;

      const slices = values.map((val, idx) => {
        const startAngle = (cumulative / total) * Math.PI * 2 - Math.PI / 2;
        cumulative += val;
        const endAngle = (cumulative / total) * Math.PI * 2 - Math.PI / 2;
        const largeArc = endAngle - startAngle > Math.PI ? 1 : 0;
        const x1 = cx + r * Math.cos(startAngle);
        const y1 = cy + r * Math.sin(startAngle);
        const x2 = cx + r * Math.cos(endAngle);
        const y2 = cy + r * Math.sin(endAngle);

        const d =
          values.length === 1
            ? `M ${cx} ${cy - r} A ${r} ${r} 0 1 1 ${cx - 0.01} ${cy - r} Z`
            : `M ${cx} ${cy} L ${x1} ${y1} A ${r} ${r} 0 ${largeArc} 1 ${x2} ${y2} Z`;
        return { d, color: PALETTE[idx % PALETTE.length], label: labels[idx], val };
      });

      return (
        <svg
          ref={svgRef}
          viewBox="0 0 680 340"
          className="h-auto w-full rounded-xl border border-indigo-100 bg-white p-2"
          role="img"
          aria-label={result.titulo}
        >
          <text x="20" y="26" fill="#0F172A" fontSize="14" fontWeight="700">
            {result.titulo}
          </text>
          {slices.map((s, idx) => (
            <path key={idx} d={s.d} fill={s.color} stroke="#FFFFFF" strokeWidth="2" />
          ))}
          {slices.map((s, idx) => (
            <g key={`leg-${idx}`} transform={`translate(350, ${58 + idx * 24})`}>
              <rect width="12" height="12" rx="3" fill={s.color} />
              <text x="18" y="10" fill="#334155" fontSize="11" fontWeight="600">
                {truncateLabel(s.label, 28)} ({s.val})
              </text>
            </g>
          ))}
        </svg>
      );
    }

    if (result.tipoGrafica === 'line') {
      const chartLeft = 56;
      const chartTop = 44;
      const chartWidth = 590;
      const chartHeight = 220;
      const stepX = labels.length > 1 ? chartWidth / (labels.length - 1) : chartWidth / 2;

      const points = values.map((val, idx) => {
        const x = labels.length > 1 ? chartLeft + idx * stepX : chartLeft + chartWidth / 2;
        const y = chartTop + chartHeight - (val / maxVal) * (chartHeight - 16);
        return { x, y, val, label: labels[idx] };
      });

      const polylinePoints = points.map((p) => `${p.x},${p.y}`).join(' ');

      return (
        <svg
          ref={svgRef}
          viewBox="0 0 680 340"
          className="h-auto w-full rounded-xl border border-indigo-100 bg-white p-2"
          role="img"
          aria-label={result.titulo}
        >
          <text x="20" y="26" fill="#0F172A" fontSize="14" fontWeight="700">
            {result.titulo}
          </text>
          <line
            x1={chartLeft}
            y1={chartTop + chartHeight}
            x2={chartLeft + chartWidth}
            y2={chartTop + chartHeight}
            stroke="#CBD5E1"
            strokeWidth="1.5"
          />
          {points.length > 1 && (
            <polyline
              fill="none"
              stroke="#4338CA"
              strokeWidth="3"
              strokeLinecap="round"
              strokeLinejoin="round"
              points={polylinePoints}
            />
          )}
          {points.map((p, idx) => (
            <g key={idx}>
              <circle cx={p.x} cy={p.y} r="5" fill="#4338CA" stroke="#FFFFFF" strokeWidth="2" />
              <text x={p.x} y={p.y - 10} textAnchor="middle" fill="#1E1B4B" fontSize="11" fontWeight="700">
                {p.val}
              </text>
              <text
                x={p.x}
                y={chartTop + chartHeight + 20}
                textAnchor="middle"
                fill="#475569"
                fontSize="10"
              >
                {truncateLabel(p.label, 12)}
              </text>
            </g>
          ))}
        </svg>
      );
    }

    // Gráfica de barras ('bar')
    const chartLeft = 48;
    const chartTop = 48;
    const chartWidth = 600;
    const chartHeight = 210;
    const slotW = chartWidth / Math.max(1, labels.length);
    const barW = Math.min(54, Math.max(18, slotW * 0.58));

    return (
      <svg
        ref={svgRef}
        viewBox="0 0 680 340"
        className="h-auto w-full rounded-xl border border-indigo-100 bg-white p-2"
        role="img"
        aria-label={result.titulo}
      >
        <text x="20" y="26" fill="#0F172A" fontSize="14" fontWeight="700">
          {result.titulo}
        </text>
        <line
          x1={chartLeft}
          y1={chartTop + chartHeight}
          x2={chartLeft + chartWidth}
          y2={chartTop + chartHeight}
          stroke="#CBD5E1"
          strokeWidth="1.5"
        />
        {values.map((val, idx) => {
          const barH = Math.max(4, (val / maxVal) * (chartHeight - 16));
          const x = chartLeft + idx * slotW + (slotW - barW) / 2;
          const y = chartTop + chartHeight - barH;
          return (
            <g key={idx}>
              <rect
                x={x}
                y={y}
                width={barW}
                height={barH}
                rx="6"
                fill={PALETTE[idx % PALETTE.length]}
              />
              <text
                x={x + barW / 2}
                y={y - 6}
                textAnchor="middle"
                fill="#1E1B4B"
                fontSize="11"
                fontWeight="700"
              >
                {val}
              </text>
              <text
                x={x + barW / 2}
                y={chartTop + chartHeight + 18}
                textAnchor="middle"
                fill="#475569"
                fontSize="10"
              >
                {truncateLabel(labels[idx], 14)}
              </text>
            </g>
          );
        })}
      </svg>
    );
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center gap-2">
        <BarChart3 className="h-4 w-4 text-nexa-primary" />
        <p className="text-xs font-bold text-nexa-slate">
          Pregunta sobre tus datos en lenguaje natural (consultas parametrizadas seguras por empresa)
        </p>
      </div>

      {/* 4 ejemplos clicables */}
      <div className="flex flex-wrap gap-2">
        {EXAMPLE_QUESTIONS.map((q) => (
          <button
            key={q}
            type="button"
            disabled={loading}
            onClick={() => executeQuery(q)}
            className="rounded-full border border-indigo-200 bg-nexa-soft px-3 py-1.5 text-[11px] font-semibold text-nexa-primary transition-colors hover:bg-indigo-100 disabled:opacity-50"
          >
            {q}
          </button>
        ))}
      </div>

      <form onSubmit={handleSubmit} className="flex flex-col gap-2 sm:flex-row">
        <input
          type="text"
          maxLength={300}
          value={pregunta}
          onChange={(e) => setPregunta(e.target.value)}
          placeholder="Ej. ¿Cómo está el embudo por etapa o el ajuste IA promedio por vacante?"
          className="input-field flex-1"
        />
        <button type="submit" disabled={loading || !pregunta.trim()} className="btn-primary shrink-0">
          {loading ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin" /> Generando...
            </>
          ) : (
            <>
              <Sparkles className="h-4 w-4" /> Generar gráfica
            </>
          )}
        </button>
      </form>

      {errorMsg && (
        <div className="flex items-start gap-2 rounded-xl border border-rose-200 bg-rose-50 p-3 text-xs text-rose-700">
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
          <span>{errorMsg}</span>
        </div>
      )}

      {result && !result.valido && (
        <div className="space-y-2 rounded-xl border border-amber-200 bg-amber-50 p-4 text-xs text-amber-900">
          <p className="flex items-center gap-1.5 font-bold">
            <Info className="h-4 w-4 shrink-0" /> {result.mensaje}
          </p>
          {result.metricasDisponibles && result.metricasDisponibles.length > 0 && (
            <ul className="list-disc space-y-1 pl-5">
              {result.metricasDisponibles.map((m) => (
                <li key={m.id}>
                  <strong>{m.id}:</strong> {m.descripcion}
                </li>
              ))}
            </ul>
          )}
        </div>
      )}

      {result && result.valido && (
        <div className="space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-indigo-100 bg-nexa-soft/60 px-4 py-3">
            <div>
              <p className="text-xs font-extrabold text-nexa-deep">{result.titulo}</p>
              <p className="mt-0.5 text-xs text-slate-600">{result.resumen}</p>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                disabled={result.etiquetas.length === 0}
                onClick={handleDownloadPng}
                className="btn-secondary text-xs"
              >
                <ImageDown className="h-3.5 w-3.5" /> Descargar PNG
              </button>
              <button
                type="button"
                disabled={result.etiquetas.length === 0}
                onClick={handleDownloadCsv}
                className="btn-secondary text-xs"
              >
                <Download className="h-3.5 w-3.5" /> Descargar CSV
              </button>
            </div>
          </div>

          {result.etiquetas.length > 0 ? (
            renderSvgChart()
          ) : (
            <div className="rounded-xl border border-dashed border-indigo-200 py-8 text-center text-xs text-slate-500">
              No hay datos registrados para graficar en el periodo o filtro seleccionado.
            </div>
          )}
        </div>
      )}
    </div>
  );
};

export default AiChartPanel;
