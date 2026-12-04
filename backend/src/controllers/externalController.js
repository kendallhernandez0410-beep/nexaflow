const externalApis = require('../services/externalApis');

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
};

module.exports = externalController;
