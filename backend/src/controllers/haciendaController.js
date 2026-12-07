const haciendaService = require('../services/haciendaService');

const haciendaController = {
  async getContribuyente(req, res, next) {
    try {
      const data = await haciendaService.consultarContribuyente(req.params.cedula);
      return res.status(200).json({ ok: true, data });
    } catch (error) {
      return next(error);
    }
  },

  async searchCabys(req, res, next) {
    try {
      const data = await haciendaService.buscarCabys({
        q: req.query.q,
        codigo: req.query.codigo,
      });
      return res.status(200).json({ ok: true, data });
    } catch (error) {
      return next(error);
    }
  },

  async getExoneracion(req, res, next) {
    try {
      const data = await haciendaService.consultarExoneracion(req.params.autorizacion);
      return res.status(200).json({ ok: true, data });
    } catch (error) {
      return next(error);
    }
  },

  async getTipoCambio(req, res, next) {
    try {
      const data = await haciendaService.obtenerTipoCambioDolar();
      return res.status(200).json({ ok: true, data });
    } catch (error) {
      return next(error);
    }
  },
};

module.exports = haciendaController;
