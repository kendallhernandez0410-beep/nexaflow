const mockCreateCompletion = jest.fn();

jest.mock('openai', () =>
  jest.fn().mockImplementation(() => ({
    chat: {
      completions: {
        create: mockCreateCompletion,
      },
    },
  }))
);

jest.mock('../src/models/aiAuditModel');

const env = require('../src/config/env');
const aiAuditModel = require('../src/models/aiAuditModel');
const { resetClientCache, runAgent } = require('../src/services/aiClient');
const {
  AGENT_RESULT_SCHEMAS,
  validateAgentResult,
  getAgentSchema,
} = require('../src/schemas/agentResults');

describe('PASO 1: Contratos Zod de agentes (agentResults.js) y reintento en aiClient', () => {
  const prevGemini = env.ai.geminiApiKey;
  const prevOpenRouter = env.ai.openrouterApiKey;
  const prevGroq = env.ai.groqApiKey;
  const prevApiKey = env.ai.apiKey;

  beforeEach(() => {
    env.ai.geminiApiKey = 'test-gemini-key';
    env.ai.openrouterApiKey = '';
    env.ai.groqApiKey = '';
    env.ai.apiKey = '';
    resetClientCache();
    jest.clearAllMocks();
  });

  afterAll(() => {
    env.ai.geminiApiKey = prevGemini;
    env.ai.openrouterApiKey = prevOpenRouter;
    env.ai.groqApiKey = prevGroq;
    env.ai.apiKey = prevApiKey;
  });

  it('define esquemas registrados para los 15 agentes del sistema', () => {
    const expectedAgents = [
      'cvAnalyzerAgent',
      'jobWriterAgent',
      'candidateComparatorAgent',
      'techTestGeneratorAgent',
      'careerCoachAgent',
      'interviewSimulatorAgent',
      'analyticsReporterAgent',
      'complianceAuditorAgent',
      'documentVisionAgent',
      'mediaBannerAgent',
      'adminCopilotAgent',
      'aiActivityReporterAgent',
      'documentAgent',
      'blindCvAgent',
      'chartAgent',
    ];

    expect(Object.keys(AGENT_RESULT_SCHEMAS)).toHaveLength(15);
    for (const name of expectedAgents) {
      expect(getAgentSchema(name)).toBeTruthy();
    }
  });

  it('valida correctamente salidas válidas con campos actuales y campos visuales opcionales', () => {
    const validCv = validateAgentResult('cvAnalyzerAgent', {
      porcentajeCompatibilidad: 86,
      habilidadesTecnicas: ['Node.js', 'MySQL'],
      habilidadesBlandas: ['Comunicación'],
      fortalezasClave: ['APIs REST'],
      brechasIdentificadas: ['Kubernetes'],
      resumenEjecutivo: 'Candidato sólido.',
      puntajesParciales: {
        experiencia: 90,
        habilidadesTecnicas: 85,
        educacion: 80,
      },
      tipoVisual: 'radar_compare',
    });

    expect(validCv.ok).toBe(true);
    expect(validCv.data.porcentajeCompatibilidad).toBe(86);
    expect(validCv.data.tipoVisual).toBe('radar_compare');
  });

  it('rechaza salidas inválidas indicando los campos con error', () => {
    const invalidCv = validateAgentResult('cvAnalyzerAgent', {
      porcentajeCompatibilidad: 150, // fuera de rango 0-100
      habilidadesTecnicas: 'Node.js', // debería ser array
      resumenEjecutivo: '',
    });

    expect(invalidCv.ok).toBe(false);
    expect(invalidCv.errors.length).toBeGreaterThanOrEqual(2);
    expect(invalidCv.errors.join(' ')).toContain('porcentajeCompatibilidad');
  });

  it('reintenta una vez cuando la primera salida del modelo es inválida y responde OK si el reintento corrige el esquema', async () => {
    mockCreateCompletion
      .mockResolvedValueOnce({
        choices: [
          {
            message: {
              content: JSON.stringify({
                porcentajeCompatibilidad: 'mucho', // inválido
                habilidadesTecnicas: [],
              }),
            },
          },
        ],
        usage: { prompt_tokens: 50, completion_tokens: 30, total_tokens: 80 },
      })
      .mockResolvedValueOnce({
        choices: [
          {
            message: {
              content: JSON.stringify({
                porcentajeCompatibilidad: 84,
                habilidadesTecnicas: ['React', 'TypeScript'],
                habilidadesBlandas: ['Trabajo en equipo'],
                fortalezasClave: ['Experiencia frontend'],
                brechasIdentificadas: ['GraphQL'],
                resumenEjecutivo: 'Buen ajuste para el puesto.',
              }),
            },
          },
        ],
        usage: { prompt_tokens: 90, completion_tokens: 60, total_tokens: 150 },
      });
    aiAuditModel.logUsage.mockResolvedValueOnce({ id: 'log-retry-ok' });

    const res = await runAgent({
      id_usuario: 1,
      nombre_agente: 'cvAnalyzerAgent',
      proveedorPreferido: 'gemini',
      systemPrompt: 'Analiza CV',
      userPrompt: 'CV de prueba',
      jsonMode: true,
    });

    expect(mockCreateCompletion).toHaveBeenCalledTimes(2);
    expect(res.resultado.porcentajeCompatibilidad).toBe(84);
    expect(res.bitacoraId).toBe('log-retry-ok');
  });

  it('devuelve error 502 claro (AI_INVALID_OUTPUT_SCHEMA) si falla la validación tras el reintento', async () => {
    mockCreateCompletion
      .mockResolvedValueOnce({
        choices: [{ message: { content: JSON.stringify({ porcentajeCompatibilidad: 999 }) } }],
        usage: { prompt_tokens: 40, completion_tokens: 20, total_tokens: 60 },
      })
      .mockResolvedValueOnce({
        choices: [{ message: { content: JSON.stringify({ porcentajeCompatibilidad: -10 }) } }],
        usage: { prompt_tokens: 40, completion_tokens: 20, total_tokens: 60 },
      });
    aiAuditModel.logUsage.mockResolvedValueOnce({ id: 'log-retry-fail' });

    await expect(
      runAgent({
        id_usuario: 1,
        nombre_agente: 'cvAnalyzerAgent',
        proveedorPreferido: 'gemini',
        systemPrompt: 'Analiza CV',
        userPrompt: 'CV de prueba',
        jsonMode: true,
      })
    ).rejects.toMatchObject({
      statusCode: 502,
      code: 'AI_INVALID_OUTPUT_SCHEMA',
    });

    expect(mockCreateCompletion).toHaveBeenCalledTimes(2);
    expect(aiAuditModel.logUsage).toHaveBeenCalledWith(
      expect.objectContaining({
        agente: 'cvAnalyzerAgent',
        estado: 'error',
      })
    );
  });
});
