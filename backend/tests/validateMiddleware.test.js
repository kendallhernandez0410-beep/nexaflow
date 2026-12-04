const { body } = require('express-validator');
const validateMiddleware = require('../src/middlewares/validateMiddleware');

describe('validateMiddleware', () => {
  it('debe continuar sin errores cuando el payload cumple las validaciones', async () => {
    const middleware = validateMiddleware([
      body('correo').isEmail().withMessage('Correo inválido'),
      body('aceptoPoliticaPrivacidad')
        .custom((v) => v === true)
        .withMessage('Debe aceptar política'),
    ]);

    const req = {
      body: {
        correo: 'candidato@nexaflow.cr',
        aceptoPoliticaPrivacidad: true,
      },
    };
    const res = {};
    const next = jest.fn();

    await middleware(req, res, next);

    expect(next).toHaveBeenCalledWith();
  });

  it('debe retornar AppError 422 con detalle de campos cuando hay errores de validación', async () => {
    const middleware = validateMiddleware([
      body('correo').isEmail().withMessage('Correo inválido'),
      body('password').isLength({ min: 8 }).withMessage('Mínimo 8 caracteres'),
    ]);

    const req = {
      body: {
        correo: 'no-es-correo',
        password: '123',
      },
    };
    const res = {};
    const next = jest.fn();

    await middleware(req, res, next);

    expect(next).toHaveBeenCalledTimes(1);
    const err = next.mock.calls[0][0];
    expect(err.statusCode).toBe(422);
    expect(err.code).toBe('VALIDATION_ERROR');
    expect(err.details).toHaveLength(2);
    expect(err.details[0].campo).toBe('correo');
    expect(err.details[1].campo).toBe('password');
  });
});
