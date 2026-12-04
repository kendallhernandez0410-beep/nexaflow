import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { KeyRound, ArrowLeft, CheckCircle2 } from 'lucide-react';
import BrandLogo from '../../components/BrandLogo';
import { useToast } from '../../context/ToastContext';

const RecoverPasswordPage: React.FC = () => {
  const toast = useToast();
  const [correo, setCorreo] = useState('');
  const [enviado, setEnviado] = useState(false);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setEnviado(true);
    toast.success(
      'Instrucciones enviadas',
      `Si ${correo} existe en NexaFlow, recibirás un enlace temporal de restablecimiento.`
    );
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-slate-50 p-4">
      <div className="w-full max-w-md rounded-2xl border border-indigo-100 bg-white p-6 shadow-xl sm:p-8">
        <div className="mb-6">
          <BrandLogo showSlogan />
        </div>

        {enviado ? (
          <div className="space-y-4 text-center">
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-emerald-100 text-emerald-600">
              <CheckCircle2 className="h-6 w-6" />
            </div>
            <h1 className="text-xl font-extrabold text-nexa-slate">Revisa tu bandeja de entrada</h1>
            <p className="text-sm text-slate-600">
              Enviamos las instrucciones de recuperación a <strong>{correo}</strong>. El enlace
              expira en 30 minutos.
            </p>
            <Link to="/ingresar" className="btn-primary w-full">
              Volver a iniciar sesión
            </Link>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <h1 className="text-xl font-extrabold text-nexa-slate">Recuperar contraseña</h1>
              <p className="mt-1 text-xs text-slate-500">
                Ingresa tu correo registrado para enviarte un enlace seguro de restablecimiento.
              </p>
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-nexa-slate">
                Correo electrónico
              </label>
              <input
                type="email"
                required
                value={correo}
                onChange={(e) => setCorreo(e.target.value)}
                placeholder="nombre@correo.cr"
                className="input-field"
              />
            </div>

            <button type="submit" className="btn-primary w-full py-2.5">
              <KeyRound className="h-4 w-4" /> Enviar enlace de recuperación
            </button>

            <div className="text-center">
              <Link
                to="/ingresar"
                className="inline-flex items-center gap-1 text-xs font-semibold text-nexa-primary hover:text-nexa-glow"
              >
                <ArrowLeft className="h-3.5 w-3.5" /> Volver a /ingresar
              </Link>
            </div>
          </form>
        )}
      </div>
    </div>
  );
};

export default RecoverPasswordPage;
