-- ============================================================================
-- NexaFlow ATS - Esquema MySQL 8+ (utf8mb4)
-- Cumplimiento Ley N.º 8968 (Protección de la Persona frente al Tratamiento
-- de sus Datos Personales - Costa Rica)
-- ============================================================================

CREATE DATABASE IF NOT EXISTS nexaflow
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;

USE nexaflow;

-- 1. Usuarios (Candidatos, Reclutadores y Administradores)
CREATE TABLE IF NOT EXISTS usuarios (
  id CHAR(36) PRIMARY KEY,
  nombre_completo VARCHAR(150) NOT NULL,
  correo VARCHAR(180) NOT NULL UNIQUE,
  password_hash VARCHAR(255) NOT NULL,
  rol ENUM('candidato', 'reclutador', 'admin') NOT NULL DEFAULT 'candidato',
  telefono VARCHAR(30) NULL,
  cedula VARCHAR(30) NULL,
  cv_texto LONGTEXT NULL,
  habilidades JSON NULL,
  acepto_politica_privacidad BOOLEAN NOT NULL DEFAULT FALSE,
  version_politica_privacidad VARCHAR(50) NULL,
  fecha_aceptacion_politica DATETIME NULL,
  estado ENUM('activo', 'anonimizado', 'eliminado') NOT NULL DEFAULT 'activo',
  creado_en DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  actualizado_en DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  INDEX idx_usuarios_correo (correo),
  INDEX idx_usuarios_rol (rol)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 2. Auditoría Legal (Ley N.º 8968 y Derechos ARCO)
CREATE TABLE IF NOT EXISTS auditoria_legal (
  id CHAR(36) PRIMARY KEY,
  usuario_id CHAR(36) NULL,
  accion VARCHAR(80) NOT NULL,
  ley_referencia VARCHAR(100) NOT NULL DEFAULT 'Ley N.º 8968 (Costa Rica)',
  version_politica VARCHAR(50) NULL,
  ip_origen VARCHAR(64) NULL,
  user_agent TEXT NULL,
  detalles JSON NULL,
  creado_en DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  INDEX idx_auditoria_legal_usuario (usuario_id),
  INDEX idx_auditoria_legal_accion (accion),
  CONSTRAINT fk_auditoria_usuario
    FOREIGN KEY (usuario_id) REFERENCES usuarios(id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 3. Vacantes
CREATE TABLE IF NOT EXISTS vacantes (
  id CHAR(36) PRIMARY KEY,
  reclutador_id CHAR(36) NULL,
  titulo VARCHAR(180) NOT NULL,
  descripcion TEXT NOT NULL,
  requisitos TEXT NULL,
  salario_min_crc DECIMAL(12, 2) NULL,
  salario_max_crc DECIMAL(12, 2) NULL,
  moneda VARCHAR(10) NOT NULL DEFAULT 'CRC',
  ubicacion VARCHAR(150) NULL,
  estado ENUM('borrador', 'abierta', 'pausada', 'cerrada') NOT NULL DEFAULT 'abierta',
  creado_en DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  actualizado_en DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  CONSTRAINT fk_vacantes_reclutador
    FOREIGN KEY (reclutador_id) REFERENCES usuarios(id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 4. Postulaciones (Kanban de selección)
CREATE TABLE IF NOT EXISTS postulaciones (
  id CHAR(36) PRIMARY KEY,
  vacante_id CHAR(36) NOT NULL,
  candidato_id CHAR(36) NOT NULL,
  etapa_kanban ENUM('postulado', 'revision_cv', 'prueba_tecnica', 'entrevista', 'oferta', 'contratado', 'descartado')
    NOT NULL DEFAULT 'postulado',
  puntaje_compatibilidad DECIMAL(5, 2) NULL,
  cv_snapshot LONGTEXT NULL,
  notas TEXT NULL,
  creado_en DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  actualizado_en DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  UNIQUE KEY uq_postulacion_vacante_candidato (vacante_id, candidato_id),
  INDEX idx_postulaciones_vacante (vacante_id),
  INDEX idx_postulaciones_candidato (candidato_id),
  CONSTRAINT fk_postulaciones_vacante
    FOREIGN KEY (vacante_id) REFERENCES vacantes(id) ON DELETE CASCADE,
  CONSTRAINT fk_postulaciones_candidato
    FOREIGN KEY (candidato_id) REFERENCES usuarios(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 5. Bitácora de los 8 Agentes de IA
CREATE TABLE IF NOT EXISTS bitacora_agentes_ia (
  id CHAR(36) PRIMARY KEY,
  usuario_id CHAR(36) NULL,
  agente VARCHAR(80) NOT NULL,
  modelo VARCHAR(120) NOT NULL,
  prompt_resumen TEXT NULL,
  entrada JSON NULL,
  salida JSON NULL,
  tokens_entrada INT NOT NULL DEFAULT 0,
  tokens_salida INT NOT NULL DEFAULT 0,
  tokens_totales INT NOT NULL DEFAULT 0,
  latencia_ms INT NOT NULL DEFAULT 0,
  estado ENUM('exito', 'error') NOT NULL DEFAULT 'exito',
  error_mensaje TEXT NULL,
  creado_en DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  INDEX idx_bitacora_ia_agente (agente),
  INDEX idx_bitacora_ia_usuario (usuario_id),
  CONSTRAINT fk_bitacora_ia_usuario
    FOREIGN KEY (usuario_id) REFERENCES usuarios(id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 6. Registro de Webhooks n8n
CREATE TABLE IF NOT EXISTS webhook_eventos (
  id CHAR(36) PRIMARY KEY,
  direccion ENUM('entrante', 'saliente') NOT NULL,
  evento VARCHAR(100) NOT NULL,
  origen VARCHAR(100) NOT NULL DEFAULT 'n8n',
  payload JSON NULL,
  estado VARCHAR(30) NOT NULL DEFAULT 'procesado',
  respuesta JSON NULL,
  creado_en DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
