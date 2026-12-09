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
      className={`inline-flex items-center justify-center gap-1.5 rounded-xl border border-indigo-200 bg-white px-2.5 py-2 text-xs font-semibold text-nexa-slate transition-colors hover:border-nexa-primary hover:bg-nexa-soft dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 dark:hover:border-nexa-glow dark:hover:bg-slate-700 ${className}`}
    >
      {isDark ? (
        <Sun className="h-4 w-4 text-amber-400" />
      ) : (
        <Moon className="h-4 w-4 text-nexa-primary" />
      )}
      {!compact && <span className="hidden sm:inline">{isDark ? 'Claro' : 'Oscuro'}</span>}
    </button>
  );
};

export default ThemeToggle;
