import React, { useState } from 'react';
import { Plus, Sparkles, Trash2, Briefcase, Image as ImageIcon, ShieldCheck, AlertTriangle } from 'lucide-react';
import axiosClient from '../../api/axiosClient';
import EmptyState from '../../components/ui/EmptyState';
import BannerPreviewModal, {
  GeneratedBannerData,
} from '../../components/recruiter/BannerPreviewModal';
import { useAppData } from '../../context/AppDataContext';
import { useToast } from '../../context/ToastContext';
import { JobModality, JobStatus } from '../../types';
import LoadingSpinner from '../../components/LoadingSpinner';

const RecruiterJobsPage: React.FC = () => {
  const { jobs, addJob, updateJobStatus, deleteJob } = useAppData();
  const toast = useToast();

  const [titulo, setTitulo] = useState('');
  const [area, setArea] = useState('Ingeniería de Software');
  const [ubicacion, setUbicacion] = useState('San José');
  const [modalidad, setModalidad] = useState<JobModality>('Híbrido');
  const [salarioMin, setSalarioMin] = useState('1500000');
  const [salarioMax, setSalarioMax] = useState('2100000');
  const [requisitosText, setRequisitosText] = useState('React, TypeScript, Node.js, PostgreSQL');
  const [descripcion, setDescripcion] = useState('');
  const [aiLoading, setAiLoading] = useState(false);
  const [auditDictamen, setAuditDictamen] = useState<{
    aprobado: boolean;
    puntaje_cumplimiento: number;
    alertas_detectadas: string[];
    recomendaciones: string[];
  } | null>(null);
  const [bannerLoadingId, setBannerLoadingId] = useState<string | null>(null);
  const [activeBanner, setActiveBanner] = useState<GeneratedBannerData | null>(null);

  const handleGenerateBanner = async (job: (typeof jobs)[number]) => {
    setBannerLoadingId(job.id);
    const salarioTexto =
      job.salarioMinCrc > 0
        ? `₡${job.salarioMinCrc.toLocaleString('es-CR')} - ₡${job.salarioMaxCrc.toLocaleString('es-CR')}`
        : '';

    try {
      const { data } = await axiosClient.post('/ai/generar-banner', {
        titulo: job.titulo,
        modalidad: job.modalidad,
        ubicacion: job.ubicacion,
        area: job.area,
        salario: salarioTexto,
      });
      setActiveBanner({
        titulo: job.titulo,
        copy: data.data.copy,
        svgMarkup: data.data.svgMarkup,
      });
      toast.success('Banner social generado', 'Pieza 1200×628px lista para descargar en PNG.');
    } catch {
      toast.error(
        'No se pudo generar el banner',
        'Asegúrate de tener la sesión activa contra el backend.'
      );
    } finally {
      setBannerLoadingId(null);
    }
  };

  const handleDraftWithAi = async () => {
    if (!titulo.trim()) {
      toast.warning('Indica el puesto', 'Escribe un título para redactar la oferta con IA.');
      return;
    }

    setAiLoading(true);
    setAuditDictamen(null);
    try {
      const { data } = await axiosClient.post('/ai/redactar-vacante', {
        puesto: titulo,
        requisitosBasicos: requisitosText,
        modalidad,
        ubicacion,
        rangoSalarial: `₡${Number(salarioMin).toLocaleString('es-CR')} - ₡${Number(salarioMax).toLocaleString('es-CR')}`,
      });
      const o = data.data?.oferta || data.data?.resultado || {};
      const tituloOpt = o.titulo_optimizado || o.tituloOptimizado;
      if (tituloOpt) setTitulo(tituloOpt);

      const secciones: string[] = [];
      if (o.resumen_rol || o.resumenPuesto) {
        secciones.push(o.resumen_rol || o.resumenPuesto);
      }
      if (Array.isArray(o.responsabilidades) && o.responsabilidades.length > 0) {
        secciones.push(`Responsabilidades clave:\n• ${o.responsabilidades.join('\n• ')}`);
      }
      const reqInd = o.requisitos_indispensables || o.requisitosIndispensables;
      if (Array.isArray(reqInd) && reqInd.length > 0) {
        secciones.push(`Requisitos indispensables:\n• ${reqInd.join('\n• ')}`);
      }
      const reqDes = o.requisitos_deseables || o.requisitosDeseables;
      if (Array.isArray(reqDes) && reqDes.length > 0) {
        secciones.push(`Requisitos deseables:\n• ${reqDes.join('\n• ')}`);
      }
      const beneficios = o.beneficios_cr || o.beneficiosSugeridos;
      if (Array.isArray(beneficios) && beneficios.length > 0) {
        secciones.push(`Beneficios en Costa Rica:\n• ${beneficios.join('\n• ')}`);
      }
      if (o.rango_salarial_sugerido) {
        secciones.push(`Rango salarial sugerido: ${o.rango_salarial_sugerido}`);
      }

      setDescripcion(secciones.join('\n\n'));

      if (data.data?.auditoria) {
        setAuditDictamen(data.data.auditoria);
      }

      toast.success(
        'Oferta redactada y auditada con IA',
        'Verificada contra Ley N.º 8968 y Código de Trabajo de Costa Rica.'
      );
    } catch {
      setDescripcion(
        `En NexaFlow Costa Rica buscamos un(a) ${titulo} en modalidad ${modalidad} (${ubicacion}). Liderarás proyectos de alto impacto colaborando con equipos multidisciplinarios, aplicando buenas prácticas de ingeniería y estándares de seguridad. Requisitos clave: ${requisitosText}.`
      );
      toast.info(
        'Borrador generado en modo respaldo',
        'Verifica la conexión con el backend para redacción y auditoría IA en vivo.'
      );
    } finally {
      setAiLoading(false);
    }
  };

  const handleCreateJob = (e: React.FormEvent) => {
    e.preventDefault();
    if (!titulo.trim() || !descripcion.trim()) return;

    addJob({
      titulo: titulo.trim(),
      empresa: 'NexaFlow Costa Rica',
      area,
      ubicacion,
      modalidad,
      salarioMinCrc: Number(salarioMin) || 1200000,
      salarioMaxCrc: Number(salarioMax) || 1800000,
      estado: 'Activa',
      descripcion: descripcion.trim(),
      requisitos: requisitosText
        .split(',')
        .map((r) => r.trim())
        .filter(Boolean),
    });

    setTitulo('');
    setDescripcion('');
    toast.success('Vacante publicada', 'La oferta ya está visible en el portal de candidatos.');
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-extrabold text-nexa-slate">Gestión de Vacantes</h1>
        <p className="text-sm text-slate-500">
          Crea, pausa o cierra vacantes y redacta descripciones profesionales con asistencia de IA.
        </p>
      </div>

      {/* Formulario crear vacante + IA */}
      <form onSubmit={handleCreateJob} className="card-nexa space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-base font-bold text-nexa-slate">Nueva Vacante</h2>
          <button
            type="button"
            disabled={aiLoading}
            onClick={handleDraftWithAi}
            className="btn-secondary text-xs"
          >
            <Sparkles className="h-4 w-4" />
            {aiLoading ? 'Redactando con IA...' : 'Redactar oferta con IA'}
          </button>
        </div>

        {aiLoading && (
          <LoadingSpinner label="Redactando oferta y ejecutando auditoría Ley N.º 8968 con IA..." />
        )}

        {auditDictamen && (
          <div
            className={`rounded-xl border p-4 text-xs ${
              auditDictamen.aprobado && auditDictamen.alertas_detectadas.length === 0
                ? 'border-emerald-200 bg-emerald-50/70 text-emerald-950'
                : 'border-amber-200 bg-amber-50/70 text-amber-950'
            }`}
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2 font-extrabold">
                {auditDictamen.aprobado && auditDictamen.alertas_detectadas.length === 0 ? (
                  <ShieldCheck className="h-4 w-4 text-emerald-600" />
                ) : (
                  <AlertTriangle className="h-4 w-4 text-amber-600" />
                )}
                <span>Dictamen de Auditoría IA (Ley N.º 8968 y Código de Trabajo CR)</span>
              </div>
              <span
                className={`rounded-full px-3 py-0.5 text-[11px] font-extrabold ${
                  auditDictamen.aprobado && auditDictamen.alertas_detectadas.length === 0
                    ? 'bg-emerald-600 text-white'
                    : 'bg-amber-500 text-white'
                }`}
              >
                {auditDictamen.aprobado ? 'Aprobado' : 'Requiere revisión'} -{' '}
                {auditDictamen.puntaje_cumplimiento}/100
              </span>
            </div>

            {auditDictamen.alertas_detectadas.length > 0 && (
              <ul className="mt-2 list-disc space-y-1 pl-5 text-amber-900">
                {auditDictamen.alertas_detectadas.map((alerta, idx) => (
                  <li key={idx}>{alerta}</li>
                ))}
              </ul>
            )}

            {auditDictamen.recomendaciones.length > 0 && (
              <ul className="mt-2 list-disc space-y-1 pl-5 opacity-90">
                {auditDictamen.recomendaciones.map((rec, idx) => (
                  <li key={idx}>{rec}</li>
                ))}
              </ul>
            )}
          </div>
        )}

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <input
            type="text"
            required
            value={titulo}
            onChange={(e) => setTitulo(e.target.value)}
            placeholder="Título del puesto *"
            className="input-field sm:col-span-2"
          />
          <input
            type="text"
            value={area}
            onChange={(e) => setArea(e.target.value)}
            placeholder="Área"
            className="input-field"
          />
          <select
            value={modalidad}
            onChange={(e) => setModalidad(e.target.value as JobModality)}
            className="input-field"
          >
            <option value="Remoto">Remoto</option>
            <option value="Híbrido">Híbrido</option>
            <option value="Presencial">Presencial</option>
          </select>
          <input
            type="text"
            value={ubicacion}
            onChange={(e) => setUbicacion(e.target.value)}
            placeholder="Ubicación (ej. San José)"
            className="input-field"
          />
          <input
            type="number"
            value={salarioMin}
            onChange={(e) => setSalarioMin(e.target.value)}
            placeholder="Salario mín. CRC"
            className="input-field"
          />
          <input
            type="number"
            value={salarioMax}
            onChange={(e) => setSalarioMax(e.target.value)}
            placeholder="Salario máx. CRC"
            className="input-field"
          />
          <input
            type="text"
            value={requisitosText}
            onChange={(e) => setRequisitosText(e.target.value)}
            placeholder="Requisitos separados por coma"
            className="input-field"
          />
        </div>

        <textarea
          rows={3}
          required
          value={descripcion}
          onChange={(e) => setDescripcion(e.target.value)}
          placeholder="Descripción de la vacante (o genera un borrador con IA arriba)..."
          className="input-field"
        />

        <div className="flex justify-end">
          <button type="submit" className="btn-primary">
            <Plus className="h-4 w-4" /> Publicar Vacante
          </button>
        </div>
      </form>

      {/* Listado CRUD */}
      <div className="space-y-3">
        {jobs.length === 0 && (
          <EmptyState
            icon={<Briefcase className="h-6 w-6" />}
            title="Aún no hay vacantes registradas"
            description="Publica tu primera vacante desde el formulario superior o utiliza el asistente de redacción con IA para generar una descripción profesional."
            actionLabel="Ir al formulario"
            onAction={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
          />
        )}
        {jobs.map((job) => (
          <div
            key={job.id}
            className="card-nexa flex flex-col justify-between gap-4 sm:flex-row sm:items-center"
          >
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h3 className="text-sm font-bold text-nexa-slate">{job.titulo}</h3>
                <span
                  className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold ${
                    job.estado === 'Activa'
                      ? 'bg-emerald-100 text-emerald-700'
                      : job.estado === 'Pausada'
                        ? 'bg-amber-100 text-amber-700'
                        : 'bg-slate-200 text-slate-700'
                  }`}
                >
                  {job.estado}
                </span>
              </div>
              <p className="mt-1 text-xs text-slate-500">
                {job.area} · {job.ubicacion} · {job.modalidad}
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                disabled={bannerLoadingId === job.id}
                onClick={() => handleGenerateBanner(job)}
                className="btn-secondary px-3 py-1.5 text-xs"
              >
                <ImageIcon className="h-3.5 w-3.5" />
                {bannerLoadingId === job.id ? 'Generando...' : 'Generar Banner Social'}
              </button>

              <select
                value={job.estado}
                onChange={(e) => {
                  updateJobStatus(job.id, e.target.value as JobStatus);
                  toast.info('Estado actualizado', `${job.titulo} → ${e.target.value}`);
                }}
                className="rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-semibold text-nexa-slate"
              >
                <option value="Activa">Activa</option>
                <option value="Pausada">Pausada</option>
                <option value="Cerrada">Cerrada</option>
              </select>

              <button
                type="button"
                onClick={() => {
                  deleteJob(job.id);
                  toast.warning('Vacante eliminada', job.titulo);
                }}
                className="rounded-lg border border-rose-200 p-2 text-rose-600 hover:bg-rose-50"
                aria-label="Eliminar vacante"
              >
                <Trash2 className="h-4 w-4" />
              </button>
            </div>
          </div>
        ))}
      </div>

      <BannerPreviewModal banner={activeBanner} onClose={() => setActiveBanner(null)} />
    </div>
  );
};

export default RecruiterJobsPage;
