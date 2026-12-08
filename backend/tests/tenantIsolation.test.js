jest.mock('../src/config/db');
jest.mock('../src/models/atsModel');

const db = require('../src/config/db');
const atsModel = require('../src/models/atsModel');
const atsController = require('../src/controllers/atsController');

const createMockRes = () => {
  const res = {};
  res.status = jest.fn().mockReturnValue(res);
  res.json = jest.fn().mockReturnValue(res);
  res.setHeader = jest.fn().mockReturnValue(res);
  res.send = jest.fn().mockReturnValue(res);
  return res;
};

describe('Aislamiento multi-tenant por empresa (Empresa A vs Empresa B)', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('createVacancy debe ignorar req.body.idEmpresa y usar req.user.idEmpresa', async () => {
    atsModel.createVacancy.mockResolvedValue({ id: 99, id_empresa: 1, titulo: 'Backend Dev' });

    const req = {
      user: { id: 2, rol: 'reclutador', idEmpresa: 1 },
      body: { idEmpresa: 2, titulo: 'Backend Dev', descripcion: 'Node.js' },
    };
    const res = createMockRes();
    const next = jest.fn();

    await atsController.createVacancy(req, res, next);

    expect(atsModel.createVacancy).toHaveBeenCalledWith(
      expect.objectContaining({ idEmpresa: 1, titulo: 'Backend Dev' })
    );
    expect(res.status).toHaveBeenCalledWith(201);
  });

  it('getCandidates debe filtrar estrictamente por la empresa del reclutador', async () => {
    atsModel.listCandidatesWithApplications.mockResolvedValue([]);
    const req = { user: { id: 2, rol: 'reclutador', idEmpresa: 1 } };
    const res = createMockRes();
    const next = jest.fn();

    await atsController.getCandidates(req, res, next);

    expect(atsModel.listCandidatesWithApplications).toHaveBeenCalledWith(1);
    expect(res.status).toHaveBeenCalledWith(200);
  });

  it('reclutador de Empresa A recibe 404 al intentar cambiar etapa de postulación de Empresa B', async () => {
    atsModel.updateApplicationStage.mockResolvedValue(null);
    const req = {
      user: { id: 2, rol: 'reclutador', idEmpresa: 1 },
      params: { id: '55' },
      body: { etapa: 'Entrevista' },
    };
    const res = createMockRes();
    const next = jest.fn();

    await atsController.updateApplicationStage(req, res, next);

    expect(atsModel.updateApplicationStage).toHaveBeenCalledWith(55, 'Entrevista', 1);
    expect(next).toHaveBeenCalledWith(
      expect.objectContaining({ statusCode: 404, code: 'APPLICATION_NOT_FOUND' })
    );
  });

  it('reclutador de Empresa A recibe 404 al intentar descargar CV de postulación de Empresa B', async () => {
    db.query.mockResolvedValue({ rows: [] });
    const req = {
      user: { id: 2, rol: 'reclutador', idEmpresa: 1 },
      params: { id_postulacion: '77' },
    };
    const res = createMockRes();
    const next = jest.fn();

    await atsController.downloadCandidateCv(req, res, next);

    expect(db.query).toHaveBeenCalledWith(expect.stringContaining('v.id_empresa = ?'), [77, 1]);
    expect(next).toHaveBeenCalledWith(expect.objectContaining({ statusCode: 404 }));
  });

  it('reclutador de Empresa A recibe 404 al crear entrevista sobre postulación de Empresa B', async () => {
    atsModel.createInterview.mockResolvedValue(null);
    const req = {
      user: { id: 2, rol: 'reclutador', idEmpresa: 1 },
      body: { idPostulacion: 88, fechaHora: '2026-12-09 10:00:00' },
    };
    const res = createMockRes();
    const next = jest.fn();

    await atsController.createInterview(req, res, next);

    expect(atsModel.createInterview).toHaveBeenCalledWith(
      expect.objectContaining({ idPostulacion: 88, idEmpresa: 1 })
    );
    expect(next).toHaveBeenCalledWith(
      expect.objectContaining({ statusCode: 404, code: 'APPLICATION_NOT_FOUND' })
    );
  });

  it('admin de Empresa A recibe 404 al modificar rol o estado de un usuario de Empresa B', async () => {
    atsModel.updateUserRole.mockResolvedValue(null);
    atsModel.updateUserStatus.mockResolvedValue(null);

    const nextRole = jest.fn();
    await atsController.updateUserRole(
      { user: { id: 3, rol: 'admin', idEmpresa: 1 }, params: { id: '20' }, body: { rol: 'admin' } },
      createMockRes(),
      nextRole
    );
    expect(atsModel.updateUserRole).toHaveBeenCalledWith(20, 'admin', 1);
    expect(nextRole).toHaveBeenCalledWith(expect.objectContaining({ statusCode: 404 }));

    const nextStatus = jest.fn();
    await atsController.updateUserStatus(
      { user: { id: 3, rol: 'admin', idEmpresa: 1 }, params: { id: '20' }, body: { estado: 'inactivo' } },
      createMockRes(),
      nextStatus
    );
    expect(atsModel.updateUserStatus).toHaveBeenCalledWith(20, 'inactivo', 1);
    expect(nextStatus).toHaveBeenCalledWith(expect.objectContaining({ statusCode: 404 }));
  });

  it('reclutador sin idEmpresa asignada recibe 403 COMPANY_SCOPE_REQUIRED', async () => {
    const next = jest.fn();
    await atsController.getUsers(
      { user: { id: 9, rol: 'admin', idEmpresa: null } },
      createMockRes(),
      next
    );
    expect(next).toHaveBeenCalledWith(
      expect.objectContaining({ statusCode: 403, code: 'COMPANY_SCOPE_REQUIRED' })
    );
  });
});
