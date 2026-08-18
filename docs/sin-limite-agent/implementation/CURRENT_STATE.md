# CURRENT_STATE.md — Estado actual del repositorio (contexto maestro)

Generado ejecutando únicamente `docs/sin-limite-agent/prompts/00_MASTER_PROMPT.md`, bajo las restricciones de la sesión: sin implementar funcionalidad, sin tocar `src/`, `package.json`/`package-lock.json`, `AGENTS.md`, `CLAUDE.md`, configuración, migraciones o Supabase remoto; sin instalar dependencias; sin commit ni push.

**Actualización posterior:** tras el `MASTER CONTEXT GATE: PASS`, el usuario emitió la Dirección Maestra — Decisión Arquitectónica Oficial, registrada como **ADR-013** en `14_DECISIONS.md`. Las secciones 14, 15 y 17 de este documento se actualizaron en consecuencia; el resto queda como diagnóstico técnico de solo lectura, sin cambios.

## 1. Commit y rama auditados

- Rama activa: `product/sin-limite-agent` (coincide con la rama obligatoria).
- Commit `HEAD`: `6ed9191189e71d2e69d9380422f9415ecc589266` — "Merge pull request #496 from ArnasDon/feat/466-mirror-inbound-media".
- `product/sin-limite-agent` y `main` apuntan al **mismo commit** (`6ed9191`); no hay divergencia de historial entre ambas, solo cambios en el árbol de trabajo (staged).
- Tracking: `product/sin-limite-agent` sigue a `origin/product/sin-limite-agent` y está al día con el remoto.
- Remotos configurados:
  - `origin` → `https://github.com/celsomanuel/Sin-Limite-Agent.git` (fetch/push)
  - `upstream` → `https://github.com/ArnasDon/wacrm.git` (fetch/push) — el fork original de WACRM.

## 2. Estado de Git

`git status` (staged, sin commitear):

- **Modificado:** `CLAUDE.md` (añade la línea `@docs/sin-limite-agent/CLAUDE_PRODUCT.md`).
- **Nuevos (staged):** todo `docs/sin-limite-agent/**` — specs `00`–`16`, `CLAUDE_PRODUCT.md`, `README.md`, `adr/README.md`, `implementation/README.md` e `implementation/CURRENT_STATE.md` (este archivo), los 12 prompts en `prompts/`, y la referencia visual en `reference-ui/` (`page.reference.tsx`, `styles.reference.css`, `README.md`).
- **Ningún archivo de `src/`, `supabase/`, `package.json`, `package-lock.json`, `AGENTS.md` ni configuración** aparece modificado.
- Working tree sin cambios adicionales sin trackear fuera de lo anterior. No hay nada del usuario que descartar o sobrescribir.
- Historial reciente (heredado de WACRM, mantenimiento activo): fixes de dependencias con vulnerabilidades (`nanoid`, `js-yaml`), CI que ahora reproduce migraciones contra Postgres real, mirror de medios entrantes a Storage, resumibilidad de broadcasts abandonados.

## 3. Stack y versiones reales

- Paquete: `wacrm@0.8.0` (nombre aún no cambiado — correcto, no se debe tocar `package.json` en esta fase).
- **Next.js** `16.2.12` (App Router) — `AGENTS.md` advierte que esta versión rompe compatibilidad con el conocimiento previo del modelo; su documentación vive en `node_modules/next/dist/docs/`, **no consultable ahora** porque `node_modules/` no está instalado (no se instaló, por restricción explícita de esta sesión).
- **React** `19.2.4`, **TypeScript** `^6` con `strict: true` en `tsconfig.json`, target `ES2017`, `moduleResolution: bundler`, alias `@/*` → `src/*`.
- **Tailwind CSS** `^4` + `shadcn` `4.16.2`, `tw-animate-css`, `class-variance-authority`, `tailwind-merge`.
- **Supabase**: `@supabase/supabase-js` `^2.107.0`, `@supabase/ssr` `^0.12.0`.
- **IA**: sin SDK de proveedor en `dependencies` (llamadas HTTP directas propias en `src/lib/ai/providers/{anthropic,openai}.ts`).
- **Flujos/automatizaciones**: `@dagrejs/dagre` `^3.1.0`, `@xyflow/react` `^12.11.2` (editor visual tipo nodo/edge), `@dnd-kit/*`.
- **i18n**: `next-intl` `^4.13.5`, carpeta `messages/`.
- **Otros**: `date-fns`, `recharts` (dashboard), `sonner` (toasts), `opus-recorder` (grabación de audio en cliente, sin pipeline de transcripción servidor asociado detectado).
- **Dev**: `eslint ^9` + `eslint-config-next`, `prettier ^3.9.6` + `prettier-plugin-tailwindcss`, `vitest ^4.1.10`.
- `engines.node >= 20.0.0`; `packageManager: npm@10.9.9` fijado.
- **`node_modules/` no está instalado** en este entorno de trabajo (verificado, no instalado por restricción de esta sesión).

## 4. Arquitectura encontrada

- **Monolito Next.js App Router** full-stack: UI (Server/Client Components) + rutas API (`src/app/api/**`) en el mismo proyecto, sin separación de servicios/workers independientes.
- Capas observadas dentro de `src/`:
  - `app/(auth)`, `app/(dashboard)` — UI autenticada y pública.
  - `app/api/**` — endpoints internos (whatsapp, ai, automations, flows, contacts, invitations, quick-replies, account) y API pública versionada `app/api/v1/**`.
  - `lib/**` — dominio y adaptadores: `whatsapp/`, `ai/` (+ `ai/providers/`), `automations/`, `flows/`, `conversations/`, `inbox/`, `contacts/`, `dashboard/`, `auth/`, `api/` (+ `api/v1/`), `api-keys/`, `media/`, `storage/`, `supabase/`, `webhooks/`.
  - `components/**` — UI por módulo (agents, automations, broadcasts, contacts, dashboard, flows, inbox, pipelines, settings, tremor, ui, presence, interactive).
- **No hay separación explícita de "gateway de canales" / "motor de conversaciones" / "runtime de agentes" / "workers"** como capas independientes descritas en `02_ARCHITECTURE.md`; toda la lógica vive en rutas API + `lib/` del mismo proceso Next.js. Los cron jobs existen como rutas HTTP (`api/automations/cron`, `api/flows/cron`), no como workers separados.
- **Servidor MCP independiente** en `mcp-server/` (paquete Node propio con su propio `package.json`, no forma parte del build de Next.js).
- Persistencia y autorización: 100% Supabase (Postgres + Auth + Storage + RLS), sin base de datos adicional.
- Sin Redis ni cola externa detectada; reintentos/idempotencia de broadcasts y webhooks se implementan directamente en Postgres (ver migraciones 037–038).

## 5. Módulos existentes

Módulos con ruta de UI y/o API propios, confirmados por estructura de directorios:

1. Autenticación (`(auth)/login|signup|forgot-password`, `join/[token]`).
2. Dashboard / métricas (`(dashboard)/dashboard`).
3. Bandeja / Inbox de WhatsApp (`(dashboard)/inbox`).
4. Contactos (`(dashboard)/contacts`) con etiquetas, campos personalizados, notas.
5. Pipelines / CRM tipo Kanban (`(dashboard)/pipelines`), deals.
6. Broadcasts con plantillas de Meta (`(dashboard)/broadcasts`).
7. Automatizaciones (`(dashboard)/automations`) — triggers, condiciones, esperas, webhooks.
8. Flows — constructor visual nodo/edge (`(dashboard)/flows`), con runs.
9. Agentes IA — configuración de asistente IA (`(dashboard)/agents`) (ver sección 10, alcance limitado).
10. Notificaciones (`(dashboard)/notifications`).
11. Configuración de cuenta/equipo/WhatsApp (`(dashboard)/settings`).
12. API pública `v1` con claves de API revocables (`app/api/v1/*`, `lib/api-keys/`).
13. Servidor MCP (`mcp-server/`), documentado en `docs/mcp.md`.

**No existen** como módulos propios (sin ruta ni tabla dedicada): supervisión/reasignación, agenda/reservas, catálogo multimedia, widget web embebible, Instagram/Facebook, integraciones personalizadas salientes, planes/cuotas/superadmin.

## 6. Tablas y migraciones existentes

- 39 migraciones en `supabase/migrations/`, de `001_initial_schema.sql` a `039_inbound_media_mirror.sql`. Numeración secuencial y consistente; ninguna marcada como editada retroactivamente (a confirmar con `git log` por archivo en Fase 0, no ejecutado aquí por ser diagnóstico adicional no solicitado).
- Extensión `vector` (pgvector) requerida y usada — comentario explícito en `030_ai_knowledge.sql` sobre activarla en Supabase hospedado.
- Tablas principales por dominio (agrupadas por migración de origen, sin listar exhaustivamente cada `ALTER`):
  - **Identidad/cuenta:** `profiles` (001), `accounts`, `account_members` (impliedas), `account_invitations` (017 `account_sharing`), `account_role` como enum plano (`owner/admin/agent/viewer`) — no hay tabla `roles`/`permissions` granular tipo RBAC.
  - **Contactos/CRM:** `contacts`, `tags`, `contact_tags`, `custom_fields`, `contact_custom_values`, `contact_notes`, `pipelines`, `pipeline_stages`, `deals` (001, 002).
  - **Conversaciones/mensajería:** `conversations`, `messages`, `whatsapp_config`, `message_templates` (001), con extensiones posteriores (035 `interactive_messages`, 036 `conversation_contact_dedup`, 039 `inbound_media_mirror`).
  - **Broadcasts:** `broadcasts`, `broadcast_recipients` (001), con endurecimiento en 003, 005, 037 (`webhook_broadcast_reliability`), 038 (`broadcast_resume`).
  - **Automatizaciones/flows:** `automations`, `automation_logs`, `automation_pending_executions`, `flows`, `flow_runs` (nombres inferidos de 017 `ALTER TABLE ... ADD COLUMN account_id`, definición original en migraciones intermedias no leídas línea por línea en esta pasada).
  - **IA:** `ai_configs` (029), `ai_knowledge_documents`, `ai_knowledge_chunks` con columna `embedding vector(1536)` (030), `ai_usage_log` (033), más ajustes en 031/032/033/034.
- `account_id` fue **añadido retroactivamente en la migración 017** (`account_sharing`) a prácticamente todas las tablas de negocio (`contacts`, `tags`, `custom_fields`, `contact_notes`, `conversations`, `whatsapp_config`, `message_templates`, `pipelines`, `deals`, `broadcasts`, `automations`, `automation_logs`, `automation_pending_executions`, `flows`, `flow_runs`), migrando datos existentes vía `profiles.user_id → profiles.account_id` antes de aplicar `NOT NULL`. No existe una columna `tenant_id` en ningún punto del esquema.
- No se ejecutaron migraciones, no se hizo `supabase db reset` ni se conectó a ningún proyecto Supabase remoto o local en esta sesión.

## 7. Auth, cuentas, usuarios, roles y RLS

- Autenticación vía **Supabase Auth** (`auth.users`), con `profiles` vinculado 1:1.
- Modelo de organización = **`accounts`** (instalación de una empresa), no `tenants` multiempresa SaaS. Cada `profile` pertenece a **una sola** `account` vía `profiles.account_id` + `profiles.account_role`.
- Roles: enum plano `account_role_enum` con jerarquía ordinal fija — `viewer(1) < agent(2) < admin(3) < owner(4)` (`src/lib/auth/roles.ts`, migración 017). **No hay permisos granulares** por acción (no existe algo equivalente a `conversation.reassign` o `agent.publish`); las capacidades se derivan de predicados hardcodeados (`canManageMembers`, `canEditSettings`, `canSendMessages`, `canViewOnly`, `canDeleteAccount`, `canTransferOwnership`), todos basados solo en rango de rol.
- Función SQL de autorización central: `is_account_member(account_id, min_role)` (`SECURITY DEFINER`, migración 017) — usada como base de casi todas las políticas RLS.
- RLS está **activada tabla por tabla** desde la migración 001 (`ALTER TABLE ... ENABLE ROW LEVEL SECURITY`), inicialmente basada en `auth.uid() = user_id`, y luego reforzada con `is_account_member(account_id, ...)` a partir de la migración 017.
- No hay `departments`/colas de equipo, ni tabla de permisos por módulo/feature independiente de plan (ver sección 14).
- No se leyeron ni imprimieron secretos; solo se listaron **nombres** de variables en `.env.local.example` (`NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY`, `ENCRYPTION_KEY`, `META_APP_SECRET`, `NEXT_PUBLIC_SITE_URL`, `NEXT_PUBLIC_APP_LOCALE`). No existe `.env.local` en el árbol de trabajo.

## 8. Conversaciones, asignaciones y atención humana

- Tabla `conversations` (migración 001): `user_id` (creador original), `contact_id`, `status` (`open/pending/closed`), `assigned_agent_id`, `last_message_text`, `last_message_at`, `unread_count`. `account_id` se añadió después (017).
- ~~**`assigned_agent_id` no implementa propiedad humana de conversación**: se usa exclusivamente para enrutar qué configuración de **agente IA** (`ai_configs`/handoff) aplica... No se encontró ningún uso de `assigned_agent_id` como "propietario humano".~~ **Corregido en la auditoría física de Fase 0 (`PHASE_0_AUDIT.md` §9, formalizado en ADR-014 de `14_DECISIONS.md`):** esta conclusión, basada en un grep parcial, era incorrecta. `assigned_agent_id` **sí implementa hoy la propiedad humana** de la conversación — es un `uuid` que referencia a `auth.users` (evidencia: `supabase/migrations/027_notifications.sql:6-8,78,86-87`, `src/components/inbox/message-thread.tsx:842-891`, `src/lib/ai/auto-reply.ts:72-77`, `src/components/inbox/ai-thread-banner.tsx:118-125`). El campo de handoff de IA es en realidad `ai_configs.handoff_agent_id` (también humano, no un "agente IA"). No existe ningún campo que represente un agente IA asignado.
- **No existe** ningún RPC ni lógica de `claim_conversation`, `reassign_conversation`, compare-and-set de propietario, ni bloqueo de compositor por no-propietario. Búsquedas de `assigned_to`, `claim`, `owner` sobre `src/lib/conversations/` y `src/lib/inbox/conversations.ts` no arrojaron resultados.
- RLS de `conversations`/`messages` en el esquema original es por `account`/`user_id` (visibilidad compartida dentro de la cuenta), **no por propietario único** — cualquier miembro con rol ≥ `agent` puede, en principio, escribir en cualquier conversación de la cuenta (pendiente confirmar con lectura completa de políticas 017+ en Fase 0/3).
- `messages`: `sender_type` limitado a `customer | agent | bot` (no distingue empleado individual de "bot"/IA con más granularidad), `sender_id` (nullable, sin foreign key declarada en 001), sin columnas de snapshot de nombre/rol del remitente (`sender_display_name_snapshot`, `sender_role_snapshot` no existen).
- **Conclusión (corregida por `PHASE_0_AUDIT.md` §9/§19 y ADR-014):** `assigned_agent_id` es el asiento físico real de la propiedad humana hoy, pero **sin exclusividad forzada por RLS, sin claim atómico y sin historial de reasignación**. El requisito no negociable "una conversación tiene como máximo un propietario humano activo" con claim/reasignación atómicos y autoría por nombre inmutable **no está cubierto hoy**, pero es trabajo de **corregir/extender** el campo físico existente, no de crear una propiedad humana desde cero.

## 9. WhatsApp Cloud API y webhooks

- Adaptador oficial ya implementado en `src/lib/whatsapp/`: `meta-api.ts` (envío), `webhook-signature.ts` (verificación HMAC de firma), `template-*.ts` (ciclo de vida, validadores, componentes, envío, normalización de estado), `broadcast-core.ts`/`broadcast-resume.ts` (envío masivo con reanudación), `interactive.ts` (botones/listas), `phone-utils.ts`, `registration.ts`, `resolve-conversation.ts`, `mirror-inbound-media.ts` (copia medios entrantes a Storage propio antes de que expiren en Meta — feature reciente, PR #496), `encryption.ts` (cifrado de tokens).
- Ruta de webhook: `app/api/whatsapp/webhook` (no leída línea por línea en esta pasada); rutas asociadas `api/whatsapp/{send,react,media/[mediaId],config,config/verify-registration,templates,templates/[id],templates/submit,templates/sync,broadcast,broadcast/[id]}`.
- Cobertura amplia de pruebas unitarias junto a cada módulo (`*.test.ts`), incluida firma de webhook, resumibilidad y mirror de medios.
- Migraciones 037 (`webhook_broadcast_reliability`) y 038 (`broadcast_resume`) sugieren que ya hubo trabajo dedicado de idempotencia/reintentos sobre outbound; no se confirmó en esta pasada si existe una tabla `channel_events` genérica con clave idempotente por evento entrante equivalente a la del modelo objetivo (`03_SUPABASE_DATA_MODEL.md`), ni un patrón "outbox" formalizado fuera de WhatsApp.
- No se encontró ningún adaptador para Instagram, Facebook o widget web (búsqueda de "instagram"/"facebook" en `src/` sin resultados).

## 10. IA, proveedores, prompts y conocimiento

- Abstracción de proveedor ya existe: `src/lib/ai/providers/{anthropic,openai,shared}.ts` — capa común mínima, sin streaming ni circuit breaker confirmados (no verificado en detalle).
- **Un único `ai_configs` por cuenta** (`UNIQUE`-like: `loadAiConfig` hace `.eq('account_id', accountId).maybeSingle()`), con: `provider`, `model`, `api_key` (cifrada), `system_prompt` (texto plano, **sin versionado**), `is_active`, `auto_reply_enabled`, `auto_reply_max_per_conversation`, `handoff_agent_id`, `embeddings_api_key`. Es decir: **un solo "agente" por cuenta**, no una colección de agentes configurables con nombre, versión publicada, herramientas propias o canales asignables.
- Funcionalidad presente: auto-reply con tope por conversación (`auto-reply.ts`), handoff humano (`handoff.ts`), simulador (`api/ai/playground`), prueba (`api/ai/test`), uso/costo (`api/ai/usage`, `ai_usage_log`), generación de borrador (`draft.ts`/`generate.ts`), consulta (`query.ts`), contexto (`context.ts`), chunking (`chunk.ts`), embeddings (`embeddings.ts`).
- Conocimiento: `ai_knowledge_documents` + `ai_knowledge_chunks` (migración 030) con `fts tsvector` (texto completo) y `embedding vector(1536)` opcional, búsqueda híbrida vía función SQL con `account_id` — coincide parcialmente con el RAG objetivo, pero **una sola base de conocimiento implícita por cuenta**, sin múltiples bases nombradas, sin modo `always/automatic/manual/restricted`, sin versión activa explícita separada del documento.
- **No existe**: versionado de prompt (draft/publish), múltiples agentes con nombre/rol propio, coordinador + subagentes, herramientas estructuradas con JSON Schema y aprobación humana, ni pipeline de audio (transcripción) o imagen (OCR/visión) del lado servidor — `opus-recorder` en dependencies sugiere grabación de voz en el cliente, pero no se halló procesamiento de transcripción asociado en `lib/ai` o `lib/media`.
- No se solicitó ni mostró ninguna API key ni valor cifrado.

## 11. CRM, pipelines y automatizaciones

- **CRM básico ya cubierto**: `contacts`, `tags`/`contact_tags`, `custom_fields`/`contact_custom_values`, `contact_notes`, `pipelines`/`pipeline_stages`/`deals` (Kanban), todo con UI en `(dashboard)/pipelines` y `(dashboard)/contacts`, y lógica en `src/lib/contacts/`, `src/components/pipelines/`.
- **Automatizaciones visuales cubiertas**: `(dashboard)/automations` (+ `[id]/edit`, `[id]/logs`, `new`) sobre `automations`/`automation_logs`/`automation_pending_executions`, motor en `src/lib/automations/engine.ts`, ejecución programada vía `api/automations/cron` y `api/automations/engine`.
- **Constructor de flujos aparte** (`(dashboard)/flows`, `flows`/`flow_runs`, `src/lib/flows/engine.ts`, `@xyflow/react` + `@dagrejs/dagre` para el layout del grafo) — parece ser un segundo motor de reglas visual distinto de "automations"; su relación exacta (¿reemplaza, coexiste, se fusionan?) no quedó resuelta en esta pasada y debe aclararse en Fase 0/Fase 6, ya que `07_BUSINESS_MODULES.md` pide un único motor de automatizaciones/seguimientos.
- **No existen**: agenda/reservas, catálogo multimedia, seguimientos (follow-ups) con motivo/consentimiento/plantilla como entidad propia — lo más cercano es `auto_reply_max_per_conversation` y las automatizaciones genéricas, que no modelan explícitamente el "seguimiento" descrito en `07_BUSINESS_MODULES.md`.

## 12. Capacidades de Sin Límite Agent que WACRM ya cubre completamente

- Bandeja de WhatsApp sobre Meta Cloud API oficial, con firma de webhook verificada.
- Contactos + etiquetas + campos personalizados + notas.
- Pipeline/CRM tipo Kanban con oportunidades (`deals`) vinculadas a conversaciones/contactos.
- Broadcasts con plantillas Meta, seguimiento de entrega/lectura, reanudación de campañas abandonadas.
- Automatizaciones visuales (triggers, condiciones, esperas, webhooks) — al menos un motor (`automations`), posiblemente dos (`flows`, a reconciliar).
- Cifrado de tokens/API keys en reposo (`ENCRYPTION_KEY`, `src/lib/whatsapp/encryption.ts`).
- API REST pública versionada (`/api/v1`) con claves de API revocables.
- Servidor MCP para pilotar el CRM desde asistentes IA externos.
- Roles de cuenta con jerarquía simple (owner/admin/agent/viewer) e invitaciones por link.
- Cuentas de equipo compartidas con transferencia de propiedad (`transfer-ownership`).

## 13. Capacidades que cubre parcialmente

- **Asistente de respuesta IA con handoff**: existe, pero como **un único agente por cuenta**, sin versionado de prompt, sin múltiples agentes nombrados, sin herramientas estructuradas ni coordinador/subagentes.
- **Conocimiento/RAG**: existe búsqueda híbrida (texto completo + pgvector) sobre documentos, pero sin múltiples bases nombradas, sin binding por agente/modo, sin versión activa explícita separada del original.
- **RLS y aislamiento**: existe y se aplica de forma consistente, pero aislado por **`account`** (instalación única), no por **`tenant`** multiempresa SaaS — el mecanismo (RLS + función `is_account_member`) es reutilizable como patrón, pero el modelo de datos debe extenderse, no solo renombrarse.
- **Permisos/roles**: hay jerarquía de rol, pero no permisos granulares por acción ni departamentos/colas.
- **Automatizaciones/seguimientos**: motor genérico de triggers/condiciones existe (posiblemente duplicado en dos subsistemas `automations`/`flows`), pero no el concepto específico de "seguimiento" con motivo/consentimiento/cancelación automática descrito en `07_BUSINESS_MODULES.md`.
- **Idempotencia de webhooks/outbound**: hay trabajo dedicado para broadcasts de WhatsApp (037/038), pero no se confirmó un patrón outbox/`channel_events` genérico y transversal a todos los dominios.
- **API pública/eventos**: existe `/api/v1` con recursos de conversaciones/mensajes/contactos/broadcasts, pero no el catálogo completo de recursos ni el patrón de eventos de dominio (`conversation.claimed`, `booking.created`, etc.) de `10_API_EVENTS_INTEGRATIONS.md`.

## 14. Capacidades que no cubre

- Multiempresa real con aislamiento centralizado por tenant. **Actualización (ADR-013):** el modelo comercial ya no es una brecha abierta — se decidió que el tenant lógico se mapea físicamente sobre `accounts`/`account_id`, sin crear `tenant_id` paralelo. Lo que sigue pendiente no es la decisión de producto, sino la **verificación técnica**: confirmar si `account_id`/`accounts` soporta correctamente usuarios en múltiples cuentas, superadmin de plataforma separado de owner/admin/agent/viewer, y cuotas/planes por cuenta (ver sección 15).
- Propietario humano único por conversación con exclusividad forzada por RLS, claim atómico, bloqueo de compositor para no propietarios, reasignación auditada. **Corregido por ADR-014 (`14_DECISIONS.md`):** el destino canónico `assigned_membership_id` no es una columna desconectada; se alcanza por backfill desde la ya existente `assigned_agent_id` (que hoy ya representa al propietario humano) y una ventana de compatibilidad con retiro gradual de la columna legacy.
- Autoría inmutable por snapshot de nombre/rol del empleado en cada mensaje.
- Vista de supervisión (todas las conversaciones del tenant, carga por empleado, SLA, reasignación con motivo).
- Departamentos/colas operativas.
- Permisos granulares por acción (RBAC fino) más allá de la jerarquía de rol.
- Agenda, disponibilidad, reservas, recursos, recordatorios.
- Catálogo multimedia (productos/platos/propiedades/servicios) con precio, variantes, disponibilidad.
- Multimodalidad servidor: transcripción de audio, OCR/visión de imagen, pipeline de documentos versionado más allá de knowledge base básica.
- Datasets estructurados tipo Excel/CSV de gran volumen (~14k filas) con índice consultable.
- Múltiples agentes IA nombrados, versionado de prompt, coordinador + subagentes, herramientas con JSON Schema y aprobación humana.
- Widget web embebible.
- Instagram y Facebook (DMs, comentarios, publicaciones, campañas).
- Integraciones personalizadas salientes con allowlist de hosts, protección SSRF, credenciales por conexión.
- Planes, cuotas, feature flags por tenant/rol/usuario, superadministración de plataforma.
- Auditoría transversal inmutable (`audit_events`) y outbox genérico multi-dominio.
- Marca "Sin Límite Agent" (branding, identidad, navegación) — el producto actual se presenta como plantilla self-host "wacrm", orientada a despliegue en Hostinger.

## 15. Riesgos, dudas y posibles conflictos

**Conflicto de arquitectura self-hosted vs. SaaS — RESUELTO (ADR-013, `14_DECISIONS.md`):**
El README y el modelo de datos actual describen un producto self-hosted de instalación única por cliente ("Fork it, brand it, host it", despliegue recomendado en Hostinger). El usuario resolvió oficialmente este conflicto: **Sin Límite Agent es un SaaS centralizado multiempresa** — una sola aplicación y una plataforma de datos compartida, con aislamiento estricto. El README de WACRM queda como descripción de la base upstream heredada, no como modelo comercial vigente, y no se modifica. Cada empresa cliente es un tenant lógico, mapeado físicamente en esta etapa sobre `accounts`/`account_id`, sin crear `tenant_id` paralelo mientras `account_id` sea suficiente. Esta decisión ya no es una duda bloqueante.

**Pendiente técnico derivado de ADR-013 (no es una decisión abierta, es verificación):**
Confirmar si `accounts`/`account_id`, tal como existen hoy, soportan correctamente: (a) un usuario con membresía explícita en más de una cuenta; (b) un rol de superadministrador de plataforma separado y transversal a `owner/admin/agent/viewer`; (c) planes, cuotas y feature flags aplicados por cuenta. Esta verificación corresponde a `01_AUDIT_WACRM.md`/`03_AUTH_RLS_ENTITLEMENTS.md`, no a este documento.

**Otros riesgos/dudas:**
- Propiedad de conversación humana es una construcción **nueva**, no una extensión: el riesgo de introducir condiciones de carrera (dos empleados enviando a la vez) es alto si se implementa sin la disciplina de compare-and-set descrita en `04_SECURITY_MULTI_TENANCY_RLS.md`.
- Posible **duplicación de motores** de reglas (`automations` vs `flows`) — antes de construir "seguimientos" en Fase 6 hay que decidir si se consolidan o se mantienen ambos con roles distintos.
- `node_modules/` no instalado en este entorno: no fue posible ejecutar `lint`/`typecheck`/`test`/`build` en esta sesión (instalar dependencias está fuera del alcance permitido aquí).
- `AGENTS.md` exige leer `node_modules/next/dist/docs/` antes de escribir código sobre Next.js 16; hoy esa documentación no es accesible sin instalar dependencias.
- No se verificó si el proyecto Supabase de desarrollo/staging referenciado por `.env.local.example` existe o es accesible; no se intentó ninguna conexión (prohibido explícitamente).
- El artifact de referencia visual (`docs/sin-limite-agent/reference-ui/`) apunta a una URL externa no cargada en esta sesión; su contenido de estilos aún no se comparó campo a campo contra los componentes reales.
- No se auditaron aún vulnerabilidades, código muerto ni dependencias inseguras más allá de lo que ya arreglaron los commits recientes (`nanoid`, `js-yaml`) — corresponde a `01_AUDIT_WACRM.md`.
- Ningún hallazgo de esta sesión implica que el fork sea inseguro por defecto; simplemente aún no fue auditado con ese objetivo.

## 16. Comandos disponibles para lint, typecheck, test y build

Declarados en `package.json` (no ejecutados en esta sesión salvo intento fallido de `typecheck`, que confirmó la ausencia de `node_modules`):

| Propósito | Comando |
|---|---|
| Desarrollo | `npm run dev` (`next dev`) |
| Build de producción | `npm run build` (`next build`) |
| Servir build | `npm run start` (`next start`) |
| Lint | `npm run lint` (`eslint`) |
| Verificación de tipos | `npm run typecheck` (`tsc --noEmit`) |
| Formato (aplicar) | `npm run format` (`prettier --write .`) |
| Formato (verificar) | `npm run format:check` (`prettier --check .`) |
| Pruebas | `npm test` (`vitest run`) |
| Pruebas en watch | `npm run test:watch` (`vitest`) |

CI existente en `.github/workflows/`: `ci.yml` (pipeline general) y `migrations.yml` (aplica las migraciones contra un Postgres real, según el commit "ci: replay migrations against a real Postgres"). Ninguno de estos workflows fue disparado ni inspeccionado línea por línea en esta pasada.

## 17. Recomendación de siguiente fase

La decisión de arquitectura que bloqueaba el avance (self-host vs. SaaS multiempresa) ya está resuelta como ADR-013. La siguiente fase natural es `01_AUDIT_WACRM.md` (auditoría completa: licencia, stack, seguridad, código muerto, ejecución real de `lint`/`typecheck`/`test`/`build` tras instalar dependencias), que debe incluir explícitamente la verificación técnica pendiente descrita en la sección 15 (si `accounts`/`account_id` soportan multi-cuenta por usuario, superadmin transversal y cuotas por cuenta), seguida de `02_FOUNDATION_SUPABASE.md`. No se recomienda saltar directamente a `03_AUTH_RLS_ENTITLEMENTS.md` sin antes completar la auditoría base: el hallazgo estructural sobre la propiedad humana de conversación (sección 8) requiere corregir/extender el campo físico existente `assigned_agent_id` — no crear una propiedad humana desde cero. **Corregido por `PHASE_0_AUDIT.md` §9 y ADR-014 (`14_DECISIONS.md`):** el destino canónico `assigned_membership_id` se alcanza por backfill desde `assigned_agent_id` (que hoy ya representa al propietario humano, no al agente IA) y retiro gradual de la columna legacy, no mediante una columna desconectada.

---

**MASTER CONTEXT GATE: PASS**

Contexto maestro leído y verificado en su totalidad (AGENTS.md, CLAUDE.md, CLAUDE_PRODUCT.md, orden de lectura completo `00`–`16`, prompt maestro). Repositorio inspeccionado en modo solo lectura, sin infringir ninguna restricción de la sesión. El `PASS` cubrió exclusivamente la finalización de ese contexto/diagnóstico.

**Actualización — SAAS ARCHITECTURE DECISION GATE: PASS**

El usuario resolvió el conflicto de arquitectura señalado en la sección 15 mediante ADR-013 (`14_DECISIONS.md`): Sin Límite Agent es un SaaS centralizado multiempresa, con `accounts`/`account_id` como límite físico inicial del tenant lógico. Esta decisión ya no bloquea el avance a `01_AUDIT_WACRM.md`; queda como trabajo de esa fase (no como duda abierta) la verificación técnica de si `account_id` soporta todos los casos de multiempresa centralizada.
