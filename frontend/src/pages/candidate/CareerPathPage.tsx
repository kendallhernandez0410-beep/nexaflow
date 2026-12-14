import React, { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Compass,
  Sparkles,
  CheckCircle2,
  Target,
  Briefcase,
  ArrowRight,
  TrendingUp,
  Loader2,
  BookOpen,
} from 'lucide-react';
import axiosClient from '../../api/axiosClient';
import { useAuth } from '../../context/AuthContext';
import { useAppData } from '../../context/AppDataContext';
import { useToast } from '../../context/ToastContext';

interface AiCareerPlan {
  puntajeCvActual: number;
  puntosFuertes: string[];
  palabrasClaveSugeridas: string[];
  planAccion30Dias: string[];
}

const CareerPathPage: React.FC = () => {
  const { user } = useAuth();
  const { jobs, applications } = useAppData();
  const toast = useToast();

  const activeJobs = useMemo(() => jobs.filter((j) => j.estado === 'Activa'), [jobs]);
  const [targetRole, setTargetRole] = useState<string>(
    activeJobs[0]?.titulo || 'Desarrollador Full Stack Senior'
  );
  const [loadingPlan, setLoadingPlan] = useState(false);
  const [aiPlan, setAiPlan] = useState<AiCareerPlan | null>(null);

  const userSkills = user?.habilidades || [];
  const avgMatch = applications.length
    ? Math.round(
        applications.reduce((acc, a) => acc + a.compatibilidadIa, 0) / applications.length
      )
    : 0;

  const recommendedJobs = useMemo(() => {
    const query = targetRole.toLowerCase();
    const matched = activeJobs.filter(
      (j) =>
        j.titulo.toLowerCase().includes(query) ||
        j.area.toLowerCase().includes(query) ||
        query.split(/\s+/).some((w) => w.length >= 4 && j.titulo.toLowerCase().includes(w))
    );
    return (matched.length > 0 ? matched : activeJobs).slice(0, 3);
  }, [activeJobs, targetRole]);

  const handleGeneratePath = async () => {
    if (!targetRole.trim()) {
      toast.warning('Indica tu meta', 'Escribe o selecciona el puesto al que aspiras.');
      return;
    }
    setLoadingPlan(true);
    try {
      const cvContext = [
        user?.titular || '',
        user?.cv_texto || '',
        userSkills.length ? `Habilidades actuales: ${userSkills.join(', ')}` : '',
        applications.length
          ? `Postulaciones recientes: ${applications.map((a) => a.vacanteTitulo).join(', ')}`
          : '',
      ]
        .filter(Boolean)
        .join('\n') || `Candidato interesado en crecer hacia ${targetRole}.`;

      const { data } = await axiosClient.post('/agents/career-coach', {
        cvTexto: cvContext,
        objetivoProfesional: targetRole.trim(),
        habilidadesActuales: userSkills,
      });

      const r = data?.data?.resultado || {};
      setAiPlan({
        puntajeCvActual: Number(r.puntajeCvActual ?? avgMatch),
        puntosFuertes: Array.isArray(r.puntosFuertes) ? r.puntosFuertes : [],
        palabrasClaveSugeridas: Array.isArray(r.palabrasClaveSugeridas)
          ? r.palabrasClaveSugeridas
          : [],
        planAccion30Dias: Array.isArray(r.planAccion30Dias) ? r.planAccion30Dias : [],
      });
      toast.success('Ruta profesional actualizada', `Plan personalizado generado para "${targetRole}".`);
    } catch {
      toast.error(
        'No se pudo generar con IA',
        'Intenta nuevamente en unos segundos o completa tu perfil.'
      );
    } finally {
      setLoadingPlan(false);
    }
  };

  const defaultPlanSteps = [
    'Actualizar tu perfil y CV en PDF destacando logros medibles y proyectos recientes.',
    'Completar las evaluaciones técnicas y practicar una entrevista simulada en Coach IA.',
    'Postular a las vacantes alineadas con tu meta y dar seguimiento desde Mis Postulaciones.',
  ];

  const actionSteps =
    aiPlan && aiPlan.planAccion30Dias.length > 0 ? aiPlan.planAccion30Dias : defaultPlanSteps;

  return (
    <div className="space-y-5">
      {/* Encabezado + selector de meta */}
      <div className="card-nexa space-y-4">
        <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
          <div className="flex items-start gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-nexa-soft text-nexa-primary">
              <Compass className="h-5 w-5" />
            </div>
            <div>
              <h1 className="text-xl font-extrabold text-nexa-slate">Mi Ruta Profesional</h1>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Define tu próximo objetivo laboral, identifica habilidades clave y sigue tu plan paso a paso.
              </p>
            </div>
          </div>

          <Link to="/vacantes" className="btn-secondary shrink-0 text-xs">
            <Briefcase className="h-3.5 w-3.5" /> Explorar vacantes
          </Link>
        </div>

        {/* Selector de meta + botón IA */}
        <div className="flex flex-col gap-2.5 sm:flex-row">
          <input
            type="text"
            list="nexaflow-role-options"
            value={targetRole}
            onChange={(e) => setTargetRole(e.target.value)}
            placeholder="¿A qué puesto quieres llegar? (ej. Desarrollador Full Stack Senior)"
            className="input-field flex-1 text-xs"
          />
          <datalist id="nexaflow-role-options">
            {activeJobs.map((j) => (
              <option key={j.id} value={j.titulo} />
            ))}
          </datalist>
          <button
            type="button"
            disabled={loadingPlan}
            onClick={handleGeneratePath}
            className="btn-primary shrink-0 text-xs"
          >
            {loadingPlan ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" /> Trazando ruta...
              </>
            ) : (
              <>
                <Sparkles className="h-4 w-4" /> Generar ruta con IA
              </>
            )}
          </button>
        </div>
      </div>

      {/* 3 indicadores de progreso */}
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        <div className="card-nexa flex items-center justify-between gap-3">
          <div>
            <p className="text-[11px] font-bold uppercase tracking-wide text-slate-500">
              Objetivo actual
            </p>
            <p className="mt-1 line-clamp-1 text-sm font-extrabold text-nexa-slate">{targetRole}</p>
          </div>
          <Target className="h-5 w-5 shrink-0 text-nexa-primary" />
        </div>

        <div className="card-nexa flex items-center justify-between gap-3">
          <div>
            <p className="text-[11px] font-bold uppercase tracking-wide text-slate-500">
              Nivel de preparación
            </p>
            <p className="mt-1 text-xl font-extrabold text-nexa-primary">
              {aiPlan ? `${aiPlan.puntajeCvActual}%` : avgMatch > 0 ? `${avgMatch}%` : 'Inicial'}
            </p>
          </div>
          <TrendingUp className="h-5 w-5 shrink-0 text-emerald-600" />
        </div>

        <div className="card-nexa flex items-center justify-between gap-3">
          <div>
            <p className="text-[11px] font-bold uppercase tracking-wide text-slate-500">
              Habilidades registradas
            </p>
            <p className="mt-1 text-xl font-extrabold text-nexa-slate">{userSkills.length}</p>
          </div>
          <BookOpen className="h-5 w-5 shrink-0 text-nexa-primary" />
        </div>
      </div>

      {/* Línea de tiempo de la ruta + Habilidades y Vacantes recomendadas */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        {/* Plan de acción (7 cols) */}
        <div className="card-nexa space-y-4 lg:col-span-7">
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-sm font-extrabold text-nexa-slate">
              Plan de Acción Sugerido (30 días)
            </h2>
            <span className="rounded-full bg-nexa-soft px-2.5 py-0.5 text-[11px] font-bold text-nexa-primary">
              {aiPlan ? 'Personalizado con IA' : 'Guía base'}
            </span>
          </div>

          <ol className="space-y-3">
            {actionSteps.map((step, idx) => (
              <li
                key={idx}
                className="flex items-start gap-3 rounded-xl border border-slate-200/80 bg-slate-50/70 p-3.5 dark:border-slate-800 dark:bg-slate-800/50"
              >
                <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-nexa-primary text-xs font-extrabold text-white">
                  {idx + 1}
                </span>
                <p className="text-xs leading-relaxed text-slate-700 dark:text-slate-200">{step}</p>
              </li>
            ))}
          </ol>

          {aiPlan && aiPlan.puntosFuertes.length > 0 && (
            <div className="rounded-xl border border-emerald-200 bg-emerald-50/60 p-3.5 dark:border-emerald-500/30 dark:bg-emerald-500/10">
              <p className="mb-1.5 flex items-center gap-1.5 text-xs font-bold text-emerald-800 dark:text-emerald-200">
                <CheckCircle2 className="h-4 w-4" /> Fortalezas de tu perfil
              </p>
              <ul className="list-disc space-y-1 pl-5 text-xs text-emerald-900 dark:text-emerald-100">
                {aiPlan.puntosFuertes.map((f, i) => (
                  <li key={i}>{f}</li>
                ))}
              </ul>
            </div>
          )}
        </div>

        {/* Columna derecha: Competencias + Vacantes alineadas (5 cols) */}
        <div className="space-y-5 lg:col-span-5">
          <div className="card-nexa space-y-3">
            <h2 className="text-sm font-extrabold text-nexa-slate">
              Habilidades clave para tu ruta
            </h2>
            <div className="flex flex-wrap gap-1.5">
              {(aiPlan?.palabrasClaveSugeridas?.length
                ? aiPlan.palabrasClaveSugeridas
                : userSkills.length > 0
                  ? userSkills
                  : ['React', 'TypeScript', 'Node.js', 'SQL', 'Comunicación']
              ).map((skill) => (
                <span
                  key={skill}
                  className="rounded-full bg-nexa-soft px-3 py-1 text-xs font-semibold text-nexa-primary"
                >
                  {skill}
                </span>
              ))}
            </div>
          </div>

          <div className="card-nexa space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-extrabold text-nexa-slate">Vacantes alineadas</h2>
              <Link
                to="/vacantes"
                className="inline-flex items-center gap-1 text-xs font-bold text-nexa-primary hover:text-nexa-glow"
              >
                Ver todas <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </div>

            <div className="space-y-2.5">
              {recommendedJobs.map((job) => (
                <Link
                  key={job.id}
                  to="/vacantes"
                  className="block rounded-xl border border-slate-200/80 p-3 transition-colors hover:border-nexa-primary hover:bg-nexa-soft/40 dark:border-slate-800"
                >
                  <p className="text-xs font-bold text-nexa-slate">{job.titulo}</p>
                  <p className="mt-0.5 text-[11px] text-slate-500 dark:text-slate-400">
                    {job.empresa} · {job.modalidad} · {job.ubicacion}
                  </p>
                </Link>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default CareerPathPage;
