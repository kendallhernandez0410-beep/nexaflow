const { z } = require('zod');

/**
 * Tipos de visualización soportados por el frontend (frontend/src/components/agents/).
 * Todos los campos nuevos relacionados con visualización son opcionales para mantener
 * compatibilidad total con los endpoints y vistas actuales.
 */
const VISUAL_TYPES = [
  'score_gauge',
  'radar_compare',
  'timeline',
  'highlighted_text',
  'data_table',
  'file_card',
  'chart',
  'composite',
];

const visualTypeSchema = z.enum(VISUAL_TYPES).optional();
const score0To100 = z.number().min(0).max(100);
const nonEmptyString = z.string().trim().min(1);
const stringArray = z.array(z.string());
const idValue = z.union([z.string().min(1), z.number().int()]);

const partialScoreItemSchema = z.object({
  categoria: nonEmptyString,
  puntaje: score0To100,
  peso: z.number().min(0).max(1).optional(),
  explicacion: z.string().optional(),
});

const timelineStepSchema = z.object({
  etiqueta: nonEmptyString,
  titulo: nonEmptyString,
  descripcion: z.string().optional(),
  estado: z.enum(['pendiente', 'en_progreso', 'completado']).optional(),
});

// 1. cvAnalyzerAgent
const cvAnalyzerSchema = z
  .object({
    porcentajeCompatibilidad: score0To100,
    habilidadesTecnicas: stringArray,
    habilidadesBlandas: stringArray.default([]),
    fortalezasClave: stringArray.default([]),
    brechasIdentificadas: stringArray.default([]),
    resumenEjecutivo: nonEmptyString,
    // Campos estructurados opcionales (PASO 2 / PASO 5: radar por categorías + cálculo en servidor)
    puntajesParciales: z
      .object({
        experiencia: score0To100.optional(),
        habilidadesTecnicas: score0To100.optional(),
        educacion: score0To100.optional(),
        idiomas: score0To100.optional(),
        ajusteCultural: score0To100.optional(),
      })
      .optional(),
    categorias: z.array(partialScoreItemSchema).optional(),
    ponderacionServidor: z.boolean().optional(),
    tipoVisual: visualTypeSchema,
  })
  .passthrough();

// 2. jobWriterAgent (soporta formato actual snake_case y formato legado camelCase)
const jobWriterSchema = z
  .object({
    titulo_optimizado: nonEmptyString.optional(),
    resumen_rol: nonEmptyString.optional(),
    responsabilidades: stringArray.optional(),
    requisitos_indispensables: stringArray.optional(),
    requisitos_deseables: stringArray.optional(),
    beneficios_cr: stringArray.optional(),
    rango_salarial_sugerido: z.string().optional(),
    // Alias legados para compatibilidad
    tituloOptimizado: nonEmptyString.optional(),
    resumenPuesto: nonEmptyString.optional(),
    requisitosIndispensables: stringArray.optional(),
    requisitosDeseables: stringArray.optional(),
    beneficiosSugeridos: stringArray.optional(),
    llamadoAccion: z.string().optional(),
    tipoVisual: visualTypeSchema,
  })
  .passthrough()
  .refine((data) => Boolean(data.titulo_optimizado || data.tituloOptimizado), {
    message: 'Debe incluir titulo_optimizado (o tituloOptimizado).',
    path: ['titulo_optimizado'],
  });

// 3. candidateComparatorAgent
const candidateComparatorSchema = z
  .object({
    comparativa: z
      .array(
        z
          .object({
            candidatoId: idValue,
            nombre: nonEmptyString,
            puntajeAjuste: score0To100,
            pros: stringArray.default([]),
            contras: stringArray.default([]),
            puntajesParciales: z.record(z.string(), score0To100).optional(),
            categorias: z.array(partialScoreItemSchema).optional(),
          })
          .passthrough()
      )
      .min(1),
    recomendacionFinal: z
      .object({
        candidatoRecomendadoId: idValue,
        nombre: nonEmptyString,
        justificacion: nonEmptyString,
      })
      .passthrough(),
    // Opcionales calculados en servidor / visuales
    promedioAjuste: score0To100.optional(),
    criteriosRadar: stringArray.optional(),
    ponderacionServidor: z.boolean().optional(),
    tipoVisual: visualTypeSchema,
  })
  .passthrough();

// 4. techTestGeneratorAgent
const techTestGeneratorSchema = z
  .object({
    puesto: nonEmptyString,
    nivel: nonEmptyString,
    tiempoSugeridoMinutos: z.number().int().positive(),
    preguntas: z
      .array(
        z
          .object({
            id: idValue,
            tema: nonEmptyString,
            enunciado: nonEmptyString,
            opciones: z.object({
              A: nonEmptyString,
              B: nonEmptyString,
              C: nonEmptyString,
              D: nonEmptyString,
            }),
            respuestaCorrecta: z.enum(['A', 'B', 'C', 'D']),
            explicacion: nonEmptyString,
          })
          .passthrough()
      )
      .min(1),
    tipoVisual: visualTypeSchema,
  })
  .passthrough();

// 5. careerCoachAgent
const careerCoachSchema = z
  .object({
    puntajeCvActual: score0To100,
    puntosFuertes: stringArray.default([]),
    mejorasPrioritarias: z.array(
      z
        .object({
          seccion: nonEmptyString,
          recomendacion: nonEmptyString,
          impacto: z.string().min(1),
        })
        .passthrough()
    ),
    palabrasClaveSugeridas: stringArray.default([]),
    planAccion30Dias: stringArray.default([]),
    // Opcionales estructurados
    puntajesParciales: z
      .object({
        impactoLogros: score0To100.optional(),
        claridadFormato: score0To100.optional(),
        palabrasClave: score0To100.optional(),
        relevanciaTecnica: score0To100.optional(),
      })
      .optional(),
    categorias: z.array(partialScoreItemSchema).optional(),
    hitosTimeline: z.array(timelineStepSchema).optional(),
    ponderacionServidor: z.boolean().optional(),
    tipoVisual: visualTypeSchema,
  })
  .passthrough();

// 6. interviewSimulatorAgent
const interviewSimulatorSchema = z
  .object({
    puesto: nonEmptyString,
    retroalimentacion_breve: z.string().optional(),
    puntuacion_respuesta: score0To100.optional(),
    siguiente_pregunta: z.string().optional(),
    preguntasTecnicas: z
      .array(
        z
          .object({
            pregunta: nonEmptyString,
            queEvalua: z.string().optional(),
            pistaRespuestaIdeal: z.string().optional(),
          })
          .passthrough()
      )
      .default([]),
    preguntasConductuales: z
      .array(
        z
          .object({
            pregunta: nonEmptyString,
            competencia: z.string().optional(),
            guiaStar: z.string().optional(),
          })
          .passthrough()
      )
      .default([]),
    retroalimentacionRespuestaPrevia: z.string().nullable().optional(),
    fuentesConsultadas: stringArray.optional(),
    // Opcionales estructurados
    rubricaParcial: z
      .object({
        claridad: score0To100.optional(),
        profundidadTecnica: score0To100.optional(),
        estructuraStar: score0To100.optional(),
        relevancia: score0To100.optional(),
      })
      .optional(),
    ponderacionServidor: z.boolean().optional(),
    tipoVisual: visualTypeSchema,
  })
  .passthrough();

// 7. analyticsReporterAgent
const analyticsReporterSchema = z
  .object({
    resumenEjecutivo: nonEmptyString,
    indicadoresDestacados: stringArray.default([]),
    cuellosDeBotella: stringArray.default([]),
    recomendacionesAccionables: stringArray.default([]),
    reporteNarrativo: nonEmptyString,
    kpis: z
      .array(
        z.object({
          etiqueta: nonEmptyString,
          valor: z.union([z.number(), z.string()]),
          tendencia: z.string().optional(),
        })
      )
      .optional(),
    tipoVisual: visualTypeSchema,
  })
  .passthrough();

// 8. complianceAuditorAgent
const complianceAuditorSchema = z
  .object({
    cumpleLey8968: z.boolean(),
    libreDeSesgos: z.boolean(),
    nivelRiesgo: z.enum(['bajo', 'medio', 'alto']),
    hallazgos: z
      .array(
        z
          .object({
            tipo: nonEmptyString,
            fragmento: nonEmptyString,
            motivo: nonEmptyString,
            sugerenciaCorreccion: nonEmptyString,
          })
          .passthrough()
      )
      .default([]),
    textoSugeridoCorregido: z.string(),
    puntajeCumplimiento: score0To100.optional(),
    tipoVisual: visualTypeSchema,
  })
  .passthrough();

// 9. documentVisionAgent
const documentVisionSchema = z
  .object({
    cedula: z.string().nullable().optional(),
    nombre: z.string().nullable().optional(),
    confianza: score0To100.optional(),
    tipoVisual: visualTypeSchema,
  })
  .passthrough();

// 10. mediaBannerAgent
const mediaBannerSchema = z
  .object({
    headline: nonEmptyString,
    bullets: z.array(nonEmptyString).min(1),
    callToAction: nonEmptyString,
    tipoVisual: visualTypeSchema,
  })
  .passthrough();

// 11. adminCopilotAgent (respuesta en texto plano `texto` o estructurada `respuesta`)
const adminCopilotSchema = z
  .object({
    texto: nonEmptyString.optional(),
    respuesta: nonEmptyString.optional(),
    fuentes: stringArray.optional(),
    tipoVisual: visualTypeSchema,
  })
  .passthrough()
  .refine((data) => Boolean(data.texto || data.respuesta), {
    message: 'Debe incluir texto o respuesta no vacía.',
    path: ['texto'],
  });

// 12. aiActivityReporterAgent
const aiActivityReporterSchema = z
  .object({
    titulo_informe: nonEmptyString,
    resumen_ejecutivo: nonEmptyString,
    agente_estrella: nonEmptyString,
    analisis_publicaciones: nonEmptyString,
    hallazgos_clave: stringArray.default([]),
    recomendaciones_optimizacion: stringArray.default([]),
    tipoVisual: visualTypeSchema,
  })
  .passthrough();

// 13. documentAgent (cortesía generada por el modelo; datos factuales salen de BD)
const documentAgentSchema = z
  .object({
    saludo: nonEmptyString,
    parrafo_principal: nonEmptyString,
    parrafo_cierre: nonEmptyString,
    despedida: nonEmptyString,
    tipoVisual: visualTypeSchema,
  })
  .passthrough();

// 14. blindCvAgent
const blindCvSchema = z
  .object({
    titular_profesional: nonEmptyString,
    resumen_merito: nonEmptyString,
    experiencia: stringArray.default([]),
    habilidades: stringArray.default([]),
    educacion: stringArray.default([]),
    logros: stringArray.default([]),
    tipoVisual: visualTypeSchema,
  })
  .passthrough();

// 15. chartAgent (intención de métrica seleccionada del catálogo cerrado)
const chartAgentSchema = z
  .object({
    metrica: nonEmptyString,
    parametros: z
      .object({
        dias: z.number().int().min(1).max(365).nullable().optional(),
        idVacante: z.number().int().positive().nullable().optional(),
      })
      .passthrough()
      .optional(),
    tipoGrafica: z.enum(['bar', 'line', 'pie']),
    titulo: nonEmptyString,
    tipoVisual: visualTypeSchema,
  })
  .passthrough();

const AGENT_RESULT_SCHEMAS = {
  cvAnalyzerAgent: cvAnalyzerSchema,
  jobWriterAgent: jobWriterSchema,
  candidateComparatorAgent: candidateComparatorSchema,
  techTestGeneratorAgent: techTestGeneratorSchema,
  careerCoachAgent: careerCoachSchema,
  interviewSimulatorAgent: interviewSimulatorSchema,
  analyticsReporterAgent: analyticsReporterSchema,
  complianceAuditorAgent: complianceAuditorSchema,
  documentVisionAgent: documentVisionSchema,
  mediaBannerAgent: mediaBannerSchema,
  adminCopilotAgent: adminCopilotSchema,
  aiActivityReporterAgent: aiActivityReporterSchema,
  documentAgent: documentAgentSchema,
  blindCvAgent: blindCvSchema,
  chartAgent: chartAgentSchema,
};

const getAgentSchema = (agentName) => AGENT_RESULT_SCHEMAS[agentName] || null;

const formatZodIssues = (zodError) => {
  if (!zodError || !Array.isArray(zodError.issues)) {
    return ['La salida no cumple el contrato esperado.'];
  }
  return zodError.issues.map((issue) => {
    const pathLabel = issue.path && issue.path.length > 0 ? issue.path.join('.') : 'raiz';
    return `${pathLabel}: ${issue.message}`;
  });
};

/**
 * Valida la salida estructurada de un agente contra su esquema Zod.
 * Devuelve `{ ok: true, data }` o `{ ok: false, errors }`.
 */
const validateAgentResult = (agentName, payload, customSchema = null) => {
  const schema = customSchema || getAgentSchema(agentName);
  if (!schema) {
    return { ok: true, data: payload };
  }

  const parsed = schema.safeParse(payload);
  if (parsed.success) {
    return { ok: true, data: parsed.data };
  }

  return {
    ok: false,
    errors: formatZodIssues(parsed.error),
  };
};

module.exports = {
  VISUAL_TYPES,
  AGENT_RESULT_SCHEMAS,
  getAgentSchema,
  validateAgentResult,
  formatZodIssues,
};
