import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Briefcase,
  Users,
  CalendarClock,
  Sparkles,
  ArrowRight,
  ClipboardCheck,
  Scale,
  Landmark,
  Cpu,
  BarChart3,
  PieChart,
  Settings,
  Kanban,
} from 'lucide-react';
import axiosClient from '../../api/axiosClient';
import KpiCard from '../../components/KpiCard';
import AdminVacanciesApplicationsReport from '../../components/admin/AdminVacanciesApplicationsReport';
import {
  VerticalBarChart,
  DonutChart,
  HorizontalBarChart,
} from '../../components/charts/NexaCharts';
import { useAuth } from '../../context/AuthContext';
import { useAppData } from '../../context/AppDataContext';
import { KanbanStage } from '../../types';

const STAGES: KanbanStage[] = ['Postulados', 'Preselección', 'Entrevista', 'Oferta'];

interface AiMonitorSummary {
  resumen: {
    total_ejecuciones: number;
    agentes_activos: number;
    proveedores_activos: number;
  };
  porAgente: Array<{ nombre_agente: string; total: number }>;
}

const RecruiterDashboardPage: React.FC = () => {
  const { user } = useAuth();
  const { jobs, candidates, interviews, evaluations, legalAudits, internalUsers } = useAppData();
  const [aiMonitor, setAiMonitor] = useState<AiMonitorSummary | null>(null);

  const isAdmin = user?.rol === 'admin';

  useEffect(() => {
    let active = true;
    axiosClient
      .get('/reportes/ia-monitor')
      .then(({ data }) => {
        if (active && data?.ok && data.data) {
          setAiMonitor(data.data as AiMonitorSummary);
        }
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);

  const activeJobs = jobs.filter((j) => j.estado === 'Activa').length;
  const avgMatch = Math.round(
    candidates.reduce((acc, c) => acc + c.compatibilidadIa, 0) / Math.max(1, candidates.length)
  );
  const completedEvals = evaluations.filter((e) => e.estado === 'Completada').length;

  // Gráfica 1: Embudo Kanban (Barras Verticales)
  const funnelData = STAGES.map((stage, idx) => ({
    label: stage,
    value: candidates.filter((c) => c.etapa === stage).length,
    color: ['#818CF8', '#6366F1', '#4338CA', '#10B981'][idx],
  }));

  // Gráfica 2: Vacantes por Modalidad (Dona)
  const modalityData = [
    { label: 'Remoto', value: jobs.filter((j) => j.modalidad === 'Remoto').length, color: '#4338CA' },
    { label: 'Híbrido', value: jobs.filter((j) => j.modalidad === 'Híbrido').length, color: '#818CF8' },
    {
      label: 'Presencial',
      value: jobs.filter((j) => j.modalidad === 'Presencial').length,
      color: '#1E1B4B',
    },
  ];

  // Gráfica 3 (Admin): Top Agentes IA desde MySQL
  const aiAgentsChartData = (aiMonitor?.porAgente || []).slice(0, 6).map((a, idx) => ({
    label: a.nombre_agente,
    value: Number(a.total || 0),
    color: ['#1E1B4B', '#4338CA', '#6366F1', '#818CF8', '#10B981', '#F59E0B'][idx % 6],
  }));

  // Gráfica 3 (Reclutador): Estado de Entrevistas Agendadas (Dona)
  const interviewsStatusData = [
    {
      label: 'Confirmadas',
      value: interviews.filter((i) => i.estado === 'Confirmada').length,
      color: '#10B981',
    },
    {
      label: 'Pendientes',
      value: interviews.filter((i) => i.estado === 'Pendiente').length,
      color: '#4338CA',
    },
    {
      label: 'Reprogramadas',
      value: interviews.filter((i) => i.estado === 'Reprogramada').length,
      color: '#F59E0B',
    },
  ];

  // Gráfica 4: Distribución de Compatibilidad IA de Candidatos
  const matchDistribution = [
    {
      label: 'Ajuste sobresaliente (90% - 100%)',
      value: candidates.filter((c) => c.compatibilidadIa >= 90).length,
      color: '#10B981',
    },
    {
      label: 'Ajuste alto (80% - 89%)',
      value: candidates.filter((c) => c.compatibilidadIa >= 80 && c.compatibilidadIa < 90).length,
      color: '#4338CA',
    },
    {
      label: 'En evaluación (< 80%)',
      value: candidates.filter((c) => c.compatibilidadIa < 80).length,
      color: '#F59E0B',
    },
  ];

  const moduleSummary = isAdmin
    ? [
        {
          title: 'Vacantes',
          metric: `${activeJobs} activas`,
          detail: `${jobs.length} publicadas en catálogo`,
          to: '/panel/vacantes',
          icon: <Briefcase className="h-4 w-4 text-nexa-primary" />,
        },
        {
          title: 'Candidatos & Kanban',
          metric: `${candidates.length} perfiles`,
          detail: `${candidates.filter((c) => c.etapa === 'Oferta').length} en etapa de Oferta`,
          to: '/panel/candidatos',
          icon: <Users className="h-4 w-4 text-nexa-primary" />,
        },
        {
          title: 'Reportes & 12 Agentes IA',
          metric: `${aiMonitor?.resumen?.total_ejecuciones ?? 0} ejecuciones`,
          detail: `${aiMonitor?.resumen?.proveedores_activos ?? 0} proveedores IA activos`,
          to: '/panel/reportes',
          icon: <Cpu className="h-4 w-4 text-nexa-primary" />,
        },
        {
          title: 'Finanzas CR & Hacienda',
          metric: 'En vivo',
          detail: 'Tipo cambio BCCR + Escáner visual IA',
          to: '/panel/finanzas',
          icon: <Landmark className="h-4 w-4 text-nexa-primary" />,
        },
        {
          title: 'Legal Ley 8968 & RAG',
          metric: `${legalAudits.length} eventos`,
          detail: 'Auditoría ARCO + Drive RAG',
          to: '/panel/legal',
          icon: <Scale className="h-4 w-4 text-nexa-primary" />,
        },
        {
          title: 'Ajustes & Roles',
          metric: `${internalUsers.length} usuarios`,
          detail: 'Control RBAC multi-tenant',
          to: '/panel/ajustes',
          icon: <Settings className="h-4 w-4 text-nexa-primary" />,
        },
      ]
    : [
        {
          title: 'Gestión de Vacantes',
          metric: `${activeJobs} activas`,
          detail: 'Redactor IA + Banner PNG 1200×628',
          to: '/panel/vacantes',
          icon: <Briefcase className="h-4 w-4 text-nexa-primary" />,
        },
        {
          title: 'Embudo Kanban',
          metric: `${candidates.length} candidatos`,
          detail: `${candidates.filter((c) => c.etapa === 'Oferta').length} listos para oferta`,
          to: '/panel/embudo',
          icon: <Kanban className="h-4 w-4 text-nexa-primary" />,
        },
        {
          title: 'Calendario de Entrevistas',
          metric: `${interviews.length} agendadas`,
          detail: `${interviews.filter((i) => i.estado === 'Confirmada').length} confirmadas`,
          to: '/panel/calendario',
          icon: <CalendarClock className="h-4 w-4 text-nexa-primary" />,
        },
        {
          title: 'Evaluaciones Técnicas',
          metric: `${evaluations.length} pruebas`,
          detail: `${completedEvals} completadas`,
          to: '/panel/evaluaciones',
          icon: <ClipboardCheck className="h-4 w-4 text-nexa-primary" />,
        },
        {
          title: 'Copiloto & Reportes IA',
          metric: `${aiMonitor?.resumen?.total_ejecuciones ?? 0} usos IA`,
          detail: 'Comparador, PDF y CSV en vivo',
          to: '/panel/reportes',
          icon: <BarChart3 className="h-4 w-4 text-nexa-primary" />,
        },
        {
          title: 'Base de Candidatos',
          metric: `${candidates.length} perfiles`,
          detail: 'CV Ciego IA y documentos PDF',
          to: '/panel/candidatos',
          icon: <Users className="h-4 w-4 text-nexa-primary" />,
        },
      ];

  return (
    <div className="space-y-6">
      {/* Banner principal diferenciado por rol */}
      <div
        className={`flex flex-col justify-between gap-3 rounded-2xl p-6 text-white sm:flex-row sm:items-center ${
          isAdmin
            ? 'border-t-4 border-amber-400 bg-gradient-to-r from-[#16133B] to-[#262063]'
            : 'border-t-4 border-nexa-glow bg-nexa-deep'
        }`}
      >
        <div>
          <p
            className={`text-xs font-semibold uppercase tracking-wider ${
              isAdmin ? 'text-amber-300' : 'text-nexa-glow'
            }`}
          >
            {isAdmin
              ? 'Panel Ejecutivo del Administrador'
              : 'Panel Operativo del Reclutador'}
          </p>
          <h1 className="mt-1 text-2xl font-extrabold">
            {isAdmin ? 'Resumen Global y Gobernanza NexaFlow' : 'Resumen de Reclutamiento y Talento'}
          </h1>
          <p className="mt-1 text-sm text-indigo-200">
            {isAdmin
              ? 'Visión consolidada en tiempo real de vacantes, embudo Kanban, 15 agentes de IA, finanzas CR y Ley N.º 8968.'
              : 'Control visual de tus vacantes activas, embudo de selección, entrevistas y compatibilidad IA de candidatos.'}
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Link to="/panel/reportes" className="btn-secondary shrink-0 text-xs">
            <BarChart3 className="h-4 w-4" /> Reportes IA
          </Link>
          <Link to="/panel/asistente" className="btn-primary shrink-0 text-xs">
            <Sparkles className="h-4 w-4" /> Abrir Copiloto IA
          </Link>
        </div>
      </div>

      {/* Vista Admin: Reporte 24h consolidado + Gobernanza (sin duplicar KPIs ni embudo) */}
      {isAdmin ? (
        <>
          <AdminVacanciesApplicationsReport />

          {/* Gráficas de Gobernanza Admin: Uso de Agentes IA + Vacantes por Modalidad */}
          <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
            <div className="card-nexa">
              <div className="mb-3 flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Cpu className="h-4 w-4 text-nexa-primary" />
                  <h2 className="text-sm font-bold text-nexa-slate">
                    Uso en Vivo de Agentes IA
                  </h2>
                </div>
                <Link
                  to="/panel/reportes"
                  className="inline-flex items-center gap-1 text-xs font-bold text-nexa-primary hover:text-nexa-glow"
                >
                  Monitor IA <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              </div>
              <HorizontalBarChart data={aiAgentsChartData} />
            </div>

            <div className="card-nexa">
              <div className="mb-3 flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <PieChart className="h-4 w-4 text-nexa-primary" />
                  <h2 className="text-sm font-bold text-nexa-slate">
                    Distribución de Vacantes por Modalidad
                  </h2>
                </div>
                <Link
                  to="/panel/vacantes"
                  className="inline-flex items-center gap-1 text-xs font-bold text-nexa-primary hover:text-nexa-glow"
                >
                  Vacantes <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              </div>
              <DonutChart data={modalityData} centerLabel="Vacantes" />
            </div>
          </div>
        </>
      ) : (
        <>
          {/* Vista Reclutador: KPIs operativos + Gráficas de selección */}
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <KpiCard
              label="Vacantes activas"
              value={activeJobs}
              subtitle={`${jobs.length} totales registradas`}
              icon={<Briefcase className="h-5 w-5" />}
            />
            <KpiCard
              label="Candidatos en embudo"
              value={candidates.length}
              subtitle="Distribuidos en 4 etapas"
              icon={<Users className="h-5 w-5" />}
            />
            <KpiCard
              label="Compatibilidad IA promedio"
              value={`${avgMatch}%`}
              subtitle="Evaluación automática de perfiles"
              icon={<Sparkles className="h-5 w-5" />}
            />
            <KpiCard
              label="Entrevistas agendadas"
              value={interviews.length}
              subtitle={`${interviews.filter((i) => i.estado === 'Confirmada').length} confirmadas`}
              icon={<CalendarClock className="h-5 w-5" />}
            />
          </div>

          <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
            <div className="card-nexa">
              <div className="mb-3 flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <BarChart3 className="h-4 w-4 text-nexa-primary" />
                  <h2 className="text-sm font-bold text-nexa-slate">
                    Embudo de Selección (Kanban)
                  </h2>
                </div>
                <Link
                  to="/panel/embudo"
                  className="inline-flex items-center gap-1 text-xs font-bold text-nexa-primary hover:text-nexa-glow"
                >
                  Kanban <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              </div>
              <VerticalBarChart data={funnelData} />
            </div>

            <div className="card-nexa">
              <div className="mb-3 flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <CalendarClock className="h-4 w-4 text-nexa-primary" />
                  <h2 className="text-sm font-bold text-nexa-slate">
                    Estado de Entrevistas Agendadas
                  </h2>
                </div>
                <Link
                  to="/panel/calendario"
                  className="inline-flex items-center gap-1 text-xs font-bold text-nexa-primary hover:text-nexa-glow"
                >
                  Calendario <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              </div>
              <DonutChart data={interviewsStatusData} centerLabel="Citas" />
            </div>
          </div>

          <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
            <div className="card-nexa">
              <div className="mb-3 flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <PieChart className="h-4 w-4 text-nexa-primary" />
                  <h2 className="text-sm font-bold text-nexa-slate">
                    Distribución de Vacantes por Modalidad
                  </h2>
                </div>
                <Link
                  to="/panel/vacantes"
                  className="inline-flex items-center gap-1 text-xs font-bold text-nexa-primary hover:text-nexa-glow"
                >
                  Vacantes <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              </div>
              <DonutChart data={modalityData} centerLabel="Vacantes" />
            </div>

            <div className="card-nexa">
              <div className="mb-3 flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Sparkles className="h-4 w-4 text-nexa-primary" />
                  <h2 className="text-sm font-bold text-nexa-slate">
                    Calidad de Candidatos por Ajuste IA
                  </h2>
                </div>
                <Link
                  to="/panel/candidatos"
                  className="inline-flex items-center gap-1 text-xs font-bold text-nexa-primary hover:text-nexa-glow"
                >
                  Candidatos <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              </div>
              <HorizontalBarChart data={matchDistribution} />
            </div>
          </div>
        </>
      )}

      {/* Resumen consolidado de todos los módulos del panel */}
      <div className="card-nexa">
        <div className="mb-4 flex items-center justify-between">
          <div>
            <h2 className="text-base font-bold text-nexa-slate">
              {isAdmin ? 'Resumen por Módulo — Administrador' : 'Resumen por Módulo — Reclutador'}
            </h2>
            <p className="text-xs text-slate-500">
              Acceso rápido y métricas clave de cada sección de tu panel.
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {moduleSummary.map((mod) => (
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
    </div>
  );
};

export default RecruiterDashboardPage;
