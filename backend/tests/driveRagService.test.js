jest.mock('axios');
jest.mock('../src/config/db');

const axios = require('axios');
const db = require('../src/config/db');
const driveRagService = require('../src/services/driveRagService');

describe('driveRagService (Google Drive → MySQL RAG y memoria de entrevistas)', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('extractDriveFileId extrae correctamente el ID desde Google Docs, Drive URL o ID directo', () => {
    expect(
      driveRagService.extractDriveFileId(
        'https://docs.google.com/document/d/1AbCdEfGhIjKlMnOpQrStUvWxYz/edit?usp=sharing'
      )
    ).toBe('1AbCdEfGhIjKlMnOpQrStUvWxYz');

    expect(
      driveRagService.extractDriveFileId(
        'https://drive.google.com/file/d/9ZyXwVuTsRqPoNmLkJiHgFeDcBa/view'
      )
    ).toBe('9ZyXwVuTsRqPoNmLkJiHgFeDcBa');

    expect(driveRagService.extractDriveFileId('file_id_directo_12345')).toBe(
      'file_id_directo_12345'
    );
    expect(driveRagService.extractDriveFileId('invalido')).toBe('invalido');
    expect(driveRagService.extractDriveFileId('abc')).toBeNull();
  });

  it('splitIntoChunks divide texto largo en chunks de ~600 caracteres con solapamiento de 100', () => {
    const longText = Array.from({ length: 150 }, (_, i) => `Criterio${i} evaluacion tecnica`).join(
      ' '
    );
    const chunks = driveRagService.splitIntoChunks(longText, 600, 100);

    expect(chunks.length).toBeGreaterThan(3);
    chunks.forEach((chunk) => {
      expect(chunk.length).toBeLessThanOrEqual(600);
    });
  });

  it('sincronizarDocumentoDrive descarga Google Doc, borra chunks previos e inserta los nuevos en transacción', async () => {
    const sampleDoc =
      'Rúbrica oficial de entrevistas NexaFlow Costa Rica. Evaluar arquitectura Node.js, seguridad JWT, consultas parametrizadas MySQL y comunicación clara con el método STAR.';
    axios.get.mockResolvedValueOnce({
      status: 200,
      headers: { 'content-type': 'text/plain; charset=utf-8' },
      data: Buffer.from(sampleDoc, 'utf8'),
    });

    const mockClient = { query: jest.fn().mockResolvedValue({ rows: [] }) };
    db.withTransaction.mockImplementation(async (fn) => fn(mockClient));

    const res = await driveRagService.sincronizarDocumentoDrive({
      driveUrlOId: 'https://docs.google.com/document/d/1DocTestId123456789/edit',
      nombreDocumento: 'Rúbrica Entrevistas 2026',
      categoria: 'entrevistas',
    });

    expect(res.drive_file_id).toBe('1DocTestId123456789');
    expect(res.fragmentos_indexados).toBeGreaterThanOrEqual(1);
    expect(res.origen).toBe('google_drive');
    expect(mockClient.query).toHaveBeenCalledWith(
      'DELETE FROM documentos_rag WHERE drive_file_id = ? AND id_empresa IS NULL',
      ['1DocTestId123456789']
    );
    expect(mockClient.query).toHaveBeenCalledWith(
      expect.stringContaining('INSERT INTO documentos_rag'),
      expect.arrayContaining([null, '1DocTestId123456789', 'Rúbrica Entrevistas 2026', 'entrevistas', 1])
    );
  });

  it('sincronizarDocumentoDrive utiliza textoManualFallback si Drive devuelve error de archivo privado', async () => {
    axios.get.mockRejectedValue(new Error('Request failed with status code 403'));
    const mockClient = { query: jest.fn().mockResolvedValue({ rows: [] }) };
    db.withTransaction.mockImplementation(async (fn) => fn(mockClient));

    const res = await driveRagService.sincronizarDocumentoDrive({
      driveUrlOId: '1PrivateDocId987654',
      nombreDocumento: 'Política Privada',
      categoria: 'politicas_empresa',
      textoManualFallback:
        'Política interna de teletrabajo híbrido y protección de datos personales Ley 8968 en Costa Rica.',
    });

    expect(res.origen).toBe('texto_manual_fallback');
    expect(res.fragmentos_indexados).toBe(1);
  });

  it('buscarContextoRAG retorna fragmentos relevantes y fuentes citadas usando FULLTEXT', async () => {
    db.query.mockResolvedValueOnce({
      rows: [
        {
          id_fragmento: 1,
          drive_file_id: '1DocTestId123456789',
          nombre_documento: 'Rúbrica Entrevistas 2026',
          categoria: 'entrevistas',
          numero_chunk: 1,
          contenido: 'Evaluar arquitectura Node.js y método STAR.',
        },
      ],
    });

    const res = await driveRagService.buscarContextoRAG('arquitectura Node.js', 'entrevistas', 4);

    expect(res.fuentes).toEqual(['Rúbrica Entrevistas 2026']);
    expect(res.contextoTexto).toContain('[Fuente: Rúbrica Entrevistas 2026 | Fragmento #1]');
    expect(res.contextoTexto).toContain('Evaluar arquitectura Node.js');
  });
});
