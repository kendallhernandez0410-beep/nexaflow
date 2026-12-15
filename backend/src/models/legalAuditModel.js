const db = require('../config/db');

const getExecutor = (client) => client || db;

const ACTION_ENUM_MAP = {
  ACEPTACION_LEY_8968: 'consentimiento_registro',
  ARCO_DESCARGA_EXPEDIENTE: 'descarga_datos',
  ARCO_ANONIMIZACION: 'solicitud_eliminacion',
  ARCO_ELIMINACION_DEFINITIVA: 'solicitud_eliminacion',
  ACTUALIZACION_POLITICA: 'actualizacion_politica',
};

const normalizeTipoAccion = (accion) => {
  if (ACTION_ENUM_MAP[accion]) return ACTION_ENUM_MAP[accion];
  const valid = [
    'consentimiento_registro',
    'descarga_datos',
    'solicitud_eliminacion',
    'actualizacion_politica',
  ];
  return valid.includes(accion) ? accion : 'actualizacion_politica';
};

const legalAuditModel = {
  async record(
    {
      usuarioId = null,
      accion,
      leyReferencia = 'Ley N.º 8968 (Costa Rica)',
      versionPolitica = null,
      ipOrigen = null,
      userAgent = null,
      detalles = {},
    },
    client
  ) {
    const executor = getExecutor(client);
    const tipoAccion = normalizeTipoAccion(accion);
    const detalleTexto = JSON.stringify({
      accion_original: accion,
      ley_referencia: leyReferencia,
      version_politica: versionPolitica,
      user_agent: userAgent,
      ...detalles,
    });

    const { rows: insertResult } = await executor.query(
      `
      INSERT INTO auditoria_legal (id_usuario, tipo_accion, ip_origen, detalle)
      VALUES (?, ?, ?, ?)
      `,
      [usuarioId, tipoAccion, ipOrigen, detalleTexto]
    );

    const { rows } = await executor.query(
      `
      SELECT id_registro AS id, id_usuario AS usuario_id, tipo_accion AS accion,
             ip_origen, detalle, marca_tiempo AS creado_en
      FROM auditoria_legal
      WHERE id_registro = ?
      LIMIT 1
      `,
      [insertResult.insertId]
    );

    return rows[0];
  },

  async hasAcceptedConsent(usuarioId, client) {
    if (!usuarioId) return false;
    const { rows } = await getExecutor(client).query(
      `
      SELECT id_registro
      FROM auditoria_legal
      WHERE id_usuario = ? AND tipo_accion = 'consentimiento_registro'
      LIMIT 1
      `,
      [usuarioId]
    );
    return Array.isArray(rows) && rows.length > 0;
  },

  async findByUserId(usuarioId, client) {
    const sql = `
      SELECT id_registro AS id, id_usuario AS usuario_id, tipo_accion AS accion,
             ip_origen, detalle, marca_tiempo AS creado_en
      FROM auditoria_legal
      WHERE id_usuario = ?
      ORDER BY marca_tiempo DESC
    `;
    const { rows } = await getExecutor(client).query(sql, [usuarioId]);
    return rows;
  },
};

module.exports = legalAuditModel;
