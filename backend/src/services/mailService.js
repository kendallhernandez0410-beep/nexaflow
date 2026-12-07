const nodemailer = require('nodemailer');
const env = require('../config/env');

let cachedTransporter = null;

const isSmtpConfigured = () =>
  Boolean(env.smtp.host && env.smtp.user && env.smtp.pass);

const getTransporter = () => {
  if (!isSmtpConfigured()) return null;
  if (!cachedTransporter) {
    cachedTransporter = nodemailer.createTransport({
      host: env.smtp.host,
      port: env.smtp.port,
      secure: env.smtp.secure,
      auth: {
        user: env.smtp.user,
        pass: env.smtp.pass,
      },
      connectionTimeout: 10000,
    });
  }
  return cachedTransporter;
};

const resetTransporterCache = () => {
  cachedTransporter = null;
};

const sendMail = async ({ to, subject, text, html }) => {
  const transporter = getTransporter();
  if (!transporter) {
    return {
      enviado: false,
      motivo: 'SMTP_NOT_CONFIGURED',
      mensaje:
        'Servicio SMTP no configurado (SMTP_HOST, SMTP_USER, SMTP_PASS). El correo no se envió.',
    };
  }

  try {
    const info = await transporter.sendMail({
      from: env.smtp.from,
      to,
      subject,
      text,
      html,
    });

    return {
      enviado: true,
      messageId: info.messageId || null,
    };
  } catch (error) {
    return {
      enviado: false,
      motivo: 'SMTP_SEND_ERROR',
      mensaje: error.message,
    };
  }
};

const sendPasswordResetEmail = async ({ to, nombre, resetToken }) => {
  const resetUrl = `${env.smtp.frontendUrl.replace(/\/$/, '')}/ingresar?resetToken=${encodeURIComponent(
    resetToken
  )}`;

  const subject = 'NexaFlow Costa Rica — Recuperación de contraseña';
  const text = [
    `Hola ${nombre || 'usuario'},`,
    '',
    'Recibimos una solicitud para restablecer tu contraseña en NexaFlow Costa Rica.',
    `Usa el siguiente enlace (válido por 30 minutos): ${resetUrl}`,
    `Código de verificación: ${resetToken}`,
    '',
    'Si no solicitaste este cambio, puedes ignorar este correo.',
  ].join('\n');

  const html = `
    <div style="font-family: Inter, Arial, sans-serif; color: #0F172A; max-width: 560px; margin: 0 auto;">
      <div style="background: #1E1B4B; color: #FFFFFF; padding: 20px 24px; border-radius: 12px 12px 0 0;">
        <h2 style="margin: 0; font-size: 20px;">NexaFlow Costa Rica</h2>
        <p style="margin: 4px 0 0; font-size: 12px; color: #C7D2FE;">Conectamos talento, impulsamos futuro.</p>
      </div>
      <div style="border: 1px solid #E2E8F0; border-top: none; padding: 24px; border-radius: 0 0 12px 12px;">
        <p>Hola <strong>${nombre || 'usuario'}</strong>,</p>
        <p>Recibimos una solicitud para restablecer la contraseña de tu cuenta.</p>
        <p style="margin: 20px 0;">
          <a href="${resetUrl}" style="background: #4338CA; color: #FFFFFF; text-decoration: none; padding: 12px 20px; border-radius: 8px; font-weight: 600;">
            Restablecer contraseña
          </a>
        </p>
        <p style="font-size: 12px; color: #475569;">Este enlace expira en 30 minutos. Si no solicitaste este cambio, ignora este mensaje.</p>
      </div>
    </div>
  `;

  return sendMail({ to, subject, text, html });
};

const sendArcoDeletionNotice = async ({ to, nombre, modo, auditoriaId }) => {
  const accion = modo === 'eliminar' ? 'eliminación definitiva' : 'anonimización';
  const subject = `NexaFlow Costa Rica — Confirmación de ${accion} (Derechos ARCO)`;
  const text = [
    `Hola ${nombre || 'titular'},`,
    '',
    `Confirmamos que tu solicitud de ${accion} de cuenta bajo la Ley N.º 8968 (Costa Rica) fue ejecutada exitosamente.`,
    `Referencia de auditoría legal: #${auditoriaId || 'N/A'}`,
    '',
    'Solo se conservan registros mínimos anonimizados de cumplimiento legal según la normativa vigente.',
  ].join('\n');

  const html = `
    <div style="font-family: Inter, Arial, sans-serif; color: #0F172A; max-width: 560px; margin: 0 auto;">
      <div style="background: #1E1B4B; color: #FFFFFF; padding: 20px 24px; border-radius: 12px 12px 0 0;">
        <h2 style="margin: 0; font-size: 20px;">NexaFlow Costa Rica — Derechos ARCO</h2>
      </div>
      <div style="border: 1px solid #E2E8F0; border-top: none; padding: 24px; border-radius: 0 0 12px 12px;">
        <p>Hola <strong>${nombre || 'titular'}</strong>,</p>
        <p>Confirmamos que tu solicitud de <strong>${accion}</strong> bajo la <strong>Ley N.º 8968</strong> se completó correctamente.</p>
        <p style="font-size: 13px; color: #334155;">Referencia de auditoría legal: <code>#${auditoriaId || 'N/A'}</code></p>
        <p style="font-size: 12px; color: #64748B;">Únicamente se conserva el comprobante anonimizado requerido por ley.</p>
      </div>
    </div>
  `;

  return sendMail({ to, subject, text, html });
};

module.exports = {
  isSmtpConfigured,
  sendMail,
  sendPasswordResetEmail,
  sendArcoDeletionNotice,
  resetTransporterCache,
};
