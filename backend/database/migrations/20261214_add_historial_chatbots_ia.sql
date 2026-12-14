-- ============================================================================
-- Migración idempotente: tabla historial_chatbots_ia (MySQL 8.0+)
-- Almacena preguntas y respuestas de todos los chatbots IA de NexaFlow.
-- ============================================================================

CREATE TABLE IF NOT EXISTS historial_chatbots_ia (
  id_mensaje INT AUTO_INCREMENT PRIMARY KEY,
  id_usuario INT NULL,
  chatbot ENUM('admin_copilot', 'asistente_postulacion', 'simulador_entrevista') NOT NULL,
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
