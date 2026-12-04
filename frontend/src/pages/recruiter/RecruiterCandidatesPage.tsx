import React, { useMemo, useState } from 'react';
import { Search, Users, Eye, FileDown, Trophy, Briefcase } from 'lucide-react';
import EmptyState from '../../components/ui/EmptyState';
import CandidateDetailModal from '../../components/recruiter/CandidateDetailModal';
import { useAppData } from '../../context/AppDataContext';
import { useToast } from '../../context/ToastContext';
import { CandidateProfileRow } from '../../types';
import { downloadCandidateCvPdf } from '../../utils/pdfDownload';

const RecruiterCandidatesPage: React.FC = () => {
  const { candidates, updateCandidateAiDiagnosis } = useAppData();
  const toast = useToast();

  const [search, setSearch] = useState('');
  const [selectedVacancy, setSelectedVacancy] = useState('');
  const [minMatch, setMinMatch] = useState(0);
  const [selectedId, setSelectedId] = useState<string | null>(null);

  const uniqueVacancies = useMemo(
    () => Array.from(new Set(candidates.map((c) => c.vacanteTitulo))).sort(),
    [candidates]
  );

  // Filtrado y ordenado automáticamente de mayor a menor % de ajuste IA
  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return candidates
      .filter((c) => {
        const matchText =
          !q ||
          c.nombre.toLowerCase().includes(q) ||
          c.vacanteTitulo.toLowerCase().includes(q) ||
          c.habilidades.some((h) => h.toLowerCase().includes(q));
        const matchVacancy = !selectedVacancy || c.vacanteTitulo === selectedVacancy;
        return matchText && matchVacancy && c.compatibilidadIa >= minMatch;
      })
      .sort((a, b) => b.compatibilidadIa - a.compatibilidadIa);
  }, [candidates, search, selectedVacancy, minMatch]);

  const topCandidate: CandidateProfileRow | null = filtered.length > 0 ? filtered[0] : null;

  const selectedCandidate: CandidateProfileRow | null = useMemo(
    () => candidates.find((c) => c.id === selectedId) || null,
    [candidates, selectedId]
  );

  const handleDownloadCv = async (cand: CandidateProfileRow) => {
    await downloadCandidateCvPdf(cand, 'download');
    toast.success('CV descargado', `Se descargó el PDF de ${cand.nombre}.`);
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-extrabold text-nexa-slate">Base de Candidatos</h1>
        <p className="text-sm text-slate-500">
          Identifica automáticamente al candidato con mejor ajuste para cada puesto, descarga su CV
          en PDF y recalcula la compatibilidad con IA.
        </p>
      </div>

      {/* Filtros: búsqueda, vacante específica y ajuste mínimo */}
      <div className="card-nexa grid grid-cols-1 gap-3 md:grid-cols-3">
        <div className="relative">
          <Search className="pointer-events-none absolute left-3 top-3 h-4 w-4 text-slate-400" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Buscar por nombre o habilidad..."
            className="input-field pl-9"
          />
        </div>

        <div className="relative">
          <Briefcase className="pointer-events-none absolute left-3 top-3 h-4 w-4 text-slate-400" />
          <select
            value={selectedVacancy}
            onChange={(e) => setSelectedVacancy(e.target.value)}
            className="input-field pl-9"
          >
            <option value="">Todas las vacantes ({candidates.length})</option>
            {uniqueVacancies.map((vac) => (
              <option key={vac} value={vac}>
                {vac}
              </option>
            ))}
          </select>
        </div>

        <div className="flex items-center justify-between gap-3 rounded-lg border border-slate-200 px-3 py-2">
          <label className="text-xs font-semibold text-slate-600">Ajuste mín. ({minMatch}%)</label>
          <input
            type="range"
            min={0}
            max={95}
            step={5}
            value={minMatch}
            onChange={(e) => setMinMatch(Number(e.target.value))}
            className="w-32 accent-nexa-primary"
          />
        </div>
      </div>

      {/* Tarjeta destacada: Mejor Candidato para el Puesto */}
      {topCandidate && (
        <div className="rounded-2xl border-2 border-nexa-primary/30 bg-gradient-to-r from-nexa-deep via-indigo-950 to-nexa-deep p-5 text-white shadow-md">
          <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-center">
            <div className="space-y-1.5">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-400/20 px-3 py-1 text-xs font-extrabold text-amber-300">
                <Trophy className="h-3.5 w-3.5" />
                Mejor Candidato{' '}
                {selectedVacancy ? `para ${selectedVacancy}` : 'del Ranking Actual'}
              </span>
              <div className="flex flex-wrap items-baseline gap-2.5">
                <h2 className="text-xl font-extrabold">{topCandidate.nombre}</h2>
                <span className="rounded-full bg-emerald-500/25 px-3 py-0.5 text-xs font-extrabold text-emerald-300">
                  {topCandidate.compatibilidadIa}% Compatibilidad IA
                </span>
              </div>
              <p className="text-xs text-indigo-200">
                {topCandidate.vacanteTitulo} · Etapa: <strong>{topCandidate.etapa}</strong> ·{' '}
                {topCandidate.ubicacion}
              </p>
              <div className="flex flex-wrap gap-1.5 pt-1">
                {topCandidate.habilidades.slice(0, 6).map((skill) => (
                  <span
                    key={skill}
                    className="rounded-md bg-white/10 px-2 py-0.5 text-[11px] font-medium text-indigo-100"
                  >
                    {skill}
                  </span>
                ))}
              </div>
            </div>

            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => handleDownloadCv(topCandidate)}
                className="inline-flex items-center gap-1.5 rounded-lg border border-white/25 bg-white/10 px-3.5 py-2 text-xs font-bold text-white transition-colors hover:bg-white/20"
              >
                <FileDown className="h-4 w-4" /> Descargar CV (PDF)
              </button>
              <button
                type="button"
                onClick={() => setSelectedId(topCandidate.id)}
                className="btn-primary text-xs"
              >
                <Eye className="h-4 w-4" /> Ver perfil completo
              </button>
            </div>
          </div>
        </div>
      )}

      {filtered.length === 0 ? (
        <EmptyState
          icon={<Users className="h-6 w-6" />}
          title="No se encontraron candidatos con estos criterios"
          description="Prueba reduciendo el porcentaje mínimo de ajuste IA o limpiando los filtros para ver todos los perfiles registrados."
          actionLabel="Limpiar filtros"
          onAction={() => {
            setSearch('');
            setSelectedVacancy('');
            setMinMatch(0);
          }}
        />
      ) : (
        <div className="card-nexa overflow-x-auto p-0">
          <table className="w-full min-w-[740px] text-left text-sm">
            <thead className="border-b border-indigo-100 bg-nexa-soft text-xs uppercase text-nexa-deep">
              <tr>
                <th className="px-4 py-3 font-bold">Ranking / Candidato</th>
                <th className="px-4 py-3 font-bold">Vacante</th>
                <th className="px-4 py-3 font-bold">Etapa</th>
                <th className="px-4 py-3 font-bold">Ajuste IA</th>
                <th className="px-4 py-3 text-right font-bold">Acciones</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filtered.map((c, index) => (
                <tr key={c.id} className={index === 0 ? 'bg-nexa-soft/45' : 'hover:bg-slate-50'}>
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-2">
                      <span
                        className={`inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-[11px] font-extrabold ${
                          index === 0
                            ? 'bg-amber-400 text-nexa-deep'
                            : 'bg-slate-100 text-slate-600'
                        }`}
                      >
                        #{index + 1}
                      </span>
                      <div>
                        <p className="font-bold text-nexa-slate">{c.nombre}</p>
                        <p className="text-xs text-slate-500">
                          {c.correo} · {c.ubicacion}
                        </p>
                      </div>
                    </div>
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
                    <div className="inline-flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => handleDownloadCv(c)}
                        className="rounded-lg border border-indigo-200 bg-white p-1.5 text-nexa-primary hover:bg-nexa-soft"
                        title="Descargar CV (PDF)"
                      >
                        <FileDown className="h-4 w-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => setSelectedId(c.id)}
                        className="btn-secondary px-3 py-1.5 text-xs"
                      >
                        <Eye className="h-3.5 w-3.5" /> Ver perfil
                      </button>
                    </div>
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
