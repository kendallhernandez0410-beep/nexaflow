const fs = require('fs');
const path = require('path');
const express = require('express');
const cors = require('cors');
const cookieParser = require('cookie-parser');
const helmet = require('helmet');
const morgan = require('morgan');
const rateLimit = require('express-rate-limit');
const swaggerUi = require('swagger-ui-express');
const env = require('./config/env');
const swaggerSpec = require('./config/swaggerSpec');
const apiRoutes = require('./routes');
const { notFoundHandler, errorHandler } = require('./middlewares/errorHandler');
const csrfOriginMiddleware = require('./middlewares/csrfOriginMiddleware');

const app = express();

app.set('trust proxy', 1);

// Seguridad HTTP estricta (anti-clickjacking, Referrer-Policy, nosniff, HSTS) y CORS
app.disable('x-powered-by');
app.use(
  helmet({
    contentSecurityPolicy: false,
    crossOriginResourcePolicy: { policy: 'cross-origin' },
    frameguard: { action: 'deny' },
    referrerPolicy: { policy: 'strict-origin-when-cross-origin' },
    hsts: env.nodeEnv === 'production' ? { maxAge: 31536000, includeSubDomains: true } : false,
  })
);
const allowedCorsOrigins = new Set(
  [
    ...String(env.corsOrigin || '')
      .split(',')
      .map((o) => o.trim().replace(/\/$/, ''))
      .filter(Boolean),
    process.env.RENDER_EXTERNAL_URL
      ? String(process.env.RENDER_EXTERNAL_URL).trim().replace(/\/$/, '')
      : null,
  ].filter(Boolean)
);

app.use(
  cors({
    origin: (origin, callback) => {
      if (!origin || allowedCorsOrigins.has(origin.replace(/\/$/, ''))) {
        return callback(null, true);
      }
      return callback(null, false);
    },
    credentials: true,
  })
);

// Limitador básico de peticiones para mitigar abuso y fuerza bruta
const limiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 300,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    ok: false,
    error: {
      code: 'TOO_MANY_REQUESTS',
      message: 'Demasiadas solicitudes desde esta IP, intenta nuevamente más tarde.',
    },
  },
});
app.use('/api', limiter);

// Parsers, protección CSRF para cookies httpOnly y logging
app.use(cookieParser());
app.use(csrfOriginMiddleware);
app.use(express.json({ limit: '2mb' }));
app.use(express.urlencoded({ extended: true }));

if (env.nodeEnv !== 'test') {
  app.use(morgan('dev'));
}

// Nota de seguridad: los CVs PDF NO se exponen como estáticos públicos en /uploads;
// se sirven únicamente vía GET /api/candidatos/:id_postulacion/cv (autenticado por rol).

// Documentación interactiva OpenAPI / Swagger
app.get('/api/docs.json', (req, res) => res.status(200).json(swaggerSpec));
app.use('/api/docs', swaggerUi.serve, swaggerUi.setup(swaggerSpec, { customSiteTitle: 'NexaFlow API Docs' }));

// Rutas principales versionadas (y alias /api para compatibilidad con el frontend)
app.use('/api/v1', apiRoutes);
app.use('/api', apiRoutes);

// En despliegue unificado (una sola URL en Render), servir el SPA compilado de frontend/dist
const frontendDistPath = path.resolve(__dirname, '../../frontend/dist');
const frontendIndexPath = path.join(frontendDistPath, 'index.html');
const hasUnifiedFrontend = env.nodeEnv !== 'test' && fs.existsSync(frontendIndexPath);

if (hasUnifiedFrontend) {
  app.use(express.static(frontendDistPath));
  app.get('*', (req, res, next) => {
    if (req.path.startsWith('/api')) return next();
    return res.sendFile(frontendIndexPath);
  });
} else {
  // Ruta raíz informativa cuando el backend corre desacoplado
  app.get('/', (req, res) => {
    res.status(200).json({
      ok: true,
      servicio: 'NexaFlow Backend API',
      version: '1.0.0',
      health: '/api/v1/health',
      docs: '/api/docs',
    });
  });
}

// Manejo centralizado de 404 y errores
app.use(notFoundHandler);
app.use(errorHandler);

module.exports = app;
