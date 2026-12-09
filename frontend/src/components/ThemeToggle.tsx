import React from 'react';
import { Moon, Sun } from 'lucide-react';
import { useTheme } from '../context/ThemeContext';

interface ThemeToggleProps {
  compact?: boolean;
  className?: string;
}

const ThemeToggle: React.FC<ThemeToggleProps> = ({ compact = false, className = '' }) => {
  const { isDark, toggleTheme } = useTheme();

  return (
    <button
      type="button"
      onClick={toggleTheme}
      title={isDark ? 'Cambiar a modo claro' : 'Cambiar a modo oscuro'}
      aria-label={isDark ? 'Cambiar a modo claro' : 'Cambiar a modo oscuro'}
      className={`inline-flex items-center justify-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-semibold transition-colors ${
        isDark
          ? 'border-slate-700 bg-slate-800 text-amber-300 hover:border-nexa-glow hover:bg-slate-700'
          : 'border-indigo-200 bg-indigo-50 text-nexa-deep hover:border-nexa-primary hover:bg-indigo-100'
      } ${className}`}
    >
      {isDark ? (
        <Sun className="h-4 w-4 text-amber-400" />
      ) : (
        <Moon className="h-4 w-4 text-nexa-primary" />
      )}
      {!compact && <span className="hidden sm:inline">{isDark ? 'Modo claro' : 'Modo oscuro'}</span>}
    </button>
  );
};

export default ThemeToggle;
