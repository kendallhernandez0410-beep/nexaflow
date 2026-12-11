-- ============================================================================
-- Migración idempotente: tabla reportes_vacantes_postulaciones (MySQL 8.0+)
-- Almacena snapshots diarios por empresa (id_empresa) y global (id_empresa NULL).
-- ============================================================================

CREATE TABLE IF NOT EXISTS reportes_vacantes_postulaciones (
  id INT AUTO_INCREMENT PRIMARY KEY,
  id_empresa INT NULL,
  alcance_clave VARCHAR(40) NOT NULL DEFAULT 'global',
  fecha_corte DATE NOT NULL,
  generado_en DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  datos JSON NOT NULL,
  UNIQUE KEY uq_reportes_vp_alcance_fecha (alcance_clave, fecha_corte),
  UNIQUE KEY uq_reportes_vp_empresa_fecha (id_empresa, fecha_corte),
  INDEX idx_reportes_vp_alcance_generado (alcance_clave, generado_en),
  CONSTRAINT fk_reportes_vp_empresa
    FOREIGN KEY (id_empresa) REFERENCES empresas(id_empresa)
    ON UPDATE CASCADE
    ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
