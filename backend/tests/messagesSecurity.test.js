jest.mock('../src/models/atsModel');

const atsModel = require('../src/models/atsModel');
const atsController = require('../src/controllers/atsController');

const createMockRes = () => {
  const res = {};
  res.status = jest.fn().mockReturnValue(res);
  res.json = jest.fn().mockReturnValue(res);
  return res;
};

describe('Seguridad en Mensajes (createMessage)', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('debe rechazar con 400 cuando falta idReceptor (sin usar valores por defecto 1/2)', async () => {
    const next = jest.fn();
    await atsController.createMessage(
      {
        user: { id: 1, rol: 'candidato' },
        body: { idPostulacion: 1, contenido: 'Hola' },
      },
      createMockRes(),
      next
    );

    expect(atsModel.createMessage).not.toHaveBeenCalled();
    expect(next).toHaveBeenCalledWith(
      expect.objectContaining({ statusCode: 400, code: 'INVALID_RECEPTOR' })
    );
  });

  it('candidato recibe 403 si intenta escribir sobre una postulación ajena', async () => {
    atsModel.getMessageContext.mockResolvedValue({
      application: { id_postulacion: 10, candidato_usuario_id: 99, vacante_empresa_id: 1 },
      receptor: { id_usuario: 2, id_empresa: 1, rol: 'reclutador', estado: 'activo' },
    });

    const next = jest.fn();
    await atsController.createMessage(
      {
        user: { id: 1, rol: 'candidato' },
        body: { idReceptor: 2, idPostulacion: 10, contenido: 'Hola' },
      },
      createMockRes(),
      next
    );

    expect(atsModel.createMessage).not.toHaveBeenCalled();
    expect(next).toHaveBeenCalledWith(
      expect.objectContaining({ statusCode: 403, code: 'FORBIDDEN_APPLICATION' })
    );
  });

  it('candidato recibe 403 si intenta escribir a un reclutador de otra empresa', async () => {
    atsModel.getMessageContext.mockResolvedValue({
      application: { id_postulacion: 10, candidato_usuario_id: 1, vacante_empresa_id: 1 },
      receptor: { id_usuario: 5, id_empresa: 2, rol: 'reclutador', estado: 'activo' },
    });

    const next = jest.fn();
    await atsController.createMessage(
      {
        user: { id: 1, rol: 'candidato' },
        body: { idReceptor: 5, idPostulacion: 10, contenido: 'Hola' },
      },
      createMockRes(),
      next
    );

    expect(atsModel.createMessage).not.toHaveBeenCalled();
    expect(next).toHaveBeenCalledWith(
      expect.objectContaining({ statusCode: 403, code: 'INVALID_RECEPTOR_SCOPE' })
    );
  });

  it('reclutador de Empresa A recibe 404 si intenta escribir en postulación de Empresa B', async () => {
    atsModel.getMessageContext.mockResolvedValue({
      application: { id_postulacion: 12, candidato_usuario_id: 4, vacante_empresa_id: 2 },
      receptor: { id_usuario: 4, id_empresa: null, rol: 'candidato', estado: 'activo' },
    });

    const next = jest.fn();
    await atsController.createMessage(
      {
        user: { id: 2, rol: 'reclutador', idEmpresa: 1 },
        body: { idReceptor: 4, idPostulacion: 12, contenido: 'Hola' },
      },
      createMockRes(),
      next
    );

    expect(atsModel.createMessage).not.toHaveBeenCalled();
    expect(next).toHaveBeenCalledWith(
      expect.objectContaining({ statusCode: 404, code: 'APPLICATION_NOT_FOUND' })
    );
  });

  it('reclutador recibe 403 si intenta escribir a un receptor distinto al candidato de la postulación', async () => {
    atsModel.getMessageContext.mockResolvedValue({
      application: { id_postulacion: 12, candidato_usuario_id: 4, vacante_empresa_id: 1 },
      receptor: { id_usuario: 7, id_empresa: null, rol: 'candidato', estado: 'activo' },
    });

    const next = jest.fn();
    await atsController.createMessage(
      {
        user: { id: 2, rol: 'reclutador', idEmpresa: 1 },
        body: { idReceptor: 7, idPostulacion: 12, contenido: 'Hola' },
      },
      createMockRes(),
      next
    );

    expect(atsModel.createMessage).not.toHaveBeenCalled();
    expect(next).toHaveBeenCalledWith(
      expect.objectContaining({ statusCode: 403, code: 'INVALID_RECEPTOR_SCOPE' })
    );
  });

  it('permite crear mensaje cuando candidato escribe al reclutador de la empresa de su postulación', async () => {
    atsModel.getMessageContext.mockResolvedValue({
      application: { id_postulacion: 1, candidato_usuario_id: 1, vacante_empresa_id: 1 },
      receptor: { id_usuario: 2, id_empresa: 1, rol: 'reclutador', estado: 'activo' },
    });
    atsModel.createMessage.mockResolvedValue({ id: 50, idReceptor: 2, idPostulacion: 1, contenido: 'Confirmo' });

    const res = createMockRes();
    const next = jest.fn();
    await atsController.createMessage(
      {
        user: { id: 1, rol: 'candidato' },
        body: { idReceptor: 2, idPostulacion: 1, contenido: 'Confirmo' },
      },
      res,
      next
    );

    expect(res.status).toHaveBeenCalledWith(201);
    expect(next).not.toHaveBeenCalled();
  });
});
