# Anteproyecto, Requerimientos, Historias de Usuario y Cronograma — NexaFlow Costa Rica

**Institución:** FWD Costa Rica — Proyecto Final Full Stack (Diciembre 2026)  
**Proyecto:** NexaFlow Costa Rica — Plataforma Inteligente de Atracción y Selección de Talento (ATS)  
**Autor:** Kendall Hernández  
**Rama entregable:** `main` / `develop` / `kendall`

---

## Índice
1. Introducción y Desarrollo
2. Objetivos (General y Específicos)
3. Requerimientos Funcionales (RF) y No Funcionales (RNF)
4. Historias de Usuario (HU)
5. Inventario de Pantallas / Mockups (Escritorio y Móvil)
6. Cronograma de Entregas (3 y 9 de diciembre de 2026)

---

## 1. Introducción y Desarrollo
En el mercado laboral costarricense, los procesos de reclutamiento suelen fragmentarse entre correos, hojas de cálculo y carpetas locales de currículos, dificultando la trazabilidad, la evaluación objetiva y el cumplimiento de la **Ley N.º 8968 de Protección de la Persona frente al Tratamiento de sus Datos Personales**.

**NexaFlow Costa Rica** resuelve este problema mediante una plataforma web ATS Full Stack que integra:
- Portal dual con separación estricta de roles (`candidato`, `reclutador`, `admin`).
- Tablero Kanban, entrevistas, evaluaciones técnicas, mensajería y gestión de CVs en PDF.
- 10 agentes de Inteligencia Artificial (incluyendo voz Web Speech API, visión documental de Hacienda y generación de banners 1200×628).
- Integraciones oficiales en vivo con **BCCR** (tipo de cambio) y **Ministerio de Hacienda CR** (contribuyentes, CABYS, exoneraciones).
- Automatización con **3 workflows de n8n** y cumplimiento integral de **Derechos ARCO** (Ley N.º 8968).

---

## 2. Objetivos

### Objetivo General
Desarrollar una plataforma web Full Stack de seguimiento de candidatos (ATS) denominada **NexaFlow Costa Rica**, con arquitectura segura en capas, base de datos relacional normalizada, agentes de IA, integraciones institucionales costarricenses y cumplimiento de la Ley N.º 8968.

### Objetivos Específicos
1. **Diseñar** una base de datos relacional en MySQL 8.0 en Tercera Forma Normal (3FN) que integre seguridad RBAC, flujo ATS, bitácoras de IA y auditoría legal.
2. **Implementar** un backend REST en Node.js y Express protegido con bcrypt, JWT con revocación real en base de datos, validación de entradas y limitación de tasa.
3. **Integrar** al menos 8 agentes de Inteligencia Artificial (10 implementados) con respaldo multi-proveedor, enmascaramiento de PII y registro auditable.
4. **Conectar** servicios externos reales de Costa Rica (BCCR y Ministerio de Hacienda) y 3 flujos automatizados en n8n con webhooks seguros *fail-closed*.
5. **Construir** una interfaz responsiva (escritorio y móvil) en React, TypeScript y Tailwind CSS que aplique el Libro de Marca de NexaFlow y habilite el ejercicio directo de derechos ARCO.

---

## 3. Requerimientos Codificados

### Requerimientos Funcionales (RF)

| Código | Nombre | Descripción | Prioridad | Rol / Módulo |
|---|---|---|---|---|
| **RF-01** | Registro y Consentimiento Legal | Permitir el registro público de candidatos exigiendo aceptación explícita de Política de Privacidad y Términos (Ley N.º 8968) registrada en `auditoria_legal`. | Alta | Candidato / Auth |
| **RF-02** | Autenticación Dual y Revocación | Autenticar usuarios por portal (`candidato` vs. `reclutador-admin`), revocar tokens en logout (`tokens_revocados`) y permitir recuperación de contraseña por SMTP. | Alta | Todos / Auth |
| **RF-03** | Gestión CRUD de Vacantes | Crear, editar estado (`Activa`, `Pausada`, `Cerrada`) y eliminar vacantes con conversión salarial CRC/USD. | Alta | Reclutador, Admin |
| **RF-04** | Postulación con CV en PDF | Permitir a candidatos postularse subiendo un CV PDF (máx. 5 MB), extrayendo su texto con `pdf-parse` y guardándolo para descarga autenticada. | Alta | Candidato / Postulaciones |
| **RF-05** | Tablero Kanban de Candidatos | Gestionar postulaciones por etapas (`Postulados`, `Preselección`, `Entrevista`, `Oferta`) y disparar webhook n8n al cambiar etapa. | Alta | Reclutador, Admin |
| **RF-06** | Agenda de Entrevistas y Evaluaciones | Programar entrevistas virtuales y crear/responder evaluaciones técnicas con calificación persistida. | Media | Todos / ATS |
| **RF-07** | Suite de 10 Agentes de IA | Ejecutar análisis de CV, redacción de vacantes, comparativa, evaluaciones, coach, simulador voz/texto, reportes, auditoría legal, visión Hacienda y banner PNG. | Alta | Según rol / IA |
| **RF-08** | Integración BCCR y Hacienda CR | Consultar tipo de cambio oficial BCCR (con caché BD) y 4 endpoints públicos de Hacienda CR (contribuyente, CABYS, exoneraciones, tipo de cambio). | Alta | Reclutador, Admin / Finanzas |
| **RF-09** | Automatización n8n (3 Workflows) | Orquestar procesamiento de CV (`WF-01`), notificaciones Kanban (`WF-02`) y sincronización BCCR/retención legal (`WF-03`). | Alta | Sistema / n8n |
| **RF-10** | Derechos ARCO (Ley N.º 8968) | Exportar expediente completo en JSON y ejecutar baja/anonimización definitiva con confirmación de contraseña y correo de notificación. | Alta | Candidato / Privacidad |
| **RF-11** | Reportes y Exportación CSV | Visualizar KPIs del embudo de selección y exportar reportes filtrados en CSV. | Media | Reclutador, Admin |
| **RF-12** | Administración de Usuarios y Auditoría | Gestionar roles/estados de usuarios internos y consultar la bitácora legal. | Media | Admin |

### Requerimientos No Funcionales (RNF)

| Código | Nombre | Descripción | Prioridad | Módulo |
|---|---|---|---|---|
| **RNF-01** | Seguridad de Credenciales | Contraseñas con `bcrypt` (12 rondas), JWT con `JWT_SECRET` ≥ 32 chars obligatorio en producción y `maskPii` en prompts de IA. | Alta | Backend |
| **RNF-02** | Control de Acceso en Servidor | Revalidación de rol y estado contra BD en cada petición (`authMiddleware` + `roleMiddleware`). | Alta | Backend |
| **RNF-03** | Protección HTTP y Rate Limiting | Encabezados `helmet`, CORS restringido por origen y límite de 10 intentos / 15 min en rutas de autenticación. | Alta | Backend |
| **RNF-04** | Resiliencia de IA y APIs | Failover automático entre 3 proveedores de IA (timeout 12 s) y caché MySQL para BCCR. | Alta | Servicios |
| **RNF-05** | Calidad y Pruebas Automatizadas | Cobertura de middlewares, controladores y servicios con Jest (`npm --prefix backend test`, 42+ pruebas). | Alta | QA / Tests |
| **RNF-06** | Diseño Responsivo | Interfaz adaptable a escritorio (≥ 1280 px) y móvil (360–430 px) con navegación colapsable. | Alta | Frontend |
| **RNF-07** | Identidad Visual | Cumplimiento estricto de la paleta Índigo (`#1E1B4B`, `#4338CA`, `#818CF8`), tipografía Inter y logotipo oficial. | Media | Frontend |
| **RNF-08** | Privacidad y Ley N.º 8968 | Trazabilidad inmutable de consentimientos, minimización de datos y plazo de conservación documentado (12 meses). | Alta | Gobernanza |

---

## 4. Historias de Usuario (HU)

| Código | Historia de Usuario | Criterios de Aceptación | Prioridad | RF/RNF |
|---|---|---|---|---|
| **HU-01** | **Como** candidato, **quiero** registrarme aceptando la Política de Privacidad y Términos, **para** postularme legalmente a vacantes. | 1) Bloquea envío si no marca consentimiento. 2) Fuerza `rol = candidato`. 3) Crea registro en `auditoria_legal`. | Alta | RF-01, RNF-01 |
| **HU-02** | **Como** usuario registrado, **quiero** cerrar sesión y recuperar mi clave por correo, **para** proteger mi cuenta. | 1) `POST /auth/logout` revoca el `jti` en `tokens_revocados`. 2) `POST /auth/forgot-password` genera token SHA-256 sin revelar si el correo existe. | Alta | RF-02, RNF-03 |
| **HU-03** | **Como** candidato, **quiero** postularme subiendo mi CV en PDF, **para** recibir una evaluación rápida de compatibilidad. | 1) Acepta solo PDF ≤ 5 MB. 2) Extrae texto y registra la postulación. 3) El PDF solo se descarga vía endpoint autenticado. | Alta | RF-04, RNF-02 |
| **HU-04** | **Como** reclutador, **quiero** mover candidatos en el tablero Kanban y compararlos con IA, **para** agilizar la preselección. | 1) `PATCH /postulaciones/:id/etapa` persiste en MySQL. 2) Dispara webhook `WF-02`. 3) El comparador devuelve ranking JSON. | Alta | RF-05, RF-07 |
| **HU-05** | **Como** reclutador, **quiero** redactar vacantes y generar banners 1200×628 con IA, **para** publicar ofertas atractivas sin sesgos. | 1) Genera descripción estructurada. 2) Genera pieza gráfica descargable en PNG con colores de marca. | Media | RF-03, RF-07 |
| **HU-06** | **Como** candidato, **quiero** practicar entrevistas por texto o voz con IA, **para** prepararme antes de la entrevista real. | 1) Captura voz con Web Speech API (STT/TTS). 2) Devuelve retroalimentación y puntaje por turno. | Media | RF-07 |
| **HU-07** | **Como** reclutador, **quiero** escanear una foto de constancia de Hacienda y validar su estado tributario, **para** verificar empresas contratantes. | 1) `documentVisionAgent` extrae cédula y nombre. 2) Encadena automáticamente con API Hacienda CR y muestra morosidad/omisión. | Alta | RF-07, RF-08 |
| **HU-08** | **Como** reclutador, **quiero** consultar el tipo de cambio del BCCR y el catálogo CABYS, **para** presupuestar ofertas en CRC y USD. | 1) Muestra compra/venta en vivo o `cache_db` si BCCR no responde. 2) Permite buscar códigos CABYS. | Media | RF-08, RNF-04 |
| **HU-09** | **Como** titular de datos, **quiero** descargar mi expediente ARCO y dar de baja mi cuenta con mi contraseña, **para** ejercer la Ley N.º 8968. | 1) Descarga JSON completo. 2) Exige contraseña validada con `bcrypt.compare`. 3) Registra auditoría y envía correo SMTP si está configurado. | Alta | RF-10, RNF-08 |
| **HU-10** | **Como** administrador, **quiero** gestionar roles, estados de usuarios y revisar la auditoría legal, **para** mantener el control de seguridad. | 1) Solo rol `admin` puede cambiar roles/estados. 2) Un usuario suspendido recibe `403` de inmediato en su siguiente petición. | Alta | RF-12, RNF-02 |

---

## 5. Inventario de Pantallas (Desktop y Móvil Responsivo)

Todas las vistas cuentan con diseño responsivo implementado en React + Tailwind CSS (breakpoints `sm`, `md`, `lg`, `xl` y menú móvil colapsable):
- **Acceso público:** `/ingresar` (Login dual + modal de recuperación de contraseña + modales legales), `/registro` (Registro con consentimiento Ley N.º 8968).
- **Portal Candidato (9 pantallas):** `/inicio`, `/vacantes`, `/mis-postulaciones`, `/guardadas`, `/entrevistas`, `/evaluaciones`, `/mensajes`, `/coach-ia`, `/simulador-entrevista`, `/perfil`, `/privacidad` (ARCO).
- **Panel Reclutador / Admin (11 pantallas):** `/panel/resumen`, `/panel/vacantes` (con Generador Banner IA), `/panel/candidatos` (Kanban + Comparador + Descarga CV PDF), `/panel/entrevistas`, `/panel/evaluaciones`, `/panel/mensajes`, `/panel/finanzas` (BCCR + Hacienda + Escáner Visual), `/panel/reportes` (KPIs + CSV), `/panel/auditoria-legal`, `/panel/usuarios`.

---

## 6. Cronograma de Entregas (3 y 9 de diciembre de 2026)

| Fecha | Día | Actividad | RF / HU | Entregable | Estado |
|---|---|---|---|---|---|
| 2026-12-03 | Jueves | Definición de arquitectura, modelo 3FN (MySQL), Libro de Marca y maquetado inicial | RF-01..RF-03 / HU-01 | Esquema SQL, paleta oficial y estructura base | ✅ Completado |
| 2026-12-04 | Viernes | Desarrollo backend REST, autenticación dual, 8 agentes de IA, APIs BCCR/Hacienda, 3 workflows n8n y frontend ATS completo | RF-01..RF-12 / HU-01..HU-10 | Repositorio funcional en GitHub con 42 pruebas Jest | ✅ Completado |
| 2026-12-07 | Lunes | Agentes multimodales (Voz, Visión Hacienda, Banner PNG), failover 3 proveedores IA, endurecimiento de seguridad (revocar JWT, fail-closed n8n, `maskPii`, SMTP) y documentación en `docs/` | RF-02, RF-07, RF-10 / RNF-01..RNF-08 | Commits de seguridad, 4 documentos en `docs/` y merge a `develop`/`main` | ✅ Completado |
| 2026-12-08 | Martes | Ensayo general de demo en vivo (flujo candidato, reclutador, 10 agentes IA, Hacienda/BCCR, n8n y ARCO) | Todos | Checklist de demo validado | 🔄 En curso |
| 2026-12-09 | Miércoles | **Entrega final y defensa del Proyecto Final Full Stack FWD Costa Rica** | Todos | Repositorio en `main` + presentación final | 📅 Programado |
