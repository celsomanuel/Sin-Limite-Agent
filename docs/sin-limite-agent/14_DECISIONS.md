# 14. Registro inicial de decisiones

Este documento inicia los ADR del producto. Claude Code debe crear un archivo nuevo en `docs/sin-limite-agent/adr/` cuando una decisión cambie arquitectura, seguridad o compatibilidad.

## ADR-001 — Supabase como plataforma de datos

**Estado:** aceptada.

Usar Supabase Postgres, Auth, Storage, Realtime, Edge Functions cuando convenga y `pgvector`. La lógica crítica no se delega únicamente al cliente: vive en SQL seguro, RPC, backend o workers.

## ADR-002 — Multiempresa desde la primera migración

**Estado:** aceptada.

Toda entidad propiedad de un cliente incluye `tenant_id` directo o una relación inequívoca. RLS es obligatoria y se prueba automáticamente.

## ADR-003 — Propietario humano único

**Estado:** aceptada.

Una conversación puede tener cero o un propietario humano activo. Claim y transferencia son atómicos. Otros empleados pueden leer solo si el permiso lo permite, pero no responder.

## ADR-004 — Autor de mensajes inmutable

**Estado:** aceptada.

Cada mensaje guarda `sender_type`, referencia opcional al emisor y snapshots de nombre/rol. Así el historial conserva quién respondió aunque cambie el perfil o el usuario sea desactivado.

## ADR-005 — Evento canónico omnicanal

**Estado:** aceptada.

Cada adaptador transforma payloads externos en un evento interno estable. La lógica de negocio no depende directamente del formato de WhatsApp, Instagram, Facebook o widget.

## ADR-006 — APIs oficiales para producción

**Estado:** aceptada.

WhatsApp Cloud API y APIs oficiales disponibles son el objetivo de producción. Cualquier conector heredado no oficial debe quedar encapsulado, marcado como riesgo y poder reemplazarse sin modificar el dominio.

## ADR-007 — Conocimiento versionado

**Estado:** aceptada.

Archivos y fuentes generan versiones. Solo versiones activas participan en RAG. Reemplazar un documento no borra inmediatamente el historial técnico necesario para auditoría y rollback.

## ADR-008 — Coordinación explícita de agentes

**Estado:** aceptada.

Un agente coordinador puede consultar subagentes solo si están habilitados como herramientas y tienen alcance definido. No existe comunicación libre e ilimitada entre agentes.

## ADR-009 — Entitlements en servidor

**Estado:** aceptada.

Planes, cuotas y módulos se validan en el backend o base de datos; ocultar un botón no constituye control de acceso.

## ADR-010 — Sin marca blanca inicial

**Estado:** aceptada.

La primera versión se presenta como **Sin Límite Agent**. No se priorizan dominios, logotipos, colores o remitentes personalizados por tenant.

## ADR-011 — Outbox para efectos externos

**Estado:** aceptada.

Envíos a canales, automatizaciones, webhooks e integraciones se producen desde eventos persistidos y jobs idempotentes. Una transacción de negocio no depende de una API externa en línea.

## ADR-012 — Aprobación humana para publicaciones

**Estado:** propuesta inicial.

Las publicaciones sociales generadas por IA requieren aprobación humana por defecto. Una empresa puede habilitar autopublicación solo mediante permiso y política explícita.

## ADR-013 — SaaS centralizado y `accounts` como tenant físico inicial

**Estado:** aceptada.

Sin Límite Agent es un SaaS centralizado multiempresa: una sola aplicación y una única plataforma de datos compartida, con aislamiento estricto entre empresas clientes. Cada empresa cliente es un **tenant lógico**. En esta etapa, el tenant lógico se mapea sobre la tabla física `accounts` y su columna `account_id`, ya existentes en el esquema heredado de WACRM. No se crea un `tenant_id` paralelo ni se renombra masivamente `account_id` mientras `account_id` pueda cumplir correctamente el aislamiento exigido en `04_SECURITY_MULTI_TENANCY_RLS.md`. Cualquier evolución posterior de este mapeo (columna renombrada, tabla `tenants` propia, etc.) requiere primero auditar si `account_id` es insuficiente y luego un ADR explícito que reemplace o extienda esta decisión — nunca una reinterpretación implícita.

Reglas asociadas:

- Un usuario accede únicamente a las cuentas donde tiene membresía explícita; el modelo admite usuarios vinculados a más de una cuenta cuando exista autorización explícita para cada una.
- El superadministrador de plataforma es un rol separado de la jerarquía owner/admin/agent/viewer de cada cuenta; opera entre cuentas bajo controles y auditoría propios, nunca como un rol más dentro de una cuenta.
- Planes, cuotas, módulos y feature flags se aplican por `account`/tenant.
- El aislamiento se exige igualmente en las cuatro capas ya definidas (resolución de tenant, filtros en casos de uso, RLS en Postgres, aislamiento de Storage), usando `account_id` como clave física de aislamiento.
- ~~`assigned_agent_id` en `conversations` continúa representando exclusivamente al agente IA/handoff, tal como ya se usa en el código actual. La propiedad humana de una conversación se modela con una columna/relación nueva y separada; nunca se reutiliza `assigned_agent_id` para eso.~~ **Corregido por ADR-014:** `assigned_agent_id` representa físicamente, hoy, una referencia humana a `auth.users` (no un agente IA). El destino canónico futuro de la propiedad humana es `conversations.assigned_membership_id` (FK a `account_memberships.id`, ver ADR-014), alcanzado mediante backfill y retiro gradual de `assigned_agent_id` — no mediante una columna nueva desconectada del campo existente.
- El README original de WACRM (modelo self-hosted, "fork it, brand it, host it") describe la base upstream heredada, no el modelo comercial de Sin Límite Agent; no se modifica ese README como parte de esta decisión.
- No se implementa marca blanca en esta etapa.

Alternativa descartada por ahora: crear una tabla `tenants` nueva y un `tenant_id` paralelo a `account_id` en cada tabla de negocio. Se descarta porque duplicaría la clave de aislamiento sin evidencia de que `account_id` sea insuficiente, multiplicando el riesgo de fuga de datos entre columnas equivalentes durante la transición.

Queda pendiente, como verificación técnica y no como decisión abierta: confirmar si `account_id` soporta correctamente todos los casos de multiempresa centralizada (usuario en múltiples cuentas, superadmin transversal, cuotas por cuenta) antes de asumir que ninguna extensión de esquema es necesaria. Ver `docs/sin-limite-agent/implementation/CURRENT_STATE.md`.

> **Corrección (ver ADR-014):** la afirmación de la regla anterior "`assigned_agent_id` en `conversations` continúa representando exclusivamente al agente IA/handoff" fue verificada físicamente en la auditoría de Fase 0 (`docs/sin-limite-agent/implementation/PHASE_0_AUDIT.md`, §9) y resultó **incorrecta**: `assigned_agent_id` referencia hoy a un usuario humano de `auth.users`, no a un agente IA. ADR-014 corrige esta interpretación y define el modelo objetivo (`account_memberships` + `conversations.assigned_membership_id`) sin cambiar el resto de esta decisión (SaaS centralizado, `accounts`/`account_id` como tenant físico).

## ADR-014 — Migración de propiedad humana heredada a membresía de cuenta

**Estado:** aceptada.
**Fecha:** 2026-08-18.
**Corrige:** la interpretación de `assigned_agent_id` incluida en la regla asociada de ADR-013 ("continúa representando exclusivamente al agente IA/handoff"). No cambia ninguna otra parte de ADR-013.

### Contexto

La auditoría física de Fase 0 (`docs/sin-limite-agent/implementation/PHASE_0_AUDIT.md`, §9) encontró, con evidencia directa de archivos, líneas y comportamiento de código, que `conversations.assigned_agent_id` en WACRM **representa actualmente a un usuario humano de `auth.users`**, no a un agente IA:

- `supabase/migrations/027_notifications.sql` — el trigger de notificaciones compara `auth.uid() = NEW.assigned_agent_id` y busca `full_name FROM profiles WHERE user_id = auth.uid()`.
- `src/components/inbox/message-thread.tsx` — el selector "Assign" llena `assigned_agent_id` eligiendo entre compañeros de equipo (`profiles`).
- `src/lib/ai/auto-reply.ts` — el motor de IA se abstiene de responder cuando `assigned_agent_id` está poblado, con el comentario "a human owns this thread".
- `src/components/inbox/ai-thread-banner.tsx` — "Take over" asigna el usuario actual a `assigned_agent_id`; "Resume AI" lo pone en `null`.

Adicionalmente, `ai_configs.handoff_agent_id` (introducido en `033_ai_reply_polish.sql`, `REFERENCES auth.users(id)`) **también representa un destino humano** — el empleado al que se enruta un handoff de IA — y no un "agente IA", ni un segundo propietario humano independiente de `assigned_agent_id`.

### Decisión

1. `conversations.assigned_agent_id` representa hoy, y no representará en el futuro, a un agente IA. Es y ha sido siempre una referencia a un usuario humano de `auth.users`.
2. `ai_configs.handoff_agent_id` también representa un destino humano (el empleado al que se enruta un handoff), no un agente IA.
3. El modelo objetivo introduce `account_memberships`, con relación **N:N entre usuarios y `accounts`**, con `UNIQUE(account_id, user_id)`.
4. La propiedad humana canónica de una conversación pasa a ser `conversations.assigned_membership_id`, con FK hacia `account_memberships.id`.
5. `assigned_agent_id` y `assigned_membership_id` **no son dos propietarios humanos simultáneos**: representan la misma noción de propiedad, en dos generaciones del esquema, durante una ventana de transición.
6. No se realiza un renombrado destructivo directo de `assigned_agent_id` a `assigned_membership_id`, porque cambia la entidad referenciada (`auth.users` → `account_memberships`), no solo el nombre de la columna.
7. La asignación, el claim, la transferencia y la reasignación de propiedad se implementan mediante RPCs transaccionales (no `UPDATE` directo desde el cliente).
8. RLS y validación de servidor deben impedir que un empleado no propietario envíe mensajes en una conversación ajena (corrige el hallazgo de §6/§18 de `PHASE_0_AUDIT.md`).
9. Supervisor/admin puede observar el alcance completo autorizado y reasignar, mediante permisos explícitos y con auditoría.
10. El estado de modo IA (activo/inactivo) es independiente de la propiedad humana; el agente IA **nunca** ocupa `assigned_membership_id`.
11. `handoff_agent_id` se migra, en una fase posterior, a una referencia de membresía equivalente (mismo patrón que `assigned_agent_id` → `assigned_membership_id`).

### Alternativas consideradas

- **Reutilizar `assigned_agent_id` sin cambios de esquema, solo documentando su semántica real.** Descartada como solución final porque sigue referenciando `auth.users` directamente en vez de una membresía de cuenta, lo cual no sostiene el modelo objetivo de multi-cuenta por usuario (ver verificación técnica pendiente de ADR-013). Se usa como estado legacy durante la transición, no como destino.
- **Renombrar `assigned_agent_id` a `assigned_membership_id` en una sola migración destructiva.** Descartada: cambia el tipo de referencia (de `auth.users.id` a `account_memberships.id`), lo que requeriría backfill síncrono y una ventana de downtime o inconsistencia; viola "no editar migraciones ya aplicadas / añadir migraciones hacia adelante" al forzar un cambio no incremental.
- **Crear `assigned_membership_id` sin retirar nunca `assigned_agent_id`.** Descartada como estado final: dejaría dos columnas con semántica solapada indefinidamente, aumentando el riesgo de que un consumidor lea la columna equivocada. Se usa solo como estado intermedio con fecha de retiro condicionada a que no queden consumidores.

### Consecuencias

- No se implementa el esquema `account_memberships`/`assigned_membership_id` en esta decisión; queda para el trabajo físico de Fase 2 (identidad/multiempresa) y Fase 4 (bandeja/propiedad), cada una con su propio gate.
- `assigned_agent_id` se conserva temporalmente como **campo legacy** durante la ventana de compatibilidad definida en el plan de migración.
- Durante la transición se permite lectura con fallback a `assigned_agent_id` cuando `assigned_membership_id` sea nulo, y, si es necesario, escritura sincronizada controlada (ambas columnas actualizadas por la misma RPC) para no romper consumidores no migrados todavía.
- Tras el cutover, `assigned_membership_id` es la única fuente autoritativa de propiedad humana; ningún código nuevo debe leer ni escribir `assigned_agent_id` directamente.
- `assigned_agent_id` se retira únicamente en una migración posterior, cuando una auditoría de código confirme que no tiene consumidores restantes.
- Esta decisión corrige solamente la interpretación equivocada incluida previamente en ADR-013 respecto a `assigned_agent_id`; no cambia la decisión de SaaS centralizado ni el uso de `accounts`/`account_id` como tenant físico, ambos reafirmados en ADR-013.

### Plan de migración

1. **Fase 2:** crear `account_memberships(id, account_id, user_id, role, created_at)` con `UNIQUE(account_id, user_id)`, como migración hacia adelante, sin tocar `profiles.account_id` todavía.
2. **Fase 4:** añadir `conversations.assigned_membership_id uuid REFERENCES account_memberships(id)`, nullable. Backfill: para cada `conversations.assigned_agent_id` no nulo, localizar la fila de `account_memberships` cuyo `account_id` coincide con `conversations.account_id` y cuyo `user_id` coincide con `conversations.assigned_agent_id`, y asignar su `id` a `assigned_membership_id`.
3. Introducir RPCs transaccionales de claim/transferencia/liberación que escriban `assigned_membership_id` (y, durante la ventana de compatibilidad, mantengan `assigned_agent_id` sincronizado si aún hay consumidores activos).
4. Actualizar RLS de `messages` para exigir que el remitente humano corresponda a la membresía propietaria de la conversación.
5. Migrar consumidores de código (`message-thread.tsx`, `ai-thread-banner.tsx`, `auto-reply.ts`, `027_notifications.sql` y su trigger) de `assigned_agent_id` a `assigned_membership_id`.
6. Confirmar, mediante búsqueda exhaustiva, que no quedan lecturas/escrituras directas de `assigned_agent_id` fuera de la capa de compatibilidad.
7. Retirar `assigned_agent_id` en una migración hacia adelante posterior, una vez confirmado el punto 6.
8. Repetir un patrón equivalente para `ai_configs.handoff_agent_id` → referencia de membresía, en una fase posterior a definir.

## Plantilla ADR

```md
# ADR-NNN — Título

Estado: propuesta | aceptada | reemplazada | rechazada
Fecha: AAAA-MM-DD

## Contexto
## Decisión
## Alternativas consideradas
## Consecuencias
## Plan de migración
```
