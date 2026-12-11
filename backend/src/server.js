const app = require('./app');
const env = require('./config/env');
const db = require('./config/db');
const {
  startDailyReportScheduler,
  stopDailyReportScheduler,
} = require('./services/adminVacanciesReportService');

const startServer = async () => {
  try {
    const dbCheck = await db.testConnection();
    console.log(`[MySQL] Conexión verificada. Hora del servidor: ${dbCheck.server_time}`);
  } catch (error) {
    console.warn(
      `[MySQL] No se pudo verificar conexión al iniciar (${error.message}). El servidor continuará en escucha.`
    );
  }

  const server = app.listen(env.port, () => {
    console.log(`[NexaFlow] API corriendo en http://localhost:${env.port}/api/v1 (${env.nodeEnv})`);
    startDailyReportScheduler();
  });

  server.on('error', (error) => {
    if (error.code === 'EADDRINUSE') {
      console.error(`[NexaFlow] Error: el puerto ${env.port} ya está en uso.`);
    } else {
      console.error('[NexaFlow] Error al iniciar el servidor HTTP:', error.message);
    }
    process.exit(1);
  });

  const gracefulShutdown = async (signal) => {
    console.log(`[NexaFlow] Señal ${signal} recibida. Cerrando servidor...`);
    stopDailyReportScheduler();
    server.close(async () => {
      await db.pool.end();
      process.exit(0);
    });
  };

  process.on('SIGINT', () => gracefulShutdown('SIGINT'));
  process.on('SIGTERM', () => gracefulShutdown('SIGTERM'));
};

startServer();
