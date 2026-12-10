import React, { useMemo, useState } from 'react';
import { Search, MapPin, Bookmark, Send, Briefcase } from 'lucide-react';
import ApplyJobModal, { SubmittedApplicationData } from '../../components/candidate/ApplyJobModal';
import { useAppData } from '../../context/AppDataContext';
import { useToast } from '../../context/ToastContext';
import { JobModality, JobVacancy } from '../../types';

const JobsCatalogPage: React.FC = () => {
  const { jobs, savedJobIds, applications, toggleSaveJob, applyToJob } = useAppData();
  const toast = useToast();

  const [keyword, setKeyword] = useState('');
  const [ubicacion, setUbicacion] = useState('');
  const [area, setArea] = useState('');
  const [modalidad, setModalidad] = useState<'' | JobModality>('');
  const [applyingJob, setApplyingJob] = useState<JobVacancy | null>(null);

  const activeJobs = useMemo(() => jobs.filter((j) => j.estado === 'Activa'), [jobs]);

  const areasUnicas = useMemo(
    () => Array.from(new Set(activeJobs.map((j) => j.area))),
    [activeJobs]
  );

  const filtered = useMemo(() => {
    const q = keyword.trim().toLowerCase();
    const loc = ubicacion.trim().toLowerCase();
    return activeJobs.filter((j) => {
      const matchKey =
        !q ||
        j.titulo.toLowerCase().includes(q) ||
        j.empresa.toLowerCase().includes(q) ||
        j.requisitos.some((r) => r.toLowerCase().includes(q));
      const matchLoc = !loc || j.ubicacion.toLowerCase().includes(loc);
      const matchArea = !area || j.area === area;
      const matchMod = !modalidad || j.modalidad === modalidad;
      return matchKey && matchLoc && matchArea && matchMod;
    });
  }, [activeJobs, keyword, ubicacion, area, modalidad]);

  const handleApply = (job: JobVacancy) => {
    const already = applications.some((a) => a.vacanteId === job.id);
    if (already) {
      toast.info('Ya estás postulado', 'Puedes revisar el avance en Mis Postulaciones.');
      return;
    }
    setApplyingJob(job);
  };

  const handleApplicationSubmitted = (job: JobVacancy, submitted: SubmittedApplicationData) => {
    applyToJob(job, { ...submitted, skipApi: true });
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-extrabold text-nexa-slate">Explorar Vacantes</h1>
        <p className="text-sm text-slate-500">
          Filtra en tiempo real por palabra clave, ubicación, área y modalidad en Costa Rica.
        </p>
      </div>

      {/* Filtros en tiempo real */}
      <div className="card-nexa grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <div className="relative">
          <Search className="pointer-events-none absolute left-3 top-3 h-4 w-4 text-slate-400" />
          <input
            type="text"
            value={keyword}
            onChange={(e) => setKeyword(e.target.value)}
            placeholder="Palabra clave o tecnología..."
            className="input-field pl-9"
          />
        </div>

        <div className="relative">
          <MapPin className="pointer-events-none absolute left-3 top-3 h-4 w-4 text-slate-400" />
          <input
            type="text"
            value={ubicacion}
            onChange={(e) => setUbicacion(e.target.value)}
            placeholder="Ubicación (San José, Heredia...)"
            className="input-field pl-9"
          />
        </div>

        <select value={area} onChange={(e) => setArea(e.target.value)} className="input-field">
          <option value="">Todas las áreas</option>
          {areasUnicas.map((a) => (
            <option key={a} value={a}>
              {a}
            </option>
          ))}
        </select>

        <select
          value={modalidad}
          onChange={(e) => setModalidad(e.target.value as '' | JobModality)}
          className="input-field"
        >
          <option value="">Todas las modalidades</option>
          <option value="Remoto">Remoto</option>
          <option value="Híbrido">Híbrido</option>
          <option value="Presencial">Presencial</option>
        </select>
      </div>

      {/* Resultados */}
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        {filtered.map((job) => {
          const isSaved = savedJobIds.includes(job.id);
          const isApplied = applications.some((a) => a.vacanteId === job.id);

          return (
            <div key={job.id} className="card-nexa flex flex-col justify-between gap-4">
              <div>
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <span className="rounded-full bg-nexa-soft px-2.5 py-0.5 text-[11px] font-bold text-nexa-primary">
                      {job.modalidad}
                    </span>
                    <h2 className="mt-2 text-base font-bold text-nexa-slate">{job.titulo}</h2>
                    <p className="text-xs font-medium text-slate-500">
                      {job.empresa} · {job.ubicacion} · {job.area}
                    </p>
                  </div>
                  <span className="shrink-0 text-[11px] text-slate-400">{job.publicadaHace}</span>
                </div>

                <p className="mt-3 text-xs leading-relaxed text-slate-600">{job.descripcion}</p>

                <div className="mt-3 flex flex-wrap gap-1.5">
                  {job.requisitos.map((req) => (
                    <span
                      key={req}
                      className="rounded-md bg-slate-100 px-2 py-0.5 text-[11px] font-medium text-slate-700"
                    >
                      {req}
                    </span>
                  ))}
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-3">
                <p className="text-xs font-bold text-nexa-deep">
                  ₡{job.salarioMinCrc.toLocaleString('es-CR')} - ₡
                  {job.salarioMaxCrc.toLocaleString('es-CR')}
                </p>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      toggleSaveJob(job.id);
                      toast.info(isSaved ? 'Vacante removida de guardadas' : 'Vacante guardada');
                    }}
                    className={`btn-secondary px-3 py-1.5 text-xs ${
                      isSaved ? 'border-nexa-primary bg-indigo-100' : ''
                    }`}
                  >
                    <Bookmark className={`h-3.5 w-3.5 ${isSaved ? 'fill-nexa-primary' : ''}`} />
                    {isSaved ? 'Guardada' : 'Guardar'}
                  </button>
                  <button
                    type="button"
                    disabled={isApplied}
                    onClick={() => handleApply(job)}
                    className="btn-primary px-3.5 py-1.5 text-xs"
                  >
                    <Send className="h-3.5 w-3.5" />
                    {isApplied ? 'Postulado' : 'Postular'}
                  </button>
                </div>
              </div>
            </div>
          );
        })}

        {filtered.length === 0 && (
          <div className="card-nexa col-span-full py-12 text-center">
            <Briefcase className="mx-auto h-10 w-10 text-indigo-300" />
            <p className="mt-2 text-sm font-bold text-nexa-slate">
              No encontramos vacantes con esos filtros
            </p>
            <p className="text-xs text-slate-500">Prueba ajustando la búsqueda o modalidad.</p>
          </div>
        )}
      </div>
      <ApplyJobModal
        job={applyingJob}
        onClose={() => setApplyingJob(null)}
        onSubmitted={handleApplicationSubmitted}
      />
    </div>
  );
};

export default JobsCatalogPage;
