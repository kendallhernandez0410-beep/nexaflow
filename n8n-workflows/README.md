# Automatizaciones n8n Representativas por Rol — NexaFlow Costa Rica

Esta carpeta contiene los **3 workflows representativos en n8n** de **NexaFlow Costa Rica**, organizados **uno por cada rol del sistema** (`Candidato`, `Reclutador` y `Administrador`). Todos incluyen una nota visual en el lienzo, disparador automático (`Webhook` o `Schedule`) y un botón **`Probar Demo`** (`Manual Trigger`) con datos de ejemplo para demostrar en vivo qué hace cada rol sin requerir llaves externas.

---

## Resumen de los 3 Workflows por Rol

| Código | Archivo | Rol que Demuestra | Qué Demuestra | Cómo Probarlo en n8n |
|---|---|---|---|---|
| **WF-01** | `WF-01-procesamiento-cv-ia.json` | **Candidato** | Subida de CV PDF (MIME + `.pdf` + `%PDF-`), consentimiento Ley N.º 8968, enmascarado PII (`prepareCvForModel`), análisis de compatibilidad IA y **Mi Ruta Profesional** (Ruta Real vs. Qué Me Falta). | Clic en **Test workflow** (`Probar Demo Candidato`) o `POST /webhook/nexaflow-nueva-postulacion`. |
| **WF-02** | `WF-02-notificaciones-kanban.json` | **Reclutador** | Aislamiento multi-empresa (`id_empresa`), movimiento en **Embudo Kanban** con rama condicional `IF` (Entrevista vs. otra etapa), **CV Ciego** (`Candidato #ID`), **Archivo RAG** y **Banner 1200×628** en Drive. | Clic en **Test workflow** (`Probar Demo Reclutador`) o `POST /webhook/nexaflow-cambio-etapa`. |
| **WF-03** | `WF-03-bccr-y-auditoria-ley8968.json` | **Administrador** | Alcance global SaaS: **Reporte Diario 24h** de vacantes y postulaciones, **Analítica de Consumo IA** (15 agentes), **Tipo de Cambio BCCR** (USD/CRC) y **Auditoría Ley N.º 8968** (retención 12 meses). | Clic en **Test workflow** (`Probar Demo Administrador`) o `Schedule Diario 00:05 AM CR`. |

---

## Cómo importarlos y demostrarlos en n8n
1. Abre n8n y haz clic en **Add workflow** → menú `...` → **Import from File**.
2. Importa los 3 archivos `.json` de `n8n-workflows/`.
3. En cada workflow, haz clic en **Test workflow**: todos los nodos correrán en verde mostrando en pantalla la secuencia y el JSON final de lo que hace cada rol en NexaFlow Costa Rica.
