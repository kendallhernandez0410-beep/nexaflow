import React, { useState } from 'react';
import {
  Sparkles,
  Users,
  FilePenLine,
  FileSearch,
  ShieldAlert,
  BarChart3,
  Activity,
  Upload,
  FileText,
  X,
} from 'lucide-react';
import axiosClient from '../../api/axiosClient';
import { useAuth } from '../../context/AuthContext';
import { useAppData } from '../../context/AppDataContext';
import { useToast } from '../../context/ToastContext';
import LoadingSpinner from '../../components/LoadingSpinner';
import AiChartPanel from '../../components/recruiter/AiChartPanel';

type RecruiterTab = 'compare' | 'write' | 'cv';
type AdminTab = 'compliance' | 'charts' | 'governance';
type CopilotTab = RecruiterTab | AdminTab;

const AiCopilotPage: React.FC = () => {
  const { user } = useAuth();
  const { candidates, addLegalAudit } = useAppData();
  const toast = useToast();

  const isAdmin = user?.rol === 'admin';
  const [tab, setTab] = useState<CopilotTab>(isAdmin ? 'compliance' : 'compare');

  // Estados Reclutador
  const [selectedIds, setSelectedIds] = useState<string[]>(
    candidates.slice(0, 2).map((c) => c.id)
  );
  const [puestoDraft, setPuestoDraft] = useState('Arquitecto Cloud & DevOps');
  const [reqDraft, setReqDraft] = useState('AWS, Docker, Terraform, CI/CD, Linux');
  const [cvVacanteTitulo, setCvVacanteTitulo] = useState('Desarrollador Full Stack Senior');
  const [cvVacanteRequisitos, setCvVacanteRequisitos] = useState(
    'React, TypeScript, Node.js, MySQL, pruebas unitarias y arquitectura segura.'
  );
  const [cvFile, setCvFile] = useState<File | null>(null);

  // Estados Admin
  const [textToAudit, setTextToAudit] = useState(
    'Buscamos desarrollador joven menor de 28 años, soltero, con fotografía reciente para puesto en San José.'
  );

  const [loading, setLoading] = useState(false);
  const [output, setOutput] = useState<string>('');

  const toggleCandidate = (id: string) => {
    setSelectedIds((prev) => {
      if (prev.includes(id)) return prev.filter((x) => x !== id);
      if (prev.length >= 3) {
        toast.warning('Máximo 3 candidatos', 'Puedes comparar hasta 3 perfiles a la vez.');
        return prev;
      }
      return [...prev, id];
    });
  };

  // --- AGENTES DE RECLUTADOR ---
  const runCompare = async () => {
    const chosen = candidates.filter((c) => selectedIds.includes(c.id));
    if (chosen.length < 2) {
      toast.warning('Selecciona al menos 2 candidatos');
      return;
    }

    setLoading(true);
    setOutput('');
    try {
      const { data } = await axiosClient.post('/agents/candidate-comparator', {
        vacanteTitulo: chosen[0].vacanteTitulo,
        vacanteRequisitos: 'React, TypeScript, Node.js, MySQL',
        candidatos: chosen.map((c) => ({
          id: c.id,
          nombre: c.nombre,
          habilidades: c.habilidades,
          resumen: c.cvTexto,
        })),
      });
      const r = data.data?.resultado;
      const lines = (r?.comparativa || []).map(
        (item: { nombre: string; puntajeAjuste: number; pros?: string[]; contras?: string[] }) =>
          `• ${item.nombre} — Ajuste: ${item.puntajeAjuste}%\n  Pros: ${(item.pros || []).join(', ') || 'N/D'}\n  Contras: ${(item.contras || []).join(', ') || 'Ninguna relevante'}`
      );
      const rec = r?.recomendacionFinal;
      setOutput(
        `Comparativa de Candidatos\n\n${lines.join('\n\n')}${
          rec ? `\n\nRecomendación final: ${rec.nombre}\n${rec.justificacion}` : ''
        }`
      );
      toast.success('Comparativa completada', 'Análisis de candidatos listo.');
    } catch {
      toast.error('Error al comparar candidatos', 'No se pudo completar el análisis con IA.');
    } finally {
      setLoading(false);
    }
  };

  const runJobWriter = async () => {
    setLoading(true);
    setOutput('');
    try {
      const { data } = await axiosClient.post('/agents/job-writer', {
        puesto: puestoDraft,
        requisitosBasicos: reqDraft,
        ubicacion: 'Costa Rica',
      });
      const o = data.data?.oferta || data.data?.resultado || {};
      const aud = data.data?.auditoria;
      const sections = [
        `Título: ${o.titulo_optimizado || o.tituloOptimizado || puestoDraft}`,
        o.resumen_rol || o.resumenPuesto ? `\nResumen del rol:\n${o.resumen_rol || o.resumenPuesto}` : '',
        Array.isArray(o.responsabilidades) && o.responsabilidades.length
          ? `\nResponsabilidades:\n• ${o.responsabilidades.join('\n• ')}`
          : '',
        Array.isArray(o.requisitos_indispensables) && o.requisitos_indispensables.length
          ? `\nRequisitos indispensables:\n• ${o.requisitos_indispensables.join('\n• ')}`
          : '',
        Array.isArray(o.beneficios_cr) && o.beneficios_cr.length
          ? `\nBeneficios (CR):\n• ${o.beneficios_cr.join('\n• ')}`
          : '',
        o.rango_salarial_sugerido ? `\nRango salarial sugerido: ${o.rango_salarial_sugerido}` : '',
        aud
          ? `\nDictamen Ley N.º 8968: ${aud.aprobado ? 'Aprobado' : 'Requiere revisión'} (${aud.puntaje_cumplimiento ?? 0}/100)`
          : '',
      ].filter(Boolean);
      setOutput(sections.join('\n'));
      toast.success('Oferta redactada', 'Descripción profesional generada con éxito.');
    } catch {
      toast.error('Error al redactar oferta', 'No se pudo generar la descripción con IA.');
    } finally {
      setLoading(false);
    }
  };

  const handleSelectCvPdf = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0] || null;
    if (!file) return;
    if (file.type !== 'application/pdf' && !file.name.toLowerCase().endsWith('.pdf')) {
      toast.warning('Formato no válido', 'Selecciona un archivo en formato PDF.');
      e.target.value = '';
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      toast.warning('Archivo demasiado grande', 'El PDF debe pesar máximo 5 MB.');
      e.target.value = '';
      return;
    }
    setCvFile(file);
  };

  const runCvAnalyzer = async () => {
    if (!cvFile) {
      toast.warning('Falta el archivo PDF', 'Sube el CV en formato PDF para analizarlo.');
      return;
    }
    setLoading(true);
    setOutput('');
    try {
      const formData = new FormData();
      formData.append('cv', cvFile);
      formData.append('vacanteTitulo', cvVacanteTitulo);
      formData.append('vacanteRequisitos', cvVacanteRequisitos);

      const { data } = await axiosClient.post('/agents/cv-analyzer', formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      const payload = data.data || {};
      const r = payload.resultado || {};
      setOutput(
        [
          `Archivo analizado: ${payload.archivoProcesado || cvFile.name}`,
          `Compatibilidad estimada: ${r.porcentajeCompatibilidad ?? 0}% · Probabilidad ${payload.probabilidad || 'N/D'} (${payload.veredicto || 'Evaluado'})`,
          `\nResumen ejecutivo:\n${r.resumenEjecutivo || 'Sin resumen.'}`,
          `\nHabilidades técnicas: ${(r.habilidadesTecnicas || []).join(', ') || 'N/D'}`,
          `Habilidades blandas: ${(r.habilidadesBlandas || []).join(', ') || 'N/D'}`,
          `\nFortalezas clave:\n• ${(r.fortalezasClave || []).join('\n• ') || 'N/D'}`,
          `\nBrechas identificadas:\n• ${(r.brechasIdentificadas || []).join('\n• ') || 'Ninguna'}`,
        ].join('\n')
      );
      toast.success('CV PDF analizado', `Compatibilidad calculada para "${cvFile.name}".`);
    } catch (err: unknown) {
      const apiErr = err as { response?: { data?: { error?: { message?: string } } } };
      toast.error(
        'Error al analizar CV',
        apiErr?.response?.data?.error?.message || 'No se pudo leer el PDF o completar el análisis.'
      );
    } finally {
      setLoading(false);
    }
  };

  // --- AGENTES DE ADMINISTRADOR ---
  const runCompliance = async () => {
    setLoading(true);
    setOutput('');
    try {
      const { data } = await axiosClient.post('/agents/compliance-auditor', {
        texto: textToAudit,
        tipoDocumento: 'oferta_laboral',
      });
      const r = data.data?.resultado || {};
      const findings = (r.hallazgos || []).map(
        (h: { tipo: string; fragmento: string; motivo: string; sugerenciaCorreccion: string }, idx: number) =>
          `${idx + 1}. [${h.tipo}] "${h.fragmento}"\n   Motivo: ${h.motivo}\n   Corrección: ${h.sugerenciaCorreccion}`
      );
      setOutput(
        [
          `Cumple Ley N.º 8968: ${r.cumpleLey8968 ? 'SÍ' : 'NO'}`,
          `Libre de sesgos: ${r.libreDeSesgos ? 'SÍ' : 'NO'}`,
          `Nivel de riesgo: ${String(r.nivelRiesgo || 'N/D').toUpperCase()}`,
          findings.length ? `\nHallazgos detectados:\n${findings.join('\n')}` : '\nSin hallazgos de riesgo.',
          r.textoSugeridoCorregido ? `\nTexto sugerido corregido:\n${r.textoSugeridoCorregido}` : '',
        ].join('\n')
      );
      addLegalAudit({
        usuario: user?.correo || 'admin@nexaflow.cr',
        accion: 'AUDITORIA_COMPLIANCE_IA',
        leyReferencia: 'Ley N.º 8968 & No Discriminación',
        versionPolitica: 'v1.0-ley-8968',
        ip: '127.0.0.1',
      });
      toast.success('Auditoría finalizada', 'Revisión de cumplimiento Ley N.º 8968 completada.');
    } catch {
      toast.error('Error en auditoría legal', 'No se pudo ejecutar la revisión con IA.');
    } finally {
      setLoading(false);
    }
  };

  const runGovernanceReport = async () => {
    setLoading(true);
    setOutput('');
    try {
      const { data } = await axiosClient.get('/ai/reporte-ia-publicaciones');
      const informe = data.data?.informe_ia || {};
      const stats = data.data?.estadisticas_crudas;
      setOutput(
        [
          informe.titulo_informe || 'Informe Ejecutivo de Gobernanza IA',
          stats
            ? `\nMétricas globales: ${stats.bitacoraIa?.total_ejecuciones ?? 0} ejecuciones IA · ${stats.vacantes?.activas ?? 0} vacantes activas (${stats.vacantes?.total ?? 0} totales)`
            : '',
          `\nResumen ejecutivo:\n${informe.resumen_ejecutivo || 'Sin resumen.'}`,
          informe.agente_estrella ? `\nAgente más utilizado:\n${informe.agente_estrella}` : '',
          informe.analisis_publicaciones
            ? `\nAnálisis de publicaciones:\n${informe.analisis_publicaciones}`
            : '',
          Array.isArray(informe.hallazgos_clave) && informe.hallazgos_clave.length
            ? `\nHallazgos clave:\n• ${informe.hallazgos_clave.join('\n• ')}`
            : '',
          Array.isArray(informe.recomendaciones_optimizacion) &&
          informe.recomendaciones_optimizacion.length
            ? `\nRecomendaciones:\n• ${informe.recomendaciones_optimizacion.join('\n• ')}`
            : '',
        ]
          .filter(Boolean)
          .join('\n')
      );
      toast.success('Informe de gobernanza generado', 'Análisis ejecutivo completado.');
    } catch {
      toast.error('Error al generar informe', 'No se pudo consultar la gobernanza de IA.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-extrabold text-nexa-slate">
          {isAdmin
            ? 'Centro de Agentes IA — Gobernanza y Analítica'
            : 'Copiloto IA de Reclutamiento'}
        </h1>
        <p className="text-sm text-slate-500">
          {isAdmin
            ? 'Agentes exclusivos de administración: auditoría legal Ley N.º 8968, consultas gráficas sobre datos reales y gobernanza de IA.'
            : 'Agentes operativos de talento: compara candidatos, redacta vacantes y evalúa compatibilidad de CVs.'}
        </p>
      </div>

      {/* Pestañas diferenciadas según el rol */}
      {isAdmin ? (
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
          <button
            type="button"
            onClick={() => {
              setTab('compliance');
              setOutput('');
            }}
            className={`flex items-center gap-2.5 rounded-xl border-2 p-3.5 text-left text-xs font-bold ${
              tab === 'compliance'
                ? 'border-amber-500 bg-amber-50 text-amber-900'
                : 'border-slate-200 bg-white text-slate-600'
            }`}
          >
            <ShieldAlert className="h-4 w-4" /> Auditar Cumplimiento Ley 8968
          </button>

          <button
            type="button"
            onClick={() => {
              setTab('charts');
              setOutput('');
            }}
            className={`flex items-center gap-2.5 rounded-xl border-2 p-3.5 text-left text-xs font-bold ${
              tab === 'charts'
                ? 'border-amber-500 bg-amber-50 text-amber-900'
                : 'border-slate-200 bg-white text-slate-600'
            }`}
          >
            <BarChart3 className="h-4 w-4" /> Pregunta sobre tus datos
          </button>

          <button
            type="button"
            onClick={() => {
              setTab('governance');
              setOutput('');
            }}
            className={`flex items-center gap-2.5 rounded-xl border-2 p-3.5 text-left text-xs font-bold ${
              tab === 'governance'
                ? 'border-amber-500 bg-amber-50 text-amber-900'
                : 'border-slate-200 bg-white text-slate-600'
            }`}
          >
            <Activity className="h-4 w-4" /> Gobernanza y Uso de IA
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
          <button
            type="button"
            onClick={() => {
              setTab('compare');
              setOutput('');
            }}
            className={`flex items-center gap-2.5 rounded-xl border-2 p-3.5 text-left text-xs font-bold ${
              tab === 'compare'
                ? 'border-nexa-primary bg-nexa-soft text-nexa-primary'
                : 'border-slate-200 bg-white text-slate-600'
            }`}
          >
            <Users className="h-4 w-4" /> Comparar Candidatos (hasta 3)
          </button>

          <button
            type="button"
            onClick={() => {
              setTab('write');
              setOutput('');
            }}
            className={`flex items-center gap-2.5 rounded-xl border-2 p-3.5 text-left text-xs font-bold ${
              tab === 'write'
                ? 'border-nexa-primary bg-nexa-soft text-nexa-primary'
                : 'border-slate-200 bg-white text-slate-600'
            }`}
          >
            <FilePenLine className="h-4 w-4" /> Redactar Oferta
          </button>

          <button
            type="button"
            onClick={() => {
              setTab('cv');
              setOutput('');
            }}
            className={`flex items-center gap-2.5 rounded-xl border-2 p-3.5 text-left text-xs font-bold ${
              tab === 'cv'
                ? 'border-nexa-primary bg-nexa-soft text-nexa-primary'
                : 'border-slate-200 bg-white text-slate-600'
            }`}
          >
            <FileSearch className="h-4 w-4" /> Analizar CV vs Vacante
          </button>
        </div>
      )}

      <div className="card-nexa space-y-4">
        {/* Vistas de Reclutador */}
        {!isAdmin && tab === 'compare' && (
          <>
            <p className="text-xs font-semibold text-slate-600">
              Selecciona entre 2 y 3 candidatos para comparar pros, contras y recomendación:
            </p>
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
              {candidates.map((c) => {
                const checked = selectedIds.includes(c.id);
                return (
                  <label
                    key={c.id}
                    className={`flex cursor-pointer items-center justify-between rounded-xl border p-3 text-xs ${
                      checked
                        ? 'border-nexa-primary bg-nexa-soft font-semibold text-nexa-deep'
                        : 'border-slate-200'
                    }`}
                  >
                    <span className="flex items-center gap-2">
                      <input
                        type="checkbox"
                        checked={checked}
                        onChange={() => toggleCandidate(c.id)}
                        className="accent-nexa-primary"
                      />
                      {c.nombre}
                    </span>
                    <span className="font-bold text-nexa-primary">{c.compatibilidadIa}%</span>
                  </label>
                );
              })}
            </div>
            <button type="button" disabled={loading} onClick={runCompare} className="btn-primary">
              <Sparkles className="h-4 w-4" /> Comparar Candidatos
            </button>
          </>
        )}

        {!isAdmin && tab === 'write' && (
          <>
            <input
              type="text"
              value={puestoDraft}
              onChange={(e) => setPuestoDraft(e.target.value)}
              placeholder="Puesto"
              className="input-field"
            />
            <textarea
              rows={3}
              value={reqDraft}
              onChange={(e) => setReqDraft(e.target.value)}
              placeholder="Requisitos básicos"
              className="input-field"
            />
            <button type="button" disabled={loading} onClick={runJobWriter} className="btn-primary">
              <Sparkles className="h-4 w-4" /> Redactar Oferta con IA
            </button>
          </>
        )}

        {!isAdmin && tab === 'cv' && (
          <>
            <input
              type="text"
              value={cvVacanteTitulo}
              onChange={(e) => setCvVacanteTitulo(e.target.value)}
              placeholder="Título de la vacante"
              className="input-field"
            />
            <textarea
              rows={2}
              value={cvVacanteRequisitos}
              onChange={(e) => setCvVacanteRequisitos(e.target.value)}
              placeholder="Requisitos clave de la vacante"
              className="input-field"
            />
            <div className="rounded-xl border-2 border-dashed border-indigo-200 bg-nexa-soft/40 p-4 dark:border-slate-700 dark:bg-slate-800/50">
              <div className="flex flex-col items-start justify-between gap-3 sm:flex-row sm:items-center">
                <div className="flex items-center gap-3">
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-nexa-primary/10 text-nexa-primary">
                    {cvFile ? <FileText className="h-5 w-5" /> : <Upload className="h-5 w-5" />}
                  </div>
                  <div>
                    <p className="text-xs font-bold text-nexa-slate">
                      {cvFile ? cvFile.name : 'Subir CV del candidato en formato PDF (máx. 5 MB)'}
                    </p>
                    <p className="text-[11px] text-slate-500 dark:text-slate-400">
                      {cvFile
                        ? `${Math.max(1, Math.round(cvFile.size / 1024))} KB · Listo para evaluar`
                        : 'La IA leerá el PDF en memoria y evaluará su compatibilidad frente a la vacante.'}
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <label className="btn-secondary cursor-pointer text-xs">
                    <Upload className="h-3.5 w-3.5" />
                    {cvFile ? 'Cambiar PDF' : 'Seleccionar PDF'}
                    <input
                      type="file"
                      accept=".pdf,application/pdf"
                      onChange={handleSelectCvPdf}
                      className="hidden"
                    />
                  </label>
                  {cvFile && (
                    <button
                      type="button"
                      onClick={() => setCvFile(null)}
                      aria-label="Quitar PDF"
                      className="rounded-lg border border-slate-200 p-2 text-slate-500 hover:bg-rose-50 hover:text-rose-600 dark:border-slate-700"
                    >
                      <X className="h-4 w-4" />
                    </button>
                  )}
                </div>
              </div>
            </div>
            <button
              type="button"
              disabled={loading || !cvFile}
              onClick={runCvAnalyzer}
              className="btn-primary"
            >
              <FileSearch className="h-4 w-4" /> Analizar Compatibilidad del CV (PDF)
            </button>
          </>
        )}

        {/* Vistas de Administrador */}
        {isAdmin && tab === 'compliance' && (
          <>
            <textarea
              rows={4}
              value={textToAudit}
              onChange={(e) => setTextToAudit(e.target.value)}
              placeholder="Pega aquí la oferta laboral o política a auditar bajo Ley N.º 8968..."
              className="input-field"
            />
            <button
              type="button"
              disabled={loading}
              onClick={runCompliance}
              className="btn-primary"
            >
              <ShieldAlert className="h-4 w-4" /> Auditar Cumplimiento Legal
            </button>
          </>
        )}

        {isAdmin && tab === 'charts' && <AiChartPanel />}

        {isAdmin && tab === 'governance' && (
          <div className="space-y-3">
            <p className="text-xs text-slate-600">
              Genera un informe ejecutivo en vivo sobre el consumo de todos los agentes de IA,
              proveedores activos y desempeño global de las vacantes publicadas.
            </p>
            <button
              type="button"
              disabled={loading}
              onClick={runGovernanceReport}
              className="btn-primary"
            >
              <Activity className="h-4 w-4" /> Generar Informe de Gobernanza IA
            </button>
          </div>
        )}

        {loading && <LoadingSpinner label="Analizando con inteligencia artificial..." />}

        {output && (
          <pre className="max-h-96 overflow-auto whitespace-pre-wrap rounded-xl bg-nexa-deep p-4 text-xs leading-relaxed text-indigo-100">
            {output}
          </pre>
        )}
      </div>
    </div>
  );
};

export default AiCopilotPage;
