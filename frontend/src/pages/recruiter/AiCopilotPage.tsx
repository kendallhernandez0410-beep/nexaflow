import React, { useState } from 'react';
import { Sparkles, Users, FilePenLine, ShieldAlert, BarChart3 } from 'lucide-react';
import axiosClient from '../../api/axiosClient';
import { useAppData } from '../../context/AppDataContext';
import { useToast } from '../../context/ToastContext';
import LoadingSpinner from '../../components/LoadingSpinner';
import AiChartPanel from '../../components/recruiter/AiChartPanel';

type CopilotTab = 'compare' | 'write' | 'compliance' | 'charts';

const AiCopilotPage: React.FC = () => {
  const { candidates, addLegalAudit } = useAppData();
  const toast = useToast();

  const [tab, setTab] = useState<CopilotTab>('compare');
  const [selectedIds, setSelectedIds] = useState<string[]>(
    candidates.slice(0, 2).map((c) => c.id)
  );
  const [puestoDraft, setPuestoDraft] = useState('Arquitecto Cloud & DevOps');
  const [reqDraft, setReqDraft] = useState('AWS, Docker, Terraform, CI/CD, Linux');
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
        vacanteRequisitos: 'React, TypeScript, Node.js, PostgreSQL',
        candidatos: chosen.map((c) => ({
          id: c.id,
          nombre: c.nombre,
          habilidades: c.habilidades,
          resumen: c.cvTexto,
        })),
      });
      setOutput(JSON.stringify(data.data?.resultado, null, 2));
      toast.success('Comparativa completada', 'Análisis de candidatos listo.');
    } catch {
      const winner = [...chosen].sort((a, b) => b.compatibilidadIa - a.compatibilidadIa)[0];
      setOutput(
        `Comparativa (respaldo local — configura AI_API_KEY para IA en vivo):\n\n` +
          chosen
            .map(
              (c) =>
                `• ${c.nombre} (${c.compatibilidadIa}%): Pros: ${c.habilidades.slice(0, 3).join(', ')}. Contras: Validar disponibilidad inmediata.`
            )
            .join('\n') +
          `\n\nRecomendación final: ${winner.nombre} por mayor compatibilidad técnica (${winner.compatibilidadIa}%).`
      );
      toast.info('Resultado en modo respaldo');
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
      setOutput(JSON.stringify(data.data?.resultado, null, 2));
      toast.success('Oferta redactada', 'Descripción profesional generada con éxito.');
    } catch {
      setOutput(
        `Título optimizado: ${puestoDraft}\n\nResumen: Únete a NexaFlow Costa Rica para diseñar soluciones escalables y seguras.\nRequisitos indispensables: ${reqDraft}.\nModalidad inclusiva y libre de sesgos.`
      );
      toast.info('Borrador en modo respaldo');
    } finally {
      setLoading(false);
    }
  };

  const runCompliance = async () => {
    setLoading(true);
    setOutput('');
    try {
      const { data } = await axiosClient.post('/agents/compliance-auditor', {
        texto: textToAudit,
        tipoDocumento: 'oferta_laboral',
      });
      setOutput(JSON.stringify(data.data?.resultado, null, 2));
      addLegalAudit({
        usuario: 'copiloto-ia@nexaflow.cr',
        accion: 'AUDITORIA_COMPLIANCE_IA',
        leyReferencia: 'Ley N.º 8968 & No Discriminación',
        versionPolitica: 'v1.0-ley-8968',
        ip: '127.0.0.1',
      });
      toast.success('Auditoría finalizada', 'Revisión de cumplimiento Ley N.º 8968 completada.');
    } catch {
      setOutput(
        `Auditoría Ley N.º 8968 y Sesgos (respaldo local):\n• Cumple Ley 8968: NO\n• Libre de sesgos: NO\n• Riesgo: ALTO\n• Hallazgos detectados:\n  1. Restricción de edad ("menor de 28 años") → Sesgo discriminatorio.\n  2. Estado civil ("soltero") y fotografía → Dato personal innecesario bajo Ley N.º 8968.\n• Texto sugerido: "Buscamos profesional en desarrollo de software para puesto en San José con experiencia comprobada en el stack requerido."`
      );
      toast.warning('Hallazgos detectados (respaldo)');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-extrabold text-nexa-slate">Copiloto IA de Reclutamiento</h1>
        <p className="text-sm text-slate-500">
          Compara candidatos, redacta ofertas profesionales y audita el cumplimiento legal con IA.
        </p>
      </div>

      {/* Tabs */}
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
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
            setTab('compliance');
            setOutput('');
          }}
          className={`flex items-center gap-2.5 rounded-xl border-2 p-3.5 text-left text-xs font-bold ${
            tab === 'compliance'
              ? 'border-nexa-primary bg-nexa-soft text-nexa-primary'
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
              ? 'border-nexa-primary bg-nexa-soft text-nexa-primary'
              : 'border-slate-200 bg-white text-slate-600'
          }`}
        >
          <BarChart3 className="h-4 w-4" /> Pregunta sobre tus datos
        </button>
      </div>

      <div className="card-nexa space-y-4">
        {tab === 'compare' && (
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

        {tab === 'write' && (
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

        {tab === 'compliance' && (
          <>
            <textarea
              rows={4}
              value={textToAudit}
              onChange={(e) => setTextToAudit(e.target.value)}
              placeholder="Pega aquí la oferta laboral o texto a auditar..."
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

        {tab === 'charts' && <AiChartPanel />}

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
