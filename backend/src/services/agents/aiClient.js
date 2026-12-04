const OpenAI = require('openai');
const env = require('../../config/env');
const aiAuditModel = require('../../models/aiAuditModel');
const { AppError } = require('../../middlewares/errorHandler');

let cachedClient = null;

const getOpenAIClient = () => {
  if (!env.ai.apiKey) {
    throw new AppError(
      'AI_API_KEY no está configurada. Defínela en el archivo .env para ejecutar los agentes de IA.',
      503,
      'AI_NOT_CONFIGURED'
    );
  }

  if (!cachedClient) {
    cachedClient = new OpenAI({
      apiKey: env.ai.apiKey,
      baseURL: env.ai.baseURL,
      defaultHeaders: {
        'HTTP-Referer': env.ai.appUrl,
        'X-Title': env.ai.appName,
      },
    });
  }

  return cachedClient;
};

const resetClientCache = () => {
  cachedClient = null;
};

/**
 * Extrae y parsea JSON de la respuesta del modelo (remueve bloques ```json si existen).
 */
const parseJsonResponse = (rawText) => {
  if (typeof rawText !== 'string' || !rawText.trim()) {
    throw new Error('El modelo devolvió una respuesta vacía.');
  }

  const cleaned = rawText
    .trim()
    .replace(/^```(?:json)?\s*/i, '')
    .replace(/\s*```$/i, '')
    .trim();

  return JSON.parse(cleaned);
};

/**
 * Ejecuta una llamada a un agente de IA y registra automáticamente la bitácora
 * en la tabla `bitacora_agentes_ia` (tanto en éxito como en error).
 */
const executeAgent = async ({
  agentName,
  usuarioId = null,
  systemPrompt,
  userPrompt,
  inputPayload = {},
  expectJson = true,
  temperature = 0.3,
  model = env.ai.model,
}) => {
  const startedAt = Date.now();
  const promptResumen = `${agentName}: ${String(userPrompt).slice(0, 220)}`;

  try {
    const client = getOpenAIClient();

    const completion = await client.chat.completions.create({
      model,
      temperature,
      ...(expectJson ? { response_format: { type: 'json_object' } } : {}),
      messages: [
        { role: 'system', content: systemPrompt },
        { role: 'user', content: userPrompt },
      ],
    });

    const rawContent = completion.choices?.[0]?.message?.content || '';
    const parsedOutput = expectJson ? parseJsonResponse(rawContent) : { texto: rawContent.trim() };

    const usage = completion.usage || {};
    const latenciaMs = Date.now() - startedAt;

    let auditLog = null;
    try {
      auditLog = await aiAuditModel.logUsage({
        usuarioId,
        agente: agentName,
        modelo: model,
        promptResumen,
        entrada: inputPayload,
        salida: parsedOutput,
        tokensEntrada: usage.prompt_tokens || 0,
        tokensSalida: usage.completion_tokens || 0,
        tokensTotales: usage.total_tokens || 0,
        latenciaMs,
        estado: 'exito',
      });
    } catch (_) {
      // No bloquear la respuesta del agente si el log falla en modo degradado
    }

    return {
      agente: agentName,
      modelo: model,
      latenciaMs,
      bitacoraId: auditLog ? auditLog.id : null,
      resultado: parsedOutput,
    };
  } catch (error) {
    const latenciaMs = Date.now() - startedAt;

    try {
      await aiAuditModel.logUsage({
        usuarioId,
        agente: agentName,
        modelo: model,
        promptResumen,
        entrada: inputPayload,
        salida: {},
        latenciaMs,
        estado: 'error',
        errorMensaje: error.message,
      });
    } catch (_) {
      // Silenciar fallo secundario de bitácora
    }

    if (error instanceof AppError) {
      throw error;
    }

    throw new AppError(
      `Error ejecutando el agente '${agentName}': ${error.message}`,
      502,
      'AI_AGENT_EXECUTION_ERROR'
    );
  }
};

module.exports = {
  getOpenAIClient,
  resetClientCache,
  parseJsonResponse,
  executeAgent,
};
