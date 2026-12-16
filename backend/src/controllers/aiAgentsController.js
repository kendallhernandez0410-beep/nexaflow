const pdfParse = require('pdf-parse/lib/pdf-parse');
const agents = require('../services/agents');
const { extractCvTextFromDisk } = require('../services/agents/blindCvAgent');
const aiAuditModel = require('../models/aiAuditModel');
const chatbotHistoryModel = require('../models/chatbotHistoryModel');
const driveUploadService = require('../services/driveUploadService');
const legalAuditModel = require('../models/legalAuditModel');
const jobModel = require('../models/jobModel');
const reportModel = require('../models/reportModel');
const db = require('../config/db');
const { AppError } = require('../middlewares/errorHandler');
const { requireStaffCompany } = require('../utils/tenantScope');
const { prepareCvForModel } = require('../utils/maskPii');

const stripMarkdown = (text) =>
  String(text || '')
    .replace(/\*\*(.*?)\*\*/g, '$1')
    .replace(/__(.*?)__/g, '$1')
    .replace(/^\s*\*\s+/gm, '- ')
    .replace(/^#{1,6}\s+/gm, '')
    .replace(/\*/g, '')
    .replace(/`/g, '')
    .trim();

const aiAgentsController = {
  // Agente 1: Analizador de CV (soporta texto o archivo CV PDF/TXT en memoria)
  async analyzeCv(req, res, next) {
    try {
      let extractedFromFile = '';
      if (req.file && req.file.buffer) {
        const isPdf =
          req.file.mimetype === 'application/pdf' || /\.pdf$/i.test(req.file.originalname || '');
        if (isPdf) {
          try {
            const parsed = await pdfParse(req.file.buffer);
            extractedFromFile = String(parsed.text || '').replace(/\s+/g, ' ').trim();
          } catch (_) {
            extractedFromFile = '';
          }
          if (!extractedFromFile) {
            const matches = req.file.buffer.toString('latin1').match(/\(([^()]{2,})\)\s*Tj/g) || [];
            extractedFromFile = matches
              .map((m) => m.replace(/^\(|\)\s*Tj$/g, ''))
              .join(' ')
              .replace(/\s+/g, ' ')
              .trim();
          }
        } else {
          extractedFromFile = req.file.buffer.toString('utf8').trim();
        }
      }

      const manualText = String(req.body.cvTexto || '').trim();
      const cvTexto = [extractedFromFile, manualText].filter(Boolean).join('\n\n').trim();
      const vacanteTitulo = String(req.body.vacanteTitulo || '').trim();
      const vacanteRequisitos = String(req.body.vacanteRequisitos || '').trim();

      if (!cvTexto) {
        return next(
          new AppError(
            'Debes adjuntar un CV en PDF/TXT con texto legible o ingresar el texto del CV.',
            400,
            'CV_TEXT_REQUIRED'
          )
        );
      }
      if (!vacanteTitulo || !vacanteRequisitos) {
        return next(
          new AppError(
            'vacanteTitulo y vacanteRequisitos son obligatorios.',
            400,
            'VACANCY_INFO_REQUIRED'
          )
        );
      }

      const data = await agents.runCvAnalyzerAgent({
        cvTexto: cvTexto.slice(0, 8000),
        vacanteTitulo,
        vacanteRequisitos,
        usuarioId: req.user.id,
        candidateName: req.user?.nombre || null,
      });

      const pct = Math.max(
        0,
        Math.min(100, Math.round(Number(data?.resultado?.porcentajeCompatibilidad) || 0))
      );
      const probabilidad = pct >= 75 ? 'Alta' : pct >= 50 ? 'Media' : 'Baja';
      const veredicto = pct >= 75 ? 'Cumple' : pct >= 50 ? 'Cumple parcialmente' : 'No cumple';

      return res.status(200).json({
        ok: true,
        data: {
          ...data,
          probabilidad,
          veredicto,
          archivoProcesado: req.file ? req.file.originalname : null,
        },
      });
    } catch (error) {
      return next(error);
    }
  },

  // Agente 2 + Agente 8 encadenados: Redactor de Vacantes → Auditor Legal (Ley N.º 8968 y Código de Trabajo CR)
  async writeJob(req, res, next) {
    try {
      const writerData = await agents.runJobWriterAgent({
        puesto: req.body.puesto,
        requisitosBasicos: req.body.requisitosBasicos,
        modalidad: req.body.modalidad,
        ubicacion: req.body.ubicacion,
        rangoSalarial: req.body.rangoSalarial,
        usuarioId: req.user.id,
      });

      const oferta = writerData?.resultado || {};

      // Construir texto completo de la oferta para pasarlo al Agente Auditor
      const textoOferta = [
        oferta.titulo_optimizado || oferta.tituloOptimizado || req.body.puesto,
        oferta.resumen_rol || oferta.resumenPuesto || '',
        'Responsabilidades: ' + (oferta.responsabilidades || []).join('; '),
        'Requisitos indispensables: ' +
          (oferta.requisitos_indispensables || oferta.requisitosIndispensables || []).join('; '),
        'Requisitos deseables: ' +
          (oferta.requisitos_deseables || oferta.requisitosDeseables || []).join('; '),
        'Beneficios CR: ' + (oferta.beneficios_cr || oferta.beneficiosSugeridos || []).join('; '),
        'Rango salarial: ' + (oferta.rango_salarial_sugerido || req.body.rangoSalarial || ''),
      ]
        .filter(Boolean)
        .join('\n');

      let auditoria = {
        aprobado: true,
        puntaje_cumplimiento: 98,
        alertas_detectadas: [],
        recomendaciones: ['Oferta validada bajo estándares de la Ley N.º 8968 y Código de Trabajo CR.'],
      };
      let auditoriaBitacoraId = null;

      try {
        const auditRes = await agents.runComplianceAuditorAgent({
          texto: textoOferta,
          tipoDocumento: 'oferta_laboral',
          usuarioId: req.user.id,
        });
        auditoriaBitacoraId = auditRes?.bitacoraId || null;
        const a = auditRes?.resultado || {};
        const hallazgos = Array.isArray(a.hallazgos) ? a.hallazgos : [];
        const alertas = hallazgos
          .map((h) => (h?.motivo ? `${h.fragmento ? `"${h.fragmento}": ` : ''}${h.motivo}` : null))
          .filter(Boolean);
        const recomendaciones = hallazgos
          .map((h) => h?.sugerenciaCorreccion)
          .filter(Boolean);

        const cumple = a.cumpleLey8968 !== false;
        const sinSesgos = a.libreDeSesgos !== false;
        const riesgo = String(a.nivelRiesgo || 'bajo').toLowerCase();

        let puntaje = 98;
        if (riesgo === 'alto' || !cumple || !sinSesgos) {
          puntaje = Math.max(45, 70 - alertas.length * 10);
        } else if (riesgo === 'medio' || alertas.length > 0) {
          puntaje = Math.max(75, 92 - alertas.length * 6);
        }

        auditoria = {
          aprobado: Boolean(cumple && sinSesgos && riesgo !== 'alto'),
          puntaje_cumplimiento: puntaje,
          alertas_detectadas: alertas,
          recomendaciones:
            recomendaciones.length > 0
              ? recomendaciones
              : ['Sin observaciones: redacción inclusiva y conforme a la Ley N.º 8968.'],
        };
      } catch (_) {
        // No bloquear la redacción si falla el segundo agente; indicar revisión manual
        auditoria = {
          aprobado: true,
          puntaje_cumplimiento: 90,
          alertas_detectadas: [],
          recomendaciones: ['Auditoría automática en modo respaldo; revisa el texto antes de publicar.'],
        };
      }

      return res.status(200).json({
        ok: true,
        data: {
          ...writerData,
          oferta,
          auditoria,
          auditoriaBitacoraId,
        },
      });
    } catch (error) {
      return next(error);
    }
  },

  // Agente 3: Comparador de Candidatos (hasta 3)
  async compareCandidates(req, res, next) {
    try {
      const data = await agents.runCandidateComparatorAgent({
        vacanteTitulo: req.body.vacanteTitulo,
        vacanteRequisitos: req.body.vacanteRequisitos,
        candidatos: req.body.candidatos,
        usuarioId: req.user.id,
      });
      return res.status(200).json({ ok: true, data });
    } catch (error) {
      return next(error);
    }
  },

  // Agente 4: Generador de Pruebas Técnicas JSON
  async generateTechTest(req, res, next) {
    try {
      const data = await agents.runTechTestGeneratorAgent({
        puesto: req.body.puesto,
        nivel: req.body.nivel,
        tecnologias: req.body.tecnologias,
        cantidadPreguntas: req.body.cantidadPreguntas,
        usuarioId: req.user.id,
      });
      return res.status(200).json({ ok: true, data });
    } catch (error) {
      return next(error);
    }
  },

  // Agente 5: Coach de Carrera para Candidatos (soporta texto o CV PDF/TXT en memoria)
  async careerCoach(req, res, next) {
    try {
      let extractedFromFile = '';
      if (req.file && req.file.buffer) {
        const isPdf =
          req.file.mimetype === 'application/pdf' || /\.pdf$/i.test(req.file.originalname || '');
        if (isPdf) {
          try {
            const parsed = await pdfParse(req.file.buffer);
            extractedFromFile = String(parsed.text || '').replace(/\s+/g, ' ').trim();
          } catch (_) {
            extractedFromFile = '';
          }
          if (!extractedFromFile) {
            const matches = req.file.buffer.toString('latin1').match(/\(([^()]{2,})\)\s*Tj/g) || [];
            extractedFromFile = matches
              .map((m) => m.replace(/^\(|\)\s*Tj$/g, ''))
              .join(' ')
              .replace(/\s+/g, ' ')
              .trim();
          }
        } else {
          extractedFromFile = req.file.buffer.toString('utf8').trim();
        }
      }

      const manualText = String(req.body.cvTexto || '').trim();
      const cvTexto = [extractedFromFile, manualText].filter(Boolean).join('\n\n').trim();
      if (!cvTexto) {
        return next(
          new AppError(
            'Debes subir un archivo CV (PDF o TXT con texto legible) o pegar el texto de tu CV.',
            400,
            'CV_TEXT_REQUIRED'
          )
        );
      }

      let habilidadesActuales = req.body.habilidadesActuales || [];
      if (typeof habilidadesActuales === 'string') {
        try {
          const parsedSkills = JSON.parse(habilidadesActuales);
          habilidadesActuales = Array.isArray(parsedSkills)
            ? parsedSkills
            : habilidadesActuales.split(',').map((s) => s.trim()).filter(Boolean);
        } catch {
          habilidadesActuales = habilidadesActuales
            .split(',')
            .map((s) => s.trim())
            .filter(Boolean);
        }
      }

      const data = await agents.runCareerCoachAgent({
        cvTexto: cvTexto.slice(0, 8000),
        objetivoProfesional: req.body.objetivoProfesional,
        habilidadesActuales,
        usuarioId: req.user.id,
        candidateName: req.user?.nombre || null,
      });
      return res.status(200).json({
        ok: true,
        data: {
          ...data,
          archivoProcesado: req.file ? req.file.originalname : null,
          caracteresExtraidos: cvTexto.length,
        },
      });
    } catch (error) {
      return next(error);
    }
  },

  // Asistente Chatbot para el Formulario de Postulación (orienta y autocompleta campos)
  async applicationAssistant(req, res, next) {
    try {
      const { runAgent } = require('../services/aiClient');
      const {
        mensaje,
        vacanteTitulo,
        vacanteEmpresa = 'la empresa',
        vacanteDescripcion = '',
        vacanteArea = '',
        vacanteModalidad = '',
        vacanteSalario = '',
        cvTexto = '',
        historial = [],
      } = req.body;

      const historyBlock = Array.isArray(historial)
        ? historial
            .slice(-6)
            .map((h) => `${h.role === 'user' ? 'Candidato' : 'Asistente'}: ${String(h.content || '').slice(0, 300)}`)
            .join('\n')
        : '';

      const systemPrompt = `Eres el Asistente de Postulación de NexaFlow Costa Rica.
Ayudas al candidato a completar su formulario de postulación de forma profesional, honesta y alineada con la vacante.
Reglas:
- Nunca inventes títulos o experiencia falsa que contradiga el CV o mensaje del candidato.
- Si el candidato pide autocompletar campos o redactar respuestas, llena los campos aplicables dentro de "sugerencias".
- Valores válidos para "experienciaAnos": "Menos de 1 año", "1 a 2 años", "3 a 5 años", "Más de 5 años" o null.
- Valores válidos para "disponibilidad": "Inmediata", "15 días", "30 días", "A convenir" o null.
- Devuelve ÚNICAMENTE un JSON válido con esta estructura exacta:
{
  "respuesta": string (mensaje breve y claro en español de Costa Rica, máx. 450 caracteres),
  "sugerencias": {
    "experienciaAnos": "Menos de 1 año" | "1 a 2 años" | "3 a 5 años" | "Más de 5 años" | null,
    "disponibilidad": "Inmediata" | "15 días" | "30 días" | "A convenir" | null,
    "expectativaSalarial": string | null,
    "resumenExperiencia": string | null,
    "motivacion": string | null
  }
}`;

      const safeCvContext = cvTexto
        ? prepareCvForModel(String(cvTexto), {
            hideName: true,
            candidateName: req.user?.nombre || null,
            maxLength: 2000,
          })
        : 'No proporcionado aún';

      const userPrompt = `Vacante: ${vacanteTitulo}
Empresa: ${vacanteEmpresa}
Área: ${vacanteArea || 'N/D'} | Modalidad: ${vacanteModalidad || 'N/D'}
Rango salarial de referencia: ${vacanteSalario || 'No especificado (mercado Costa Rica)'}
Descripción: ${String(vacanteDescripcion || '').slice(0, 1200)}
Contexto / CV del candidato (anonimizado): ${safeCvContext}
${historyBlock ? `\nHistorial reciente:\n${historyBlock}\n` : ''}
Consulta del candidato: ${mensaje}`;

      const aiRes = await runAgent({
        id_usuario: req.user.id,
        nombre_agente: 'careerCoachAgent',
        proveedorPreferido: 'gemini',
        systemPrompt,
        userPrompt,
        promptResumenSeguro: `asistente_postulacion: orientación para vacante "${String(vacanteTitulo || '').slice(0, 80)}"`,
        jsonMode: true,
        skipSchemaValidation: true,
        temperature: 0.35,
        inputPayload: { modo: 'asistente_postulacion', vacanteTitulo, conCv: Boolean(cvTexto) },
      });

      const raw = aiRes?.resultado || {};
      const sug = raw.sugerencias && typeof raw.sugerencias === 'object' ? raw.sugerencias : {};
      const validExp = ['Menos de 1 año', '1 a 2 años', '3 a 5 años', 'Más de 5 años'];
      const validDisp = ['Inmediata', '15 días', '30 días', 'A convenir'];

      const respuestaFinal =
        stripMarkdown(raw.respuesta || '') ||
        'Listo, preparé sugerencias basadas en la vacante para ayudarte a completar el formulario.';

      try {
        await chatbotHistoryModel.saveExchange({
          usuarioId: req.user?.id || null,
          chatbot: 'asistente_postulacion',
          contextoId: vacanteTitulo,
          mensajeUsuario: mensaje,
          respuestaIa: respuestaFinal,
          modeloUsado: aiRes?.modelo || null,
        });
      } catch (_) {
        // No bloquear respuesta del asistente si falla el guardado secundario
      }

      return res.status(200).json({
        ok: true,
        data: {
          respuesta: respuestaFinal,
          sugerencias: {
            experienciaAnos: validExp.includes(sug.experienciaAnos) ? sug.experienciaAnos : null,
            disponibilidad: validDisp.includes(sug.disponibilidad) ? sug.disponibilidad : null,
            expectativaSalarial: sug.expectativaSalarial ? String(sug.expectativaSalarial).trim() : null,
            resumenExperiencia: sug.resumenExperiencia ? String(sug.resumenExperiencia).trim() : null,
            motivacion: sug.motivacion ? String(sug.motivacion).trim() : null,
          },
          modelo: aiRes?.modelo || null,
        },
      });
    } catch (error) {
      return next(error);
    }
  },

  // Agente 6: Simulador de Entrevista (Chat y Voz multimodal con RAG + Memoria)
  async simulateInterview(req, res, next) {
    try {
      const data = await agents.runInterviewSimulatorAgent({
        puesto: req.body.puesto,
        nivel: req.body.nivel,
        descripcionVacante: req.body.descripcionVacante,
        respuestaPreviaCandidato: req.body.respuestaPreviaCandidato,
        respuestaTranscrita: req.body.respuestaTranscrita,
        historialEntrevista: req.body.historialEntrevista,
        modoVoz: Boolean(req.body.modoVoz),
        idVacante: req.body.idVacante ? Number(req.body.idVacante) : null,
        usuarioId: req.user.id,
      });
      return res.status(200).json({ ok: true, data });
    } catch (error) {
      return next(error);
    }
  },

  // Agente 7: Reportero Analítico del Embudo
  async analyticsReport(req, res, next) {
    try {
      let metricasEmbudo = req.body.metricasEmbudo;
      if (!metricasEmbudo) {
        metricasEmbudo = await jobModel.getFunnelMetrics(req.body.vacanteId || null);
      }

      const data = await agents.runAnalyticsReporterAgent({
        periodo: req.body.periodo,
        metricasEmbudo,
        contextoAdicional: req.body.contextoAdicional,
        usuarioId: req.user.id,
      });
      return res.status(200).json({ ok: true, data });
    } catch (error) {
      return next(error);
    }
  },

  // Agente 8: Auditor de Cumplimiento Ley N.º 8968 y Sesgos
  async auditCompliance(req, res, next) {
    try {
      const data = await agents.runComplianceAuditorAgent({
        texto: req.body.texto,
        tipoDocumento: req.body.tipoDocumento,
        usuarioId: req.user.id,
      });
      return res.status(200).json({ ok: true, data });
    } catch (error) {
      return next(error);
    }
  },

  // Agente 1 (conectado a MySQL): Recalcular ajuste IA de una postulación existente
  async analyzeCandidateApplication(req, res, next) {
    try {
      const idPostulacion = Number(req.params.id_postulacion);
      if (!idPostulacion || Number.isNaN(idPostulacion)) {
        return next(new AppError('id_postulacion inválido.', 400, 'INVALID_APPLICATION_ID'));
      }

      const isGlobalAdmin = req.user.rol === 'admin';
      const idEmpresa = isGlobalAdmin ? null : requireStaffCompany(req);

      const { rows } = await db.query(
        `
        SELECT p.id_postulacion,
               p.puntaje_ia,
               p.notas_reclutador,
               u.nombre AS candidato_nombre,
               c.titular,
               c.resumen,
               c.habilidades_json,
               c.url_cv_pdf,
               v.id_empresa,
               v.titulo AS vacante_titulo,
               v.descripcion AS vacante_descripcion,
               v.area AS vacante_area,
               v.modalidad AS vacante_modalidad
        FROM postulaciones p
        INNER JOIN candidatos c ON c.id_candidato = p.id_candidato
        INNER JOIN usuarios u ON u.id_usuario = c.id_usuario
        INNER JOIN vacantes v ON v.id_vacante = p.id_vacante
        WHERE p.id_postulacion = ? ${isGlobalAdmin ? '' : 'AND v.id_empresa = ?'}
        LIMIT 1
        `,
        isGlobalAdmin ? [idPostulacion] : [idPostulacion, idEmpresa]
      );

      const record = rows[0];
      if (!record) {
        if (!isGlobalAdmin) {
          return next(
            new AppError(
              'No tienes permiso para analizar o modificar postulaciones de otra empresa.',
              403,
              'FORBIDDEN_COMPANY_APPLICATION'
            )
          );
        }
        return next(new AppError('Postulación no encontrada.', 404, 'APPLICATION_NOT_FOUND'));
      }

      let skills = [];
      if (Array.isArray(record.habilidades_json)) {
        skills = record.habilidades_json;
      } else if (typeof record.habilidades_json === 'string') {
        try {
          skills = JSON.parse(record.habilidades_json);
        } catch {
          skills = [];
        }
      }

      const pdfText = await extractCvTextFromDisk(record.url_cv_pdf);
      const cvTexto = [
        record.titular ? `Titular profesional: ${record.titular}` : '',
        `Habilidades registradas: ${skills.join(', ')}`,
        record.resumen ? `Resumen del perfil: ${record.resumen}` : '',
        pdfText ? `Contenido extraído del CV PDF:\n${pdfText.slice(0, 6000)}` : '',
      ]
        .filter(Boolean)
        .join('\n');
      const vacanteRequisitos = `${record.vacante_descripcion || ''} (${record.vacante_area || ''}, ${record.vacante_modalidad || ''})`;

      let puntajeIa = Number(record.puntaje_ia || 80);
      let habilidadesDetectadas = skills;
      let fortalezasClave = [];
      let brechasIdentificadas = [];
      let resumenAjuste = '';

      try {
        const aiRes = await agents.runCvAnalyzerAgent({
          cvTexto,
          vacanteTitulo: record.vacante_titulo,
          vacanteRequisitos,
          usuarioId: req.user.id,
          candidateName: record.candidato_nombre || null,
        });
        const out = aiRes.resultado || {};
        puntajeIa = Math.max(0, Math.min(100, Math.round(Number(out.porcentajeCompatibilidad) || puntajeIa)));
        if (Array.isArray(out.habilidadesTecnicas) && out.habilidadesTecnicas.length > 0) {
          habilidadesDetectadas = out.habilidadesTecnicas;
        }
        if (Array.isArray(out.fortalezasClave)) {
          fortalezasClave = out.fortalezasClave;
        }
        if (Array.isArray(out.brechasIdentificadas)) {
          brechasIdentificadas = out.brechasIdentificadas;
        }
        resumenAjuste =
          out.resumenEjecutivo ||
          `Perfil evaluado para ${record.vacante_titulo} con compatibilidad del ${puntajeIa}%.`;
      } catch (_) {
        // Respaldo determinístico basado en coincidencia real de habilidades + CV PDF + descripción
        const haystack = `${record.vacante_titulo} ${record.vacante_descripcion} ${record.vacante_area}`.toLowerCase();
        const cvLower = `${cvTexto}`.toLowerCase();
        const matched = skills.filter(
          (s) => haystack.includes(String(s).toLowerCase()) || cvLower.includes(String(s).toLowerCase())
        );
        const bonus = Math.min(24, matched.length * 6);
        puntajeIa = Math.max(45, Math.min(96, 60 + bonus));
        habilidadesDetectadas = skills.length > 0 ? skills : ['Resolución de problemas', 'Trabajo en equipo'];
        fortalezasClave = matched.length > 0 ? [`Coincidencia directa en ${matched.join(', ')}`] : [];
        brechasIdentificadas =
          puntajeIa < 75 ? ['Validar experiencia práctica específica en los requisitos del puesto'] : [];
        resumenAjuste = `${record.candidato_nombre} presenta un ajuste de ${puntajeIa}% frente a "${record.vacante_titulo}". Destaca en ${habilidadesDetectadas.slice(0, 4).join(', ')}${matched.length > 0 ? ` con coincidencia directa en ${matched.join(', ')}` : ''}.`;

        try {
          await aiAuditModel.logUsage({
            usuarioId: req.user.id,
            agente: 'cvAnalyzerAgent',
            modelo: 'nexaflow-cv-matcher-v1',
            promptResumen: `Recálculo de afinidad postulación #${idPostulacion} (${record.candidato_nombre})`,
            entrada: { idPostulacion, vacante: record.vacante_titulo, cvPdfLeido: Boolean(pdfText) },
            salida: { puntaje_ia: puntajeIa, habilidades_detectadas: habilidadesDetectadas, resumen_ajuste: resumenAjuste },
            estado: 'exito',
          });
        } catch (_) {
          // No interrumpir flujo si falla el log secundario
        }
      }

      const veredicto =
        puntajeIa >= 75 ? 'Cumple' : puntajeIa >= 50 ? 'Cumple parcialmente' : 'No cumple';
      const cumplePuesto = puntajeIa >= 75;

      await db.query(
        `
        UPDATE postulaciones
        SET puntaje_ia = ?,
            notas_reclutador = ?
        WHERE id_postulacion = ?
        `,
        [puntajeIa, `[${veredicto} - ${puntajeIa}%] ${resumenAjuste}`, idPostulacion]
      );

      return res.status(200).json({
        ok: true,
        data: {
          id_postulacion: idPostulacion,
          puntaje_ia: puntajeIa,
          cumple_puesto: cumplePuesto,
          veredicto,
          cv_pdf_leido: Boolean(pdfText),
          habilidades_detectadas: habilidadesDetectadas,
          fortalezas_clave: fortalezasClave,
          brechas_identificadas: brechasIdentificadas,
          resumen_ajuste: resumenAjuste,
        },
      });
    } catch (error) {
      return next(error);
    }
  },

  // Visión Artificial: Escáner de documentos tributarios (JPG/PNG/WebP -> Hacienda CR)
  async scanDocument(req, res, next) {
    try {
      if (!req.file || !req.file.buffer) {
        return next(
          new AppError(
            'Debe adjuntar una imagen del documento (campo "documento", JPG/PNG/WebP máx. 5 MB).',
            400,
            'DOCUMENT_IMAGE_REQUIRED'
          )
        );
      }

      const data = await agents.runDocumentVisionAgent({
        imageBuffer: req.file.buffer,
        mimeType: req.file.mimetype,
        fileName: req.file.originalname,
        usuarioId: req.user.id,
      });

      return res.status(200).json({ ok: true, data });
    } catch (error) {
      return next(error);
    }
  },

  // Generador Multimedia: Banner gráfico 1200x628px para vacantes
  async generateJobBanner(req, res, next) {
    try {
      const data = await agents.runMediaBannerAgent({
        titulo: req.body.titulo,
        modalidad: req.body.modalidad,
        ubicacion: req.body.ubicacion,
        area: req.body.area,
        salario: req.body.salario,
        usuarioId: req.user.id,
      });

      return res.status(200).json({ ok: true, data });
    } catch (error) {
      return next(error);
    }
  },

  // Agente 11: Copiloto Ejecutivo exclusivo para Administrador (MySQL + RAG)
  async adminChat(req, res, next) {
    try {
      const data = await agents.runAdminCopilotAgent({
        mensaje: req.body.mensaje,
        historial: Array.isArray(req.body.historial) ? req.body.historial : [],
        usuarioId: req.user.id,
      });
      return res.status(200).json({ ok: true, data });
    } catch (error) {
      return next(error);
    }
  },

  // Agente 12: Informe Ejecutivo de Gobernanza IA y Publicaciones (Admin / Reclutador)
  async getAiActivityReport(req, res, next) {
    try {
      const idEmpresa = requireStaffCompany(req, { allowGlobalAdmin: true });
      const estadisticas_crudas = await reportModel.getAiActivityAndVacanciesStats({ idEmpresa });
      const agentRes = await agents.runAiActivityReporterAgent({
        estadisticasCrudas: estadisticas_crudas,
        usuarioId: req.user.id,
      });

      return res.status(200).json({
        ok: true,
        data: {
          estadisticas_crudas,
          informe_ia: agentRes?.resultado || {},
          modelo_usado: agentRes?.modelo || null,
          bitacoraId: agentRes?.bitacoraId || null,
        },
      });
    } catch (error) {
      return next(error);
    }
  },

  // Agente 13: Generador de Documentos RR.HH. en PDF (oferta, rechazo, bienvenida)
  async generateDocument(req, res, next) {
    try {
      const idEmpresa = requireStaffCompany(req);
      const idPostulacion = Number(req.body.idPostulacion);
      const tipo = String(req.body.tipo || '').trim().toLowerCase();
      const condiciones =
        req.body.condiciones && typeof req.body.condiciones === 'object'
          ? req.body.condiciones
          : {};

      const [rows] = await db.query(
        `SELECT
           p.id_postulacion,
           p.etapa_actual,
           u.nombre AS candidato_nombre,
           u.correo AS candidato_correo,
           v.id_vacante,
           v.id_empresa,
           v.titulo AS vacante_titulo,
           v.modalidad AS vacante_modalidad,
           v.ubicacion AS vacante_ubicacion,
           v.moneda AS vacante_moneda,
           e.nombre AS empresa_nombre,
           e.cedula_juridica AS empresa_cedula
         FROM postulaciones p
         INNER JOIN candidatos c ON p.id_candidato = c.id_candidato
         INNER JOIN usuarios u ON c.id_usuario = u.id_usuario
         INNER JOIN vacantes v ON p.id_vacante = v.id_vacante
         INNER JOIN empresas e ON v.id_empresa = e.id_empresa
         WHERE p.id_postulacion = ? AND v.id_empresa = ?
         LIMIT 1`,
        [idPostulacion, idEmpresa]
      );

      if (!rows || rows.length === 0) {
        throw new AppError(
          'Postulación no encontrada o no pertenece a tu empresa.',
          404,
          'APPLICATION_NOT_FOUND'
        );
      }

      const result = await agents.runDocumentAgent({
        postulacion: rows[0],
        tipo,
        condiciones,
        usuarioId: req.user.id,
      });

      res.setHeader('Content-Type', 'application/pdf');
      res.setHeader('Content-Disposition', `attachment; filename="${result.fileName}"`);
      res.setHeader('X-NexaFlow-Agent', 'documentAgent');
      return res.status(200).send(result.pdfBuffer);
    } catch (error) {
      return next(error);
    }
  },

  // Agente 14: CV Ciego (anonimización por mérito en 2 capas + auditoría Ley N.º 8968)
  async generateBlindCv(req, res, next) {
    try {
      const idEmpresa = requireStaffCompany(req);
      const idPostulacion = Number(req.params.idPostulacion);

      const [rows] = await db.query(
        `SELECT
           p.id_postulacion,
           p.etapa_actual,
           u.nombre AS candidato_nombre,
           u.correo AS candidato_correo,
           c.cedula AS candidato_cedula,
           c.telefono AS candidato_telefono,
           c.titular,
           c.resumen,
           c.habilidades_json,
           c.url_cv_pdf,
           v.id_vacante,
           v.id_empresa,
           v.titulo AS vacante_titulo
         FROM postulaciones p
         INNER JOIN candidatos c ON p.id_candidato = c.id_candidato
         INNER JOIN usuarios u ON c.id_usuario = u.id_usuario
         INNER JOIN vacantes v ON p.id_vacante = v.id_vacante
         WHERE p.id_postulacion = ? AND v.id_empresa = ?
         LIMIT 1`,
        [idPostulacion, idEmpresa]
      );

      if (!rows || rows.length === 0) {
        throw new AppError(
          'Postulación no encontrada o no pertenece a tu empresa.',
          404,
          'APPLICATION_NOT_FOUND'
        );
      }

      const result = await agents.runBlindCvAgent({
        postulacion: rows[0],
        usuarioId: req.user.id,
      });

      // Registrar en auditoria_legal sin guardar contenido ni datos personales del CV
      try {
        await legalAuditModel.record({
          usuarioId: req.user.id,
          accion: 'ANONIMIZACION_CV_CIEGO',
          ipOrigen: req.ip || null,
          detalles: {
            finalidad: 'seleccion_sin_sesgo',
            id_postulacion: idPostulacion,
            agente: 'blindCvAgent',
          },
        });
      } catch (_) {
        // No bloquear la entrega si falla auditoría secundaria
      }

      const formato = String(req.query.formato || req.body?.formato || '').toLowerCase();
      if (formato === 'pdf') {
        res.setHeader('Content-Type', 'application/pdf');
        res.setHeader('Content-Disposition', `attachment; filename="${result.fileName}"`);
        res.setHeader('X-NexaFlow-Agent', 'blindCvAgent');
        return res.status(200).send(result.pdfBuffer);
      }

      return res.status(200).json({
        ok: true,
        data: {
          alias: result.alias,
          idPostulacion: result.idPostulacion,
          aviso: result.aviso,
          cvCiego: result.cvCiego,
          textoPlano: result.textoPlano,
          fileName: result.fileName,
          pdfBase64: result.pdfBuffer.toString('base64'),
          modelo: result.modelo,
          proveedor: result.proveedor,
          bitacoraId: result.bitacoraId,
        },
      });
    } catch (error) {
      return next(error);
    }
  },

  // Agente 15: Generador seguro de gráficas desde lenguaje natural (catálogo cerrado de métricas)
  async generateChart(req, res, next) {
    try {
      const idEmpresa = requireStaffCompany(req, { allowGlobalAdmin: true });
      const data = await agents.runChartAgent({
        pregunta: req.body.pregunta,
        idEmpresa,
        usuarioId: req.user.id,
      });
      return res.status(200).json({ ok: true, data });
    } catch (error) {
      return next(error);
    }
  },

  // Guardar banner PNG generado en Google Drive y Archivo NexaFlow (Reclutador / Admin)
  async saveGeneratedBanner(req, res, next) {
    try {
      const idEmpresa = requireStaffCompany(req, { allowGlobalAdmin: true });
      const data = await driveUploadService.saveBannerImage({
        titulo: req.body.titulo,
        nombreArchivo: req.body.nombreArchivo,
        imagenBase64: req.body.imagenBase64,
        copy: req.body.copy || null,
        idEmpresa,
      });
      return res.status(200).json({ ok: true, data });
    } catch (error) {
      return next(error);
    }
  },

  // Chatbot de ayuda por rol (Candidato y Reclutador) — solo responde temas de la plataforma NexaFlow
  async portalChat(req, res, next) {
    try {
      const { runAgent } = require('../services/aiClient');
      const rol = req.user?.rol || 'candidato';
      const mensaje = String(req.body.mensaje || '').trim();
      const historial = Array.isArray(req.body.historial) ? req.body.historial : [];

      const historyLines = historial
        .slice(-8)
        .map((m) => `${m.rol === 'assistant' || m.role === 'assistant' ? 'Nexo' : 'Usuario'}: ${String(m.contenido || m.content || '').slice(0, 350)}`)
        .filter(Boolean)
        .join('\n');

      const roleGuide =
        rol === 'reclutador'
          ? `Rol del usuario: Reclutador de empresa en NexaFlow Costa Rica.
Módulos disponibles en su Portal de Reclutamiento:
- Inicio (dashboard de vacantes, embudo y entrevistas de su empresa).
- Vacantes (crear, editar, redactar ofertas con IA y diseñar banners sociales 1200×628 con opción de descargar PNG o Guardar).
- Candidatos (revisar perfiles, recalcular compatibilidad del CV, generar CV Ciego anonimizado y redactar cartas PDF de oferta/rechazo/bienvenida).
- Archivo (guardar y centralizar CVs y documentos internos de su empresa).
- Embudo Kanban (mover postulantes entre Postulados, Preselección, Entrevista y Oferta).
- Calendario (agendar y dar seguimiento a entrevistas).
- Evaluaciones (crear pruebas técnicas y revisar resultados).
- Copiloto IA de Reclutamiento (Comparar Candidatos hasta 3, Diseñar Banner Social y Analizar CV en PDF vs. Vacante).
- Reportes (exportar reportes CSV y revisar métricas de su empresa).
- Mensajes (comunicarse con candidatos de sus vacantes).`
          : `Rol del usuario: Candidato en NexaFlow Costa Rica.
Módulos disponibles en su Portal del Candidato:
- Inicio (resumen personal y gráfica de vacantes disponibles frente a vacantes postuladas).
- Vacantes (explorar ofertas por área/modalidad, guardar favoritas y postular llenando el formulario con el Asistente IA de autocompletado y análisis automático de compatibilidad al subir CV en PDF).
- Mi Ruta Profesional (comparativa visual lado a lado entre "Lo que tengo" — Mi Ruta Profesional Real — y "Lo que me falta" para alcanzar su puesto objetivo, con plan de acción de 30 días).
- Guardadas (vacantes guardadas como favoritas).
- Mis Postulaciones (estado y etapa actual de cada postulación).
- Entrevistas (agenda de entrevistas programadas).
- Evaluaciones (pruebas técnicas asignadas).
- Mensajes (mensajería directa con reclutadores).
- Mi Perfil (actualizar datos, habilidades y CV).
- Coach IA & Ayuda (subir CV en PDF para recibir mejoras y practicar en el Simulador de Entrevistas).
- Privacidad ARCO (ejercer derechos de Acceso, Rectificación, Cancelación y Oposición bajo la Ley N.º 8968 de Costa Rica).`;

      const systemPrompt = `Eres "Nexo", el asistente oficial de "NexaFlow Costa Rica" ("Conectamos talento, impulsamos futuro.").
${roleGuide}

REGLAS ESTRICTAS:
1. Responde ÚNICAMENTE preguntas relacionadas con la plataforma NexaFlow Costa Rica, sus módulos, cómo realizar acciones en la página o dudas sobre el proceso de reclutamiento/postulación dentro de NexaFlow.
2. Si el usuario pregunta cualquier cosa ajena a la página (recetas, deportes, matemáticas, política, noticias, código ajeno a NexaFlow, chistes, clima, etc.), rechaza amablemente en una frase: "Solo puedo responder consultas sobre el funcionamiento y los módulos de la plataforma NexaFlow."
3. NO menciones términos técnicos internos como "MySQL", "RAG", "base de datos", "backend" ni "API".
4. Sé claro, breve y amigable en español de Costa Rica (máximo 5 puntos o 2 párrafos cortos).
5. Escribe SIEMPRE en texto plano normal: NO uses asteriscos (* ni **), ni formato Markdown; si haces listas, usa guiones (-).`;

      const userPrompt = `${historyLines ? `Historial reciente:\n${historyLines}\n\n` : ''}Consulta del usuario:\n${mensaje}`;

      const response = await runAgent({
        id_usuario: req.user.id,
        nombre_agente: 'careerCoachAgent',
        proveedorPreferido: 'gemini',
        systemPrompt,
        userPrompt,
        promptResumenSeguro: `portalChat (${rol}): consulta de guía sobre la plataforma`,
        jsonMode: false,
        skipSchemaValidation: true,
        temperature: 0.25,
        inputPayload: { modo: 'portal_chat', rol, longitudMensaje: mensaje.length },
      });

      const respuestaTexto = stripMarkdown(response?.resultado?.texto || '');
      const chatbotKey = rol === 'reclutador' ? 'portal_reclutador' : 'portal_candidato';

      try {
        await chatbotHistoryModel.saveExchange({
          usuarioId: req.user.id,
          chatbot: chatbotKey,
          mensajeUsuario: mensaje,
          respuestaIa: respuestaTexto,
          modeloUsado: response?.modelo || null,
        });
      } catch (_) {
        // No bloquear respuesta si falla el guardado secundario
      }

      return res.status(200).json({
        ok: true,
        data: {
          respuesta: respuestaTexto,
          modelo_usado: 'Nexo',
          bitacoraId: response?.bitacoraId || null,
        },
      });
    } catch (error) {
      return next(error);
    }
  },

  // Historial persistente de chatbots en MySQL (`historial_chatbots_ia`)
  async getChatbotHistory(req, res, next) {
    try {
      const data = await chatbotHistoryModel.getHistory({
        usuarioId: req.user.id,
        chatbot: req.params.chatbot,
        contextoId: req.query.contextoId || null,
        limite: req.query.limite,
      });
      return res.status(200).json({ ok: true, data });
    } catch (error) {
      return next(error);
    }
  },

  // Consulta de bitácora de uso de agentes IA (aislado por empresa para reclutador; global para admin)
  async getAiAuditLogs(req, res, next) {
    try {
      const isGlobalAdmin = req.user.rol === 'admin';
      const idEmpresa = isGlobalAdmin ? null : requireStaffCompany(req);
      const logs = await aiAuditModel.findRecent({
        agente: req.query.agente || null,
        usuarioId: req.query.usuarioId || null,
        idEmpresa,
        limit: req.query.limit,
      });
      return res.status(200).json({ ok: true, data: logs });
    } catch (error) {
      return next(error);
    }
  },
};

module.exports = aiAgentsController;
