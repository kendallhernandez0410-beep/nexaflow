const mockGet = jest.fn();

jest.mock('axios', () => ({
  create: jest.fn(() => ({
    get: mockGet,
  })),
}));

jest.mock('../src/models/jobModel');

const jobModel = require('../src/models/jobModel');
const haciendaService = require('../src/services/haciendaService');

describe('haciendaService (API Pública Ministerio de Hacienda CR)', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('1. consultarContribuyente debe devolver datos normalizados y actividades económicas', async () => {
    mockGet.mockResolvedValueOnce({
      data: {
        nombre: 'SOLUCIONES DIGITALES CR S.A.',
        tipoIdentificacion: '02',
        regimen: { codigo: '0', descripcion: 'Régimen Tradicional' },
        situacion: { moroso: 'NO', omiso: 'NO', estado: 'Inscrito' },
        actividades: [{ codigo: '722003', descripcion: 'Desarrollo de software' }],
      },
    });

    const result = await haciendaService.consultarContribuyente('3-101-745821');

    expect(mockGet).toHaveBeenCalledWith('/fe/ae', { params: { identificacion: '3101745821' } });
    expect(result.nombre).toBe('SOLUCIONES DIGITALES CR S.A.');
    expect(result.alDiaTributariamente).toBe(true);
    expect(result.actividadesEconomicas).toHaveLength(1);
  });

  it('2A. buscarCabys por texto (q) debe devolver lista con descripción y tarifa de IVA', async () => {
    mockGet.mockResolvedValueOnce({
      data: {
        total: 1,
        cantidad: 1,
        cabys: [
          {
            codigo: '8314100000000',
            descripcion: 'Servicios de diseño y desarrollo de software',
            impuesto: 13,
            categorias: ['Servicios profesionales'],
          },
        ],
      },
    });

    const result = await haciendaService.buscarCabys({ q: 'software' });

    expect(mockGet).toHaveBeenCalledWith('/fe/cabys', { params: { q: 'software' } });
    expect(result.items[0]).toMatchObject({
      codigo: '8314100000000',
      tarifaIva: 13,
    });
  });

  it('2B. buscarCabys por código exacto debe validar longitud de 13 dígitos', async () => {
    await expect(haciendaService.buscarCabys({ codigo: '12345' })).rejects.toMatchObject({
      statusCode: 400,
      code: 'INVALID_CABYS_CODE',
    });
  });

  it('3. consultarExoneracion debe retornar porcentaje, vigencia e institución', async () => {
    mockGet.mockResolvedValueOnce({
      data: {
        numeroDocumento: 'AL-00012345-26',
        identificacion: '3101745821',
        porcentajeExoneracion: 13,
        fechaEmision: '2026-01-01',
        fechaVencimiento: '2028-12-31',
        nombreInstitucion: 'Ministerio de Hacienda',
        poseeCabys: true,
        cabys: ['8314100000000'],
      },
    });

    const result = await haciendaService.consultarExoneracion('AL-00012345-26');

    expect(mockGet).toHaveBeenCalledWith('/fe/ex', { params: { autorizacion: 'AL-00012345-26' } });
    expect(result.porcentajeExoneracion).toBe(13);
    expect(result.vigente).toBe(true);
  });

  it('4A. obtenerTipoCambioDolar debe consultar /indicadores/tc/dolar y guardar caché en MySQL', async () => {
    mockGet.mockResolvedValueOnce({
      data: {
        compra: { fecha: '2026-12-07', valor: 509.1 },
        venta: { fecha: '2026-12-07', valor: 517.4 },
      },
    });
    jobModel.recordBccrRate.mockResolvedValueOnce({ id: 10 });

    const result = await haciendaService.obtenerTipoCambioDolar();

    expect(mockGet).toHaveBeenCalledWith('/indicadores/tc/dolar', { timeout: 5000 });
    expect(result.compra).toBe(509.1);
    expect(result.venta).toBe(517.4);
    expect(jobModel.recordBccrRate).toHaveBeenCalledWith({ compra: 509.1, venta: 517.4 });
  });

  it('4B. obtenerTipoCambioDolar debe usar cache_db de MySQL si Hacienda falla', async () => {
    mockGet.mockRejectedValueOnce(new Error('ETIMEDOUT'));
    jobModel.getLatestBccrRate.mockResolvedValueOnce({
      compra: 509.45,
      venta: 517.8,
      fecha_consulta: '2026-12-04T15:00:00.000Z',
    });

    const result = await haciendaService.obtenerTipoCambioDolar();

    expect(result.fuente).toBe('cache_db');
    expect(result.compra).toBe(509.45);
    expect(result.venta).toBe(517.8);
  });
});
