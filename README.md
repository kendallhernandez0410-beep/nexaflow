# NexaFlow Costa Rica

> **"Conectamos talento, impulsamos futuro."**

Plataforma SaaS integral de reclutamiento y gestión de talento (ATS) diseñada para el mercado laboral costarricense. Combina arquitectura por capas en **Node.js + Express**, interfaz moderna en **React + TypeScript + Tailwind CSS**, base de datos normalizada en **MySQL 8.0 (19 tablas en 3FN)**, aislamiento **multi-tenant por empresa (`id_empresa` / `requireStaffCompany`)**, control de acceso basado en roles (**RBAC**), **15 agentes de Inteligencia Artificial** (incluyendo RAG Google Drive → MySQL, voz, visión documental, banners 1200×628, Copiloto Ejecutivo Admin, generador de documentos PDF RR.HH., CV Ciego anonimizado y generador seguro de gráficas analíticas), integraciones en vivo con el **Banco Central de Costa Rica (BCCR)** y el **Ministerio de Hacienda**, automatizaciones con **n8n**, correo SMTP transaccional y gobernanza de datos personales bajo la **Ley N.º 8968 de Costa Rica**.

---

## Arquitectura y Stack Tecnológico

| Capa | Tecnologías y Estándares |
|---|---|
| **Frontend** | React 18, TypeScript, Vite, Tailwind CSS (Libro de Marca: `#1E1B4B`, `#4338CA`, `#818CF8`, `#EEF2FF`, `#0F172A`), React Router v6, Context API, Axios con interceptores JWT, Lucide Icons |
| **Backend** | Node.js, Express (arquitectura por capas: `config`, `models`, `middlewares`, `services`, `controllers`, `routes`), `pdf-parse` + `multer` (lectura real de CVs en PDF) |
| **Base de Datos** | MySQL 8.0+ (`mysql2/promise`, motor `InnoDB`, `utf8mb4_unicode_ci`), esquema normalizado en Tercera Forma Normal (3FN) con **19 tablas** (incluyendo `documentos_rag` con `id_empresa` + índice `FULLTEXT`, `historial_entrevistas_ia` y `reportes_vacantes_postulaciones`) |
| **Seguridad y Multi-Tenant** | JWT en cookie `httpOnly` + revocación real (`tokens_revocados`), revalidación viva de rol/`idEmpresa`, aislamiento multi-tenant por `id_empresa` (`requireStaffCompany`) en ATS/IA/Reportes/RAG, `bcrypt` (12 rondas), recuperación SMTP SHA-256, `helmet`, `rate-limit`, `maskPii`, Ley N.º 8968 y Derechos ARCO |
| **Inteligencia Artificial** | OpenAI SDK con failover automático entre **Google AI Studio (Gemini/Gemma)**, **OpenRouter** y **Groq Cloud**, **15 agentes especializados** (14 de dominio ATS/RAG/PDF/CV Ciego/Gráficas + `adminCopilotAgent` de alcance global exclusivo `admin`) con trazabilidad en `bitacora_agentes_ia` |
| **Integraciones y Automatización** | API Web Service BCCR (compra/venta CRC/USD con caché resiliente en MySQL `cache_db`), API Pública Ministerio de Hacienda CR, sincronización RAG desde Google Drive, 3 workflows exportados en **n8n** (*fail-closed*) |
| **Pruebas Unitarias** | Jest + Supertest (**27 suites, 138 pruebas unitarias automatizadas**) |

---

## Estructura del Repositorio

```text
Nexaflow/
├── README.md
├── .gitignore
├── backend/
│   ├── .env.example
│   ├── jest.config.js
│   ├── package.json
│   ├── database/
│   │   ├── schema.sql                # Esquema relacional MySQL 8.0+ (19 tablas en 3FN)
│   │   ├── seed.sql                  # Datos iniciales de Costa Rica con hash bcrypt real
│   │   ├── seedUsers.js              # Rotación segura de claves semilla vía SEED_DEFAULT_PASSWORD
│   │   └── migrateRag.js             # Migración idempotente para documentos_rag e historial_entrevistas_ia
│   ├── uploads/
│   │   └── cv/                       # CVs en PDF de prueba y cargas de postulantes
│   ├── src/
│   │   ├── app.js                    # Configuración Express, Helmet, CORS, rutas y errores
│   │   ├── server.js                 # Arranque del servidor HTTP y cierre ordenado
│   │   ├── config/                   # Conexión MySQL (db.js) y variables de entorno (env.js)
│   │   ├── models/                   # Consultas SQL parametrizadas (usuarios, reportes, IA, legal)
│   │   ├── middlewares/              # JWT, RBAC, validación, rateLimit, uploadCv y errorHandler
│   │   ├── services/                 # Auth/ARCO, BCCR/Hacienda/n8n, driveRagService y los 15 Agentes de IA
│   │   ├── controllers/              # Controladores HTTP desacoplados (incluyendo ragController)
│   │   └── routes/                   # Rutas /api/* (/auth, /ai, /agents, /postulaciones, /reportes, /external, /webhooks)
│   └── tests/                        # Pruebas unitarias Jest (27 suites, 138 pruebas)
├── frontend/
│   ├── .env.example
│   ├── index.html
│   ├── tailwind.config.js            # Paleta institucional NexaFlow y tipografía Inter/Segoe UI
│   ├── vite.config.ts
│   ├── public/                       # Logos transparentes adaptativos (claro y oscuro)
│   └── src/
│       ├── api/                      # Cliente Axios con interceptor Bearer JWT y auto-logout 401
│       ├── context/                  # AuthContext, ToastContext y AppDataContext
│       ├── data/                     # Textos legales oficiales Ley N.º 8968 (legalTexts.ts)
│       ├── components/               # ProtectedRoute, BrandLogo, KpiCard y legal/LegalModal.tsx
│       ├── layouts/                  # CandidateLayout y RecruiterLayout (sidebar #1E1B4B móvil)
│       └── pages/                    # auth/ (3 vistas), candidate/ (10 vistas), recruiter/ (11 vistas)
├── n8n-workflows/
│   ├── README.md                     # Documentación de los 3 flujos según rúbrica
│   ├── WF-01-procesamiento-cv-ia.json
│   ├── WF-02-notificaciones-kanban.json
│   └── WF-03-bccr-y-auditoria-ley8968.json
└── docs/                             # Documentación formal del proyecto FWD Costa Rica
    ├── DOCUMENTACION_TECNICA.md      # Referencia consolidada: 15 agentes IA, 19 tablas 3FN, multi-tenant y RAG
    ├── Anteproyecto-y-Cronograma.md  # Portada, objetivos, RF, RNF, HU, pantallas y cronograma
    ├── Anteproyecto-NexaFlow-CR.pdf  # Anteproyecto formateado en PDF listo para entrega
    ├── DER-y-Diccionario-de-Datos.md # Diagrama ER (Mermaid) y diccionario de las 19 tablas 3FN
    ├── Agentes-IA-y-APIs-Externas.md # Ficha técnica de los 15 agentes IA, RAG, BCCR y Hacienda CR
    ├── Libro-de-Marca-NexaFlow.md    # Concepto, logos, paleta HEX/RGB/CMYK, tipografía y usos
    └── mockups/                      # 10 capturas reales (escritorio/móvil) + NexaFlow-Capturas-Sistema.pdf
```

---

## Guía de Instalación y Ejecución Paso a Paso

### Requisitos previos
- **Node.js** v18 o superior (`node -v`)
- **MySQL Server** 8.0+ en ejecución local
- **n8n** (opcional, para ejecutar los 3 workflows de automatización)

### Paso 1: Configuración de la Base de Datos MySQL
Crea la base de datos `nexaflow` y ejecuta el esquema normalizado junto con los datos semilla:

```sql
CREATE DATABASE IF NOT EXISTS nexaflow CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
```

Desde terminal (o MySQL Workbench):

```bash
mysql -u root -p nexaflow < backend/database/schema.sql
mysql -u root -p nexaflow < backend/database/seed.sql
```

### Paso 2: Configuración y Arranque del Backend (Puerto `4000`)

```bash
cd backend
cp .env.example .env
# Edita .env con tus credenciales locales de MySQL, JWT_SECRET y OPENROUTER_API_KEY
npm install
npm run dev
```

La API quedará disponible en `http://localhost:4000/api` (verificación rápida: `GET http://localhost:4000/api/health`).

### Paso 3: Configuración y Arranque del Frontend (Puerto `5173`)

En una segunda terminal:

```bash
cd frontend
cp .env.example .env
npm install
npm run dev
```

Abre en tu navegador `http://localhost:5173/ingresar`.

### Paso 4: Importación de los 3 Workflows en n8n
1. Inicia tu instancia local o cloud de **n8n**.
2. Crea un flujo nuevo y selecciona **Menu (`...`) → Import from File**.
3. Importa en orden los archivos ubicados en `n8n-workflows/`:
   - `WF-01-procesamiento-cv-ia.json`
   - `WF-02-notificaciones-kanban.json`
   - `WF-03-bccr-y-auditoria-ley8968.json`
4. Configura las credenciales SMTP y variables de entorno en n8n (`OPENROUTER_API_KEY`, `BCCR_EMAIL`, `BCCR_TOKEN`, `N8N_WEBHOOK_SECRET`) y activa cada workflow. En `backend/.env`, configura `N8N_WEBHOOK_BASE_URL`, `N8N_WEBHOOK_SECRET`, `N8N_WEBHOOK_CV_PROCESSING` (`/nexaflow-nueva-postulacion`) y `N8N_WEBHOOK_KANBAN_UPDATE` (`/nexaflow-cambio-etapa`): **WF-01** y **WF-02** se disparan **automáticamente** (en modo *fire-and-forget*, timeout 5 s) al crear una postulación o cambiar su etapa en el Kanban. Consulta [n8n-workflows/README.md](./n8n-workflows/README.md) para el detalle de payloads y triggers.

---

## Variables de Entorno (`backend/.env.example`)

| Variable | Descripción |
|---|---|
| `PORT` | Puerto HTTP en el que escucha el servidor Express (por defecto `4000`). |
| `DB_HOST` | Host del servidor MySQL (ej. `localhost`). |
| `DB_PORT` | Puerto de conexión de MySQL (por defecto `3306`). |
| `DB_USER` | Usuario de la base de datos MySQL. |
| `DB_PASSWORD` | Contraseña del usuario de MySQL. |
| `DB_NAME` | Nombre de la base de datos (`nexaflow`). |
| `DB_SSL` | Activa TLS hacia MySQL (`true` en producción / nube, `false` en local). |
| `DB_SSL_REJECT_UNAUTHORIZED` | Valida el certificado TLS del servidor MySQL (`true` por defecto y obligatorio en producción; usar `false` **solo en desarrollo local**). |
| `DB_SSL_CA` | Certificado CA en formato PEM del proveedor MySQL (ej. Aiven `ca.pem`). Cuando está presente y `DB_SSL=true`, fuerza `rejectUnauthorized: true`. |
| `JWT_SECRET` | Clave secreta criptográfica para firmar y verificar tokens JWT. |
| `JWT_EXPIRES_IN` | Tiempo de expiración de la sesión JWT (ej. `8h`). |
| `COOKIE_SAMESITE` | Política `SameSite` de la cookie `nexaflow_token` (`lax` por defecto, también en producción para la URL unificada de Render; si se usa `none`, fuerza `secure: true`). |
| `GEMINI_API_KEY` | Llave gratuita de Google AI Studio (Gemma / Gemini Visión) para failover de IA. |
| `OPENROUTER_API_KEY` | Llave de API de OpenRouter (`openrouter/free`) para los 15 agentes de IA. |
| `GROQ_API_KEY` | Llave gratuita de Groq Cloud (`llama-3.3-70b-versatile`) para failover de IA. |
| `BCCR_TOKEN` | Token de suscripción para el Web Service de Indicadores Económicos del BCCR. |
| `BCCR_EMAIL` | Correo electrónico registrado ante el BCCR para consultas del tipo de cambio. |
| `N8N_WEBHOOK_BASE_URL` | URL base del servidor n8n para disparar webhooks salientes de automatización. |
| `N8N_WEBHOOK_SECRET` | Secreto obligatorio (*fail-closed*) para autenticar webhooks entrantes/salientes de n8n. |
| `SMTP_HOST` / `SMTP_PORT` | Host y puerto del servidor SMTP para recuperación de contraseña y avisos ARCO. |
| `SMTP_USER` / `SMTP_PASS` | Credenciales SMTP y remitente (`SMTP_FROM`) para correos transaccionales reales. |
| `FRONTEND_URL` | URL pública del frontend usada para construir enlaces de recuperación de contraseña. |

> Nunca subas archivos `.env` con credenciales reales al repositorio. Usa siempre `.env.example` como plantilla.

### Seguridad TLS de MySQL (`DB_SSL_CA`) y Cookies (`COOKIE_SAMESITE`)
- **Certificado CA en producción (Aiven MySQL + Render):**
  1. Ingresa a la consola de **Aiven** → selecciona tu servicio MySQL → pestaña **Overview** → sección **Connection information** → haz clic en **Download CA Certificate** (`ca.pem`).
  2. Copia el contenido completo del archivo (`-----BEGIN CERTIFICATE----- ... -----END CERTIFICATE-----`) y pégalo en la variable `DB_SSL_CA` en **Render → Environment** (se soportan saltos de línea reales o escapados `\n`).
  3. Mantén `DB_SSL=true` y `DB_SSL_REJECT_UNAUTHORIZED=true` en producción (`render.yaml` ya los configura así).
- **Solo desarrollo local:** si pruebas contra una instancia MySQL local con certificado autofirmado sin CA, puedes definir `DB_SSL_REJECT_UNAUTHORIZED=false` únicamente en tu `backend/.env` local (nunca en producción).
- **Cookies y CSRF en URL unificada:** `COOKIE_SAMESITE` usa `lax` por defecto incluso en producción (frontend y API comparten el mismo origen en Render). Si en algún despliegue separado se requiere `COOKIE_SAMESITE=none`, el servidor fuerza automáticamente `secure: true`. Además, `csrfOriginMiddleware` valida `Origin`/`Referer` contra `CORS_ORIGIN` y `RENDER_EXTERNAL_URL` en todas las mutaciones autenticadas por cookie.

---

## Ejecución de Pruebas Unitarias

Ejecuta la suite completa con un único comando:

```bash
cd backend && npm test
```

**Módulos cubiertos (27 suites — 138 pruebas unitarias):**
- `tests/authMiddleware.test.js`: token ausente/inválido/expirado/revocado (`401`), cookie `httpOnly`, cuenta suspendida (`403`) y revalidación viva de rol/`idEmpresa` en BD.
- `tests/csrfOriginMiddleware.test.js`: protección CSRF por validación de cabecera `Origin`/`Referer` para mutaciones con cookie `httpOnly`.
- `tests/roleMiddleware.test.js`: validación de permisos RBAC en servidor (`401` / `403` / acceso autorizado).
- `tests/validateMiddleware.test.js`: validación de inputs con `express-validator` y respuestas estructuradas `422`.
- `tests/authController.test.js`: registro con consentimiento obligatorio Ley N.º 8968, login dual por portal, exportación ARCO JSON y anonimización/eliminación de cuenta.
- `tests/authSecurityHardening.test.js`: anti-enumeración en login (`bcrypt.compare` con hash ficticio constante, verificación de contraseña antes de estado/portal sin revelar roles) y atributos de cookie en producción (`sameSite: 'lax'` por defecto, `secure: true`).
- `tests/tenantIsolation.test.js`: aislamiento multi-tenant por empresa (Empresa A vs. Empresa B en vacantes, candidatos, CV PDF, entrevistas y usuarios).
- `tests/aiReportsRagTenantIsolation.test.js`: aislamiento multi-tenant en `POST /api/ai/analizar-candidato/:id_postulacion` (`403`), reportes/bitácora IA y `documentos_rag` (`id_empresa = ? OR id_empresa IS NULL`).
- `tests/messagesSecurity.test.js`: validación estricta de `idReceptor`, `idPostulacion` y pertenencia por empresa en mensajería.
- `tests/evaluationsSecurity.test.js`: verificación de asignación, bloqueo de reenvío (`409`) y cálculo de puntaje en servidor.
- `tests/routesHardening.test.js`: respuesta `404` real en rutas desconocidas y validación `param().isInt()` en `:id`.
- `tests/reportController.test.js`: exportación CSV con BOM UTF-8 y monitor en vivo de agentes IA.
- `tests/driveRagService.test.js`: extracción de `drive_file_id`, chunking 600/100, sincronización Google Drive → MySQL y búsqueda `FULLTEXT`.
- `tests/adminCopilotAgent.test.js`: Copiloto Ejecutivo Admin (alcance global MySQL + RAG).
- `tests/aiActivityReporterAgent.test.js`: Informe Ejecutivo de Gobernanza IA y Publicaciones.
- `tests/maskPii.test.js`: enmascaramiento de cédulas, correos y teléfonos CR antes de enviar prompts a LLMs.
- `tests/cvSecurityPrivacy.test.js`: validación estricta de PDF (MIME `application/pdf`, extensión `.pdf` y firma mágica `%PDF-`), `prepareCvForModel` (enmascarado de PII/direcciones/redes/nombre y exclusión del CV en `bitacora_agentes_ia`) y `requireLey8968Consent` (`403` sin consentimiento + registro en `auditoria_legal`).
- `tests/externalApis.test.js`: mocks de BCCR (XML real, fallback resiliente `cache_db` en MySQL y fallback `.env`), Ministerio de Hacienda CR y webhooks n8n (*fail-closed*).
- `tests/n8nAutoTriggers.test.js`: disparo automático *fire-and-forget* de `cv_processing` (WF-01) al postular y `kanban_update` (WF-02) al cambiar etapa, tolerancia a errores y omisión sin URL configurada.
- `tests/haciendaService.test.js`: pruebas unitarias de los 4 endpoints públicos de Hacienda CR.
- `tests/aiAgents.test.js`: mocks multi-proveedor para los agentes de IA y verificación de registro en `bitacora_agentes_ia`.
- `tests/documentAgent.test.js`: generación de PDF borrador (`oferta`, `rechazo`, `bienvenida`) con marca de revisión, aislamiento por empresa, validación `400` y control RBAC `403`.
- `tests/blindCvAgent.test.js`: CV Ciego anonimizado en 2 capas (`Candidato #<id>`), bloqueo `422` ante fuga de nombre/correo/teléfono, auditoría `auditoria_legal`, aislamiento por empresa y RBAC `403`.
- `tests/chartAgent.test.js`: catálogo cerrado de 6 métricas parametrizadas (`chartMetrics.js`), aislamiento por empresa, rechazo de métricas desconocidas/inyección SQL sin ejecutar consultas y RBAC `403`.
- `tests/mailService.test.js`: pruebas de envío SMTP real (mock Nodemailer), comportamiento honesto sin SMTP y enlaces de recuperación/ARCO.
- `tests/agentResultsSchema.test.js`: contratos Zod para los 15 agentes de IA, reintento único ante salida inválida y error `502` (`AI_INVALID_OUTPUT_SCHEMA`).
- `tests/adminVacanciesReport.test.js`: reporte diario (24 h) de vacantes disponibles y postulaciones (RBAC `403`, aislamiento por empresa vs. global, 30 días continuos, caché `<24h`, regeneración `>24h`, idempotencia diaria, respaldo ante fallo y enfriamiento `429` cada 10 min).

---

## Usuarios Iniciales (Solo Desarrollo)

> **Advertencia de seguridad:** Las cuentas creadas por `backend/database/seed.sql` son **exclusivamente para entornos locales de desarrollo** y **deben rotar sus contraseñas (o eliminarse) antes de cualquier despliegue**.

No se almacenan contraseñas en texto plano en el repositorio ni en el frontend. Para establecer o rotar la clave de las cuentas de desarrollo mediante variable de entorno (`SEED_DEFAULT_PASSWORD`, sin valor por defecto en el código), ejecuta:

```bash
# Definir SEED_DEFAULT_PASSWORD en el entorno local y ejecutar:
node backend/database/seedUsers.js
```

> **Nota sobre archivos PDF de prueba (`backend/uploads/cv/*.pdf`):** Los 10 archivos PDF incluidos en `backend/uploads/cv/` contienen únicamente **datos sintéticos y ficticios** generados para pruebas de desarrollo del proyecto y no corresponden a personas reales.

---

## Estrategia de Ramas Git

El repositorio sigue un flujo ordenado basado en **GitFlow simplificado** y **Conventional Commits** (`feat:`, `fix:`, `chore:`, `refactor:`, `style:`, `test:`, `docs:`):

- **`main`**: rama estable de producción y entregas oficiales; solo recibe cambios verificados mediante Pull Request desde `develop` o `fix/*`.
- **`develop`**: rama de integración continua donde convergen las funcionalidades terminadas antes de pasar a `main`.
- **`feature/*`**: ramas de corta duración creadas desde `develop` para cada módulo o historia de usuario (ej. `feature/agentes-ia`, `feature/panel-reclutador`, `feature/workflows-n8n`).
- **`fix/*`**: ramas específicas para corrección de errores puntuales o parches de seguridad (ej. `fix/bccr-cache-fallback`, `fix/validacion-pdf`).

---

## Cumplimiento Legal — Ley N.º 8968 (Costa Rica)

NexaFlow incorpora consentimiento informado obligatorio al registro, bitácora de auditoría legal (`auditoria_legal`), control de retención de datos a 12 meses, descarga de expediente personal en JSON y baja definitiva de cuenta con confirmación de contraseña (derechos **ARCO**). Contacto oficial: `talento@nexaflow-cr.app`.
