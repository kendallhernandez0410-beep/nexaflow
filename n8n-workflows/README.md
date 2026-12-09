# Automatizaciones n8n — NexaFlow Costa Rica

Esta carpeta contiene los **3 workflows de negocio oficiales** de **NexaFlow Costa Rica**, exportados en formato JSON estándar de **n8n** y listos para importarse directamente mediante **"Import from File"** en cualquier instancia de n8n.

---

## Tabla Resumen de Workflows (Rúbrica)

| Código | Archivo | Problema de Negocio | Disparador (Trigger) | Integraciones Clave |
|---|---|---|---|---|
| **WF-01** | `WF-01-procesamiento-cv-ia.json` | Automatizar el cribado inicial de currículos y el cálculo objetivo de compatibilidad IA sin intervención manual del reclutador. | `Webhook` (`POST /webhook/nexaflow-nueva-postulacion`) | OpenRouter / Gemini LLM, API interna NexaFlow (`PATCH /api/webhooks/n8n/puntaje-cv`), MySQL `postulaciones` |
| **WF-02** | `WF-02-notificaciones-kanban.json` | Mantener informados a los candidatos en tiempo real ante cada movimiento en el tablero Kanban y evitar inasistencias a entrevistas. | `Webhook` (`POST /webhook/nexaflow-cambio-etapa`) | Nodo condicional `IF`, SMTP (`Email Send`), `Wait` (recordatorio 24h) |
| **WF-03** | `WF-03-bccr-y-auditoria-ley8968.json` | Mantener actualizado el tipo de cambio oficial USD/CRC del BCCR para bandas salariales y auditar diariamente la retención de datos (12 meses) según la Ley N.º 8968. | `Schedule Trigger` (CRON `0 8 * * *`, 08:00 a.m. `America/Costa_Rica`) | Web Service BCCR (317/318), API interna NexaFlow (`POST /api/webhooks/n8n/sincronizar-bccr`), MySQL, SMTP (`talento@nexaflow-cr.app`) |

---

## Detalle por Workflow

### 1. WF-01 — Procesamiento de CV con IA (`WF-01-procesamiento-cv-ia.json`)
- **Problema de negocio que resuelve:** Reduce el tiempo de lectura manual de currículos al evaluar automáticamente cada nueva postulación contra los requisitos de la vacante y registrar el porcentaje de afinidad (`puntaje_ia`) y un resumen ejecutivo en MySQL.
- **Disparador (Trigger):** `Webhook` HTTP `POST /webhook/nexaflow-nueva-postulacion`.
- **Secuencia de nodos:**
  1. `Webhook Nueva Postulación` — Recibe el payload del candidato y la vacante.
  2. `Analizar CV con OpenRouter LLM` (`HTTP Request`) — Envía el CV y la descripción de la vacante a OpenRouter/Gemini solicitando salida estricta en JSON.
  3. `Parsear Resultado IA` (`Code`) — Limpia y valida el JSON resultante (`puntaje_ia`, `habilidades_detectadas`, `resumen_ajuste`) con respaldo seguro.
  4. `Actualizar Puntaje en Backend MySQL` (`HTTP Request` `PATCH http://localhost:4000/api/webhooks/n8n/puntaje-cv`) — Actualiza `puntaje_ia` y `notas_reclutador` en la tabla `postulaciones`.
  5. `Responder al Webhook` (`Respond to Webhook`) — Devuelve confirmación inmediata en JSON.
- **Datos de Entrada (`POST`):**
  ```json
  {
    "id_postulacion": 1,
    "nombre_candidato": "Laura María Solís Méndez",
    "correo_candidato": "laura.solis@correo.cr",
    "titulo_vacante": "Desarrollador Full Stack Senior",
    "texto_cv": "Ingeniera con 6 años en React, TypeScript, Node.js y MySQL...",
    "descripcion_vacante": "Desarrollo SaaS con React, Node.js, MySQL y seguridad JWT."
  }
  ```
- **Datos de Salida (`200 OK`):**
  ```json
  {
    "status": "procesado",
    "id_postulacion": 1,
    "puntaje_ia": 94,
    "habilidades_detectadas": ["React", "TypeScript", "Node.js", "MySQL"]
  }
  ```

---

### 2. WF-02 — Notificaciones Kanban y Recordatorios (`WF-02-notificaciones-kanban.json`)
- **Problema de negocio que resuelve:** Elimina la comunicación manual repetitiva al mover tarjetas en el embudo Kanban y reduce el ausentismo en entrevistas virtuales mediante recordatorios automáticos.
- **Disparador (Trigger):** `Webhook` HTTP `POST /webhook/nexaflow-cambio-etapa`.
- **Secuencia de nodos:**
  1. `Webhook Cambio de Etapa Kanban` — Recibe el evento de transición del tablero.
  2. `¿Nueva Etapa es Entrevista?` (`IF`) — Evalúa `nueva_etapa === "Entrevista"`.
  3. **Rama Verdadera (Entrevista):**
     - `Enviar Confirmación de Entrevista` (`Email Send`) con fecha y enlace a sala virtual.
     - `Esperar para Recordatorio` (`Wait` 24 horas).
     - `Enviar Recordatorio Automático` (`Email Send`).
  4. **Rama Falsa (Preselección / Oferta):**
     - `Enviar Notificación de Cambio de Etapa` (`Email Send`) informando el nuevo estado en el portal NexaFlow.
  5. `Responder al Webhook` (`Respond to Webhook`) — Confirma el procesamiento del evento.
- **Datos de Entrada (`POST`):**
  ```json
  {
    "id_postulacion": 1,
    "nombre_candidato": "Laura María Solís Méndez",
    "correo_candidato": "laura.solis@correo.cr",
    "puesto": "Desarrollador Full Stack Senior",
    "nueva_etapa": "Entrevista",
    "fecha_entrevista": "2026-12-07 10:00 AM",
    "enlace_sala": "https://meet.google.com/nexaflow-cr-fullstack-1"
  }
  ```
- **Datos de Salida (`200 OK`):**
  ```json
  {
    "status": "notificado",
    "id_postulacion": 1,
    "nueva_etapa": "Entrevista",
    "correo": "laura.solis@correo.cr"
  }
  ```

---

### 3. WF-03 — Sincronización Diaria BCCR y Auditoría Ley N.º 8968 (`WF-03-bccr-y-auditoria-ley8968.json`)
- **Problema de negocio que resuelve:** Garantiza disponibilidad diaria del tipo de cambio oficial del Banco Central de Costa Rica (CRC/USD) en caché MySQL (`tipo_cambio_bccr`) y ejecuta una revisión automatizada de cumplimiento de retención de datos (12 meses) conforme a la Ley N.º 8968.
- **Disparador (Trigger):** `Schedule Trigger` diario a las **08:00 a.m.** hora de Costa Rica (`CRON: 0 8 * * *`, zona `America/Costa_Rica`).
- **Secuencia de nodos:**
  1. `Schedule Diario 08:00 AM CR` — Inicia la ejecución diaria.
  2. `Consultar BCCR Compra (317)` y `Consultar BCCR Venta (318)` (`HTTP Request`, timeout 5s, `continueOnFail: true`).
  3. `Extraer Valores XML BCCR` (`Code`) — Parsea `<NUM_VALOR>` del XML oficial del BCCR.
  4. `Sincronizar BCCR y Auditoría Ley 8968 en Backend` (`HTTP Request` `POST http://localhost:4000/api/webhooks/n8n/sincronizar-bccr`) — Persiste el tipo de cambio en MySQL (o utiliza caché resiliente) y audita cuentas inactivas con más de 12 meses.
  5. `Enviar Resumen Diario a Talento` (`Email Send`) — Envía el reporte consolidado a `talento@nexaflow-cr.app`.
- **Datos de Salida (resumen enviado por correo y retornado por el backend):**
  ```json
  {
    "ok": true,
    "data": {
      "tipoCambio": { "compra": 509.45, "venta": 517.8, "fuente": "BCCR" },
      "auditoriaLey8968": {
        "cuentasInactivasMas12Meses": 0,
        "estado": "conforme"
      }
    }
  }
  ```

---

## Disparo Automático desde el Backend (Fire-and-Forget)

**WF-01** (`cv_processing`) y **WF-02** (`kanban_update`) se disparan **automáticamente** desde el backend sin intervención manual del reclutador:
- **Al crear una postulación (`POST /api/postulaciones`):** `applicationController.createApplication` invoca `dispatchN8nEventAsync('cv_processing', ...)` hacia `N8N_WEBHOOK_CV_PROCESSING` (`/nexaflow-nueva-postulacion`).
- **Al cambiar la etapa en el Kanban (`PATCH /api/postulaciones/:id/etapa`):** `atsController.updateApplicationStage` invoca `dispatchN8nEventAsync('kanban_update', ...)` hacia `N8N_WEBHOOK_KANBAN_UPDATE` (`/nexaflow-cambio-etapa`).
- **Resiliencia:** timeout de **5 segundos**, ejecución *fire-and-forget* (si n8n falla o `N8N_WEBHOOK_BASE_URL` está vacía, la petición principal responde con éxito sin demoras) y envío autenticado mediante el header `x-nexaflow-webhook-secret`.

**Variables requeridas en `backend/.env`:**
- `N8N_WEBHOOK_BASE_URL` (ej. `https://tu-n8n.dominio.com/webhook`; si está vacía no se envían peticiones HTTP)
- `N8N_WEBHOOK_SECRET` (secreto compartido enviado en `x-nexaflow-webhook-secret`)
- `N8N_WEBHOOK_CV_PROCESSING=/nexaflow-nueva-postulacion`
- `N8N_WEBHOOK_KANBAN_UPDATE=/nexaflow-cambio-etapa`

---

## Cómo importar en n8n
1. Abre tu instancia de n8n y haz clic en **Add workflow** → menú `...` → **Import from File**.
2. Selecciona cada uno de los archivos `.json` en `n8n-workflows/`.
3. Configura en n8n las variables de entorno: `OPENROUTER_API_KEY`, `BCCR_EMAIL`, `BCCR_TOKEN`, `N8N_WEBHOOK_SECRET` y tu credencial **SMTP** en los nodos `Email Send`.
4. Activa los workflows (**Active: ON**).
