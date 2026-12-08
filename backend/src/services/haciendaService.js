const axios = require('axios');
const env = require('../config/env');
const jobModel = require('../models/jobModel');
const { AppError } = require('../middlewares/errorHandler');

const HACIENDA_BASE_URL = 'https://api.hacienda.go.cr';

const haciendaHttp = axios.create({
  baseURL: HACIENDA_BASE_URL,
  timeout: 8000,
  headers: {
    Accept: 'application/json',
  },
});

const haciendaService = {
  /**
   * 1. Consulta de contribuyentes / cédulas físicas, jurídicas o DIMEX.
   * Endpoint público gratuito: GET https://api.hacienda.go.cr/fe/ae?identificacion={cedula}
   */
  async consultarContribuyente(cedula) {
    const cleanId = String(cedula || '').replace(/\D/g, '');
    if (cleanId.length < 9 || cleanId.length > 12) {
      throw new AppError(
        'La cédula o identificación debe tener entre 9 y 12 dígitos.',
        400,
        'INVALID_TAX_ID'
      );
    }

    try {
      const { data } = await haciendaHttp.get('/fe/ae', {
        params: { identificacion: cleanId },
      });

      const situacion = data?.situacion || {};
      const moroso = String(situacion.moroso || '').toUpperCase() === 'SI';
      const omiso = String(situacion.omiso || '').toUpperCase() === 'SI';

      return {
        identificacion: cleanId,
        nombre: data?.nombre || null,
        tipoIdentificacion: data?.tipoIdentificacion || null,
        regimen: data?.regimen || null,
        situacion: {
          estado: situacion.estado || 'DESCONOCIDO',
          moroso,
          omiso,
          administracionTributaria: situacion.administracionTributaria || null,
        },
        actividadesEconomicas: Array.isArray(data?.actividades) ? data.actividades : [],
        alDiaTributariamente: !moroso && !omiso,
        fuente: 'Ministerio de Hacienda CR',
      };
    } catch (error) {
      if (error.response?.status === 404) {
        throw new AppError(
          `No se encontró el contribuyente con identificación ${cleanId} en Hacienda.`,
          404,
          'HACIENDA_TAXPAYER_NOT_FOUND'
        );
      }
      throw new AppError(
        `Error al consultar contribuyente en Hacienda: ${error.message}`,
        502,
        'HACIENDA_API_ERROR'
      );
    }
  },

  /**
   * 2. Búsqueda de códigos CABYS por texto libre (`q`) o código exacto (`codigo`).
   * Endpoints públicos gratuitos:
   *  - GET https://api.hacienda.go.cr/fe/cabys?q={busqueda}
   *  - GET https://api.hacienda.go.cr/fe/cabys?codigo={codigo}
   */
  async buscarCabys({ q, codigo } = {}) {
    const cleanCodigo = codigo ? String(codigo).replace(/\D/g, '') : '';
    const cleanQuery = q ? String(q).trim() : '';

    if (!cleanCodigo && cleanQuery.length < 2) {
      throw new AppError(
        'Debe proporcionar un parámetro "q" (mínimo 2 caracteres) o un "codigo" CABYS.',
        400,
        'INVALID_CABYS_QUERY'
      );
    }

    if (cleanCodigo && cleanCodigo.length !== 13) {
      throw new AppError(
        'El código CABYS exacto debe contener exactamente 13 dígitos.',
        400,
        'INVALID_CABYS_CODE'
      );
    }

    try {
      const params = cleanCodigo ? { codigo: cleanCodigo } : { q: cleanQuery };
      const { data } = await haciendaHttp.get('/fe/cabys', { params });

      // La API devuelve un array cuando es por código exacto y { total, cantidad, cabys } cuando es por `q`
      const rawList = Array.isArray(data)
        ? data
        : Array.isArray(data?.cabys)
          ? data.cabys
          : [];

      const items = rawList.map((item) => ({
        codigo: item.codigo,
        descripcion: item.descripcion,
        tarifaIva: Number(item.impuesto ?? 0),
        categorias: Array.isArray(item.categorias) ? item.categorias : [],
      }));

      return {
        criterio: cleanCodigo ? { codigo: cleanCodigo } : { q: cleanQuery },
        total: Array.isArray(data) ? items.length : Number(data?.total ?? items.length),
        cantidad: items.length,
        items,
        fuente: 'Ministerio de Hacienda CR (CABYS)',
      };
    } catch (error) {
      if (error.response?.status === 404) {
        return {
          criterio: cleanCodigo ? { codigo: cleanCodigo } : { q: cleanQuery },
          total: 0,
          cantidad: 0,
          items: [],
          fuente: 'Ministerio de Hacienda CR (CABYS)',
        };
      }
      throw new AppError(
        `Error al consultar códigos CABYS en Hacienda: ${error.message}`,
        502,
        'HACIENDA_CABYS_ERROR'
      );
    }
  },

  /**
   * 3. Consulta de exoneraciones por número de autorización.
   * Endpoint público gratuito: GET https://api.hacienda.go.cr/fe/ex?autorizacion={numero_autorizacion}
   */
  async consultarExoneracion(numeroAutorizacion) {
    const cleanAuth = String(numeroAutorizacion || '').trim();
    if (cleanAuth.length < 4) {
      throw new AppError(
        'Debe indicar un número de autorización de exoneración válido.',
        400,
        'INVALID_EXONERATION_NUMBER'
      );
    }

    try {
      const { data } = await haciendaHttp.get('/fe/ex', {
        params: { autorizacion: cleanAuth },
      });

      const now = Date.now();
      const vencimiento = data?.fechaVencimiento ? new Date(data.fechaVencimiento).getTime() : null;
      const vigente = vencimiento ? vencimiento >= now : null;

      return {
        numeroDocumento: data?.numeroDocumento || cleanAuth,
        identificacion: data?.identificacion || null,
        porcentajeExoneracion: Number(data?.porcentajeExoneracion ?? 0),
        fechaEmision: data?.fechaEmision || null,
        fechaVencimiento: data?.fechaVencimiento || null,
        vigente,
        tipoDocumento: data?.tipoDocumento || null,
        nombreInstitucion: data?.nombreInstitucion || null,
        poseeCabys: Boolean(data?.poseeCabys),
        cabys: Array.isArray(data?.cabys) ? data.cabys : [],
        fuente: 'Ministerio de Hacienda CR (Exoneraciones)',
      };
    } catch (error) {
      if (error.response?.status === 400) {
        throw new AppError(
          `Formato de autorización de exoneración inválido ("${cleanAuth}"). Usa un código de exoneración de Hacienda CR (ej. AL-00019291-19). Para consultar una cédula, usa la pestaña "Contribuyente / Cédula".`,
          400,
          'INVALID_EXONERATION_FORMAT'
        );
      }
      if (error.response?.status === 404) {
        throw new AppError(
          `No se encontró ninguna exoneración con la autorización "${cleanAuth}".`,
          404,
          'HACIENDA_EXONERATION_NOT_FOUND'
        );
      }
      throw new AppError(
        `Error al consultar exoneración en Hacienda: ${error.message}`,
        502,
        'HACIENDA_EXONERATION_ERROR'
      );
    }
  },

  /**
   * 4. Consulta gratuita del tipo de cambio del dólar (compra y venta).
   * Endpoint público gratuito: GET https://api.hacienda.go.cr/indicadores/tc/dolar
   * Persiste automáticamente en MySQL `tipo_cambio_bccr` y utiliza `cache_db` si falla.
   */
  async obtenerTipoCambioDolar() {
    try {
      const { data } = await haciendaHttp.get('/indicadores/tc/dolar', { timeout: 5000 });
      const compra = Number(data?.compra?.valor);
      const venta = Number(data?.venta?.valor);

      if (!compra || !venta || Number.isNaN(compra) || Number.isNaN(venta)) {
        throw new Error('Respuesta de tipo de cambio de Hacienda incompleta.');
      }

      try {
        await jobModel.recordBccrRate({ compra, venta });
      } catch (_) {
        // No bloquear si falla el guardado en caché
      }

      return {
        monedaOrigen: 'USD',
        monedaDestino: 'CRC',
        compra: Number(compra.toFixed(2)),
        venta: Number(venta.toFixed(2)),
        fechaCompra: data?.compra?.fecha || null,
        fechaVenta: data?.venta?.fecha || null,
        fuente: 'Ministerio de Hacienda CR (BCCR)',
      };
    } catch (error) {
      try {
        const cached = await jobModel.getLatestBccrRate();
        if (cached && Number(cached.compra) > 0 && Number(cached.venta) > 0) {
          return {
            monedaOrigen: 'USD',
            monedaDestino: 'CRC',
            compra: Number(cached.compra),
            venta: Number(cached.venta),
            fechaCacheDb: cached.fecha_consulta,
            fuente: 'cache_db',
            advertencia: `No se pudo contactar api.hacienda.go.cr (${error.message}). Usando último valor en MySQL.`,
          };
        }
      } catch (_) {
        // Continuar a fallback .env
      }

      return {
        monedaOrigen: 'USD',
        monedaDestino: 'CRC',
        compra: env.bccr.fallbackCompra,
        venta: env.bccr.fallbackVenta,
        fuente: 'fallback',
        advertencia: `No se pudo contactar api.hacienda.go.cr (${error.message}). Usando valores de respaldo.`,
      };
    }
  },
};

module.exports = haciendaService;
