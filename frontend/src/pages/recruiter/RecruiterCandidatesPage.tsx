import React, { useMemo, useState } from 'react';
import { Search, Sparkles, X, Users } from 'lucide-react';
import axiosClient from '../../api/axiosClient';
import EmptyState from '../../components/ui/EmptyState';
import { useAppData } from '../../context/AppDataContext';
import { useToast } from '../../context/ToastContext';
import { CandidateProfileRow } from '../../types';
import LoadingSpinner from '../../components/LoadingSpinner';

interface CvAnalysisResult {
  porcentajeCompatibilidad: number;
  habilidadesTecnicas: string[];
  fortalezasClave: string[];
  brechasIdentificadas: string[];
  resumenEjecutivo: string;
}

const RecruiterCandidatesPage: React.FC = () => {
  const { candidates } = useAppData();
  const toast = useToast();

  const [search, setSearch] = useState('');
  const [minMatch, setMinMatch] = useState(0);
  const [selected, setSelected] = useState<CandidateProfileRow | null>(null);
  const [analysis, setAnalysis] = useState<CvAnalysisResult | null>(null);
  const [analyzing, setAnalyzing] = useState(false);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return candidates.filter((c) => {
      const matchText =
        !q ||
        c.nombre.toLowerCase().includes(q) ||
        c.vacanteTitulo.toLowerCase().includes(q) ||
        c.habilidades.some((h) => h.toLowerCase().includes(q));
      return matchText && c.compatibilidadIa >= minMatch;
    });
  }, [candidates, search, minMatch]);

  const handleAnalyzeCv = async (cand: CandidateProfileRow) => {
    setSelected(cand);
    setAnalysis(null);
    setAnalyzing(true);
    try {
      const { data } = await axiosClient.post('/agents/cv-analyzer', {
        cvTexto: cand.cvTexto,
        vacanteTitulo: cand.vacanteTitulo,
        vacanteRequisitos: cand.habilidades.join(', '),
      });
      setAnalysis(data.data?.resultado);
      toast.success('Análisis completado', 'Compatibilidad del CV evaluada con IA.');
    } catch {
      setAnalysis({
        porcentajeCompatibilidad: cand.compatibilidadIa,
        habilidadesTecnicas: cand.habilidades,
        fortalezasClave: [
          `Experiencia alineada con ${cand.puestoObjetivo}`,
          'Dominio sólido del stack principal requerido',
        ],
        brechasIdentificadas: ['Validar experiencia en arquitecturas de alta disponibilidad'],
        resumenEjecutivo: `${cand.nombre} presenta un ajuste estimado de ${cand.compatibilidadIa}% para la vacante ${cand.vacanteTitulo}. (Modo respaldo local)`,
      });
      toast.info('Análisis en modo respaldo', 'Configura AI_API_KEY en backend/.env para análisis IA en vivo.');
    } finally {
      setAnalyzing(false);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-extrabold text-nexa-slate">Candidatos y Ajuste IA</h1>
        <p className="text-sm text-slate-500">
          Filtra candidatos por habilidad o porcentaje de compatibilidad y analiza su perfil con IA.
        </p>
      </div>

      <div className="card-nexa flex flex-col gap-3 sm:flex-row sm:items-center">
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute left-3 top-3 h-4 w-4 text-slate-400" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Buscar por nombre, vacante o habilidad..."
            className="input-field pl-9"
          />
        </div>
        <div className="flex items-center gap-2">
          <label className="text-xs font-semibold text-slate-600">Ajuste mín. ({minMatch}%)</label>
          <input
            type="range"
            min={0}
            max={95}
            step={5}
            value={minMatch}
            onChange={(e) => setMinMatch(Number(e.target.value))}
            className="accent-nexa-primary"
          />
        </div>
      </div>

      {filtered.length === 0 ? (
        <EmptyState
          icon={<Users className="h-6 w-6" />}
          title="No se encontraron candidatos con estos criterios"
          description="Prueba reduciendo el porcentaje mínimo de ajuste IA o limpiando el término de búsqueda para ver todos los perfiles registrados."
          actionLabel="Limpiar filtros"
          onAction={() => {
            setSearch('');
            setMinMatch(0);
          }}
        />
      ) : (
      <div className="card-nexa overflow-x-auto p-0">
        <table className="w-full min-w-[680px] text-left text-sm">
          <thead className="border-b border-indigo-100 bg-nexa-soft text-xs uppercase text-nexa-deep">
            <tr>
              <th className="px-4 py-3 font-bold">Candidato</th>
              <th className="px-4 py-3 font-bold">Vacante</th>
              <th className="px-4 py-3 font-bold">Etapa</th>
              <th className="px-4 py-3 font-bold">Ajuste IA</th>
              <th className="px-4 py-3 text-right font-bold">Acción</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {filtered.map((c) => (
              <tr key={c.id} className="hover:bg-slate-50">
                <td className="px-4 py-3">
                  <p className="font-bold text-nexa-slate">{c.nombre}</p>
                  <p className="text-xs text-slate-500">
                    {c.correo} · {c.ubicacion}
                  </p>
                </td>
                <td className="px-4 py-3 text-xs text-slate-700">{c.vacanteTitulo}</td>
                <td className="px-4 py-3">
                  <span className="rounded-full bg-indigo-50 px-2.5 py-1 text-xs font-semibold text-nexa-primary">
                    {c.etapa}
                  </span>
                </td>
                <td className="px-4 py-3">
                  <span className="rounded-full bg-emerald-100 px-2.5 py-1 text-xs font-extrabold text-emerald-700">
                    {c.compatibilidadIa}%
                  </span>
                </td>
                <td className="px-4 py-3 text-right">
                  <button
                    type="button"
                    onClick={() => handleAnalyzeCv(c)}
                    className="btn-secondary px-3 py-1.5 text-xs"
                  >
                    <Sparkles className="h-3.5 w-3.5" /> Analizar CV
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      )}

      {/* Modal detalle cvAnalyzerAgent */}
      {selected && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-nexa-deep/70 p-4 backdrop-blur-sm">
          <div className="w-full max-w-xl rounded-2xl bg-white p-6 shadow-2xl">
            <div className="flex items-start justify-between gap-2 border-b border-slate-100 pb-3">
              <div>
                <h2 className="text-base font-extrabold text-nexa-slate">
                  Análisis IA — {selected.nombre}
                </h2>
                <p className="text-xs text-slate-500">{selected.vacanteTitulo}</p>
              </div>
              <button
                type="button"
                onClick={() => setSelected(null)}
                className="rounded-lg p-1 text-slate-400 hover:bg-slate-100"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="mt-4 space-y-4">
              {analyzing && <LoadingSpinner label="Analizando CV y compatibilidad con IA..." />}
              {analysis && (
                <>
                  <div className="flex items-center justify-between rounded-xl bg-nexa-soft p-4">
                    <span className="text-xs font-bold uppercase text-nexa-deep">
                      Compatibilidad estimada
                    </span>
                    <span className="text-2xl font-extrabold text-nexa-primary">
                      {analysis.porcentajeCompatibilidad}%
                    </span>
                  </div>
                  <p className="text-sm text-slate-700">{analysis.resumenEjecutivo}</p>
                  <div>
                    <p className="text-xs font-bold uppercase text-slate-500">Habilidades</p>
                    <div className="mt-1.5 flex flex-wrap gap-1.5">
                      {analysis.habilidadesTecnicas.map((h) => (
                        <span
                          key={h}
                          className="rounded-full bg-indigo-50 px-2.5 py-0.5 text-xs font-semibold text-nexa-primary"
                        >
                          {h}
                        </span>
                      ))}
                    </div>
                  </div>
                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                    <div className="rounded-xl border border-emerald-200 bg-emerald-50/60 p-3">
                      <p className="text-xs font-bold text-emerald-800">Fortalezas</p>
                      <ul className="mt-1 list-disc pl-4 text-xs text-emerald-900">
                        {analysis.fortalezasClave.map((f) => (
                          <li key={f}>{f}</li>
                        ))}
                      </ul>
                    </div>
                    <div className="rounded-xl border border-amber-200 bg-amber-50/60 p-3">
                      <p className="text-xs font-bold text-amber-800">Brechas a validar</p>
                      <ul className="mt-1 list-disc pl-4 text-xs text-amber-900">
                        {analysis.brechasIdentificadas.map((b) => (
                          <li key={b}>{b}</li>
                        ))}
                      </ul>
                    </div>
                  </div>
                </>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default RecruiterCandidatesPage;
