const axios = require('axios');
const env = require('../config/env');
const jobModel = require('../models/jobModel');
const { AppError } = require('../middlewares/errorHandler');

const BCCR_INDICADOR_COMPRA = '317';
const BCCR_INDICADOR_VENTA = '318';
const BCCR_TIMEOUT_MS = 5000;

/**
 * Formatea una fecha a DD/MM/YYYY requerido por el Web Service del BCCR.
 */
const formatBccrDate = (dateInput) => {
  if (typeof dateInput === 'string' && /^\d{2}\/\d{2}\/\d{4}$/.test(dateInput.trim())) {
    return dateInput.trim();
  }
  const date = dateInput ? new Date(dateInput) : new Date();
  const safeDate = Number.isNaN(date.getTime()) ? new Date() : date;
  const dd = String(safeDate.getDate()).padStart(2, '0');
  const mm = String(safeDate.getMonth() + 1).padStart(2, '0');
  const yyyy = safeDate.getFullYear();
  return `${dd}/${mm}/${yyyy}`;
};

/**
 * Extrae el valor numérico de <NUM_VALOR> del XML devuelto por el BCCR.
 */
const parseBccrXmlValue = (xmlPayload) => {
  if (typeof xmlPayload !== 'string') {
    throw new Error('Respuesta XML del BCCR inválida.');
  }

  const normalized = xmlPayload
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&amp;/g, '&');

  const match = normalized.match(/<NUM_VALOR>\s*([0-9]+(?:\.[0-9]+)?)\s*<\/NUM_VALOR>/i);
  if (!match) {
    throw new Error('No se encontró la etiqueta <NUM_VALOR> en la respuesta del BCCR.');
  }

  const value = Number.parseFloat(match[1]);
  if (Number.isNaN(value) || value <= 0) {
    throw new Error('Valor de tipo de cambio inválido en respuesta del BCCR.');
  }

  return Number(value.toFixed(2));
};

const fetchBccrIndicator = async (indicador, fechaBccr) => {
  const response = await axios.get(env.bccr.apiUrl, {
    params: {
      Indicador: indicador,
      FechaInicio: fechaBccr,
      FechaFinal: fechaBccr,
      Nombre: env.bccr.nombre,
      SubNiveles: 'N',
      CorreoElectronico: env.bccr.email,
      Token: env.bccr.token,
    },
    timeout: BCCR_TIMEOUT_MS,
    responseType: 'text',
  });

  return parseBccrXmlValue(response.data);
};

const resolveBccrFallback = async (fechaConsulta, advertencia) => {
  try {
    const cached = await jobModel.getLatestBccrRate();
    if (cached && Number(cached.compra) > 0 && Number(cached.venta) > 0) {
      return {
        monedaOrigen: 'USD',
        monedaDestino: 'CRC',
        fecha: fechaConsulta,
        compra: Number(cached.compra),
        venta: Number(cached.venta),
        fechaCacheDb: cached.fecha_consulta,
        fuente: 'cache_db',
        advertencia,
      };
    }
  } catch (_) {
    // Si MySQL tampoco está disponible, continuar a valores de respaldo .env
  }

  return {
    monedaOrigen: 'USD',
    monedaDestino: 'CRC',
    fecha: fechaConsulta,
    compra: env.bccr.fallbackCompra,
    venta: env.bccr.fallbackVenta,
    fuente: 'fallback',
    advertencia,
  };
};

/**
 * 1. Servicio BCCR resiliente (timeout 5s):
 * - Consulta en vivo al BCCR y persiste en `tipo_cambio_bccr`.
 * - Ante error/timeout, devuelve el último registro válido en MySQL con `fuente: 'cache_db'`.
 */
const obtenerTipoCambioBCCR = async ({ fecha } = {}) => {
  const fechaConsulta = formatBccrDate(fecha);

  if (!env.bccr.email || !env.bccr.token) {
    return resolveBccrFallback(
      fechaConsulta,
      'Credenciales BCCR_EMAIL/BCCR_TOKEN no configuradas; se utiliza respaldo disponible.'
    );
  }

  try {
    const [compra, venta] = await Promise.all([
      fetchBccrIndicator(BCCR_INDICADOR_COMPRA, fechaConsulta),
      fetchBccrIndicator(BCCR_INDICADOR_VENTA, fechaConsulta),
    ]);

    try {
      await jobModel.recordBccrRate({ compra, venta });
    } catch (_) {
      // No interrumpir respuesta si falla el guardado en caché
    }

    return {
      monedaOrigen: 'USD',
      monedaDestino: 'CRC',
      fecha: fechaConsulta,
      compra,
      venta,
      fuente: 'BCCR',
    };
  } catch (error) {
    return resolveBccrFallback(
      fechaConsulta,
      `No fue posible consultar el BCCR (${error.message}). Se devolvió tipo de cambio de respaldo.`
    );
  }
};

/**
 * 2. Servicio Ministerio de Hacienda de Costa Rica:
 * Consulta el estado tributario de una cédula física o jurídica.
 */
const getHaciendaTaxStatus = async (identificacion) => {
  const cleanId = String(identificacion || '').replace(/\D/g, '');

  if (cleanId.length < 9 || cleanId.length > 12) {
    throw new AppError(
      'La identificación debe contener entre 9 y 12 dígitos (cédula física, jurídica o DIMEX).',
      400,
      'INVALID_TAX_ID'
    );
  }

  try {
    const response = await axios.get(env.hacienda.apiUrl, {
      params: { identificacion: cleanId },
      timeout: 8000,
      headers: {
        Accept: 'application/json',
      },
    });

    const data = response.data || {};
    const situacion = data.situacion || {};
    const moroso = String(situacion.moroso || '').toUpperCase() === 'SI';
    const omiso = String(situacion.omiso || '').toUpperCase() === 'SI';

    return {
      identificacion: cleanId,
      nombre: data.nombre || null,
      tipoIdentificacion: data.tipoIdentificacion || null,
      regimen: data.regimen || null,
      situacion: {
        estado: situacion.estado || 'DESCONOCIDO',
        moroso,
        omiso,
        administracionTributaria: situacion.administracionTributaria || null,
      },
      actividadesEconomicas: Array.isArray(data.actividades) ? data.actividades : [],
      alDiaTributariamente: !moroso && !omiso,
      fuente: 'Ministerio de Hacienda CR',
    };
  } catch (error) {
    if (error.response && error.response.status === 404) {
      throw new AppError(
        `No se encontró información tributaria para la identificación ${cleanId} en el Ministerio de Hacienda.`,
        404,
        'HACIENDA_TAXPAYER_NOT_FOUND'
      );
    }

    throw new AppError(
      `Error al consultar la API del Ministerio de Hacienda: ${error.message}`,
      502,
      'HACIENDA_API_ERROR'
    );
  }
};

const N8N_EVENT_PATHS = {
  cv_processing: () => env.n8n.cvProcessingPath,
  kanban_update: () => env.n8n.kanbanUpdatePath,
  daily_sync: () => env.n8n.dailySyncPath,
};

const triggerN8nEvent = async (evento, payload = {}) => {
  const pathResolver = N8N_EVENT_PATHS[evento];
  if (!pathResolver) {
    throw new AppError(
      `Evento n8n no soportado: '${evento}'. Eventos válidos: ${Object.keys(N8N_EVENT_PATHS).join(', ')}.`,
      400,
      'UNSUPPORTED_N8N_EVENT'
    );
  }

  const envelope = {
    ...payload,
    evento,
    origen: 'nexaflow-backend',
    timestamp: new Date().toISOString(),
    datos: payload,
  };

  if (!env.n8n.baseUrl) {
    const simulated = {
      enviado: false,
      simulado: true,
      evento,
      mensaje: 'N8N_WEBHOOK_BASE_URL no configurado; evento registrado localmente.',
    };

    try {
      await jobModel.logWebhookEvent({
        direccion: 'saliente',
        evento,
        origen: 'nexaflow',
        payload: envelope,
        estado: 'simulado',
        respuesta: simulated,
      });
    } catch (_) {
      // Silenciar fallo secundario
    }

    return simulated;
  }

  const targetUrl = `${env.n8n.baseUrl.replace(/\/$/, '')}${pathResolver()}`;

  try {
    const headers = { 'Content-Type': 'application/json' };
    if (env.n8n.webhookSecret) {
      headers['x-nexaflow-webhook-secret'] = env.n8n.webhookSecret;
    }

    const response = await axios.post(targetUrl, envelope, {
      headers,
      timeout: 5000,
    });

    const result = {
      enviado: true,
      simulado: false,
      evento,
      statusCode: response.status,
      respuestaN8n: response.data,
    };

    try {
      await jobModel.logWebhookEvent({
        direccion: 'saliente',
        evento,
        origen: 'nexaflow',
        payload: envelope,
        estado: 'enviado',
        respuesta: result,
      });
    } catch (_) {
      // Silenciar fallo secundario
    }

    return result;
  } catch (error) {
    try {
      await jobModel.logWebhookEvent({
        direccion: 'saliente',
        evento,
        origen: 'nexaflow',
        payload: envelope,
        estado: 'error',
        respuesta: { message: error.message },
      });
    } catch (_) {
      // Silenciar fallo secundario
    }

    throw new AppError(
      `No se pudo disparar el webhook '${evento}' hacia n8n: ${error.message}`,
      502,
      'N8N_WEBHOOK_DISPATCH_ERROR'
    );
  }
};

const processIncomingN8nWebhook = async ({ evento, payload = {}, providedSecret = '' }) => {
  if (!env.n8n.webhookSecret || providedSecret !== env.n8n.webhookSecret) {
    throw new AppError(
      'Firma/secreto de webhook n8n no configurado o inválido.',
      401,
      'INVALID_WEBHOOK_SECRET'
    );
  }

  const supportedIncoming = ['cv_processing', 'kanban_update', 'daily_sync'];
  if (!supportedIncoming.includes(evento)) {
    throw new AppError(
      `Evento entrante n8n inválido: '${evento}'. Permitidos: ${supportedIncoming.join(', ')}.`,
      400,
      'INVALID_INCOMING_WEBHOOK_EVENT'
    );
  }

  let accionEjecutada = 'registrado';

  if (evento === 'kanban_update' && payload.postulacionId && payload.nuevaEtapa) {
    await jobModel.updateApplicationKanbanStage({
      postulacionId: payload.postulacionId,
      nuevaEtapa: payload.nuevaEtapa,
      notas: payload.notas || null,
    });
    accionEjecutada = 'etapa_kanban_actualizada';
  } else if (evento === 'cv_processing') {
    accionEjecutada = 'cv_procesado_recibido';
  } else if (evento === 'daily_sync') {
    accionEjecutada = 'sincronizacion_diaria_confirmada';
  }

  const respuesta = {
    recibido: true,
    evento,
    accionEjecutada,
    procesadoEn: new Date().toISOString(),
  };

  try {
    await jobModel.logWebhookEvent({
      direccion: 'entrante',
      evento,
      origen: 'n8n',
      payload,
      estado: 'procesado',
      respuesta,
    });
  } catch (_) {
    // Silenciar fallo secundario
  }

  return respuesta;
};

/**
 * Disparo fire-and-forget reutilizando `triggerN8nEvent`.
 * No bloquea la petición HTTP principal ni lanza excepciones si n8n falla o no está configurado.
 */
const dispatchN8nEventAsync = (evento, payload = {}) => {
  if (!env.n8n.baseUrl) {
    return null;
  }

  try {
    return Promise.resolve(triggerN8nEvent(evento, payload)).catch((err) => {
      console.warn(`[n8n] Aviso al disparar '${evento}': ${err?.message || 'error desconocido'}`);
    });
  } catch (err) {
    console.warn(`[n8n] Aviso al disparar '${evento}': ${err?.message || 'error desconocido'}`);
    return null;
  }
};

module.exports = {
  formatBccrDate,
  parseBccrXmlValue,
  obtenerTipoCambioBCCR,
  getBccrExchangeRate: obtenerTipoCambioBCCR,
  getHaciendaTaxStatus,
  triggerN8nEvent,
  dispatchN8nEventAsync,
  processIncomingN8nWebhook,
};
