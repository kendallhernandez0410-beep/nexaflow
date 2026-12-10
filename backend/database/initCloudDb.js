/**
 * Inicializa el esquema (18 tablas 3FN) y el catálogo base (seed.sql) en una instancia
 * MySQL en la nube (Aiven, TiDB Cloud, Railway, etc.) usando las variables de backend/.env.
 *
 * Reemplaza automáticamente `USE nexaflow;` por el `DB_NAME` real del proveedor (ej. `defaultdb`).
 * Uso: node backend/database/initCloudDb.js
 */
const fs = require('fs');
const path = require('path');
const mysql = require('mysql2/promise');
const env = require('../src/config/env');

const adaptSqlForTargetDb = (sqlText, dbName) => {
  const safeDb = String(dbName || 'nexaflow').replace(/[^a-zA-Z0-9_]/g, '');
  return sqlText
    .replace(/CREATE\s+DATABASE\s+IF\s+NOT\s+EXISTS\s+nexaflow[^;]*;/gi, '')
    .replace(/USE\s+nexaflow\s*;/gi, `USE \`${safeDb}\`;`);
};

async function main() {
  const connectionConfig = {
    host: env.db.host,
    port: Number(env.db.port) || 3306,
    user: env.db.user,
    password: env.db.password,
    database: env.db.database,
    multipleStatements: true,
    charset: 'utf8mb4',
    ...(env.db.ssl ? { ssl: { rejectUnauthorized: env.db.sslRejectUnauthorized } } : {}),
  };

  console.log(`[Cloud DB] Conectando a MySQL en ${env.db.host}:${env.db.port}/${env.db.database} (SSL=${env.db.ssl})...`);
  const conn = await mysql.createConnection(connectionConfig);

  try {
    const schemaPath = path.resolve(__dirname, 'schema.sql');
    const seedPath = path.resolve(__dirname, 'seed.sql');

    const schemaSql = adaptSqlForTargetDb(fs.readFileSync(schemaPath, 'utf8'), env.db.database);
    const seedSql = adaptSqlForTargetDb(fs.readFileSync(seedPath, 'utf8'), env.db.database);

    console.log('[Cloud DB] Ejecutando schema.sql (18 tablas en 3FN)...');
    await conn.query(schemaSql);

    console.log('[Cloud DB] Ejecutando seed.sql (roles, empresas, vacantes, evaluaciones y BCCR)...');
    await conn.query(seedSql);

    const [tables] = await conn.query('SHOW TABLES');
    console.log(`[Cloud DB] ¡Listo! ${tables.length} tabla(s) verificadas en ${env.db.database}.`);
  } finally {
    await conn.end();
  }
}

main().catch((err) => {
  console.error('[Cloud DB] Error inicializando MySQL en la nube:', err.message);
  process.exit(1);
});
