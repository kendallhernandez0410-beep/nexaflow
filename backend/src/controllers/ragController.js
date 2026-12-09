const driveRagService = require('../services/driveRagService');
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
};

module.exports = ragController;
