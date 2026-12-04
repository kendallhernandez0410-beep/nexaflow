import React, { useEffect, useState } from 'react';
import { ShieldCheck, FileText, X } from 'lucide-react';
import {
  LEGAL_LAST_UPDATED,
  LEGAL_POLICY_VERSION,
  POLITICA_PRIVACIDAD_TEXTO,
  TERMINOS_CONDICIONES_TEXTO,
} from '../../data/legalTexts';

export type LegalTabType = 'privacy' | 'terms';

interface LegalModalProps {
  isOpen: boolean;
  initialTab?: LegalTabType;
  onClose: () => void;
}

const LegalModal: React.FC<LegalModalProps> = ({
  isOpen,
  initialTab = 'privacy',
  onClose,
}) => {
  const [activeTab, setActiveTab] = useState<LegalTabType>(initialTab);

  useEffect(() => {
    if (isOpen) {
      setActiveTab(initialTab);
    }
  }, [isOpen, initialTab]);

  if (!isOpen) return null;

  const currentText =
    activeTab === 'privacy' ? POLITICA_PRIVACIDAD_TEXTO : TERMINOS_CONDICIONES_TEXTO;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-nexa-deep/75 p-4 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-label="Documentos Legales NexaFlow Costa Rica"
    >
      <div className="flex max-h-[88vh] w-full max-w-3xl flex-col overflow-hidden rounded-2xl border border-indigo-200 bg-white shadow-2xl">
        {/* Encabezado Índigo Profundo #1E1B4B */}
        <div className="flex items-center justify-between bg-nexa-deep px-6 py-4 text-white">
          <div>
            <h2 className="text-base font-extrabold tracking-tight">
              Marco Legal y Privacidad — NexaFlow Costa Rica
            </h2>
            <p className="text-xs text-indigo-200">
              Cumplimiento Ley N.º 8968 · Versión {LEGAL_POLICY_VERSION} · {LEGAL_LAST_UPDATED}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-indigo-200 transition-colors hover:bg-white/10 hover:text-white"
            aria-label="Cerrar modal legal"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Pestañas */}
        <div className="flex border-b border-indigo-100 bg-nexa-soft/70 px-4 pt-2 sm:px-6">
          <button
            type="button"
            onClick={() => setActiveTab('privacy')}
            className={`inline-flex items-center gap-2 border-b-2 px-4 py-2.5 text-xs font-bold transition-colors sm:text-sm ${
              activeTab === 'privacy'
                ? 'border-nexa-primary text-nexa-primary'
                : 'border-transparent text-slate-500 hover:text-nexa-deep'
            }`}
          >
            <ShieldCheck className="h-4 w-4 shrink-0" />
            Política de Privacidad — Ley N.º 8968
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('terms')}
            className={`inline-flex items-center gap-2 border-b-2 px-4 py-2.5 text-xs font-bold transition-colors sm:text-sm ${
              activeTab === 'terms'
                ? 'border-nexa-primary text-nexa-primary'
                : 'border-transparent text-slate-500 hover:text-nexa-deep'
            }`}
          >
            <FileText className="h-4 w-4 shrink-0" />
            Términos y Condiciones
          </button>
        </div>

        {/* Cuerpo con scroll interno */}
        <div className="flex-1 overflow-y-auto px-6 py-5">
          <div className="mb-4 rounded-xl border border-indigo-100 bg-nexa-soft px-4 py-2.5 text-xs text-nexa-deep">
            <strong>Contacto oficial de privacidad:</strong> talento@nexaflow-cr.app ·{' '}
            <strong>Jurisdicción:</strong> República de Costa Rica.
          </div>

          <div className="whitespace-pre-line text-sm leading-relaxed text-slate-700">
            {currentText}
          </div>
        </div>

        {/* Pie */}
        <div className="flex items-center justify-between border-t border-slate-100 bg-slate-50 px-6 py-3.5">
          <span className="text-[11px] text-slate-500">
            NexaFlow Costa Rica — Conectamos talento, impulsamos futuro.
          </span>
          <button type="button" onClick={onClose} className="btn-primary">
            Entendido y cerrar
          </button>
        </div>
      </div>
    </div>
  );
};

export default LegalModal;
