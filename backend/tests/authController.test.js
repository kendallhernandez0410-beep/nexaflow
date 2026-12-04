jest.mock('../src/services/authService');
jest.mock('../src/models/userModel');

const authController = require('../src/controllers/authController');
const authService = require('../src/services/authService');
const { AppError } = require('../src/middlewares/errorHandler');

const createMockRes = () => {
  const res = {};
  res.status = jest.fn().mockReturnValue(res);
  res.json = jest.fn().mockReturnValue(res);
  res.setHeader = jest.fn().mockReturnValue(res);
  return res;
};

describe('authController', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('register debe retornar 201 cuando se registra un usuario con aceptación Ley N.º 8968', async () => {
    const mockResult = {
      token: 'jwt-token',
      expiresIn: '8h',
      usuario: { id: 'u-1', correo: 'maria@nexaflow.cr', rol: 'candidato' },
      auditoriaLegal: { id: 'aud-1', accion: 'ACEPTACION_LEY_8968' },
    };
    authService.register.mockResolvedValue(mockResult);

    const req = {
      body: {
        nombreCompleto: 'María Rodríguez',
        correo: 'maria@nexaflow.cr',
        password: 'Password123!',
        rol: 'candidato',
        aceptoPoliticaPrivacidad: true,
      },
      ip: '127.0.0.1',
      headers: { 'user-agent': 'JestTestAgent' },
    };
    const res = createMockRes();
    const next = jest.fn();

    await authController.register(req, res, next);

    expect(authService.register).toHaveBeenCalledWith(
      expect.objectContaining({
        correo: 'maria@nexaflow.cr',
        aceptoPoliticaPrivacidad: true,
        ipOrigen: '127.0.0.1',
      })
    );
    expect(res.status).toHaveBeenCalledWith(201);
    expect(res.json).toHaveBeenCalledWith(
      expect.objectContaining({
        ok: true,
        data: mockResult,
      })
    );
    expect(next).not.toHaveBeenCalled();
  });

  it('loginCandidate debe autenticar en portal candidato y devolver 200 con token', async () => {
    const loginPayload = {
      token: 'jwt-candidato',
      expiresIn: '8h',
      rol: 'candidato',
      tipoPortal: 'candidato',
    };
    authService.login.mockResolvedValue(loginPayload);

    const req = {
      body: { correo: 'maria@nexaflow.cr', password: 'Password123!' },
    };
    const res = createMockRes();
    const next = jest.fn();

    await authController.loginCandidate(req, res, next);

    expect(authService.login).toHaveBeenCalledWith({
      correo: 'maria@nexaflow.cr',
      password: 'Password123!',
      tipoPortal: 'candidato',
    });
    expect(res.status).toHaveBeenCalledWith(200);
    expect(res.json).toHaveBeenCalledWith(
      expect.objectContaining({ ok: true, data: loginPayload })
    );
  });

  it('loginRecruiterAdmin debe delegar errores de rol al middleware next(error)', async () => {
    const roleErr = new AppError('Rol no permitido en este portal', 403, 'PORTAL_ROLE_MISMATCH');
    authService.login.mockRejectedValue(roleErr);

    const req = {
      body: { correo: 'maria@nexaflow.cr', password: 'Password123!' },
    };
    const res = createMockRes();
    const next = jest.fn();

    await authController.loginRecruiterAdmin(req, res, next);

    expect(next).toHaveBeenCalledWith(roleErr);
  });

  it('exportArcoData debe configurar header Content-Disposition y devolver expediente JSON', async () => {
    const mockDossier = {
      metadata: { auditoria_id: 'aud-arco-1' },
      expediente: { usuario: { id: 'u-1' }, postulaciones: [] },
    };
    authService.exportArcoDossier.mockResolvedValue(mockDossier);

    const req = {
      user: { id: 'u-1' },
      ip: '10.0.0.1',
      headers: { 'user-agent': 'Jest' },
    };
    const res = createMockRes();
    const next = jest.fn();

    await authController.exportArcoData(req, res, next);

    expect(res.setHeader).toHaveBeenCalledWith(
      'Content-Disposition',
      'attachment; filename="nexaflow-expediente-arco-u-1.json"'
    );
    expect(res.status).toHaveBeenCalledWith(200);
    expect(res.json).toHaveBeenCalledWith({ ok: true, data: mockDossier });
  });

  it('deleteOrAnonymizeAccount debe ejecutar anonimización ARCO con registro de auditoría', async () => {
    const mockResult = {
      modo: 'anonimizar',
      usuarioId: 'u-1',
      resultado: { id: 'u-1', estado: 'anonimizado' },
      auditoriaLegal: { id: 'aud-arco-2', accion: 'ARCO_ANONIMIZACION' },
    };
    authService.deleteOrAnonymizeAccount.mockResolvedValue(mockResult);

    const req = {
      user: { id: 'u-1' },
      body: { modo: 'anonimizar', motivo: 'Derecho al olvido' },
      ip: '10.0.0.1',
      headers: { 'user-agent': 'Jest' },
    };
    const res = createMockRes();
    const next = jest.fn();

    await authController.deleteOrAnonymizeAccount(req, res, next);

    expect(authService.deleteOrAnonymizeAccount).toHaveBeenCalledWith(
      expect.objectContaining({
        usuarioId: 'u-1',
        modo: 'anonimizar',
        motivo: 'Derecho al olvido',
      })
    );
    expect(res.status).toHaveBeenCalledWith(200);
    expect(res.json).toHaveBeenCalledWith(
      expect.objectContaining({ ok: true, data: mockResult })
    );
  });
});
