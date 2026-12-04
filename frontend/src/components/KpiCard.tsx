import React from 'react';

interface KpiCardProps {
  label: string;
  value: string | number;
  subtitle?: string;
  icon: React.ReactNode;
}

const KpiCard: React.FC<KpiCardProps> = ({ label, value, subtitle, icon }) => (
  <div className="card-nexa flex items-start justify-between gap-3 transition-shadow hover:shadow-md">
    <div className="min-w-0">
      <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">{label}</p>
      <p className="mt-1.5 text-2xl font-extrabold text-nexa-slate">{value}</p>
      {subtitle && <p className="mt-1 text-xs text-slate-500">{subtitle}</p>}
    </div>
    <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-nexa-soft text-nexa-primary">
      {icon}
    </div>
  </div>
);

export default KpiCard;
