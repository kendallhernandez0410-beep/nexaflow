# Documentación Técnica: 10 Agentes de IA y APIs Externas — NexaFlow Costa Rica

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

## 2. Catálogo de los 10 Agentes de IA

| # | Agente (`backend/src/services/agents/`) | Endpoint | Roles permitidos | Proveedor preferido | Entrada principal | Salida esperada (JSON) | Pantalla Frontend |
|---:|---|---|---|---|---|---|---|
| 1 | `cvAnalyzerAgent.js` | `POST /api/ai/cv-analyzer` | `candidato`, `reclutador`, `admin` | `gemini` | Texto del CV + requisitos de vacante | `puntaje_ia` (0-100), fortalezas, brechas y recomendación | `/panel/candidatos`, `/vacantes` |
| 2 | `vacancyWriterAgent.js` | `POST /api/ai/vacancy-writer` | `reclutador`, `admin` | `openrouter` | Puesto, área, modalidad, seniority, salario | Descripción inclusiva, responsabilidades, requisitos y beneficios | `/panel/vacantes` |
| 3 | `candidateComparatorAgent.js` | `POST /api/ai/candidate-comparator` | `reclutador`, `admin` | `groq` | Vacante + lista de candidatos | Ranking comparativo, tabla de pros/contras y top recomendado | `/panel/candidatos` |
| 4 | `evaluationGeneratorAgent.js` | `POST /api/ai/evaluation-generator` | `reclutador`, `admin` | `openrouter` | Puesto, habilidades y nivel | Preguntas técnicas de opción múltiple con rúbrica y respuesta correcta | `/panel/evaluaciones` |
| 5 | `careerCoachAgent.js` | `POST /api/ai/career-coach` | `candidato`, `admin` | `gemini` | Perfil/CV y meta profesional | Plan de carrera, rutas de aprendizaje y mejoras de CV | `/coach-ia` |
| 6 | `interviewSimulatorAgent.js` | `POST /api/ai/interview-simulator` | `candidato`, `admin` | `groq` | Puesto, historial de turno y respuesta (texto o voz Web Speech API) | Pregunta siguiente, feedback inmediato y puntaje parcial | `/simulador-entrevista` |
| 7 | `executiveReportAgent.js` | `POST /api/ai/executive-report` | `reclutador`, `admin` | `openrouter` | Métricas de embudo Kanban y vacantes | Resumen ejecutivo, cuellos de botella y acciones recomendadas | `/panel/reportes` |
| 8 | `legalComplianceAgent.js` | `POST /api/ai/legal-compliance` | `reclutador`, `admin` | `gemini` | Texto de vacante o comunicación | Nivel de riesgo Ley N.º 8968 / no discriminación y texto corregido | `/panel/auditoria-legal` |
| 9 | `documentVisionAgent.js` *(Multimodal)* | `POST /api/ai/escanear-documento` | `reclutador`, `admin` | `gemini` (visión) | Imagen JPG/PNG/WebP ≤ 5 MB (cédula o constancia Hacienda) | `{ cedula, nombre }` encadenado automáticamente con API Hacienda CR | `/panel/finanzas` |
| 10 | `mediaBannerAgent.js` *(Multimodal)* | `POST /api/ai/generar-banner` | `reclutador`, `admin` | `groq` | `{ titulo, modalidad, ubicacion, area, salario }` | Copy publicitario (headline + 3 bullets) + composición gráfica SVG/PNG 1200×628 | `/panel/vacantes` |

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
