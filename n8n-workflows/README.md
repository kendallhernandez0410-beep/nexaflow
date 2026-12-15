# Workflows n8n Completos por Rol — NexaFlow Costa Rica

Esta carpeta contiene **3 workflows completos de n8n** diseñados por fases (con notas visuales, disparadores manuales + Webhook/Schedule, nodos `Set`, `Code`, bifurcaciones condicionales `IF` y respuestas estructuradas) que demuestran de punta a punta qué hace cada rol de **NexaFlow Costa Rica**. Todos se ejecutan en verde con **Test workflow** sin requerir llaves externas.

| Workflow | Archivo | Rol | Fases y Decisiones en el Lienzo |
|---|---|---|---|
| **WF-01** | `WF-01-procesamiento-cv-ia.json` | **Candidato** (15 nodos) | **Fase 1:** Validación PDF (`%PDF-`) + Ley 8968 (`IF` rechazo 400/403 vs. continuar) → **Fase 2:** `prepareCvForModel` + Compatibilidad IA (`IF >= 75%` Cumple vs. Plan de Mejora) → **Fase 3:** Mi Ruta Profesional (Real vs. Falta), Coach IA y Derechos ARCO. |
| **WF-02** | `WF-02-notificaciones-kanban.json` | **Reclutador** (15 nodos) | **Fase 1:** Aislamiento Multi-Empresa (`IF id_empresa` bloqueo 403 vs. continuar) → **Fase 2:** Embudo Kanban (`IF Entrevista` agendar + CV Ciego vs. Carta PDF) → **Fase 3:** Copiloto IA, Banner 1200×628 en Drive y Archivo RAG. |
| **WF-03** | `WF-03-bccr-y-auditoria-ley8968.json` | **Administrador** (13 nodos) | **Fase 1:** Reporte 24h + Analítica de 15 agentes IA → **Fase 2:** BCCR/Hacienda + Auditoría Ley N.º 8968 (`IF alertas > 0` Alerta vs. Estado Conforme) → **Fase 3:** Copiloto Ejecutivo Admin, `chartAgent` y Resumen Global. |

## Cómo importarlos y demostrarlos en n8n
1. En n8n, crea un workflow → menú `...` → **Import from File** e importa cada archivo `.json`.
2. Cada flujo está distribuido en 3 fases horizontales con amplio espaciado (320–360 px entre nodos y 240 px entre ramas).
3. Haz clic en **Test workflow** para ver toda la ruta ejecutarse en verde y revisar el resumen final de cada rol.
