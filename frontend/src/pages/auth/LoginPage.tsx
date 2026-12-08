import React, { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { UserCheck, Building2, Lock, Mail, ShieldCheck, ArrowRight, Sparkles, CheckCircle2, KeyRound, X } from 'lucide-react';
import axiosClient from '../../api/axiosClient';
import BrandLogo from '../../components/BrandLogo';
import LegalModal, { LegalTabType } from '../../components/legal/LegalModal';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { PortalType } from '../../types';

const LoginPage: React.FC = () => {
  const { login, isLoading } = useAuth();
  const toast = useToast();

  const [portal, setPortal] = useState<PortalType>('candidato');
  const [correo, setCorreo] = useState('');
  const [password, setPassword] = useState('');
  const [aceptoLegal, setAceptoLegal] = useState(false);
  const [searchParams, setSearchParams] = useSearchParams();
  const [legalModal, setLegalModal] = useState<LegalTabType | null>(null);
  const [loadedProfileLabel, setLoadedProfileLabel] = useState<string | null>(null);
  const [recoveryOpen, setRecoveryOpen] = useState(false);
  const [recoveryStep, setRecoveryStep] = useState<'request' | 'reset'>('request');
  const [recoveryEmail, setRecoveryEmail] = useState('');
  const [resetToken, setResetToken] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [recoveryLoading, setRecoveryLoading] = useState(false);

  useEffect(() => {
    const tokenFromUrl = searchParams.get('resetToken');
    if (tokenFromUrl) {
      setResetToken(tokenFromUrl);
      setRecoveryStep('reset');
      setRecoveryOpen(true);
    }
  }, [searchParams]);

  const handleRequestReset = async (e: React.FormEvent) => {
    e.preventDefault();
    setRecoveryLoading(true);
    try {
      const { data } = await axiosClient.post('/auth/forgot-password', { correo: recoveryEmail });
      toast.info(
        'Solicitud procesada',
        data.mensaje || 'Si el correo existe, enviamos las instrucciones de recuperación.'
      );
      setRecoveryStep('reset');
    } catch {
      toast.error('Error al solicitar recuperación', 'Verifica el correo e intenta nuevamente.');
    } finally {
      setRecoveryLoading(false);
    }
  };

  const handleConfirmReset = async (e: React.FormEvent) => {
    e.preventDefault();
    setRecoveryLoading(true);
    try {
      const { data } = await axiosClient.post('/auth/reset-password', {
        token: resetToken,
        newPassword,
      });
      toast.success('Contraseña actualizada', data.mensaje || 'Ya puedes iniciar sesión.');
      setRecoveryOpen(false);
      setResetToken('');
      setNewPassword('');
      setSearchParams({});
    } catch {
      toast.error('No se pudo restablecer', 'Verifica que el código sea válido y no haya expirado.');
    } finally {
      setRecoveryLoading(false);
    }
  };

  const autofillDemoAccount = (
    targetPortal: PortalType,
    email: string,
    label: string
  ) => {
    setPortal(targetPortal);
    setCorreo(email);
    setPassword('');
    setAceptoLegal(true);
    setLoadedProfileLabel(label);
    toast.info(
      'Correo precargado',
      `Perfil seleccionado: ${label}. Ingresa tu contraseña para iniciar sesión.`
    );
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!aceptoLegal) {
      toast.warning(
        'Consentimiento obligatorio',
        'Debes aceptar la Política de Privacidad (Ley N.º 8968) y los Términos para ingresar.'
      );
      return;
    }

    try {
      await login(correo, password, portal);
    } catch {
      // El toast de error ya se mostró en AuthContext
    }
  };

  return (
    <div className="flex min-h-screen flex-col bg-slate-50 lg:flex-row">
      {/* Panel lateral de marca */}
      <div className="flex flex-col justify-between bg-nexa-deep px-6 py-8 text-white lg:w-[44%] lg:p-12">
        <BrandLogo light showSlogan />

        <div className="my-8 space-y-5 lg:my-0">
          <span className="inline-flex items-center gap-2 rounded-full bg-indigo-500/25 px-3 py-1 text-xs font-semibold text-indigo-200">
            <ShieldCheck className="h-4 w-4" /> Cumplimiento Ley N.º 8968 · Costa Rica
          </span>
          <h1 className="text-3xl font-extrabold leading-tight sm:text-4xl">
            Conectamos talento, impulsamos futuro.
          </h1>
          <p className="max-w-md text-sm leading-relaxed text-indigo-100/80">
            Plataforma inteligente de atracción y selección de talento con 10 agentes de IA,
            derechos ARCO integrados y conexión en vivo con BCCR y Ministerio de Hacienda.
          </p>
        </div>

        <p className="text-xs text-indigo-200/70">
          © {new Date().getFullYear()} NexaFlow Costa Rica. Todos los derechos reservados.
        </p>
      </div>

      {/* Formulario de ingreso dual */}
      <div className="flex flex-1 items-center justify-center p-5 sm:p-10">
        <div className="w-full max-w-md space-y-6 rounded-2xl border border-indigo-100 bg-white p-6 shadow-xl shadow-indigo-950/5 sm:p-8">
          <div>
            <h2 className="text-2xl font-extrabold text-nexa-slate">Iniciar sesión</h2>
            <p className="mt-1 text-sm text-slate-500">
              Selecciona tu perfil para acceder a NexaFlow.
            </p>
          </div>

          {/* Selector visual dual */}
          <div className="grid grid-cols-2 gap-3">
            <button
              type="button"
              onClick={() => setPortal('candidato')}
              className={`flex flex-col items-center gap-1.5 rounded-xl border-2 p-3.5 text-center transition-all ${
                portal === 'candidato'
                  ? 'border-nexa-primary bg-nexa-soft text-nexa-primary shadow-sm'
                  : 'border-slate-200 bg-white text-slate-600 hover:border-indigo-200'
              }`}
            >
              <UserCheck className="h-5 w-5" />
              <span className="text-xs font-bold">Soy Candidato</span>
            </button>

            <button
              type="button"
              onClick={() => setPortal('reclutador-admin')}
              className={`flex flex-col items-center gap-1.5 rounded-xl border-2 p-3.5 text-center transition-all ${
                portal === 'reclutador-admin'
                  ? 'border-nexa-primary bg-nexa-soft text-nexa-primary shadow-sm'
                  : 'border-slate-200 bg-white text-slate-600 hover:border-indigo-200'
              }`}
            >
              <Building2 className="h-5 w-5" />
              <span className="text-xs font-bold">Soy Reclutador</span>
            </button>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="mb-1.5 block text-xs font-semibold text-nexa-slate">
                Correo electrónico
              </label>
              <div className="relative">
                <Mail className="pointer-events-none absolute left-3 top-3 h-4 w-4 text-slate-400" />
                <input
                  type="email"
                  required
                  value={correo}
                  onChange={(e) => setCorreo(e.target.value)}
                  placeholder="nombre@empresa.cr"
                  className="input-field pl-10"
                />
              </div>
            </div>

            <div>
              <div className="mb-1.5 flex items-center justify-between">
                <label className="text-xs font-semibold text-nexa-slate">Contraseña</label>
                <Link
                  to="/recuperar-clave"
                  className="text-xs font-semibold text-nexa-primary hover:text-nexa-glow"
                >
                  ¿Olvidaste tu clave?
                </Link>
              </div>
              <div className="relative">
                <Lock className="pointer-events-none absolute left-3 top-3 h-4 w-4 text-slate-400" />
                <input
                  type="password"
                  required
                  minLength={6}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  className="input-field pl-10"
                />
              </div>
            </div>

            {/* Checkbox obligatorio Ley N.º 8968 */}
            <label className="flex cursor-pointer items-start gap-2.5 rounded-xl border border-indigo-100 bg-nexa-soft/60 p-3 text-xs text-slate-700">
              <input
                type="checkbox"
                checked={aceptoLegal}
                onChange={(e) => setAceptoLegal(e.target.checked)}
                className="mt-0.5 h-4 w-4 rounded border-indigo-300 text-nexa-primary focus:ring-nexa-primary"
              />
              <span>
                Acepto la{' '}
                <button
                  type="button"
                  onClick={() => setLegalModal('privacy')}
                  className="font-semibold text-nexa-primary underline hover:text-nexa-glow"
                >
                  Política de Privacidad (Ley N.º 8968)
                </button>{' '}
                y los{' '}
                <button
                  type="button"
                  onClick={() => setLegalModal('terms')}
                  className="font-semibold text-nexa-primary underline hover:text-nexa-glow"
                >
                  Términos y Condiciones
                </button>{' '}
                de NexaFlow Costa Rica.
              </span>
            </label>

            <button
              type="submit"
              disabled={isLoading || !aceptoLegal}
              className="btn-primary w-full py-3"
            >
              {isLoading ? 'Verificando credenciales...' : 'Iniciar sesión'}
              <ArrowRight className="h-4 w-4" />
            </button>

            <div className="text-right">
              <button
                type="button"
                onClick={() => {
                  setRecoveryEmail(correo);
                  setRecoveryStep('request');
                  setRecoveryOpen(true);
                }}
                className="text-xs font-semibold text-nexa-primary hover:text-nexa-glow"
              >
                ¿Olvidaste tu contraseña?
              </button>
            </div>
          </form>

          {/* Entorno de Pruebas (solo disponible en desarrollo; excluido del bundle de producción) */}
          {import.meta.env.DEV && (
            <div className="rounded-xl border border-indigo-200 bg-nexa-soft p-3.5">
              <p className="mb-2.5 flex items-center gap-1.5 text-[11px] font-bold text-nexa-deep">
                <Sparkles className="h-3.5 w-3.5 text-nexa-primary" />
                Entorno de Pruebas (DEV) — Precargar correo:
              </p>
              <div className="grid grid-cols-3 gap-2">
                <button
                  type="button"
                  onClick={() =>
                    autofillDemoAccount('candidato', 'laura.solis@correo.cr', 'Candidato (Laura Solís)')
                  }
                  className="flex flex-col items-center rounded-lg border border-indigo-200 bg-white px-2 py-2 text-center transition-colors hover:border-nexa-primary hover:bg-indigo-50"
                >
                  <span className="text-[11px] font-bold text-nexa-primary">Candidato</span>
                  <span className="text-[10px] text-slate-500">Laura Solís</span>
                </button>

                <button
                  type="button"
                  onClick={() =>
                    autofillDemoAccount(
                      'reclutador-admin',
                      'c.rivera@nexaflow-cr.app',
                      'Reclutador (Carlos Rivera)'
                    )
                  }
                  className="flex flex-col items-center rounded-lg border border-indigo-200 bg-white px-2 py-2 text-center transition-colors hover:border-nexa-primary hover:bg-indigo-50"
                >
                  <span className="text-[11px] font-bold text-nexa-primary">Reclutador</span>
                  <span className="text-[10px] text-slate-500">Carlos Rivera</span>
                </button>

                <button
                  type="button"
                  onClick={() =>
                    autofillDemoAccount(
                      'reclutador-admin',
                      'v.jimenez@nexaflow-cr.app',
                      'Admin (Valeria Jiménez)'
                    )
                  }
                  className="flex flex-col items-center rounded-lg border border-indigo-200 bg-white px-2 py-2 text-center transition-colors hover:border-nexa-primary hover:bg-indigo-50"
                >
                  <span className="text-[11px] font-bold text-nexa-primary">Admin</span>
                  <span className="text-[10px] text-slate-500">Valeria Jiménez</span>
                </button>
              </div>

              {loadedProfileLabel && (
                <p className="mt-2.5 flex items-center gap-1.5 rounded-lg bg-white/80 px-2.5 py-1.5 text-[11px] font-semibold text-nexa-deep">
                  <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-emerald-600" />
                  <span>
                    Correo precargado: <strong>{loadedProfileLabel}</strong>. Ingresa tu contraseña y presiona &quot;Iniciar sesión&quot;.
                  </span>
                </p>
              )}
            </div>
          )}

          <p className="text-center text-xs text-slate-500">
            ¿Aún no tienes cuenta de candidato?{' '}
            <Link to="/registro" className="font-bold text-nexa-primary hover:text-nexa-glow">
              Regístrate aquí
            </Link>
          </p>
        </div>
      </div>

      <LegalModal
        isOpen={legalModal !== null}
        initialTab={legalModal || 'privacy'}
        onClose={() => setLegalModal(null)}
      />

      {recoveryOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4 backdrop-blur-sm">
          <div className="w-full max-w-md rounded-2xl border border-indigo-100 bg-white p-6 shadow-2xl">
            <div className="mb-4 flex items-center justify-between">
              <div className="flex items-center gap-2 text-nexa-deep">
                <KeyRound className="h-5 w-5 text-nexa-primary" />
                <h3 className="text-base font-extrabold">Recuperar contraseña</h3>
              </div>
              <button
                type="button"
                onClick={() => setRecoveryOpen(false)}
                className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-600"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {recoveryStep === 'request' ? (
              <form onSubmit={handleRequestReset} className="space-y-4">
                <p className="text-xs text-slate-600">
                  Ingresa tu correo registrado. Te enviaremos un enlace seguro con vigencia de 30 minutos.
                </p>
                <input
                  type="email"
                  required
                  value={recoveryEmail}
                  onChange={(e) => setRecoveryEmail(e.target.value)}
                  placeholder="tu.correo@ejemplo.cr"
                  className="input-field"
                />
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => setRecoveryStep('reset')}
                    className="btn-secondary flex-1 text-xs"
                  >
                    Ya tengo código
                  </button>
                  <button
                    type="submit"
                    disabled={recoveryLoading}
                    className="btn-primary flex-1 text-xs"
                  >
                    {recoveryLoading ? 'Enviando...' : 'Enviar enlace'}
                  </button>
                </div>
              </form>
            ) : (
              <form onSubmit={handleConfirmReset} className="space-y-3">
                <p className="text-xs text-slate-600">
                  Ingresa el código recibido por correo y define tu nueva contraseña (mínimo 8 caracteres).
                </p>
                <input
                  type="text"
                  required
                  value={resetToken}
                  onChange={(e) => setResetToken(e.target.value)}
                  placeholder="Código de recuperación"
                  className="input-field font-mono text-xs"
                />
                <input
                  type="password"
                  required
                  minLength={8}
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  placeholder="Nueva contraseña (mín. 8 caracteres)"
                  className="input-field"
                />
                <button
                  type="submit"
                  disabled={recoveryLoading}
                  className="btn-primary w-full text-xs"
                >
                  {recoveryLoading ? 'Actualizando...' : 'Restablecer contraseña'}
                </button>
              </form>
            )}
          </div>
        </div>
      )}
    </div>
  );
};

export default LoginPage;
