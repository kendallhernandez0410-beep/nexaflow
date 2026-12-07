const externalApis = require('../services/externalApis');
const db = require('../config/db');
const env = require('../config/env');
const jobModel = require('../models/jobModel');
const legalAuditModel = require('../models/legalAuditModel');
const { AppError } = require('../middlewares/errorHandler');

const externalController = {
  async getExchangeRate(req, res, next) {
    try {
      const data = await externalApis.getBccrExchangeRate({
        fecha: req.query.fecha,
      });
      return res.status(200).json({ ok: true, data });
    } catch (error) {
      return next(error);
    }
  },

  async getHaciendaStatus(req, res, next) {
    try {
      const data = await externalApis.getHaciendaTaxStatus(req.params.identificacion);
      return res.status(200).json({ ok: true, data });
    } catch (error) {
      return next(error);
    }
  },

  async triggerN8nWebhook(req, res, next) {
    try {
      const { evento, payload } = req.body;
      const data = await externalApis.triggerN8nEvent(evento, payload);
      return res.status(200).json({
        ok: true,
        mensaje: `Evento '${evento}' procesado hacia n8n.`,
        data,
      });
    } catch (error) {
      return next(error);
    }
  },

  async receiveN8nWebhook(req, res, next) {
    try {
      const evento = req.params.evento;
      const providedSecret = req.headers['x-nexaflow-webhook-secret'] || '';
      const data = await externalApis.processIncomingN8nWebhook({
        evento,
        payload: req.body,
        providedSecret,
      });

      return res.status(200).json({
        ok: true,
        data,
      });
    } catch (error) {
      return next(error);
    }
  },

  async updateCvScoreFromN8n(req, res, next) {
    try {
      const secret = req.headers['x-nexaflow-webhook-secret'] || '';
      if (!env.n8n.webhookSecret || secret !== env.n8n.webhookSecret) {
        return next(
          new AppError(
            'Secreto de webhook n8n no configurado o inválido.',
            401,
            'INVALID_WEBHOOK_SECRET'
          )
        );
      }

      const { id_postulacion, puntaje_ia, notas_reclutador = null } = req.body;
      await db.query(
        `
        UPDATE postulaciones
        SET puntaje_ia = ?,
            notas_reclutador = COALESCE(?, notas_reclutador)
        WHERE id_postulacion = ?
        `,
        [puntaje_ia, notas_reclutador, id_postulacion]
      );

      return res.status(200).json({
        ok: true,
        status: 'procesado',
        data: { id_postulacion, puntaje_ia, notas_reclutador },
      });
    } catch (error) {
      return next(error);
    }
  },

  async syncBccrAndRetentionFromN8n(req, res, next) {
    try {
      const secret = req.headers['x-nexaflow-webhook-secret'] || '';
      if (!env.n8n.webhookSecret || secret !== env.n8n.webhookSecret) {
        return next(
          new AppError(
            'Secreto de webhook n8n no configurado o inválido.',
            401,
            'INVALID_WEBHOOK_SECRET'
          )
        );
      }

      let tipoCambio;
      const compra = Number(req.body.compra);
      const venta = Number(req.body.venta);

      if (compra > 0 && venta > 0) {
        await jobModel.recordBccrRate({ compra, venta });
        tipoCambio = { compra, venta, fuente: 'BCCR (n8n)' };
      } else {
        tipoCambio = await externalApis.obtenerTipoCambioBCCR();
      }

      // Verificación diaria de retención de datos (12 meses) conforme a Ley N.º 8968
      const { rows } = await db.query(
        `
        SELECT COUNT(*) AS total
        FROM usuarios
        WHERE estado = 'inactivo'
          AND fecha_registro < DATE_SUB(NOW(), INTERVAL 12 MONTH)
        `
      );
      const cuentasInactivasMas12Meses = Number(rows[0]?.total || 0);

      await legalAuditModel.record({
        usuarioId: null,
        accion: 'ACTUALIZACION_POLITICA',
        detalles: {
          origen: 'n8n-WF-03',
          tipoCambio,
          cuentasInactivasMas12Meses,
          verificacion_retencion_12_meses: true,
        },
      });

      return res.status(200).json({
        ok: true,
        data: {
          tipoCambio,
          auditoriaLey8968: {
            cuentasInactivasMas12Meses,
            estado: cuentasInactivasMas12Meses === 0 ? 'conforme' : 'revision_requerida',
          },
        },
      });
    } catch (error) {
      return next(error);
    }
  },
};

module.exports = externalController;
