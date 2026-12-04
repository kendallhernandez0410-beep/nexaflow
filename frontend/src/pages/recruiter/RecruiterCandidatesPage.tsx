import React, { useMemo, useState } from 'react';
import { Search, Users, Eye } from 'lucide-react';
import EmptyState from '../../components/ui/EmptyState';
import CandidateDetailModal from '../../components/recruiter/CandidateDetailModal';
import { useAppData } from '../../context/AppDataContext';
import { CandidateProfileRow } from '../../types';

const RecruiterCandidatesPage: React.FC = () => {
  const { candidates, updateCandidateAiDiagnosis } = useAppData();

  const [search, setSearch] = useState('');
  const [minMatch, setMinMatch] = useState(0);
  const [selectedId, setSelectedId] = useState<string | null>(null);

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

  const selectedCandidate: CandidateProfileRow | null = useMemo(
    () => candidates.find((c) => c.id === selectedId) || null,
    [candidates, selectedId]
  );

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-extrabold text-nexa-slate">Base de Candidatos</h1>
        <p className="text-sm text-slate-500">
          Filtra candidatos por habilidad o porcentaje de compatibilidad, consulta su perfil
          completo y recalcula el ajuste con IA en vivo.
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
                      onClick={() => setSelectedId(c.id)}
                      className="btn-secondary px-3 py-1.5 text-xs"
                    >
                      <Eye className="h-3.5 w-3.5" /> Ver perfil
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <CandidateDetailModal
        candidate={selectedCandidate}
        onClose={() => setSelectedId(null)}
        onDiagnosisUpdated={updateCandidateAiDiagnosis}
      />
    </div>
  );
};

export default RecruiterCandidatesPage;
