# Workflows n8n — Resumen Representativo por Rol (NexaFlow Costa Rica)

Esta carpeta contiene **3 workflows de n8n** diseñados como **mapa visual y resumen ejecutable de cada rol** de **NexaFlow Costa Rica**. Al abrir cualquiera en n8n se ven de inmediato los **4 pilares funcionales del rol** y, al pulsar **Test workflow**, todos los nodos se ejecutan en verde devolviendo el resumen consolidado en JSON sin requerir credenciales externas.

| Workflow | Archivo | Rol | 4 Pilares Representados en el Lienzo |
|---|---|---|---|
| **WF-01** | `WF-01-procesamiento-cv-ia.json` | **Candidato** | 1. Vacantes y Postulación IA · 2. Mi Ruta Profesional · 3. Coach IA y Simulador · 4. Seguimiento y Privacidad ARCO |
| **WF-02** | `WF-02-notificaciones-kanban.json` | **Reclutador** | 1. Vacantes y Banner en Drive · 2. Embudo Kanban y Entrevistas · 3. Copiloto IA y CV Ciego · 4. Archivo de CVs y RAG |
| **WF-03** | `WF-03-bccr-y-auditoria-ley8968.json` | **Administrador** | 1. Dashboard y Reporte 24h · 2. Analítica de Consumo IA · 3. Copiloto Admin y Gráficas IA · 4. Gobernanza, BCCR y Ley 8968 |

## Cómo mostrarlos en n8n
1. En n8n, crea un workflow → menú `...` → **Import from File** e importa cada archivo `.json`.
2. Cada lienzo muestra una nota de resumen y 4 nodos paralelos que convergen en el **Resumen Consolidado** del rol.
3. Haz clic en **Test workflow** para demostrar el resumen en vivo.
