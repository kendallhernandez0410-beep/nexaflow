-- ============================================================================
-- NexaFlow ATS - Esquema PostgreSQL
-- Cumplimiento Ley N.º 8968 (Protección de la Persona frente al Tratamiento
-- de sus Datos Personales - Costa Rica)
-- ============================================================================

CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- 1. Usuarios (Candidatos, Reclutadores y Administradores)
CREATE TABLE IF NOT EXISTS usuarios (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  nombre_completo VARCHAR(150) NOT NULL,
  correo VARCHAR(180) NOT NULL UNIQUE,
  password_hash VARCHAR(255) NOT NULL,
  rol VARCHAR(30) NOT NULL CHECK (rol IN ('candidato', 'reclutador', 'admin')),
  telefono VARCHAR(30),
  cedula VARCHAR(30),
  cv_texto TEXT,
  habilidades JSONB DEFAULT '[]'::jsonb,
  acepto_politica_privacidad BOOLEAN NOT NULL DEFAULT FALSE,
  version_politica_privacidad VARCHAR(50),
  fecha_aceptacion_politica TIMESTAMPTZ,
  estado VARCHAR(20) NOT NULL DEFAULT 'activo' CHECK (estado IN ('activo', 'anonimizado', 'eliminado')),
  creado_en TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  actualizado_en TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_usuarios_correo ON usuarios (correo);
CREATE INDEX IF NOT EXISTS idx_usuarios_rol ON usuarios (rol);

-- 2. Auditoría Legal (Ley N.º 8968 y Derechos ARCO)
CREATE TABLE IF NOT EXISTS auditoria_legal (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  usuario_id UUID REFERENCES usuarios(id) ON DELETE SET NULL,
  accion VARCHAR(80) NOT NULL,
  ley_referencia VARCHAR(100) NOT NULL DEFAULT 'Ley N.º 8968 (Costa Rica)',
  version_politica VARCHAR(50),
  ip_origen VARCHAR(64),
  user_agent TEXT,
  detalles JSONB DEFAULT '{}'::jsonb,
  creado_en TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_auditoria_legal_usuario ON auditoria_legal (usuario_id);
CREATE INDEX IF NOT EXISTS idx_auditoria_legal_accion ON auditoria_legal (accion);

-- 3. Vacantes
CREATE TABLE IF NOT EXISTS vacantes (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  reclutador_id UUID REFERENCES usuarios(id) ON DELETE SET NULL,
  titulo VARCHAR(180) NOT NULL,
  descripcion TEXT NOT NULL,
  requisitos TEXT,
  salario_min_crc NUMERIC(12, 2),
  salario_max_crc NUMERIC(12, 2),
  moneda VARCHAR(10) NOT NULL DEFAULT 'CRC',
  ubicacion VARCHAR(150),
  estado VARCHAR(30) NOT NULL DEFAULT 'abierta' CHECK (estado IN ('borrador', 'abierta', 'pausada', 'cerrada')),
  creado_en TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  actualizado_en TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 4. Postulaciones (Kanban de selección)
CREATE TABLE IF NOT EXISTS postulaciones (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  vacante_id UUID NOT NULL REFERENCES vacantes(id) ON DELETE CASCADE,
  candidato_id UUID NOT NULL REFERENCES usuarios(id) ON DELETE CASCADE,
  etapa_kanban VARCHAR(40) NOT NULL DEFAULT 'postulado'
    CHECK (etapa_kanban IN ('postulado', 'revision_cv', 'prueba_tecnica', 'entrevista', 'oferta', 'contratado', 'descartado')),
  puntaje_compatibilidad NUMERIC(5, 2),
  cv_snapshot TEXT,
  notas TEXT,
  creado_en TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  actualizado_en TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (vacante_id, candidato_id)
);

CREATE INDEX IF NOT EXISTS idx_postulaciones_vacante ON postulaciones (vacante_id);
CREATE INDEX IF NOT EXISTS idx_postulaciones_candidato ON postulaciones (candidato_id);

-- 5. Bitácora de los 8 Agentes de IA
CREATE TABLE IF NOT EXISTS bitacora_agentes_ia (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  usuario_id UUID REFERENCES usuarios(id) ON DELETE SET NULL,
  agente VARCHAR(80) NOT NULL,
  modelo VARCHAR(120) NOT NULL,
  prompt_resumen TEXT,
  entrada JSONB DEFAULT '{}'::jsonb,
  salida JSONB DEFAULT '{}'::jsonb,
  tokens_entrada INTEGER DEFAULT 0,
  tokens_salida INTEGER DEFAULT 0,
  tokens_totales INTEGER DEFAULT 0,
  latencia_ms INTEGER DEFAULT 0,
  estado VARCHAR(20) NOT NULL DEFAULT 'exito' CHECK (estado IN ('exito', 'error')),
  error_mensaje TEXT,
  creado_en TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_bitacora_ia_agente ON bitacora_agentes_ia (agente);
CREATE INDEX IF NOT EXISTS idx_bitacora_ia_usuario ON bitacora_agentes_ia (usuario_id);

-- 6. Registro de Webhooks n8n
CREATE TABLE IF NOT EXISTS webhook_eventos (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  direccion VARCHAR(20) NOT NULL CHECK (direccion IN ('entrante', 'saliente')),
  evento VARCHAR(100) NOT NULL,
  origen VARCHAR(100) NOT NULL DEFAULT 'n8n',
  payload JSONB DEFAULT '{}'::jsonb,
  estado VARCHAR(30) NOT NULL DEFAULT 'procesado',
  respuesta JSONB DEFAULT '{}'::jsonb,
  creado_en TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
