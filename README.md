# NexaFlow Costa Rica

> **"Conectamos talento, impulsamos futuro."**

Plataforma SaaS integral de reclutamiento y gestión de talento (ATS) diseñada para el mercado laboral costarricense. Combina arquitectura por capas en **Node.js + Express**, interfaz moderna en **React + TypeScript + Tailwind CSS**, base de datos normalizada en **MySQL 8.0 (3FN)**, control de acceso basado en roles (**RBAC**), **8 agentes de Inteligencia Artificial**, integraciones en vivo con el **Banco Central de Costa Rica (BCCR)** y el **Ministerio de Hacienda**, automatizaciones con **n8n** y gobernanza de datos personales bajo la **Ley N.º 8968 de Costa Rica**.

---

## Arquitectura y Stack Tecnológico

| Capa | Tecnologías y Estándares |
|---|---|
| **Frontend** | React 18, TypeScript, Vite, Tailwind CSS (Libro de Marca: `#1E1B4B`, `#4338CA`, `#818CF8`, `#EEF2FF`, `#0F172A`), React Router v6, Context API, Axios con interceptores JWT, Lucide Icons |
| **Backend** | Node.js, Express (arquitectura por capas: `config`, `models`, `middlewares`, `services`, `controllers`, `routes`), `pdf-parse` + `multer` (lectura real de CVs en PDF) |
| **Base de Datos** | MySQL 8.0+ (`mysql2/promise`, motor `InnoDB`, `utf8mb4_unicode_ci`), esquema normalizado en Tercera Forma Normal (3FN) con 14 tablas y consultas SQL parametrizadas |
| **Seguridad y Cumplimiento** | JWT con expiración automática, `bcrypt` (12 rondas), RBAC en servidor (`candidato`, `reclutador`, `admin`), `helmet`, `express-rate-limit` (`authLimiter` y `aiLimiter`), Ley N.º 8968 y Derechos ARCO |
| **Inteligencia Artificial** | OpenAI SDK compatible con OpenRouter / Google Gemini, 8 agentes especializados con trazabilidad en `bitacora_agentes_ia` |
| **Integraciones y Automatización** | API Web Service BCCR (compra/venta CRC/USD con caché resiliente en MySQL `cache_db`), API Pública Ministerio de Hacienda CR, 3 workflows exportados en **n8n** |
| **Pruebas Unitarias** | Jest + Supertest (6 suites, 32 pruebas unitarias automatizadas) |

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
│   │   ├── schema.sql                # Esquema relacional MySQL 8.0+ (14 tablas en 3FN)
│   │   └── seed.sql                  # Datos iniciales de Costa Rica con hash bcrypt real
│   ├── uploads/
│   │   └── cv/                       # CVs en PDF de prueba y cargas de postulantes
│   ├── src/
│   │   ├── app.js                    # Configuración Express, Helmet, CORS, rutas y errores
│   │   ├── server.js                 # Arranque del servidor HTTP y cierre ordenado
│   │   ├── config/                   # Conexión MySQL (db.js) y variables de entorno (env.js)
│   │   ├── models/                   # Consultas SQL parametrizadas (usuarios, reportes, IA, legal)
│   │   ├── middlewares/              # JWT, RBAC, validación, rateLimit, uploadCv y errorHandler
│   │   ├── services/                 # Auth/ARCO, BCCR/Hacienda/n8n y los 8 Agentes de IA
│   │   ├── controllers/              # Controladores HTTP desacoplados
│   │   └── routes/                   # Rutas /api/* (/auth, /ai, /agents, /postulaciones, /reportes, /external, /webhooks)
│   └── tests/                        # Pruebas unitarias Jest (6 suites)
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
└── docs/                             # Documentación adicional y entregables del programa FWD CR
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
4. Configura las credenciales SMTP y variables de entorno en n8n (`OPENROUTER_API_KEY`, `BCCR_EMAIL`, `BCCR_TOKEN`, `N8N_WEBHOOK_SECRET`) y activa cada workflow. Consulta [n8n-workflows/README.md](./n8n-workflows/README.md) para el detalle de payloads y triggers.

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
| `JWT_SECRET` | Clave secreta criptográfica para firmar y verificar tokens JWT. |
| `JWT_EXPIRES_IN` | Tiempo de expiración de la sesión JWT (ej. `8h`). |
| `OPENROUTER_API_KEY` | Llave de API de OpenRouter (o proveedor compatible OpenAI/Gemini) para los 8 agentes de IA. |
| `BCCR_TOKEN` | Token de suscripción para el Web Service de Indicadores Económicos del BCCR. |
| `BCCR_EMAIL` | Correo electrónico registrado ante el BCCR para consultas del tipo de cambio. |
| `N8N_WEBHOOK_BASE_URL` | URL base del servidor n8n para disparar webhooks salientes de automatización. |

> Nunca subas archivos `.env` con credenciales reales al repositorio. Usa siempre `.env.example` como plantilla.

---

## Ejecución de Pruebas Unitarias

Ejecuta la suite completa con un único comando:

```bash
cd backend && npm test
```

**Módulos cubiertos (6 suites — 32 pruebas unitarias):**
- `tests/authMiddleware.test.js`: rechazo por token ausente, inválido o expirado (`401`) e inyección correcta de `req.user`.
- `tests/roleMiddleware.test.js`: validación de permisos RBAC en servidor (`401` / `403` / acceso autorizado).
- `tests/validateMiddleware.test.js`: validación de inputs con `express-validator` y respuestas estructuradas `422`.
- `tests/authController.test.js`: registro con consentimiento obligatorio Ley N.º 8968, login dual por portal, exportación ARCO JSON y anonimización/eliminación de cuenta.
- `tests/externalApis.test.js`: mocks de BCCR (XML real, fallback resiliente `cache_db` en MySQL y fallback `.env`), Ministerio de Hacienda CR (cédula válida, formato inválido, `404`) y webhooks entrantes/salientes de n8n.
- `tests/aiAgents.test.js`: mocks del SDK de OpenAI/OpenRouter para los 8 agentes de IA y verificación de registro en `bitacora_agentes_ia` (tanto en éxito como en error).

---

## Credenciales de Prueba (Seed MySQL)

Todos los usuarios iniciales cargados por `backend/database/seed.sql` utilizan un hash `bcrypt` real de la contraseña **`Nexa2026*`**:

| Rol | Nombre | Correo Electrónico | Contraseña | Portal en `/ingresar` |
|---|---|---|---|---|
| **Candidato** | Laura María Solís Méndez | `laura.solis@correo.cr` | `Nexa2026*` | Soy Candidato |
| **Reclutador** | Carlos Rivera | `c.rivera@nexaflow-cr.app` | `Nexa2026*` | Soy Reclutador |
| **Administrador** | Valeria Jiménez | `v.jimenez@nexaflow-cr.app` | `Nexa2026*` | Soy Reclutador |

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
