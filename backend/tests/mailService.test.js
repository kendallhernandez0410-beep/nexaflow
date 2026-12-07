jest.mock('nodemailer');

const nodemailer = require('nodemailer');
const env = require('../src/config/env');
const mailService = require('../src/services/mailService');

describe('mailService (SMTP real para recuperación de contraseña y ARCO)', () => {
  const originalSmtp = { ...env.smtp };

  afterEach(() => {
    Object.assign(env.smtp, originalSmtp);
    mailService.resetTransporterCache();
    jest.clearAllMocks();
  });

  it('debe reportar enviado=false y SMTP_NOT_CONFIGURED si no hay credenciales SMTP', async () => {
    env.smtp.host = '';
    env.smtp.user = '';
    env.smtp.pass = '';

    const res = await mailService.sendPasswordResetEmail({
      to: 'laura.solis@correo.cr',
      nombre: 'Laura Solís',
      resetToken: 'tok-1234567890abcdef',
    });

    expect(res.enviado).toBe(false);
    expect(res.motivo).toBe('SMTP_NOT_CONFIGURED');
    expect(nodemailer.createTransport).not.toHaveBeenCalled();
  });

  it('debe enviar correo de recuperación vía Nodemailer cuando SMTP está configurado', async () => {
    env.smtp.host = 'smtp.ejemplo.cr';
    env.smtp.port = 587;
    env.smtp.user = 'no-reply@nexaflow.cr';
    env.smtp.pass = 'smtp-secret';
    env.smtp.frontendUrl = 'https://nexaflow.cr';

    const mockSendMail = jest.fn().mockResolvedValue({ messageId: '<msg-001@nexaflow.cr>' });
    nodemailer.createTransport.mockReturnValue({ sendMail: mockSendMail });

    const res = await mailService.sendPasswordResetEmail({
      to: 'laura.solis@correo.cr',
      nombre: 'Laura Solís',
      resetToken: 'tok-abc1234567890def',
    });

    expect(res.enviado).toBe(true);
    expect(res.messageId).toBe('<msg-001@nexaflow.cr>');
    expect(mockSendMail).toHaveBeenCalledWith(
      expect.objectContaining({
        to: 'laura.solis@correo.cr',
        subject: expect.stringContaining('Recuperación de contraseña'),
        text: expect.stringContaining('https://nexaflow.cr/ingresar?resetToken=tok-abc1234567890def'),
      })
    );
  });

  it('debe enviar notificación de baja ARCO con referencia de auditoría legal', async () => {
    env.smtp.host = 'smtp.ejemplo.cr';
    env.smtp.user = 'no-reply@nexaflow.cr';
    env.smtp.pass = 'smtp-secret';

    const mockSendMail = jest.fn().mockResolvedValue({ messageId: '<msg-arco@nexaflow.cr>' });
    nodemailer.createTransport.mockReturnValue({ sendMail: mockSendMail });

    const res = await mailService.sendArcoDeletionNotice({
      to: 'laura.solis@correo.cr',
      nombre: 'Laura Solís',
      modo: 'eliminar',
      auditoriaId: 42,
    });

    expect(res.enviado).toBe(true);
    expect(mockSendMail).toHaveBeenCalledWith(
      expect.objectContaining({
        to: 'laura.solis@correo.cr',
        subject: expect.stringContaining('Derechos ARCO'),
        text: expect.stringContaining('#42'),
      })
    );
  });
});
