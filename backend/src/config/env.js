const path = require('path');
const dotenv = require('dotenv');

dotenv.config({ path: path.resolve(__dirname, '../../.env') });

const toInt = (value, fallback) => {
  const parsed = Number.parseInt(value, 10);
  return Number.isNaN(parsed) ? fallback : parsed;
};

const toFloat = (value, fallback) => {
  const parsed = Number.parseFloat(value);
  return Number.isNaN(parsed) ? fallback : parsed;
};

const nodeEnv = process.env.NODE_ENV || 'development';
const isProd = nodeEnv === 'production';

if (isProd && (!process.env.JWT_SECRET || process.env.JWT_SECRET.length < 32)) {
  throw new Error(
    '[Seguridad Crítica] JWT_SECRET es obligatorio en producción y debe tener al menos 32 caracteres.'
  );
}

const env = {
  nodeEnv,
  port: toInt(process.env.PORT, 4000),
  corsOrigin:
    process.env.CORS_ORIGIN ||
    process.env.RENDER_EXTERNAL_URL ||
    (isProd ? 'https://nexaflow.cr' : 'http://localhost:5173'),

  db: {
    host: process.env.DB_HOST || 'localhost',
    port: toInt(process.env.DB_PORT, 3306),
    database: process.env.DB_NAME || 'nexaflow',
    user: process.env.DB_USER || 'root',
    password: process.env.DB_PASSWORD ?? (isProd ? '' : '1234'),
    ssl: String(process.env.DB_SSL || '').toLowerCase() === 'true',
    sslCa: process.env.DB_SSL_CA
      ? String(process.env.DB_SSL_CA).replace(/\\n/g, '\n').trim()
      : '',
    sslRejectUnauthorized:
      String(process.env.DB_SSL_REJECT_UNAUTHORIZED ?? 'true').toLowerCase() !== 'false',
  },

  auth: {
    jwtSecret:
      process.env.JWT_SECRET ||
      (isProd ? '' : 'nexaflow-dev-secret-solo-desarrollo-local'),
    jwtExpiresIn: process.env.JWT_EXPIRES_IN || '8h',
    bcryptSaltRounds: toInt(process.env.BCRYPT_SALT_ROUNDS, 12),
    cookieSameSite: (() => {
      const raw = String(process.env.COOKIE_SAMESITE || 'lax').trim().toLowerCase();
      return ['lax', 'strict', 'none'].includes(raw) ? raw : 'lax';
    })(),
  },

  legal: {
    privacyPolicyVersion: process.env.PRIVACY_POLICY_VERSION || 'v1.0-ley-8968',
  },

  ai: {
    apiKey: process.env.OPENROUTER_API_KEY || process.env.AI_API_KEY || '',
    geminiApiKey: process.env.GEMINI_API_KEY || '',
    openrouterApiKey: process.env.OPENROUTER_API_KEY || process.env.AI_API_KEY || '',
    groqApiKey: process.env.GROQ_API_KEY || '',
    baseURL: process.env.AI_BASE_URL || 'https://openrouter.ai/api/v1',
    model: process.env.AI_MODEL || 'openrouter/free',
    appUrl: process.env.AI_APP_URL || 'https://nexaflow.cr',
    appName: process.env.AI_APP_NAME || 'NexaFlow ATS',
  },

  bccr: {
    apiUrl:
      process.env.BCCR_API_URL ||
      'https://gee.bccr.fi.cr/Indicadores/Suscripciones/WS/wsindicadoreseconomicos.asmx/ObtenerIndicadoresEconomicosXML',
    email: process.env.BCCR_EMAIL || '',
    token: process.env.BCCR_TOKEN || '',
    nombre: process.env.BCCR_NOMBRE || 'NexaFlow',
    fallbackCompra: toFloat(process.env.BCCR_FALLBACK_COMPRA, 510.0),
    fallbackVenta: toFloat(process.env.BCCR_FALLBACK_VENTA, 518.0),
  },

  hacienda: {
    apiUrl: process.env.HACIENDA_API_URL || 'https://api.hacienda.go.cr/fe/ae',
  },

  googleDrive: {
    apiKey: process.env.GOOGLE_DRIVE_API_KEY || '',
    folderId: process.env.GOOGLE_DRIVE_FOLDER_ID || '',
    uploadWebhookUrl: process.env.GOOGLE_DRIVE_UPLOAD_WEBHOOK_URL || '',
    serviceAccountJson: process.env.GOOGLE_DRIVE_SERVICE_ACCOUNT_JSON || '',
  },

  n8n: {
    baseUrl: process.env.N8N_WEBHOOK_BASE_URL || '',
    cvProcessingPath: process.env.N8N_WEBHOOK_CV_PROCESSING || '/nexaflow-nueva-postulacion',
    kanbanUpdatePath: process.env.N8N_WEBHOOK_KANBAN_UPDATE || '/nexaflow-cambio-etapa',
    dailySyncPath: process.env.N8N_WEBHOOK_DAILY_SYNC || '/nexaflow-daily-sync',
    webhookSecret: process.env.N8N_WEBHOOK_SECRET || '',
  },

  smtp: {
    host: process.env.SMTP_HOST || '',
    port: toInt(process.env.SMTP_PORT, 587),
    secure: process.env.SMTP_SECURE === 'true',
    user: process.env.SMTP_USER || '',
    pass: process.env.SMTP_PASS || '',
    from: process.env.SMTP_FROM || 'NexaFlow Costa Rica <no-reply@nexaflow.cr>',
    frontendUrl: process.env.FRONTEND_URL || (isProd ? 'https://nexaflow.cr' : 'http://localhost:5173'),
  },
};

module.exports = env;
