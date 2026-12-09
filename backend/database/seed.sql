-- ============================================================================
-- NexaFlow Costa Rica — Datos Iniciales Completos (Seed MySQL 8.0+)
-- 10 Candidatos con CVs completos + 2 Staff (Reclutador y Admin)
-- Las claves se almacenan únicamente como hashes bcrypt (12 rondas).
-- ============================================================================

USE nexaflow;

-- 1. Roles del sistema
INSERT INTO roles (id_rol, nombre) VALUES
  (1, 'candidato'),
  (2, 'reclutador'),
  (3, 'admin');

-- 2. Usuarios iniciales (hashes bcrypt de 12 rondas; sin claves en texto plano)
INSERT INTO usuarios (id_usuario, id_rol, nombre, correo, hash_clave, estado) VALUES
  -- Staff principal
  (1, 1, 'Laura María Solís Méndez', 'laura.solis@correo.cr', '$2b$12$DDDLJkG5v.ROm0XaMMAce.RdCxWxPqTFBiKk8PuhR.8pnNivjoWyi', 'activo'),
  (2, 2, 'Carlos Rivera', 'c.rivera@nexaflow-cr.app', '$2b$12$DDDLJkG5v.ROm0XaMMAce.RdCxWxPqTFBiKk8PuhR.8pnNivjoWyi', 'activo'),
  (3, 3, 'Valeria Jiménez', 'v.jimenez@nexaflow-cr.app', '$2b$12$DDDLJkG5v.ROm0XaMMAce.RdCxWxPqTFBiKk8PuhR.8pnNivjoWyi', 'activo'),
  -- 9 Candidatos adicionales de distintas provincias de Costa Rica
  (4, 1, 'Andrés Alfaro Quesada', 'andres.alfaro@correo.cr', '$2b$12$DDDLJkG5v.ROm0XaMMAce.RdCxWxPqTFBiKk8PuhR.8pnNivjoWyi', 'activo'),
  (5, 1, 'Camila Vargas Chacón', 'camila.vargas@correo.cr', '$2b$12$DDDLJkG5v.ROm0XaMMAce.RdCxWxPqTFBiKk8PuhR.8pnNivjoWyi', 'activo'),
  (6, 1, 'Esteban Mora Valverde', 'esteban.mora@correo.cr', '$2b$12$DDDLJkG5v.ROm0XaMMAce.RdCxWxPqTFBiKk8PuhR.8pnNivjoWyi', 'activo'),
  (7, 1, 'Daniela Chacón Ramírez', 'daniela.chacon@correo.cr', '$2b$12$DDDLJkG5v.ROm0XaMMAce.RdCxWxPqTFBiKk8PuhR.8pnNivjoWyi', 'activo'),
  (8, 1, 'Mateo Arias Bolaños', 'mateo.arias@correo.cr', '$2b$12$DDDLJkG5v.ROm0XaMMAce.RdCxWxPqTFBiKk8PuhR.8pnNivjoWyi', 'activo'),
  (9, 1, 'Paula Ureña Fernández', 'paula.urena@correo.cr', '$2b$12$DDDLJkG5v.ROm0XaMMAce.RdCxWxPqTFBiKk8PuhR.8pnNivjoWyi', 'activo'),
  (10, 1, 'Gabriel Rojas Araya', 'gabriel.rojas@correo.cr', '$2b$12$DDDLJkG5v.ROm0XaMMAce.RdCxWxPqTFBiKk8PuhR.8pnNivjoWyi', 'activo'),
  (11, 1, 'Natalia Brenes Salazar', 'natalia.brenes@correo.cr', '$2b$12$DDDLJkG5v.ROm0XaMMAce.RdCxWxPqTFBiKk8PuhR.8pnNivjoWyi', 'activo'),
  (12, 1, 'Sebastián Cordero Soto', 'sebastian.cordero@correo.cr', '$2b$12$DDDLJkG5v.ROm0XaMMAce.RdCxWxPqTFBiKk8PuhR.8pnNivjoWyi', 'activo');

-- 3. Diez perfiles completos de candidatos con resúmenes detallados de CV y PDF
INSERT INTO candidatos (
  id_candidato, id_usuario, cedula, telefono, ubicacion, titular, resumen, habilidades_json, url_cv_pdf
) VALUES
  (
    1, 1, '1-1623-0845', '+506 8842-1930', 'Heredia, Costa Rica',
    'Ingeniera de Software Full Stack Senior (React, TypeScript & Node.js)',
    'Ingeniera en Computación (TEC) con 6 años de experiencia diseñando APIs REST escalables en Node.js/Express, bases de datos MySQL 8 y aplicaciones React + TypeScript. Lideró migración a arquitectura por capas con JWT, RBAC y cumplimiento de Ley N.º 8968. Inglés C1.',
    JSON_ARRAY('React', 'TypeScript', 'Node.js', 'Express', 'MySQL', 'Tailwind CSS', 'JWT', 'Jest'),
    '/uploads/cv/CV_Laura_Solis_Mendez.pdf'
  ),
  (
    2, 4, '2-0784-0512', '+506 8715-6420', 'Alajuela, Costa Rica',
    'Ingeniero de Datos & Automatización (Python, SQL & n8n)',
    'Licenciado en Ingeniería en Datos con 5 años creando pipelines ETL en Python, modelos relacionales en MySQL y flujos automatizados en n8n integrados con BCCR y Ministerio de Hacienda CR. Experiencia en Power BI y Docker.',
    JSON_ARRAY('Python', 'MySQL', 'n8n', 'Power BI', 'APIs REST', 'Docker', 'ETL'),
    '/uploads/cv/CV_Andres_Alfaro.pdf'
  ),
  (
    3, 5, '3-0519-0921', '+506 8630-4411', 'Cartago, Costa Rica',
    'Diseñadora UX/UI Senior & Sistemas de Diseño',
    'Diseñadora de producto digital con 5 años construyendo sistemas de diseño accesibles (WCAG 2.1 AA), investigación con usuarios, prototipado avanzado en Figma e implementación directa con Tailwind CSS y React.',
    JSON_ARRAY('Figma', 'Design Systems', 'UX Research', 'Tailwind CSS', 'Accesibilidad WCAG', 'Prototipado'),
    '/uploads/cv/CV_Camila_Vargas.pdf'
  ),
  (
    4, 6, '1-1540-0318', '+506 8921-7743', 'San José, Escazú',
    'Arquitecto Backend Node.js & Microservicios',
    'Desarrollador Backend Senior con 7 años en Node.js, Express, NestJS, MySQL y Redis. Experto en optimización de consultas SQL, seguridad OWASP Top 10, pruebas automatizadas con Jest y despliegues en AWS.',
    JSON_ARRAY('Node.js', 'Express', 'MySQL', 'Redis', 'AWS', 'Docker', 'OWASP', 'Jest'),
    '/uploads/cv/CV_Esteban_Mora.pdf'
  ),
  (
    5, 7, '4-0245-0671', '+506 8544-1109', 'Heredia, Belén',
    'Especialista en Ciberseguridad & Cumplimiento Ley N.º 8968',
    'Ingeniera en Seguridad Informática (ISO 27001 Lead Implementer) con 6 años realizando pruebas de penetración OWASP, auditorías de protección de datos bajo la Ley N.º 8968 (PRODHAB) y hardening de APIs REST.',
    JSON_ARRAY('OWASP Top 10', 'ISO 27001', 'Ley N.º 8968', 'Pentesting', 'SIEM', 'Linux', 'JWT/OAuth2'),
    '/uploads/cv/CV_Daniela_Chacon.pdf'
  ),
  (
    6, 8, '5-0412-0934', '+506 8410-3328', 'Guanacaste, Liberia',
    'Ingeniero DevOps & Cloud (AWS, Kubernetes, Terraform)',
    'Especialista en infraestructura como código con 5 años automatizando pipelines CI/CD en GitHub Actions, contenedores Docker/Kubernetes, Terraform y monitoreo con Prometheus/Grafana en entornos fintech.',
    JSON_ARRAY('AWS', 'Docker', 'Kubernetes', 'Terraform', 'GitHub Actions', 'Linux', 'CI/CD'),
    '/uploads/cv/CV_Mateo_Arias.pdf'
  ),
  (
    7, 9, '1-1788-0229', '+506 8799-5501', 'San José, Montes de Oca',
    'QA Automation Engineer (Cypress, Playwright & Jest)',
    'Ingeniera de calidad de software con 4 años automatizando pruebas E2E con Playwright y Cypress, pruebas de API con Supertest/Postman y pruebas de carga con k6 dentro de equipos ágiles Scrum.',
    JSON_ARRAY('Playwright', 'Cypress', 'Jest', 'TypeScript', 'Postman', 'SQL', 'Scrum'),
    '/uploads/cv/CV_Paula_Urena.pdf'
  ),
  (
    8, 10, '6-0398-0714', '+506 8322-9045', 'Puntarenas, Costa Rica',
    'Desarrollador Frontend React & TypeScript Mid',
    'Desarrollador Frontend con 3 años creando interfaces responsivas en React, TypeScript, Tailwind CSS y consumo de APIs REST con Axios. Enfoque en rendimiento web, accesibilidad y experiencia móvil.',
    JSON_ARRAY('React', 'TypeScript', 'Tailwind CSS', 'Axios', 'Vite', 'Git', 'HTML5/CSS3'),
    '/uploads/cv/CV_Gabriel_Rojas.pdf'
  ),
  (
    9, 11, '7-0289-0456', '+506 8651-2088', 'Limón, Costa Rica',
    'Analista de Datos & Business Intelligence',
    'Bachiller en Estadística (UCR) con 4 años transformando métricas de talento humano y finanzas en tableros interactivos con Power BI, SQL avanzado y Python (Pandas). Inglés B2.',
    JSON_ARRAY('SQL', 'Python', 'Pandas', 'Power BI', 'Excel Avanzado', 'People Analytics'),
    '/uploads/cv/CV_Natalia_Brenes.pdf'
  ),
  (
    10, 12, '1-1895-0510', '+506 8810-6674', 'San José, Curridabat',
    'Desarrollador Full Stack Junior (JavaScript / Node.js)',
    'Recién graduado de Ingeniería en Software con proyectos académicos destacados en Node.js, Express, React y MySQL. Alta motivación para aprender arquitecturas escalables e integración con IA.',
    JSON_ARRAY('JavaScript', 'React', 'Node.js', 'MySQL', 'Git', 'CSS'),
    '/uploads/cv/CV_Sebastian_Cordero.pdf'
  );

-- 4. Empresas costarricenses verificadas ante Hacienda
INSERT INTO empresas (
  id_empresa, nombre, cedula_juridica, estado_tributario_hacienda, fecha_validacion
) VALUES
  (1, 'Soluciones Digitales CR S.A.', '3-101-745821', 'Inscrito - Al día (No moroso, No omiso)', NOW()),
  (2, 'TechNova CR', '3-101-892410', 'Inscrito - Al día (No moroso, No omiso)', NOW()),
  (3, 'Pacífico FinTech CR S.A.', '3-101-654390', 'Inscrito - Al día (No moroso, No omiso)', NOW()),
  (4, 'CloudTico Ingeniería S.R.L.', '3-102-812045', 'Inscrito - Al día (No moroso, No omiso)', NOW());

-- 5. Doce vacantes activas en diversas áreas y provincias de Costa Rica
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
  );

-- 6. Postulaciones distribuidas en las 4 etapas del embudo Kanban (14 postulaciones)
INSERT INTO postulaciones (
  id_postulacion, id_candidato, id_vacante, etapa_actual, puntaje_ia, notas_reclutador
) VALUES
  (1, 1, 1, 'Entrevista', 94, 'Perfil sobresaliente en React, TypeScript, Node.js y MySQL.'),
  (2, 4, 1, 'Entrevista', 91, 'Arquitecto backend muy sólido; ideal para comparar con Laura.'),
  (3, 8, 1, 'Preselección', 82, 'Muy buen frontend React/TS; validar profundidad en backend Node.js.'),
  (4, 10, 1, 'Postulados', 68, 'Talento junior prometedor; considerar para posición entry-level.'),
  (5, 2, 2, 'Oferta', 96, 'Experiencia exacta en Python, MySQL y n8n con APIs de CR.'),
  (6, 9, 2, 'Preselección', 86, 'Excelente perfil analítico y SQL; falta experiencia directa en n8n.'),
  (7, 1, 2, 'Preselección', 83, 'Segunda opción fuerte por dominio de APIs y SQL.'),
  (8, 3, 3, 'Entrevista', 95, 'Portafolio UX/UI y sistemas de diseño de primer nivel.'),
  (9, 8, 3, 'Postulados', 76, 'Fuerte en Tailwind CSS y UI; menor foco en investigación UX.'),
  (10, 5, 4, 'Oferta', 97, 'Certificación ISO 27001 y dominio experto de Ley N.º 8968.'),
  (11, 4, 4, 'Preselección', 81, 'Buenas prácticas OWASP desde backend.'),
  (12, 6, 5, 'Entrevista', 94, 'Dominio comprobado de AWS, Terraform y Kubernetes.'),
  (13, 7, 6, 'Oferta', 93, 'Experta en Playwright, Cypress y Jest.'),
  (14, 10, 6, 'Postulados', 71, 'Interesado en iniciar carrera en QA Automation.');

-- 7. Vacantes guardadas
INSERT INTO vacantes_guardadas (id_guardada, id_candidato, id_vacante) VALUES
  (1, 1, 3),
  (2, 1, 4),
  (3, 2, 1),
  (4, 3, 1),
  (5, 6, 4),
  (6, 7, 1);

-- 8. Entrevistas programadas (Lunes a Viernes)
INSERT INTO entrevistas (
  id_entrevista, id_postulacion, fecha_hora, modalidad, enlace_sala, entrevistador, estado
) VALUES
  (1, 1, '2026-12-07 10:00:00', 'Virtual', 'https://meet.google.com/nexaflow-cr-fullstack-1', 'Carlos Rivera', 'Confirmada'),
  (2, 2, '2026-12-08 11:00:00', 'Virtual', 'https://meet.google.com/nexaflow-cr-fullstack-2', 'Carlos Rivera', 'Confirmada'),
  (3, 8, '2026-12-09 14:30:00', 'Virtual', 'https://meet.google.com/nexaflow-cr-uxui', 'Valeria Jiménez', 'Pendiente'),
  (4, 12, '2026-12-10 09:30:00', 'Virtual', 'https://meet.google.com/nexaflow-cr-devops', 'Carlos Rivera', 'Confirmada'),
  (5, 5, '2026-12-03 09:00:00', 'Virtual', 'https://meet.google.com/nexaflow-cr-datos', 'Valeria Jiménez', 'Completada'),
  (6, 10, '2026-12-11 15:00:00', 'Virtual', 'https://meet.google.com/nexaflow-cr-sec', 'Valeria Jiménez', 'Confirmada');

-- 9. Evaluaciones técnicas (JSON de preguntas)
INSERT INTO evaluaciones (
  id_evaluacion, titulo, area, duracion_minutos, preguntas_json
) VALUES
  (
    1, 'Evaluación Técnica Full Stack (React, Node.js & MySQL)', 'Ingeniería de Software', 20,
    JSON_ARRAY(
      JSON_OBJECT('id', 1, 'tema', 'Seguridad SQL', 'enunciado', '¿Cómo se previene la inyección SQL usando mysql2 en Node.js?', 'opciones', JSON_OBJECT('A', 'Concatenando strings directamente', 'B', 'Utilizando consultas preparadas con marcadores ?', 'C', 'Codificando el SQL en Base64', 'D', 'Deshabilitando llaves foráneas'), 'respuestaCorrecta', 'B', 'explicacion', 'Las consultas preparadas con ? separan la estructura SQL de los valores.'),
      JSON_OBJECT('id', 2, 'tema', 'JWT y HTTP', 'enunciado', '¿Qué código HTTP corresponde cuando un token JWT ha expirado?', 'opciones', JSON_OBJECT('A', '200 OK', 'B', '401 Unauthorized', 'C', '404 Not Found', 'D', '500 Internal Server Error'), 'respuestaCorrecta', 'B', 'explicacion', '401 indica que las credenciales de autenticación son inválidas o expiraron.')
    )
  ),
  (
    2, 'Evaluación Técnica de Automatización y Datos (Python / n8n)', 'Datos e IA', 25,
    JSON_ARRAY(
      JSON_OBJECT('id', 1, 'tema', 'Webhooks n8n', 'enunciado', '¿Cómo se valida la autenticidad de un webhook entrante desde n8n?', 'opciones', JSON_OBJECT('A', 'Aceptando cualquier origen sin validación', 'B', 'Verificando un secreto compartido o firma HMAC en los encabezados HTTP', 'C', 'Usando únicamente método GET', 'D', 'Enviando la contraseña en la URL'), 'respuestaCorrecta', 'B', 'explicacion', 'Un encabezado secreto o firma HMAC garantiza que el evento proviene de n8n.')
    )
  ),
  (
    3, 'Evaluación de Ciberseguridad & Ley N.º 8968', 'Seguridad Informática', 20,
    JSON_ARRAY(
      JSON_OBJECT('id', 1, 'tema', 'Ley N.º 8968', 'enunciado', '¿Qué derechos garantiza la sigla ARCO en Costa Rica?', 'opciones', JSON_OBJECT('A', 'Acceso, Rectificación, Cancelación y Oposición', 'B', 'Auditoría, Registro, Cifrado y Operación', 'C', 'Autenticación, Roles, Control y Orden', 'D', 'Archivo, Respaldo, Copia y Organización'), 'respuestaCorrecta', 'A', 'explicacion', 'Los derechos ARCO permiten al titular acceder, rectificar, cancelar u oponerse al tratamiento de sus datos.')
    )
  );

-- 10. Resultados de evaluaciones
INSERT INTO resultados_evaluaciones (
  id_resultado, id_evaluacion, id_candidato, puntaje_obtenido, estado, fecha_fin
) VALUES
  (1, 1, 1, 96, 'Completada', '2026-12-02 15:20:00'),
  (2, 1, 4, 92, 'Completada', '2026-12-02 16:45:00'),
  (3, 1, 8, 84, 'Completada', '2026-12-03 10:15:00'),
  (4, 2, 1, NULL, 'Pendiente', NULL),
  (5, 2, 2, 95, 'Completada', '2026-12-01 11:45:00'),
  (6, 2, 9, 88, 'Completada', '2026-12-03 14:10:00'),
  (7, 3, 5, 98, 'Completada', '2026-12-02 09:30:00'),
  (8, 1, 10, NULL, 'Pendiente', NULL);

-- 11. Mensajes bidireccionales
INSERT INTO mensajes (
  id_mensaje, id_emisor, id_receptor, id_postulacion, contenido, leido
) VALUES
  (1, 2, 1, 1, 'Hola Laura, tu perfil destacó con 94% de ajuste IA para Full Stack Senior. Confirmamos tu entrevista el lunes a las 10:00 AM.', TRUE),
  (2, 1, 2, 1, '¡Hola Carlos! Muchas gracias por la oportunidad, confirmo asistencia a la sala virtual.', FALSE),
  (3, 2, 6, 2, 'Hola Esteban, nos gustó mucho tu experiencia en arquitectura Node.js y MySQL. Agendamos entrevista el martes a las 11:00 AM.', TRUE),
  (4, 6, 2, 2, 'Perfecto Carlos, ahí estaré conectado puntualmente.', TRUE),
  (5, 3, 7, 10, 'Hola Daniela, excelente resultado (98%) en la evaluación de Ciberseguridad y Ley 8968. Estamos preparando tu oferta formal.', FALSE),
  (6, 2, 4, 5, '¡Felicidades Andrés! Avanzas a etapa de Oferta para Ingeniero de Datos & n8n.', FALSE);

-- 12. Auditoría Legal (Ley N.º 8968 - Costa Rica)
INSERT INTO auditoria_legal (
  id_registro, id_usuario, tipo_accion, ip_origen, detalle
) VALUES
  (1, 1, 'consentimiento_registro', '190.113.45.12', 'Aceptación explícita de Política de Privacidad v1.0-ley-8968 al registrarse.'),
  (2, 2, 'consentimiento_registro', '190.113.45.10', 'Aceptación de Política de Privacidad v1.0-ley-8968 como reclutador.'),
  (3, 3, 'actualizacion_politica', '190.113.45.10', 'Publicación oficial v1.0-ley-8968 con transparencia de agentes IA.'),
  (4, 4, 'consentimiento_registro', '186.177.22.84', 'Consentimiento informado registrado para Andrés Alfaro Quesada.'),
  (5, 5, 'consentimiento_registro', '186.177.24.15', 'Consentimiento informado registrado para Camila Vargas Chacón.'),
  (6, 6, 'consentimiento_registro', '190.113.50.33', 'Consentimiento informado registrado para Esteban Mora Valverde.'),
  (7, 7, 'consentimiento_registro', '201.192.18.77', 'Consentimiento informado registrado para Daniela Chacón Ramírez.'),
  (8, 1, 'descarga_datos', '190.113.45.12', 'Descarga de expediente personal en formato JSON (Derecho ARCO Acceso).');

-- 13. Bitácora de Agentes de IA
INSERT INTO bitacora_agentes_ia (
  id_log, id_usuario, nombre_agente, entrada_resumen, salida_resumen, modelo_usado
) VALUES
  (1, 2, 'cvAnalyzerAgent', 'Análisis CV Laura María Solís Méndez vs Full Stack Senior', 'Compatibilidad: 94%. Fortalezas: React, TypeScript, Node.js, MySQL.', 'google/gemini-2.0-flash-001'),
  (2, 2, 'cvAnalyzerAgent', 'Análisis CV Esteban Mora Valverde vs Full Stack Senior', 'Compatibilidad: 91%. Fortalezas: Node.js, Express, AWS, OWASP.', 'google/gemini-2.0-flash-001'),
  (3, 2, 'candidateComparatorAgent', 'Comparativa: Laura Solís vs Esteban Mora vs Gabriel Rojas', 'Recomendado: Laura Solís por equilibrio Full Stack y experiencia React/Node.', 'google/gemini-2.0-flash-001'),
  (4, 3, 'complianceAuditorAgent', 'Auditoría de vacante Full Stack Senior (Ley N.º 8968)', 'Cumple Ley 8968: Sí. Libre de sesgos: Sí. Riesgo: Bajo.', 'google/gemini-2.0-flash-001'),
  (5, 1, 'careerCoachAgent', 'Revisión de perfil profesional de Laura Solís', 'Puntaje CV: 91/100. Sugerencia: destacar métricas de reducción de latencia.', 'google/gemini-2.0-flash-001');

-- 14. Lecturas del tipo de cambio BCCR (CRC/USD)
INSERT INTO tipo_cambio_bccr (id_registro, compra, venta) VALUES
  (1, 508.90, 517.10),
  (2, 509.20, 517.55),
  (3, 509.45, 517.80);

-- 15. Asociación multi-tenant idempotente de staff y evaluaciones a su empresa
UPDATE usuarios SET id_empresa = 1 WHERE id_usuario IN (2, 3) AND id_empresa IS NULL;
UPDATE evaluaciones SET id_empresa = 1 WHERE id_empresa IS NULL;
-- Los documentos RAG globales de plataforma conservan id_empresa = NULL.
