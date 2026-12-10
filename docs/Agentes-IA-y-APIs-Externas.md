# Documentación Técnica: 15 Agentes de IA, RAG y APIs Externas — NexaFlow Costa Rica

## 1. Arquitectura de Inteligencia Artificial (Failover Multi-Proveedor)

Todos los agentes viven en `backend/src/services/agents/` y se ejecutan a través del cliente centralizado `backend/src/services/aiClient.js` (`runAgent`), con:
- **3 proveedores gratuitos con respaldo automático (HTTP 429 / timeout 12 s):**
  1. **Google AI Studio (`gemini`)**: `gemma-4-31b-it` (texto) y `gemini-2.0-flash` (visión).
  2. **OpenRouter (`openrouter`)**: `openrouter/free` (texto) y `google/gemini-2.0-flash-001` (visión).
  3. **Groq Cloud (`groq`)**: `llama-3.3-70b-versatile` (texto).
- **Protección de datos personales (Ley N.º 8968):** la función `maskPii()` redacta correos electrónicos (`[EMAIL_REDACTADO]`), cédulas costarricenses (`[CEDULA_REDACTADA]`) y números telefónicos (`[TELEFONO_REDACTADO]`) antes de enviar prompts de texto a proveedores externos.
- **Trazabilidad:** cada ejecución se guarda automáticamente en MySQL (`bitacora_agentes_ia`) con `id_usuario`, `nombre_agente`, `modelo_usado` (`proveedor:modelo`) y resumen de entrada/salida.
- **Control de acceso:** todos los endpoints en `/api/ai/*` exigen `authMiddleware` (JWT válido + no revocado + usuario activo) + `roleMiddleware(...)` + `aiLimiter` (20 req / 10 min).

---

## 2. Catálogo de los 15 Agentes de IA

| # | Agente (`backend/src/services/agents/`) | Endpoint | Roles permitidos | Proveedor preferido | Entrada principal | Salida esperada | Pantalla Frontend |
|---:|---|---|---|---|---|---|---|
| 1 | `cvAnalyzerAgent.js` | `POST /api/ai/cv-analyzer`, `/analizar-candidato/:id_postulacion` | `candidato`, `reclutador`, `admin` | `gemini` | Texto del CV + requisitos (aislado por `id_empresa`) | `puntaje_ia` (0-100), fortalezas y recomendación | `/panel/candidatos`, `/vacantes` |
| 2 | `jobWriterAgent.js` | `POST /api/ai/redactar-vacante`, `/job-writer` | `reclutador`, `admin` | `gemini` | Puesto, modalidad, ubicación, requisitos (encadenado con `complianceAuditorAgent`) | Oferta estructurada CR + dictamen de auditoría Ley 8968 | `/panel/vacantes` |
| 3 | `candidateComparatorAgent.js` | `POST /api/ai/candidate-comparator` | `reclutador`, `admin` | `groq` | Vacante + hasta 3 candidatos | Ranking comparativo y top recomendado | `/panel/candidatos` |
| 4 | `techTestGeneratorAgent.js` | `POST /api/ai/tech-test-generator` | `reclutador`, `admin` | `openrouter` | Puesto, nivel y tecnologías | Preguntas técnicas JSON con respuesta correcta | `/panel/evaluaciones` |
| 5 | `careerCoachAgent.js` | `POST /api/ai/career-coach` | `candidato`, `admin` | `gemini` | Perfil/CV y meta profesional | Plan de carrera y mejoras de CV | `/ayuda` |
| 6 | `interviewSimulatorAgent.js` | `POST /api/ai/simular-entrevista`, `/interview-simulator` | `candidato`, `reclutador`, `admin` | `groq` | Puesto + respuesta texto/voz + **RAG (`documentos_rag`) + memoria (`historial_entrevistas_ia`)** | Retroalimentación, puntaje, siguiente pregunta y fuentes RAG | `/ayuda` |
| 7 | `analyticsReporterAgent.js` | `POST /api/ai/analytics-reporter` | `reclutador`, `admin` | `openrouter` | Métricas de embudo Kanban | Resumen ejecutivo y recomendaciones | `/panel/reportes` |
| 8 | `complianceAuditorAgent.js` | `POST /api/ai/compliance-auditor` | `reclutador`, `admin` | `openrouter` | Texto de vacante o comunicación | Nivel de riesgo Ley N.º 8968 / no discriminación | `/panel/vacantes`, `/panel/legal` |
| 9 | `documentVisionAgent.js` *(Multimodal)* | `POST /api/ai/escanear-documento` | `reclutador`, `admin` | `gemini` (visión) | Imagen JPG/PNG/WebP ≤ 5 MB (cédula/constancia) | `{ cedula, nombre }` encadenado con Hacienda CR | `/panel/finanzas` |
| 10 | `mediaBannerAgent.js` *(Multimodal)* | `POST /api/ai/generar-banner` | `reclutador`, `admin` | `groq` | `{ titulo, modalidad, ubicacion, area, salario }` | Copy publicitario + banner SVG/PNG `1200×628` | `/panel/vacantes` |
| 11 | `adminCopilotAgent.js` *(Global SaaS)* | `POST /api/ai/admin-chat` | **`admin` (exclusivo)** | `gemini` | `{ mensaje, historial }` + snapshot global MySQL + RAG | Respuesta ejecutiva con métricas reales y fuentes | Widget flotante `/panel/*` |
| 12 | `aiActivityReporterAgent.js` | `GET /api/ai/reporte-ia-publicaciones` | `reclutador`, `admin` | `openrouter` | Métricas de `bitacora_agentes_ia`, `vacantes` y `postulaciones` (aislado por `id_empresa` para reclutador) | Informe ejecutivo de gobernanza IA y publicaciones | `/panel/reportes` |
| 13 | `documentAgent.js` *(PDF Borrador)* | `POST /api/agents/generar-documento` | `reclutador`, `admin` | `gemini` | `{ idPostulacion, tipo: 'oferta'\|'rechazo'\|'bienvenida', condiciones }` + datos factuales de MySQL (aislado por `id_empresa`) | Descarga directa de PDF en memoria con marca `BORRADOR — requiere revisión del reclutador` | `/panel/candidatos`, `/panel/embudo` |
| 14 | `blindCvAgent.js` *(CV Ciego — Ley 8968)* | `POST /api/agents/cv-ciego/:idPostulacion` | `reclutador`, `admin` | `gemini` | CV PDF/resumen de la postulación (aislado por `id_empresa`, anonimización en 2 capas + verificación `422` anti-fuga PII) | Vista en pantalla y PDF en memoria como `Candidato #<id>` + registro en `auditoria_legal` (sin contenido) | `/panel/candidatos` |
| 15 | `chartAgent.js` *(Gráficas NLQ Seguras)* | `POST /api/agents/graficos` | `reclutador`, `admin` | `gemini` | `{ pregunta }` (máx. 300 chars); la IA solo elige métrica/parámetros del catálogo cerrado `chartMetrics.js` (cero SQL generado por IA) | `{ titulo, tipoGrafica, etiquetas, series, resumen }` con exportación PNG/CSV | `/panel/asistente` |

---

## 3. Integraciones con APIs Externas Reales (Costa Rica)

### 3.1 Banco Central de Costa Rica (BCCR)
- **Servicio:** `backend/src/services/externalApisService.js` (`getBccrExchangeRate`)
- **Endpoint backend:** `GET /api/external/bccr/exchange-rate` (autenticado)
- **Indicadores:** `317` (Compra USD/CRC) y `318` (Venta USD/CRC) vía servicio XML oficial del BCCR.
- **Resiliencia:** timeout de 10 s + caché histórica en MySQL (`tipo_cambio_bccr`, fuente `cache_db`) + respaldo configurable en `.env`.
- **Visualización:** `/panel/finanzas` y calculadora salarial CRC ↔ USD en vacantes.

### 3.2 Ministerio de Hacienda de Costa Rica (4 Endpoints Públicos)
- **Servicio:** `backend/src/services/haciendaService.js`
- **Endpoints backend:**
  1. `GET /api/hacienda/contribuyente/:cedula` — Estado tributario (moroso, omiso, régimen, actividades económicas).
  2. `GET /api/hacienda/cabys?q=...` — Búsqueda en catálogo oficial CABYS.
  3. `GET /api/hacienda/exoneracion/:autorizacion` — Verificación de exoneraciones vigentes.
  4. `GET /api/hacienda/tipo-cambio` — Tipo de cambio de referencia publicado por Hacienda.
- **Visualización:** `/panel/finanzas` (incluye validación automática tras escanear constancia con `documentVisionAgent.js`).
