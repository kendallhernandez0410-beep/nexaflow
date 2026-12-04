import React from 'react';
import { Link } from 'react-router-dom';
import { Bookmark, Send, Trash2 } from 'lucide-react';
import { useAppData } from '../../context/AppDataContext';
import { useToast } from '../../context/ToastContext';

const SavedJobsPage: React.FC = () => {
  const { jobs, savedJobIds, applications, toggleSaveJob, applyToJob } = useAppData();
  const toast = useToast();

  const savedJobs = jobs.filter((j) => savedJobIds.includes(j.id));

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-extrabold text-nexa-slate">Vacantes Guardadas</h1>
        <p className="text-sm text-slate-500">
          Oportunidades marcadas para revisar y postular cuando estés listo.
        </p>
      </div>

      {savedJobs.length === 0 ? (
        <div className="card-nexa py-12 text-center">
          <Bookmark className="mx-auto h-10 w-10 text-indigo-300" />
          <p className="mt-2 text-sm font-bold text-nexa-slate">No tienes vacantes guardadas</p>
          <Link to="/vacantes" className="btn-primary mt-4">
            Explorar vacantes
          </Link>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {savedJobs.map((job) => {
            const isApplied = applications.some((a) => a.vacanteId === job.id);
            return (
              <div key={job.id} className="card-nexa flex flex-col justify-between gap-4">
                <div>
                  <span className="rounded-full bg-nexa-soft px-2.5 py-0.5 text-[11px] font-bold text-nexa-primary">
                    {job.modalidad} · {job.ubicacion}
                  </span>
                  <h2 className="mt-2 text-base font-bold text-nexa-slate">{job.titulo}</h2>
                  <p className="text-xs text-slate-500">{job.empresa}</p>
                  <p className="mt-2 text-xs text-slate-600">{job.descripcion}</p>
                </div>

                <div className="flex items-center justify-end gap-2 border-t border-slate-100 pt-3">
                  <button
                    type="button"
                    onClick={() => {
                      toggleSaveJob(job.id);
                      toast.info('Eliminada de guardadas');
                    }}
                    className="btn-secondary px-3 py-1.5 text-xs"
                  >
                    <Trash2 className="h-3.5 w-3.5" /> Quitar
                  </button>
                  <button
                    type="button"
                    disabled={isApplied}
                    onClick={() => {
                      if (applyToJob(job)) {
                        toast.success('Postulación enviada', job.titulo);
                      }
                    }}
                    className="btn-primary px-3.5 py-1.5 text-xs"
                  >
                    <Send className="h-3.5 w-3.5" /> {isApplied ? 'Postulado' : 'Postular ahora'}
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};

export default SavedJobsPage;
