const pdfParse = require('pdf-parse/lib/pdf-parse');
const db = require('../config/db');
const driveRagService = require('../services/driveRagService');
const { extractCvTextFromDisk } = require('../services/agents/blindCvAgent');
const legalAuditModel = require('../models/legalAuditModel');
const env = require('../config/env');
const { AppError } = require('../middlewares/errorHandler');
const { requireStaffCompany } = require('../utils/tenantScope');

const ragController = {
  /**
   * POST /api/ai/rag/sincronizar-drive
   * Sincroniza un documento de Google Drive hacia `documentos_rag` y registra auditoría.
   */
  async syncDriveDocument(req, res, next) {
    try {
      const { driveUrl, driveUrlOId, nombreDocumento, categoria, textoManualFallback } = req.body;
      const isGlobalAdmin = req.user?.rol === 'admin';
      const idEmpresa = isGlobalAdmin ? null : requireStaffCompany(req);
      const result = await driveRagService.sincronizarDocumentoDrive({
        driveUrlOId: driveUrl || driveUrlOId,
        nombreDocumento,
        categoria,
        textoManualFallback,
        idEmpresa,
      });

      try {
        await legalAuditModel.record({
          usuarioId: req.user?.id || null,
          accion: 'actualizacion_politica',
          leyReferencia: 'RAG Google Drive → MySQL',
          versionPolitica: env.legal.privacyPolicyVersion,
          ipOrigen: req.ip || null,
          userAgent: req.headers['user-agent'] || null,
          detalles: {
            evento: 'RAG_DRIVE_SYNC',
            drive_file_id: result.drive_file_id,
            nombre_documento: result.nombre_documento,
            categoria: result.categoria,
            fragmentos_indexados: result.fragmentos_indexados,
            origen: result.origen,
          },
        });
      } catch (_) {
        // No bloquear la respuesta si falla el registro secundario de auditoría
      }

      return res.status(200).json({
        ok: true,
        mensaje: `Documento "${result.nombre_documento}" sincronizado (${result.fragmentos_indexados} fragmentos).`,
        data: result,
      });
    } catch (error) {
      return next(error);
    }
  },

  /**
   * GET /api/ai/rag/documentos
   * Lista documentos indexados en `documentos_rag` agrupados por `drive_file_id`.
   */
  async listDocuments(req, res, next) {
    try {
      const isAdmin = req.user?.rol === 'admin';
      const idEmpresa = isAdmin ? null : requireStaffCompany(req);
      const data = await driveRagService.listarDocumentosRAG({ idEmpresa, isAdmin });
      return res.status(200).json({ ok: true, data });
    } catch (error) {
      return next(error);
    }
  },

  /**
   * DELETE /api/ai/rag/documentos/:drive_file_id
   * Elimina todos los fragmentos de un documento indexado (solo admin).
   */
  async deleteDocument(req, res, next) {
    try {
      const driveFileId = String(req.params.drive_file_id || '').trim();
      const deleted = await driveRagService.eliminarDocumentoRAG(driveFileId);
      if (!deleted) {
        return next(new AppError('Documento RAG no encontrado.', 404, 'RAG_DOCUMENT_NOT_FOUND'));
      }
      return res.status(200).json({
        ok: true,
        mensaje: 'Documento eliminado de la base de conocimiento RAG.',
      });
    } catch (error) {
      return next(error);
    }
  },

  /**
   * POST /api/ai/rag/indexar-cv
   * Archiva e indexa un CV (PDF/TXT subido, postulación existente o texto) en `documentos_rag`
   * respetando aislamiento multi-empresa (`id_empresa`).
   */
  async indexCvToRag(req, res, next) {
    try {
      const idEmpresa = requireStaffCompany(req, { allowGlobalAdmin: true });
      const { idPostulacion, nombreCandidato, puesto, cvTexto } = req.body;

      let extractedText = '';
      let docId = '';
      let docName = '';

      if (req.file && req.file.buffer) {
        const isPdf =
          req.file.mimetype === 'application/pdf' || /\.pdf$/i.test(req.file.originalname || '');
        if (isPdf) {
          try {
            const parsed = await pdfParse(req.file.buffer);
            extractedText = String(parsed.text || '').replace(/\s+/g, ' ').trim();
          } catch (_) {
            extractedText = '';
          }
          if (!extractedText) {
            const matches = req.file.buffer.toString('latin1').match(/\(([^()]{2,})\)\s*Tj/g) || [];
            extractedText = matches
              .map((m) => m.replace(/^\(|\)\s*Tj$/g, ''))
              .join(' ')
              .replace(/\s+/g, ' ')
              .trim();
          }
        } else {
          extractedText = req.file.buffer.toString('utf8').trim();
        }
        const safeSlug = String(req.file.originalname || 'cv')
          .replace(/\.[^.]+$/, '')
          .replace(/[^a-zA-Z0-9_-]+/g, '-')
          .toLowerCase()
          .slice(0, 40);
        docId = `cv-archivo-${safeSlug}-${Date.now()}`;
        docName = nombreCandidato
          ? `CV · ${nombreCandidato}${puesto ? ` (${puesto})` : ''}`
          : `CV Archivo · ${req.file.originalname}`;
      } else if (idPostulacion && /^\d+$/.test(String(idPostulacion))) {
        const appId = Number(idPostulacion);
        const whereCompany = idEmpresa ? ' AND v.id_empresa = ?' : '';
        const params = idEmpresa ? [appId, idEmpresa] : [appId];
        const { rows } = await db.query(
          `
          SELECT p.id_postulacion, u.nombre AS candidato_nombre, c.titular, c.resumen, c.url_cv_pdf,
                 v.titulo AS vacante_titulo
          FROM postulaciones p
          INNER JOIN candidatos c ON c.id_candidato = p.id_candidato
          INNER JOIN usuarios u ON u.id_usuario = c.id_usuario
          INNER JOIN vacantes v ON v.id_vacante = p.id_vacante
          WHERE p.id_postulacion = ?${whereCompany}
          LIMIT 1
          `,
          params
        );
        const rec = rows?.[0];
        if (!rec) {
          return next(new AppError('Postulación no encontrada para tu empresa.', 404, 'APPLICATION_NOT_FOUND'));
        }
        const pdfText = await extractCvTextFromDisk(rec.url_cv_pdf);
        extractedText = [
          `Candidato: ${rec.candidato_nombre}`,
          `Vacante aplicada: ${rec.vacante_titulo}`,
          rec.titular ? `Titular: ${rec.titular}` : '',
          rec.resumen ? `Resumen: ${rec.resumen}` : '',
          pdfText ? `Contenido CV PDF:\n${pdfText}` : '',
          cvTexto ? String(cvTexto).trim() : '',
        ]
          .filter(Boolean)
          .join('\n');
        docId = `cv-postulacion-${appId}`;
        docName = `CV · ${rec.candidato_nombre} (${rec.vacante_titulo})`;
      } else if (cvTexto && String(cvTexto).trim()) {
        extractedText = String(cvTexto).trim();
        const safeSlug = String(nombreCandidato || 'candidato')
          .replace(/[^a-zA-Z0-9_-]+/g, '-')
          .toLowerCase()
          .slice(0, 32);
        docId = `cv-perfil-${safeSlug}-${Date.now()}`;
        docName = `CV · ${nombreCandidato || 'Candidato'}${puesto ? ` (${puesto})` : ''}`;
      }

      if (!extractedText) {
        return next(
          new AppError(
            'No se encontró contenido legible del CV para archivar en el RAG.',
            400,
            'CV_CONTENT_REQUIRED'
          )
        );
      }

      const result = await driveRagService.sincronizarDocumentoDrive({
        driveUrlOId: docId,
        nombreDocumento: docName.slice(0, 190),
        categoria: 'general',
        textoManualFallback: extractedText,
        idEmpresa,
      });

      return res.status(200).json({
        ok: true,
        mensaje: `CV "${result.nombre_documento}" archivado e indexado en RAG (${result.fragmentos_indexados} fragmentos).`,
        data: result,
      });
    } catch (error) {
      return next(error);
    }
  },
};

module.exports = ragController;
