import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { UserPlus, ShieldCheck, ArrowLeft } from 'lucide-react';
import BrandLogo from '../../components/BrandLogo';
import LegalModal, { LegalTabType } from '../../components/legal/LegalModal';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';

const RegisterPage: React.FC = () => {
  const { register, isLoading } = useAuth();
  const toast = useToast();

  const [nombreCompleto, setNombreCompleto] = useState('');
  const [correo, setCorreo] = useState('');
  const [telefono, setTelefono] = useState('');
  const [cedula, setCedula] = useState('');
  const [password, setPassword] = useState('');
  const [aceptoPoliticaPrivacidad, setAceptoPoliticaPrivacidad] = useState(false);
  const [legalModal, setLegalModal] = useState<LegalTabType | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!aceptoPoliticaPrivacidad) {
      toast.warning(
        'Consentimiento informado requerido',
        'Conforme a la Ley N.º 8968 debes aceptar la Política de Privacidad.'
      );
      return;
    }

    try {
      await register({
        nombreCompleto,
        correo,
        telefono: telefono || undefined,
        cedula: cedula || undefined,
        password,
        aceptoPoliticaPrivacidad,
      });
    } catch {
      // Toast manejado en AuthContext
    }
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-gradient-to-br from-nexa-deep via-indigo-950 to-nexa-deep p-4 sm:p-8">
      <div className="w-full max-w-lg rounded-2xl bg-white p-6 shadow-2xl sm:p-8">
        <div className="mb-6 flex items-center justify-between">
          <BrandLogo showSlogan />
          <Link
            to="/ingresar"
            className="inline-flex items-center gap-1 text-xs font-semibold text-nexa-primary hover:text-nexa-glow"
          >
            <ArrowLeft className="h-3.5 w-3.5" /> Ingresar
          </Link>
        </div>

        <h1 className="text-xl font-extrabold text-nexa-slate">Registro de Candidato</h1>
        <p className="mt-1 text-xs text-slate-500">
          Crea tu cuenta con protección integral de datos bajo la Ley N.º 8968 de Costa Rica.
        </p>

        <form onSubmit={handleSubmit} className="mt-5 space-y-4">
          <div>
            <label className="mb-1 block text-xs font-semibold text-nexa-slate">
              Nombre completo *
            </label>
            <input
              type="text"
              required
              value={nombreCompleto}
              onChange={(e) => setNombreCompleto(e.target.value)}
              placeholder="Ej. Sofía Mora Jiménez"
              className="input-field"
            />
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-semibold text-nexa-slate">
                Correo electrónico *
              </label>
              <input
                type="email"
                required
                value={correo}
                onChange={(e) => setCorreo(e.target.value)}
                placeholder="sofia@correo.cr"
                className="input-field"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-nexa-slate">Teléfono</label>
              <input
                type="tel"
                value={telefono}
                onChange={(e) => setTelefono(e.target.value)}
                placeholder="+506 8888-8888"
                className="input-field"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-semibold text-nexa-slate">
                Cédula / DIMEX (opcional)
              </label>
              <input
                type="text"
                value={cedula}
                onChange={(e) => setCedula(e.target.value)}
                placeholder="1-1234-5678"
                className="input-field"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-nexa-slate">
                Contraseña (mín. 8 caracteres) *
              </label>
              <input
                type="password"
                required
                minLength={8}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                className="input-field"
              />
            </div>
          </div>

          <label className="flex cursor-pointer items-start gap-2.5 rounded-xl border border-indigo-200 bg-nexa-soft p-3.5 text-xs text-nexa-deep">
            <input
              type="checkbox"
              checked={aceptoPoliticaPrivacidad}
              onChange={(e) => setAceptoPoliticaPrivacidad(e.target.checked)}
              className="mt-0.5 h-4 w-4 rounded border-indigo-300 text-nexa-primary focus:ring-nexa-primary"
            />
            <span>
              <strong className="inline-flex items-center gap-1">
                <ShieldCheck className="h-3.5 w-3.5 text-nexa-primary" /> Consentimiento Informado
                (Ley N.º 8968):
              </strong>{' '}
              Autorizo el tratamiento de mis datos personales para procesos de selección y acepto la{' '}
              <button
                type="button"
                onClick={() => setLegalModal('privacy')}
                className="font-bold text-nexa-primary underline"
              >
                Política de Privacidad
              </button>{' '}
              y los{' '}
              <button
                type="button"
                onClick={() => setLegalModal('terms')}
                className="font-bold text-nexa-primary underline"
              >
                Términos y Condiciones
              </button>
              .
            </span>
          </label>

          <button
            type="submit"
            disabled={isLoading || !aceptoPoliticaPrivacidad}
            className="btn-primary w-full py-3"
          >
            <UserPlus className="h-4 w-4" />
            {isLoading ? 'Registrando cuenta...' : 'Crear cuenta de candidato'}
          </button>
        </form>
      </div>

      <LegalModal
        isOpen={legalModal !== null}
        initialTab={legalModal || 'privacy'}
        onClose={() => setLegalModal(null)}
      />
    </div>
  );
};

export default RegisterPage;
