-- ============================================================================
-- NexaFlow Costa Rica — Datos Iniciales Base (Seed MySQL 8.0+)
-- Catálogo inicial sin usuarios ni hashes de contraseña quemados en SQL.
-- Los usuarios se registran vía /registro o mediante variables de entorno
-- con backend/database/seedUsers.js (SEED_DEFAULT_PASSWORD).
-- ============================================================================

USE nexaflow;

-- 1. Roles del sistema (RBAC)
INSERT INTO roles (id_rol, nombre) VALUES
  (1, 'candidato'),
  (2, 'reclutador'),
  (3, 'admin')
ON DUPLICATE KEY UPDATE nombre = VALUES(nombre);

-- 2. Empresas costarricenses verificadas ante Hacienda
INSERT INTO empresas (
  id_empresa, nombre, cedula_juridica, estado_tributario_hacienda, fecha_validacion
) VALUES
  (1, 'Soluciones Digitales CR S.A.', '3-101-745821', 'Inscrito - Al día (No moroso, No omiso)', NOW()),
  (2, 'TechNova CR', '3-101-892410', 'Inscrito - Al día (No moroso, No omiso)', NOW()),
  (3, 'Pacífico FinTech CR S.A.', '3-101-654390', 'Inscrito - Al día (No moroso, No omiso)', NOW()),
  (4, 'CloudTico Ingeniería S.R.L.', '3-102-812045', 'Inscrito - Al día (No moroso, No omiso)', NOW())
ON DUPLICATE KEY UPDATE
  nombre = VALUES(nombre),
  estado_tributario_hacienda = VALUES(estado_tributario_hacienda);

-- 3. Doce vacantes activas en diversas áreas y provincias de Costa Rica
INSERT INTO vacantes (
  id_vacante, id_empresa, titulo, descripcion, area, modalidad, ubicacion,
  salario_min, salario_max, moneda, estado
) VALUES
  (
    1, 1, 'Desarrollador Full Stack Senior (React / Node.js)',
    'Lidera el desarrollo de plataformas SaaS en React, TypeScript, Node.js y MySQL 8 con altos estándares de seguridad y pruebas automatizadas.',
    'Ingeniería de Software', 'Híbrido', 'San José, Escazú', 1850000.00, 2450000.00, 'CRC', 'Activa'
  ),
  (
    2, 1, 'Ingeniero de Datos & Automatización n8n',
    'Diseña integraciones automatizadas con n8n, pipelines analíticos en Python/SQL y conectores hacia APIs institucionales de Costa Rica.',
    'Datos e IA', 'Remoto', 'Costa Rica (100% Remoto)', 1600000.00, 2150000.00, 'CRC', 'Activa'
  ),
  (
    3, 2, 'Diseñador UX/UI de Producto Digital',
    'Responsable de evolucionar el sistema de diseño corporativo, wireframes interactivos en Figma y pruebas de usabilidad móvil.',
    'Diseño y Producto', 'Híbrido', 'Heredia, Belén', 1350000.00, 1800000.00, 'CRC', 'Activa'
  ),
  (
    4, 2, 'Analista de Ciberseguridad & Cumplimiento Ley 8968',
    'Audita aplicaciones web (OWASP Top 10), gestiona controles RBAC/JWT y asegura el cumplimiento continuo de la Ley N.º 8968.',
    'Seguridad Informática', 'Presencial', 'San José, Sabana Norte', 1950000.00, 2600000.00, 'CRC', 'Activa'
  ),
  (
    5, 4, 'Ingeniero DevOps & Cloud (AWS / Kubernetes)',
    'Administra infraestructura como código con Terraform, clusters Kubernetes, pipelines CI/CD y observabilidad en producción.',
    'Infraestructura & Cloud', 'Remoto', 'Costa Rica (100% Remoto)', 2100000.00, 2850000.00, 'CRC', 'Activa'
  ),
  (
    6, 3, 'QA Automation Engineer (Playwright / Jest)',
    'Diseña estrategias de automatización E2E, pruebas de regresión de APIs REST y aseguramiento de calidad en entregas continuas.',
    'Calidad de Software', 'Híbrido', 'San José, Santa Ana', 1450000.00, 1950000.00, 'CRC', 'Activa'
  ),
  (
    7, 2, 'Desarrollador Mobile Senior (React Native / Flutter)',
    'Construye aplicaciones móviles de alto rendimiento para iOS y Android conectadas a APIs REST seguras, notificaciones push y biometría.',
    'Ingeniería Móvil', 'Remoto', 'Costa Rica (100% Remoto)', 1750000.00, 2300000.00, 'CRC', 'Activa'
  ),
  (
    8, 1, 'Product Manager Digital (B2B SaaS)',
    'Define el roadmap de producto, prioriza historias de usuario junto a ingeniería y UX, y analiza métricas de retención y adopción.',
    'Diseño y Producto', 'Híbrido', 'San José, Escazú', 2200000.00, 2900000.00, 'CRC', 'Activa'
  ),
  (
    9, 4, 'Especialista en Inteligencia Artificial & LLMs',
    'Diseña arquitectura de agentes de IA, evaluación de prompts, RAG sobre bases corporativas y monitoreo de costos y latencia.',
    'Datos e IA', 'Remoto', 'Costa Rica (100% Remoto)', 2300000.00, 3100000.00, 'CRC', 'Activa'
  ),
  (
    10, 3, 'Analista Financiero & Cumplimiento Tributario CR',
    'Gestiona conciliaciones multidivisa (CRC/USD con BCCR), facturación electrónica Ministerio de Hacienda y reportería ejecutiva.',
    'Finanzas y Contabilidad', 'Híbrido', 'Heredia, Belén', 1400000.00, 1850000.00, 'CRC', 'Activa'
  ),
  (
    11, 1, 'Especialista en Talento Humano & People Analytics',
    'Lidera procesos de atracción de talento TI, optimiza tasas de conversión del embudo Kanban y gestiona bienestar organizacional.',
    'Talento Humano', 'Híbrido', 'Alajuela, Coyol', 1250000.00, 1650000.00, 'CRC', 'Activa'
  ),
  (
    12, 4, 'Ingeniero de Soporte Cloud & Linux (Nivel 2)',
    'Atiende incidentes de infraestructura Linux, bases de datos MySQL, certificados SSL y monitoreo 24/7 en entornos empresariales.',
    'Infraestructura & Cloud', 'Presencial', 'Cartago, Zona Franca', 1150000.00, 1550000.00, 'CRC', 'Activa'
  )
ON DUPLICATE KEY UPDATE titulo = VALUES(titulo);

-- 4. Evaluaciones técnicas (JSON de preguntas)
INSERT INTO evaluaciones (
  id_evaluacion, id_empresa, titulo, area, duracion_minutos, preguntas_json
) VALUES
  (
    1, 1, 'Evaluación Técnica Full Stack (React, Node.js & MySQL)', 'Ingeniería de Software', 20,
    JSON_ARRAY(
      JSON_OBJECT('id', 1, 'tema', 'Seguridad SQL', 'enunciado', '¿Cómo se previene la inyección SQL usando mysql2 en Node.js?', 'opciones', JSON_OBJECT('A', 'Concatenando strings directamente', 'B', 'Utilizando consultas preparadas con marcadores ?', 'C', 'Codificando el SQL en Base64', 'D', 'Deshabilitando llaves foráneas'), 'respuestaCorrecta', 'B', 'explicacion', 'Las consultas preparadas con ? separan la estructura SQL de los valores.'),
      JSON_OBJECT('id', 2, 'tema', 'JWT y HTTP', 'enunciado', '¿Qué código HTTP corresponde cuando un token JWT ha expirado?', 'opciones', JSON_OBJECT('A', '200 OK', 'B', '401 Unauthorized', 'C', '404 Not Found', 'D', '500 Internal Server Error'), 'respuestaCorrecta', 'B', 'explicacion', '401 indica que las credenciales de autenticación son inválidas o expiraron.')
    )
  ),
  (
    2, 1, 'Evaluación Técnica de Automatización y Datos (Python / n8n)', 'Datos e IA', 25,
    JSON_ARRAY(
      JSON_OBJECT('id', 1, 'tema', 'Webhooks n8n', 'enunciado', '¿Cómo se valida la autenticidad de un webhook entrante desde n8n?', 'opciones', JSON_OBJECT('A', 'Aceptando cualquier origen sin validación', 'B', 'Verificando un secreto compartido o firma HMAC en los encabezados HTTP', 'C', 'Usando únicamente método GET', 'D', 'Enviando la contraseña en la URL'), 'respuestaCorrecta', 'B', 'explicacion', 'Un encabezado secreto o firma HMAC garantiza que el evento proviene de n8n.')
    )
  ),
  (
    3, 1, 'Evaluación de Ciberseguridad & Ley N.º 8968', 'Seguridad Informática', 20,
    JSON_ARRAY(
      JSON_OBJECT('id', 1, 'tema', 'Ley N.º 8968', 'enunciado', '¿Qué derechos garantiza la sigla ARCO en Costa Rica?', 'opciones', JSON_OBJECT('A', 'Acceso, Rectificación, Cancelación y Oposición', 'B', 'Auditoría, Registro, Cifrado y Operación', 'C', 'Autenticación, Roles, Control y Orden', 'D', 'Archivo, Respaldo, Copia y Organización'), 'respuestaCorrecta', 'A', 'explicacion', 'Los derechos ARCO permiten al titular acceder, rectificar, cancelar u oponerse al tratamiento de sus datos.')
    )
  )
ON DUPLICATE KEY UPDATE titulo = VALUES(titulo);

-- 5. Lecturas base del tipo de cambio BCCR (CRC/USD)
INSERT INTO tipo_cambio_bccr (id_registro, compra, venta) VALUES
  (1, 508.90, 517.10),
  (2, 509.20, 517.55),
  (3, 509.45, 517.80)
ON DUPLICATE KEY UPDATE compra = VALUES(compra), venta = VALUES(venta);

-- Nota: Los usuarios iniciales de desarrollo no se guardan en este archivo SQL.
-- Para crear o rotar cuentas de desarrollo desde variables de entorno sin exponer
-- credenciales en el repositorio, utiliza: node backend/database/seedUsers.js
