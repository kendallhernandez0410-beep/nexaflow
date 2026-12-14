jest.mock('../src/config/db');
jest.mock('../src/services/aiClient');
jest.mock('../src/services/driveRagService');

const db = require('../src/config/db');
const { runAgent } = require('../src/services/aiClient');
const { buscarContextoRAG } = require('../src/services/driveRagService');
const { runAdminCopilotAgent } = require('../src/services/agents/adminCopilotAgent');

describe('adminCopilotAgent (Copiloto Ejecutivo Admin con MySQL en vivo + RAG)', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('consulta métricas reales de MySQL + RAG e invoca runAgent devolviendo fuente_datos MySQL + RAG', async () => {
    db.query
      .mockResolvedValueOnce({ rows: [{ rol: 'candidato', total: 10 }, { rol: 'admin', total: 1 }] })
      .mockResolvedValueOnce({ rows: [{ estado: 'Activa', total: 12 }] })
      .mockResolvedValueOnce({ rows: [{ etapa: 'Entrevista', total: 4, promedio_ia: 89.5 }] })
      .mockResolvedValueOnce({ rows: [{ compra: 509.45, venta: 517.8 }] })
      .mockResolvedValueOnce({ rows: [{ tipo_accion: 'consentimiento_registro', usuario: 'laura.solis@correo.cr' }] })
      .mockResolvedValueOnce({ rows: [{ total_ejecuciones: 24 }] })
      .mockResolvedValueOnce({ rows: [{ nombre_agente: 'cvAnalyzerAgent', total: 10 }] })
      .mockResolvedValueOnce({ rows: [] })
      .mockResolvedValueOnce({ rows: [] });

    buscarContextoRAG.mockResolvedValue({
      contextoTexto: '[Fuente: Rubrica Entrevistas NexaFlow 2026 | Fragmento #1]\nCriterios STAR.',
      fragmentos: [{ id_fragmento: 1 }],
      fuentes: ['Rubrica Entrevistas NexaFlow 2026'],
    });

    runAgent.mockResolvedValue({
      agente: 'adminCopilotAgent',
      proveedor: 'gemini',
      modelo: 'gemini:gemma-4-31b-it',
      bitacoraId: 99,
      resultado: { texto: 'Actualmente hay 12 vacantes activas y 24 ejecuciones de IA.' },
    });

    const res = await runAdminCopilotAgent({
      mensaje: '¿Cuál es el estado actual del embudo y vacantes?',
      historial: [{ rol: 'user', contenido: 'Hola' }],
      usuarioId: 3,
    });

    // 7 consultas de snapshot en vivo + 2 INSERT en historial_chatbots_ia (user + assistant)
    expect(db.query).toHaveBeenCalledTimes(9);
    expect(db.query).toHaveBeenCalledWith(
      expect.stringContaining('INSERT INTO historial_chatbots_ia'),
      [3, 'admin_copilot', null, '¿Cuál es el estado actual del embudo y vacantes?']
    );
    expect(db.query).toHaveBeenCalledWith(
      expect.stringContaining('INSERT INTO historial_chatbots_ia'),
      [3, 'admin_copilot', null, 'Actualmente hay 12 vacantes activas y 24 ejecuciones de IA.', 'gemini:gemma-4-31b-it']
    );
    expect(buscarContextoRAG).toHaveBeenCalledWith(
      '¿Cuál es el estado actual del embudo y vacantes?',
      null,
      3
    );
    expect(runAgent).toHaveBeenCalledWith(
      expect.objectContaining({
        id_usuario: 3,
        nombre_agente: 'adminCopilotAgent',
        jsonMode: false,
        systemPrompt: expect.stringContaining('Rubrica Entrevistas NexaFlow 2026'),
      })
    );
    expect(res).toEqual({
      respuesta: 'Actualmente hay 12 vacantes activas y 24 ejecuciones de IA.',
      modelo_usado: 'gemini:gemma-4-31b-it',
      proveedor: 'gemini',
      fuente_datos: 'MySQL + RAG',
      fuentes_rag: ['Rubrica Entrevistas NexaFlow 2026'],
      bitacoraId: 99,
    });
  });
});
