import React from 'react';
import { useNavigate } from 'react-router-dom';
import { CalendarDays, Video, Clock, User } from 'lucide-react';
import EmptyState from '../../components/ui/EmptyState';
import { useAppData } from '../../context/AppDataContext';

const DAYS: Array<'Lunes' | 'Martes' | 'Miércoles' | 'Jueves' | 'Viernes'> = [
  'Lunes',
  'Martes',
  'Miércoles',
  'Jueves',
  'Viernes',
];

const CandidateInterviewsPage: React.FC = () => {
  const navigate = useNavigate();
  const { interviews } = useAppData();

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-extrabold text-nexa-slate">Agenda Semanal de Entrevistas</h1>
        <p className="text-sm text-slate-500">
          Calendario de Lunes a Viernes con acceso directo a tu sala virtual.
        </p>
      </div>

      {interviews.length === 0 ? (
        <EmptyState
          icon={<CalendarDays className="h-6 w-6" />}
          title="No tienes entrevistas programadas esta semana"
          description="Cuando un reclutador agende una sesión contigo, aparecerá aquí organizada de Lunes a Viernes con el enlace a la sala virtual."
          actionLabel="Ver mis postulaciones"
          onAction={() => navigate('/mis-postulaciones')}
        />
      ) : (
      <div className="grid grid-cols-1 gap-4 md:grid-cols-5">
        {DAYS.map((day) => {
          const items = interviews.filter((i) => i.diaSemana === day);
          return (
            <div key={day} className="card-nexa flex flex-col gap-3 p-4">
              <div className="flex items-center justify-between border-b border-indigo-100 pb-2">
                <span className="text-sm font-extrabold text-nexa-deep">{day}</span>
                <span className="rounded-full bg-nexa-soft px-2 py-0.5 text-[11px] font-bold text-nexa-primary">
                  {items.length}
                </span>
              </div>

              {items.length === 0 ? (
                <div className="flex flex-1 flex-col items-center justify-center py-6 text-center text-xs text-slate-400">
                  <CalendarDays className="mb-1.5 h-5 w-5 opacity-50" />
                  Sin entrevistas
                </div>
              ) : (
                items.map((item) => (
                  <div
                    key={item.id}
                    className="space-y-2 rounded-xl border border-indigo-100 bg-nexa-soft/60 p-3"
                  >
                    <span
                      className={`inline-block rounded-full px-2 py-0.5 text-[10px] font-bold ${
                        item.estado === 'Confirmada'
                          ? 'bg-emerald-100 text-emerald-700'
                          : 'bg-amber-100 text-amber-700'
                      }`}
                    >
                      {item.estado}
                    </span>
                    <p className="text-xs font-bold text-nexa-slate">{item.vacanteTitulo}</p>
                    <p className="flex items-center gap-1 text-[11px] text-slate-600">
                      <Clock className="h-3 w-3 text-nexa-primary" /> {item.fecha} · {item.hora}
                    </p>
                    <p className="flex items-center gap-1 text-[11px] text-slate-600">
                      <User className="h-3 w-3 text-nexa-primary" /> {item.entrevistador}
                    </p>
                    <a
                      href={item.enlaceSala}
                      target="_blank"
                      rel="noreferrer"
                      className="btn-primary w-full py-1.5 text-xs"
                    >
                      <Video className="h-3.5 w-3.5" /> Unirse a sala
                    </a>
                  </div>
                ))
              )}
            </div>
          );
        })}
      </div>
      )}
    </div>
  );
};

export default CandidateInterviewsPage;
