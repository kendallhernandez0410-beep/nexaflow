import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Bookmark, Send, Trash2 } from 'lucide-react';
import ApplyJobModal, { SubmittedApplicationData } from '../../components/candidate/ApplyJobModal';
import EmptyState from '../../components/ui/EmptyState';
import { useAppData } from '../../context/AppDataContext';
import { useToast } from '../../context/ToastContext';
import { JobVacancy } from '../../types';

const SavedJobsPage: React.FC = () => {
  const navigate = useNavigate();
  const { jobs, savedJobIds, applications, toggleSaveJob, applyToJob } = useAppData();
  const toast = useToast();
  const [applyingJob, setApplyingJob] = useState<JobVacancy | null>(null);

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
        <EmptyState
          icon={<Bookmark className="h-6 w-6" />}
          title="No tienes vacantes guardadas"
          description="Guarda las ofertas que más te interesen para compararlas y postular cuando tengas tu CV listo."
          actionLabel="Explorar vacantes"
          onAction={() => navigate('/vacantes')}
        />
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
                    onClick={() => setApplyingJob(job)}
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
      <ApplyJobModal
        job={applyingJob}
        onClose={() => setApplyingJob(null)}
        onSubmitted={(job: JobVacancy, submitted: SubmittedApplicationData) => {
          applyToJob(job, { ...submitted, skipApi: true });
        }}
      />
    </div>
  );
};

export default SavedJobsPage;
