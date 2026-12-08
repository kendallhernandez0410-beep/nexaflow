jest.mock('../src/config/db');

const db = require('../src/config/db');
const atsModel = require('../src/models/atsModel');
const atsController = require('../src/controllers/atsController');

const createMockRes = () => {
  const res = {};
  res.status = jest.fn().mockReturnValue(res);
  res.json = jest.fn().mockReturnValue(res);
  return res;
};

describe('Seguridad en Evaluaciones (saveEvaluationResult / submitEvaluation)', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('debe retornar 404 si la evaluación no existe', async () => {
    db.query
      .mockResolvedValueOnce({ rows: [{ id_candidato: 1 }] })
      .mockResolvedValueOnce({ rows: [] });

    const next = jest.fn();
    await atsController.submitEvaluation(
      { user: { id: 1, rol: 'candidato' }, params: { id: '999' }, body: { respuestas: { 1: 'A' } } },
      createMockRes(),
      next
    );

    expect(next).toHaveBeenCalledWith(
      expect.objectContaining({ statusCode: 404, code: 'EVALUATION_NOT_FOUND' })
    );
  });

  it('candidato ajeno sin postulación en esa empresa recibe 403 EVALUATION_NOT_ASSIGNED', async () => {
    db.query
      .mockResolvedValueOnce({ rows: [{ id_candidato: 7 }] })
      .mockResolvedValueOnce({ rows: [{ id_evaluacion: 3, id_empresa: 2, preguntas_json: '[]' }] })
      .mockResolvedValueOnce({ rows: [] });

    const next = jest.fn();
    await atsController.submitEvaluation(
      { user: { id: 7, rol: 'candidato' }, params: { id: '3' }, body: { respuestas: { 1: 'A' } } },
      createMockRes(),
      next
    );

    expect(next).toHaveBeenCalledWith(
      expect.objectContaining({ statusCode: 403, code: 'EVALUATION_NOT_ASSIGNED' })
    );
  });

  it('reenvío de evaluación ya completada recibe 409 y no sobrescribe el resultado', async () => {
    db.query
      .mockResolvedValueOnce({ rows: [{ id_candidato: 1 }] })
      .mockResolvedValueOnce({ rows: [{ id_evaluacion: 1, id_empresa: 1, preguntas_json: '[]' }] })
      .mockResolvedValueOnce({ rows: [{ id_postulacion: 1 }] })
      .mockResolvedValueOnce({ rows: [{ id_resultado: 10, estado: 'Completada', puntaje_obtenido: 60 }] });

    const next = jest.fn();
    await atsController.submitEvaluation(
      { user: { id: 1, rol: 'candidato' }, params: { id: '1' }, body: { puntajeObtenido: 100 } },
      createMockRes(),
      next
    );

    expect(next).toHaveBeenCalledWith(
      expect.objectContaining({ statusCode: 409, code: 'EVALUATION_ALREADY_COMPLETED' })
    );
    // Solo 4 SELECTs, ningún INSERT ni UPDATE
    expect(db.query).toHaveBeenCalledTimes(4);
  });

  it('calcula el puntaje en servidor a partir de respuestas e ignora puntajeObtenido enviado por el cliente', async () => {
    const preguntas = [
      { id: 1, respuestaCorrecta: 'A' },
      { id: 2, respuestaCorrecta: 'C' },
    ];
    db.query
      .mockResolvedValueOnce({ rows: [{ id_candidato: 1 }] })
      .mockResolvedValueOnce({
        rows: [{ id_evaluacion: 1, id_empresa: 1, preguntas_json: JSON.stringify(preguntas) }],
      })
      .mockResolvedValueOnce({ rows: [{ id_postulacion: 1 }] })
      .mockResolvedValueOnce({ rows: [] })
      .mockResolvedValueOnce({ rows: { insertId: 22 } });

    const res = createMockRes();
    const next = jest.fn();
    await atsController.submitEvaluation(
      {
        user: { id: 1, rol: 'candidato' },
        params: { id: '1' },
        body: { puntajeObtenido: 100, respuestas: { 1: 'A', 2: 'B' } },
      },
      res,
      next
    );

    expect(next).not.toHaveBeenCalled();
    expect(res.status).toHaveBeenCalledWith(200);
    expect(res.json).toHaveBeenCalledWith(
      expect.objectContaining({
        ok: true,
        data: expect.objectContaining({ puntajeObtenido: 50, autoevaluado: false }),
      })
    );
  });

  it('cuando no hay banco de respuestas correctas valida rango 0-100 y marca autoevaluado=true', async () => {
    db.query
      .mockResolvedValueOnce({ rows: [{ id_candidato: 1 }] })
      .mockResolvedValueOnce({ rows: [{ id_evaluacion: 5, id_empresa: 1, preguntas_json: '[]' }] })
      .mockResolvedValueOnce({ rows: [{ id_postulacion: 1 }] })
      .mockResolvedValueOnce({ rows: [] });

    const result = await atsModel.saveEvaluationResult(1, 5, { puntajeCliente: 150 });
    expect(result).toEqual({ error: 'INVALID_SCORE_RANGE', statusCode: 400 });
  });
});
