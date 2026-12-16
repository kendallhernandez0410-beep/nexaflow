/**
 * ============================================================================
 * Agente 11: adminCopilotAgent — ALCANCE GLOBAL DE PLATAFORMA SaaS
 * ============================================================================
 * Este agente opera con visibilidad consolidada global sobre la plataforma
 * NexaFlow Costa Rica (usuarios, vacantes, embudo, BCCR, auditoría legal,
 * bitácora de IA y documentos RAG globales).
 *
 * RESTRICCIÓN DE SEGURIDAD:
 * Su ruta (`POST /api/ai/admin-chat`) está protegida estrictamente mediante
 * `authMiddleware` + `roleMiddleware('admin')` (equivalente a `requireRole('admin')`),
 * por lo que ningún candidato ni reclutador de empresa individual puede invocarlo.
 * ============================================================================
 */
const db = require('../../config/db');
const { runAgent } = require('../aiClient');
const { buscarContextoRAG } = require('../driveRagService');
const chatbotHistoryModel = require('../../models/chatbotHistoryModel');

const stripMarkdown = (text) =>
  String(text || '')
    .replace(/\*\*(.*?)\*\*/g, '$1')
    .replace(/__(.*?)__/g, '$1')
    .replace(/^\s*\*\s+/gm, '- ')
    .replace(/^#{1,6}\s+/gm, '')
    .replace(/\*/g, '')
    .replace(/`/g, '')
    .trim();

/**
 * Recolecta métricas reales en vivo desde MySQL para el Copiloto Ejecutivo Admin.
 */
const fetchLiveSystemSnapshot = async () => {
  const [usersRes, vacanciesRes, funnelRes, bccrRes, legalRes, aiLogsRes, aiByAgentRes] =
    await Promise.all([
      db.query(`
        SELECT r.nombre AS rol, COUNT(*) AS total
        FROM usuarios u
        INNER JOIN roles r ON r.id_rol = u.id_rol
        WHERE u.estado = 'activo'
        GROUP BY r.nombre
      `),
      db.query(`
        SELECT estado, COUNT(*) AS total
        FROM vacantes
        GROUP BY estado
      `),
      db.query(`
        SELECT etapa_actual AS etapa, COUNT(*) AS total, ROUND(AVG(puntaje_ia), 1) AS promedio_ia
        FROM postulaciones
        GROUP BY etapa_actual
        ORDER BY FIELD(etapa_actual, 'Postulados', 'Preselección', 'Entrevista', 'Oferta')
      `),
      db.query(`
        SELECT compra, venta, fecha_consulta
        FROM tipo_cambio_bccr
        ORDER BY fecha_consulta DESC
        LIMIT 1
      `),
      db.query(`
        SELECT a.tipo_accion, COALESCE(u.correo, 'sistema') AS usuario, a.detalle, a.marca_tiempo
        FROM auditoria_legal a
        LEFT JOIN usuarios u ON u.id_usuario = a.id_usuario
        ORDER BY a.marca_tiempo DESC
        LIMIT 5
      `),
      db.query(`SELECT COUNT(*) AS total_ejecuciones FROM bitacora_agentes_ia`),
      db.query(`
        SELECT nombre_agente, COUNT(*) AS total
        FROM bitacora_agentes_ia
        GROUP BY nombre_agente
        ORDER BY total DESC
        LIMIT 6
      `),
    ]);

  return {
    usuariosActivosPorRol: usersRes.rows || [],
    vacantesPorEstado: vacanciesRes.rows || [],
    embudoPostulaciones: funnelRes.rows || [],
    tipoCambioBccr: bccrRes.rows?.[0] || null,
    ultimosEventosLegales: legalRes.rows || [],
    totalEjecucionesIa: Number(aiLogsRes.rows?.[0]?.total_ejecuciones || 0),
    topAgentesIa: aiByAgentRes.rows || [],
  };
};

/**
 * Agente 11: adminCopilotAgent
 * Chatbot Ejecutivo exclusivo para el rol `admin` alimentado con MySQL en vivo + RAG de Google Drive.
 */
const runAdminCopilotAgent = async ({ mensaje, historial = [], usuarioId = null }) => {
  const cleanMessage = String(mensaje || '').trim();

  const [snapshot, ragContext] = await Promise.all([
    fetchLiveSystemSnapshot(),
    buscarContextoRAG(cleanMessage, null, 3).catch(() => ({
      contextoTexto: '',
      fragmentos: [],
      fuentes: [],
    })),
  ]);

  const historyLines = Array.isArray(historial)
    ? historial
        .slice(-8)
        .map((m) => `${m.rol === 'assistant' || m.role === 'assistant' ? 'Asistente' : 'Admin'}: ${m.contenido || m.content || ''}`)
        .filter(Boolean)
        .join('\n')
    : '';

  const ragSection = ragContext.contextoTexto
    ? `\nDOCUMENTOS INTERNOS RELEVANTES (RAG Google Drive → MySQL):\n${ragContext.contextoTexto}\n`
    : '\nDOCUMENTOS INTERNOS (RAG): Sin fragmentos específicos coincidentes para esta consulta.\n';

  const systemPrompt = `Eres "Nexo", la mascota y Asistente Ejecutivo de Administración de "NexaFlow Costa Rica" ("Conectamos talento, impulsamos futuro.").
Tu interlocutor es exclusivamente un Administrador autenticado.
REGLA ESTRICTA DE ALCANCE:
- Responde ÚNICAMENTE consultas relacionadas con la plataforma NexaFlow Costa Rica (sus módulos, vacantes, postulaciones, embudo, analítica de IA, indicadores financieros/BCCR, auditoría Ley N.º 8968, usuarios, políticas internas o cómo usar el panel de Administración).
- Si el usuario pregunta sobre cualquier tema ajeno a NexaFlow (recetas, deportes, noticias generales, tareas escolares, programación general ajena a la plataforma, chistes, etc.), responde amablemente: "Solo puedo ayudarte con consultas relacionadas con la plataforma NexaFlow y tu panel de Administración."
- NO menciones términos técnicos internos como "MySQL", "RAG", "base de datos" ni "Google Drive" en tus respuestas; habla de forma natural sobre "los datos de la plataforma" y "las políticas internas".
- Responde en español claro, ejecutivo y conciso en TEXTO PLANO (NO uses asteriscos ni negritas ni formato Markdown; si haces listas usa guiones -), citando SIEMPRE las cifras reales de abajo sin inventar datos.

ESTADO REAL EN VIVO DE MYSQL (nexaflow):
- Usuarios activos por rol: ${JSON.stringify(snapshot.usuariosActivosPorRol)}
- Vacantes por estado: ${JSON.stringify(snapshot.vacantesPorEstado)}
- Embudo de postulaciones: ${JSON.stringify(snapshot.embudoPostulaciones)}
- Último tipo de cambio BCCR (CRC/USD): ${JSON.stringify(snapshot.tipoCambioBccr)}
- Últimos 5 eventos de auditoría legal (Ley N.º 8968): ${JSON.stringify(snapshot.ultimosEventosLegales)}
- Total de ejecuciones en bitacora_agentes_ia: ${snapshot.totalEjecucionesIa}
- Agentes de IA más usados: ${JSON.stringify(snapshot.topAgentesIa)}
${ragSection}
Si citas información de un documento RAG, menciona el nombre del documento fuente.`;

  const userPrompt = `${historyLines ? `Historial reciente de esta conversación:\n${historyLines}\n\n` : ''}Consulta actual del Administrador:\n${cleanMessage}`;

  const response = await runAgent({
    id_usuario: usuarioId,
    nombre_agente: 'adminCopilotAgent',
    proveedorPreferido: 'gemini',
    systemPrompt,
    userPrompt,
    jsonMode: false,
    temperature: 0.25,
    inputPayload: {
      longitudMensaje: cleanMessage.length,
      turnosHistorial: Array.isArray(historial) ? historial.length : 0,
      fuentesRag: ragContext.fuentes,
    },
  });

  const respuestaTexto = stripMarkdown(response?.resultado?.texto || '');

  try {
    await chatbotHistoryModel.saveExchange({
      usuarioId,
      chatbot: 'admin_copilot',
      mensajeUsuario: cleanMessage,
      respuestaIa: respuestaTexto,
      modeloUsado: response?.modelo || null,
    });
  } catch (_) {
    // No bloquear respuesta del copiloto si falla el guardado secundario
  }

  return {
    respuesta: respuestaTexto,
    modelo_usado: response?.modelo || 'desconocido',
    proveedor: response?.proveedor || null,
    fuente_datos: 'MySQL + RAG',
    fuentes_rag: ragContext.fuentes || [],
    bitacoraId: response?.bitacoraId || null,
  };
};

module.exports = {
  runAdminCopilotAgent,
  fetchLiveSystemSnapshot,
};
