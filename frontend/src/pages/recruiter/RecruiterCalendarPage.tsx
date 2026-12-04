import React, { useState } from 'react';
import { CalendarPlus, CheckCircle2, Video } from 'lucide-react';
import { useAppData } from '../../context/AppDataContext';
import { useToast } from '../../context/ToastContext';
import { InterviewItem } from '../../types';

const RecruiterCalendarPage: React.FC = () => {
  const { interviews, addInterview, updateInterviewStatus } = useAppData();
  const toast = useToast();

  const [candidatoNombre, setCandidatoNombre] = useState('');
  const [vacanteTitulo, setVacanteTitulo] = useState('Desarrollador Full Stack Senior (React / Node.js)');
  const [diaSemana, setDiaSemana] = useState<InterviewItem['diaSemana']>('Martes');
  const [fecha, setFecha] = useState('2026-12-08');
  const [hora, setHora] = useState('11:00 AM');
  const [enlaceSala, setEnlaceSala] = useState('https://meet.google.com/nexaflow-cr');

  const handleAdd = (e: React.FormEvent) => {
    e.preventDefault();
    if (!candidatoNombre.trim()) return;
    addInterview({
      candidatoNombre: candidatoNombre.trim(),
      vacanteTitulo,
      diaSemana,
      fecha,
      hora,
      entrevistador: 'Equipo Reclutamiento NexaFlow',
      enlaceSala,
      estado: 'Pendiente',
    });
    setCandidatoNombre('');
    toast.success('Entrevista agendada', `Programada para el ${diaSemana} ${fecha} a las ${hora}.`);
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-extrabold text-nexa-slate">Calendario de Entrevistas</h1>
        <p className="text-sm text-slate-500">
          Programa, confirma o reprograma entrevistas con enlace a sala virtual.
        </p>
      </div>

      <form onSubmit={handleAdd} className="card-nexa grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
        <input
          type="text"
          required
          value={candidatoNombre}
          onChange={(e) => setCandidatoNombre(e.target.value)}
          placeholder="Nombre del candidato *"
          className="input-field"
        />
        <input
          type="text"
          value={vacanteTitulo}
          onChange={(e) => setVacanteTitulo(e.target.value)}
          placeholder="Vacante"
          className="input-field"
        />
        <select
          value={diaSemana}
          onChange={(e) => setDiaSemana(e.target.value as InterviewItem['diaSemana'])}
          className="input-field"
        >
          <option value="Lunes">Lunes</option>
          <option value="Martes">Martes</option>
          <option value="Miércoles">Miércoles</option>
          <option value="Jueves">Jueves</option>
          <option value="Viernes">Viernes</option>
        </select>
        <input
          type="date"
          value={fecha}
          onChange={(e) => setFecha(e.target.value)}
          className="input-field"
        />
        <input
          type="text"
          value={hora}
          onChange={(e) => setHora(e.target.value)}
          placeholder="Hora (ej. 10:30 AM)"
          className="input-field"
        />
        <input
          type="url"
          value={enlaceSala}
          onChange={(e) => setEnlaceSala(e.target.value)}
          placeholder="URL Sala Virtual"
          className="input-field"
        />
        <div className="sm:col-span-2 lg:col-span-3 flex justify-end">
          <button type="submit" className="btn-primary">
            <CalendarPlus className="h-4 w-4" /> Agendar Entrevista
          </button>
        </div>
      </form>

      <div className="space-y-3">
        {interviews.map((item) => (
          <div
            key={item.id}
            className="card-nexa flex flex-col justify-between gap-3 sm:flex-row sm:items-center"
          >
            <div>
              <div className="flex items-center gap-2">
                <p className="text-sm font-bold text-nexa-slate">{item.candidatoNombre}</p>
                <span
                  className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold ${
                    item.estado === 'Confirmada'
                      ? 'bg-emerald-100 text-emerald-700'
                      : 'bg-amber-100 text-amber-700'
                  }`}
                >
                  {item.estado}
                </span>
              </div>
              <p className="text-xs text-slate-500">
                {item.vacanteTitulo} · {item.diaSemana} {item.fecha} · {item.hora}
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              {item.estado !== 'Confirmada' && (
                <button
                  type="button"
                  onClick={() => {
                    updateInterviewStatus(item.id, 'Confirmada');
                    toast.success('Entrevista confirmada', item.candidatoNombre);
                  }}
                  className="btn-primary px-3 py-1.5 text-xs"
                >
                  <CheckCircle2 className="h-3.5 w-3.5" /> Confirmar
                </button>
              )}
              <a
                href={item.enlaceSala}
                target="_blank"
                rel="noreferrer"
                className="btn-secondary px-3 py-1.5 text-xs"
              >
                <Video className="h-3.5 w-3.5" /> Sala virtual
              </a>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};

export default RecruiterCalendarPage;
