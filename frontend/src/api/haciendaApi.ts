import axiosClient from './axiosClient';

export interface HaciendaActividadEconomica {
  estado?: string;
  tipo?: string;
  codigo: string;
  descripcion: string;
}

export interface HaciendaContribuyente {
  identificacion: string;
  nombre: string | null;
  tipoIdentificacion: string | null;
  regimen: { codigo?: string; descripcion?: string } | string | null;
  situacion: {
    estado: string;
    moroso: boolean;
    omiso: boolean;
    administracionTributaria: string | null;
  };
  actividadesEconomicas: HaciendaActividadEconomica[];
  alDiaTributariamente: boolean;
  fuente: string;
}

export interface CabysItem {
  codigo: string;
  descripcion: string;
  tarifaIva: number;
  categorias: string[];
}

export interface HaciendaCabysResponse {
  criterio: { q?: string; codigo?: string };
  total: number;
  cantidad: number;
  items: CabysItem[];
  fuente: string;
}

export interface HaciendaExoneracion {
  numeroDocumento: string;
  identificacion: string | null;
  porcentajeExoneracion: number;
  fechaEmision: string | null;
  fechaVencimiento: string | null;
  vigente: boolean | null;
  tipoDocumento: { codigo?: string; descripcion?: string } | string | null;
  nombreInstitucion: string | null;
  poseeCabys: boolean;
  cabys: string[];
  fuente: string;
}

export interface HaciendaTipoCambio {
  monedaOrigen: string;
  monedaDestino: string;
  compra: number;
  venta: number;
  fechaCompra?: string | null;
  fechaVenta?: string | null;
  fechaCacheDb?: string | null;
  fuente: string;
  advertencia?: string;
}

/**
 * Cliente reutilizable para consumir la API pública del Ministerio de Hacienda CR
 * a través del backend de NexaFlow (/api/hacienda/*).
 */
export const haciendaApi = {
  async consultarContribuyente(cedula: string): Promise<HaciendaContribuyente> {
    const clean = cedula.replace(/\D/g, '');
    const { data } = await axiosClient.get(`/hacienda/contribuyente/${clean}`);
    return data.data;
  },

  async buscarCabys(params: { q?: string; codigo?: string }): Promise<HaciendaCabysResponse> {
    const { data } = await axiosClient.get('/hacienda/cabys', { params });
    return data.data;
  },

  async consultarExoneracion(autorizacion: string): Promise<HaciendaExoneracion> {
    const { data } = await axiosClient.get(
      `/hacienda/exoneracion/${encodeURIComponent(autorizacion.trim())}`
    );
    return data.data;
  },

  async obtenerTipoCambio(): Promise<HaciendaTipoCambio> {
    const { data } = await axiosClient.get('/hacienda/tipo-cambio');
    return data.data;
  },
};

export default haciendaApi;
