import React, { useState } from 'react';
import { Scale, ShieldCheck, FileText } from 'lucide-react';
import { useAppData } from '../../context/AppDataContext';
import LegalModal, { LegalTabType } from '../../components/legal/LegalModal';
import DriveRagManager from '../../components/admin/DriveRagManager';

const LegalAuditPage: React.FC = () => {
  const { legalAudits } = useAppData();
  const [openModal, setOpenModal] = useState<LegalTabType | null>(null);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-extrabold text-nexa-slate">
          Cumplimiento Legal — Ley N.º 8968
        </h1>
        <p className="text-sm text-slate-500">
          Documentos legales vigentes y bitácora de auditoría de consentimientos y derechos ARCO.
        </p>
      </div>

      {/* Documentos legales */}
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        <div className="card-nexa flex items-center justify-between gap-3">
          <div className="flex items-start gap-3">
            <ShieldCheck className="mt-0.5 h-6 w-6 text-nexa-primary" />
            <div>
              <h2 className="text-sm font-bold text-nexa-slate">
                Política de Privacidad (Ley N.º 8968)
              </h2>
              <p className="text-xs text-slate-500">Versión v1.0-ley-8968 · Activa</p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setOpenModal('privacy')}
            className="btn-secondary text-xs"
          >
            Ver documento
          </button>
        </div>

        <div className="card-nexa flex items-center justify-between gap-3">
          <div className="flex items-start gap-3">
            <FileText className="mt-0.5 h-6 w-6 text-nexa-primary" />
            <div>
              <h2 className="text-sm font-bold text-nexa-slate">
                Términos y Condiciones (Cláusula IA)
              </h2>
              <p className="text-xs text-slate-500">Limitación de responsabilidad IA · Activa</p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setOpenModal('terms')}
            className="btn-secondary text-xs"
          >
            Ver documento
          </button>
        </div>
      </div>

      {/* Base de Conocimiento IA (Google Drive → MySQL RAG) */}
      <DriveRagManager />

      {/* Bitácora auditoria_legal */}
      <div className="card-nexa overflow-x-auto p-0">
        <div className="flex items-center gap-2 border-b border-indigo-100 px-5 py-3.5">
          <Scale className="h-5 w-5 text-nexa-primary" />
          <h2 className="text-sm font-bold text-nexa-slate">
            Bitácora de Auditoría Legal (<code>auditoria_legal</code>)
          </h2>
        </div>

        <table className="w-full min-w-[680px] text-left text-xs">
          <thead className="bg-nexa-soft uppercase text-nexa-deep">
            <tr>
              <th className="px-4 py-3 font-bold">Fecha</th>
              <th className="px-4 py-3 font-bold">Usuario</th>
              <th className="px-4 py-3 font-bold">Acción</th>
              <th className="px-4 py-3 font-bold">Marco Legal</th>
              <th className="px-4 py-3 font-bold">IP Origen</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {legalAudits.map((row) => (
              <tr key={row.id} className="hover:bg-slate-50">
                <td className="px-4 py-3 font-mono text-slate-600">{row.fecha}</td>
                <td className="px-4 py-3 font-semibold text-nexa-slate">{row.usuario}</td>
                <td className="px-4 py-3">
                  <span className="rounded-full bg-indigo-50 px-2.5 py-0.5 font-bold text-nexa-primary">
                    {row.accion}
                  </span>
                </td>
                <td className="px-4 py-3 text-slate-600">{row.leyReferencia}</td>
                <td className="px-4 py-3 font-mono text-slate-500">{row.ip}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <LegalModal
        isOpen={openModal !== null}
        initialTab={openModal || 'privacy'}
        onClose={() => setOpenModal(null)}
      />
    </div>
  );
};

export default LegalAuditPage;
