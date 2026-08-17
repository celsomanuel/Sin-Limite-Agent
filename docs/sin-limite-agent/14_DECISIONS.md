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
- `assigned_agent_id` en `conversations` continúa representando exclusivamente al agente IA/handoff, tal como ya se usa en el código actual. La propiedad humana de una conversación se modela con una columna/relación nueva y separada; nunca se reutiliza `assigned_agent_id` para eso.
- El README original de WACRM (modelo self-hosted, "fork it, brand it, host it") describe la base upstream heredada, no el modelo comercial de Sin Límite Agent; no se modifica ese README como parte de esta decisión.
- No se implementa marca blanca en esta etapa.

Alternativa descartada por ahora: crear una tabla `tenants` nueva y un `tenant_id` paralelo a `account_id` en cada tabla de negocio. Se descarta porque duplicaría la clave de aislamiento sin evidencia de que `account_id` sea insuficiente, multiplicando el riesgo de fuga de datos entre columnas equivalentes durante la transición.

Queda pendiente, como verificación técnica y no como decisión abierta: confirmar si `account_id` soporta correctamente todos los casos de multiempresa centralizada (usuario en múltiples cuentas, superadmin transversal, cuotas por cuenta) antes de asumir que ninguna extensión de esquema es necesaria. Ver `docs/sin-limite-agent/implementation/CURRENT_STATE.md`.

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
