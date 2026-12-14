import React, { useState } from 'react';
import { NavLink, Outlet } from 'react-router-dom';
import {
  LayoutDashboard,
  Briefcase,
  Users,
  Columns3,
  CalendarClock,
  ClipboardList,
  Sparkles,
  BarChart3,
  Landmark,
  Scale,
  Settings,
  ShieldCheck,
  Cpu,
  Menu,
  X,
  LogOut,
} from 'lucide-react';
import BrandLogo from '../components/BrandLogo';
import NotificationBell from '../components/NotificationBell';
import ThemeToggle from '../components/ThemeToggle';
import AdminChatbotWidget from '../components/admin/AdminChatbotWidget';
import { useAuth } from '../context/AuthContext';

const TALENT_NAV = [
  { to: '/panel/resumen', label: 'Resumen', icon: LayoutDashboard },
  { to: '/panel/vacantes', label: 'Vacantes', icon: Briefcase },
  { to: '/panel/candidatos', label: 'Candidatos', icon: Users },
  { to: '/panel/embudo', label: 'Embudo Kanban', icon: Columns3 },
  { to: '/panel/calendario', label: 'Calendario', icon: CalendarClock },
  { to: '/panel/evaluaciones', label: 'Evaluaciones', icon: ClipboardList },
  { to: '/panel/asistente', label: 'Copiloto IA', icon: Sparkles },
  { to: '/panel/reportes', label: 'Reportes', icon: BarChart3 },
];

const ADMIN_GOVERNANCE_NAV = [
  { to: '/panel/analitica-ia', label: 'Analítica IA', icon: Cpu },
  { to: '/panel/finanzas', label: 'Finanzas CR', icon: Landmark },
  { to: '/panel/legal', label: 'Legal Ley 8968', icon: Scale },
  { to: '/panel/ajustes', label: 'Ajustes & Roles', icon: Settings },
];

const RecruiterLayout: React.FC = () => {
  const { user, logout } = useAuth();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const isAdmin = user?.rol === 'admin';

  return (
    <div className="flex min-h-screen bg-slate-50 text-nexa-slate">
      {sidebarOpen && (
        <div
          className="fixed inset-0 z-30 bg-nexa-deep/60 backdrop-blur-xs lg:hidden"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      {/* Sidebar diferenciado por rol */}
      <aside
        className={`fixed inset-y-0 left-0 z-40 flex w-64 flex-col text-white transition-transform duration-200 lg:static lg:translate-x-0 ${
          isAdmin ? 'bg-[#16133B]' : 'bg-nexa-deep'
        } ${sidebarOpen ? 'translate-x-0' : '-translate-x-full'}`}
      >
        <div className="flex items-center justify-between border-b border-white/10 px-5 py-4">
          <BrandLogo light size="lg" showSlogan />
          <button
            type="button"
            onClick={() => setSidebarOpen(false)}
            className="rounded-lg p-1.5 text-indigo-200 hover:bg-white/10 lg:hidden"
            aria-label="Cerrar menú"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="px-5 py-3">
          {isAdmin ? (
            <span className="inline-flex items-center gap-1.5 rounded-full border border-amber-400/35 bg-amber-400/15 px-2.5 py-1 text-[11px] font-semibold uppercase tracking-wide text-amber-200">
              <ShieldCheck className="h-3.5 w-3.5" />
              Admin · Plataforma Global
            </span>
          ) : (
            <span className="inline-flex items-center gap-1.5 rounded-full bg-indigo-500/25 px-2.5 py-1 text-[11px] font-semibold uppercase tracking-wide text-indigo-200">
              <Briefcase className="h-3.5 w-3.5" />
              Reclutador · Talento
            </span>
          )}
        </div>

        <nav className="flex-1 space-y-1 overflow-y-auto px-3 pb-4">
          <p className="px-3.5 pb-1 pt-1 text-[10px] font-bold uppercase tracking-wider text-indigo-300/60">
            Operación ATS
          </p>
          {TALENT_NAV.map((item) => {
            const Icon = item.icon;
            return (
              <NavLink
                key={item.to}
                to={item.to}
                onClick={() => setSidebarOpen(false)}
                className={({ isActive }) =>
                  `flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-medium transition-colors ${
                    isActive
                      ? 'bg-nexa-primary text-white shadow-sm'
                      : 'text-indigo-100/80 hover:bg-white/10 hover:text-white'
                  }`
                }
              >
                <Icon className="h-4 w-4 shrink-0" />
                <span className="truncate">{item.label}</span>
              </NavLink>
            );
          })}

          {isAdmin && (
            <div className="mt-4 border-t border-white/10 pt-3">
              <p className="px-3.5 pb-1.5 text-[10px] font-bold uppercase tracking-wider text-amber-300/80">
                Gobernanza · Solo Admin
              </p>
              <div className="space-y-1">
                {ADMIN_GOVERNANCE_NAV.map((item) => {
                  const Icon = item.icon;
                  return (
                    <NavLink
                      key={item.to}
                      to={item.to}
                      onClick={() => setSidebarOpen(false)}
                      className={({ isActive }) =>
                        `flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-medium transition-colors ${
                          isActive
                            ? 'bg-amber-500/25 text-amber-100 ring-1 ring-amber-400/40'
                            : 'text-indigo-100/80 hover:bg-white/10 hover:text-white'
                        }`
                      }
                    >
                      <Icon className="h-4 w-4 shrink-0" />
                      <span className="truncate">{item.label}</span>
                    </NavLink>
                  );
                })}
              </div>
            </div>
          )}
        </nav>

        <div className="border-t border-white/10 p-4">
          <div className="mb-3 rounded-xl bg-white/5 px-3 py-2.5">
            <p className="truncate text-xs font-semibold text-white">{user?.nombre_completo}</p>
            <p className="truncate text-[11px] text-indigo-200">{user?.correo}</p>
          </div>
          <button
            type="button"
            onClick={() => logout()}
            className="flex w-full items-center justify-center gap-2 rounded-xl border border-white/15 px-3 py-2 text-xs font-semibold text-indigo-100 transition-colors hover:bg-white/10"
          >
            <LogOut className="h-4 w-4" />
            Cerrar sesión
          </button>
        </div>
      </aside>

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-20 flex items-center justify-between border-b border-indigo-100 bg-white/95 px-4 py-3 backdrop-blur sm:px-6">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setSidebarOpen(true)}
              className="rounded-lg border border-indigo-100 bg-nexa-soft p-2 text-nexa-primary lg:hidden"
              aria-label="Abrir menú"
            >
              <Menu className="h-5 w-5" />
            </button>
            <div className="flex items-center gap-3">
              <BrandLogo size="sm" />
              <div className="hidden h-7 w-px bg-indigo-200/70 dark:bg-slate-700 sm:block" />
              <div className="hidden sm:block">
                <p className="text-xs font-semibold text-nexa-primary">
                  {isAdmin
                    ? 'NexaFlow Admin — Gobernanza y Control Global'
                    : 'NexaFlow ATS — Portal de Reclutamiento'}
                </p>
                <p className="text-[11px] text-slate-500">
                  {isAdmin
                    ? 'Gestión multi-empresa, cumplimiento Ley N.º 8968 y auditoría IA.'
                    : 'Atracción de talento, embudo Kanban y evaluación de candidatos.'}
                </p>
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <ThemeToggle />
            <NotificationBell portal="reclutador" />
            {isAdmin ? (
              <span className="inline-flex items-center gap-1 rounded-full border border-amber-300 bg-amber-50 px-3 py-1 text-xs font-bold text-amber-800">
                <ShieldCheck className="h-3.5 w-3.5" />
                Administrador
              </span>
            ) : (
              <span className="inline-flex items-center gap-1 rounded-full bg-nexa-soft px-3 py-1 text-xs font-semibold text-nexa-primary">
                <Briefcase className="h-3.5 w-3.5" />
                Reclutador
              </span>
            )}
          </div>
        </header>

        <main className="mx-auto w-full max-w-7xl flex-1 p-4 sm:p-6">
          <Outlet />
        </main>

        <footer className="border-t border-indigo-100/80 bg-white/70 px-4 py-2.5 dark:border-slate-800 dark:bg-slate-900/60 sm:px-6">
          <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-2 text-[11px] text-slate-500 dark:text-slate-400">
            <div className="flex items-center gap-2.5">
              <BrandLogo size="sm" />
              <span className="hidden sm:inline">· Conectamos talento, impulsamos futuro.</span>
            </div>
            <span>© {new Date().getFullYear()} NexaFlow Costa Rica · Ley N.º 8968</span>
          </div>
        </footer>
      </div>

      {/* Copiloto Ejecutivo flotante (visible únicamente para rol 'admin') */}
      <AdminChatbotWidget />
    </div>
  );
};

export default RecruiterLayout;
