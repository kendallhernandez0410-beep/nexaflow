import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  Building2,
  Check,
  Menu,
  ShieldCheck,
  UserCheck,
  X,
} from 'lucide-react';
import BrandLogo from '../../components/BrandLogo';
import ThemeToggle from '../../components/ThemeToggle';
import LegalModal, { LegalTabType } from '../../components/legal/LegalModal';
import { useAuth } from '../../context/AuthContext';
import { AUTH_ROUTES, CANDIDATE_ROUTES, RECRUITER_ROUTES } from '../../routes/routePaths';

const PREVIEW_STAGES = [
  {
    stage: 'Postulados',
    count: 18,
    accent: 'bg-slate-400',
    sample: 'Desarrollador Full Stack · San José',
  },
  {
    stage: 'Preselección',
    count: 9,
    accent: 'bg-indigo-400',
    sample: 'Analista de Ciberseguridad · Remoto',
  },
  {
    stage: 'Entrevista',
    count: 5,
    accent: 'bg-nexa-primary',
    sample: 'Ingeniero de Datos · Heredia',
  },
  {
    stage: 'Oferta',
    count: 2,
    accent: 'bg-emerald-500',
    sample: 'QA Automation · Híbrido',
  },
];

const LandingPage: React.FC = () => {
  const { isAuthenticated, user } = useAuth();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [legalModal, setLegalModal] = useState<LegalTabType | null>(null);

  const dashboardPath =
    user?.rol === 'candidato' ? CANDIDATE_ROUTES.DASHBOARD : RECRUITER_ROUTES.DASHBOARD;

  const navLinks = [
    { href: '#soluciones', label: 'Soluciones' },
    { href: '#como-funciona', label: 'Cómo funciona' },
    { href: '#cumplimiento', label: 'Cumplimiento CR' },
  ];

  return (
    <div className="min-h-screen bg-white text-nexa-slate dark:bg-slate-950">
      {/* Navegación limpia y sobria */}
      <header className="sticky top-0 z-40 border-b border-slate-200/80 bg-white/95 backdrop-blur dark:border-slate-800 dark:bg-slate-950/95">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-3.5 sm:px-6">
          <a href="#inicio" className="flex items-center" aria-label="NexaFlow Inicio">
            <BrandLogo size="md" />
          </a>

          <nav className="hidden items-center gap-7 md:flex">
            {navLinks.map((item) => (
              <a
                key={item.href}
                href={item.href}
                className="text-sm font-medium text-slate-600 transition-colors hover:text-nexa-primary dark:text-slate-300 dark:hover:text-indigo-300"
              >
                {item.label}
              </a>
            ))}
          </nav>

          <div className="hidden items-center gap-3 md:flex">
            <ThemeToggle />
            {isAuthenticated ? (
              <Link to={dashboardPath} className="btn-primary text-sm">
                Ir a mi panel
                <ArrowRight className="h-4 w-4" />
              </Link>
            ) : (
              <>
                <Link
                  to={AUTH_ROUTES.LOGIN}
                  className="rounded-xl px-3.5 py-2 text-sm font-semibold text-slate-700 transition-colors hover:bg-slate-100 dark:text-slate-200 dark:hover:bg-slate-800"
                >
                  Iniciar sesión
                </Link>
                <Link to={AUTH_ROUTES.REGISTER} className="btn-primary text-sm">
                  Crear cuenta
                </Link>
              </>
            )}
          </div>

          <div className="flex items-center gap-2 md:hidden">
            <ThemeToggle compact />
            <button
              type="button"
              onClick={() => setMobileMenuOpen((prev) => !prev)}
              className="inline-flex items-center justify-center rounded-xl border border-slate-200 p-2 text-slate-600 dark:border-slate-700 dark:text-slate-300"
              aria-label="Abrir menú de navegación"
            >
              {mobileMenuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
            </button>
          </div>
        </div>

        {mobileMenuOpen && (
          <div className="border-t border-slate-200 bg-white px-4 py-4 dark:border-slate-800 dark:bg-slate-950 md:hidden">
            <div className="flex flex-col gap-2">
              {navLinks.map((item) => (
                <a
                  key={item.href}
                  href={item.href}
                  onClick={() => setMobileMenuOpen(false)}
                  className="rounded-lg px-3 py-2 text-sm font-medium text-slate-700 hover:bg-slate-100 dark:text-slate-200 dark:hover:bg-slate-800"
                >
                  {item.label}
                </a>
              ))}
              <div className="mt-2 flex flex-col gap-2 border-t border-slate-200 pt-3 dark:border-slate-800">
                {isAuthenticated ? (
                  <Link
                    to={dashboardPath}
                    onClick={() => setMobileMenuOpen(false)}
                    className="btn-primary w-full justify-center text-sm"
                  >
                    Ir a mi panel
                  </Link>
                ) : (
                  <>
                    <Link
                      to={AUTH_ROUTES.LOGIN}
                      onClick={() => setMobileMenuOpen(false)}
                      className="rounded-xl border border-slate-200 px-4 py-2.5 text-center text-sm font-semibold text-slate-700 dark:border-slate-700 dark:text-slate-200"
                    >
                      Iniciar sesión
                    </Link>
                    <Link
                      to={AUTH_ROUTES.REGISTER}
                      onClick={() => setMobileMenuOpen(false)}
                      className="btn-primary w-full justify-center text-sm"
                    >
                      Crear cuenta
                    </Link>
                  </>
                )}
              </div>
            </div>
          </div>
        )}
      </header>

      {/* Hero editorial asimétrico (sin degradados estridentes ni brillos artificiales) */}
      <section
        id="inicio"
        className="border-b border-slate-200/80 bg-slate-50/70 dark:border-slate-800 dark:bg-slate-900/40"
      >
        <div className="mx-auto grid max-w-6xl grid-cols-1 items-center gap-10 px-4 py-14 sm:px-6 lg:grid-cols-12 lg:py-20">
          <div className="space-y-6 lg:col-span-7">
            <p className="text-xs font-bold uppercase tracking-[0.16em] text-nexa-primary dark:text-indigo-400">
              NexaFlow · Costa Rica
            </p>

            <h1 className="text-3xl font-extrabold leading-[1.15] tracking-tight text-slate-900 dark:text-white sm:text-5xl">
              Reclutamiento claro, ordenado y adaptado a Costa Rica.
            </h1>

            <p className="max-w-xl text-base leading-relaxed text-slate-600 dark:text-slate-300">
              Centraliza tus vacantes, evalúa currículos por mérito, da seguimiento al embudo de
              selección y cumple con la Ley N.º 8968 desde una sola plataforma.
            </p>

            <div className="flex flex-wrap items-center gap-3 pt-1">
              <Link
                to={isAuthenticated ? dashboardPath : AUTH_ROUTES.LOGIN}
                className="btn-primary px-5 py-3 text-sm"
              >
                {isAuthenticated ? 'Ir a mi panel' : 'Ingresar a la plataforma'}
                <ArrowRight className="h-4 w-4" />
              </Link>
              {!isAuthenticated && (
                <Link
                  to={AUTH_ROUTES.REGISTER}
                  className="rounded-xl border border-slate-300 bg-white px-5 py-3 text-sm font-semibold text-slate-800 transition-colors hover:border-nexa-primary hover:text-nexa-primary dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
                >
                  Postular como candidato
                </Link>
              )}
            </div>

            <div className="flex flex-wrap items-center gap-x-6 gap-y-2 pt-3 text-xs text-slate-500 dark:text-slate-400">
              <span className="inline-flex items-center gap-1.5">
                <Check className="h-3.5 w-3.5 text-emerald-600" /> Protección de datos Ley N.º 8968
              </span>
              <span className="inline-flex items-center gap-1.5">
                <Check className="h-3.5 w-3.5 text-emerald-600" /> Tipo de cambio BCCR (CRC/USD)
              </span>
              <span className="inline-flex items-center gap-1.5">
                <Check className="h-3.5 w-3.5 text-emerald-600" /> Validación Ministerio de Hacienda
              </span>
            </div>
          </div>

          {/* Vista previa realista del tablero ATS */}
          <div className="lg:col-span-5">
            <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900">
              <div className="flex items-center justify-between border-b border-slate-100 pb-3 dark:border-slate-800">
                <div>
                  <p className="text-xs font-bold text-slate-900 dark:text-white">
                    Embudo de selección activo
                  </p>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400">
                    Seguimiento en tiempo real por vacante
                  </p>
                </div>
                <span className="rounded-md bg-emerald-50 px-2 py-0.5 text-[11px] font-semibold text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-300">
                  En vivo
                </span>
              </div>

              <div className="mt-4 space-y-3">
                {PREVIEW_STAGES.map((row) => (
                  <div
                    key={row.stage}
                    className="flex items-center justify-between rounded-xl border border-slate-100 bg-slate-50/70 px-3.5 py-2.5 dark:border-slate-800 dark:bg-slate-800/50"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <span className={`h-2.5 w-2.5 shrink-0 rounded-full ${row.accent}`} />
                      <div className="min-w-0">
                        <p className="text-xs font-bold text-slate-800 dark:text-slate-100">
                          {row.stage}
                        </p>
                        <p className="truncate text-[11px] text-slate-500 dark:text-slate-400">
                          {row.sample}
                        </p>
                      </div>
                    </div>
                    <span className="ml-3 rounded-lg bg-white px-2.5 py-1 text-xs font-extrabold text-slate-800 ring-1 ring-slate-200 dark:bg-slate-900 dark:text-white dark:ring-slate-700">
                      {row.count}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Soluciones por perfil (3 columnas sobrias) */}
      <section id="soluciones" className="mx-auto max-w-6xl px-4 py-14 sm:px-6">
        <div className="max-w-2xl">
          <h2 className="text-2xl font-extrabold tracking-tight text-slate-900 dark:text-white">
            Un espacio diseñado para cada rol del proceso
          </h2>
          <p className="mt-2 text-sm text-slate-600 dark:text-slate-400">
            Herramientas concretas para reclutadores, candidatos y administradores sin pantallas recargadas.
          </p>
        </div>

        <div className="mt-8 grid grid-cols-1 gap-5 md:grid-cols-3">
          <div className="rounded-2xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900">
            <Building2 className="h-5 w-5 text-nexa-primary" />
            <h3 className="mt-4 text-base font-bold text-slate-900 dark:text-white">
              Equipos de reclutamiento
            </h3>
            <p className="mt-2 text-sm leading-relaxed text-slate-600 dark:text-slate-400">
              Publica vacantes, revisa CVs con evaluación por mérito, agenda entrevistas y emite
              cartas de oferta en PDF desde el tablero Kanban.
            </p>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900">
            <UserCheck className="h-5 w-5 text-nexa-primary" />
            <h3 className="mt-4 text-base font-bold text-slate-900 dark:text-white">
              Candidatos
            </h3>
            <p className="mt-2 text-sm leading-relaxed text-slate-600 dark:text-slate-400">
              Explora puestos activos en Costa Rica, sube tu CV para recibir sugerencias de mejora y
              sigue el estado real de cada postulación.
            </p>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900">
            <ShieldCheck className="h-5 w-5 text-nexa-primary" />
            <h3 className="mt-4 text-base font-bold text-slate-900 dark:text-white">
              Administración y cumplimiento
            </h3>
            <p className="mt-2 text-sm leading-relaxed text-slate-600 dark:text-slate-400">
              Reportes diarios automáticos de vacantes, auditoría de derechos ARCO (Ley N.º 8968) y
              control de accesos por empresa.
            </p>
          </div>
        </div>
      </section>

      {/* Cómo funciona (3 pasos lineales limpios) */}
      <section
        id="como-funciona"
        className="border-y border-slate-200/80 bg-slate-50/70 dark:border-slate-800 dark:bg-slate-900/40"
      >
        <div className="mx-auto max-w-6xl px-4 py-14 sm:px-6">
          <h2 className="text-2xl font-extrabold tracking-tight text-slate-900 dark:text-white">
            Cómo funciona
          </h2>
          <div className="mt-8 grid grid-cols-1 gap-8 md:grid-cols-3">
            {[
              {
                num: '01',
                title: 'Publicación y registro',
                desc: 'Las empresas publican vacantes claras y los candidatos crean su perfil con consentimiento informado.',
              },
              {
                num: '02',
                title: 'Evaluación objetiva',
                desc: 'Se analiza la compatibilidad del CV frente a los requisitos del puesto y se coordinan pruebas o entrevistas.',
              },
              {
                num: '03',
                title: 'Decisión y seguimiento',
                desc: 'Cada etapa queda registrada con reportes actualizados cada 24 horas y trazabilidad completa.',
              },
            ].map((step) => (
              <div key={step.num} className="space-y-2 border-t border-slate-300 pt-4 dark:border-slate-700">
                <span className="text-xs font-extrabold tracking-wider text-nexa-primary dark:text-indigo-400">
                  {step.num}
                </span>
                <h3 className="text-base font-bold text-slate-900 dark:text-white">{step.title}</h3>
                <p className="text-sm leading-relaxed text-slate-600 dark:text-slate-400">
                  {step.desc}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Cumplimiento Costa Rica + CTA final */}
      <section id="cumplimiento" className="mx-auto max-w-6xl px-4 py-14 sm:px-6">
        <div className="flex flex-col justify-between gap-6 rounded-2xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900 sm:p-8 lg:flex-row lg:items-center">
          <div className="max-w-2xl space-y-2">
            <p className="text-xs font-bold uppercase tracking-wider text-nexa-primary dark:text-indigo-400">
              Privacidad y normativa local
            </p>
            <h2 className="text-xl font-extrabold text-slate-900 dark:text-white">
              Datos protegidos bajo la Ley N.º 8968 de Costa Rica
            </h2>
            <p className="text-sm text-slate-600 dark:text-slate-400">
              Cada usuario puede descargar su expediente, revocar consentimientos o solicitar la
              eliminación de sus datos personales en cualquier momento.
            </p>
          </div>
          <div className="flex flex-wrap gap-3">
            <Link
              to={isAuthenticated ? dashboardPath : AUTH_ROUTES.LOGIN}
              className="btn-primary px-5 py-3 text-sm"
            >
              {isAuthenticated ? 'Ir a mi panel' : 'Comenzar ahora'}
              <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
        </div>
      </section>

      {/* Footer minimalista */}
      <footer className="border-t border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-950">
        <div className="mx-auto flex max-w-6xl flex-col items-start justify-between gap-4 px-4 py-8 sm:flex-row sm:items-center sm:px-6">
          <BrandLogo size="sm" showSlogan />
          <div className="flex flex-wrap items-center gap-5 text-xs text-slate-500 dark:text-slate-400">
            <button
              type="button"
              onClick={() => setLegalModal('privacy')}
              className="hover:text-nexa-primary"
            >
              Política de Privacidad
            </button>
            <button
              type="button"
              onClick={() => setLegalModal('terms')}
              className="hover:text-nexa-primary"
            >
              Términos y Condiciones
            </button>
            <span>© {new Date().getFullYear()} NexaFlow Costa Rica</span>
          </div>
        </div>
      </footer>

      <LegalModal
        isOpen={Boolean(legalModal)}
        initialTab={legalModal || 'privacy'}
        onClose={() => setLegalModal(null)}
      />
    </div>
  );
};

export default LandingPage;
