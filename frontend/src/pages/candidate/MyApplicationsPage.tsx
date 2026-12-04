import React from 'react';
import { useNavigate } from 'react-router-dom';
import { FileUp, Download, FileText, CheckCircle2, Briefcase } from 'lucide-react';
import EmptyState from '../../components/ui/EmptyState';
import { useAppData } from '../../context/AppDataContext';
import { useToast } from '../../context/ToastContext';
import { buildFallbackPdfBlob } from '../../utils/pdfDownload';
import { KanbanStage } from '../../types';

const STAGES: KanbanStage[] = ['Postulados', 'Preselección', 'Entrevista', 'Oferta'];
const MAX_PDF_BYTES = 5 * 1024 * 1024; // 5 MB

const MyApplicationsPage: React.FC = () => {
  const navigate = useNavigate();
  const { applications, uploadApplicationCv } = useAppData();
  const toast = useToast();

  const handleCvUpload = (appId: string, e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (file.type !== 'application/pdf' && !file.name.toLowerCase().endsWith('.pdf')) {
      toast.error('Formato inválido', 'Solo se permiten archivos CV en formato PDF.');
      e.target.value = '';
      return;
    }

    if (file.size > MAX_PDF_BYTES) {
      toast.error('Archivo demasiado grande', 'El CV en PDF no debe superar los 5 MB.');
      e.target.value = '';
      return;
    }

    const reader = new FileReader();
    reader.onload = () => {
      uploadApplicationCv(appId, file, String(reader.result || ''));
      toast.success('CV actualizado', `${file.name} cargado correctamente.`);
    };
    reader.readAsDataURL(file);
  };

  const handleDownloadCv = (app: (typeof applications)[number]) => {
    if (app.cvDataUrl) {
      const link = document.createElement('a');
      link.href = app.cvDataUrl;
      link.download = app.cvNombreArchivo || 'CV_NexaFlow.pdf';
      link.click();
      return;
    }

    const blob = buildFallbackPdfBlob([
      'NEXAFLOW COSTA RICA - RESUMEN DE POSTULACION',
      `Vacante: ${app.vacanteTitulo}`,
      `Empresa: ${app.empresa}`,
      `Etapa actual: ${app.etapa} | Compatibilidad IA: ${app.compatibilidadIa}%`,
      `Archivo CV: ${app.cvNombreArchivo || 'CV_NexaFlow.pdf'}`,
      'Cumplimiento Ley N. 8968 de Costa Rica.',
    ]);
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = app.cvNombreArchivo || 'CV_NexaFlow.pdf';
    link.click();
    URL.revokeObjectURL(url);
    toast.info('Descarga iniciada', app.cvNombreArchivo || 'CV_NexaFlow.pdf');
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-extrabold text-nexa-slate">Mis Postulaciones</h1>
        <p className="text-sm text-slate-500">
          Sigue cada etapa del embudo y gestiona tu CV en formato PDF (máximo 5 MB).
        </p>
      </div>

      <div className="space-y-4">
        {applications.length === 0 && (
          <EmptyState
            icon={<Briefcase className="h-6 w-6" />}
            title="Aún no tienes postulaciones activas"
            description="Explora las vacantes disponibles en Costa Rica, adjunta tu CV en PDF y da seguimiento en tiempo real a cada etapa."
            actionLabel="Explorar vacantes"
            onAction={() => navigate('/vacantes')}
          />
        )}
        {applications.map((app) => {
          const currentIdx = STAGES.indexOf(app.etapa);
          return (
            <div key={app.id} className="card-nexa space-y-4">
              <div className="flex flex-col justify-between gap-2 sm:flex-row sm:items-center">
                <div>
                  <h2 className="text-base font-bold text-nexa-slate">{app.vacanteTitulo}</h2>
                  <p className="text-xs text-slate-500">
                    {app.empresa} · Fecha de postulación: {app.fechaPostulacion}
                  </p>
                </div>
                <span className="inline-flex items-center gap-1 self-start rounded-full bg-nexa-soft px-3 py-1 text-xs font-bold text-nexa-primary">
                  Compatibilidad IA: {app.compatibilidadIa}%
                </span>
              </div>

              {/* Barra de etapas */}
              <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                {STAGES.map((stage, idx) => {
                  const completed = idx <= currentIdx;
                  return (
                    <div
                      key={stage}
                      className={`flex items-center gap-2 rounded-xl border px-3 py-2 text-xs font-semibold ${
                        completed
                          ? 'border-nexa-primary bg-nexa-soft text-nexa-primary'
                          : 'border-slate-200 bg-slate-50 text-slate-400'
                      }`}
                    >
                      <CheckCircle2 className="h-4 w-4 shrink-0" />
                      <span className="truncate">{stage}</span>
                    </div>
                  );
                })}
              </div>

              {/* Gestión de CV PDF */}
              <div className="flex flex-col justify-between gap-3 rounded-xl border border-indigo-100 bg-slate-50 p-3.5 sm:flex-row sm:items-center">
                <div className="flex items-center gap-2.5">
                  <FileText className="h-5 w-5 text-nexa-primary" />
                  <div>
                    <p className="text-xs font-bold text-nexa-slate">
                      {app.cvNombreArchivo || 'Sin archivo PDF adjunto'}
                    </p>
                    <p className="text-[11px] text-slate-500">
                      {app.cvTamanoKb
                        ? `${app.cvTamanoKb} KB · PDF verificado`
                        : 'Sube tu CV en PDF (máx. 5 MB)'}
                    </p>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <label className="btn-secondary cursor-pointer px-3 py-1.5 text-xs">
                    <FileUp className="h-3.5 w-3.5" />
                    Subir PDF
                    <input
                      type="file"
                      accept="application/pdf,.pdf"
                      className="hidden"
                      onChange={(e) => handleCvUpload(app.id, e)}
                    />
                  </label>
                  {app.cvNombreArchivo && (
                    <button
                      type="button"
                      onClick={() => handleDownloadCv(app)}
                      className="btn-primary px-3 py-1.5 text-xs"
                    >
                      <Download className="h-3.5 w-3.5" /> Descargar
                    </button>
                  )}
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};

export default MyApplicationsPage;
