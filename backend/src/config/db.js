const { Pool } = require('pg');
const env = require('./env');

const pool = new Pool({
  host: env.db.host,
  port: env.db.port,
  database: env.db.database,
  user: env.db.user,
  password: env.db.password,
  ssl: env.db.ssl ? { rejectUnauthorized: false } : false,
  max: 20,
  idleTimeoutMillis: 30000,
  connectionTimeoutMillis: 5000,
});

pool.on('error', (err) => {
  console.error('[PostgreSQL] Error inesperado en cliente inactivo:', err.message);
});

/**
 * Ejecuta una consulta SQL parametrizada contra el pool de PostgreSQL.
 * @param {string} text Consulta SQL con placeholders ($1, $2, ...)
 * @param {Array} params Parámetros seguros
 */
const query = (text, params = []) => pool.query(text, params);

/**
 * Ejecuta un callback dentro de una transacción ACID (BEGIN / COMMIT / ROLLBACK).
 * @param {(client: import('pg').PoolClient) => Promise<any>} callback
 */
const withTransaction = async (callback) => {
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    const result = await callback(client);
    await client.query('COMMIT');
    return result;
  } catch (error) {
    await client.query('ROLLBACK');
    throw error;
  } finally {
    client.release();
  }
};

const testConnection = async () => {
  const { rows } = await pool.query('SELECT NOW() AS server_time');
  return rows[0];
};

module.exports = {
  pool,
  query,
  withTransaction,
  testConnection,
};
