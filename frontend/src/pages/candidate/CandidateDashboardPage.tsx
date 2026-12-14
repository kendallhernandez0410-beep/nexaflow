import React from 'react';
import { Link } from 'react-router-dom';
import {
  Briefcase,
  CalendarDays,
  Bookmark,
  MessageSquare,
  ArrowRight,
  Sparkles,
  ClipboardCheck,
  ShieldCheck,
  TrendingUp,
  BarChart3,
} from 'lucide-react';
import KpiCard from '../../components/KpiCard';
import { VerticalBarChart } from '../../components/charts/NexaCharts';
import { useAuth } from '../../context/AuthContext';
import { useAppData } from '../../context/AppDataContext';

const CandidateDashboardPage: React.FC = () => {
  const { user } = useAuth();
  const { jobs, applications, interviews, savedJobIds, messages, evaluations } = useAppData();

  const activeJobs = jobs.filter((j) => j.estado === 'Activa');
  const pendingToExplore = Math.max(0, activeJobs.length - applications.length);
  const vacanciesComparisonData = [
    { label: 'Vacantes disponibles', value: activeJobs.length, color: '#6366F1' },
    { label: 'Postuladas por mí', value: applications.length, color: '#10B981' },
    { label: 'Por explorar', value: pendingToExplore, color: '#818CF8' },
  ];
  const avgMatch = Math.round(
    applications.reduce((acc, a) => acc + a.compatibilidadIa, 0) / Math.max(1, applications.length)
  );
  const completedEvals = evaluations.filter((e) => e.estado === 'Completada').length;

  const candidateModules = [
    {
      title: 'Catálogo de Vacantes',
      metric: `${activeJobs.length} activas`,
      detail: `${savedJobIds.length} guardadas como favoritas`,
      to: '/vacantes',
      icon: <Briefcase className="h-4 w-4 text-nexa-primary" />,
    },
    {
      title: 'Mis Postulaciones',
      metric: `${applications.length} activas`,
      detail: `Ajuste IA promedio: ${avgMatch}%`,
      to: '/mis-postulaciones',
      icon: <TrendingUp className="h-4 w-4 text-nexa-primary" />,
    },
    {
      title: 'Entrevistas',
      metric: `${interviews.length} agendadas`,
      detail: 'Salas virtuales y horarios',
      to: '/entrevistas',
      icon: <CalendarDays className="h-4 w-4 text-nexa-primary" />,
    },
    {
      title: 'Evaluaciones Técnicas',
      metric: `${completedEvals}/${evaluations.length}`,
      detail: 'Pruebas completadas',
      to: '/evaluaciones',
      icon: <ClipboardCheck className="h-4 w-4 text-nexa-primary" />,
    },
    {
      title: 'Coach & Simulador IA',
      metric: 'Voz + RAG',
      detail: 'Práctica con rúbrica real',
      to: '/ayuda',
      icon: <Sparkles className="h-4 w-4 text-nexa-primary" />,
    },
    {
      title: 'Privacidad ARCO',
      metric: 'Ley N.º 8968',
      detail: 'Expediente digital y control total',
      to: '/privacidad',
      icon: <ShieldCheck className="h-4 w-4 text-nexa-primary" />,
    },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-3 rounded-2xl bg-nexa-deep p-6 text-white sm:flex-row sm:items-center">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-nexa-glow">
            Panel Ejecutivo del Candidato
          </p>
          <h1 className="mt-1 text-2xl font-extrabold">
            Hola, {user?.nombre_completo.split(' ')[0]}
          </h1>
          <p className="mt-1 text-sm text-indigo-200">
            Revisa el avance de tus procesos, entrevistas próximas y prepara tu CV con IA.
          </p>
        </div>
        <Link to="/ayuda" className="btn-primary shrink-0">
          <Sparkles className="h-4 w-4" /> Hablar con Coach IA
        </Link>
      </div>

      {/* KPIs */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <KpiCard
          label="Postulaciones activas"
          value={applications.length}
          subtitle="En seguimiento activo"
          icon={<Briefcase className="h-5 w-5" />}
        />
        <KpiCard
          label="Entrevistas próximas"
          value={interviews.filter((i) => i.estado !== 'Reprogramada').length}
          subtitle="Semana Lunes a Viernes"
          icon={<CalendarDays className="h-5 w-5" />}
        />
        <KpiCard
          label="Vacantes guardadas"
          value={savedJobIds.length}
          subtitle="Listas para postular"
          icon={<Bookmark className="h-5 w-5" />}
        />
        <KpiCard
          label="Mensajes"
          value={messages.length}
          subtitle="Conversaciones con reclutadores"
          icon={<MessageSquare className="h-5 w-5" />}
        />
      </div>

      {/* Gráfica: Vacantes disponibles vs Postuladas */}
      <div className="card-nexa">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <BarChart3 className="h-4 w-4 text-nexa-primary" />
            <div>
              <h2 className="text-sm font-bold text-nexa-slate">
                Vacantes disponibles vs. Mis postulaciones
              </h2>
              <p className="text-[11px] text-slate-500">
                Has postulado a {applications.length} de {activeJobs.length} vacantes activas.
              </p>
            </div>
          </div>
          <Link
            to="/vacantes"
            className="inline-flex items-center gap-1 text-xs font-bold text-nexa-primary hover:text-nexa-glow"
          >
            Explorar vacantes <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>
        <VerticalBarChart data={vacanciesComparisonData} height={160} />
      </div>

      {/* Resumen por módulo del portal candidato */}
      <div className="card-nexa">
        <div className="mb-4">
          <h2 className="text-base font-bold text-nexa-slate">Resumen por Módulo — Candidato</h2>
          <p className="text-xs text-slate-500">
            Acceso rápido y métricas clave de cada sección de tu portal.
          </p>
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {candidateModules.map((mod) => (
            <Link
              key={mod.title}
              to={mod.to}
              className="group flex items-start justify-between rounded-xl border border-indigo-100 bg-slate-50/70 p-4 transition-all hover:border-nexa-primary hover:bg-nexa-soft/50"
            >
              <div className="space-y-1">
                <div className="flex items-center gap-2">
                  {mod.icon}
                  <span className="text-xs font-bold text-nexa-slate">{mod.title}</span>
                </div>
                <p className="text-lg font-extrabold text-nexa-deep">{mod.metric}</p>
                <p className="text-[11px] text-slate-500">{mod.detail}</p>
              </div>
              <ArrowRight className="h-4 w-4 text-slate-300 transition-transform group-hover:translate-x-0.5 group-hover:text-nexa-primary" />
            </Link>
          ))}
        </div>
      </div>

      {/* Postulaciones recientes */}
      <div className="card-nexa">
        <div className="mb-4 flex items-center justify-between">
          <div>
            <h2 className="text-base font-bold text-nexa-slate">Postulaciones recientes</h2>
            <p className="text-xs text-slate-500">Estado actualizado en tiempo real</p>
          </div>
          <Link
            to="/mis-postulaciones"
            className="inline-flex items-center gap-1 text-xs font-bold text-nexa-primary hover:text-nexa-glow"
          >
            Ver todas <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>

        <div className="divide-y divide-slate-100">
          {applications.map((app) => (
            <div
              key={app.id}
              className="flex flex-col justify-between gap-2 py-3.5 sm:flex-row sm:items-center"
            >
              <div>
                <p className="text-sm font-bold text-nexa-slate">{app.vacanteTitulo}</p>
                <p className="text-xs text-slate-500">
                  {app.empresa} · Postulado el {app.fechaPostulacion}
                </p>
              </div>
              <div className="flex items-center gap-2.5">
                <span className="rounded-full bg-nexa-soft px-3 py-1 text-xs font-bold text-nexa-primary">
                  Ajuste IA: {app.compatibilidadIa}%
                </span>
                <span className="rounded-full bg-emerald-50 px-3 py-1 text-xs font-semibold text-emerald-700">
                  {app.etapa}
                </span>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};

export default CandidateDashboardPage;
