const db = require('../config/db');

/**
 * Consultas SQL parametrizadas de analítica en vivo sobre la base de datos MySQL `nexaflow`.
 */
const reportModel = {
  async getComprehensiveMetrics(vacanteId = null) {
    const [
      totalsRes,
      funnelRes,
      vacanciesRes,
      topCandidatesRes,
      evalsRes,
      interviewsRes,
      legalRes,
      bccrRes,
    ] = await Promise.all([
      db.query(
        `
        SELECT
          (SELECT COUNT(*) FROM candidatos) AS total_candidatos,
          (SELECT COUNT(*) FROM vacantes WHERE estado = 'Activa') AS vacantes_activas,
          (SELECT COUNT(*) FROM postulaciones WHERE (? IS NULL OR id_vacante = ?)) AS total_postulaciones,
          (SELECT ROUND(AVG(puntaje_ia), 1) FROM postulaciones WHERE (? IS NULL OR id_vacante = ?)) AS promedio_compatibilidad_ia
        `,
        [vacanteId, vacanteId, vacanteId, vacanteId]
      ),
      db.query(
        `
        SELECT etapa_actual AS etapa_kanban,
               COUNT(*) AS total,
               ROUND(AVG(puntaje_ia), 1) AS promedio_compatibilidad
        FROM postulaciones
        WHERE (? IS NULL OR id_vacante = ?)
        GROUP BY etapa_actual
        ORDER BY FIELD(etapa_actual, 'Postulados', 'Preselección', 'Entrevista', 'Oferta')
        `,
        [vacanteId, vacanteId]
      ),
      db.query(
        `
        SELECT v.id_vacante, v.titulo, v.area, v.modalidad, v.salario_min, v.salario_max,
               COUNT(p.id_postulacion) AS total_postulantes,
               ROUND(AVG(p.puntaje_ia), 1) AS promedio_ia
        FROM vacantes v
        LEFT JOIN postulaciones p ON p.id_vacante = v.id_vacante
        WHERE v.estado = 'Activa'
        GROUP BY v.id_vacante, v.titulo, v.area, v.modalidad, v.salario_min, v.salario_max
        ORDER BY total_postulantes DESC, promedio_ia DESC
        `
      ),
      db.query(
        `
        SELECT u.nombre, c.ubicacion, v.titulo AS vacante, p.etapa_actual, p.puntaje_ia
        FROM postulaciones p
        INNER JOIN candidatos c ON c.id_candidato = p.id_candidato
        INNER JOIN usuarios u ON u.id_usuario = c.id_usuario
        INNER JOIN vacantes v ON v.id_vacante = p.id_vacante
        WHERE (? IS NULL OR p.id_vacante = ?)
        ORDER BY p.puntaje_ia DESC
        LIMIT 5
        `,
        [vacanteId, vacanteId]
      ),
      db.query(
        `
        SELECT
          COUNT(*) AS total_asignadas,
          SUM(CASE WHEN estado = 'Completada' THEN 1 ELSE 0 END) AS completadas,
          ROUND(AVG(puntaje_obtenido), 1) AS promedio_nota
        FROM resultados_evaluaciones
        `
      ),
      db.query(
        `
        SELECT estado, COUNT(*) AS total
        FROM entrevistas
        GROUP BY estado
        `
      ),
      db.query(
        `
        SELECT tipo_accion, COUNT(*) AS total
        FROM auditoria_legal
        GROUP BY tipo_accion
        `
      ),
      db.query(
        `
        SELECT compra, venta, fecha_consulta
        FROM tipo_cambio_bccr
        ORDER BY fecha_consulta DESC
        LIMIT 1
        `
      ),
    ]);

    return {
      resumenGeneral: totalsRes.rows[0] || {},
      embudo: funnelRes.rows,
      vacantes: vacanciesRes.rows,
      topCandidatos: topCandidatesRes.rows,
      evaluaciones: evalsRes.rows[0] || {},
      entrevistas: interviewsRes.rows,
      auditoriaLegal: legalRes.rows,
      tipoCambioBccr: bccrRes.rows[0] || null,
    };
  },

  async getCsvReportRows({ idEmpresa = null } = {}) {
    const whereClause = idEmpresa ? 'WHERE v.id_empresa = ?' : '';
    const params = idEmpresa ? [idEmpresa] : [];
    const sql = `
      SELECT
        v.titulo AS vacante,
        v.area,
        v.modalidad,
        p.etapa_actual AS etapa,
        COUNT(p.id_postulacion) AS total_postulaciones,
        ROUND(AVG(p.puntaje_ia), 2) AS puntaje_promedio_ia,
        MAX(p.puntaje_ia) AS puntaje_maximo_ia,
        MIN(p.puntaje_ia) AS puntaje_minimo_ia
      FROM postulaciones p
      INNER JOIN vacantes v ON v.id_vacante = p.id_vacante
      ${whereClause}
      GROUP BY v.id_vacante, v.titulo, v.area, v.modalidad, p.etapa_actual
      ORDER BY v.titulo ASC, FIELD(p.etapa_actual, 'Postulados', 'Preselección', 'Entrevista', 'Oferta')
    `;
    const { rows } = await db.query(sql, params);
    return rows;
  },

  async getAiMonitorMetrics({ idEmpresa = null, isAdmin = false } = {}) {
    const scopeByCompany = Boolean(!isAdmin && idEmpresa);
    const aiJoin = scopeByCompany
      ? 'INNER JOIN usuarios u ON u.id_usuario = b.id_usuario WHERE u.id_empresa = ?'
      : 'LEFT JOIN usuarios u ON u.id_usuario = b.id_usuario';
    const aiParams = scopeByCompany ? [idEmpresa] : [];

    const [totalsRes, byAgentRes, byProviderRes, recentRes] = await Promise.all([
      db.query(
        `
        SELECT
          COUNT(*) AS total_ejecuciones,
          COUNT(DISTINCT b.nombre_agente) AS agentes_activos,
          COUNT(DISTINCT SUBSTRING_INDEX(b.modelo_usado, ':', 1)) AS proveedores_activos
        FROM bitacora_agentes_ia b
        ${aiJoin}
      `,
        aiParams
      ),
      db.query(
        `
        SELECT
          b.nombre_agente,
          COUNT(*) AS total,
          MAX(b.fecha_ejecucion) AS ultima_ejecucion
        FROM bitacora_agentes_ia b
        ${aiJoin}
        GROUP BY b.nombre_agente
        ORDER BY total DESC, ultima_ejecucion DESC
      `,
        aiParams
      ),
      db.query(
        `
        SELECT
          SUBSTRING_INDEX(b.modelo_usado, ':', 1) AS proveedor,
          b.modelo_usado,
          COUNT(*) AS total
        FROM bitacora_agentes_ia b
        ${aiJoin}
        GROUP BY proveedor, b.modelo_usado
        ORDER BY total DESC
      `,
        aiParams
      ),
      db.query(
        `
        SELECT
          b.id_log,
          b.nombre_agente,
          b.modelo_usado,
          COALESCE(u.nombre, 'Sistema') AS usuario,
          b.entrada_resumen,
          b.fecha_ejecucion
        FROM bitacora_agentes_ia b
        ${aiJoin}
        ORDER BY b.fecha_ejecucion DESC
        LIMIT 20
      `,
        aiParams
      ),
    ]);

    return {
      resumen: totalsRes.rows[0] || {
        total_ejecuciones: 0,
        agentes_activos: 0,
        proveedores_activos: 0,
      },
      porAgente: byAgentRes.rows,
      porProveedor: byProviderRes.rows,
      recientes: recentRes.rows,
    };
  },

  async getAiActivityAndVacanciesStats({ idEmpresa = null, isAdmin = false } = {}) {
    const scopeAi = Boolean(!isAdmin && idEmpresa);
    const aiJoin = scopeAi
      ? 'INNER JOIN usuarios u ON u.id_usuario = b.id_usuario WHERE u.id_empresa = ?'
      : 'LEFT JOIN usuarios u ON u.id_usuario = b.id_usuario';
    const aiParams = scopeAi ? [idEmpresa] : [];

    const scopeVac = Boolean(idEmpresa);
    const vacWhere = scopeVac ? 'WHERE v.id_empresa = ?' : '';
    const vacParams = scopeVac ? [idEmpresa] : [];

    const [
      aiTotalRes,
      aiByAgentRes,
      aiByModelRes,
      aiRecentRes,
      vacStatusRes,
      vacAreaModRes,
      vacScoresRes,
    ] = await Promise.all([
      db.query(`SELECT COUNT(*) AS total_ejecuciones FROM bitacora_agentes_ia b ${aiJoin}`, aiParams),
      db.query(
        `
        SELECT b.nombre_agente, b.modelo_usado, COUNT(*) AS total
        FROM bitacora_agentes_ia b
        ${aiJoin}
        GROUP BY b.nombre_agente, b.modelo_usado
        ORDER BY total DESC
      `,
        aiParams
      ),
      db.query(
        `
        SELECT
          SUBSTRING_INDEX(b.modelo_usado, ':', 1) AS proveedor,
          b.modelo_usado,
          COUNT(*) AS total
        FROM bitacora_agentes_ia b
        ${aiJoin}
        GROUP BY proveedor, b.modelo_usado
        ORDER BY total DESC
      `,
        aiParams
      ),
      db.query(
        `
        SELECT b.id_log, b.nombre_agente, b.modelo_usado,
               COALESCE(u.nombre, 'Sistema') AS usuario, b.fecha_ejecucion
        FROM bitacora_agentes_ia b
        ${aiJoin}
        ORDER BY b.fecha_ejecucion DESC
        LIMIT 10
      `,
        aiParams
      ),
      db.query(
        `
        SELECT v.estado, COUNT(*) AS total
        FROM vacantes v
        ${vacWhere}
        GROUP BY v.estado
      `,
        vacParams
      ),
      db.query(
        `
        SELECT v.area, v.modalidad, COUNT(*) AS total
        FROM vacantes v
        ${vacWhere}
        GROUP BY v.area, v.modalidad
        ORDER BY total DESC
      `,
        vacParams
      ),
      db.query(
        `
        SELECT v.id_vacante, v.titulo, v.area, v.modalidad, v.estado,
               COUNT(p.id_postulacion) AS total_postulaciones,
               ROUND(AVG(p.puntaje_ia), 1) AS promedio_puntaje_ia
        FROM vacantes v
        LEFT JOIN postulaciones p ON p.id_vacante = v.id_vacante
        ${vacWhere}
        GROUP BY v.id_vacante, v.titulo, v.area, v.modalidad, v.estado
        ORDER BY total_postulaciones DESC, promedio_puntaje_ia DESC
      `,
        vacParams
      ),
    ]);

    const statusCounts = { Activa: 0, Pausada: 0, Cerrada: 0 };
    (vacStatusRes.rows || []).forEach((r) => {
      if (r.estado in statusCounts) statusCounts[r.estado] = Number(r.total || 0);
    });
    const totalVacantes = statusCounts.Activa + statusCounts.Pausada + statusCounts.Cerrada;

    return {
      bitacoraIa: {
        total_ejecuciones: Number(aiTotalRes.rows?.[0]?.total_ejecuciones || 0),
        por_agente: aiByAgentRes.rows || [],
        por_modelo: aiByModelRes.rows || [],
        ultimas_10: aiRecentRes.rows || [],
      },
      vacantes: {
        total: totalVacantes,
        activas: statusCounts.Activa,
        pausadas: statusCounts.Pausada,
        cerradas: statusCounts.Cerrada,
        por_area_modalidad: vacAreaModRes.rows || [],
        desempeno_postulaciones: vacScoresRes.rows || [],
      },
    };
  },
};

module.exports = reportModel;

