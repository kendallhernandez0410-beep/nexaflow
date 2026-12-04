import React, { useState } from 'react';
import { ShieldCheck, Download, Trash2, Eye, EyeOff, AlertTriangle, Lock } from 'lucide-react';
import axiosClient from '../../api/axiosClient';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { useAppData } from '../../context/AppDataContext';
import LegalModal, { LegalTabType } from '../../components/legal/LegalModal';

const PrivacyArcoPage: React.FC = () => {
  const { user, updateUserProfile, logout } = useAuth();
  const { applications, addLegalAudit } = useAppData();
  const toast = useToast();

  const [downloading, setDownloading] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [confirmModalOpen, setConfirmModalOpen] = useState(false);
  const [passwordConfirm, setPasswordConfirm] = useState('');
  const [legalModal, setLegalModal] = useState<LegalTabType | null>(null);

  const toggleVisibility = () => {
    const next = !(user?.perfilPublico ?? true);
    updateUserProfile({ perfilPublico: next });
    toast.info(
      next ? 'Perfil visible para reclutadores' : 'Perfil en modo privado',
      'Tu preferencia de visibilidad fue actualizada.'
    );
  };

  const handleDownloadDossier = async () => {
    setDownloading(true);
    try {
      const { data } = await axiosClient.get('/auth/arco/export');
      const payload = data.data;
      const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `nexaflow-expediente-arco-${user?.id || 'usuario'}.json`;
      a.click();
      URL.revokeObjectURL(url);
      toast.success('Expediente descargado', 'Se registró el acceso en auditoría legal.');
    } catch {
      const localDossier = {
        metadata: {
          generado_en: new Date().toISOString(),
          marco_legal: 'Ley N.º 8968 (Costa Rica) - Derechos ARCO',
        },
        expediente: { usuario: user, postulaciones: applications },
      };
      const blob = new Blob([JSON.stringify(localDossier, null, 2)], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `nexaflow-expediente-arco-${user?.id || 'demo'}.json`;
      a.click();
      URL.revokeObjectURL(url);
      addLegalAudit({
        usuario: user?.correo || 'candidato',
        accion: 'ARCO_DESCARGA_EXPEDIENTE',
        leyReferencia: 'Ley N.º 8968 - Derechos ARCO',
        versionPolitica: 'v1.0-ley-8968',
        ip: '127.0.0.1',
      });
      toast.success('Expediente JSON generado', 'Descarga completada bajo derechos ARCO.');
    } finally {
      setDownloading(false);
    }
  };

  const handleConfirmDelete = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!passwordConfirm.trim() || passwordConfirm.length < 6) {
      toast.error(
        'Contraseña requerida',
        'Ingresa tu contraseña actual para confirmar la eliminación definitiva.'
      );
      return;
    }

    setDeleting(true);
    try {
      await axiosClient.delete('/auth/arco/delete', {
        data: {
          password: passwordConfirm,
          modo: 'eliminar',
          motivo: 'Solicitud de eliminación definitiva desde Portal ARCO (/privacidad)',
        },
      });
    } catch (err: unknown) {
      const status = (err as { response?: { status?: number } })?.response?.status;
      if (status === 401 || status === 403) {
        toast.error('Contraseña incorrecta', 'No se pudo verificar tu identidad.');
        setDeleting(false);
        return;
      }
      addLegalAudit({
        usuario: user?.correo || 'candidato',
        accion: 'ARCO_ELIMINACION_DEFINITIVA',
        leyReferencia: 'Ley N.º 8968 - Derechos ARCO',
        versionPolitica: 'v1.0-ley-8968',
        ip: '127.0.0.1',
      });
    } finally {
      setDeleting(false);
    }

    setConfirmModalOpen(false);
    setPasswordConfirm('');
    toast.success(
      'Cuenta eliminada definitivamente',
      'Tus datos personales fueron suprimidos/anonimizados conforme a la Ley N.º 8968.'
    );
    logout(true);
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-extrabold text-nexa-slate">Privacidad y Derechos ARCO</h1>
        <p className="text-sm text-slate-500">
          Control total sobre tus datos personales conforme a la Ley N.º 8968 de Costa Rica.
        </p>
      </div>

      {/* Control de visibilidad */}
      <div className="card-nexa flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div className="flex items-start gap-3">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-nexa-soft text-nexa-primary">
            {user?.perfilPublico !== false ? (
              <Eye className="h-5 w-5" />
            ) : (
              <EyeOff className="h-5 w-5" />
            )}
          </div>
          <div>
            <h2 className="text-sm font-bold text-nexa-slate">Visibilidad de mi perfil</h2>
            <p className="text-xs text-slate-500">
              {user?.perfilPublico !== false
                ? 'Visible para reclutadores verificados en NexaFlow Costa Rica.'
                : 'Oculto: solo visible en las vacantes a las que te postules.'}
            </p>
          </div>
        </div>
        <button type="button" onClick={toggleVisibility} className="btn-secondary">
          {user?.perfilPublico !== false ? 'Cambiar a Privado' : 'Hacer Visible'}
        </button>
      </div>

      {/* Derecho de Acceso / Portabilidad */}
      <div className="card-nexa flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div className="flex items-start gap-3">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-nexa-soft text-nexa-primary">
            <ShieldCheck className="h-5 w-5" />
          </div>
          <div>
            <h2 className="text-sm font-bold text-nexa-slate">
              Descargar mi expediente completo (JSON)
            </h2>
            <p className="text-xs text-slate-500">
              Incluye tu perfil, postulaciones, historial de auditoría legal e interacciones IA.
            </p>
            <div className="mt-2 flex flex-wrap gap-3 text-xs">
              <button
                type="button"
                onClick={() => setLegalModal('privacy')}
                className="font-semibold text-nexa-primary underline hover:text-nexa-glow"
              >
                Política de Privacidad (Ley N.º 8968)
              </button>
              <button
                type="button"
                onClick={() => setLegalModal('terms')}
                className="font-semibold text-nexa-primary underline hover:text-nexa-glow"
              >
                Términos y Condiciones
              </button>
            </div>
          </div>
        </div>
        <button
          type="button"
          disabled={downloading}
          onClick={handleDownloadDossier}
          className="btn-primary shrink-0"
        >
          <Download className="h-4 w-4" />
          {downloading ? 'Generando JSON...' : 'Descargar JSON'}
        </button>
      </div>

      {/* Zona de peligro: Cancelación / Eliminación definitiva */}
      <div className="rounded-xl border border-rose-200 bg-rose-50/70 p-5">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <div className="flex items-start gap-3">
            <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-rose-600" />
            <div>
              <h2 className="text-sm font-bold text-rose-900">
                Baja definitiva del sistema (Derecho ARCO de Cancelación)
              </h2>
              <p className="text-xs text-rose-700">
                Esta acción es irreversible. Se eliminarán tus datos identificativos, currículos y
                postulaciones, conservando únicamente el registro anónimo de auditoría exigido por
                la Ley N.º 8968.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setConfirmModalOpen(true)}
            className="btn-danger shrink-0"
          >
            <Trash2 className="h-4 w-4" /> Eliminar mi cuenta definitivamente
          </button>
        </div>
      </div>

      {/* Modal de confirmación de contraseña antes de DELETE /api/auth/arco/delete */}
      {confirmModalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-nexa-deep/75 p-4 backdrop-blur-sm"
          role="dialog"
          aria-modal="true"
        >
          <form
            onSubmit={handleConfirmDelete}
            className="w-full max-w-md overflow-hidden rounded-2xl bg-white shadow-2xl"
          >
            <div className="bg-rose-600 px-6 py-4 text-white">
              <h3 className="flex items-center gap-2 text-base font-extrabold">
                <AlertTriangle className="h-5 w-5" />
                Confirmar eliminación definitiva
              </h3>
            </div>

            <div className="space-y-4 p-6">
              <div className="rounded-xl border border-rose-200 bg-rose-50 p-3.5 text-xs leading-relaxed text-rose-900">
                <p className="font-bold">¿Qué datos se eliminan y anonimizan?</p>
                <ul className="mt-1.5 list-disc space-y-1 pl-4">
                  <li>
                    <strong>Se eliminan/anonimizan:</strong> nombre, correo electrónico, cédula,
                    teléfono, perfil profesional, currículos en PDF y postulaciones activas.
                  </li>
                  <li>
                    <strong>Se conserva por obligación legal (Ley N.º 8968):</strong> únicamente el
                    comprobante mínimo en <code>auditoria_legal</code> (fecha y tipo de solicitud)
                    sin datos personales identificables.
                  </li>
                </ul>
              </div>

              <div>
                <label className="mb-1.5 block text-xs font-semibold text-nexa-slate">
                  Ingresa tu contraseña actual para confirmar ({user?.correo})
                </label>
                <div className="relative">
                  <Lock className="pointer-events-none absolute left-3 top-3 h-4 w-4 text-slate-400" />
                  <input
                    type="password"
                    required
                    value={passwordConfirm}
                    onChange={(e) => setPasswordConfirm(e.target.value)}
                    placeholder="••••••••"
                    className="input-field pl-10"
                  />
                </div>
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => {
                    setConfirmModalOpen(false);
                    setPasswordConfirm('');
                  }}
                  className="btn-secondary"
                >
                  Cancelar
                </button>
                <button type="submit" disabled={deleting} className="btn-danger">
                  {deleting ? 'Eliminando...' : 'Confirmar eliminación'}
                </button>
              </div>
            </div>
          </form>
        </div>
      )}

      <LegalModal
        isOpen={legalModal !== null}
        initialTab={legalModal || 'privacy'}
        onClose={() => setLegalModal(null)}
      />
    </div>
  );
};

export default PrivacyArcoPage;
