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
const agents = require('../src/services/agents');

const mockCompletionJson = (payload) => {
  mockCreateCompletion.mockResolvedValueOnce({
    choices: [{ message: { content: JSON.stringify(payload) } }],
    usage: { prompt_tokens: 120, completion_tokens: 180, total_tokens: 300 },
  });
  aiAuditModel.logUsage.mockResolvedValueOnce({ id: 'log-ia-1' });
};

describe('Los 8 Agentes de IA (OpenAI SDK + bitacora_agentes_ia)', () => {
  const originalApiKey = env.ai.apiKey;

  beforeEach(() => {
    env.ai.apiKey = 'test-openrouter-key';
    resetClientCache();
    jest.clearAllMocks();
  });

  afterAll(() => {
    env.ai.apiKey = originalApiKey;
  });

  it('Agente 1 (cvAnalyzerAgent): extrae habilidades, calcula compatibilidad y registra en bitácora', async () => {
    mockCompletionJson({
      porcentajeCompatibilidad: 88,
      habilidadesTecnicas: ['Node.js', 'PostgreSQL', 'Express'],
      habilidadesBlandas: ['Liderazgo'],
      fortalezasClave: ['Experiencia en APIs REST'],
      brechasIdentificadas: ['Kubernetes'],
      resumenEjecutivo: 'Candidato sólido para Backend Senior.',
    });

    const response = await agents.runCvAnalyzerAgent({
      cvTexto: 'Desarrollador Node.js con 5 años en Express y PostgreSQL.',
      vacanteTitulo: 'Backend Senior Node.js',
      vacanteRequisitos: 'Node.js, Express, PostgreSQL, Docker',
      usuarioId: 'user-1',
    });

    expect(response.agente).toBe('cvAnalyzerAgent');
    expect(response.resultado.porcentajeCompatibilidad).toBe(88);
    expect(aiAuditModel.logUsage).toHaveBeenCalledWith(
      expect.objectContaining({
        usuarioId: 'user-1',
        agente: 'cvAnalyzerAgent',
        tokensTotales: 300,
        estado: 'exito',
      })
    );
  });

  it('Agente 2 (jobWriterAgent): redacta descripción profesional de vacante', async () => {
    mockCompletionJson({
      tituloOptimizado: 'Ingeniero Backend Senior (Node.js)',
      resumenPuesto: 'Lidera la arquitectura de microservicios en NexaFlow.',
      responsabilidades: ['Diseñar APIs escalables'],
      requisitosIndispensables: ['Node.js', 'PostgreSQL'],
      requisitosDeseables: ['n8n'],
      beneficiosSugeridos: ['Trabajo híbrido'],
      llamadoAccion: 'Postúlate hoy.',
    });

    const response = await agents.runJobWriterAgent({
      puesto: 'Backend Node.js',
      requisitosBasicos: ['Node.js', 'PostgreSQL'],
      usuarioId: 'rec-1',
    });

    expect(response.agente).toBe('jobWriterAgent');
    expect(response.resultado.tituloOptimizado).toContain('Backend');
  });

  it('Agente 3 (candidateComparatorAgent): compara 2-3 candidatos y valida el límite máximo', async () => {
    await expect(
      agents.runCandidateComparatorAgent({
        vacanteTitulo: 'Backend',
        vacanteRequisitos: 'Node.js',
        candidatos: [{ id: '1' }, { id: '2' }, { id: '3' }, { id: '4' }],
      })
    ).rejects.toMatchObject({ statusCode: 400, code: 'INVALID_CANDIDATES_COUNT' });

    mockCompletionJson({
      comparativa: [
        { candidatoId: 'c1', nombre: 'Ana', puntajeAjuste: 92, pros: ['PostgreSQL'], contras: [] },
        { candidatoId: 'c2', nombre: 'Luis', puntajeAjuste: 79, pros: ['React'], contras: ['Menos SQL'] },
      ],
      recomendacionFinal: {
        candidatoRecomendadoId: 'c1',
        nombre: 'Ana',
        justificacion: 'Mayor experiencia en arquitectura backend.',
      },
    });

    const response = await agents.runCandidateComparatorAgent({
      vacanteTitulo: 'Backend Senior',
      vacanteRequisitos: 'Node.js y PostgreSQL',
      candidatos: [
        { id: 'c1', nombre: 'Ana', resumen: '6 años Node/SQL' },
        { id: 'c2', nombre: 'Luis', resumen: '3 años Fullstack' },
      ],
      usuarioId: 'rec-1',
    });

    expect(response.resultado.recomendacionFinal.candidatoRecomendadoId).toBe('c1');
  });

  it('Agente 4 (techTestGeneratorAgent): genera cuestionario técnico de opción múltiple en JSON', async () => {
    mockCompletionJson({
      puesto: 'Backend Node.js',
      nivel: 'Senior',
      tiempoSugeridoMinutos: 20,
      preguntas: [
        {
          id: 1,
          tema: 'Event Loop',
          enunciado: '¿Qué fase ejecuta callbacks de setImmediate?',
          opciones: { A: 'Timers', B: 'Check', C: 'Poll', D: 'Close' },
          respuestaCorrecta: 'B',
          explicacion: 'setImmediate se ejecuta en la fase Check.',
        },
      ],
    });

    const response = await agents.runTechTestGeneratorAgent({
      puesto: 'Backend Node.js',
      nivel: 'Senior',
      tecnologias: ['Node.js', 'PostgreSQL'],
      cantidadPreguntas: 5,
      usuarioId: 'rec-1',
    });

    expect(response.resultado.preguntas[0].respuestaCorrecta).toBe('B');
  });

  it('Agente 5 (careerCoachAgent): sugiere mejoras de CV al candidato', async () => {
    mockCompletionJson({
      puntajeCvActual: 76,
      puntosFuertes: ['Proyectos cuantificados'],
      mejorasPrioritarias: [{ seccion: 'Resumen', recomendacion: 'Agregar métricas', impacto: 'alto' }],
      palabrasClaveSugeridas: ['PostgreSQL', 'JWT'],
      planAccion30Dias: ['Actualizar portafolio'],
    });

    const response = await agents.runCareerCoachAgent({
      cvTexto: 'Desarrollador Junior buscando rol Backend.',
      objetivoProfesional: 'Backend Node.js',
      usuarioId: 'cand-1',
    });

    expect(response.agente).toBe('careerCoachAgent');
    expect(response.resultado.puntajeCvActual).toBe(76);
  });

  it('Agente 6 (interviewSimulatorAgent): genera preguntas técnicas y conductuales', async () => {
    mockCompletionJson({
      puesto: 'Backend Senior',
      preguntasTecnicas: [{ pregunta: '¿Cómo evitas SQL Injection?', queEvalua: 'Seguridad', pistaRespuestaIdeal: 'Consultas parametrizadas' }],
      preguntasConductuales: [{ pregunta: 'Cuéntame un conflicto técnico', competencia: 'Colaboración', guiaStar: 'STAR' }],
      retroalimentacionRespuestaPrevia: null,
    });

    const response = await agents.runInterviewSimulatorAgent({
      puesto: 'Backend Senior',
      nivel: 'Senior',
      usuarioId: 'cand-1',
    });

    expect(response.resultado.preguntasTecnicas).toHaveLength(1);
    expect(response.resultado.preguntasConductuales).toHaveLength(1);
  });

  it('Agente 7 (analyticsReporterAgent): genera reporte ejecutivo del embudo de selección', async () => {
    mockCompletionJson({
      resumenEjecutivo: 'La conversión de entrevista a oferta subió 12%.',
      indicadoresDestacados: ['120 postulados'],
      cuellosDeBotella: ['Revisión de CV'],
      recomendacionesAccionables: ['Automatizar cribado inicial con n8n'],
      reporteNarrativo: 'Durante el periodo analizado...',
    });

    const response = await agents.runAnalyticsReporterAgent({
      periodo: 'Noviembre 2026',
      metricasEmbudo: [
        { etapa_kanban: 'postulado', total: 120 },
        { etapa_kanban: 'entrevista', total: 18 },
      ],
      usuarioId: 'admin-1',
    });

    expect(response.agente).toBe('analyticsReporterAgent');
    expect(response.resultado.cuellosDeBotella).toContain('Revisión de CV');
  });

  it('Agente 8 (complianceAuditorAgent): audita cumplimiento Ley N.º 8968 y sesgos', async () => {
    mockCompletionJson({
      cumpleLey8968: false,
      libreDeSesgos: false,
      nivelRiesgo: 'alto',
      hallazgos: [
        {
          tipo: 'sesgo_discriminatorio',
          fragmento: 'solo hombres menores de 30 años',
          motivo: 'Discriminación por género y edad',
          sugerenciaCorreccion: 'Eliminar restricciones de edad y género',
        },
      ],
      textoSugeridoCorregido: 'Buscamos profesional en desarrollo de software.',
    });

    const response = await agents.runComplianceAuditorAgent({
      texto: 'Buscamos solo hombres menores de 30 años, enviar foto y estado civil.',
      usuarioId: 'rec-1',
    });

    expect(response.resultado.cumpleLey8968).toBe(false);
    expect(response.resultado.nivelRiesgo).toBe('alto');
  });

  it('debe registrar el fallo en bitacora_agentes_ia cuando el proveedor de IA lanza error', async () => {
    mockCreateCompletion.mockRejectedValueOnce(new Error('Rate limit exceeded'));
    aiAuditModel.logUsage.mockResolvedValueOnce({ id: 'log-err-1' });

    await expect(
      agents.runComplianceAuditorAgent({
        texto: 'Oferta laboral de prueba',
        usuarioId: 'rec-1',
      })
    ).rejects.toMatchObject({
      statusCode: 502,
      code: 'AI_AGENT_EXECUTION_ERROR',
    });

    expect(aiAuditModel.logUsage).toHaveBeenCalledWith(
      expect.objectContaining({
        agente: 'complianceAuditorAgent',
        estado: 'error',
        errorMensaje: expect.stringContaining('Rate limit exceeded'),
      })
    );
  });

  it('Failover 429: debe cambiar automáticamente de Gemini (429) a OpenRouter y registrar el proveedor ganador', async () => {
    const prevGemini = env.ai.geminiApiKey;
    const prevOpenRouter = env.ai.openrouterApiKey;
    env.ai.geminiApiKey = 'test-gemini-key';
    env.ai.openrouterApiKey = 'test-openrouter-key';
    resetClientCache();

    const rateLimitErr = new Error('Quota exceeded');
    rateLimitErr.status = 429;

    mockCreateCompletion
      .mockRejectedValueOnce(rateLimitErr)
      .mockResolvedValueOnce({
        choices: [
          {
            message: {
              content: JSON.stringify({
                titulo_optimizado: 'Ingeniero QA Senior',
                ok: true,
                fuente: 'openrouter',
              }),
            },
          },
        ],
        usage: { prompt_tokens: 50, completion_tokens: 40, total_tokens: 90 },
      });
    aiAuditModel.logUsage.mockResolvedValueOnce({ id: 'log-failover-1' });

    const res = await runAgent({
      id_usuario: 2,
      nombre_agente: 'jobWriterAgent',
      proveedorPreferido: 'gemini',
      systemPrompt: 'Devuelve JSON',
      userPrompt: 'Prueba failover 429',
      jsonMode: true,
    });

    expect(res.proveedor).toBe('openrouter');
    expect(res.modelo).toBe('openrouter:openrouter/free');
    expect(res.resultado.ok).toBe(true);
    expect(aiAuditModel.logUsage).toHaveBeenCalledWith(
      expect.objectContaining({
        agente: 'jobWriterAgent',
        modelo: 'openrouter:openrouter/free',
        estado: 'exito',
      })
    );

    env.ai.geminiApiKey = prevGemini;
    env.ai.openrouterApiKey = prevOpenRouter;
  });
});
