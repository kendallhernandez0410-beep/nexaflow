const OpenAI = require('openai');
const env = require('../config/env');
const aiAuditModel = require('../models/aiAuditModel');
const { AppError } = require('../middlewares/errorHandler');

const PROVIDER_CONFIGS = {
  gemini: {
    name: 'gemini',
    baseURL: 'https://generativelanguage.googleapis.com/v1beta/openai/',
    textModel: 'gemma-4-31b-it',
    visionModel: 'gemini-2.0-flash',
    supportsVision: true,
    getApiKey: () => env.ai.geminiApiKey || '',
  },
  openrouter: {
    name: 'openrouter',
    baseURL: 'https://openrouter.ai/api/v1',
    textModel: 'openrouter/free',
    visionModel: 'google/gemini-2.0-flash-001',
    supportsVision: true,
    getApiKey: () => env.ai.openrouterApiKey || env.ai.apiKey || '',
    extraHeaders: () => ({
      'HTTP-Referer': env.ai.appUrl,
      'X-Title': env.ai.appName,
    }),
  },
  groq: {
    name: 'groq',
    baseURL: 'https://api.groq.com/openai/v1',
    textModel: 'llama-3.3-70b-versatile',
    visionModel: null,
    supportsVision: false,
    getApiKey: () => env.ai.groqApiKey || '',
  },
};

const DEFAULT_CHAIN = ['gemini', 'openrouter', 'groq'];
const clientCache = new Map();

const getProviderClient = (providerName) => {
  const cfg = PROVIDER_CONFIGS[providerName];
  if (!cfg) return null;

  const apiKey = cfg.getApiKey();
  if (!apiKey) return null;

  const cacheKey = `${providerName}:${apiKey.slice(0, 8)}`;
  if (!clientCache.has(cacheKey)) {
    clientCache.set(
      cacheKey,
      new OpenAI({
        apiKey,
        baseURL: cfg.baseURL,
        timeout: 12000,
        maxRetries: 0,
        ...(cfg.extraHeaders ? { defaultHeaders: cfg.extraHeaders() } : {}),
      })
    );
  }

  return {
    client: clientCache.get(cacheKey),
    config: cfg,
  };
};

const resetClientCache = () => {
  clientCache.clear();
};

const hasAnyAiProvider = () =>
  DEFAULT_CHAIN.some((name) => Boolean(PROVIDER_CONFIGS[name].getApiKey()));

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

const buildProviderOrder = (proveedorPreferido, requiresVision) => {
  const preferred = PROVIDER_CONFIGS[proveedorPreferido] ? proveedorPreferido : 'gemini';
  const ordered = [preferred, ...DEFAULT_CHAIN.filter((p) => p !== preferred)];
  return requiresVision ? ordered.filter((p) => PROVIDER_CONFIGS[p].supportsVision) : ordered;
};

/**
 * Enmascara PII (cédulas de Costa Rica, correos y teléfonos) antes de enviar
 * prompts de texto a proveedores LLM externos (Ley N.º 8968 - minimización de datos).
 */
const maskPii = (text) => {
  if (typeof text !== 'string' || !text) return text;
  return text
    .replace(/\b[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}\b/gi, '[EMAIL_REDACTADO]')
    .replace(/\b\d-\d{4}-\d{4}\b/g, '[CEDULA_REDACTADA]')
    .replace(/\b\d{9,12}\b/g, '[ID_REDACTADO]')
    .replace(/(?:\+506[\s-]?)?\b[245678]\d{3}[\s-]?\d{4}\b/g, '[TELEFONO_REDACTADO]');
};

/**
 * Función centralizada para los 10 agentes de IA con respaldo automático (fallback)
 * entre Google AI Studio (Gemini/Gemma), OpenRouter y Groq Cloud.
 * Evita caídas por cuota (HTTP 429) o falta de API Key y registra el proveedor ganador
 * en `bitacora_agentes_ia`.
 */
const runAgent = async ({
  id_usuario = null,
  usuarioId = null,
  nombre_agente,
  agentName,
  proveedorPreferido = 'gemini',
  systemPrompt,
  userPrompt,
  imageBase64 = null,
  imageMimeType = 'image/jpeg',
  jsonMode = true,
  expectJson,
  temperature = 0.3,
  inputPayload = {},
}) => {
  const startedAt = Date.now();
  const resolvedAgentName = nombre_agente || agentName || 'unknownAgent';
  const resolvedUserId = id_usuario ?? usuarioId ?? null;
  const wantJson = expectJson !== undefined ? expectJson : jsonMode;
  const requiresVision = Boolean(imageBase64);
  const sanitizedPrompt = requiresVision ? String(userPrompt || '') : maskPii(String(userPrompt || ''));
  const promptResumen = `${resolvedAgentName}: ${sanitizedPrompt.slice(0, 220)}`;

  const providerOrder = buildProviderOrder(proveedorPreferido, requiresVision);
  const errorsByProvider = [];

  for (const providerName of providerOrder) {
    const entry = getProviderClient(providerName);
    if (!entry) {
      errorsByProvider.push(`${providerName}: API key no configurada`);
      continue;
    }

    const { client, config } = entry;
    const model = requiresVision ? config.visionModel : config.textModel;

    try {
      const userContent = requiresVision
        ? [
            { type: 'text', text: sanitizedPrompt },
            {
              type: 'image_url',
              image_url: {
                url: imageBase64.startsWith('data:')
                  ? imageBase64
                  : `data:${imageMimeType};base64,${imageBase64}`,
              },
            },
          ]
        : sanitizedPrompt;

      const completion = await client.chat.completions.create({
        model,
        temperature,
        ...(wantJson && !requiresVision ? { response_format: { type: 'json_object' } } : {}),
        messages: [
          { role: 'system', content: systemPrompt },
          { role: 'user', content: userContent },
        ],
      });

      const rawContent = completion.choices?.[0]?.message?.content || '';
      const parsedOutput = wantJson ? parseJsonResponse(rawContent) : { texto: rawContent.trim() };

      const usage = completion.usage || {};
      const latenciaMs = Date.now() - startedAt;
      const modeloRegistrado = `${providerName}:${model}`;

      let auditLog = null;
      try {
        auditLog = await aiAuditModel.logUsage({
          usuarioId: resolvedUserId,
          agente: resolvedAgentName,
          modelo: modeloRegistrado,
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
        // No bloquear la respuesta si falla el log secundario
      }

      return {
        agente: resolvedAgentName,
        proveedor: providerName,
        modelo: modeloRegistrado,
        latenciaMs,
        bitacoraId: auditLog ? auditLog.id : null,
        resultado: parsedOutput,
      };
    } catch (error) {
      const status = error?.status || error?.response?.status || '';
      errorsByProvider.push(`${providerName} (${status || 'error'}): ${error.message}`);
      // Continuar automáticamente al siguiente proveedor disponible en la cadena (429, timeout, 5xx, etc.)
    }
  }

  const latenciaMs = Date.now() - startedAt;
  const summaryError = errorsByProvider.join(' | ') || 'Ningún proveedor de IA configurado.';

  try {
    await aiAuditModel.logUsage({
      usuarioId: resolvedUserId,
      agente: resolvedAgentName,
      modelo: `${proveedorPreferido}:unavailable`,
      promptResumen,
      entrada: inputPayload,
      salida: {},
      latenciaMs,
      estado: 'error',
      errorMensaje: summaryError,
    });
  } catch (_) {
    // Silenciar fallo secundario de bitácora
  }

  if (!hasAnyAiProvider()) {
    throw new AppError(
      'Ninguna llave de IA está configurada (GEMINI_API_KEY, OPENROUTER_API_KEY o GROQ_API_KEY).',
      503,
      'AI_NOT_CONFIGURED'
    );
  }

  throw new AppError(
    `Error ejecutando '${resolvedAgentName}' en todos los proveedores: ${summaryError}`,
    502,
    'AI_AGENT_EXECUTION_ERROR'
  );
};

module.exports = {
  PROVIDER_CONFIGS,
  runAgent,
  executeAgent: runAgent,
  parseJsonResponse,
  maskPii,
  resetClientCache,
  hasAnyAiProvider,
};
