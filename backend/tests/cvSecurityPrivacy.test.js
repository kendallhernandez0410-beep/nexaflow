const fs = require('fs');
const os = require('os');
const path = require('path');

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

jest.mock('../src/models/aiAuditModel', () => ({
  logUsage: jest.fn().mockResolvedValue({ id: 501 }),
}));
jest.mock('../src/models/legalAuditModel', () => ({
  hasAcceptedConsent: jest.fn(),
  record: jest.fn().mockResolvedValue({ id: 701 }),
}));

const env = require('../src/config/env');
const {
  validateUploadedPdfFile,
  hasPdfMagicSignature,
  isValidPdfMetadata,
} = require('../src/middlewares/uploadCvMiddleware');
const { requireLey8968Consent } = require('../src/middlewares/consentMiddleware');
const { prepareCvForModel } = require('../src/utils/maskPii');
const legalAuditModel = require('../src/models/legalAuditModel');
const aiAuditModel = require('../src/models/aiAuditModel');
const { resetClientCache } = require('../src/services/aiClient');
const { runCvAnalyzerAgent } = require('../src/services/agents/cvAnalyzerAgent');

describe('Seguridad de carga PDF, enmascarado de CV y consentimiento Ley N.º 8968', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe('Validación estricta de archivos PDF (MIME + extensión + firma %PDF-)', () => {
    it('rechaza con 400 INVALID_CV_FORMAT un archivo de texto renombrado a .pdf en memoria', () => {
      const fakePdfFile = {
        originalname: 'cv_falso.pdf',
        mimetype: 'application/pdf',
        buffer: Buffer.from('Esto es texto plano haciéndose pasar por PDF', 'utf8'),
      };

      const result = validateUploadedPdfFile(fakePdfFile);

      expect(result.valid).toBe(false);
      expect(result.error.statusCode).toBe(400);
      expect(result.error.code).toBe('INVALID_CV_FORMAT');
    });

    it('rechaza con 400 INVALID_CV_FORMAT y elimina de disco un archivo de texto renombrado a .pdf', () => {
      const tmpPath = path.join(os.tmpdir(), `fake_cv_${Date.now()}.pdf`);
      fs.writeFileSync(tmpPath, 'Contenido de texto plano sin cabecera PDF', 'utf8');
      expect(fs.existsSync(tmpPath)).toBe(true);

      const result = validateUploadedPdfFile({
        originalname: 'cv_falso_disco.pdf',
        mimetype: 'application/pdf',
        path: tmpPath,
      });

      expect(result.valid).toBe(false);
      expect(result.error.statusCode).toBe(400);
      expect(result.error.code).toBe('INVALID_CV_FORMAT');
      expect(fs.existsSync(tmpPath)).toBe(false);
    });

    it('rechaza con 400 INVALID_CV_FORMAT cuando MIME es text/plain aunque la extensión sea .pdf', () => {
      const fakeMimeFile = {
        originalname: 'documento.pdf',
        mimetype: 'text/plain',
        buffer: Buffer.from('%PDF-1.4\n%fake', 'ascii'),
      };

      expect(isValidPdfMetadata(fakeMimeFile)).toBe(false);
      const result = validateUploadedPdfFile(fakeMimeFile);
      expect(result.valid).toBe(false);
      expect(result.error.statusCode).toBe(400);
      expect(result.error.code).toBe('INVALID_CV_FORMAT');
    });

    it('acepta un PDF válido con MIME application/pdf, extensión .pdf y firma %PDF-', () => {
      const validPdfFile = {
        originalname: 'cv_valido.pdf',
        mimetype: 'application/pdf',
        buffer: Buffer.from('%PDF-1.7\n1 0 obj\n<< /Type /Catalog >>\nendobj\n%%EOF', 'ascii'),
      };

      expect(hasPdfMagicSignature(validPdfFile.buffer)).toBe(true);
      const result = validateUploadedPdfFile(validPdfFile);
      expect(result.valid).toBe(true);
    });
  });

  describe('Enmascarado centralizado (prepareCvForModel) y protección de bitacora_agentes_ia', () => {
    it('oculta correo, teléfono, cédula, dirección, redes sociales y nombre antes de enviar al modelo', () => {
      const rawCv = `
        Nombre: Ana María Rojas
        Correo: ana.rojas@ejemplo.test
        Teléfono: +506 8844-2211
        Cédula: 1-1456-0987
        Dirección: Barrio Escalante, 200 m norte del parque
        LinkedIn: https://linkedin.com/in/ana-rojas-dev
        Experiencia: 5 años desarrollando APIs Node.js, React y MySQL.
      `;

      const safe = prepareCvForModel(rawCv, {
        hideName: true,
        candidateName: 'Ana María Rojas',
      });

      expect(safe).not.toContain('ana.rojas@ejemplo.test');
      expect(safe).not.toContain('8844-2211');
      expect(safe).not.toContain('1-1456-0987');
      expect(safe).not.toContain('Barrio Escalante');
      expect(safe).not.toContain('linkedin.com/in/ana-rojas-dev');
      expect(safe).not.toContain('Ana María Rojas');
      expect(safe).toContain('Node.js');
      expect(safe).toContain('MySQL');
    });

    it('el prompt enviado al modelo simulado no contiene correo ni teléfono y el contenido del CV no aparece en bitacora_agentes_ia', async () => {
      const prevGroq = env.ai.groqApiKey;
      env.ai.groqApiKey = 'test-groq-key-mock';
      resetClientCache();

      const uniqueCvSecretPhrase = 'PROYECTO_CONFIDENCIAL_TITAN_9941';
      const rawCv = `Nombre: Carlos Solano. Correo: carlos.solano@ejemplo.test. Tel: +506 8765-4321. Experiencia en ${uniqueCvSecretPhrase} con Node.js y MySQL.`;

      mockCreateCompletion.mockResolvedValueOnce({
        choices: [
          {
            message: {
              content: JSON.stringify({
                porcentajeCompatibilidad: 88,
                habilidadesTecnicas: ['Node.js', 'MySQL'],
                habilidadesBlandas: [],
                fortalezasClave: ['Backend'],
                brechasIdentificadas: [],
                resumenEjecutivo: 'Buen ajuste técnico.',
              }),
            },
          },
        ],
        usage: { prompt_tokens: 50, completion_tokens: 40, total_tokens: 90 },
      });

      try {
        await runCvAnalyzerAgent({
          cvTexto: rawCv,
          vacanteTitulo: 'Desarrollador Backend',
          vacanteRequisitos: 'Node.js y MySQL',
          usuarioId: 10,
          candidateName: 'Carlos Solano',
        });

        expect(mockCreateCompletion).toHaveBeenCalledTimes(1);
        const sentMessages = JSON.stringify(mockCreateCompletion.mock.calls[0][0].messages);
        expect(sentMessages).not.toContain('carlos.solano@ejemplo.test');
        expect(sentMessages).not.toContain('8765-4321');
        expect(sentMessages).not.toContain('Carlos Solano');

        expect(aiAuditModel.logUsage).toHaveBeenCalledTimes(1);
        const auditCall = aiAuditModel.logUsage.mock.calls[0][0];
        const serializedAudit = JSON.stringify(auditCall);
        expect(serializedAudit).not.toContain(uniqueCvSecretPhrase);
        expect(serializedAudit).not.toContain('carlos.solano@ejemplo.test');
        expect(serializedAudit).not.toContain('8765-4321');
      } finally {
        env.ai.groqApiKey = prevGroq;
        resetClientCache();
      }
    });
  });

  describe('Consentimiento Ley N.º 8968 (requireLey8968Consent)', () => {
    it('rechaza con 403 LEY_8968_CONSENT_REQUIRED si el usuario no tiene consentimiento registrado', async () => {
      legalAuditModel.hasAcceptedConsent.mockResolvedValueOnce(false);

      const middleware = requireLey8968Consent('analisis_cv_ia');
      const req = { user: { id: 42 }, ip: '127.0.0.1', headers: {}, originalUrl: '/api/agents/cv-analyzer', method: 'POST' };
      const next = jest.fn();

      await middleware(req, {}, next);

      expect(next).toHaveBeenCalledWith(
        expect.objectContaining({
          statusCode: 403,
          code: 'LEY_8968_CONSENT_REQUIRED',
        })
      );
      expect(legalAuditModel.record).not.toHaveBeenCalled();
    });

    it('permite continuar y registra evento en auditoria_legal sin guardar contenido del CV cuando hay consentimiento', async () => {
      legalAuditModel.hasAcceptedConsent.mockResolvedValueOnce(true);

      const middleware = requireLey8968Consent('analisis_cv_ia');
      const req = {
        user: { id: 42 },
        ip: '127.0.0.1',
        headers: { 'user-agent': 'Jest' },
        originalUrl: '/api/agents/cv-analyzer',
        method: 'POST',
        body: { cvTexto: 'SECRETO_CV_NO_DEBE_GUARDARSE' },
      };
      const next = jest.fn();

      await middleware(req, {}, next);

      expect(next).toHaveBeenCalledWith();
      expect(legalAuditModel.record).toHaveBeenCalledTimes(1);
      const recordArg = legalAuditModel.record.mock.calls[0][0];
      expect(recordArg.accion).toBe('PROCESAMIENTO_CV_IA');
      expect(JSON.stringify(recordArg)).not.toContain('SECRETO_CV_NO_DEBE_GUARDARSE');
    });
  });
});
