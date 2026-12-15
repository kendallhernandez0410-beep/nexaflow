import React, { useState } from 'react';
import { NavLink, Outlet } from 'react-router-dom';
import {
  LayoutDashboard,
  Briefcase,
  Compass,
  Bookmark,
  FileCheck2,
  CalendarDays,
  ClipboardCheck,
  MessageSquare,
  UserCircle2,
  Bot,
  ShieldCheck,
  Menu,
  X,
  LogOut,
} from 'lucide-react';
import BrandLogo from '../components/BrandLogo';
import NotificationBell from '../components/NotificationBell';
import ThemeToggle from '../components/ThemeToggle';
import AdminChatbotWidget from '../components/admin/AdminChatbotWidget';
import { useAuth } from '../context/AuthContext';

const CANDIDATE_NAV = [
  { to: '/inicio', label: 'Inicio', icon: LayoutDashboard },
  { to: '/vacantes', label: 'Vacantes', icon: Briefcase },
  { to: '/mi-ruta-profesional', label: 'Mi Ruta Profesional', icon: Compass },
  { to: '/guardadas', label: 'Guardadas', icon: Bookmark },
  { to: '/mis-postulaciones', label: 'Mis Postulaciones', icon: FileCheck2 },
  { to: '/entrevistas', label: 'Entrevistas', icon: CalendarDays },
  { to: '/evaluaciones', label: 'Evaluaciones', icon: ClipboardCheck },
  { to: '/mensajes', label: 'Mensajes', icon: MessageSquare },
  { to: '/mi-perfil', label: 'Mi Perfil', icon: UserCircle2 },
  { to: '/ayuda', label: 'Coach IA & Ayuda', icon: Bot },
  { to: '/privacidad', label: 'Privacidad ARCO', icon: ShieldCheck },
];

const CandidateLayout: React.FC = () => {
  const { user, logout } = useAuth();
  const [sidebarOpen, setSidebarOpen] = useState(false);

  return (
    <div className="flex min-h-screen bg-slate-50 text-nexa-slate">
      {/* Overlay móvil */}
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
          <BrandLogo light size="md" />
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
          <span className="inline-block rounded-full bg-indigo-500/25 px-2.5 py-1 text-[11px] font-semibold text-indigo-200">
            Portal del Candidato
          </span>
        </div>

        <nav className="flex-1 space-y-1 overflow-y-auto px-3 pb-4">
          {CANDIDATE_NAV.map((item) => {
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

      {/* Contenido principal */}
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
              <div className="lg:hidden">
                <BrandLogo size="sm" />
              </div>
              <div className="hidden sm:block">
                <p className="text-xs font-semibold text-nexa-primary">NexaFlow Costa Rica</p>
                <p className="text-[11px] text-slate-500">Conectamos talento, impulsamos futuro.</p>
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2.5">
            <ThemeToggle />
            <NotificationBell portal="candidato" />
            <span className="hidden rounded-full bg-nexa-soft px-3 py-1 text-xs font-semibold text-nexa-primary sm:inline-flex">
              {user?.nombre_completo}
            </span>
          </div>
        </header>

        <main className="mx-auto w-full max-w-7xl flex-1 p-4 sm:p-6">
          <Outlet />
        </main>

        <footer className="border-t border-indigo-100/70 px-4 py-2.5 dark:border-slate-800 sm:px-6">
          <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-2 text-[11px] text-slate-500 dark:text-slate-400">
            <span>NexaFlow Costa Rica · Portal del Candidato</span>
            <span>© {new Date().getFullYear()} · Ley N.º 8968</span>
          </div>
        </footer>
      </div>

      {/* Chatbot Nexo para el rol Candidato */}
      <AdminChatbotWidget />
    </div>
  );
};

export default CandidateLayout;
