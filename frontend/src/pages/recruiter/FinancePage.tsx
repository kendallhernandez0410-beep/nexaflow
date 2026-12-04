import React, { useEffect, useState } from 'react';
import { RefreshCw, Search, Landmark, CheckCircle2, AlertCircle } from 'lucide-react';
import axiosClient from '../../api/axiosClient';
import { useToast } from '../../context/ToastContext';
import LoadingSpinner from '../../components/LoadingSpinner';

interface BccrRate {
  fecha: string;
  compra: number;
  venta: number;
  fuente: string;
  advertencia?: string;
}

interface HaciendaResult {
  identificacion: string;
  nombre: string | null;
  tipoIdentificacion: string | null;
  alDiaTributariamente: boolean;
  situacion: {
    estado: string;
    moroso: boolean;
    omiso: boolean;
    administracionTributaria: string | null;
  };
}

const FinancePage: React.FC = () => {
  const toast = useToast();

  const [bccr, setBccr] = useState<BccrRate | null>(null);
  const [loadingBccr, setLoadingBccr] = useState(false);

  const [cedula, setCedula] = useState('');
  const [hacienda, setHacienda] = useState<HaciendaResult | null>(null);
  const [loadingHacienda, setLoadingHacienda] = useState(false);

  const fetchBccr = async () => {
    setLoadingBccr(true);
    try {
      const { data } = await axiosClient.get('/external/bccr/exchange-rate');
      setBccr(data.data);
      toast.success('Tipo de cambio actualizado', `Fuente: ${data.data.fuente}`);
    } catch {
      setBccr({
        fecha: new Date().toLocaleDateString('es-CR'),
        compra: 510.0,
        venta: 518.0,
        fuente: 'fallback local',
        advertencia: 'Inicia sesión contra el backend para consultar el endpoint BCCR en vivo.',
      });
    } finally {
      setLoadingBccr(false);
    }
  };

  useEffect(() => {
    fetchBccr();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleValidateHacienda = async (e: React.FormEvent) => {
    e.preventDefault();
    const clean = cedula.replace(/\D/g, '');
    if (clean.length < 9 || clean.length > 12) {
      toast.warning('Formato inválido', 'Ingresa entre 9 y 12 dígitos (cédula física o jurídica).');
      return;
    }

    setLoadingHacienda(true);
    setHacienda(null);
    try {
      const { data } = await axiosClient.get(`/external/hacienda/${clean}`);
      setHacienda(data.data);
      toast.success('Consulta completada', 'Respuesta recibida desde Ministerio de Hacienda CR.');
    } catch (err: unknown) {
      const apiErr = err as { response?: { data?: { error?: { message?: string } } } };
      toast.error(
        'Error consultando Hacienda',
        apiErr?.response?.data?.error?.message ||
          'Verifica que el backend esté activo y tu sesión JWT sea válida.'
      );
    } finally {
      setLoadingHacienda(false);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-extrabold text-nexa-slate">
          Finanzas e Integraciones Costa Rica
        </h1>
        <p className="text-sm text-slate-500">
          Tipo de cambio oficial del BCCR (Compra/Venta CRC/USD) y validador tributario ante el
          Ministerio de Hacienda.
        </p>
      </div>

      {/* BCCR */}
      <div className="card-nexa space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Landmark className="h-5 w-5 text-nexa-primary" />
            <h2 className="text-base font-bold text-nexa-slate">
              Tipo de Cambio BCCR (USD → CRC)
            </h2>
          </div>
          <button
            type="button"
            disabled={loadingBccr}
            onClick={fetchBccr}
            className="btn-secondary text-xs"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${loadingBccr ? 'animate-spin' : ''}`} />
            Actualizar
          </button>
        </div>

        {loadingBccr && <LoadingSpinner label="Consultando Banco Central de Costa Rica..." />}

        {bccr && (
          <>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
              <div className="rounded-xl bg-nexa-soft p-4">
                <p className="text-xs font-semibold uppercase text-nexa-deep">Compra</p>
                <p className="mt-1 text-2xl font-extrabold text-nexa-primary">
                  ₡{bccr.compra.toFixed(2)}
                </p>
              </div>
              <div className="rounded-xl bg-nexa-soft p-4">
                <p className="text-xs font-semibold uppercase text-nexa-deep">Venta</p>
                <p className="mt-1 text-2xl font-extrabold text-nexa-primary">
                  ₡{bccr.venta.toFixed(2)}
                </p>
              </div>
              <div className="rounded-xl border border-indigo-100 bg-white p-4">
                <p className="text-xs font-semibold uppercase text-slate-500">Fuente / Fecha</p>
                <p className="mt-1 text-sm font-bold text-nexa-slate">{bccr.fuente}</p>
                <p className="text-xs text-slate-500">{bccr.fecha}</p>
              </div>
            </div>
            {bccr.advertencia && (
              <p className="rounded-lg bg-amber-50 px-3 py-2 text-xs text-amber-800">
                {bccr.advertencia}
              </p>
            )}
          </>
        )}
      </div>

      {/* Ministerio de Hacienda */}
      <div className="card-nexa space-y-4">
        <div>
          <h2 className="text-base font-bold text-nexa-slate">
            Validador Tributario — Ministerio de Hacienda CR
          </h2>
          <p className="text-xs text-slate-500">
            Consulta el estado de una cédula física o jurídica antes de contratar proveedores o
            empresas cliente.
          </p>
        </div>

        <form onSubmit={handleValidateHacienda} className="flex flex-col gap-2 sm:flex-row">
          <input
            type="text"
            value={cedula}
            onChange={(e) => setCedula(e.target.value)}
            placeholder="Ej. 3101123456 (cédula jurídica o física sin guiones)"
            className="input-field"
          />
          <button type="submit" disabled={loadingHacienda} className="btn-primary shrink-0">
            <Search className="h-4 w-4" /> Consultar Hacienda
          </button>
        </form>

        {loadingHacienda && <LoadingSpinner label="Consultando API del Ministerio de Hacienda..." />}

        {hacienda && (
          <div className="rounded-xl border border-indigo-100 bg-slate-50 p-4 text-sm">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <p className="font-extrabold text-nexa-slate">
                  {hacienda.nombre || 'Contribuyente encontrado'}
                </p>
                <p className="text-xs text-slate-500">
                  Identificación: {hacienda.identificacion} · Estado: {hacienda.situacion.estado}
                </p>
              </div>
              <span
                className={`inline-flex items-center gap-1 rounded-full px-3 py-1 text-xs font-bold ${
                  hacienda.alDiaTributariamente
                    ? 'bg-emerald-100 text-emerald-700'
                    : 'bg-rose-100 text-rose-700'
                }`}
              >
                {hacienda.alDiaTributariamente ? (
                  <>
                    <CheckCircle2 className="h-3.5 w-3.5" /> Al día tributariamente
                  </>
                ) : (
                  <>
                    <AlertCircle className="h-3.5 w-3.5" /> Moroso / Omiso
                  </>
                )}
              </span>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default FinancePage;
