import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  Bot,
  Briefcase,
  Building2,
  CheckCircle2,
  Compass,
  Eye,
  HeartHandshake,
  Landmark,
  Menu,
  ShieldCheck,
  Sparkles,
  Target,
  UserCheck,
  Users,
  Workflow,
  X,
} from 'lucide-react';
import BrandLogo from '../../components/BrandLogo';
import LegalModal, { LegalTabType } from '../../components/legal/LegalModal';
import { useAuth } from '../../context/AuthContext';
import { AUTH_ROUTES, CANDIDATE_ROUTES, RECRUITER_ROUTES } from '../../routes/routePaths';

const LandingPage: React.FC = () => {
  const { isAuthenticated, user } = useAuth();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [legalModal, setLegalModal] = useState<LegalTabType | null>(null);

  const dashboardPath =
    user?.rol === 'candidato' ? CANDIDATE_ROUTES.DASHBOARD : RECRUITER_ROUTES.DASHBOARD;

  const navLinks = [
    { href: '#quienes-somos', label: 'Quiénes somos' },
    { href: '#soluciones', label: 'Soluciones' },
    { href: '#como-funciona', label: 'Cómo funciona' },
    { href: '#cumplimiento', label: 'Cumplimiento CR' },
  ];

  return (
    <div className="min-h-screen bg-slate-50 text-nexa-slate">
      {/* Barra de navegación fija */}
      <header className="sticky top-0 z-40 border-b border-indigo-100/80 bg-white/95 backdrop-blur">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-3.5 sm:px-6 lg:px-8">
          <a href="#inicio" className="flex items-center">
            <BrandLogo size="md" />
          </a>

          <nav className="hidden items-center gap-7 md:flex">
            {navLinks.map((item) => (
              <a
                key={item.href}
                href={item.href}
                className="text-sm font-semibold text-slate-600 transition-colors hover:text-nexa-primary"
              >
                {item.label}
              </a>
            ))}
          </nav>

          <div className="hidden items-center gap-3 md:flex">
            {isAuthenticated ? (
              <Link to={dashboardPath} className="btn-primary text-sm">
                Ir a mi panel
                <ArrowRight className="h-4 w-4" />
              </Link>
            ) : (
              <>
                <Link
                  to={AUTH_ROUTES.LOGIN}
                  className="rounded-xl border border-indigo-200 px-4 py-2 text-sm font-semibold text-nexa-primary transition-colors hover:bg-nexa-soft"
                >
                  Iniciar sesión
                </Link>
                <Link to={AUTH_ROUTES.REGISTER} className="btn-primary text-sm">
                  Crear cuenta
                  <ArrowRight className="h-4 w-4" />
                </Link>
              </>
            )}
          </div>

          <button
            type="button"
            onClick={() => setMobileMenuOpen((prev) => !prev)}
            className="inline-flex items-center justify-center rounded-xl border border-slate-200 p-2 text-slate-600 md:hidden"
            aria-label="Abrir menú de navegación"
          >
            {mobileMenuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>

        {/* Menú móvil */}
        {mobileMenuOpen && (
          <div className="border-t border-indigo-100 bg-white px-4 py-4 md:hidden">
            <div className="flex flex-col gap-3">
              {navLinks.map((item) => (
                <a
                  key={item.href}
                  href={item.href}
                  onClick={() => setMobileMenuOpen(false)}
                  className="rounded-lg px-3 py-2 text-sm font-semibold text-slate-700 hover:bg-nexa-soft hover:text-nexa-primary"
                >
                  {item.label}
                </a>
              ))}
              <div className="mt-2 flex flex-col gap-2 border-t border-slate-100 pt-3">
                {isAuthenticated ? (
                  <Link
                    to={dashboardPath}
                    onClick={() => setMobileMenuOpen(false)}
                    className="btn-primary w-full justify-center text-sm"
                  >
                    Ir a mi panel
                    <ArrowRight className="h-4 w-4" />
                  </Link>
                ) : (
                  <>
                    <Link
                      to={AUTH_ROUTES.LOGIN}
                      onClick={() => setMobileMenuOpen(false)}
                      className="rounded-xl border border-indigo-200 px-4 py-2.5 text-center text-sm font-semibold text-nexa-primary hover:bg-nexa-soft"
                    >
                      Iniciar sesión
                    </Link>
                    <Link
                      to={AUTH_ROUTES.REGISTER}
                      onClick={() => setMobileMenuOpen(false)}
                      className="btn-primary w-full justify-center text-sm"
                    >
                      Crear cuenta gratis
                    </Link>
                  </>
                )}
              </div>
            </div>
          </div>
        )}
      </header>

      {/* Hero Section */}
      <section
        id="inicio"
        className="relative overflow-hidden bg-gradient-to-br from-nexa-deep via-[#2A2468] to-nexa-primary text-white"
      >
        <div className="pointer-events-none absolute -right-24 -top-24 h-80 w-80 rounded-full bg-nexa-glow/20 blur-3xl" />
        <div className="pointer-events-none absolute -bottom-24 -left-24 h-80 w-80 rounded-full bg-indigo-400/15 blur-3xl" />

        <div className="relative mx-auto grid max-w-7xl items-center gap-12 px-4 py-16 sm:px-6 lg:grid-cols-12 lg:px-8 lg:py-24">
          <div className="space-y-6 lg:col-span-7">
            <span className="inline-flex items-center gap-2 rounded-full border border-indigo-300/30 bg-white/10 px-3.5 py-1.5 text-xs font-semibold text-indigo-100">
              <Sparkles className="h-3.5 w-3.5 text-nexa-glow" />
              Plataforma ATS con IA · Diseñada para Costa Rica
            </span>

            <h1 className="text-4xl font-extrabold leading-tight tracking-tight sm:text-5xl lg:text-[3.35rem]">
              Conectamos talento,{' '}
              <span className="text-nexa-glow">impulsamos futuro.</span>
            </h1>

            <p className="max-w-2xl text-base leading-relaxed text-indigo-100/90 sm:text-lg">
              NexaFlow Costa Rica transforma la atracción y selección de personal con{' '}
              <strong>12 agentes de Inteligencia Artificial</strong>, gestión multi-empresa,
              integración en vivo con el <strong>BCCR</strong> y el{' '}
              <strong>Ministerio de Hacienda</strong>, y cumplimiento nativo de la{' '}
              <strong>Ley N.º 8968</strong>.
            </p>

            <div className="flex flex-col gap-3 pt-2 sm:flex-row">
              <Link
                to={isAuthenticated ? dashboardPath : AUTH_ROUTES.LOGIN}
                className="inline-flex items-center justify-center gap-2 rounded-xl bg-white px-6 py-3.5 text-sm font-bold text-nexa-deep shadow-lg shadow-indigo-950/25 transition-all hover:bg-nexa-soft"
              >
                {isAuthenticated ? 'Ir a mi panel' : 'Iniciar sesión'}
                <ArrowRight className="h-4 w-4" />
              </Link>
              {!isAuthenticated && (
                <Link
                  to={AUTH_ROUTES.REGISTER}
                  className="inline-flex items-center justify-center gap-2 rounded-xl border border-indigo-300/50 bg-white/10 px-6 py-3.5 text-sm font-bold text-white backdrop-blur transition-all hover:bg-white/20"
                >
                  Registrarme como candidato
                </Link>
              )}
            </div>

            <div className="grid grid-cols-2 gap-4 pt-4 sm:grid-cols-4">
              <div className="rounded-xl border border-white/15 bg-white/5 p-3">
                <p className="text-2xl font-extrabold text-white">12</p>
                <p className="text-xs text-indigo-200">Agentes de IA</p>
              </div>
              <div className="rounded-xl border border-white/15 bg-white/5 p-3">
                <p className="text-2xl font-extrabold text-white">3</p>
                <p className="text-xs text-indigo-200">Workflows n8n</p>
              </div>
              <div className="rounded-xl border border-white/15 bg-white/5 p-3">
                <p className="text-2xl font-extrabold text-white">100%</p>
                <p className="text-xs text-indigo-200">Ley N.º 8968 CR</p>
              </div>
              <div className="rounded-xl border border-white/15 bg-white/5 p-3">
                <p className="text-2xl font-extrabold text-white">CRC/USD</p>
                <p className="text-xs text-indigo-200">Tipo de cambio BCCR</p>
              </div>
            </div>
          </div>

          {/* Tarjeta visual de capacidades */}
          <div className="lg:col-span-5">
            <div className="rounded-2xl border border-white/15 bg-white/10 p-6 shadow-2xl backdrop-blur-md">
              <div className="mb-5 flex items-center justify-between">
                <span className="text-xs font-bold uppercase tracking-wider text-indigo-200">
                  Ecosistema NexaFlow CR
                </span>
                <span className="rounded-full bg-emerald-400/20 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-200">
                  Operación en vivo
                </span>
              </div>

              <div className="space-y-3.5">
                {[
                  {
                    icon: Bot,
                    title: 'Evaluación y Entrevistas con IA + RAG',
                    desc: 'Análisis de CV PDF, simulador por voz y copiloto ejecutivo conectado a MySQL.',
                  },
                  {
                    icon: Landmark,
                    title: 'APIs Oficiales de Costa Rica',
                    desc: 'Consulta tributaria ante Ministerio de Hacienda y tipo de cambio real del BCCR.',
                  },
                  {
                    icon: Workflow,
                    title: 'Automatización en Tiempo Real',
                    desc: 'Flujos automáticos en n8n al postular y al avanzar etapas en el embudo Kanban.',
                  },
                  {
                    icon: ShieldCheck,
                    title: 'Privacidad y Derechos ARCO',
                    desc: 'Enmascaramiento PII, consentimiento auditable y baja segura de datos personales.',
                  },
                ].map((item) => {
                  const Icon = item.icon;
                  return (
                    <div
                      key={item.title}
                      className="flex items-start gap-3.5 rounded-xl border border-white/10 bg-nexa-deep/55 p-3.5"
                    >
                      <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-nexa-primary/80 text-indigo-100">
                        <Icon className="h-4 w-4" />
                      </div>
                      <div>
                        <h3 className="text-sm font-bold text-white">{item.title}</h3>
                        <p className="mt-0.5 text-xs leading-relaxed text-indigo-100/80">
                          {item.desc}
                        </p>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Sección Quiénes somos */}
      <section id="quienes-somos" className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8 lg:py-20">
        <div className="mx-auto max-w-3xl text-center">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-nexa-soft px-3 py-1 text-xs font-bold text-nexa-primary">
            <Users className="h-3.5 w-3.5" /> Quiénes somos
          </span>
          <h2 className="mt-3 text-3xl font-extrabold tracking-tight text-nexa-slate sm:text-4xl">
            Tecnología costarricense para un reclutamiento más humano, ágil y transparente
          </h2>
          <p className="mt-4 text-base leading-relaxed text-slate-600">
            <strong>NexaFlow Costa Rica</strong> es una plataforma SaaS de gestión de talento (ATS)
            creada para cerrar la brecha entre profesionales destacados y empresas innovadoras del
            país. Unimos arquitectura moderna, Inteligencia Artificial ética y estricto apego al
            marco legal costarricense para que cada proceso de contratación sea justo, rápido y
            medible.
          </p>
        </div>

        <div className="mt-12 grid gap-6 md:grid-cols-3">
          <div className="rounded-2xl border border-indigo-100 bg-white p-6 shadow-sm">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-nexa-soft text-nexa-primary">
              <Target className="h-5 w-5" />
            </div>
            <h3 className="mt-4 text-lg font-bold text-nexa-slate">Nuestra Misión</h3>
            <p className="mt-2 text-sm leading-relaxed text-slate-600">
              Empoderar a equipos de talento humano y candidatos en Costa Rica mediante herramientas
              de Inteligencia Artificial transparentes que eliminan sesgos y aceleran la toma de
              decisiones.
            </p>
          </div>

          <div className="rounded-2xl border border-indigo-100 bg-white p-6 shadow-sm">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-nexa-soft text-nexa-primary">
              <Eye className="h-5 w-5" />
            </div>
            <h3 className="mt-4 text-lg font-bold text-nexa-slate">Nuestra Visión</h3>
            <p className="mt-2 text-sm leading-relaxed text-slate-600">
              Ser la plataforma referente de atracción y desarrollo de talento en Centroamérica,
              reconocida por su seguridad multi-empresa, cumplimiento legal y excelencia en
              experiencia de usuario.
            </p>
          </div>

          <div className="rounded-2xl border border-indigo-100 bg-white p-6 shadow-sm">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-nexa-soft text-nexa-primary">
              <HeartHandshake className="h-5 w-5" />
            </div>
            <h3 className="mt-4 text-lg font-bold text-nexa-slate">Nuestros Valores</h3>
            <p className="mt-2 text-sm leading-relaxed text-slate-600">
              Ética en el uso de IA, respeto absoluto a la privacidad (Ley N.º 8968), igualdad de
              oportunidades sin discriminación y trazabilidad completa en cada etapa del proceso.
            </p>
          </div>
        </div>
      </section>

      {/* Sección Soluciones por Rol */}
      <section id="soluciones" className="border-y border-indigo-100 bg-white py-16 lg:py-20">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="mx-auto max-w-2xl text-center">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-nexa-soft px-3 py-1 text-xs font-bold text-nexa-primary">
              <Briefcase className="h-3.5 w-3.5" /> Dos portales, un solo ecosistema
            </span>
            <h2 className="mt-3 text-3xl font-extrabold text-nexa-slate sm:text-4xl">
              Diseñado para candidatos y equipos de reclutamiento
            </h2>
          </div>

          <div className="mt-12 grid gap-8 lg:grid-cols-2">
            {/* Portal Candidato */}
            <div className="rounded-2xl border border-indigo-100 bg-slate-50/70 p-7 sm:p-8">
              <div className="inline-flex items-center gap-2 rounded-xl bg-nexa-soft px-3.5 py-2 text-sm font-bold text-nexa-primary">
                <UserCheck className="h-4 w-4" /> Portal del Candidato
              </div>
              <h3 className="mt-4 text-2xl font-extrabold text-nexa-slate">
                Impulsa tu carrera profesional con guía inteligente
              </h3>
              <p className="mt-2 text-sm text-slate-600">
                Encuentra vacantes verificadas en todo el país y prepárate con herramientas de IA
                creadas para destacar tu perfil.
              </p>

              <ul className="mt-6 space-y-3">
                {[
                  'Catálogo de vacantes filtrable con salarios claros en colones (CRC) y dólares (USD).',
                  'Carga de CV en PDF con diagnóstico automático de compatibilidad y mejoras sugeridas.',
                  'Simulador de entrevistas por texto y voz con retroalimentación instantánea.',
                  'Seguimiento en vivo de postulaciones, entrevistas, evaluaciones y mensajería directa.',
                  'Panel de Privacidad ARCO para descargar tu expediente o solicitar baja definitiva.',
                ].map((point) => (
                  <li key={point} className="flex items-start gap-2.5 text-sm text-slate-700">
                    <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-nexa-primary" />
                    <span>{point}</span>
                  </li>
                ))}
              </ul>

              <div className="mt-7">
                <Link to={AUTH_ROUTES.REGISTER} className="btn-primary text-sm">
                  Crear cuenta de candidato
                  <ArrowRight className="h-4 w-4" />
                </Link>
              </div>
            </div>

            {/* Panel Reclutador / Admin */}
            <div className="rounded-2xl border border-nexa-deep/15 bg-nexa-deep p-7 text-white sm:p-8">
              <div className="inline-flex items-center gap-2 rounded-xl bg-white/10 px-3.5 py-2 text-sm font-bold text-indigo-100">
                <Building2 className="h-4 w-4 text-nexa-glow" /> Panel Corporativo (Reclutador &amp; Admin)
              </div>
              <h3 className="mt-4 text-2xl font-extrabold text-white">
                Contrata mejor en la mitad del tiempo
              </h3>
              <p className="mt-2 text-sm text-indigo-100/80">
                Centraliza vacantes, embudo Kanban, evaluaciones técnicas y reportes ejecutivos con
                aislamiento estricto por empresa.
              </p>

              <ul className="mt-6 space-y-3">
                {[
                  'Redactor de vacantes con IA encadenado automáticamente a auditoría Ley N.º 8968.',
                  'Embudo Kanban interactivo con disparadores automáticos hacia workflows de n8n.',
                  'Comparador inteligente de candidatos, generador de pruebas técnicas y banners 1200×628.',
                  'Escáner de constancias tributarias con visión IA y validación en vivo ante Hacienda CR.',
                  'Reportes ejecutivos exportables en CSV, bitácora auditable de IA y Copiloto Admin.',
                ].map((point) => (
                  <li key={point} className="flex items-start gap-2.5 text-sm text-indigo-100">
                    <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-nexa-glow" />
                    <span>{point}</span>
                  </li>
                ))}
              </ul>

              <div className="mt-7">
                <Link
                  to={AUTH_ROUTES.LOGIN}
                  className="inline-flex items-center gap-2 rounded-xl bg-white px-5 py-2.5 text-sm font-bold text-nexa-deep transition-colors hover:bg-nexa-soft"
                >
                  Ingresar al panel corporativo
                  <ArrowRight className="h-4 w-4" />
                </Link>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Sección Cómo funciona */}
      <section id="como-funciona" className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8 lg:py-20">
        <div className="mx-auto max-w-2xl text-center">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-nexa-soft px-3 py-1 text-xs font-bold text-nexa-primary">
            <Compass className="h-3.5 w-3.5" /> Proceso simple
          </span>
          <h2 className="mt-3 text-3xl font-extrabold text-nexa-slate sm:text-4xl">
            ¿Cómo funciona NexaFlow?
          </h2>
        </div>

        <div className="mt-12 grid gap-6 md:grid-cols-3">
          {[
            {
              step: '01',
              title: 'Regístrate o inicia sesión',
              desc: 'Accede según tu rol con autenticación segura mediante cookies httpOnly y aceptación explícita de la Ley N.º 8968.',
            },
            {
              step: '02',
              title: 'Activa la Inteligencia Artificial',
              desc: 'Analiza CVs PDF, redacta ofertas libres de sesgos, practica entrevistas o compara candidatos con respaldo multi-proveedor.',
            },
            {
              step: '03',
              title: 'Gestiona y contrata con trazabilidad',
              desc: 'Mueve postulantes en el Kanban, agenda entrevistas, valida datos tributarios en Hacienda y monitorea métricas en vivo.',
            },
          ].map((item) => (
            <div
              key={item.step}
              className="relative rounded-2xl border border-indigo-100 bg-white p-6 shadow-sm"
            >
              <span className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-nexa-primary text-sm font-extrabold text-white">
                {item.step}
              </span>
              <h3 className="mt-4 text-lg font-bold text-nexa-slate">{item.title}</h3>
              <p className="mt-2 text-sm leading-relaxed text-slate-600">{item.desc}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Sección Cumplimiento y Seguridad CR */}
      <section id="cumplimiento" className="mx-auto max-w-7xl px-4 pb-16 sm:px-6 lg:px-8 lg:pb-20">
        <div className="rounded-3xl border border-indigo-200/80 bg-gradient-to-r from-nexa-soft via-white to-indigo-50 p-8 sm:p-10">
          <div className="grid items-center gap-8 lg:grid-cols-12">
            <div className="lg:col-span-7">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-white px-3 py-1 text-xs font-bold text-nexa-primary shadow-sm">
                <ShieldCheck className="h-3.5 w-3.5" /> Gobernanza y Seguridad
              </span>
              <h2 className="mt-3 text-2xl font-extrabold text-nexa-slate sm:text-3xl">
                Cumplimiento nativo de la Ley N.º 8968 de Costa Rica
              </h2>
              <p className="mt-3 text-sm leading-relaxed text-slate-600 sm:text-base">
                Protegemos los datos personales desde el diseño: cada cuenta exige consentimiento
                informado auditable, las contraseñas se cifran con <strong>bcrypt</strong>, los
                datos personales se enmascaran antes de consultarse con modelos de IA y cada usuario
                puede ejercer sus <strong>derechos ARCO</strong> directamente desde su perfil.
              </p>
            </div>

            <div className="flex flex-col gap-3 lg:col-span-5 lg:items-end">
              <button
                type="button"
                onClick={() => setLegalModal('privacy')}
                className="w-full rounded-xl border border-indigo-200 bg-white px-5 py-3 text-left text-sm font-bold text-nexa-deep shadow-sm transition-colors hover:border-nexa-primary hover:bg-nexa-soft lg:w-72"
              >
                Leer Política de Privacidad (Ley N.º 8968) →
              </button>
              <button
                type="button"
                onClick={() => setLegalModal('terms')}
                className="w-full rounded-xl border border-indigo-200 bg-white px-5 py-3 text-left text-sm font-bold text-nexa-deep shadow-sm transition-colors hover:border-nexa-primary hover:bg-nexa-soft lg:w-72"
              >
                Leer Términos y Condiciones de IA →
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* Footer institucional */}
      <footer className="bg-nexa-deep text-indigo-100">
        <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
          <div className="grid gap-8 md:grid-cols-4">
            <div className="md:col-span-2">
              <BrandLogo light showSlogan size="md" />
              <p className="mt-3 max-w-md text-xs leading-relaxed text-indigo-200/80">
                Plataforma SaaS costarricense de atracción y selección de talento impulsada por
                Inteligencia Artificial, integración con BCCR y Ministerio de Hacienda, y
                gobernanza bajo la Ley N.º 8968.
              </p>
            </div>

            <div>
              <h4 className="text-xs font-bold uppercase tracking-wider text-white">Navegación</h4>
              <ul className="mt-3 space-y-2 text-xs text-indigo-200/85">
                {navLinks.map((item) => (
                  <li key={item.href}>
                    <a href={item.href} className="hover:text-white">
                      {item.label}
                    </a>
                  </li>
                ))}
                <li>
                  <Link to={AUTH_ROUTES.LOGIN} className="hover:text-white">
                    Iniciar sesión
                  </Link>
                </li>
                <li>
                  <Link to={AUTH_ROUTES.REGISTER} className="hover:text-white">
                    Crear cuenta
                  </Link>
                </li>
              </ul>
            </div>

            <div>
              <h4 className="text-xs font-bold uppercase tracking-wider text-white">
                Marco Legal CR
              </h4>
              <ul className="mt-3 space-y-2 text-xs text-indigo-200/85">
                <li>
                  <button
                    type="button"
                    onClick={() => setLegalModal('privacy')}
                    className="hover:text-white"
                  >
                    Política de Privacidad (Ley N.º 8968)
                  </button>
                </li>
                <li>
                  <button
                    type="button"
                    onClick={() => setLegalModal('terms')}
                    className="hover:text-white"
                  >
                    Términos y Condiciones
                  </button>
                </li>
              </ul>
            </div>
          </div>

          <div className="mt-10 border-t border-white/10 pt-6 text-center text-xs text-indigo-200/70 sm:flex sm:items-center sm:justify-between sm:text-left">
            <p>© {new Date().getFullYear()} NexaFlow Costa Rica. Todos los derechos reservados.</p>
            <p className="mt-2 sm:mt-0">San José, Costa Rica · Ley N.º 8968 (PRODHAB)</p>
          </div>
        </div>
      </footer>

      <LegalModal
        isOpen={legalModal !== null}
        initialTab={legalModal || 'privacy'}
        onClose={() => setLegalModal(null)}
      />
    </div>
  );
};

export default LandingPage;
