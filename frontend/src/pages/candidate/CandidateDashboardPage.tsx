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
  BarChart3,
  Award,
} from 'lucide-react';
import KpiCard from '../../components/KpiCard';
import { VerticalBarChart, RadialGaugeChart } from '../../components/charts/NexaCharts';
import { useAuth } from '../../context/AuthContext';
import { useAppData } from '../../context/AppDataContext';
import { KanbanStage } from '../../types';

const STAGES: KanbanStage[] = ['Postulados', 'Preselección', 'Entrevista', 'Oferta'];

const CandidateDashboardPage: React.FC = () => {
  const { user } = useAuth();
  const { applications, interviews, savedJobIds, messages, evaluations } = useAppData();

  const avgMatch = Math.round(
    applications.reduce((acc, a) => acc + a.compatibilidadIa, 0) / Math.max(1, applications.length)
  );
  const completedEvals = evaluations.filter((e) => e.estado === 'Completada').length;
  const evalProgress = Math.round((completedEvals / Math.max(1, evaluations.length)) * 100);

  const stageChartData = STAGES.map((stage, idx) => ({
    label: stage,
    value: applications.filter((a) => a.etapa === stage).length,
    color: ['#818CF8', '#6366F1', '#4338CA', '#10B981'][idx],
  }));

  const candidateModules = [
    {
      title: 'Catálogo de Vacantes',
      metric: `${savedJobIds.length} guardadas`,
      detail: 'Explora vacantes activas en CR',
      to: '/vacantes',
      icon: <Briefcase className="h-4 w-4 text-nexa-primary" />,
    },
    {
      title: 'Evaluaciones Técnicas',
      metric: `${completedEvals}/${evaluations.length}`,
      detail: 'Pruebas completadas',
      to: '/evaluaciones',
      icon: <ClipboardCheck className="h-4 w-4 text-nexa-primary" />,
    },
    {
      title: 'Coach & Entrevista IA',
      metric: 'Voz + RAG',
      detail: 'Simulador con rúbrica real',
      to: '/ayuda',
      icon: <Sparkles className="h-4 w-4 text-nexa-primary" />,
    },
    {
      title: 'Privacidad ARCO',
      metric: 'Ley N.º 8968',
      detail: 'Expediente JSON y control total',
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
            Resumen completo de tus postulaciones, entrevistas, evaluaciones técnicas y progreso IA.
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

      {/* Gráficas del Panel Candidato */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
        <div className="card-nexa">
          <div className="mb-3 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <BarChart3 className="h-4 w-4 text-nexa-primary" />
              <h2 className="text-sm font-bold text-nexa-slate">
                Avance de Mis Postulaciones por Etapa
              </h2>
            </div>
            <Link
              to="/mis-postulaciones"
              className="inline-flex items-center gap-1 text-xs font-bold text-nexa-primary hover:text-nexa-glow"
            >
              Ver detalle <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>
          <VerticalBarChart data={stageChartData} />
        </div>

        <div className="card-nexa flex flex-col justify-between">
          <div className="mb-3 flex items-center gap-2">
            <Award className="h-4 w-4 text-nexa-primary" />
            <h2 className="text-sm font-bold text-nexa-slate">
              Indicadores de Perfil y Evaluaciones
            </h2>
          </div>
          <div className="grid grid-cols-2 gap-4 py-2">
            <RadialGaugeChart
              value={avgMatch}
              label="Ajuste IA Promedio"
              subtitle="Compatibilidad de tu CV"
              color="#4338CA"
            />
            <RadialGaugeChart
              value={evalProgress}
              label="Evaluaciones"
              subtitle={`${completedEvals} de ${evaluations.length} completadas`}
              color="#10B981"
            />
          </div>
        </div>
      </div>

      {/* Resumen por módulo del portal candidato */}
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {candidateModules.map((mod) => (
          <Link
            key={mod.title}
            to={mod.to}
            className="group flex items-start justify-between rounded-xl border border-indigo-100 bg-white p-4 shadow-sm transition-all hover:border-nexa-primary hover:bg-nexa-soft/40"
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
