import React from 'react';

export interface ChartDatum {
  label: string;
  value: number;
  color?: string;
  helper?: string;
}

const DEFAULT_PALETTE = ['#6366F1', '#4338CA', '#818CF8', '#10B981', '#F59E0B', '#0EA5E9'];

export const VerticalBarChart: React.FC<{
  data: ChartDatum[];
  height?: number;
  unit?: string;
}> = ({ data, height = 180, unit = '' }) => {
  const maxVal = Math.max(1, ...data.map((d) => d.value));

  return (
    <div className="w-full">
      <div
        className="flex items-end justify-around gap-3 border-b border-slate-200 px-2 pt-4 dark:border-slate-700"
        style={{ height }}
      >
        {data.map((item, idx) => {
          const pct = item.value === 0 ? 4 : Math.max(10, Math.round((item.value / maxVal) * 100));
          const color = item.color || DEFAULT_PALETTE[idx % DEFAULT_PALETTE.length];
          return (
            <div key={item.label} className="flex h-full flex-1 flex-col items-center justify-end">
              <span className="mb-1 text-xs font-extrabold text-nexa-slate">
                {item.value}
                {unit}
              </span>
              <div
                className="w-full max-w-[48px] rounded-t-lg transition-all duration-500"
                style={{ height: `${pct}%`, backgroundColor: color, opacity: item.value === 0 ? 0.35 : 1 }}
                title={`${item.label}: ${item.value}${unit}`}
              />
            </div>
          );
        })}
      </div>
      <div className="mt-2.5 flex justify-around gap-2 px-2">
        {data.map((item) => (
          <div key={item.label} className="min-w-0 flex-1 text-center">
            <p className="truncate text-[11px] font-semibold text-slate-600 dark:text-slate-300">
              {item.label}
            </p>
            {item.helper && <p className="text-[10px] text-slate-400">{item.helper}</p>}
          </div>
        ))}
      </div>
    </div>
  );
};

export const DonutChart: React.FC<{
  data: ChartDatum[];
  centerLabel?: string;
  size?: number;
}> = ({ data, centerLabel = 'Total', size = 156 }) => {
  const total = data.reduce((sum, d) => sum + d.value, 0);
  const strokeWidth = 22;
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;

  let cumulative = 0;

  return (
    <div className="flex flex-col items-center gap-4 sm:flex-row">
      <div className="relative shrink-0" style={{ width: size, height: size }}>
        <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} className="-rotate-90">
          <circle
            cx={size / 2}
            cy={size / 2}
            r={radius}
            fill="none"
            stroke="#EEF2FF"
            strokeWidth={strokeWidth}
          />
          {total > 0 &&
            data.map((item, idx) => {
              const fraction = item.value / total;
              const dash = fraction * circumference;
              const offset = -cumulative * circumference;
              cumulative += fraction;
              const color = item.color || DEFAULT_PALETTE[idx % DEFAULT_PALETTE.length];
              return (
                <circle
                  key={item.label}
                  cx={size / 2}
                  cy={size / 2}
                  r={radius}
                  fill="none"
                  stroke={color}
                  strokeWidth={strokeWidth}
                  strokeDasharray={`${dash} ${circumference - dash}`}
                  strokeDashoffset={offset}
                  strokeLinecap="butt"
                />
              );
            })}
        </svg>
        <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center text-center">
          <span className="text-2xl font-extrabold text-nexa-slate">{total}</span>
          <span className="text-[10px] font-bold uppercase text-slate-400">{centerLabel}</span>
        </div>
      </div>

      <div className="w-full flex-1 space-y-2">
        {data.map((item, idx) => {
          const pct = total > 0 ? Math.round((item.value / total) * 100) : 0;
          const color = item.color || DEFAULT_PALETTE[idx % DEFAULT_PALETTE.length];
          return (
            <div key={item.label} className="flex items-center justify-between text-xs">
              <span className="flex items-center gap-2 font-semibold text-slate-700">
                <span
                  className="inline-block h-2.5 w-2.5 rounded-full"
                  style={{ backgroundColor: color }}
                />
                {item.label}
              </span>
              <span className="font-bold text-nexa-deep">
                {item.value}{' '}
                <span className="font-normal text-slate-400">({pct}%)</span>
              </span>
            </div>
          );
        })}
      </div>
    </div>
  );
};

export const HorizontalBarChart: React.FC<{
  data: ChartDatum[];
  unit?: string;
}> = ({ data, unit = '' }) => {
  const maxVal = Math.max(1, ...data.map((d) => d.value));

  if (data.length === 0) {
    return (
      <p className="py-6 text-center text-xs text-slate-400">
        Sin datos registrados todavía para esta gráfica.
      </p>
    );
  }

  return (
    <div className="space-y-3">
      {data.map((item, idx) => {
        const pct = Math.max(6, Math.round((item.value / maxVal) * 100));
        const color = item.color || DEFAULT_PALETTE[idx % DEFAULT_PALETTE.length];
        return (
          <div key={item.label}>
            <div className="mb-1 flex items-center justify-between gap-2 text-xs">
              <span className="truncate font-semibold text-nexa-slate" title={item.label}>
                {item.label}
              </span>
              <span className="shrink-0 font-extrabold text-nexa-primary dark:text-indigo-300">
                {item.value}
                {unit}
              </span>
            </div>
            <div className="h-2 w-full overflow-hidden rounded-full bg-indigo-100 dark:bg-slate-800">
              <div
                className="h-full rounded-full transition-all duration-500"
                style={{ width: `${pct}%`, backgroundColor: color }}
              />
            </div>
          </div>
        );
      })}
    </div>
  );
};

export const RadialGaugeChart: React.FC<{
  value: number;
  label: string;
  subtitle?: string;
  color?: string;
}> = ({ value, label, subtitle, color = '#4338CA' }) => {
  const clamped = Math.min(100, Math.max(0, Math.round(value)));
  const size = 136;
  const strokeWidth = 14;
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;
  const offset = circumference - (clamped / 100) * circumference;

  return (
    <div className="flex flex-col items-center text-center">
      <div className="relative" style={{ width: size, height: size }}>
        <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} className="-rotate-90">
          <circle
            cx={size / 2}
            cy={size / 2}
            r={radius}
            fill="none"
            stroke="#EEF2FF"
            strokeWidth={strokeWidth}
          />
          <circle
            cx={size / 2}
            cy={size / 2}
            r={radius}
            fill="none"
            stroke={color}
            strokeWidth={strokeWidth}
            strokeDasharray={circumference}
            strokeDashoffset={offset}
            strokeLinecap="round"
          />
        </svg>
        <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
          <span className="text-2xl font-extrabold text-nexa-deep">{clamped}%</span>
        </div>
      </div>
      <p className="mt-2 text-xs font-bold text-nexa-slate">{label}</p>
      {subtitle && <p className="text-[11px] text-slate-500">{subtitle}</p>}
    </div>
  );
};

export const LineChart: React.FC<{
  data: ChartDatum[];
  height?: number;
  color?: string;
  ariaLabel?: string;
}> = ({ data, height = 210, color = '#4338CA', ariaLabel = 'Gráfica de tendencia temporal' }) => {
  if (!data.length) {
    return (
      <div className="flex h-44 items-center justify-center rounded-xl border border-dashed border-slate-200 text-xs text-slate-500">
        Sin datos para graficar.
      </div>
    );
  }

  const width = 640;
  const padLeft = 36;
  const padRight = 16;
  const padTop = 18;
  const padBottom = 34;
  const plotW = width - padLeft - padRight;
  const plotH = height - padTop - padBottom;
  const maxVal = Math.max(1, ...data.map((d) => d.value));

  const points = data.map((d, idx) => {
    const x =
      data.length === 1
        ? padLeft + plotW / 2
        : padLeft + (idx / (data.length - 1)) * plotW;
    const y = padTop + plotH - (d.value / maxVal) * plotH;
    return { x, y, label: d.label, value: d.value };
  });

  const linePath = points
    .map((p, idx) => `${idx === 0 ? 'M' : 'L'} ${p.x.toFixed(1)} ${p.y.toFixed(1)}`)
    .join(' ');
  const areaPath = `${linePath} L ${points[points.length - 1].x.toFixed(1)} ${(
    padTop + plotH
  ).toFixed(1)} L ${points[0].x.toFixed(1)} ${(padTop + plotH).toFixed(1)} Z`;

  const gridLevels = maxVal <= 1 ? [0, 1] : [0, 0.5, 1];
  const labelStep = Math.max(1, Math.ceil(data.length / 6));

  return (
    <div className="w-full overflow-x-auto">
      <svg
        viewBox={`0 0 ${width} ${height}`}
        className="h-auto w-full min-w-[320px]"
        role="img"
        aria-label={ariaLabel}
      >
        <defs>
          <linearGradient id="nexaLineAreaGrad" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={color} stopOpacity="0.28" />
            <stop offset="100%" stopColor={color} stopOpacity="0.02" />
          </linearGradient>
        </defs>

        {gridLevels.map((lvl) => {
          const y = padTop + plotH - lvl * plotH;
          const tickVal = Math.round(maxVal * lvl);
          return (
            <g key={lvl}>
              <line
                x1={padLeft}
                y1={y}
                x2={width - padRight}
                y2={y}
                stroke="currentColor"
                strokeOpacity="0.14"
                strokeDasharray="3 3"
              />
              <text
                x={padLeft - 8}
                y={y + 4}
                textAnchor="end"
                fontSize="10"
                fill="currentColor"
                fillOpacity="0.65"
              >
                {tickVal}
              </text>
            </g>
          );
        })}

        <path d={areaPath} fill="url(#nexaLineAreaGrad)" />
        <path
          d={linePath}
          fill="none"
          stroke={color}
          strokeWidth="2.5"
          strokeLinejoin="round"
          strokeLinecap="round"
        />

        {points.map((p, idx) => (
          <g key={`${p.label}-${idx}`}>
            <circle cx={p.x} cy={p.y} r={p.value > 0 ? 3.5 : 2} fill={color}>
              <title>{`${p.label}: ${p.value}`}</title>
            </circle>
            {(idx % labelStep === 0 || idx === points.length - 1) && (
              <text
                x={p.x}
                y={height - 10}
                textAnchor="middle"
                fontSize="10"
                fill="currentColor"
                fillOpacity="0.7"
              >
                {p.label.slice(5)}
              </text>
            )}
          </g>
        ))}
      </svg>
    </div>
  );
};
