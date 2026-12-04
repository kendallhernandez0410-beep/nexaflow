-- ============================================================================
-- NexaFlow Costa Rica — Datos Iniciales (Seed MySQL 8.0+)
-- Contraseña de prueba para todos los usuarios: Nexa2026*
-- Hash bcrypt real (12 rondas):
--   $2b$12$DDDLJkG5v.ROm0XaMMAce.RdCxWxPqTFBiKk8PuhR.8pnNivjoWyi
-- ============================================================================

USE nexaflow;

-- 1. Roles del sistema
INSERT INTO roles (id_rol, nombre) VALUES
  (1, 'candidato'),
  (2, 'reclutador'),
  (3, 'admin');

-- 2. Usuarios de prueba (clave en texto plano: Nexa2026*)
INSERT INTO usuarios (id_usuario, id_rol, nombre, correo, hash_clave, estado) VALUES
  (
    1,
    1,
    'Laura María Solís Méndez',
    'laura.solis@correo.cr',
    '$2b$12$DDDLJkG5v.ROm0XaMMAce.RdCxWxPqTFBiKk8PuhR.8pnNivjoWyi',
    'activo'
  ),
  (
    2,
    2,
    'Carlos Rivera',
    'c.rivera@nexaflow-cr.app',
    '$2b$12$DDDLJkG5v.ROm0XaMMAce.RdCxWxPqTFBiKk8PuhR.8pnNivjoWyi',
    'activo'
  ),
  (
    3,
    3,
    'Valeria Jiménez',
    'v.jimenez@nexaflow-cr.app',
    '$2b$12$DDDLJkG5v.ROm0XaMMAce.RdCxWxPqTFBiKk8PuhR.8pnNivjoWyi',
    'activo'
  ),
  (
    4,
    1,
    'Andrés Alfaro Quesada',
    'andres.alfaro@correo.cr',
    '$2b$12$DDDLJkG5v.ROm0XaMMAce.RdCxWxPqTFBiKk8PuhR.8pnNivjoWyi',
    'activo'
  ),
  (
    5,
    1,
    'Camila Vargas Chacón',
    'camila.vargas@correo.cr',
    '$2b$12$DDDLJkG5v.ROm0XaMMAce.RdCxWxPqTFBiKk8PuhR.8pnNivjoWyi',
    'activo'
  );

-- 3. Perfiles de candidatos
INSERT INTO candidatos (
  id_candidato, id_usuario, cedula, telefono, ubicacion, titular, resumen, habilidades_json, url_cv_pdf
) VALUES
  (
    1,
    1,
    '1-1623-0845',
    '+506 8842-1930',
    'Heredia, Costa Rica',
    'Ingeniera de Software Full Stack (React, TypeScript & Node.js)',
    'Profesional con 5 años de experiencia diseñando APIs REST en Node.js/Express, bases de datos MySQL y interfaces modernas en React + Tailwind CSS.',
    JSON_ARRAY('React', 'TypeScript', 'Node.js', 'Express', 'MySQL', 'Tailwind CSS', 'JWT'),
    '/uploads/cv/CV_Laura_Solis_Mendez.pdf'
  ),
  (
    2,
    4,
    '2-0784-0512',
    '+506 8715-6420',
    'Alajuela, Costa Rica',
    'Especialista en Datos, Python y Automatización n8n',
    'Ingeniero de datos con experiencia en pipelines ETL, integración con Web Services del BCCR/Hacienda y automatización empresarial con n8n.',
    JSON_ARRAY('Python', 'MySQL', 'n8n', 'Power BI', 'APIs REST', 'Docker'),
    '/uploads/cv/CV_Andres_Alfaro.pdf'
  ),
  (
    3,
    5,
    '3-0519-0921',
    '+506 8630-4411',
    'Cartago, Costa Rica',
    'Diseñadora UX/UI & Sistemas de Diseño',
    'Especialista en diseño centrado en el usuario, accesibilidad WCAG 2.1, prototipado en Figma y sistemas de diseño responsivos.',
    JSON_ARRAY('Figma', 'Design Systems', 'UX Research', 'Tailwind CSS', 'Accesibilidad'),
    '/uploads/cv/CV_Camila_Vargas.pdf'
  );

-- 4. Empresas costarricenses verificadas ante Hacienda
INSERT INTO empresas (
  id_empresa, nombre, cedula_juridica, estado_tributario_hacienda, fecha_validacion
) VALUES
  (
    1,
    'Soluciones Digitales CR S.A.',
    '3-101-745821',
    'Inscrito - Al día (No moroso, No omiso)',
    NOW()
  ),
  (
    2,
    'TechNova CR',
    '3-101-892410',
    'Inscrito - Al día (No moroso, No omiso)',
    NOW()
  );

-- 5. Cuatro vacantes activas
INSERT INTO vacantes (
  id_vacante, id_empresa, titulo, descripcion, area, modalidad, ubicacion,
  salario_min, salario_max, moneda, estado
) VALUES
  (
    1,
    1,
    'Desarrollador Full Stack Senior (React / Node.js)',
    'Buscamos talento senior para liderar el desarrollo de plataformas SaaS en React, TypeScript, Node.js y MySQL 8 con altos estándares de seguridad.',
    'Ingeniería de Software',
    'Híbrido',
    'San José, Escazú',
    1850000.00,
    2450000.00,
    'CRC',
    'Activa'
  ),
  (
    2,
    1,
    'Ingeniero de Datos & Automatización n8n',
    'Diseña integraciones automatizadas con n8n, pipelines analíticos en Python/SQL y conectores hacia APIs institucionales de Costa Rica.',
    'Datos e IA',
    'Remoto',
    'Costa Rica (100% Remoto)',
    1600000.00,
    2150000.00,
    'CRC',
    'Activa'
  ),
  (
    3,
    2,
    'Diseñador UX/UI de Producto Digital',
    'Responsable de evolucionar el sistema de diseño corporativo, wireframes interactivos en Figma y pruebas de usabilidad móvil.',
    'Diseño y Producto',
    'Híbrido',
    'Heredia, Belén',
    1350000.00,
    1800000.00,
    'CRC',
    'Activa'
  ),
  (
    4,
    2,
    'Analista de Ciberseguridad & Cumplimiento Ley 8968',
    'Audita aplicaciones web (OWASP Top 10), gestiona controles RBAC/JWT y asegura el cumplimiento continuo de la Ley N.º 8968.',
    'Seguridad Informática',
    'Presencial',
    'San José, Sabana Norte',
    1950000.00,
    2600000.00,
    'CRC',
    'Activa'
  );

-- 6. Postulaciones en distintas etapas del embudo Kanban
INSERT INTO postulaciones (
  id_postulacion, id_candidato, id_vacante, etapa_actual, puntaje_ia, notas_reclutador
) VALUES
  (
    1,
    1,
    1,
    'Entrevista',
    93,
    'Excelente dominio de React, TypeScript y Node.js. Aprobó filtro técnico inicial.'
  ),
  (
    2,
    1,
    2,
    'Preselección',
    84,
    'Buena base SQL y APIs REST; validar experiencia directa en n8n.'
  ),
  (
    3,
    2,
    2,
    'Oferta',
    95,
    'Perfil sobresaliente en Python, MySQL y automatización n8n. Propuesta económica aprobada.'
  ),
  (
    4,
    3,
    3,
    'Postulados',
    88,
    'Portafolio destacado en Figma y sistemas de diseño accesibles.'
  );

-- 7. Vacantes guardadas
INSERT INTO vacantes_guardadas (id_guardada, id_candidato, id_vacante) VALUES
  (1, 1, 3),
  (2, 1, 4),
  (3, 2, 1);

-- 8. Entrevistas programadas
INSERT INTO entrevistas (
  id_entrevista, id_postulacion, fecha_hora, modalidad, enlace_sala, entrevistador, estado
) VALUES
  (
    1,
    1,
    '2026-12-07 10:00:00',
    'Virtual',
    'https://meet.google.com/nexaflow-cr-fullstack',
    'Carlos Rivera',
    'Confirmada'
  ),
  (
    2,
    2,
    '2026-12-09 14:30:00',
    'Virtual',
    'https://meet.google.com/nexaflow-cr-datos',
    'Valeria Jiménez',
    'Pendiente'
  ),
  (
    3,
    3,
    '2026-12-03 09:00:00',
    'Virtual',
    'https://meet.google.com/nexaflow-cr-oferta',
    'Carlos Rivera',
    'Completada'
  );

-- 9. Evaluaciones técnicas (JSON de preguntas)
INSERT INTO evaluaciones (
  id_evaluacion, titulo, area, duracion_minutos, preguntas_json
) VALUES
  (
    1,
    'Evaluación Técnica Full Stack (React, Node.js & MySQL)',
    'Ingeniería de Software',
    20,
    JSON_ARRAY(
      JSON_OBJECT(
        'id', 1,
        'tema', 'Seguridad SQL',
        'enunciado', '¿Cómo se previene la inyección SQL usando mysql2 en Node.js?',
        'opciones', JSON_OBJECT(
          'A', 'Concatenando strings directamente',
          'B', 'Utilizando consultas preparadas con marcadores ?',
          'C', 'Codificando el SQL en Base64',
          'D', 'Deshabilitando llaves foráneas'
        ),
        'respuestaCorrecta', 'B',
        'explicacion', 'Las consultas preparadas con ? separan la estructura SQL de los valores.'
      ),
      JSON_OBJECT(
        'id', 2,
        'tema', 'JWT y HTTP',
        'enunciado', '¿Qué código HTTP corresponde cuando un token JWT ha expirado?',
        'opciones', JSON_OBJECT(
          'A', '200 OK',
          'B', '401 Unauthorized',
          'C', '404 Not Found',
          'D', '500 Internal Server Error'
        ),
        'respuestaCorrecta', 'B',
        'explicacion', '401 indica que las credenciales de autenticación son inválidas o expiraron.'
      )
    )
  ),
  (
    2,
    'Evaluación Técnica de Automatización y Datos (Python / n8n)',
    'Datos e IA',
    25,
    JSON_ARRAY(
      JSON_OBJECT(
        'id', 1,
        'tema', 'Webhooks n8n',
        'enunciado', '¿Cómo se valida la autenticidad de un webhook entrante desde n8n?',
        'opciones', JSON_OBJECT(
          'A', 'Aceptando cualquier origen sin validación',
          'B', 'Verificando un secreto compartido o firma HMAC en los encabezados HTTP',
          'C', 'Usando únicamente método GET',
          'D', 'Enviando la contraseña en la URL'
        ),
        'respuestaCorrecta', 'B',
        'explicacion', 'Un encabezado secreto o firma HMAC garantiza que el evento proviene de n8n.'
      )
    )
  );

-- 10. Resultados de evaluaciones
INSERT INTO resultados_evaluaciones (
  id_resultado, id_evaluacion, id_candidato, puntaje_obtenido, estado, fecha_fin
) VALUES
  (1, 1, 1, 95, 'Completada', '2026-12-02 15:20:00'),
  (2, 2, 1, NULL, 'Pendiente', NULL),
  (3, 2, 2, 92, 'Completada', '2026-12-01 11:45:00');

-- 11. Mensajes bidireccionales
INSERT INTO mensajes (
  id_mensaje, id_emisor, id_receptor, id_postulacion, contenido, leido
) VALUES
  (
    1,
    2,
    1,
    1,
    'Hola Laura, tu perfil destacó con 93% de ajuste IA para Full Stack Senior. Confirmamos tu entrevista el lunes a las 10:00 AM.',
    TRUE
  ),
  (
    2,
    1,
    2,
    1,
    '¡Hola Carlos! Muchas gracias por la oportunidad, confirmo asistencia a la sala virtual.',
    FALSE
  );

-- 12. Auditoría Legal (Ley N.º 8968 - Costa Rica)
INSERT INTO auditoria_legal (
  id_registro, id_usuario, tipo_accion, ip_origen, detalle
) VALUES
  (
    1,
    1,
    'consentimiento_registro',
    '190.113.45.12',
    'Aceptación explícita de Política de Privacidad v1.0-ley-8968 al registrarse como candidata.'
  ),
  (
    2,
    2,
    'consentimiento_registro',
    '190.113.45.10',
    'Aceptación de Política de Privacidad v1.0-ley-8968 y compromiso de confidencialidad como reclutador.'
  ),
  (
    3,
    3,
    'actualizacion_politica',
    '190.113.45.10',
    'Publicación oficial de versión v1.0-ley-8968 incluyendo cláusula de transparencia sobre agentes de IA.'
  ),
  (
    4,
    1,
    'descarga_datos',
    '190.113.45.12',
    'Descarga de expediente personal en formato JSON en ejercicio de derechos ARCO (Acceso).'
  );

-- 13. Bitácora de Agentes de IA
INSERT INTO bitacora_agentes_ia (
  id_log, id_usuario, nombre_agente, entrada_resumen, salida_resumen, modelo_usado
) VALUES
  (
    1,
    2,
    'cvAnalyzerAgent',
    'Evaluación de CV de Laura María Solís Méndez para Full Stack Senior',
    'Compatibilidad calculada: 93%. Fortalezas: React, TypeScript, Node.js, MySQL.',
    'google/gemini-2.0-flash-001'
  ),
  (
    2,
    3,
    'complianceAuditorAgent',
    'Auditoría de vacante Full Stack Senior (Ley N.º 8968 y sesgos)',
    'Cumple Ley N.º 8968: Sí. Libre de sesgos discriminatorios: Sí. Riesgo: Bajo.',
    'google/gemini-2.0-flash-001'
  );

-- 14. Lectura inicial del tipo de cambio BCCR (CRC/USD)
INSERT INTO tipo_cambio_bccr (id_registro, compra, venta) VALUES
  (1, 509.45, 517.80);
