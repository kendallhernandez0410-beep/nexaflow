const oferta = require('./oferta');
const rechazo = require('./rechazo');
const bienvenida = require('./bienvenida');

const TEMPLATES = {
  oferta,
  rechazo,
  bienvenida,
};

const VALID_DOCUMENT_TYPES = Object.keys(TEMPLATES);

const getDocumentTemplate = (tipo) => TEMPLATES[tipo] || null;

module.exports = {
  TEMPLATES,
  VALID_DOCUMENT_TYPES,
  getDocumentTemplate,
};
