import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { UserCheck, Building2, Lock, Mail, ShieldCheck, ArrowRight, Sparkles, CheckCircle2 } from 'lucide-react';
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
  const [legalModal, setLegalModal] = useState<LegalTabType | null>(null);
  const [loadedProfileLabel, setLoadedProfileLabel] = useState<string | null>(null);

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
            Plataforma inteligente de atracción y selección de talento con 8 agentes de IA,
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
          </form>

          {/* Entorno de Pruebas — Autocompletar credenciales reales del seed */}
          <div className="rounded-xl border border-indigo-200 bg-nexa-soft p-3.5">
            <p className="mb-2.5 flex items-center gap-1.5 text-[11px] font-bold text-nexa-deep">
              <Sparkles className="h-3.5 w-3.5 text-nexa-primary" />
              Entorno de Pruebas — Autocompletar credenciales:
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
                  Perfil listo: <strong>{loadedProfileLabel}</strong>. Presiona &quot;Iniciar sesión&quot;.
                </span>
              </p>
            )}
          </div>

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
    </div>
  );
};

export default LoginPage;
