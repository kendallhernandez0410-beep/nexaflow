import React from 'react';
import { Link } from 'react-router-dom';
import { Briefcase, CalendarDays, Bookmark, MessageSquare, ArrowRight, Sparkles } from 'lucide-react';
import KpiCard from '../../components/KpiCard';
import { useAuth } from '../../context/AuthContext';
import { useAppData } from '../../context/AppDataContext';

const CandidateDashboardPage: React.FC = () => {
  const { user } = useAuth();
  const { applications, interviews, savedJobIds, messages } = useAppData();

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
