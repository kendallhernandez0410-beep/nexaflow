jest.mock('../src/services/aiClient');

const { runAgent } = require('../src/services/aiClient');
const { runAiActivityReporterAgent } = require('../src/services/agents/aiActivityReporterAgent');

describe('aiActivityReporterAgent (Informe Ejecutivo de Gobernanza IA y Publicaciones)', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('invoca runAgent en jsonMode con estadísticas reales de bitacora_agentes_ia y vacantes', async () => {
    const estadisticasCrudas = {
      bitacoraIa: {
        total_ejecuciones: 18,
        por_agente: [{ nombre_agente: 'cvAnalyzerAgent', modelo_usado: 'gemini:gemma-4-31b-it', total: 8 }],
      },
      vacantes: { total: 12, activas: 10, pausadas: 1, cerradas: 1 },
    };

    const mockInforme = {
      titulo_informe: 'Informe Ejecutivo de Gobernanza IA y Publicaciones — NexaFlow CR',
      resumen_ejecutivo: 'Se registran 18 ejecuciones auditadas y 10 vacantes activas.',
      agente_estrella: 'cvAnalyzerAgent (8 ejecuciones)',
      analisis_publicaciones: 'Alta demanda en Ingeniería de Software.',
      hallazgos_clave: ['Uso balanceado de modelos gratuitos', 'Buen ajuste promedio IA'],
      recomendaciones_optimizacion: ['Priorizar vacantes con mayor conversión'],
    };

    runAgent.mockResolvedValue({
      agente: 'aiActivityReporterAgent',
      modelo: 'openrouter:openrouter/free',
      bitacoraId: 101,
      resultado: mockInforme,
    });

    const res = await runAiActivityReporterAgent({ estadisticasCrudas, usuarioId: 3 });

    expect(runAgent).toHaveBeenCalledWith(
      expect.objectContaining({
        id_usuario: 3,
        nombre_agente: 'aiActivityReporterAgent',
        jsonMode: true,
        userPrompt: expect.stringContaining('cvAnalyzerAgent'),
      })
    );
    expect(res.resultado).toEqual(mockInforme);
  });
});
