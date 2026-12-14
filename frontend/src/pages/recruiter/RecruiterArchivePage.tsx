import React, { useCallback, useEffect, useState } from 'react';
import {
  FolderArchive,
  FileDown,
  Upload,
  Database,
  RefreshCw,
  CheckCircle2,
  Loader2,
  Link2,
  FileText,
  Search,
} from 'lucide-react';
import axiosClient from '../../api/axiosClient';
import { useAppData } from '../../context/AppDataContext';
import { useToast } from '../../context/ToastContext';
import { downloadCandidateCvPdf } from '../../utils/pdfDownload';
import { CandidateProfileRow } from '../../types';

interface RagDocRow {
  drive_file_id: string;
  nombre_documento: string;
  categoria: string;
  total_fragmentos: number;
  ultima_sincronizacion: string;
}

type ArchiveTab = 'cvs' | 'drive';

const RecruiterArchivePage: React.FC = () => {
  const { candidates } = useAppData();
  const toast = useToast();

  const [tab, setTab] = useState<ArchiveTab>('cvs');
  const [search, setSearch] = useState('');
  const [ragDocs, setRagDocs] = useState<RagDocRow[]>([]);
  const [loadingDocs, setLoadingDocs] = useState(false);

  // Estado de indexación por candidato
  const [indexingId, setIndexingId] = useState<string | null>(null);
  const [uploadingFile, setUploadingFile] = useState(false);

  // Formulario Google Drive -> RAG
  const [driveUrl, setDriveUrl] = useState('');
  const [driveDocName, setDriveDocName] = useState('');
  const [syncingDrive, setSyncingDrive] = useState(false);

  const fetchRagDocs = useCallback(async () => {
    setLoadingDocs(true);
    try {
      const { data } = await axiosClient.get('/ai/rag/documentos');
      if (data?.ok && Array.isArray(data.data)) {
        setRagDocs(data.data as RagDocRow[]);
      }
    } catch {
      // Silenciar si aún no hay conexión
    } finally {
      setLoadingDocs(false);
    }
  }, []);

  useEffect(() => {
    fetchRagDocs();
  }, [fetchRagDocs]);

  const filteredCandidates = candidates.filter((c) => {
    const q = search.trim().toLowerCase();
    if (!q) return true;
    return (
      c.nombre.toLowerCase().includes(q) ||
      c.vacanteTitulo.toLowerCase().includes(q) ||
      c.habilidades.some((h) => h.toLowerCase().includes(q))
    );
  });

  const indexedIds = new Set(ragDocs.map((d) => d.drive_file_id));

  const handleIndexCandidateCv = async (candidate: CandidateProfileRow) => {
    setIndexingId(candidate.id);
    try {
      const isNumeric = /^\d+$/.test(candidate.id);
      const { data } = await axiosClient.post('/ai/rag/indexar-cv', {
        idPostulacion: isNumeric ? Number(candidate.id) : undefined,
        nombreCandidato: candidate.nombre,
        puesto: candidate.vacanteTitulo,
        cvTexto: [
          `Candidato: ${candidate.nombre}`,
          `Vacante: ${candidate.vacanteTitulo}`,
          `Habilidades: ${candidate.habilidades.join(', ')}`,
          candidate.cvTexto || candidate.resumenAjuste || '',
        ]
          .filter(Boolean)
          .join('\n'),
      });
      toast.success(
        'CV archivado en RAG',
        data?.mensaje || `${candidate.nombre} quedó indexado en la base de conocimiento.`
      );
      fetchRagDocs();
    } catch (err: unknown) {
      const apiErr = err as { response?: { data?: { error?: { message?: string } } } };
      toast.error(
        'No se pudo archivar el CV',
        apiErr?.response?.data?.error?.message || 'Intenta nuevamente.'
      );
    } finally {
      setIndexingId(null);
    }
  };

  const handleUploadPdfToArchive = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 5 * 1024 * 1024) {
      toast.warning('Archivo muy grande', 'El CV debe pesar máximo 5 MB.');
      e.target.value = '';
      return;
    }

    setUploadingFile(true);
    try {
      const formData = new FormData();
      formData.append('cv', file);
      const { data } = await axiosClient.post('/ai/rag/indexar-cv', formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      toast.success(
        'CV subido al Archivo RAG',
        data?.mensaje || `"${file.name}" fue indexado correctamente.`
      );
      fetchRagDocs();
    } catch (err: unknown) {
      const apiErr = err as { response?: { data?: { error?: { message?: string } } } };
      toast.error(
        'Error al subir CV',
        apiErr?.response?.data?.error?.message || 'Verifica que el PDF tenga texto legible.'
      );
    } finally {
      setUploadingFile(false);
      e.target.value = '';
    }
  };

  const handleSyncDriveCv = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!driveUrl.trim() || !driveDocName.trim()) {
      toast.warning('Campos requeridos', 'Ingresa el enlace de Google Drive y un nombre para el CV.');
      return;
    }

    setSyncingDrive(true);
    try {
      const { data } = await axiosClient.post('/ai/rag/sincronizar-drive', {
        driveUrl: driveUrl.trim(),
        nombreDocumento: driveDocName.trim(),
        categoria: 'general',
      });
      toast.success(
        'Sincronizado desde Google Drive',
        data?.mensaje || 'El documento fue indexado en el Archivo RAG.'
      );
      setDriveUrl('');
      setDriveDocName('');
      fetchRagDocs();
    } catch (err: unknown) {
      const apiErr = err as { response?: { data?: { error?: { message?: string } } } };
      toast.error(
        'Error al sincronizar Drive',
        apiErr?.response?.data?.error?.message ||
          'Verifica que el enlace de Google Drive tenga permiso de lectura ("Cualquier persona con el enlace").'
      );
    } finally {
      setSyncingDrive(false);
    }
  };

  return (
    <div className="space-y-4">
      {/* Encabezado */}
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
        <div className="flex items-start gap-3">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-nexa-soft text-nexa-primary">
            <FolderArchive className="h-5 w-5" />
          </div>
          <div>
            <h1 className="text-xl font-extrabold text-nexa-slate">Archivo de CVs & Drive RAG</h1>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Resguarda todos los currículos recibidos, indexa PDFs en el RAG y sincroniza CVs desde Google Drive.
            </p>
          </div>
        </div>

        <label className="btn-primary cursor-pointer self-start text-xs sm:self-auto">
          {uploadingFile ? (
            <>
              <Loader2 className="h-3.5 w-3.5 animate-spin" /> Indexando CV...
            </>
          ) : (
            <>
              <Upload className="h-3.5 w-3.5" /> Subir CV PDF al Archivo
            </>
          )}
          <input
            type="file"
            accept=".pdf,.txt,application/pdf,text/plain"
            disabled={uploadingFile}
            onChange={handleUploadPdfToArchive}
            className="hidden"
          />
        </label>
      </div>

      {/* Pestañas compactas */}
      <div className="flex flex-wrap gap-2 border-b border-indigo-100 pb-2.5 dark:border-slate-800">
        <button
          type="button"
          onClick={() => setTab('cvs')}
          className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-bold ${
            tab === 'cvs'
              ? 'bg-nexa-primary text-white'
              : 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300'
          }`}
        >
          <FileText className="h-3.5 w-3.5" /> CVs de Candidatos ({candidates.length})
        </button>
        <button
          type="button"
          onClick={() => setTab('drive')}
          className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-bold ${
            tab === 'drive'
              ? 'bg-nexa-primary text-white'
              : 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300'
          }`}
        >
          <Database className="h-3.5 w-3.5" /> Google Drive & Base RAG ({ragDocs.length})
        </button>
      </div>

      {/* Pestaña 1: Repositorio de CVs de candidatos */}
      {tab === 'cvs' && (
        <div className="card-nexa space-y-4">
          <div className="relative max-w-md">
            <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Buscar por candidato, vacante o habilidad..."
              className="input-field pl-9 text-xs"
            />
          </div>

          <div className="overflow-x-auto">
            <table className="w-full min-w-[640px] text-left text-xs">
              <thead>
                <tr className="border-b border-indigo-100 text-[11px] uppercase tracking-wide text-slate-500 dark:border-slate-700 dark:text-slate-400">
                  <th className="py-2 pr-3">Candidato</th>
                  <th className="px-2 py-2">Vacante aplicada</th>
                  <th className="px-2 py-2 text-center">Ajuste IA</th>
                  <th className="px-2 py-2 text-center">Estado RAG</th>
                  <th className="py-2 pl-2 text-right">Acciones</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {filteredCandidates.map((c) => {
                  const isIndexed = indexedIds.has(`cv-postulacion-${c.id}`);
                  return (
                    <tr key={c.id} className="hover:bg-nexa-soft/40 dark:hover:bg-slate-800/50">
                      <td className="py-2.5 pr-3">
                        <p className="font-bold text-nexa-slate">{c.nombre}</p>
                        <p className="text-[11px] text-slate-500">{c.correo}</p>
                      </td>
                      <td className="px-2 py-2.5 text-slate-600 dark:text-slate-300">
                        {c.vacanteTitulo}
                      </td>
                      <td className="px-2 py-2.5 text-center font-bold text-nexa-primary dark:text-indigo-300">
                        {c.compatibilidadIa}%
                      </td>
                      <td className="px-2 py-2.5 text-center">
                        {isIndexed ? (
                          <span className="inline-flex items-center gap-1 rounded-full bg-emerald-100 px-2.5 py-0.5 text-[11px] font-bold text-emerald-800 dark:bg-emerald-500/20 dark:text-emerald-200">
                            <CheckCircle2 className="h-3 w-3" /> Indexado
                          </span>
                        ) : (
                          <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-[11px] font-semibold text-slate-500 dark:bg-slate-800 dark:text-slate-400">
                            Pendiente
                          </span>
                        )}
                      </td>
                      <td className="py-2.5 pl-2 text-right">
                        <div className="inline-flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => downloadCandidateCvPdf(c, 'download')}
                            className="btn-secondary px-2.5 py-1 text-[11px]"
                            title="Descargar CV en PDF"
                          >
                            <FileDown className="h-3.5 w-3.5" /> PDF
                          </button>
                          <button
                            type="button"
                            disabled={indexingId === c.id}
                            onClick={() => handleIndexCandidateCv(c)}
                            className="btn-primary px-2.5 py-1 text-[11px]"
                          >
                            {indexingId === c.id ? (
                              <Loader2 className="h-3.5 w-3.5 animate-spin" />
                            ) : (
                              <Database className="h-3.5 w-3.5" />
                            )}
                            {isIndexed ? 'Actualizar RAG' : 'Guardar en RAG'}
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
                {filteredCandidates.length === 0 && (
                  <tr>
                    <td colSpan={5} className="py-8 text-center text-xs text-slate-500">
                      No se encontraron CVs con ese filtro.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Pestaña 2: Sincronizar desde Google Drive + Tabla de CVs/Documentos en RAG */}
      {tab === 'drive' && (
        <div className="space-y-4">
          <form onSubmit={handleSyncDriveCv} className="card-nexa space-y-3">
            <div className="flex items-center gap-2">
              <Link2 className="h-4 w-4 text-nexa-primary" />
              <h2 className="text-sm font-bold text-nexa-slate">
                Sincronizar CV o documento desde Google Drive hacia el RAG
              </h2>
            </div>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <input
                type="text"
                value={driveDocName}
                onChange={(e) => setDriveDocName(e.target.value)}
                placeholder="Nombre del CV o documento (ej. CV - Laura Solís)"
                className="input-field text-xs"
              />
              <input
                type="text"
                value={driveUrl}
                onChange={(e) => setDriveUrl(e.target.value)}
                placeholder="Enlace compartido de Google Drive o Google Docs"
                className="input-field text-xs"
              />
            </div>
            <button type="submit" disabled={syncingDrive} className="btn-primary text-xs">
              {syncingDrive ? (
                <>
                  <Loader2 className="h-3.5 w-3.5 animate-spin" /> Sincronizando...
                </>
              ) : (
                <>
                  <Database className="h-3.5 w-3.5" /> Sincronizar desde Drive al RAG
                </>
              )}
            </button>
          </form>

          <div className="card-nexa space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-bold text-nexa-slate">
                CVs y documentos almacenados en la base RAG
              </h2>
              <button
                type="button"
                onClick={fetchRagDocs}
                disabled={loadingDocs}
                className="btn-secondary px-2.5 py-1 text-xs"
              >
                <RefreshCw className={`h-3.5 w-3.5 ${loadingDocs ? 'animate-spin' : ''}`} />
                Actualizar
              </button>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full min-w-[540px] text-left text-xs">
                <thead>
                  <tr className="border-b border-indigo-100 text-[11px] uppercase tracking-wide text-slate-500 dark:border-slate-700 dark:text-slate-400">
                    <th className="py-2 pr-3">Documento / CV</th>
                    <th className="px-2 py-2">Categoría</th>
                    <th className="px-2 py-2 text-right">Fragmentos</th>
                    <th className="py-2 pl-2 text-right">Última sincronización</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  {ragDocs.map((doc) => (
                    <tr key={doc.drive_file_id}>
                      <td className="py-2 pr-3 font-semibold text-nexa-slate">
                        {doc.nombre_documento}
                      </td>
                      <td className="px-2 py-2 text-slate-500 dark:text-slate-400">
                        {doc.categoria}
                      </td>
                      <td className="px-2 py-2 text-right font-bold text-nexa-primary dark:text-indigo-300">
                        {doc.total_fragmentos}
                      </td>
                      <td className="py-2 pl-2 text-right text-slate-500 dark:text-slate-400">
                        {doc.ultima_sincronizacion
                          ? new Date(doc.ultima_sincronizacion).toLocaleString('es-CR')
                          : '—'}
                      </td>
                    </tr>
                  ))}
                  {ragDocs.length === 0 && (
                    <tr>
                      <td colSpan={4} className="py-6 text-center text-xs text-slate-500">
                        Aún no hay CVs ni documentos indexados en el Archivo RAG.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default RecruiterArchivePage;
