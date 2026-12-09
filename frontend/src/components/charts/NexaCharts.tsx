import React from 'react';

export interface ChartDatum {
  label: string;
  value: number;
  color?: string;
  helper?: string;
}

const DEFAULT_PALETTE = ['#1E1B4B', '#4338CA', '#818CF8', '#10B981', '#F59E0B', '#6366F1'];

export const VerticalBarChart: React.FC<{
  data: ChartDatum[];
  height?: number;
  unit?: string;
}> = ({ data, height = 180, unit = '' }) => {
  const maxVal = Math.max(1, ...data.map((d) => d.value));

  return (
    <div className="w-full">
      <div
        className="flex items-end justify-around gap-3 border-b border-slate-200 px-2 pt-4"
        style={{ height }}
      >
        {data.map((item, idx) => {
          const pct = Math.max(6, Math.round((item.value / maxVal) * 100));
          const color = item.color || DEFAULT_PALETTE[idx % DEFAULT_PALETTE.length];
          return (
            <div key={item.label} className="flex h-full flex-1 flex-col items-center justify-end">
              <span className="mb-1 text-xs font-extrabold text-nexa-deep">
                {item.value}
                {unit}
              </span>
              <div
                className="w-full max-w-[54px] rounded-t-xl transition-all duration-500"
                style={{ height: `${pct}%`, backgroundColor: color }}
                title={`${item.label}: ${item.value}${unit}`}
              />
            </div>
          );
        })}
      </div>
      <div className="mt-2 flex justify-around gap-2 px-2">
        {data.map((item) => (
          <div key={item.label} className="flex-1 text-center">
            <p className="truncate text-[11px] font-semibold text-slate-600">{item.label}</p>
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
          <span className="text-2xl font-extrabold text-nexa-deep">{total}</span>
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
              <span className="truncate font-semibold text-nexa-slate">{item.label}</span>
              <span className="shrink-0 font-extrabold text-nexa-deep">
                {item.value}
                {unit}
              </span>
            </div>
            <div className="h-2.5 w-full overflow-hidden rounded-full bg-[#EEF2FF]">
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
