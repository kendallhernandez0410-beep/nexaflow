import React, { useEffect, useState } from 'react';
import {
  Briefcase,
  FileUp,
  Loader2,
  Send,
  ShieldCheck,
  X,
  AlertCircle,
  CheckCircle2,
} from 'lucide-react';
import axiosClient from '../../api/axiosClient';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { JobVacancy } from '../../types';

export interface SubmittedApplicationData {
  id?: string;
  compatibilidadIa?: number;
  cvNombreArchivo?: string;
}

interface ApplyJobModalProps {
  job: JobVacancy | null;
  onClose: () => void;
  onSubmitted: (job: JobVacancy, submitted: SubmittedApplicationData) => void;
}

const ApplyJobModal: React.FC<ApplyJobModalProps> = ({ job, onClose, onSubmitted }) => {
  const { user } = useAuth();
  const toast = useToast();

  const [experienciaAnos, setExperienciaAnos] = useState('1 a 2 años');
  const [disponibilidad, setDisponibilidad] = useState('Inmediata');
  const [expectativaSalarial, setExpectativaSalarial] = useState('');
  const [resumenExperiencia, setResumenExperiencia] = useState('');
  const [motivacion, setMotivacion] = useState('');
  const [cvFile, setCvFile] = useState<File | null>(null);
  const [aceptoCompartir, setAceptoCompartir] = useState(true);
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    if (!job) return;
    setResumenExperiencia(user?.cv_texto || '');
    setMotivacion('');
    setExpectativaSalarial('');
    setCvFile(null);
    setAceptoCompartir(true);
    setErrorMsg(null);
  }, [job, user?.cv_texto]);

  if (!job) return null;

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0] || null;
    if (!file) {
      setCvFile(null);
      return;
    }
    if (file.type !== 'application/pdf' && !file.name.toLowerCase().endsWith('.pdf')) {
      setErrorMsg('El currículum debe estar en formato PDF.');
      e.target.value = '';
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      setErrorMsg('El archivo PDF no puede superar los 5 MB.');
      e.target.value = '';
      return;
    }
    setErrorMsg(null);
    setCvFile(file);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);

    if (!aceptoCompartir) {
      setErrorMsg('Debes autorizar el envío de tu perfil y datos para esta vacante (Ley N.º 8968).');
      return;
    }

    if (!cvFile && !resumenExperiencia.trim()) {
      setErrorMsg('Completa tu resumen de experiencia o adjunta tu CV en PDF para postular.');
      return;
    }

    const combinedCvText = [
      resumenExperiencia.trim(),
      `Años de experiencia: ${experienciaAnos}.`,
      `Disponibilidad: ${disponibilidad}.`,
      expectativaSalarial.trim() ? `Expectativa salarial: ${expectativaSalarial.trim()}.` : '',
      motivacion.trim() ? `Motivación: ${motivacion.trim()}` : '',
    ]
      .filter(Boolean)
      .join('\n');

    setLoading(true);
    try {
      const formData = new FormData();
      formData.append('id_vacante', String(job.id));
      formData.append('cvTexto', combinedCvText);
      if (cvFile) {
        formData.append('cv', cvFile);
      }

      const { data } = await axiosClient.post('/postulaciones', formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });

      const resData = data?.data || {};
      const puntajeIa =
        typeof resData.puntaje_ia === 'number'
          ? resData.puntaje_ia
          : typeof resData.postulacion?.puntaje_ia === 'number'
            ? resData.postulacion.puntaje_ia
            : undefined;
      const serverId = resData.postulacion?.id_postulacion || resData.id_postulacion;

      onSubmitted(job, {
        id: serverId ? String(serverId) : undefined,
        compatibilidadIa: puntajeIa,
        cvNombreArchivo: cvFile?.name,
      });

      toast.success(
        '¡Postulación enviada con éxito!',
        puntajeIa !== undefined
          ? `Te postulaste a ${job.titulo}. Compatibilidad IA inicial: ${puntajeIa}%.`
          : `Tu postulación a ${job.titulo} quedó registrada.`
      );
      onClose();
    } catch (err: unknown) {
      const errObj = err as {
        response?: { data?: { error?: { message?: string }; mensaje?: string } };
      };
      const msg =
        errObj?.response?.data?.error?.message ||
        errObj?.response?.data?.mensaje ||
        'No se pudo enviar tu postulación. Intenta nuevamente.';
      setErrorMsg(msg);
      toast.error('Error al postular', msg);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-nexa-deep/75 p-4 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-label={`Formulario de postulación para ${job.titulo}`}
    >
      <div className="flex max-h-[92vh] w-full max-w-xl flex-col overflow-hidden rounded-2xl border border-indigo-200 bg-white shadow-2xl">
        {/* Encabezado */}
        <div className="flex items-start justify-between gap-3 bg-nexa-deep px-6 py-4 text-white">
          <div className="flex items-start gap-2.5">
            <Briefcase className="mt-0.5 h-5 w-5 shrink-0 text-nexa-glow" />
            <div>
              <h2 className="text-base font-extrabold">Formulario de Postulación</h2>
              <p className="mt-0.5 text-xs text-indigo-200">
                {job.titulo} · {job.empresa} ({job.modalidad})
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-indigo-200 hover:bg-white/10 hover:text-white"
            aria-label="Cerrar formulario de postulación"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Formulario */}
        <form onSubmit={handleSubmit} className="flex-1 space-y-4 overflow-y-auto p-6">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-semibold text-nexa-slate">
                Años de experiencia *
              </label>
              <select
                value={experienciaAnos}
                onChange={(e) => setExperienciaAnos(e.target.value)}
                className="input-field text-xs"
              >
                <option value="Menos de 1 año">Menos de 1 año</option>
                <option value="1 a 2 años">1 a 2 años</option>
                <option value="3 a 5 años">3 a 5 años</option>
                <option value="Más de 5 años">Más de 5 años</option>
              </select>
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-nexa-slate">
                Disponibilidad de ingreso *
              </label>
              <select
                value={disponibilidad}
                onChange={(e) => setDisponibilidad(e.target.value)}
                className="input-field text-xs"
              >
                <option value="Inmediata">Inmediata</option>
                <option value="15 días">15 días</option>
                <option value="30 días">30 días</option>
                <option value="A convenir">A convenir</option>
              </select>
            </div>
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold text-nexa-slate">
              Expectativa salarial mensual (opcional)
            </label>
            <input
              type="text"
              value={expectativaSalarial}
              onChange={(e) => setExpectativaSalarial(e.target.value)}
              className="input-field text-xs"
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold text-nexa-slate">
              Resumen de experiencia y habilidades clave *
            </label>
            <textarea
              rows={3}
              required={!cvFile}
              value={resumenExperiencia}
              onChange={(e) => setResumenExperiencia(e.target.value)}
              className="input-field text-xs"
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold text-nexa-slate">
              ¿Por qué te interesa esta vacante? (opcional)
            </label>
            <textarea
              rows={2}
              value={motivacion}
              onChange={(e) => setMotivacion(e.target.value)}
              className="input-field text-xs"
            />
          </div>

          {/* Adjuntar CV PDF */}
          <div>
            <label className="mb-1 block text-xs font-semibold text-nexa-slate">
              Currículum en PDF (opcional, máx. 5 MB)
            </label>
            <label className="flex cursor-pointer items-center justify-between gap-2 rounded-xl border border-dashed border-indigo-300 bg-nexa-soft/60 px-4 py-3 text-xs text-nexa-deep transition-colors hover:bg-nexa-soft">
              <span className="flex items-center gap-2 font-semibold">
                {cvFile ? (
                  <>
                    <CheckCircle2 className="h-4 w-4 text-emerald-600" />
                    {cvFile.name} ({Math.max(1, Math.round(cvFile.size / 1024))} KB)
                  </>
                ) : (
                  <>
                    <FileUp className="h-4 w-4 text-nexa-primary" />
                    Seleccionar archivo PDF...
                  </>
                )}
              </span>
              <input
                type="file"
                accept=".pdf,application/pdf"
                onChange={handleFileChange}
                className="hidden"
              />
            </label>
          </div>

          <label className="flex cursor-pointer items-start gap-2.5 rounded-xl border border-indigo-100 bg-nexa-soft/50 p-3 text-xs text-slate-700">
            <input
              type="checkbox"
              checked={aceptoCompartir}
              onChange={(e) => setAceptoCompartir(e.target.checked)}
              className="mt-0.5 h-4 w-4 rounded border-indigo-300 text-nexa-primary"
            />
            <span>
              <strong className="inline-flex items-center gap-1 text-nexa-deep">
                <ShieldCheck className="h-3.5 w-3.5 text-nexa-primary" /> Ley N.º 8968:
              </strong>{' '}
              Autorizo el envío de mis datos y CV a <strong>{job.empresa}</strong> para este proceso
              de selección.
            </span>
          </label>

          {errorMsg && (
            <div className="flex items-start gap-2 rounded-xl border border-rose-200 bg-rose-50 p-3 text-xs text-rose-700">
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
              <span>{errorMsg}</span>
            </div>
          )}

          <div className="flex justify-end gap-2 border-t border-slate-100 pt-4">
            <button
              type="button"
              disabled={loading}
              onClick={onClose}
              className="btn-secondary text-xs"
            >
              Cancelar
            </button>
            <button type="submit" disabled={loading} className="btn-primary text-xs">
              {loading ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" /> Enviando postulación...
                </>
              ) : (
                <>
                  <Send className="h-4 w-4" /> Enviar postulación
                </>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default ApplyJobModal;
