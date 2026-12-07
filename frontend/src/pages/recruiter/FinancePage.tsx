import React, { useEffect, useState } from 'react';
import {
  RefreshCw,
  Search,
  Landmark,
  CheckCircle2,
  AlertCircle,
  Tag,
  FileBadge2,
  Building2,
} from 'lucide-react';
import haciendaApi, {
  HaciendaCabysResponse,
  HaciendaContribuyente,
  HaciendaExoneracion,
  HaciendaTipoCambio,
} from '../../api/haciendaApi';
import { useToast } from '../../context/ToastContext';
import LoadingSpinner from '../../components/LoadingSpinner';

type HaciendaTab = 'contribuyente' | 'cabys' | 'exoneracion';

const getApiErrorMessage = (err: unknown, fallback: string) => {
  const apiErr = err as { response?: { data?: { error?: { message?: string } } } };
  return apiErr?.response?.data?.error?.message || fallback;
};

const FinancePage: React.FC = () => {
  const toast = useToast();

  // 1. Tipo de cambio USD/CRC (Hacienda / BCCR)
  const [tc, setTc] = useState<HaciendaTipoCambio | null>(null);
  const [loadingTc, setLoadingTc] = useState(false);

  // Pestaña activa de consultas Hacienda
  const [activeTab, setActiveTab] = useState<HaciendaTab>('contribuyente');

  // 2. Contribuyente / Cédula
  const [cedula, setCedula] = useState('');
  const [contribuyente, setContribuyente] = useState<HaciendaContribuyente | null>(null);
  const [loadingContribuyente, setLoadingContribuyente] = useState(false);

  // 3. Códigos CABYS
  const [cabysMode, setCabysMode] = useState<'q' | 'codigo'>('q');
  const [cabysInput, setCabysInput] = useState('');
  const [cabysRes, setCabysRes] = useState<HaciendaCabysResponse | null>(null);
  const [loadingCabys, setLoadingCabys] = useState(false);

  // 4. Exoneraciones
  const [autorizacion, setAutorizacion] = useState('');
  const [exoneracion, setExoneracion] = useState<HaciendaExoneracion | null>(null);
  const [loadingExoneracion, setLoadingExoneracion] = useState(false);

  const fetchTipoCambio = async () => {
    setLoadingTc(true);
    try {
      const data = await haciendaApi.obtenerTipoCambio();
      setTc(data);
    } catch {
      setTc({
        monedaOrigen: 'USD',
        monedaDestino: 'CRC',
        compra: 509.45,
        venta: 517.8,
        fuente: 'respaldo local',
        advertencia: 'Inicia sesión con el backend activo para consultar api.hacienda.go.cr en vivo.',
      });
    } finally {
      setLoadingTc(false);
    }
  };

  useEffect(() => {
    fetchTipoCambio();
  }, []);

  const handleConsultarContribuyente = async (e: React.FormEvent) => {
    e.preventDefault();
    const clean = cedula.replace(/\D/g, '');
    if (clean.length < 9 || clean.length > 12) {
      toast.warning('Cédula inválida', 'Ingresa entre 9 y 12 dígitos (cédula física, jurídica o DIMEX).');
      return;
    }

    setLoadingContribuyente(true);
    setContribuyente(null);
    try {
      const data = await haciendaApi.consultarContribuyente(clean);
      setContribuyente(data);
      toast.success('Contribuyente encontrado', data.nombre || clean);
    } catch (err) {
      toast.error(
        'Error consultando Hacienda',
        getApiErrorMessage(err, 'No fue posible consultar el contribuyente.')
      );
    } finally {
      setLoadingContribuyente(false);
    }
  };

  const handleBuscarCabys = async (e: React.FormEvent) => {
    e.preventDefault();
    const val = cabysInput.trim();
    if (cabysMode === 'q' && val.length < 2) {
      toast.warning('Búsqueda muy corta', 'Ingresa al menos 2 caracteres (ej. software, consultoría).');
      return;
    }
    if (cabysMode === 'codigo' && val.replace(/\D/g, '').length !== 13) {
      toast.warning('Código CABYS inválido', 'Un código CABYS exacto debe tener 13 dígitos.');
      return;
    }

    setLoadingCabys(true);
    setCabysRes(null);
    try {
      const data = await haciendaApi.buscarCabys(
        cabysMode === 'codigo' ? { codigo: val } : { q: val }
      );
      setCabysRes(data);
      toast.success('Búsqueda CABYS completada', `${data.cantidad} resultado(s) encontrados.`);
    } catch (err) {
      toast.error(
        'Error consultando CABYS',
        getApiErrorMessage(err, 'No fue posible consultar los códigos CABYS.')
      );
    } finally {
      setLoadingCabys(false);
    }
  };

  const handleConsultarExoneracion = async (e: React.FormEvent) => {
    e.preventDefault();
    if (autorizacion.trim().length < 4) {
      toast.warning('Número inválido', 'Ingresa el número de autorización de exoneración.');
      return;
    }

    setLoadingExoneracion(true);
    setExoneracion(null);
    try {
      const data = await haciendaApi.consultarExoneracion(autorizacion);
      setExoneracion(data);
      toast.success('Exoneración encontrada', `Porcentaje: ${data.porcentajeExoneracion}%`);
    } catch (err) {
      toast.error(
        'Exoneración no encontrada',
        getApiErrorMessage(err, 'No se pudo consultar la exoneración en Hacienda.')
      );
    } finally {
      setLoadingExoneracion(false);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-extrabold text-nexa-slate">
          Finanzas e Integración Ministerio de Hacienda CR
        </h1>
        <p className="text-sm text-slate-500">
          Consultas públicas gratuitas de tipo de cambio USD/CRC, contribuyentes, códigos CABYS y
          exoneraciones.
        </p>
      </div>

      {/* 1. Tarjeta de Tipo de Cambio USD/CRC */}
      <div className="card-nexa space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Landmark className="h-5 w-5 text-nexa-primary" />
            <h2 className="text-base font-bold text-nexa-slate">
              Tipo de Cambio del Dólar (USD → CRC)
            </h2>
          </div>
          <button
            type="button"
            disabled={loadingTc}
            onClick={fetchTipoCambio}
            className="btn-secondary text-xs"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${loadingTc ? 'animate-spin' : ''}`} />
            Actualizar en vivo
          </button>
        </div>

        {loadingTc && <LoadingSpinner label="Consultando tipo de cambio en Hacienda CR..." />}

        {tc && (
          <>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
              <div className="rounded-xl bg-nexa-soft p-4">
                <p className="text-xs font-semibold uppercase text-nexa-deep">Compra</p>
                <p className="mt-1 text-2xl font-extrabold text-nexa-primary">
                  ₡{tc.compra.toFixed(2)}
                </p>
              </div>
              <div className="rounded-xl bg-nexa-soft p-4">
                <p className="text-xs font-semibold uppercase text-nexa-deep">Venta</p>
                <p className="mt-1 text-2xl font-extrabold text-nexa-primary">
                  ₡{tc.venta.toFixed(2)}
                </p>
              </div>
              <div className="rounded-xl border border-indigo-100 bg-white p-4">
                <p className="text-xs font-semibold uppercase text-slate-500">Fuente</p>
                <p className="mt-1 text-sm font-bold text-nexa-slate">{tc.fuente}</p>
                <p className="text-xs text-slate-500">
                  {tc.fechaVenta || tc.fechaCacheDb || 'Actualizado hoy'}
                </p>
              </div>
            </div>
            {tc.advertencia && (
              <p className="rounded-lg bg-amber-50 px-3 py-2 text-xs text-amber-800">
                {tc.advertencia}
              </p>
            )}
          </>
        )}
      </div>

      {/* Selector de pestañas para Contribuyentes / CABYS / Exoneraciones */}
      <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-3">
        <button
          type="button"
          onClick={() => setActiveTab('contribuyente')}
          className={`flex items-center gap-2.5 rounded-xl border-2 p-3.5 text-left text-xs font-bold transition-colors ${
            activeTab === 'contribuyente'
              ? 'border-nexa-primary bg-nexa-soft text-nexa-primary'
              : 'border-slate-200 bg-white text-slate-600 hover:border-indigo-200'
          }`}
        >
          <Building2 className="h-4 w-4 shrink-0" /> Contribuyentes y Cédulas
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('cabys')}
          className={`flex items-center gap-2.5 rounded-xl border-2 p-3.5 text-left text-xs font-bold transition-colors ${
            activeTab === 'cabys'
              ? 'border-nexa-primary bg-nexa-soft text-nexa-primary'
              : 'border-slate-200 bg-white text-slate-600 hover:border-indigo-200'
          }`}
        >
          <Tag className="h-4 w-4 shrink-0" /> Buscador de Códigos CABYS
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('exoneracion')}
          className={`flex items-center gap-2.5 rounded-xl border-2 p-3.5 text-left text-xs font-bold transition-colors ${
            activeTab === 'exoneracion'
              ? 'border-nexa-primary bg-nexa-soft text-nexa-primary'
              : 'border-slate-200 bg-white text-slate-600 hover:border-indigo-200'
          }`}
        >
          <FileBadge2 className="h-4 w-4 shrink-0" /> Consulta de Exoneraciones
        </button>
      </div>

      {/* 2. Pestaña: Contribuyentes / Cédulas */}
      {activeTab === 'contribuyente' && (
        <div className="card-nexa space-y-4">
          <div>
            <h2 className="text-base font-bold text-nexa-slate">
              Consulta de Contribuyentes / Cédulas
            </h2>
            <p className="text-xs text-slate-500">
              Obtiene nombre completo, tipo de identificación, régimen, estado tributario y
              actividades económicas.
            </p>
          </div>

          <form onSubmit={handleConsultarContribuyente} className="flex flex-col gap-2 sm:flex-row">
            <input
              type="text"
              value={cedula}
              onChange={(e) => setCedula(e.target.value)}
              placeholder="Ej. 3101123456 (cédula jurídica, física o DIMEX)"
              className="input-field"
            />
            <button
              type="submit"
              disabled={loadingContribuyente}
              className="btn-primary shrink-0"
            >
              <Search className="h-4 w-4" /> Consultar Cédula
            </button>
          </form>

          {loadingContribuyente && <LoadingSpinner label="Consultando contribuyente en Hacienda..." />}

          {contribuyente && (
            <div className="space-y-3 rounded-xl border border-indigo-100 bg-slate-50 p-4 text-sm">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <p className="font-extrabold text-nexa-slate">
                    {contribuyente.nombre || 'Contribuyente registrado'}
                  </p>
                  <p className="text-xs text-slate-500">
                    ID: {contribuyente.identificacion} · Tipo:{' '}
                    {contribuyente.tipoIdentificacion || 'N/D'} · Régimen:{' '}
                    {typeof contribuyente.regimen === 'object' && contribuyente.regimen
                      ? contribuyente.regimen.descripcion || contribuyente.regimen.codigo
                      : contribuyente.regimen || 'N/D'}
                  </p>
                </div>
                <span
                  className={`inline-flex items-center gap-1 rounded-full px-3 py-1 text-xs font-bold ${
                    contribuyente.alDiaTributariamente
                      ? 'bg-emerald-100 text-emerald-700'
                      : 'bg-rose-100 text-rose-700'
                  }`}
                >
                  {contribuyente.alDiaTributariamente ? (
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

              {contribuyente.actividadesEconomicas.length > 0 && (
                <div className="border-t border-slate-200 pt-3">
                  <p className="mb-1.5 text-xs font-bold uppercase text-slate-500">
                    Actividades Económicas ({contribuyente.actividadesEconomicas.length})
                  </p>
                  <ul className="space-y-1 text-xs text-slate-700">
                    {contribuyente.actividadesEconomicas.map((act) => (
                      <li key={act.codigo} className="rounded-lg bg-white px-3 py-1.5">
                        <span className="font-mono font-bold text-nexa-primary">{act.codigo}</span>{' '}
                        — {act.descripcion}
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </div>
          )}
        </div>
      )}

      {/* 3. Pestaña: Códigos CABYS */}
      {activeTab === 'cabys' && (
        <div className="card-nexa space-y-4">
          <div>
            <h2 className="text-base font-bold text-nexa-slate">
              Búsqueda de Códigos CABYS y Tarifa de IVA
            </h2>
            <p className="text-xs text-slate-500">
              Busca bienes o servicios por palabra clave o por su código exacto de 13 dígitos.
            </p>
          </div>

          <form onSubmit={handleBuscarCabys} className="flex flex-col gap-2 sm:flex-row">
            <select
              value={cabysMode}
              onChange={(e) => setCabysMode(e.target.value as 'q' | 'codigo')}
              className="input-field sm:w-48"
            >
              <option value="q">Por descripción</option>
              <option value="codigo">Por código (13 dígitos)</option>
            </select>
            <input
              type="text"
              value={cabysInput}
              onChange={(e) => setCabysInput(e.target.value)}
              placeholder={
                cabysMode === 'q'
                  ? 'Ej. desarrollo de software, reclutamiento...'
                  : 'Ej. 8314100000000'
              }
              className="input-field"
            />
            <button type="submit" disabled={loadingCabys} className="btn-primary shrink-0">
              <Search className="h-4 w-4" /> Buscar CABYS
            </button>
          </form>

          {loadingCabys && <LoadingSpinner label="Buscando catálogo CABYS en Hacienda..." />}

          {cabysRes && (
            <div className="space-y-2">
              <p className="text-xs font-semibold text-slate-500">
                Mostrando {cabysRes.cantidad} de {cabysRes.total} resultados:
              </p>
              <div className="max-h-80 space-y-2 overflow-y-auto">
                {cabysRes.items.map((item) => (
                  <div
                    key={item.codigo}
                    className="flex flex-col justify-between gap-2 rounded-xl border border-indigo-100 bg-slate-50 p-3 sm:flex-row sm:items-center"
                  >
                    <div>
                      <p className="font-mono text-xs font-bold text-nexa-primary">{item.codigo}</p>
                      <p className="text-xs font-medium text-nexa-slate">{item.descripcion}</p>
                    </div>
                    <span className="self-start rounded-full bg-nexa-soft px-3 py-1 text-xs font-extrabold text-nexa-deep sm:self-center">
                      IVA {item.tarifaIva}%
                    </span>
                  </div>
                ))}
                {cabysRes.items.length === 0 && (
                  <p className="text-xs text-slate-500">No se encontraron códigos CABYS.</p>
                )}
              </div>
            </div>
          )}
        </div>
      )}

      {/* 4. Pestaña: Exoneraciones */}
      {activeTab === 'exoneracion' && (
        <div className="card-nexa space-y-4">
          <div>
            <h2 className="text-base font-bold text-nexa-slate">
              Consulta de Exoneraciones Tributarias
            </h2>
            <p className="text-xs text-slate-500">
              Verifica vigencia, porcentaje exonerado e institución emisora mediante el número de
              autorización.
            </p>
          </div>

          <form onSubmit={handleConsultarExoneracion} className="flex flex-col gap-2 sm:flex-row">
            <input
              type="text"
              value={autorizacion}
              onChange={(e) => setAutorizacion(e.target.value)}
              placeholder="Ej. AL-00012345-24"
              className="input-field"
            />
            <button type="submit" disabled={loadingExoneracion} className="btn-primary shrink-0">
              <Search className="h-4 w-4" /> Consultar Exoneración
            </button>
          </form>

          {loadingExoneracion && <LoadingSpinner label="Consultando exoneración en Hacienda..." />}

          {exoneracion && (
            <div className="grid grid-cols-1 gap-3 rounded-xl border border-indigo-100 bg-slate-50 p-4 text-xs sm:grid-cols-2">
              <div>
                <p className="font-bold text-slate-500">Documento</p>
                <p className="font-mono font-bold text-nexa-slate">{exoneracion.numeroDocumento}</p>
              </div>
              <div>
                <p className="font-bold text-slate-500">Porcentaje Exonerado</p>
                <p className="text-base font-extrabold text-nexa-primary">
                  {exoneracion.porcentajeExoneracion}%
                </p>
              </div>
              <div>
                <p className="font-bold text-slate-500">Institución</p>
                <p className="text-nexa-slate">{exoneracion.nombreInstitucion || 'N/D'}</p>
              </div>
              <div>
                <p className="font-bold text-slate-500">Vigencia</p>
                <p className="text-nexa-slate">
                  {exoneracion.fechaEmision || 'N/D'} → {exoneracion.fechaVencimiento || 'N/D'}
                </p>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
};

export default FinancePage;
