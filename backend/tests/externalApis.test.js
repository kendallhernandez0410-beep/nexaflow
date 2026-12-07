jest.mock('axios');
jest.mock('../src/models/jobModel');

const axios = require('axios');
const env = require('../src/config/env');
const jobModel = require('../src/models/jobModel');
const externalApis = require('../src/services/externalApis');

describe('externalApis (BCCR, Ministerio de Hacienda y n8n)', () => {
  const originalBccrEmail = env.bccr.email;
  const originalBccrToken = env.bccr.token;
  const originalN8nBase = env.n8n.baseUrl;
  const originalN8nSecret = env.n8n.webhookSecret;
  const originalN8nKanbanPath = env.n8n.kanbanUpdatePath;

  afterEach(() => {
    env.bccr.email = originalBccrEmail;
    env.bccr.token = originalBccrToken;
    env.n8n.baseUrl = originalN8nBase;
    env.n8n.webhookSecret = originalN8nSecret;
    env.n8n.kanbanUpdatePath = originalN8nKanbanPath;
    jest.clearAllMocks();
  });

  describe('BCCR - Tipo de cambio CRC/USD', () => {
    it('debe devolver tipo de cambio real desde XML del BCCR cuando responde correctamente', async () => {
      env.bccr.email = 'api@nexaflow.cr';
      env.bccr.token = 'token-bccr-valido';

      axios.get
        .mockResolvedValueOnce({
          data: '<string>&lt;Datos&gt;&lt;INGC011_CAT_INDICADORECONOMIC&gt;&lt;NUM_VALOR&gt;508.45&lt;/NUM_VALOR&gt;&lt;/INGC011_CAT_INDICADORECONOMIC&gt;&lt;/Datos&gt;</string>',
        })
        .mockResolvedValueOnce({
          data: '<string>&lt;Datos&gt;&lt;INGC011_CAT_INDICADORECONOMIC&gt;&lt;NUM_VALOR&gt;516.90&lt;/NUM_VALOR&gt;&lt;/INGC011_CAT_INDICADORECONOMIC&gt;&lt;/Datos&gt;</string>',
        });

      const result = await externalApis.getBccrExchangeRate({ fecha: '04/12/2026' });

      expect(result.fuente).toBe('BCCR');
      expect(result.compra).toBe(508.45);
      expect(result.venta).toBe(516.9);
      expect(result.fecha).toBe('04/12/2026');
    });

    it('debe usar cache_db de MySQL si el servicio del BCCR falla o excede timeout', async () => {
      env.bccr.email = 'api@nexaflow.cr';
      env.bccr.token = 'token-bccr-valido';

      axios.get.mockRejectedValue(new Error('ETIMEDOUT'));
      jobModel.getLatestBccrRate.mockResolvedValueOnce({
        id: 3,
        compra: 509.45,
        venta: 517.8,
        fecha_consulta: '2026-12-04T15:00:00.000Z',
      });

      const result = await externalApis.obtenerTipoCambioBCCR({ fecha: '04/12/2026' });

      expect(result.fuente).toBe('cache_db');
      expect(result.compra).toBe(509.45);
      expect(result.venta).toBe(517.8);
      expect(result.advertencia).toContain('ETIMEDOUT');
    });

    it('debe activar fallback de .env si fallan BCCR y MySQL', async () => {
      env.bccr.email = 'api@nexaflow.cr';
      env.bccr.token = 'token-bccr-valido';

      axios.get.mockRejectedValue(new Error('ETIMEDOUT'));
      jobModel.getLatestBccrRate.mockResolvedValueOnce(null);

      const result = await externalApis.getBccrExchangeRate({ fecha: '04/12/2026' });

      expect(result.fuente).toBe('fallback');
      expect(result.compra).toBe(env.bccr.fallbackCompra);
      expect(result.venta).toBe(env.bccr.fallbackVenta);
      expect(result.advertencia).toContain('ETIMEDOUT');
    });
  });

  describe('Ministerio de Hacienda CR - Estado tributario', () => {
    it('debe retornar el estado tributario normalizado para una cédula jurídica válida', async () => {
      axios.get.mockResolvedValueOnce({
        data: {
          nombre: 'NEXAFLOW TECNOLOGIAS S.A.',
          tipoIdentificacion: '02',
          regimen: { codigo: '0', descripcion: 'Régimen Tradicional' },
          situacion: {
            moroso: 'NO',
            omiso: 'NO',
            estado: 'Inscrito',
            administracionTributaria: 'San José Este',
          },
          actividades: [{ codigo: '722003', descripcion: 'Desarrollo de software' }],
        },
      });

      const result = await externalApis.getHaciendaTaxStatus('3-101-123456');

      expect(result.identificacion).toBe('3101123456');
      expect(result.nombre).toBe('NEXAFLOW TECNOLOGIAS S.A.');
      expect(result.alDiaTributariamente).toBe(true);
      expect(result.situacion.moroso).toBe(false);
      expect(result.actividadesEconomicas).toHaveLength(1);
    });

    it('debe lanzar AppError 400 si la cédula tiene formato inválido', async () => {
      await expect(externalApis.getHaciendaTaxStatus('12345')).rejects.toMatchObject({
        statusCode: 400,
        code: 'INVALID_TAX_ID',
      });
    });

    it('debe lanzar AppError 404 si Hacienda no encuentra al contribuyente', async () => {
      axios.get.mockRejectedValueOnce({ response: { status: 404 }, message: 'Not Found' });

      await expect(externalApis.getHaciendaTaxStatus('3101999999')).rejects.toMatchObject({
        statusCode: 404,
        code: 'HACIENDA_TAXPAYER_NOT_FOUND',
      });
    });
  });

  describe('Webhooks n8n', () => {
    it('debe disparar un evento saliente hacia n8n y registrar auditoría', async () => {
      env.n8n.baseUrl = 'https://n8n.nexaflow.cr/webhook';
      env.n8n.webhookSecret = 'secreto-n8n';
      env.n8n.kanbanUpdatePath = '/nexaflow-cambio-etapa';

      axios.post.mockResolvedValueOnce({ status: 200, data: { accepted: true } });
      jobModel.logWebhookEvent.mockResolvedValueOnce({ id: 'wh-1' });

      const result = await externalApis.triggerN8nEvent('kanban_update', {
        postulacionId: 'p-1',
        nuevaEtapa: 'entrevista',
      });

      expect(axios.post).toHaveBeenCalledWith(
        expect.stringContaining('https://n8n.nexaflow.cr/webhook/nexaflow-cambio-etapa'),
        expect.objectContaining({ evento: 'kanban_update' }),
        expect.objectContaining({
          headers: expect.objectContaining({ 'x-nexaflow-webhook-secret': 'secreto-n8n' }),
        })
      );
      expect(result.enviado).toBe(true);
    });

    it('debe procesar un webhook entrante de n8n y actualizar etapa Kanban', async () => {
      env.n8n.webhookSecret = 'secreto-n8n';
      jobModel.updateApplicationKanbanStage.mockResolvedValueOnce({ id: 'p-1', etapa_kanban: 'oferta' });
      jobModel.logWebhookEvent.mockResolvedValueOnce({ id: 'wh-2' });

      const result = await externalApis.processIncomingN8nWebhook({
        evento: 'kanban_update',
        payload: { postulacionId: 'p-1', nuevaEtapa: 'oferta' },
        providedSecret: 'secreto-n8n',
      });

      expect(jobModel.updateApplicationKanbanStage).toHaveBeenCalledWith({
        postulacionId: 'p-1',
        nuevaEtapa: 'oferta',
        notas: null,
      });
      expect(result.accionEjecutada).toBe('etapa_kanban_actualizada');
    });

    it('debe rechazar con 401 un webhook entrante con secreto incorrecto', async () => {
      env.n8n.webhookSecret = 'secreto-correcto';

      await expect(
        externalApis.processIncomingN8nWebhook({
          evento: 'daily_sync',
          payload: {},
          providedSecret: 'secreto-malo',
        })
      ).rejects.toMatchObject({
        statusCode: 401,
        code: 'INVALID_WEBHOOK_SECRET',
      });
    });

    it('debe fallar cerrado con 401 si N8N_WEBHOOK_SECRET no está configurado', async () => {
      env.n8n.webhookSecret = '';

      await expect(
        externalApis.processIncomingN8nWebhook({
          evento: 'daily_sync',
          payload: {},
          providedSecret: '',
        })
      ).rejects.toMatchObject({
        statusCode: 401,
        code: 'INVALID_WEBHOOK_SECRET',
      });
    });
  });
});
