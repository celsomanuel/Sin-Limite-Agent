# Modelo de datos Supabase

> Este documento expresa el modelo objetivo. No autoriza crear tablas duplicadas. La Fase 0 debe mapear cada entidad contra el esquema Supabase existente de WACRM y decidir `reutilizar`, `extender`, `renombrar lógicamente` o `crear`. Las migraciones históricas de WACRM no se editan.

> **ADR-013 (ver `14_DECISIONS.md`):** en todo este documento, "tenant" es el concepto **lógico** de empresa cliente. El mapeo **físico** inicial de ese tenant es la tabla `accounts` y su columna `account_id`, ya existentes. Cuando este documento describe `tenants`/`tenant_id` como entidades objetivo, no se debe crear una tabla `tenants` ni una columna `tenant_id` paralelas mientras `accounts`/`account_id` puedan cumplir correctamente el aislamiento — se reutiliza/extiende `accounts`, no se duplica. Esto no autoriza tampoco un reemplazo global ciego de la palabra "tenant" por "account" en este archivo; cada mención se resuelve caso por caso al ejecutar la fase correspondiente.

## Convenciones

- Identificadores UUID generados por servidor.
- `tenant_id NOT NULL` en toda tabla de negocio — físicamente, hoy, esto es `account_id NOT NULL` (ver ADR-013). No crear una columna `tenant_id` adicional mientras `account_id` sea suficiente.
- Timestamps UTC: `created_at`, `updated_at` y, cuando aplique, `deleted_at`.
- Borrado lógico solo donde sea necesario; archivos y embeddings requieren proceso de purga.
- Foreign keys explícitas, índices compuestos y restricciones únicas.
- JSONB únicamente para payloads variables, snapshots o metadatos; no reemplaza relaciones centrales.

## Esquema de identidad

### `tenants` (mapeado físicamente a `accounts`, ver ADR-013)

Organización cliente. Campos objetivo: nombre, slug, vertical, zona horaria, moneda, estado, plan y configuración. La Fase correspondiente debe mapear cada campo contra la tabla `accounts` existente y extenderla con `ALTER TABLE` hacia adelante donde falte un campo — no crear una tabla `tenants` nueva mientras `accounts` sea suficiente.

### `profiles`

Perfil vinculado a `auth.users`. No almacenar contraseña.

### `tenant_memberships`

Relación usuario-tenant. Incluye estado, nombre visible dentro de la empresa, cargo y última actividad.

### `roles`, `permissions`, `role_permissions`, `membership_roles`

RBAC por tenant. Permisos granulares como `conversation.read_all`, `conversation.reassign`, `agent.publish`.

### `departments`, `department_members`

Colas y equipos operativos.

## Canales e identidad externa

### `channel_accounts`

Cuenta conectada: WhatsApp, webchat, Instagram, Facebook u otro adaptador. Guarda identificadores externos, estado y referencias a secretos; nunca secretos en claro.

### `external_contacts`

Identidad del cliente dentro de una cuenta de canal.

Restricción recomendada:

`UNIQUE (tenant_id, channel_account_id, external_contact_key)`

### `contacts` y `contact_identities`

Contacto canónico del CRM y sus identidades por canal. La unificación entre canales debe ser explícita, reversible y auditada.

### `channel_events`

Payload bruto, firma verificada, estado y clave idempotente.

## Conversaciones

### `conversations`

Campos principales:

- `tenant_id`
- `contact_id`
- `channel_account_id`
- `external_thread_id`
- `status`
- `control_mode`: `ai`, `human`, `paused`, `closed`
- `assigned_department_id`
- `assigned_membership_id`
- `priority`
- `sla_due_at`
- `last_message_at`
- `resolved_at`
- `resolution_code`

Restricciones:

- Un único `assigned_membership_id` activo.
- En modo humano, solo el propietario o una operación explícita de supervisor puede enviar.
- La identidad de conversación incluye tenant, cuenta de canal e hilo externo.
- `assigned_membership_id` (propietario humano) es el destino canónico futuro de la propiedad humana; su predecesor físico es la columna ya existente `assigned_agent_id`, que **hoy referencia a un usuario humano de `auth.users`** (no a un agente IA — confirmado físicamente en `docs/sin-limite-agent/implementation/PHASE_0_AUDIT.md` §9 y corregido en ADR-014, `14_DECISIONS.md`). No se trata de dos propietarios humanos simultáneos: `assigned_membership_id` se puebla por backfill desde `assigned_agent_id` (buscando la membresía cuyo `account_id`/`user_id` coincidan), `assigned_agent_id` se conserva temporalmente como campo legacy con lectura de fallback durante la ventana de compatibilidad, y se retira en una migración posterior cuando ya no tenga consumidores (ver ADR-014, sección "Plan de migración").

### `messages`

Campos:

- `conversation_id`
- `direction`: inbound/outbound/internal
- `sender_type`: contact/ai/user/system
- `sender_user_id`
- `sender_membership_id`
- `sender_display_name_snapshot`
- `sender_role_snapshot`
- `content_type`
- `text_body`
- `reply_to_message_id`
- `external_message_id`
- `provider_timestamp`
- `delivery_status`
- `ai_run_id`
- `metadata`

El snapshot de nombre asegura que el historial conserve quién escribió aun si el empleado cambia su nombre posteriormente.

### `message_attachments`

Archivos privados, tipo MIME, tamaño, hash, bucket, path, resultado antivirus, OCR/transcripción y política de retención.

### `conversation_assignments`

Historial de asignaciones: anterior, nuevo propietario, departamento, actor, motivo y timestamp.

### `conversation_notes`

Notas internas con autor; nunca se transforman en mensajes salientes.

### `conversation_participants` y `conversation_presence`

Observadores, colaboradores y presencia efímera. La presencia no otorga permiso de envío.

## Agentes

### `agents`

Identidad lógica, estado, tipo coordinador/especialista y versión publicada.

### `agent_versions`

Prompt, proveedor, modelo, parámetros, guardrails, límites, checksum, autor, fecha de publicación y estado.

### `agent_channels`

Canales donde puede operar el agente.

### `agent_tools`, `tool_definitions`, `agent_tool_bindings`

Herramientas disponibles y configuración por agente.

### `agent_links`

Conexión coordinador-subagente con intención, prioridad, presupuesto y máximo de saltos.

### `agent_runs`, `agent_steps`, `tool_executions`

Ejecución auditable: modelo, tokens, costo, latencia, estado y resultado de herramientas. No almacenar razonamiento interno privado.

## Conocimiento

### `knowledge_bases`

Base lógica con dominio, descripción, confidencialidad y estado.

### `knowledge_sources`

Documento, web, FAQ, tabla o API.

### `knowledge_source_versions`

Archivo original, hash, texto extraído, estado de procesamiento y versión.

### `knowledge_chunks`

Fragmentos, metadatos, token count y embedding vectorial.

### `agent_knowledge_bindings`

Asignación many-to-many con modo `always`, `automatic`, `manual`, `restricted` y prioridad.

### `structured_datasets`, `dataset_fields`, `dataset_records`

Datos importados desde Excel/CSV que requieren filtros exactos. Para grandes volúmenes puede usarse una tabla física por tipo de dataset o esquema controlado, no JSONB indiscriminado.

## CRM

- `pipelines`
- `pipeline_stages`
- `opportunities`
- `opportunity_stage_history`
- `activities`
- `tasks`
- `tags`
- `contact_tags`
- `custom_field_definitions`
- `custom_field_values`

## Agenda

- `locations`
- `resources`
- `services`
- `staff_services`
- `availability_rules`
- `availability_exceptions`
- `bookings`
- `booking_participants`
- `booking_status_history`

Crear restricción de solapamiento para recursos o validación transaccional equivalente.

## Catálogo

- `catalogs`
- `catalog_items`
- `catalog_variants`
- `catalog_media`
- `catalog_prices`
- `inventory_snapshots` o adaptador externo
- `item_availability`

## Automatizaciones e integraciones

- `automation_definitions`
- `automation_versions`
- `automation_runs`
- `scheduled_jobs`
- `integration_connections`
- `integration_credentials`
- `integration_actions`
- `webhook_subscriptions`
- `webhook_deliveries`

## Planes y consumo

- `features`
- `plans`
- `plan_features`
- `tenant_feature_overrides`
- `role_feature_permissions`
- `user_feature_overrides`
- `agent_capabilities`
- `usage_counters`
- `usage_events`
- `quota_reservations`

## Auditoría y operaciones

- `audit_events`
- `outbox_events`
- `processed_events`
- `dead_letter_jobs`
- `security_events`
- `support_access_sessions`

## Índices críticos

- Mensajes: `(tenant_id, conversation_id, provider_timestamp, created_at)`.
- Conversaciones: `(tenant_id, assigned_membership_id, status, last_message_at DESC)`.
- Cola: `(tenant_id, assigned_department_id, assigned_membership_id, priority, sla_due_at)`.
- Contactos: búsqueda normalizada por teléfono, email y nombre.
- Webhooks: unique por `(channel_account_id, external_event_id)`.
- Vectores: HNSW o IVFFlat según volumen y patrón, más filtros por tenant/base/estado.
- Automatizaciones: estado y `run_at`.

## Migraciones

- Una migración por cambio coherente.
- Nunca editar una migración ya aplicada.
- Añadir funciones, triggers y políticas RLS en archivos versionados.
- Datos semilla separados de datos demo.
- Cada migración debe tener prueba de aplicación sobre base vacía y upgrade desde versión anterior.
