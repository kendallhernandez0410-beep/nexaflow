const swaggerSpec = {
  openapi: '3.0.3',
  info: {
    title: 'NexaFlow Costa Rica — API REST ATS',
    version: '1.0.0',
    description:
      'API Full Stack de NexaFlow Costa Rica ("Conectamos talento, impulsamos futuro.") con autenticación JWT en cookie httpOnly + Bearer, RBAC en servidor, 10 agentes de IA con failover (Gemini / OpenRouter / Groq), integraciones BCCR y Ministerio de Hacienda CR, workflows n8n y derechos ARCO (Ley N.º 8968).',
    contact: {
      name: 'NexaFlow Costa Rica',
      email: 'talento@nexaflow-cr.app',
    },
  },
  servers: [
    { url: 'http://localhost:4000/api', description: 'Servidor Local de Desarrollo' },
  ],
  components: {
    securitySchemes: {
      cookieAuth: {
        type: 'apiKey',
        in: 'cookie',
        name: 'nexaflow_token',
      },
      bearerAuth: {
        type: 'http',
        scheme: 'bearer',
        bearerFormat: 'JWT',
      },
    },
  },
  security: [{ cookieAuth: [] }, { bearerAuth: [] }],
  tags: [
    { name: 'Salud', description: 'Verificación de estado de la API' },
    { name: 'Autenticación y ARCO', description: 'Registro, login dual, logout con revocación, SMTP reset y Ley N.º 8968' },
    { name: 'ATS', description: 'Vacantes, postulaciones, CV PDF, entrevistas, evaluaciones y mensajería' },
    { name: 'Agentes IA (10)', description: '10 agentes de IA con failover multi-proveedor y enmascaramiento PII' },
    { name: 'APIs Externas CR', description: 'BCCR (tipo de cambio) y 4 endpoints públicos del Ministerio de Hacienda CR' },
    { name: 'Reportes y Monitoreo', description: 'KPIs del embudo, exportación CSV y monitor en vivo de agentes IA' },
    { name: 'Webhooks n8n', description: 'Integración fail-closed con WF-01, WF-02 y WF-03' },
  ],
  paths: {
    '/health': {
      get: {
        tags: ['Salud'],
        summary: 'Verifica estado del servidor API',
        security: [],
        responses: { 200: { description: 'Servidor operativo' } },
      },
    },
    '/auth/register': {
      post: {
        tags: ['Autenticación y ARCO'],
        summary: 'Registro público de candidato con consentimiento Ley N.º 8968',
        security: [],
        responses: { 201: { description: 'Usuario creado + cookie httpOnly emitida' } },
      },
    },
    '/auth/login/candidato': {
      post: {
        tags: ['Autenticación y ARCO'],
        summary: 'Login Portal Candidato (rate-limited 10 req / 15 min)',
        security: [],
        responses: { 200: { description: 'Sesión iniciada con cookie httpOnly' } },
      },
    },
    '/auth/login/reclutador-admin': {
      post: {
        tags: ['Autenticación y ARCO'],
        summary: 'Login Portal Reclutador / Admin',
        security: [],
        responses: { 200: { description: 'Sesión iniciada con cookie httpOnly' } },
      },
    },
    '/auth/logout': {
      post: {
        tags: ['Autenticación y ARCO'],
        summary: 'Cierra sesión, revoca jti en MySQL (tokens_revocados) y limpia cookie httpOnly',
        responses: { 200: { description: 'Token revocado' } },
      },
    },
    '/auth/forgot-password': {
      post: {
        tags: ['Autenticación y ARCO'],
        summary: 'Solicita enlace de recuperación de contraseña por correo SMTP',
        security: [],
        responses: { 200: { description: 'Solicitud procesada sin revelar existencia del correo' } },
      },
    },
    '/auth/reset-password': {
      post: {
        tags: ['Autenticación y ARCO'],
        summary: 'Restablece contraseña con token SHA-256 de un solo uso',
        security: [],
        responses: { 200: { description: 'Contraseña actualizada' } },
      },
    },
    '/auth/arco/export': {
      get: {
        tags: ['Autenticación y ARCO'],
        summary: 'Descarga expediente completo JSON (Derecho ARCO de Acceso)',
        responses: { 200: { description: 'Expediente JSON descargable' } },
      },
    },
    '/auth/arco/delete': {
      delete: {
        tags: ['Autenticación y ARCO'],
        summary: 'Baja o anonimización definitiva con confirmación bcrypt y aviso SMTP',
        responses: { 200: { description: 'Cuenta eliminada o anonimizada con auditoría legal' } },
      },
    },
    '/vacantes': {
      get: { tags: ['ATS'], summary: 'Lista vacantes activas y catálogo ATS', responses: { 200: { description: 'Listado de vacantes' } } },
      post: { tags: ['ATS'], summary: 'Crea vacante (reclutador/admin)', responses: { 201: { description: 'Vacante creada' } } },
    },
    '/postulaciones': {
      post: { tags: ['ATS'], summary: 'Postulación con carga de CV en PDF (multer + pdf-parse)', responses: { 201: { description: 'Postulación registrada' } } },
    },
    '/candidatos/{id_postulacion}/cv': {
      get: {
        tags: ['ATS'],
        summary: 'Descarga segura del CV PDF (autenticada y filtrada por empresa del reclutador/admin)',
        parameters: [{ name: 'id_postulacion', in: 'path', required: true, schema: { type: 'integer', minimum: 1 } }],
        responses: {
          200: { description: 'Archivo PDF' },
          404: { description: 'Postulación no encontrada o perteneciente a otra empresa' },
          422: { description: 'Parámetro id_postulacion no numérico' },
        },
      },
    },
    '/mensajes': {
      post: {
        tags: ['ATS'],
        summary: 'Envía mensaje validando idReceptor, idPostulacion, pertenencia a empresa y máximo 2000 caracteres',
        responses: {
          201: { description: 'Mensaje registrado' },
          403: { description: 'Postulación ajena o receptor fuera de alcance' },
          422: { description: 'Error de validación en receptor, postulación o longitud' },
        },
      },
    },
    '/evaluaciones/{id}/responder': {
      post: {
        tags: ['ATS'],
        summary: 'Responde una evaluación asignada; calcula el puntaje en servidor e impide reenvíos',
        parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'integer', minimum: 1 } }],
        responses: {
          200: { description: 'Resultado guardado con puntaje calculado en servidor' },
          403: { description: 'Evaluación no asignada al candidato' },
          409: { description: 'Evaluación ya completada (no se sobrescribe)' },
        },
      },
    },
    '/ai/cv-analyzer': { post: { tags: ['Agentes IA (10)'], summary: 'Agente 1: Análisis de compatibilidad CV vs. Vacante', responses: { 200: { description: 'Resultado JSON' } } } },
    '/ai/vacancy-writer': { post: { tags: ['Agentes IA (10)'], summary: 'Agente 2: Redactor inclusivo de vacantes', responses: { 200: { description: 'Resultado JSON' } } } },
    '/ai/candidate-comparator': { post: { tags: ['Agentes IA (10)'], summary: 'Agente 3: Comparador y ranking de candidatos', responses: { 200: { description: 'Resultado JSON' } } } },
    '/ai/evaluation-generator': { post: { tags: ['Agentes IA (10)'], summary: 'Agente 4: Generador de evaluaciones técnicas', responses: { 200: { description: 'Resultado JSON' } } } },
    '/ai/career-coach': { post: { tags: ['Agentes IA (10)'], summary: 'Agente 5: Coach de carrera para candidatos', responses: { 200: { description: 'Resultado JSON' } } } },
    '/ai/interview-simulator': { post: { tags: ['Agentes IA (10)'], summary: 'Agente 6: Simulador de entrevistas (texto y voz)', responses: { 200: { description: 'Resultado JSON' } } } },
    '/ai/executive-report': { post: { tags: ['Agentes IA (10)'], summary: 'Agente 7: Resumen ejecutivo del embudo de selección', responses: { 200: { description: 'Resultado JSON' } } } },
    '/ai/legal-compliance': { post: { tags: ['Agentes IA (10)'], summary: 'Agente 8: Auditoría de cumplimiento Ley N.º 8968 y sesgos', responses: { 200: { description: 'Resultado JSON' } } } },
    '/ai/escanear-documento': { post: { tags: ['Agentes IA (10)'], summary: 'Agente 9 (Visión): Escáner de cédula/constancia Hacienda + validación automática', responses: { 200: { description: 'Datos extraídos y estado tributario' } } } },
    '/ai/generar-banner': { post: { tags: ['Agentes IA (10)'], summary: 'Agente 10 (Multimedia): Copy + banner gráfico 1200×628 PNG', responses: { 200: { description: 'Copy y composición SVG/PNG' } } } },
    '/external/bccr/exchange-rate': { get: { tags: ['APIs Externas CR'], summary: 'Tipo de cambio oficial BCCR (con caché MySQL resiliente)', responses: { 200: { description: 'Compra y venta CRC/USD' } } } },
    '/hacienda/contribuyente/{cedula}': {
      get: {
        tags: ['APIs Externas CR'],
        summary: 'Consulta estado tributario en Ministerio de Hacienda CR',
        parameters: [{ name: 'cedula', in: 'path', required: true, schema: { type: 'string' } }],
        responses: { 200: { description: 'Estado tributario normalizado' } },
      },
    },
    '/hacienda/cabys': { get: { tags: ['APIs Externas CR'], summary: 'Búsqueda en catálogo oficial CABYS', responses: { 200: { description: 'Resultados CABYS' } } } },
    '/hacienda/exoneracion/{autorizacion}': {
      get: {
        tags: ['APIs Externas CR'],
        summary: 'Consulta de exoneración vigente en Hacienda CR',
        parameters: [{ name: 'autorizacion', in: 'path', required: true, schema: { type: 'string' } }],
        responses: { 200: { description: 'Detalle de exoneración' } },
      },
    },
    '/hacienda/tipo-cambio': { get: { tags: ['APIs Externas CR'], summary: 'Tipo de cambio de referencia Hacienda CR', responses: { 200: { description: 'Tipo de cambio' } } } },
    '/reportes/exportar-csv': { get: { tags: ['Reportes y Monitoreo'], summary: 'Exporta reporte de candidatos/embudo en CSV', responses: { 200: { description: 'Archivo CSV' } } } },
    '/reportes/ia-monitor': { get: { tags: ['Reportes y Monitoreo'], summary: 'Monitor en vivo de los agentes IA (bitacora_agentes_ia y failover)', responses: { 200: { description: 'Métricas y últimas ejecuciones de IA' } } } },
    '/reportes/vacantes-postulaciones': {
      get: {
        tags: ['Reportes y Monitoreo'],
        summary: 'Reporte diario (24h) de vacantes disponibles y postulaciones (solo rol admin)',
        responses: {
          200: {
            description:
              'Snapshot con generadoEn, proximaActualizacion, alcance (empresa|global), kpis, porEtapa, topVacantes y porDia',
          },
          403: { description: 'Acceso denegado (solo rol admin)' },
        },
      },
    },
    '/reportes/vacantes-postulaciones/actualizar': {
      post: {
        tags: ['Reportes y Monitoreo'],
        summary: 'Fuerza la regeneración inmediata del reporte de vacantes y postulaciones (solo admin, 1 vez cada 10 min)',
        responses: {
          200: { description: 'Reporte regenerado y persistido' },
          403: { description: 'Acceso denegado (solo rol admin)' },
          429: { description: 'Límite de actualización alcanzado (máximo 1 vez cada 10 minutos por usuario)' },
        },
      },
    },
    '/external/webhooks/n8n/receive/{evento}': {
      post: {
        tags: ['Webhooks n8n'],
        summary: 'Webhook entrante n8n protegido con x-nexaflow-webhook-secret (fail-closed)',
        parameters: [{ name: 'evento', in: 'path', required: true, schema: { type: 'string' } }],
        responses: { 200: { description: 'Evento procesado' }, 401: { description: 'Secreto inválido o ausente' } },
      },
    },
  },
};

module.exports = swaggerSpec;
