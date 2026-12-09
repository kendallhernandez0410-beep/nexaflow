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
  Menu,
  X,
  LogOut,
} from 'lucide-react';
import BrandLogo from '../components/BrandLogo';
import NotificationBell from '../components/NotificationBell';
import ThemeToggle from '../components/ThemeToggle';
import AdminChatbotWidget from '../components/admin/AdminChatbotWidget';
import { useAuth } from '../context/AuthContext';

const RECRUITER_NAV = [
  { to: '/panel/resumen', label: 'Resumen', icon: LayoutDashboard },
  { to: '/panel/vacantes', label: 'Vacantes', icon: Briefcase },
  { to: '/panel/candidatos', label: 'Candidatos', icon: Users },
  { to: '/panel/embudo', label: 'Embudo Kanban', icon: Columns3 },
  { to: '/panel/calendario', label: 'Calendario', icon: CalendarClock },
  { to: '/panel/evaluaciones', label: 'Evaluaciones', icon: ClipboardList },
  { to: '/panel/asistente', label: 'Copiloto IA', icon: Sparkles },
  { to: '/panel/reportes', label: 'Reportes', icon: BarChart3 },
  { to: '/panel/finanzas', label: 'Finanzas CR', icon: Landmark },
  { to: '/panel/legal', label: 'Legal Ley 8968', icon: Scale },
  { to: '/panel/ajustes', label: 'Ajustes & Roles', icon: Settings },
];

const RecruiterLayout: React.FC = () => {
  const { user, logout } = useAuth();
  const [sidebarOpen, setSidebarOpen] = useState(false);

  return (
    <div className="flex min-h-screen bg-slate-50 text-nexa-slate">
      {sidebarOpen && (
        <div
          className="fixed inset-0 z-30 bg-nexa-deep/60 backdrop-blur-xs lg:hidden"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      {/* Sidebar Índigo Profundo #1E1B4B */}
      <aside
        className={`fixed inset-y-0 left-0 z-40 flex w-64 flex-col bg-nexa-deep text-white transition-transform duration-200 lg:static lg:translate-x-0 ${
          sidebarOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        <div className="flex items-center justify-between border-b border-white/10 px-5 py-4">
          <BrandLogo light />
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
          <span className="inline-block rounded-full bg-indigo-500/25 px-2.5 py-1 text-[11px] font-semibold uppercase tracking-wide text-indigo-200">
            Panel {user?.rol === 'admin' ? 'Administrador' : 'Reclutador'}
          </span>
        </div>

        <nav className="flex-1 space-y-1 overflow-y-auto px-3 pb-4">
          {RECRUITER_NAV.map((item) => {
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
            <div>
              <p className="text-xs font-semibold text-nexa-primary">
                NexaFlow ATS — Gestión Corporativa
              </p>
              <p className="text-[11px] text-slate-500">Conectamos talento, impulsamos futuro.</p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <ThemeToggle />
            <NotificationBell portal="reclutador" />
            <span className="rounded-full bg-nexa-soft px-3 py-1 text-xs font-semibold capitalize text-nexa-primary">
              {user?.rol}
            </span>
          </div>
        </header>

        <main className="mx-auto w-full max-w-7xl flex-1 p-4 sm:p-6">
          <Outlet />
        </main>
      </div>

      {/* Copiloto Ejecutivo flotante (visible únicamente para rol 'admin') */}
      <AdminChatbotWidget />
    </div>
  );
};

export default RecruiterLayout;
