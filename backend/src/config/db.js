const mysql = require('mysql2/promise');
const env = require('./env');

const poolConfig = {
  host: env.db.host,
  port: Number(env.db.port) || 3306,
  user: env.db.user,
  password: env.db.password,
  database: env.db.database,
  waitForConnections: true,
  connectionLimit: 10,
  queueLimit: 0,
  charset: 'utf8mb4',
};

if (env.db.ssl) {
  if (env.db.sslCa) {
    poolConfig.ssl = {
      ca: env.db.sslCa,
      rejectUnauthorized: true,
    };
  } else {
    // Aiven usa una CA autofirmada por proyecto: exige DB_SSL_CA para validar cadena TLS
    const isAivenWithoutCa = /\.aivencloud\.com$/i.test(String(env.db.host || ''));
    poolConfig.ssl = {
      rejectUnauthorized: isAivenWithoutCa ? false : env.db.sslRejectUnauthorized,
    };
  }
}

const pool = mysql.createPool(poolConfig);

// Verificar conexión al iniciar (omitido en modo test para no abrir sockets)
if (env.nodeEnv !== 'test') {
  pool
    .getConnection()
    .then((connection) => {
      console.log(`✅ Conectado exitosamente a la base de datos MySQL: ${env.db.database}`);
      connection.release();
    })
    .catch((error) => {
      console.error('❌ Error al conectar con MySQL:', error.message);
    });
}

/**
 * Ejecuta una consulta SQL parametrizada (?) contra el pool de MySQL.
 * Devuelve { rows } para mantener compatibilidad limpia en la capa de modelos.
 */
const query = async (sql, params = []) => {
  const [rows] = await pool.execute(sql, params);
  return { rows };
};

/**
 * Ejecuta un callback dentro de una transacción ACID en MySQL.
 */
const withTransaction = async (callback) => {
  const connection = await pool.getConnection();
  const txClient = {
    query: async (sql, params = []) => {
      const [rows] = await connection.execute(sql, params);
      return { rows };
    },
    connection,
  };

  try {
    await connection.beginTransaction();
    const result = await callback(txClient);
    await connection.commit();
    return result;
  } catch (error) {
    await connection.rollback();
    throw error;
  } finally {
    connection.release();
  }
};

const testConnection = async () => {
  const [rows] = await pool.query('SELECT NOW() AS server_time');
  return rows[0];
};

module.exports = {
  pool,
  query,
  withTransaction,
  testConnection,
};
