import React, { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Compass,
  Sparkles,
  CheckCircle2,
  Target,
  Briefcase,
  ArrowLeft,
  ArrowRight,
  TrendingUp,
  Loader2,
  AlertTriangle,
  Award,
  Layers,
} from 'lucide-react';
import axiosClient from '../../api/axiosClient';
import { useAuth } from '../../context/AuthContext';
import { useAppData } from '../../context/AppDataContext';
import { useToast } from '../../context/ToastContext';

interface AiCareerPlan {
  puntajeCvActual: number;
  puntosFuertes: string[];
  mejorasPrioritarias: Array<{
    seccion: string;
    recomendacion: string;
    impacto: string;
  }>;
  palabrasClaveSugeridas: string[];
  planAccion30Dias: string[];
}

const CareerPathPage: React.FC = () => {
  const { user } = useAuth();
  const { jobs, applications, interviews, evaluations } = useAppData();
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
  const completedEvals = evaluations.filter((e) => e.estado === 'Completada').length;

  const targetJob = useMemo(() => {
    const q = targetRole.trim().toLowerCase();
    return (
      activeJobs.find((j) => j.titulo.toLowerCase() === q) ||
      activeJobs.find((j) => j.titulo.toLowerCase().includes(q)) ||
      activeJobs[0] ||
      null
    );
  }, [activeJobs, targetRole]);

  // Habilidades sugeridas que aún NO están en el perfil del candidato
  const missingSkills = useMemo(() => {
    const ownedLower = new Set(userSkills.map((s) => s.toLowerCase()));
    const source =
      aiPlan?.palabrasClaveSugeridas?.length
        ? aiPlan.palabrasClaveSugeridas
        : targetJob?.requisitos?.length
          ? targetJob.requisitos
          : ['Docker', 'CI/CD', 'Seguridad OWASP', 'Pruebas automatizadas'];
    return source.filter((skill) => !ownedLower.has(skill.toLowerCase()));
  }, [aiPlan, targetJob, userSkills]);

  const handleGeneratePath = async () => {
    if (!targetRole.trim()) {
      toast.warning('Indica tu meta', 'Escribe o selecciona el puesto al que aspiras.');
      return;
    }
    setLoadingPlan(true);
    try {
      const cvContext =
        [
          user?.titular || '',
          user?.cv_texto || '',
          userSkills.length ? `Habilidades actuales: ${userSkills.join(', ')}` : '',
          applications.length
            ? `Postulaciones actuales: ${applications
                .map((a) => `${a.vacanteTitulo} (${a.etapa}, ${a.compatibilidadIa}%)`)
                .join(', ')}`
            : '',
          targetJob?.descripcion ? `Requisitos del puesto objetivo: ${targetJob.descripcion}` : '',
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
        mejorasPrioritarias: Array.isArray(r.mejorasPrioritarias) ? r.mejorasPrioritarias : [],
        palabrasClaveSugeridas: Array.isArray(r.palabrasClaveSugeridas)
          ? r.palabrasClaveSugeridas
          : [],
        planAccion30Dias: Array.isArray(r.planAccion30Dias) ? r.planAccion30Dias : [],
      });
      toast.success('Ruta analizada con IA', `Comparativa generada para "${targetRole}".`);
    } catch {
      toast.error(
        'No se pudo generar con IA',
        'Intenta nuevamente en unos segundos o completa tu perfil.'
      );
    } finally {
      setLoadingPlan(false);
    }
  };

  const defaultMissingSteps = [
    `Reforzar experiencia práctica en los requisitos clave de "${targetRole}".`,
    'Cuantificar logros reales en tu CV (porcentajes de mejora, proyectos entregados o tiempos reducidos).',
    'Completar evaluaciones técnicas pendientes y practicar en el Simulador de Entrevistas IA.',
  ];

  const actionSteps =
    aiPlan && aiPlan.planAccion30Dias.length > 0 ? aiPlan.planAccion30Dias : defaultMissingSteps;

  return (
    <div className="space-y-5">
      {/* Encabezado + selector de puesto objetivo */}
      <div className="card-nexa space-y-4">
        <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
          <div className="flex items-start gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-nexa-soft text-nexa-primary">
              <Compass className="h-5 w-5" />
            </div>
            <div>
              <h1 className="text-xl font-extrabold text-nexa-slate">Mi Ruta Profesional</h1>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Compara a la izquierda tu trayectoria real actual y a la derecha exactamente lo que te falta para alcanzar tu meta.
              </p>
            </div>
          </div>

          <Link to="/vacantes" className="btn-secondary shrink-0 text-xs">
            <Briefcase className="h-3.5 w-3.5" /> Explorar vacantes
          </Link>
        </div>

        <div className="flex flex-col gap-2.5 sm:flex-row">
          <input
            type="text"
            list="nexaflow-role-options"
            value={targetRole}
            onChange={(e) => setTargetRole(e.target.value)}
            placeholder="¿A qué puesto quieres llegar?"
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
                <Loader2 className="h-4 w-4 animate-spin" /> Analizando brechas...
              </>
            ) : (
              <>
                <Sparkles className="h-4 w-4" /> Analizar mi ruta con IA
              </>
            )}
          </button>
        </div>
      </div>

      {/* Dos paneles lado a lado con separador central: Lo que tengo vs Lo que me falta */}
      <div className="grid grid-cols-1 items-stretch gap-4 lg:grid-cols-[1fr_auto_1fr]">
        {/* ==================== PANEL IZQUIERDO: MI RUTA PROFESIONAL REAL ==================== */}
        <section className="card-nexa flex flex-col space-y-4 border-t-4 border-emerald-500">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Award className="h-5 w-5 text-emerald-600" />
              <div>
                <h2 className="text-base font-extrabold text-nexa-slate">
                  Mi Ruta Profesional Real
                </h2>
                <p className="text-[11px] text-slate-500 dark:text-slate-400">
                  Tu perfil, experiencia y avance actual comprobado
                </p>
              </div>
            </div>
            <span className="rounded-full bg-emerald-100 px-2.5 py-0.5 text-[11px] font-extrabold text-emerald-800 dark:bg-emerald-500/20 dark:text-emerald-200">
              {aiPlan ? `${aiPlan.puntajeCvActual}% listo` : avgMatch > 0 ? `${avgMatch}% afinidad` : 'Activo'}
            </span>
          </div>

          {/* Resumen de perfil actual */}
          <div className="rounded-xl border border-slate-200/80 bg-slate-50/70 p-3.5 dark:border-slate-800 dark:bg-slate-800/50">
            <p className="text-xs font-bold text-nexa-slate">
              {user?.nombre_completo || 'Candidato'}
            </p>
            <p className="mt-0.5 text-[11px] text-slate-500 dark:text-slate-400">
              {user?.titular || 'Profesional en desarrollo'} · {user?.ubicacion || 'Costa Rica'}
            </p>
            <div className="mt-3 grid grid-cols-3 gap-2 border-t border-slate-200/70 pt-2.5 text-center dark:border-slate-700">
              <div>
                <p className="text-sm font-extrabold text-nexa-primary">{applications.length}</p>
                <p className="text-[10px] text-slate-500">Postulaciones</p>
              </div>
              <div>
                <p className="text-sm font-extrabold text-emerald-600">{interviews.length}</p>
                <p className="text-[10px] text-slate-500">Entrevistas</p>
              </div>
              <div>
                <p className="text-sm font-extrabold text-nexa-slate">
                  {completedEvals}/{evaluations.length}
                </p>
                <p className="text-[10px] text-slate-500">Evaluaciones</p>
              </div>
            </div>
          </div>

          {/* Habilidades que ya dominas */}
          <div>
            <p className="mb-2 flex items-center gap-1.5 text-xs font-bold text-nexa-slate">
              <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600" />
              Habilidades que ya tienes ({userSkills.length})
            </p>
            <div className="flex flex-wrap gap-1.5">
              {userSkills.length > 0 ? (
                userSkills.map((skill) => (
                  <span
                    key={skill}
                    className="rounded-full bg-emerald-100/80 px-2.5 py-1 text-[11px] font-semibold text-emerald-800 dark:bg-emerald-500/20 dark:text-emerald-200"
                  >
                    {skill}
                  </span>
                ))
              ) : (
                <span className="text-xs text-slate-500">
                  Agrega tus habilidades en{' '}
                  <Link to="/mi-perfil" className="font-semibold text-nexa-primary underline">
                    Mi Perfil
                  </Link>
                  .
                </span>
              )}
            </div>
          </div>

          {/* Fortalezas detectadas por IA */}
          {aiPlan && aiPlan.puntosFuertes.length > 0 && (
            <div className="rounded-xl border border-emerald-200 bg-emerald-50/60 p-3 dark:border-emerald-500/30 dark:bg-emerald-500/10">
              <p className="mb-1 text-xs font-bold text-emerald-800 dark:text-emerald-200">
                Fortalezas confirmadas por IA
              </p>
              <ul className="list-disc space-y-1 pl-4 text-xs text-emerald-900 dark:text-emerald-100">
                {aiPlan.puntosFuertes.map((f, i) => (
                  <li key={i}>{f}</li>
                ))}
              </ul>
            </div>
          )}

          {/* Historial real de procesos */}
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <p className="flex items-center gap-1.5 text-xs font-bold text-nexa-slate">
                <Layers className="h-3.5 w-3.5 text-nexa-primary" />
                Tu avance real en procesos
              </p>
              <Link
                to="/mis-postulaciones"
                className="inline-flex items-center gap-1 text-[11px] font-bold text-nexa-primary hover:text-nexa-glow"
              >
                Ver todas <ArrowRight className="h-3 w-3" />
              </Link>
            </div>
            {applications.length > 0 ? (
              <div className="space-y-2">
                {applications.slice(0, 4).map((app) => (
                  <div
                    key={app.id}
                    className="flex items-center justify-between gap-2 rounded-xl border border-slate-200/80 px-3 py-2 text-xs dark:border-slate-800"
                  >
                    <div className="min-w-0">
                      <p className="truncate font-semibold text-nexa-slate">{app.vacanteTitulo}</p>
                      <p className="text-[11px] text-slate-500">
                        {app.empresa} · Etapa: <strong>{app.etapa}</strong>
                      </p>
                    </div>
                    <span className="shrink-0 rounded-full bg-nexa-soft px-2.5 py-0.5 text-[11px] font-bold text-nexa-primary">
                      {app.compatibilidadIa}%
                    </span>
                  </div>
                ))}
              </div>
            ) : (
              <p className="rounded-xl border border-dashed border-slate-300 p-3 text-xs text-slate-500 dark:border-slate-700">
                Aún no tienes postulaciones registradas. Postula a tu primera vacante para ver tu avance aquí.
              </p>
            )}
          </div>
        </section>

        {/* ==================== SEPARADOR CENTRAL: LO QUE TENGO VS LO QUE ME FALTA ==================== */}
        <div className="flex items-center justify-center gap-2 py-1 lg:flex-col lg:px-1">
          <div className="h-px flex-1 bg-slate-200 dark:bg-slate-700 lg:h-auto lg:w-px" />
          <div className="flex items-center gap-2 rounded-2xl border border-indigo-200/80 bg-white/95 px-3 py-2 text-center shadow-sm dark:border-indigo-500/30 dark:bg-slate-900 lg:flex-col lg:gap-1.5 lg:px-2.5 lg:py-3">
            <span className="inline-flex items-center gap-1 whitespace-nowrap text-[11px] font-extrabold text-emerald-600 dark:text-emerald-400">
              <ArrowLeft className="h-3.5 w-3.5 shrink-0" /> Lo que tengo
            </span>
            <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400">vs</span>
            <span className="inline-flex items-center gap-1 whitespace-nowrap text-[11px] font-extrabold text-amber-600 dark:text-amber-400">
              Lo que me falta <ArrowRight className="h-3.5 w-3.5 shrink-0" />
            </span>
          </div>
          <div className="h-px flex-1 bg-slate-200 dark:bg-slate-700 lg:h-auto lg:w-px" />
        </div>

        {/* ==================== PANEL DERECHO: LO QUE ME FALTA ==================== */}
        <section className="card-nexa flex flex-col space-y-4 border-t-4 border-amber-500">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Target className="h-5 w-5 text-amber-500" />
              <div>
                <h2 className="text-base font-extrabold text-nexa-slate">
                  Lo que me falta para mi meta
                </h2>
                <p className="line-clamp-1 text-[11px] text-slate-500 dark:text-slate-400">
                  Objetivo: {targetRole}
                </p>
              </div>
            </div>
            <span className="rounded-full bg-amber-100 px-2.5 py-0.5 text-[11px] font-extrabold text-amber-800 dark:bg-amber-500/20 dark:text-amber-200">
              {aiPlan ? 'Análisis IA' : 'Brechas clave'}
            </span>
          </div>

          {/* Habilidades que te faltan desarrollar */}
          <div>
            <p className="mb-2 flex items-center gap-1.5 text-xs font-bold text-nexa-slate">
              <AlertTriangle className="h-3.5 w-3.5 text-amber-500" />
              Competencias por adquirir o reforzar
            </p>
            <div className="flex flex-wrap gap-1.5">
              {missingSkills.length > 0 ? (
                missingSkills.map((skill) => (
                  <span
                    key={skill}
                    className="rounded-full border border-amber-300 bg-amber-50 px-2.5 py-1 text-[11px] font-semibold text-amber-900 dark:border-amber-500/40 dark:bg-amber-500/15 dark:text-amber-200"
                  >
                    + {skill}
                  </span>
                ))
              ) : (
                <span className="text-xs text-emerald-700 dark:text-emerald-300">
                  Ya cuentas con las habilidades base; pulsa "Analizar mi ruta con IA" para detectar brechas avanzadas.
                </span>
              )}
            </div>
          </div>

          {/* Mejoras prioritarias detectadas por IA */}
          {aiPlan && aiPlan.mejorasPrioritarias.length > 0 && (
            <div className="space-y-2">
              <p className="text-xs font-bold text-nexa-slate">Brechas prioritarias a cerrar</p>
              <div className="space-y-2">
                {aiPlan.mejorasPrioritarias.slice(0, 3).map((m, i) => (
                  <div
                    key={i}
                    className="rounded-xl border border-amber-200/80 bg-amber-50/50 p-3 text-xs dark:border-amber-500/25 dark:bg-amber-500/10"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-bold text-nexa-slate">{m.seccion}</span>
                      <span className="rounded-full bg-white px-2 py-0.5 text-[10px] font-bold uppercase text-amber-800 dark:bg-slate-900 dark:text-amber-300">
                        Impacto {m.impacto}
                      </span>
                    </div>
                    <p className="mt-1 text-[11px] leading-relaxed text-slate-700 dark:text-slate-300">
                      {m.recomendacion}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Plan paso a paso para cerrar la brecha */}
          <div className="space-y-2">
            <p className="flex items-center gap-1.5 text-xs font-bold text-nexa-slate">
              <TrendingUp className="h-3.5 w-3.5 text-nexa-primary" />
              Próximos pasos para lograrlo (30 días)
            </p>
            <ol className="space-y-2">
              {actionSteps.map((step, idx) => (
                <li
                  key={idx}
                  className="flex items-start gap-2.5 rounded-xl border border-slate-200/80 bg-slate-50/70 p-3 text-xs dark:border-slate-800 dark:bg-slate-800/50"
                >
                  <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-nexa-primary text-[11px] font-extrabold text-white">
                    {idx + 1}
                  </span>
                  <span className="leading-relaxed text-slate-700 dark:text-slate-200">{step}</span>
                </li>
              ))}
            </ol>
          </div>

          <div className="mt-auto flex flex-wrap gap-2 pt-2">
            <Link to="/ayuda" className="btn-primary text-xs">
              <Sparkles className="h-3.5 w-3.5" /> Mejorar mi CV en Coach IA
            </Link>
            <Link to="/mi-perfil" className="btn-secondary text-xs">
              Actualizar Mi Perfil
            </Link>
          </div>
        </section>
      </div>
    </div>
  );
};

export default CareerPathPage;
