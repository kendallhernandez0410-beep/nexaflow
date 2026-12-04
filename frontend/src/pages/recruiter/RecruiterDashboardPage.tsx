import React from 'react';
import { Link } from 'react-router-dom';
import { Briefcase, Users, CalendarClock, Sparkles, ArrowRight } from 'lucide-react';
import KpiCard from '../../components/KpiCard';
import { useAppData } from '../../context/AppDataContext';
import { KanbanStage } from '../../types';

const STAGES: KanbanStage[] = ['Postulados', 'Preselección', 'Entrevista', 'Oferta'];

const RecruiterDashboardPage: React.FC = () => {
  const { jobs, candidates, interviews } = useAppData();

  const activeJobs = jobs.filter((j) => j.estado === 'Activa').length;
  const avgMatch = Math.round(
    candidates.reduce((acc, c) => acc + c.compatibilidadIa, 0) / Math.max(1, candidates.length)
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-3 rounded-2xl bg-nexa-deep p-6 text-white sm:flex-row sm:items-center">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-nexa-glow">
            Panel Ejecutivo de Reclutamiento
          </p>
          <h1 className="mt-1 text-2xl font-extrabold">Resumen Operativo NexaFlow</h1>
          <p className="mt-1 text-sm text-indigo-200">
            Visión en tiempo real de vacantes, candidatos con ajuste IA y cumplimiento Ley N.º 8968.
          </p>
        </div>
        <Link to="/panel/asistente" className="btn-primary shrink-0">
          <Sparkles className="h-4 w-4" /> Abrir Copiloto IA
        </Link>
      </div>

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

      <div className="card-nexa">
        <div className="mb-4 flex items-center justify-between">
          <h2 className="text-base font-bold text-nexa-slate">Estado del Embudo de Selección</h2>
          <Link
            to="/panel/embudo"
            className="inline-flex items-center gap-1 text-xs font-bold text-nexa-primary hover:text-nexa-glow"
          >
            Ir al Kanban <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          {STAGES.map((stage) => {
            const count = candidates.filter((c) => c.etapa === stage).length;
            return (
              <div key={stage} className="rounded-xl bg-nexa-soft p-4 text-center">
                <p className="text-xs font-semibold text-nexa-deep">{stage}</p>
                <p className="mt-1 text-2xl font-extrabold text-nexa-primary">{count}</p>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};

export default RecruiterDashboardPage;
