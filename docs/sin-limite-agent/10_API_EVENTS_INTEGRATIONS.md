# APIs, eventos e integraciones

## 1. Convenciones API

- API versionada `/api/v1`.
- JSON consistente con `data`, `error`, `meta`.
- Correlation ID en cada solicitud.
- Paginación cursor para mensajes y auditoría.
- Idempotency-Key para escrituras reintentables.
- Errores de dominio estables.
- OpenAPI generado y validado.

## 2. Recursos principales

- `/tenants`, `/memberships`, `/roles`, `/departments`
- `/channel-accounts`, `/webhooks`
- `/contacts`, `/conversations`, `/messages`
- `/assignments`, `/notes`, `/resolutions`
- `/agents`, `/agent-versions`, `/agent-runs`
- `/knowledge-bases`, `/knowledge-sources`, `/datasets`
- `/pipelines`, `/opportunities`, `/tasks`
- `/services`, `/availability`, `/bookings`
- `/catalog-items`, `/catalog-media`
- `/automations`, `/automation-runs`
- `/integrations`, `/tools`
- `/features`, `/plans`, `/usage`
- `/audit-events`

## 3. Eventos de dominio

Usar patrón outbox. Eventos sugeridos:

- `conversation.created`
- `message.received`
- `message.sent`
- `conversation.claimed`
- `conversation.reassigned`
- `conversation.resolved`
- `control.returned_to_ai`
- `booking.created`
- `booking.cancelled`
- `opportunity.stage_changed`
- `knowledge.version_activated`
- `agent.version_published`
- `automation.triggered`
- `quota.threshold_reached`

Cada evento incluye ID, versión, tenant, actor, timestamp, correlation y payload mínimo.

## 4. Integraciones personalizadas

Cada conexión declara:

- Tipo y base URL.
- Método de autenticación.
- Referencia a secretos.
- Acciones habilitadas.
- Esquemas de entrada/salida.
- Rate limits.
- Timeouts/retries.
- Política de aprobación.

## 5. Seguridad de herramientas

- No aceptar URL arbitraria desde el modelo.
- Allowlist de hosts y endpoints.
- Protección SSRF y DNS rebinding.
- Validación estricta de argumentos.
- Redacción de secretos y PII.
- Egress control cuando sea posible.
- Acciones financieras o destructivas requieren aprobación o reglas explícitas.

## 6. Webhooks salientes

- Firmar payload con secreto por suscripción.
- ID idempotente.
- Reintentos exponenciales.
- Historial y replay autorizado.
- Deshabilitar endpoint tras fallas persistentes y notificar.

## 7. Supabase Realtime

Usar para:

- Nuevos mensajes.
- Cambios de asignación.
- Estado de conversación.
- Presencia y typing.
- Actualización de colas y carga.

No usar Realtime como sistema de registro ni sustituir transacciones.
