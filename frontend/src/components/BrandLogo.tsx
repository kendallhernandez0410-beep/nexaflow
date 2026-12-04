import React from 'react';
import { Sparkles } from 'lucide-react';

interface BrandLogoProps {
  light?: boolean;
  showSlogan?: boolean;
}

const BrandLogo: React.FC<BrandLogoProps> = ({ light = false, showSlogan = false }) => (
  <div className="flex items-center gap-2.5">
    <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-nexa-primary text-white shadow-md shadow-indigo-500/30">
      <Sparkles className="h-5 w-5" />
    </div>
    <div className="min-w-0">
      <div className="flex items-baseline gap-1.5">
        <span
          className={`text-lg font-extrabold tracking-tight ${
            light ? 'text-white' : 'text-nexa-deep'
          }`}
        >
          NexaFlow
        </span>
        <span
          className={`rounded-md px-1.5 py-0.5 text-[10px] font-bold uppercase tracking-wider ${
            light
              ? 'bg-indigo-500/30 text-indigo-200'
              : 'bg-nexa-soft text-nexa-primary'
          }`}
        >
          CR
        </span>
      </div>
      {showSlogan && (
        <p className={`text-xs ${light ? 'text-indigo-200' : 'text-slate-500'}`}>
          Conectamos talento, impulsamos futuro.
        </p>
      )}
    </div>
  </div>
);

export default BrandLogo;
