# Documentación Técnica Consolidada — NexaFlow Costa Rica

**Versión auditada:** Diciembre 2026 (rama `kendall`)  
**Cifras exactas verificadas en código fuente:**
- **15 Agentes de Inteligencia Artificial** en `backend/src/services/agents/` (con enrutador multi-proveedor `aiClient.js` y failover automático entre Google Gemini, OpenRouter y Groq).
- **19 Tablas relacionales en 3FN** en `backend/database/schema.sql` (MySQL 8.0+, `InnoDB`, `utf8mb4_unicode_ci`).
- **27 Suites de pruebas unitarias Jest (138 pruebas unitarias)** ejecutables con `cd backend && npm test`.
- **3 Workflows exportados en n8n** (`n8n-workflows/WF-01..WF-03.json`) con verificación *fail-closed*.

---

## 1. Arquitectura de Seguridad y Aislamiento Multi-Tenant (`id_empresa`)

### 1.1 Autenticación, Anti-Enumeración, Cookies y TLS MySQL
- **Login endurecido (`authService.login`):** valida siempre las credenciales con `bcrypt.compare` **antes** de verificar estado de cuenta o acceso al portal. Si el correo no existe, ejecuta `bcrypt.compare` contra un hash ficticio constante generado al arrancar el módulo y responde `401 INVALID_CREDENTIALS` (`"Credenciales inválidas."`), igual que ante contraseña errónea. Solo con contraseña válida evalúa cuenta inactiva (`403 ACCOUNT_INACTIVE`) o portal no permitido (`403 PORTAL_ROLE_MISMATCH` con mensaje genérico `"Esta cuenta no tiene acceso a este portal."`, sin revelar roles). El modo `'auto'` mantiene la detección automática.
- **Cookie `httpOnly` + CSRF + Bearer:** `authController.js` emite el JWT en cookie `nexaflow_token` con `httpOnly: true`, `sameSite` controlado por `COOKIE_SAMESITE` (`'lax'` por defecto también en producción; si vale `'none'` fuerza `secure: true`) y `secure: true` en producción. `csrfOriginMiddleware.js` valida `Origin`/`Referer` contra `CORS_ORIGIN` y `RENDER_EXTERNAL_URL` en mutaciones con cookie. `authMiddleware.js` revalida en MySQL en cada petición: firma JWT, no revocación en `tokens_revocados`, estado `activo`, rol actual y `idEmpresa` (`usuarios.id_empresa`).
- **TLS estricto hacia MySQL (`db.js` / `render.yaml`):** con `DB_SSL=true` y `DB_SSL_CA` definido, Node.js valida la cadena TLS contra el certificado CA del proveedor (`rejectUnauthorized: true`). Sin `DB_SSL_CA`, respeta `DB_SSL_REJECT_UNAUTHORIZED` (`"true"` en `render.yaml`; `"false"` únicamente para desarrollo local).
- **Protección de endpoints:** `helmet`, CORS restringido, `authLimiter` (10 req / 15 min en login/registro/recuperación), `aiLimiter` (20 req / 10 min en `/api/ai/*`), validación `express-validator` (incluyendo `param().isInt({ min: 1 })`) y respuesta `404` real en rutas desconocidas.
- **Carga segura de CVs y privacidad Ley N.º 8968:** `uploadCvMiddleware.js` aplica una única validación estricta (MIME `application/pdf` + extensión `.pdf` + firma mágica `%PDF-`, máx. 5 MB, `400 INVALID_CV_FORMAT`, UUID sin nombre original en disco y borrado inmediato si la firma falla) tanto en disco como en memoria. Todo texto de CV pasa por `prepareCvForModel` (`backend/src/utils/maskPii.js`) que enmascara correo, teléfono, cédula, direcciones, URLs/redes y nombre, sin guardar el contenido del CV en logs ni en `bitacora_agentes_ia` (`promptResumenSeguro`). Además, `requireLey8968Consent` exige consentimiento vigente (`consentimiento_registro`) y audita el evento en `auditoria_legal` sin almacenar contenido del CV.

### 1.2 Aislamiento Multi-Tenant por `id_empresa` (`requireStaffCompany`)
Centralizado en `backend/src/utils/tenantScope.js` (`requireStaffCompany(req, { allowGlobalAdmin })`):
- **Módulo ATS (`atsController.js` / `atsModel.js`):** todas las lecturas y mutaciones de staff (`vacantes`, `candidatos`, `postulaciones`, `downloadCandidateCv`, `entrevistas`, `evaluaciones`, `mensajes`, `auditoria_legal`, `usuarios`) filtran estrictamente por `id_empresa` del usuario autenticado.
- **Análisis IA de postulaciones (`POST /api/ai/analizar-candidato/:id_postulacion`):** valida `INNER JOIN vacantes v ... WHERE p.id_postulacion = ? AND v.id_empresa = ?`; si un reclutador intenta analizar o modificar una postulación de otra empresa, responde **`403 Forbidden`** (`FORBIDDEN_COMPANY_APPLICATION`).
- **Reportes y Bitácora IA (`GET /api/reportes/exportar-csv`, `GET /api/reportes/ia-monitor`, `GET /api/ai/reporte-ia-publicaciones`, `GET /api/ai/audit-logs`):** los reclutadores ven únicamente vacantes, postulaciones y ejecuciones de `bitacora_agentes_ia` asociadas a usuarios de su propia `id_empresa`; únicamente un `admin` global (sin restricción de empresa) accede al consolidado global.
- **Base de Conocimiento RAG (`documentos_rag` / `driveRagService.js`):** la columna `id_empresa INT NULL` distingue documentos globales de plataforma (`NULL`) de manuales privados de una empresa (`id_empresa` numérico). Al consultar contexto (`buscarContextoRAG`), se aplica `WHERE (id_empresa = ? OR id_empresa IS NULL)` (o `id_empresa IS NULL` sin empresa), garantizando que ninguna empresa lea documentos privados de otra.

### 1.3 Alcance Global del Copiloto Admin (`adminCopilotAgent`)
- **`adminCopilotAgent.js` (`POST /api/ai/admin-chat`)** tiene **alcance global de plataforma SaaS** para supervisar métricas consolidadas de toda la operación (usuarios activos por rol, vacantes globales, embudo, tipo de cambio BCCR, últimos 5 eventos de `auditoria_legal`, `bitacora_agentes_ia` y `documentos_rag`).
- Está protegido **estrictamente** con `authMiddleware` + `roleMiddleware('admin')` en backend y el widget flotante `AdminChatbotWidget.tsx` solo se renderiza cuando `user.rol === 'admin'`.

---

## 2. Inventario Exacto de los 15 Agentes de IA (`backend/src/services/agents/`)

| # | Archivo de Agente | Endpoint(s) | Roles | Proveedor pref. | Propósito y Trazabilidad |
|---:|---|---|---|---|---|
| 1 | `cvAnalyzerAgent.js` | `POST /api/ai/cv-analyzer`, `POST /api/ai/analizar-candidato/:id_postulacion` | `candidato`, `reclutador`, `admin` | `gemini` | Compatibilidad CV vs. vacante (`0–100`) con `maskPii` y aislamiento multi-tenant. |
| 2 | `jobWriterAgent.js` | `POST /api/ai/redactar-vacante`, `POST /api/ai/job-writer` | `reclutador`, `admin` | `gemini` | Redacción robusta en JSON (CR) encadenada automáticamente con `complianceAuditorAgent`. |
| 3 | `candidateComparatorAgent.js` | `POST /api/ai/candidate-comparator` | `reclutador`, `admin` | `groq` | Compara hasta 3 candidatos y emite ranking comparativo. |
| 4 | `techTestGeneratorAgent.js` | `POST /api/ai/tech-test-generator` | `reclutador`, `admin` | `openrouter` | Genera pruebas técnicas JSON calificables en servidor. |
| 5 | `careerCoachAgent.js` | `POST /api/ai/career-coach` | `candidato`, `admin` | `gemini` | Plan de carrera y mejoras de CV para candidatos. |
| 6 | `interviewSimulatorAgent.js` | `POST /api/ai/simular-entrevista`, `POST /api/ai/interview-simulator` | `candidato`, `reclutador`, `admin` | `groq` | Entrevistas texto/voz (Web Speech API) con **RAG (`documentos_rag`) + memoria persistente (`historial_entrevistas_ia`)**. |
| 7 | `analyticsReporterAgent.js` | `POST /api/ai/analytics-reporter` | `reclutador`, `admin` | `openrouter` | Narrativa ejecutiva del embudo de selección. |
| 8 | `complianceAuditorAgent.js` | `POST /api/ai/compliance-auditor` *(y cadena `/redactar-vacante`)* | `reclutador`, `admin` | `openrouter` | Auditoría Ley N.º 8968 y Código de Trabajo CR (cero sesgos). |
| 9 | `documentVisionAgent.js` | `POST /api/ai/escanear-documento` | `reclutador`, `admin` | `gemini` (visión) | OCR multimodal de cédulas/constancias encadenado con Hacienda CR. |
| 10 | `mediaBannerAgent.js` | `POST /api/ai/generar-banner` | `reclutador`, `admin` | `groq` | Copy + banner gráfico `1200×628 px` descargable en PNG con Libro de Marca. |
| 11 | `adminCopilotAgent.js` | `POST /api/ai/admin-chat` | **`admin` (global SaaS)** | `gemini` | Copiloto Ejecutivo con snapshot en vivo de MySQL + RAG. |
| 12 | `aiActivityReporterAgent.js` | `GET /api/ai/reporte-ia-publicaciones` | `reclutador`, `admin` | `openrouter` | Informe ejecutivo de gobernanza IA (`bitacora_agentes_ia`) y publicaciones. |
| 13 | `documentAgent.js` | `POST /api/agents/generar-documento` | `reclutador`, `admin` | `gemini` | Genera borradores PDF en memoria (`oferta`, `rechazo`, `bienvenida`) con datos factuales de MySQL y marca de borrador. |
| 14 | `blindCvAgent.js` | `POST /api/agents/cv-ciego/:idPostulacion` | `reclutador`, `admin` | `gemini` | Anonimiza CVs en 2 capas (`Candidato #<id>`) con bloqueo `422` ante fuga PII y auditoría `auditoria_legal`. |
| 15 | `chartAgent.js` | `POST /api/agents/graficos` | `reclutador`, `admin` | `gemini` | Convierte preguntas en lenguaje natural en gráficas (`bar`/`line`/`pie`) usando catálogo cerrado parametrizado `chartMetrics.js` (sin SQL generado por IA). |

---

## 3. Diccionario de Datos Exacto — 19 Tablas en 3FN (`backend/database/schema.sql`)

| # | Tabla | Propósito | Relación / Clave clave |
|---:|---|---|---|
| 1 | `roles` | Catálogo RBAC (`candidato`, `reclutador`, `admin`). | `PK id_rol`, `UNIQUE(nombre)` |
| 2 | `usuarios` | Cuentas bcrypt, estado y pertenencia multi-tenant (`id_empresa`). | `PK id_usuario`, `FK id_rol`, `FK id_empresa` |
| 3 | `candidatos` | Perfil profesional 1:1 del candidato y ruta de CV PDF. | `PK id_candidato`, `FK UNIQUE id_usuario` |
| 4 | `empresas` | Empresas contratantes y validación tributaria Hacienda CR. | `PK id_empresa`, `UNIQUE(cedula_juridica)` |
| 5 | `vacantes` | Ofertas laborales con salario CRC/USD, modalidad y estado. | `PK id_vacante`, `FK id_empresa` |
| 6 | `postulaciones` | Postulaciones, etapa Kanban, `puntaje_ia` y `notas_reclutador`. | `PK id_postulacion`, `FK id_vacante`, `FK id_candidato` |
| 7 | `vacantes_guardadas` | Favoritos de vacantes del candidato. | `PK id_guardada`, `FK id_candidato`, `FK id_vacante` |
| 8 | `entrevistas` | Agenda de entrevistas virtuales/presenciales. | `PK id_entrevista`, `FK id_postulacion` |
| 9 | `evaluaciones` | Evaluaciones técnicas por empresa (`id_empresa`) con `preguntas_json`. | `PK id_evaluacion`, `FK id_empresa` |
| 10 | `resultados_evaluaciones` | Calificaciones calculadas en servidor (sin sobrescritura). | `PK id_resultado`, `UNIQUE(id_evaluacion, id_candidato)` |
| 11 | `mensajes` | Mensajería validada entre candidato y reclutador de la empresa dueña. | `PK id_mensaje`, `FK id_emisor`, `FK id_receptor`, `FK id_postulacion` |
| 12 | `auditoria_legal` | Bitácora inmutable de consentimientos y derechos ARCO (Ley N.º 8968). | `PK id_registro`, `FK id_usuario` |
| 13 | `bitacora_agentes_ia` | Trazabilidad de ejecuciones de los 15 agentes IA y failover. | `PK id_log`, `FK id_usuario` |
| 14 | `tipo_cambio_bccr` | Caché histórica resiliente del tipo de cambio USD/CRC. | `PK id_registro` |
| 15 | `tokens_revocados` | Revocación real de JWT (`jti`) al cerrar sesión. | `PK jti`, `FK id_usuario` |
| 16 | `tokens_recuperacion` | Tokens SHA-256 de un solo uso para recuperación SMTP. | `PK id_token`, `FK id_usuario`, `UNIQUE(token_hash)` |
| 17 | `documentos_rag` | Chunks (~600 chars) sincronizados desde Google Drive con `id_empresa INT NULL` (`NULL` = global, numérico = privado de empresa) e índice `FULLTEXT(contenido, nombre_documento)`. | `PK id_fragmento`, `FK id_empresa -> empresas`, `INDEX(drive_file_id, categoria)` |
| 18 | `historial_entrevistas_ia` | Memoria persistente de turnos (`user`/`assistant`) del Simulador de Entrevistas por candidato y vacante. | `PK id_mensaje`, `FK id_usuario -> usuarios ON DELETE CASCADE` |
| 19 | `reportes_vacantes_postulaciones` | Snapshots diarios (24 h, retención de 30 cortes por alcance) de vacantes disponibles y postulaciones para el dashboard Admin (`id_empresa NULL` = global). | `PK id`, `UNIQUE(alcance_clave, fecha_corte)`, `FK id_empresa -> empresas ON DELETE CASCADE` |

---

## 4. Reporte Diario Automático de Vacantes y Postulaciones (Admin — 24 h)
- **Consultas SQL parametrizadas sin IA:** `reportModel.getVacanciesApplicationsSnapshot(idEmpresa)` calcula KPIs, distribución de las 4 etapas (incluyendo `0`), Top 10 vacantes disponibles (`estado = 'Activa'`) y serie continua de 30 días.
- **Actualización dual cada 24 horas (`adminVacanciesReportService.js`):**
  1. **Cron diario (`node-cron`):** corre a las `00:05` (`America/Costa_Rica`) generando el corte global y por cada empresa, con candado anti-concurrencia (`GET_LOCK` + memoria) e inserción idempotente (`ON DUPLICATE KEY UPDATE`).
  2. **Regeneración de respaldo en lectura:** `GET /api/reportes/vacantes-postulaciones` regenera automáticamente si el último corte superó 24 h o no existe; si falla, devuelve el último reporte guardado con el aviso `datos de <fecha>`.
- **Actualización manual controlada:** `POST /api/reportes/vacantes-postulaciones/actualizar` (solo rol `admin`) limitado a **1 vez cada 10 minutos por usuario** (`429 Too Many Requests`).
- **Integración opcional con n8n (documentada, inactiva):** puede dispararse desde WF-03 (`daily_sync`) exponiendo un webhook protegido con `x-nexaflow-webhook-secret` que invoque `runDailyReportJob()`.
