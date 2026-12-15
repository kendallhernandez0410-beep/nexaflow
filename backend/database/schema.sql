-- ============================================================================
-- NexaFlow Costa Rica — Esquema Relacional MySQL 8.0+ (Tercera Forma Normal - 3FN)
-- Motor: InnoDB | Charset: utf8mb4 | Collation: utf8mb4_unicode_ci
-- Cumplimiento: Ley N.º 8968 (Protección de Datos Personales - Costa Rica)
-- ============================================================================

CREATE DATABASE IF NOT EXISTS nexaflow
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;

USE nexaflow;

SET FOREIGN_KEY_CHECKS = 0;

DROP TABLE IF EXISTS historial_chatbots_ia;
DROP TABLE IF EXISTS reportes_vacantes_postulaciones;
DROP TABLE IF EXISTS historial_entrevistas_ia;
DROP TABLE IF EXISTS documentos_rag;
DROP TABLE IF EXISTS tokens_recuperacion;
DROP TABLE IF EXISTS tokens_revocados;
DROP TABLE IF EXISTS webhook_eventos;
DROP TABLE IF EXISTS tipo_cambio_bccr;
DROP TABLE IF EXISTS bitacora_agentes_ia;
DROP TABLE IF EXISTS auditoria_legal;
DROP TABLE IF EXISTS mensajes;
DROP TABLE IF EXISTS resultados_evaluaciones;
DROP TABLE IF EXISTS evaluaciones;
DROP TABLE IF EXISTS entrevistas;
DROP TABLE IF EXISTS vacantes_guardadas;
DROP TABLE IF EXISTS postulaciones;
DROP TABLE IF EXISTS vacantes;
DROP TABLE IF EXISTS empresas;
DROP TABLE IF EXISTS candidatos;
DROP TABLE IF EXISTS usuarios;
DROP TABLE IF EXISTS roles;

SET FOREIGN_KEY_CHECKS = 1;

-- ----------------------------------------------------------------------------
-- 1. roles
-- ----------------------------------------------------------------------------
CREATE TABLE roles (
  id_rol INT AUTO_INCREMENT PRIMARY KEY,
  nombre ENUM('candidato', 'reclutador', 'admin') NOT NULL UNIQUE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ----------------------------------------------------------------------------
-- 2. usuarios
-- ----------------------------------------------------------------------------
CREATE TABLE usuarios (
  id_usuario INT AUTO_INCREMENT PRIMARY KEY,
  id_rol INT NOT NULL,
  id_empresa INT NULL,
  nombre VARCHAR(150) NOT NULL,
  correo VARCHAR(180) NOT NULL UNIQUE,
  hash_clave VARCHAR(255) NOT NULL,
  estado ENUM('activo', 'inactivo', 'eliminado') NOT NULL DEFAULT 'activo',
  fecha_registro TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  INDEX idx_usuarios_rol (id_rol),
  INDEX idx_usuarios_empresa (id_empresa),
  INDEX idx_usuarios_estado (estado),
  CONSTRAINT fk_usuarios_rol
    FOREIGN KEY (id_rol) REFERENCES roles(id_rol)
    ON UPDATE CASCADE
    ON DELETE RESTRICT
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ----------------------------------------------------------------------------
-- 3. candidatos (relación 1:1 con usuarios)
-- ----------------------------------------------------------------------------
CREATE TABLE candidatos (
  id_candidato INT AUTO_INCREMENT PRIMARY KEY,
  id_usuario INT NOT NULL UNIQUE,
  cedula VARCHAR(30) NULL UNIQUE,
  telefono VARCHAR(30) NULL,
  ubicacion VARCHAR(150) NULL,
  titular VARCHAR(180) NULL,
  resumen TEXT NULL,
  habilidades_json JSON NULL,
  url_cv_pdf VARCHAR(500) NULL,
  INDEX idx_candidatos_ubicacion (ubicacion),
  CONSTRAINT fk_candidatos_usuario
    FOREIGN KEY (id_usuario) REFERENCES usuarios(id_usuario)
    ON UPDATE CASCADE
    ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ----------------------------------------------------------------------------
-- 4. empresas
-- ----------------------------------------------------------------------------
CREATE TABLE empresas (
  id_empresa INT AUTO_INCREMENT PRIMARY KEY,
  nombre VARCHAR(180) NOT NULL,
  cedula_juridica VARCHAR(30) NOT NULL UNIQUE,
  estado_tributario_hacienda VARCHAR(100) NULL,
  fecha_validacion TIMESTAMP NULL DEFAULT NULL,
  INDEX idx_empresas_estado_tributario (estado_tributario_hacienda)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

ALTER TABLE usuarios
  ADD CONSTRAINT fk_usuarios_empresa
    FOREIGN KEY (id_empresa) REFERENCES empresas(id_empresa)
    ON UPDATE CASCADE
    ON DELETE SET NULL;

-- ----------------------------------------------------------------------------
-- 5. vacantes
-- ----------------------------------------------------------------------------
CREATE TABLE vacantes (
  id_vacante INT AUTO_INCREMENT PRIMARY KEY,
  id_empresa INT NOT NULL,
  titulo VARCHAR(180) NOT NULL,
  descripcion TEXT NOT NULL,
  area VARCHAR(120) NOT NULL,
  modalidad ENUM('Remoto', 'Híbrido', 'Presencial') NOT NULL DEFAULT 'Híbrido',
  ubicacion VARCHAR(150) NOT NULL,
  salario_min DECIMAL(12, 2) NULL,
  salario_max DECIMAL(12, 2) NULL,
  moneda VARCHAR(10) NOT NULL DEFAULT 'CRC',
  estado ENUM('Activa', 'Pausada', 'Cerrada') NOT NULL DEFAULT 'Activa',
  fecha_publicacion TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  INDEX idx_vacantes_empresa (id_empresa),
  INDEX idx_vacantes_estado_modalidad (estado, modalidad),
  INDEX idx_vacantes_area (area),
  CONSTRAINT fk_vacantes_empresa
    FOREIGN KEY (id_empresa) REFERENCES empresas(id_empresa)
    ON UPDATE CASCADE
    ON DELETE RESTRICT
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ----------------------------------------------------------------------------
-- 6. postulaciones (embudo Kanban)
-- ----------------------------------------------------------------------------
CREATE TABLE postulaciones (
  id_postulacion INT AUTO_INCREMENT PRIMARY KEY,
  id_candidato INT NOT NULL,
  id_vacante INT NOT NULL,
  fecha_envio TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  etapa_actual ENUM('Postulados', 'Preselección', 'Entrevista', 'Oferta') NOT NULL DEFAULT 'Postulados',
  puntaje_ia INT NULL CHECK (puntaje_ia >= 0 AND puntaje_ia <= 100),
  notas_reclutador TEXT NULL,
  UNIQUE KEY uq_postulacion_candidato_vacante (id_candidato, id_vacante),
  INDEX idx_postulaciones_vacante_etapa (id_vacante, etapa_actual),
  INDEX idx_postulaciones_puntaje (puntaje_ia),
  CONSTRAINT fk_postulaciones_candidato
    FOREIGN KEY (id_candidato) REFERENCES candidatos(id_candidato)
    ON UPDATE CASCADE
    ON DELETE CASCADE,
  CONSTRAINT fk_postulaciones_vacante
    FOREIGN KEY (id_vacante) REFERENCES vacantes(id_vacante)
    ON UPDATE CASCADE
    ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ----------------------------------------------------------------------------
-- 7. vacantes_guardadas
-- ----------------------------------------------------------------------------
CREATE TABLE vacantes_guardadas (
  id_guardada INT AUTO_INCREMENT PRIMARY KEY,
  id_candidato INT NOT NULL,
  id_vacante INT NOT NULL,
  fecha_guardado TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  UNIQUE KEY uq_guardada_candidato_vacante (id_candidato, id_vacante),
  INDEX idx_guardadas_vacante (id_vacante),
  CONSTRAINT fk_guardadas_candidato
    FOREIGN KEY (id_candidato) REFERENCES candidatos(id_candidato)
    ON UPDATE CASCADE
    ON DELETE CASCADE,
  CONSTRAINT fk_guardadas_vacante
    FOREIGN KEY (id_vacante) REFERENCES vacantes(id_vacante)
    ON UPDATE CASCADE
    ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ----------------------------------------------------------------------------
-- 8. entrevistas
-- ----------------------------------------------------------------------------
CREATE TABLE entrevistas (
  id_entrevista INT AUTO_INCREMENT PRIMARY KEY,
  id_postulacion INT NOT NULL,
  fecha_hora DATETIME NOT NULL,
  modalidad VARCHAR(50) NOT NULL DEFAULT 'Virtual',
  enlace_sala VARCHAR(500) NULL,
  entrevistador VARCHAR(150) NOT NULL,
  estado ENUM('Pendiente', 'Confirmada', 'Completada', 'Cancelada') NOT NULL DEFAULT 'Pendiente',
  INDEX idx_entrevistas_postulacion (id_postulacion),
  INDEX idx_entrevistas_fecha_estado (fecha_hora, estado),
  CONSTRAINT fk_entrevistas_postulacion
    FOREIGN KEY (id_postulacion) REFERENCES postulaciones(id_postulacion)
    ON UPDATE CASCADE
    ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ----------------------------------------------------------------------------
-- 9. evaluaciones
-- ----------------------------------------------------------------------------
CREATE TABLE evaluaciones (
  id_evaluacion INT AUTO_INCREMENT PRIMARY KEY,
  id_empresa INT NULL,
  titulo VARCHAR(180) NOT NULL,
  area VARCHAR(120) NOT NULL,
  duracion_minutos INT NOT NULL DEFAULT 20,
  preguntas_json JSON NOT NULL,
  fecha_creacion TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  INDEX idx_evaluaciones_empresa (id_empresa),
  INDEX idx_evaluaciones_area (area),
  CONSTRAINT fk_evaluaciones_empresa
    FOREIGN KEY (id_empresa) REFERENCES empresas(id_empresa)
    ON UPDATE CASCADE
    ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ----------------------------------------------------------------------------
-- 10. resultados_evaluaciones
-- ----------------------------------------------------------------------------
CREATE TABLE resultados_evaluaciones (
  id_resultado INT AUTO_INCREMENT PRIMARY KEY,
  id_evaluacion INT NOT NULL,
  id_candidato INT NOT NULL,
  puntaje_obtenido INT NULL CHECK (puntaje_obtenido >= 0 AND puntaje_obtenido <= 100),
  estado ENUM('Pendiente', 'Completada') NOT NULL DEFAULT 'Pendiente',
  fecha_fin DATETIME NULL,
  UNIQUE KEY uq_resultado_evaluacion_candidato (id_evaluacion, id_candidato),
  INDEX idx_resultados_candidato (id_candidato),
  CONSTRAINT fk_resultados_evaluacion
    FOREIGN KEY (id_evaluacion) REFERENCES evaluaciones(id_evaluacion)
    ON UPDATE CASCADE
    ON DELETE CASCADE,
  CONSTRAINT fk_resultados_candidato
    FOREIGN KEY (id_candidato) REFERENCES candidatos(id_candidato)
    ON UPDATE CASCADE
    ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ----------------------------------------------------------------------------
-- 11. mensajes
-- ----------------------------------------------------------------------------
CREATE TABLE mensajes (
  id_mensaje INT AUTO_INCREMENT PRIMARY KEY,
  id_emisor INT NOT NULL,
  id_receptor INT NOT NULL,
  id_postulacion INT NULL,
  contenido TEXT NOT NULL,
  leido BOOLEAN NOT NULL DEFAULT FALSE,
  fecha_envio TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  INDEX idx_mensajes_emisor_receptor (id_emisor, id_receptor),
  INDEX idx_mensajes_postulacion (id_postulacion),
  CONSTRAINT fk_mensajes_emisor
    FOREIGN KEY (id_emisor) REFERENCES usuarios(id_usuario)
    ON UPDATE CASCADE
    ON DELETE RESTRICT,
  CONSTRAINT fk_mensajes_receptor
    FOREIGN KEY (id_receptor) REFERENCES usuarios(id_usuario)
    ON UPDATE CASCADE
    ON DELETE RESTRICT,
  CONSTRAINT fk_mensajes_postulacion
    FOREIGN KEY (id_postulacion) REFERENCES postulaciones(id_postulacion)
    ON UPDATE CASCADE
    ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ----------------------------------------------------------------------------
-- 12. auditoria_legal (Ley N.º 8968 y Derechos ARCO)
-- ----------------------------------------------------------------------------
CREATE TABLE auditoria_legal (
  id_registro INT AUTO_INCREMENT PRIMARY KEY,
  id_usuario INT NULL,
  tipo_accion ENUM(
    'consentimiento_registro',
    'descarga_datos',
    'solicitud_eliminacion',
    'actualizacion_politica'
  ) NOT NULL,
  ip_origen VARCHAR(64) NULL,
  detalle TEXT NULL,
  marca_tiempo TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  INDEX idx_auditoria_usuario (id_usuario),
  INDEX idx_auditoria_accion_tiempo (tipo_accion, marca_tiempo),
  CONSTRAINT fk_auditoria_legal_usuario
    FOREIGN KEY (id_usuario) REFERENCES usuarios(id_usuario)
    ON UPDATE CASCADE
    ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ----------------------------------------------------------------------------
-- 13. bitacora_agentes_ia
-- ----------------------------------------------------------------------------
CREATE TABLE bitacora_agentes_ia (
  id_log INT AUTO_INCREMENT PRIMARY KEY,
  id_usuario INT NULL,
  nombre_agente VARCHAR(80) NOT NULL,
  entrada_resumen TEXT NULL,
  salida_resumen TEXT NULL,
  modelo_usado VARCHAR(120) NOT NULL,
  fecha_ejecucion TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  INDEX idx_bitacora_ia_usuario (id_usuario),
  INDEX idx_bitacora_ia_agente_fecha (nombre_agente, fecha_ejecucion),
  CONSTRAINT fk_bitacora_ia_usuario
    FOREIGN KEY (id_usuario) REFERENCES usuarios(id_usuario)
    ON UPDATE CASCADE
    ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ----------------------------------------------------------------------------
-- 14. tipo_cambio_bccr
-- ----------------------------------------------------------------------------
CREATE TABLE tipo_cambio_bccr (
  id_registro INT AUTO_INCREMENT PRIMARY KEY,
  compra DECIMAL(10, 2) NOT NULL,
  venta DECIMAL(10, 2) NOT NULL,
  fecha_consulta TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  INDEX idx_tipo_cambio_fecha (fecha_consulta)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ----------------------------------------------------------------------------
-- 15. tokens_revocados (invalidación real de JWT al cerrar sesión)
-- ----------------------------------------------------------------------------
CREATE TABLE tokens_revocados (
  jti CHAR(36) PRIMARY KEY,
  id_usuario INT NULL,
  expira_en DATETIME NOT NULL,
  revocado_en TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  INDEX idx_tokens_revocados_expira (expira_en),
  CONSTRAINT fk_tokens_revocados_usuario
    FOREIGN KEY (id_usuario) REFERENCES usuarios(id_usuario)
    ON UPDATE CASCADE
    ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ----------------------------------------------------------------------------
-- 16. tokens_recuperacion (restablecimiento seguro de contraseña por correo SMTP)
-- ----------------------------------------------------------------------------
CREATE TABLE tokens_recuperacion (
  id_token INT AUTO_INCREMENT PRIMARY KEY,
  id_usuario INT NOT NULL,
  token_hash CHAR(64) NOT NULL,
  expira_en DATETIME NOT NULL,
  usado TINYINT(1) NOT NULL DEFAULT 0,
  creado_en TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  UNIQUE KEY uq_tokens_recuperacion_hash (token_hash),
  INDEX idx_tokens_recuperacion_usuario (id_usuario),
  INDEX idx_tokens_recuperacion_expira (expira_en),
  CONSTRAINT fk_tokens_recuperacion_usuario
    FOREIGN KEY (id_usuario) REFERENCES usuarios(id_usuario)
    ON UPDATE CASCADE
    ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ----------------------------------------------------------------------------
-- 17. documentos_rag (Base de conocimiento sincronizada desde Google Drive)
-- ----------------------------------------------------------------------------
CREATE TABLE documentos_rag (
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
  FULLTEXT INDEX ftx_documentos_rag_contenido (contenido, nombre_documento),
  CONSTRAINT fk_documentos_rag_empresa
    FOREIGN KEY (id_empresa) REFERENCES empresas(id_empresa)
    ON UPDATE CASCADE
    ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ----------------------------------------------------------------------------
-- 18. historial_entrevistas_ia (Memoria persistente de entrevistas por candidato)
-- ----------------------------------------------------------------------------
CREATE TABLE historial_entrevistas_ia (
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
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ----------------------------------------------------------------------------
-- 19. reportes_vacantes_postulaciones (Snapshots diarios de vacantes y postulaciones)
-- ----------------------------------------------------------------------------
CREATE TABLE reportes_vacantes_postulaciones (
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

-- ----------------------------------------------------------------------------
-- 20. historial_chatbots_ia (Respuestas persistentes de todos los chatbots IA)
-- ----------------------------------------------------------------------------
CREATE TABLE historial_chatbots_ia (
  id_mensaje INT AUTO_INCREMENT PRIMARY KEY,
  id_usuario INT NULL,
  chatbot ENUM('admin_copilot', 'asistente_postulacion', 'simulador_entrevista', 'portal_candidato', 'portal_reclutador') NOT NULL,
  contexto_id VARCHAR(120) NULL,
  rol ENUM('user', 'assistant') NOT NULL,
  contenido TEXT NOT NULL,
  modelo_usado VARCHAR(120) NULL,
  fecha TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  INDEX idx_historial_chatbots_user_bot (id_usuario, chatbot, fecha),
  CONSTRAINT fk_historial_chatbots_usuario
    FOREIGN KEY (id_usuario) REFERENCES usuarios(id_usuario)
    ON UPDATE CASCADE
    ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
