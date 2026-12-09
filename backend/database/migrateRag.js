/**
 * Migración idempotente para habilitar el sistema RAG (documentos_rag)
 * y la memoria persistente de entrevistas (historial_entrevistas_ia).
 */
const db = require('../src/config/db');

async function migrateRagTables() {
  await db.query(`
    CREATE TABLE IF NOT EXISTS documentos_rag (
      id_fragmento INT AUTO_INCREMENT PRIMARY KEY,
      id_empresa INT NULL,
      drive_file_id VARCHAR(120) NOT NULL,
      nombre_documento VARCHAR(200) NOT NULL,
      categoria ENUM('entrevistas', 'politicas_empresa', 'legal_cr', 'general') NOT NULL DEFAULT 'entrevistas',
      numero_chunk INT NOT NULL,
      contenido TEXT NOT NULL,
      fecha_sincronizacion TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
      INDEX idx_documentos_rag_empresa (id_empresa),
      INDEX idx_documentos_rag_file (drive_file_id),
      INDEX idx_documentos_rag_categoria (categoria),
      FULLTEXT INDEX ftx_documentos_rag_contenido (contenido, nombre_documento)
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
  `);

  try {
    await db.query('ALTER TABLE documentos_rag ADD COLUMN id_empresa INT NULL AFTER id_fragmento');
  } catch (_) {
    // Columna ya existente
  }
  try {
    await db.query('CREATE INDEX idx_documentos_rag_empresa ON documentos_rag (id_empresa)');
  } catch (_) {
    // Índice ya existente
  }

  await db.query(`
    CREATE TABLE IF NOT EXISTS historial_entrevistas_ia (
      id_mensaje INT AUTO_INCREMENT PRIMARY KEY,
      id_usuario INT NOT NULL,
      id_vacante INT NULL,
      rol ENUM('user', 'assistant') NOT NULL,
      contenido TEXT NOT NULL,
      fecha TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
      INDEX idx_historial_entrevistas_usuario_fecha (id_usuario, fecha),
      INDEX idx_historial_entrevistas_vacante (id_vacante),
      CONSTRAINT fk_historial_entrevistas_usuario
        FOREIGN KEY (id_usuario) REFERENCES usuarios(id_usuario)
        ON UPDATE CASCADE
        ON DELETE CASCADE
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
  `);

  console.log('[RAG Migration] Tablas documentos_rag e historial_entrevistas_ia verificadas.');
}

if (require.main === module) {
  migrateRagTables()
    .then(() => process.exit(0))
    .catch((err) => {
      console.error('[RAG Migration] Error:', err.message);
      process.exit(1);
    });
}

module.exports = { migrateRagTables };
