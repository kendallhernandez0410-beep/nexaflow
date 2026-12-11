# Diagrama Entidad-Relación (DER) y Diccionario de Datos — NexaFlow Costa Rica

**Motor:** MySQL 8.0+ (`InnoDB`, `utf8mb4_unicode_ci`)  
**Normalización:** Tercera Forma Normal (3FN) — **19 tablas relacionales** definidas en `backend/database/schema.sql`.

---

## 1. Diagrama Entidad-Relación (DER)

```mermaid
erDiagram
  roles ||--o{ usuarios : "asigna"
  empresas ||--o{ usuarios : "emplea_staff"
  empresas ||--o{ vacantes : "publica"
  empresas ||--o{ evaluaciones : "crea"
  empresas ||--o{ documentos_rag : "indexa_privado"
  empresas ||--o{ reportes_vacantes_postulaciones : "consolida_diario"
  usuarios ||--o| candidatos : "tiene_perfil"
  usuarios ||--o{ historial_entrevistas_ia : "conversa_ia"
  vacantes ||--o{ postulaciones : "recibe"
  candidatos ||--o{ postulaciones : "envia"
  candidatos ||--o{ vacantes_guardadas : "guarda"
  vacantes ||--o{ vacantes_guardadas : "es_guardada"
  postulaciones ||--o{ entrevistas : "programa"
  postulaciones ||--o{ evaluaciones : "asigna"
  evaluaciones ||--o{ respuestas_evaluacion : "recibe"
  candidatos ||--o{ respuestas_evaluacion : "responde"
  usuarios ||--o{ mensajes : "emite"
  usuarios ||--o{ mensajes : "recibe"
  postulaciones ||--o{ mensajes : "contextualiza"
  usuarios ||--o{ auditoria_legal : "registra"
  usuarios ||--o{ bitacora_agentes_ia : "invoca"
  usuarios ||--o{ tokens_revocados : "revoca"
  usuarios ||--o{ tokens_recuperacion : "solicita"

  roles {
    int id_rol PK
    varchar nombre UK
  }
  empresas {
    int id_empresa PK
    varchar nombre
    varchar cedula_juridica UK
    varchar estado_tributario_hacienda
  }
  usuarios {
    int id_usuario PK
    int id_rol FK
    int id_empresa FK
    varchar nombre
    varchar correo UK
    varchar hash_clave
    enum estado
    timestamp fecha_registro
  }
  candidatos {
    int id_candidato PK
    int id_usuario FK
    varchar cedula
    varchar telefono
    varchar ubicacion
    varchar titular
    text resumen
    json habilidades_json
    varchar url_cv_pdf
  }
  vacantes {
    int id_vacante PK
    int id_reclutador FK
    varchar titulo
    varchar area
    enum modalidad
    varchar ubicacion
    decimal salario_crc
    decimal salario_usd
    enum estado
  }
  postulaciones {
    int id_postulacion PK
    int id_vacante FK
    int id_candidato FK
    enum etapa_kanban
    int puntaje_ia
    text resumen_ia
    timestamp fecha_postulacion
  }
  entrevistas {
    int id_entrevista PK
    int id_postulacion FK
    datetime fecha_hora
    varchar enlace_reunion
    enum estado
  }
  evaluaciones {
    int id_evaluacion PK
    int id_empresa FK
    varchar titulo
    varchar area
    int duracion_minutos
    json preguntas_json
  }
  respuestas_evaluacion {
    int id_respuesta PK
    int id_evaluacion FK
    int id_candidato FK
    json respuestas_json
    int puntaje_obtenido
  }
  mensajes {
    int id_mensaje PK
    int id_emisor FK
    int id_receptor FK
    int id_postulacion FK
    text contenido
    tinyint leido
  }
  auditoria_legal {
    int id_registro PK
    int id_usuario FK
    enum tipo_accion
    varchar ip_origen
    text detalle
    timestamp marca_tiempo
  }
  bitacora_agentes_ia {
    int id_log PK
    int id_usuario FK
    varchar nombre_agente
    text entrada_resumen
    text salida_resumen
    varchar modelo_usado
    timestamp fecha_ejecucion
  }
  tipo_cambio_bccr {
    int id_registro PK
    decimal compra
    decimal venta
    timestamp fecha_consulta
  }
  tokens_revocados {
    char jti PK
    int id_usuario FK
    datetime expira_en
    timestamp revocado_en
  }
  tokens_recuperacion {
    int id_token PK
    int id_usuario FK
    char token_hash UK
    datetime expira_en
    tinyint usado
  }
  documentos_rag {
    int id_fragmento PK
    int id_empresa FK
    varchar drive_file_id
    varchar nombre_documento
    enum categoria
    int numero_chunk
    text contenido
    timestamp fecha_sincronizacion
  }
  historial_entrevistas_ia {
    int id_mensaje PK
    int id_usuario FK
    int id_vacante
    enum rol
    text contenido
    timestamp fecha
  }
```

---

## 2. Diccionario de Datos (18 Tablas)

| # | Tabla | Propósito | Clave Primaria | Claves Foráneas / Índices Clave |
|---:|---|---|---|---|
| 1 | `roles` | Catálogo de roles RBAC (`candidato`, `reclutador`, `admin`). | `id_rol` | `UNIQUE(nombre)` |
| 2 | `usuarios` | Cuentas de acceso con hash bcrypt (`hash_clave`), asociación multi-tenant (`id_empresa` para staff) y estado (`activo`, `inactivo`, `eliminado`). | `id_usuario` | `FK id_rol -> roles`, `FK id_empresa -> empresas`, `UNIQUE(correo)` |
| 3 | `candidatos` | Perfil profesional 1:1 del candidato (cédula, teléfono, titular, resumen, habilidades JSON, PDF CV). | `id_candidato` | `FK UNIQUE id_usuario -> usuarios` |
| 4 | `empresas` | Registro de empresas contratantes y validación tributaria Hacienda CR. | `id_empresa` | `UNIQUE(cedula_juridica)` |
| 5 | `vacantes` | Ofertas laborales con salario CRC/USD, modalidad y estado (`Activa`, `Pausada`, `Cerrada`). | `id_vacante` | `FK id_reclutador -> usuarios`, `FK id_empresa -> empresas` |
| 6 | `postulaciones` | Relación candidato–vacante, etapa Kanban, `puntaje_ia` y `resumen_ia`. | `id_postulacion` | `FK id_vacante`, `FK id_candidato`, `UNIQUE(id_vacante, id_candidato)` |
| 7 | `vacantes_guardadas` | Favoritos de vacantes marcados por cada candidato. | `id_guardada` | `FK id_candidato`, `FK id_vacante`, `UNIQUE(id_candidato, id_vacante)` |
| 8 | `entrevistas` | Agenda de entrevistas virtuales/presenciales vinculadas a una postulación. | `id_entrevista` | `FK id_postulacion -> postulaciones` |
| 9 | `evaluaciones` | Pruebas técnicas por empresa generadas por reclutadores o por IA (calificadas en servidor). | `id_evaluacion` | `FK id_empresa -> empresas` |
| 10 | `respuestas_evaluacion` | Respuestas enviadas por candidatos y calificación obtenida. | `id_respuesta` | `FK id_evaluacion`, `FK id_candidato` |
| 11 | `mensajes` | Mensajería interna entre reclutadores y candidatos. | `id_mensaje` | `FK id_emisor`, `FK id_receptor`, `FK id_postulacion` |
| 12 | `auditoria_legal` | Trazabilidad inmutable de consentimientos y solicitudes ARCO (Ley N.º 8968). | `id_registro` | `FK id_usuario -> usuarios (ON DELETE SET NULL)` |
| 13 | `bitacora_agentes_ia` | Registro auditable de ejecuciones de los 10 agentes de IA (agente, modelo/proveedor, entrada, salida). | `id_log` | `FK id_usuario -> usuarios (ON DELETE SET NULL)` |
| 14 | `tipo_cambio_bccr` | Caché histórica de compra/venta USD/CRC consultada al BCCR. | `id_registro` | `INDEX(fecha_consulta)` |
| 15 | `tokens_revocados` | Lista de revocación real de JWT (`jti`) al ejecutar `POST /api/auth/logout`. | `jti` | `FK id_usuario -> usuarios (ON DELETE SET NULL)` |
| 16 | `tokens_recuperacion` | Tokens de un solo uso (SHA-256) para recuperación de contraseña vía SMTP. | `id_token` | `FK id_usuario -> usuarios`, `UNIQUE(token_hash)` |
| 17 | `documentos_rag` | Fragmentos indexados (Google Drive → MySQL RAG) con aislamiento multi-tenant (`id_empresa NULL` = global, numérico = privado de empresa) e índice `FULLTEXT(contenido, nombre_documento)`. | `id_fragmento` | `FK id_empresa -> empresas`, `INDEX(drive_file_id, categoria)` |
| 18 | `historial_entrevistas_ia` | Memoria persistente de conversaciones del Simulador de Entrevistas IA (`rol`: `user`/`assistant`). | `id_mensaje` | `FK id_usuario -> usuarios (ON DELETE CASCADE)` |
| 19 | `reportes_vacantes_postulaciones` | Snapshots diarios (retención de últimos 30 cortes por alcance) de vacantes disponibles y postulaciones para el dashboard del Administrador (`id_empresa NULL` = global). | `id` | `UNIQUE(alcance_clave, fecha_corte)`, `FK id_empresa -> empresas (ON DELETE CASCADE)` |
