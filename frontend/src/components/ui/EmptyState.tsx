import React from 'react';

interface EmptyStateProps {
  icon: React.ReactNode;
  title: string;
  description: string;
  actionLabel?: string;
  onAction?: () => void;
}

const EmptyState: React.FC<EmptyStateProps> = ({
  icon,
  title,
  description,
  actionLabel,
  onAction,
}) => (
  <div className="flex flex-col items-center justify-center rounded-2xl border border-indigo-200/80 bg-nexa-soft/65 px-6 py-12 text-center shadow-xs">
    <div className="flex h-14 w-14 items-center justify-center rounded-2xl border border-indigo-200 bg-white text-nexa-primary shadow-sm">
      {icon}
    </div>
    <h3 className="mt-4 text-base font-extrabold text-nexa-deep">{title}</h3>
    <p className="mt-1.5 max-w-md text-xs leading-relaxed text-slate-600">{description}</p>
    {actionLabel && onAction && (
      <button type="button" onClick={onAction} className="btn-primary mt-5 text-xs">
        {actionLabel}
      </button>
    )}
  </div>
);

export default EmptyState;
