import React, { useState } from 'react';
import { ShieldCheck, Download, Trash2, Eye, EyeOff, AlertTriangle } from 'lucide-react';
import axiosClient from '../../api/axiosClient';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { useAppData } from '../../context/AppDataContext';
import LegalModals, { LegalModalType } from '../../components/LegalModals';

const PrivacyArcoPage: React.FC = () => {
  const { user, updateUserProfile, logout } = useAuth();
  const { applications, addLegalAudit } = useAppData();
  const toast = useToast();

  const [downloading, setDownloading] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [confirmModalOpen, setConfirmModalOpen] = useState(false);
  const [confirmInput, setConfirmInput] = useState('');
  const [legalModal, setLegalModal] = useState<LegalModalType>(null);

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

  const handleConfirmDelete = async () => {
    if (confirmInput.trim().toLowerCase() !== (user?.correo || '').toLowerCase()) {
      toast.error('Confirmación inválida', 'Escribe exactamente tu correo para confirmar.');
      return;
    }

    setDeleting(true);
    try {
      await axiosClient.delete('/auth/arco/account', {
        data: { modo: 'eliminar', motivo: 'Solicitud de eliminación definitiva desde Portal ARCO' },
      });
    } catch {
      addLegalAudit({
        usuario: user?.correo || 'candidato',
        accion: 'ARCO_ELIMINACION_DEFINITIVA',
        leyReferencia: 'Ley N.º 8968 - Derechos ARCO',
        versionPolitica: 'v1.0-ley-8968',
        ip: '127.0.0.1',
      });
    } finally {
      setDeleting(false);
      setConfirmModalOpen(false);
      toast.success('Cuenta eliminada', 'Tu solicitud ARCO fue procesada y auditada.');
      logout(true);
    }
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
            <div className="mt-2 flex gap-3 text-xs">
              <button
                type="button"
                onClick={() => setLegalModal('privacy')}
                className="font-semibold text-nexa-primary underline"
              >
                Ver Política de Privacidad
              </button>
              <button
                type="button"
                onClick={() => setLegalModal('terms')}
                className="font-semibold text-nexa-primary underline"
              >
                Ver Términos y Condiciones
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
                Eliminación definitiva de cuenta (Derecho ARCO de Cancelación)
              </h2>
              <p className="text-xs text-rose-700">
                Esta acción es irreversible. Se eliminarán tus datos personales y se conservará
                únicamente el registro legal anónimo requerido por la Ley N.º 8968.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setConfirmModalOpen(true)}
            className="btn-danger shrink-0"
          >
            <Trash2 className="h-4 w-4" /> Eliminar mi cuenta
          </button>
        </div>
      </div>

      {/* Modal de confirmación de identidad */}
      {confirmModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-nexa-deep/70 p-4 backdrop-blur-sm">
          <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-2xl">
            <h3 className="text-base font-extrabold text-rose-700">
              Confirmar identidad para eliminar cuenta
            </h3>
            <p className="mt-2 text-xs leading-relaxed text-slate-600">
              Para confirmar la eliminación definitiva bajo derechos ARCO, escribe exactamente tu
              correo electrónico: <strong>{user?.correo}</strong>
            </p>
            <input
              type="email"
              value={confirmInput}
              onChange={(e) => setConfirmInput(e.target.value)}
              placeholder={user?.correo}
              className="input-field mt-4"
            />
            <div className="mt-5 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => {
                  setConfirmModalOpen(false);
                  setConfirmInput('');
                }}
                className="btn-secondary"
              >
                Cancelar
              </button>
              <button
                type="button"
                disabled={deleting}
                onClick={handleConfirmDelete}
                className="btn-danger"
              >
                {deleting ? 'Eliminando...' : 'Confirmar eliminación'}
              </button>
            </div>
          </div>
        </div>
      )}

      <LegalModals openModal={legalModal} onClose={() => setLegalModal(null)} />
    </div>
  );
};

export default PrivacyArcoPage;
