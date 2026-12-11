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

  async getAiMonitorMetrics({ idEmpresa = null } = {}) {
    const scopeByCompany = Boolean(idEmpresa);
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

  async getAiActivityAndVacanciesStats({ idEmpresa = null } = {}) {
    const scopeAi = Boolean(idEmpresa);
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

  /**
   * Snapshot analítico parametrizado (sin IA) de vacantes disponibles (`estado = 'Activa'`)
   * y postulaciones para el dashboard del Administrador.
   * - `idEmpresa = null` -> alcance global de plataforma SaaS.
   * - `idEmpresa = <int>` -> filtrado estrictamente a esa empresa.
   */
  async getVacanciesApplicationsSnapshot(idEmpresa = null) {
    const scopedId =
      idEmpresa !== null && idEmpresa !== undefined && Number.isInteger(Number(idEmpresa))
        ? Number(idEmpresa)
        : null;
    const scopeByCompany = scopedId !== null;

    const vacCompanyCond = scopeByCompany ? ' AND v.id_empresa = ?' : '';
    const appCompanyWhere = scopeByCompany ? 'WHERE v.id_empresa = ?' : '';
    const appCompanyAnd = scopeByCompany ? ' AND v.id_empresa = ?' : '';
    const companyParams = scopeByCompany ? [scopedId] : [];

    const [
      vacKpisRes,
      appKpisRes,
      byStageRes,
      topVacanciesRes,
      byDayRes,
    ] = await Promise.all([
      db.query(
        `
        SELECT
          COUNT(*) AS vacantes_disponibles,
          SUM(CASE WHEN COALESCE(pc.cnt, 0) = 0 THEN 1 ELSE 0 END) AS vacantes_sin_postulaciones
        FROM vacantes v
        LEFT JOIN (
          SELECT id_vacante, COUNT(*) AS cnt
          FROM postulaciones
          GROUP BY id_vacante
        ) pc ON pc.id_vacante = v.id_vacante
        WHERE v.estado = 'Activa'${vacCompanyCond}
        `,
        companyParams
      ),
      db.query(
        `
        SELECT
          COUNT(*) AS postulaciones_totales,
          SUM(CASE WHEN p.fecha_envio >= DATE_SUB(NOW(), INTERVAL 24 HOUR) THEN 1 ELSE 0 END) AS postulaciones_24h,
          SUM(CASE WHEN p.fecha_envio >= DATE_SUB(NOW(), INTERVAL 7 DAY) THEN 1 ELSE 0 END) AS postulaciones_7d
        FROM postulaciones p
        INNER JOIN vacantes v ON v.id_vacante = p.id_vacante
        ${appCompanyWhere}
        `,
        companyParams
      ),
      db.query(
        `
        SELECT p.etapa_actual AS etapa, COUNT(*) AS total
        FROM postulaciones p
        INNER JOIN vacantes v ON v.id_vacante = p.id_vacante
        ${appCompanyWhere}
        GROUP BY p.etapa_actual
        `,
        companyParams
      ),
      db.query(
        `
        SELECT
          v.id_vacante,
          v.titulo,
          v.area,
          v.modalidad,
          v.ubicacion,
          GREATEST(0, DATEDIFF(CURDATE(), DATE(v.fecha_publicacion))) AS dias_publicada,
          COUNT(p.id_postulacion) AS total_postulaciones,
          ROUND(AVG(p.puntaje_ia), 1) AS ajuste_ia_promedio
        FROM vacantes v
        LEFT JOIN postulaciones p ON p.id_vacante = v.id_vacante
        WHERE v.estado = 'Activa'${vacCompanyCond}
        GROUP BY v.id_vacante, v.titulo, v.area, v.modalidad, v.ubicacion, v.fecha_publicacion
        ORDER BY total_postulaciones DESC, ajuste_ia_promedio DESC, v.id_vacante ASC
        LIMIT 10
        `,
        companyParams
      ),
      db.query(
        `
        SELECT
          DATE_FORMAT(p.fecha_envio, '%Y-%m-%d') AS fecha,
          COUNT(*) AS total
        FROM postulaciones p
        INNER JOIN vacantes v ON v.id_vacante = p.id_vacante
        WHERE p.fecha_envio >= DATE_SUB(CURDATE(), INTERVAL 29 DAY)${appCompanyAnd}
        GROUP BY DATE_FORMAT(p.fecha_envio, '%Y-%m-%d')
        ORDER BY fecha ASC
        `,
        companyParams
      ),
    ]);

    const vacRow = vacKpisRes.rows?.[0] || {};
    const appRow = appKpisRes.rows?.[0] || {};

    const vacantesDisponibles = Number(vacRow.vacantes_disponibles || 0);
    const vacantesSinPostulaciones = Number(vacRow.vacantes_sin_postulaciones || 0);
    const postulacionesTotales = Number(appRow.postulaciones_totales || 0);
    const postulacionesUltimas24h = Number(appRow.postulaciones_24h || 0);
    const postulacionesUltimos7d = Number(appRow.postulaciones_7d || 0);
    const promedioPostulacionesPorVacante =
      vacantesDisponibles > 0
        ? Number((postulacionesTotales / vacantesDisponibles).toFixed(2))
        : 0;

    // Garantizar todas las etapas del embudo, incluso con 0
    const KANBAN_STAGES = ['Postulados', 'Preselección', 'Entrevista', 'Oferta'];
    const stageMap = new Map(
      (byStageRes.rows || []).map((r) => [String(r.etapa), Number(r.total || 0)])
    );
    const porEtapa = KANBAN_STAGES.map((etapa) => ({
      etapa,
      total: stageMap.get(etapa) || 0,
    }));

    const topVacantes = (topVacanciesRes.rows || []).map((r) => ({
      idVacante: Number(r.id_vacante),
      titulo: r.titulo,
      area: r.area,
      modalidad: r.modalidad,
      ubicacion: r.ubicacion,
      postulaciones: Number(r.total_postulaciones || 0),
      diasPublicada: Number(r.dias_publicada || 0),
      ajusteIaPromedio:
        r.ajuste_ia_promedio !== null && r.ajuste_ia_promedio !== undefined
          ? Number(r.ajuste_ia_promedio)
          : null,
    }));

    // Rellenar los últimos 30 días continuos con 0 en días sin datos
    const dayMap = new Map(
      (byDayRes.rows || []).map((r) => [String(r.fecha).slice(0, 10), Number(r.total || 0)])
    );
    const porDia = [];
    const todayUtc = new Date();
    for (let offset = 29; offset >= 0; offset -= 1) {
      const d = new Date(
        Date.UTC(todayUtc.getUTCFullYear(), todayUtc.getUTCMonth(), todayUtc.getUTCDate() - offset)
      );
      const key = d.toISOString().slice(0, 10);
      porDia.push({
        fecha: key,
        total: dayMap.get(key) || 0,
      });
    }

    return {
      kpis: {
        vacantesDisponibles,
        postulacionesTotales,
        postulacionesUltimas24h,
        postulacionesUltimos7d,
        promedioPostulacionesPorVacante,
        vacantesSinPostulaciones,
      },
      porEtapa,
      topVacantes,
      porDia,
    };
  },

  async listCompanyIds() {
    const { rows } = await db.query('SELECT id_empresa FROM empresas ORDER BY id_empresa ASC');
    return (rows || []).map((r) => Number(r.id_empresa));
  },

  async getLatestVacanciesApplicationsReport(idEmpresa = null) {
    const scopeKey =
      idEmpresa !== null && idEmpresa !== undefined && Number.isInteger(Number(idEmpresa))
        ? String(Number(idEmpresa))
        : 'global';

    const { rows } = await db.query(
      `
      SELECT id, id_empresa, fecha_corte, generado_en, datos
      FROM reportes_vacantes_postulaciones
      WHERE alcance_clave = ?
      ORDER BY fecha_corte DESC, generado_en DESC
      LIMIT 1
      `,
      [scopeKey]
    );
    const row = rows?.[0];
    if (!row) return null;

    let parsedDatos = row.datos;
    if (typeof parsedDatos === 'string') {
      try {
        parsedDatos = JSON.parse(parsedDatos);
      } catch (_) {
        parsedDatos = {};
      }
    }

    return {
      id: Number(row.id),
      idEmpresa: row.id_empresa !== null && row.id_empresa !== undefined ? Number(row.id_empresa) : null,
      fechaCorte:
        row.fecha_corte instanceof Date
          ? row.fecha_corte.toISOString().slice(0, 10)
          : String(row.fecha_corte).slice(0, 10),
      generadoEn:
        row.generado_en instanceof Date
          ? row.generado_en.toISOString()
          : new Date(row.generado_en).toISOString(),
      datos: parsedDatos,
    };
  },

  async upsertVacanciesApplicationsReport({ idEmpresa = null, fechaCorte, generadoEn, datos }) {
    const scopedId =
      idEmpresa !== null && idEmpresa !== undefined && Number.isInteger(Number(idEmpresa))
        ? Number(idEmpresa)
        : null;
    const scopeKey = scopedId !== null ? String(scopedId) : 'global';
    const generatedAtSql = (generadoEn instanceof Date ? generadoEn : new Date(generadoEn || Date.now()))
      .toISOString()
      .slice(0, 19)
      .replace('T', ' ');

    await db.query(
      `
      INSERT INTO reportes_vacantes_postulaciones (id_empresa, alcance_clave, fecha_corte, generado_en, datos)
      VALUES (?, ?, ?, ?, ?)
      ON DUPLICATE KEY UPDATE
        generado_en = VALUES(generado_en),
        datos = VALUES(datos)
      `,
      [scopedId, scopeKey, fechaCorte, generatedAtSql, JSON.stringify(datos)]
    );

    // Conservar únicamente los últimos 30 reportes por alcance y eliminar los más antiguos
    await db.query(
      `
      DELETE FROM reportes_vacantes_postulaciones
      WHERE alcance_clave = ?
        AND id NOT IN (
          SELECT id FROM (
            SELECT id
            FROM reportes_vacantes_postulaciones
            WHERE alcance_clave = ?
            ORDER BY fecha_corte DESC, generado_en DESC
            LIMIT 30
          ) AS recientes
        )
      `,
      [scopeKey, scopeKey]
    );

    return this.getLatestVacanciesApplicationsReport(scopedId);
  },

  /**
   * Analítica detallada de consumo de IA para el panel de Administrador (`bitacora_agentes_ia`).
   * - `idEmpresa = null` -> alcance global de plataforma SaaS.
   * - `idEmpresa = <int>` -> filtrado por empresa.
   */
  async getAiConsumptionAnalytics({ idEmpresa = null } = {}) {
    const scopeByCompany = Boolean(idEmpresa);
    const aiJoin = scopeByCompany
      ? 'INNER JOIN usuarios u ON u.id_usuario = b.id_usuario WHERE u.id_empresa = ?'
      : 'LEFT JOIN usuarios u ON u.id_usuario = b.id_usuario';
    const aiDayWhere = scopeByCompany
      ? 'INNER JOIN usuarios u ON u.id_usuario = b.id_usuario WHERE u.id_empresa = ? AND b.fecha_ejecucion >= DATE_SUB(CURDATE(), INTERVAL 13 DAY)'
      : 'LEFT JOIN usuarios u ON u.id_usuario = b.id_usuario WHERE b.fecha_ejecucion >= DATE_SUB(CURDATE(), INTERVAL 13 DAY)';
    const aiParams = scopeByCompany ? [idEmpresa] : [];

    const [summaryRes, byAgentRes, byProviderRes, byDayRes, byUserRes, recentRes] =
      await Promise.all([
        db.query(
          `
          SELECT
            COUNT(*) AS total_ejecuciones,
            SUM(CASE WHEN b.fecha_ejecucion >= DATE_SUB(NOW(), INTERVAL 24 HOUR) THEN 1 ELSE 0 END) AS ejecuciones_24h,
            SUM(CASE WHEN b.fecha_ejecucion >= DATE_SUB(NOW(), INTERVAL 7 DAY) THEN 1 ELSE 0 END) AS ejecuciones_7d,
            COUNT(DISTINCT b.nombre_agente) AS agentes_activos,
            COUNT(DISTINCT SUBSTRING_INDEX(b.modelo_usado, ':', 1)) AS proveedores_activos,
            COUNT(DISTINCT b.id_usuario) AS usuarios_activos,
            COALESCE(SUM(CEIL((CHAR_LENGTH(COALESCE(b.entrada_resumen, '')) + CHAR_LENGTH(COALESCE(b.salida_resumen, ''))) / 4)), 0) AS tokens_estimados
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
            COALESCE(SUM(CEIL((CHAR_LENGTH(COALESCE(b.entrada_resumen, '')) + CHAR_LENGTH(COALESCE(b.salida_resumen, ''))) / 4)), 0) AS tokens_estimados,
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
            DATE_FORMAT(b.fecha_ejecucion, '%Y-%m-%d') AS fecha,
            COUNT(*) AS total
          FROM bitacora_agentes_ia b
          ${aiDayWhere}
          GROUP BY DATE_FORMAT(b.fecha_ejecucion, '%Y-%m-%d')
          ORDER BY fecha ASC
          `,
          aiParams
        ),
        db.query(
          `
          SELECT
            COALESCE(u.nombre, 'Sistema') AS usuario,
            COUNT(*) AS total
          FROM bitacora_agentes_ia b
          ${aiJoin}
          GROUP BY COALESCE(u.nombre, 'Sistema')
          ORDER BY total DESC
          LIMIT 8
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
            CEIL((CHAR_LENGTH(COALESCE(b.entrada_resumen, '')) + CHAR_LENGTH(COALESCE(b.salida_resumen, ''))) / 4) AS tokens_estimados,
            b.fecha_ejecucion
          FROM bitacora_agentes_ia b
          ${aiJoin}
          ORDER BY b.fecha_ejecucion DESC
          LIMIT 20
          `,
          aiParams
        ),
      ]);

    const s = summaryRes.rows?.[0] || {};
    const dayMap = new Map(
      (byDayRes.rows || []).map((r) => [String(r.fecha).slice(0, 10), Number(r.total || 0)])
    );
    const porDia = [];
    const todayUtc = new Date();
    for (let offset = 13; offset >= 0; offset -= 1) {
      const d = new Date(
        Date.UTC(todayUtc.getUTCFullYear(), todayUtc.getUTCMonth(), todayUtc.getUTCDate() - offset)
      );
      const key = d.toISOString().slice(0, 10);
      porDia.push({ fecha: key, total: dayMap.get(key) || 0 });
    }

    return {
      alcance: scopeByCompany ? 'empresa' : 'global',
      resumen: {
        totalEjecuciones: Number(s.total_ejecuciones || 0),
        ejecuciones24h: Number(s.ejecuciones_24h || 0),
        ejecuciones7d: Number(s.ejecuciones_7d || 0),
        agentesActivos: Number(s.agentes_activos || 0),
        proveedoresActivos: Number(s.proveedores_activos || 0),
        usuariosActivos: Number(s.usuarios_activos || 0),
        tokensEstimados: Number(s.tokens_estimados || 0),
      },
      porAgente: (byAgentRes.rows || []).map((r) => ({
        nombreAgente: r.nombre_agente,
        total: Number(r.total || 0),
        tokensEstimados: Number(r.tokens_estimados || 0),
        ultimaEjecucion: r.ultima_ejecucion,
      })),
      porProveedor: (byProviderRes.rows || []).map((r) => ({
        proveedor: r.proveedor,
        modeloUsado: r.modelo_usado,
        total: Number(r.total || 0),
      })),
      porDia,
      porUsuario: (byUserRes.rows || []).map((r) => ({
        usuario: r.usuario,
        total: Number(r.total || 0),
      })),
      recientes: (recentRes.rows || []).map((r) => ({
        idLog: Number(r.id_log),
        nombreAgente: r.nombre_agente,
        modeloUsado: r.modelo_usado,
        usuario: r.usuario,
        tokensEstimados: Number(r.tokens_estimados || 0),
        fechaEjecucion: r.fecha_ejecucion,
      })),
    };
  },
};

module.exports = reportModel;

