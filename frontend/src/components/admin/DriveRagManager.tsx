import React, { useCallback, useEffect, useState } from 'react';
import { Database, RefreshCw, Trash2, CloudDownload, FileText, Layers } from 'lucide-react';
import axiosClient from '../../api/axiosClient';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';

type RagCategory = 'entrevistas' | 'politicas_empresa' | 'legal_cr' | 'general';

interface RagDocumentSummary {
  drive_file_id: string;
  nombre_documento: string;
  categoria: RagCategory;
  total_fragmentos: number;
  fecha_sincronizacion: string;
}

const CATEGORY_LABELS: Record<RagCategory, string> = {
  entrevistas: 'Estándar de Entrevistas',
  politicas_empresa: 'Políticas de Empresa',
  legal_cr: 'Legal CR',
  general: 'General',
};

const DriveRagManager: React.FC = () => {
  const { user } = useAuth();
  const toast = useToast();

  const [driveUrl, setDriveUrl] = useState('');
  const [nombreDocumento, setNombreDocumento] = useState('');
  const [categoria, setCategoria] = useState<RagCategory>('entrevistas');
  const [textoManualFallback, setTextoManualFallback] = useState('');
  const [showManualFallback, setShowManualFallback] = useState(false);

  const [documents, setDocuments] = useState<RagDocumentSummary[]>([]);
  const [loadingList, setLoadingList] = useState(false);
  const [syncing, setSyncing] = useState(false);
  const [resyncingId, setResyncingId] = useState<string | null>(null);

  const isAdmin = user?.rol === 'admin';

  const fetchDocuments = useCallback(async () => {
    setLoadingList(true);
    try {
      const { data } = await axiosClient.get('/ai/rag/documentos');
      if (data?.ok && Array.isArray(data.data)) {
        setDocuments(data.data as RagDocumentSummary[]);
      }
    } catch {
      // Silenciar si la API no responde aún
    } finally {
      setLoadingList(false);
    }
  }, []);

  useEffect(() => {
    fetchDocuments();
  }, [fetchDocuments]);

  const handleSync = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!driveUrl.trim()) {
      toast.warning('Enlace requerido', 'Pega el enlace compartido o ID de Google Docs / Drive.');
      return;
    }

    setSyncing(true);
    try {
      const { data } = await axiosClient.post('/ai/rag/sincronizar-drive', {
        driveUrl: driveUrl.trim(),
        nombreDocumento: nombreDocumento.trim() || undefined,
        categoria,
        textoManualFallback: textoManualFallback.trim() || undefined,
      });

      toast.success(
        'Documento sincronizado en MySQL',
        data?.mensaje || 'Fragmentos RAG indexados correctamente.'
      );
      setDriveUrl('');
      setNombreDocumento('');
      setTextoManualFallback('');
      setShowManualFallback(false);
      await fetchDocuments();
    } catch (err: unknown) {
      const apiErr = err as { response?: { data?: { error?: { message?: string } } } };
      toast.error(
        'Error al sincronizar Drive',
        apiErr?.response?.data?.error?.message ||
          'Verifica que el archivo esté compartido como Lector público o usa el respaldo manual.'
      );
    } finally {
      setSyncing(false);
    }
  };

  const handleResync = async (doc: RagDocumentSummary) => {
    setResyncingId(doc.drive_file_id);
    try {
      const { data } = await axiosClient.post('/ai/rag/sincronizar-drive', {
        driveUrl: doc.drive_file_id,
        nombreDocumento: doc.nombre_documento,
        categoria: doc.categoria,
      });
      toast.success('Resincronizado', data?.mensaje || `${doc.nombre_documento} actualizado.`);
      await fetchDocuments();
    } catch (err: unknown) {
      const apiErr = err as { response?: { data?: { error?: { message?: string } } } };
      toast.error(
        'No se pudo resincronizar',
        apiErr?.response?.data?.error?.message || 'Error consultando Google Drive.'
      );
    } finally {
      setResyncingId(null);
    }
  };

  const handleDelete = async (doc: RagDocumentSummary) => {
    try {
      await axiosClient.delete(`/ai/rag/documentos/${encodeURIComponent(doc.drive_file_id)}`);
      toast.info('Documento eliminado', `"${doc.nombre_documento}" fue removido del índice RAG.`);
      setDocuments((prev) => prev.filter((item) => item.drive_file_id !== doc.drive_file_id));
    } catch (err: unknown) {
      const apiErr = err as { response?: { data?: { error?: { message?: string } } } };
      toast.error(
        'Error al eliminar',
        apiErr?.response?.data?.error?.message || 'Solo administradores pueden eliminar documentos RAG.'
      );
    }
  };

  return (
    <div className="card-nexa space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-start gap-2.5">
          <Database className="mt-0.5 h-5 w-5 shrink-0 text-nexa-primary" />
          <div>
            <h2 className="text-base font-bold text-nexa-slate">
              Base de Conocimiento IA (Google Drive → MySQL RAG)
            </h2>
            <p className="text-xs text-slate-500">
              Sincroniza documentos de Google Docs/Drive en fragmentos indexados (<code>documentos_rag</code>) para alimentar al Simulador de Entrevistas con memoria y al Asistente IA.
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={fetchDocuments}
          disabled={loadingList}
          className="btn-secondary text-xs"
        >
          <RefreshCw className={`h-3.5 w-3.5 ${loadingList ? 'animate-spin' : ''}`} />
          Actualizar
        </button>
      </div>

      {/* Formulario de sincronización */}
      <form onSubmit={handleSync} className="space-y-3 rounded-xl border border-indigo-100 bg-nexa-soft/40 p-4">
        <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
          <div className="md:col-span-2">
            <label className="mb-1 block text-xs font-bold text-nexa-deep">
              Enlace compartido o ID de Google Docs / Drive
            </label>
            <input
              type="text"
              required
              value={driveUrl}
              onChange={(e) => setDriveUrl(e.target.value)}
              placeholder="https://docs.google.com/document/d/... o fileId"
              className="input-field bg-white text-xs"
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-bold text-nexa-deep">Categoría</label>
            <select
              value={categoria}
              onChange={(e) => setCategoria(e.target.value as RagCategory)}
              className="input-field bg-white text-xs"
            >
              <option value="entrevistas">Estándar de Entrevistas</option>
              <option value="politicas_empresa">Políticas de Empresa</option>
              <option value="legal_cr">Legal CR</option>
              <option value="general">General</option>
            </select>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-3 md:grid-cols-3 md:items-end">
          <div className="md:col-span-2">
            <label className="mb-1 block text-xs font-bold text-nexa-deep">
              Nombre del documento (para citar como fuente)
            </label>
            <input
              type="text"
              value={nombreDocumento}
              onChange={(e) => setNombreDocumento(e.target.value)}
              placeholder="Ej. Rúbrica Oficial de Entrevistas Técnicas 2026"
              className="input-field bg-white text-xs"
            />
          </div>

          <button type="submit" disabled={syncing} className="btn-primary w-full text-xs">
            <CloudDownload className="h-4 w-4" />
            {syncing ? 'Sincronizando...' : 'Sincronizar con Base de Datos'}
          </button>
        </div>

        <div>
          <button
            type="button"
            onClick={() => setShowManualFallback((prev) => !prev)}
            className="text-[11px] font-semibold text-nexa-primary hover:underline"
          >
            {showManualFallback
              ? 'Ocultar respaldo manual de texto'
              : '¿Documento privado sin enlace público? Pegar texto de respaldo manual'}
          </button>

          {showManualFallback && (
            <textarea
              rows={3}
              value={textoManualFallback}
              onChange={(e) => setTextoManualFallback(e.target.value)}
              placeholder="Pega aquí el contenido del documento si Google Drive requiere inicio de sesión..."
              className="input-field mt-2 bg-white text-xs"
            />
          )}
        </div>
      </form>

      {/* Tabla de documentos indexados */}
      <div className="overflow-x-auto rounded-xl border border-slate-200">
        <table className="min-w-full divide-y divide-slate-200 text-left text-xs">
          <thead className="bg-slate-50 text-[11px] font-bold uppercase text-slate-500">
            <tr>
              <th className="px-3.5 py-2.5">Documento</th>
              <th className="px-3.5 py-2.5">Categoría</th>
              <th className="px-3.5 py-2.5">Fragmentos</th>
              <th className="px-3.5 py-2.5">Sincronizado</th>
              <th className="px-3.5 py-2.5 text-right">Acciones</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 bg-white">
            {documents.length > 0 ? (
              documents.map((doc) => (
                <tr key={doc.drive_file_id} className="hover:bg-slate-50">
                  <td className="px-3.5 py-2.5">
                    <div className="flex items-center gap-2">
                      <FileText className="h-4 w-4 shrink-0 text-nexa-primary" />
                      <div>
                        <p className="font-bold text-nexa-slate">{doc.nombre_documento}</p>
                        <p className="font-mono text-[10px] text-slate-400">{doc.drive_file_id}</p>
                      </div>
                    </div>
                  </td>
                  <td className="px-3.5 py-2.5">
                    <span className="rounded-full bg-indigo-50 px-2.5 py-0.5 text-[11px] font-bold text-nexa-primary">
                      {CATEGORY_LABELS[doc.categoria] || doc.categoria}
                    </span>
                  </td>
                  <td className="px-3.5 py-2.5">
                    <span className="inline-flex items-center gap-1 font-semibold text-nexa-deep">
                      <Layers className="h-3.5 w-3.5 text-nexa-primary" />
                      {doc.total_fragmentos}
                    </span>
                  </td>
                  <td className="px-3.5 py-2.5 text-slate-500">
                    {new Date(doc.fecha_sincronizacion).toLocaleString('es-CR')}
                  </td>
                  <td className="px-3.5 py-2.5 text-right">
                    <div className="inline-flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => handleResync(doc)}
                        disabled={resyncingId === doc.drive_file_id}
                        className="rounded-lg border border-indigo-200 px-2.5 py-1 text-[11px] font-semibold text-nexa-primary hover:bg-indigo-50"
                        title="Resincronizar desde Google Drive"
                      >
                        <RefreshCw
                          className={`inline h-3 w-3 ${
                            resyncingId === doc.drive_file_id ? 'animate-spin' : ''
                          }`}
                        />{' '}
                        Resincronizar
                      </button>
                      {isAdmin && (
                        <button
                          type="button"
                          onClick={() => handleDelete(doc)}
                          className="rounded-lg border border-rose-200 px-2 py-1 text-[11px] font-semibold text-rose-600 hover:bg-rose-50"
                          title="Eliminar documento del índice RAG"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
              ))
            ) : (
              <tr>
                <td colSpan={5} className="px-4 py-6 text-center text-slate-400">
                  Aún no hay documentos sincronizados en <code>documentos_rag</code>. Pega un enlace de Google Docs arriba para indexar tu primer documento.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
};

export default DriveRagManager;
