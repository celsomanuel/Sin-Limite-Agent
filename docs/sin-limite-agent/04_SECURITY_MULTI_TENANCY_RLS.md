# Seguridad, multiempresa y RLS

> **ADR-013 (ver `14_DECISIONS.md`):** "tenant" en este documento es el concepto lógico de empresa cliente; su mapeo físico inicial es `accounts`/`account_id`, ya existentes en el esquema. RLS sigue siendo obligatoria y probada en todos los casos descritos abajo, usando `account_id` como clave de aislamiento mientras sea suficiente — no se crea un `tenant_id` paralelo sin auditar primero que `account_id` no alcanza.

## 1. Modelo de aislamiento

El aislamiento se aplica en cuatro capas:

1. Resolución del tenant en autenticación y solicitud.
2. Filtros obligatorios en casos de uso.
3. RLS en PostgreSQL.
4. Aislamiento de paths y políticas en Storage.

Nunca confiar solo en filtros del frontend.

## 2. Contexto de usuario

Crear funciones SQL seguras equivalentes a:

- `current_profile_id()`
- `is_tenant_member(tenant_uuid)` — hoy se apoya en `is_account_member(account_id, min_role)`, ya existente; se extiende en lugar de duplicarse mientras `account_id` sea el límite físico del tenant (ADR-013).
- `has_permission(tenant_uuid, permission_code)`
- `is_superadmin()` — rol de plataforma separado de la jerarquía owner/admin/agent/viewer de cada cuenta (ADR-013, punto 9).

No guardar un `tenant_id`/`account_id` editable por el cliente dentro de metadata JWT como única fuente de autorización. Validar membership activa en tablas. Un usuario puede tener membresía explícita en más de una cuenta; la resolución de "cuenta activa" en cada solicitud debe validarse contra esa membresía, nunca confiarse solo al valor enviado por el cliente.

## 3. Políticas RLS

### Lectura

- Miembro activo y permiso del módulo.
- Empleado: conversaciones propias, de su cola o autorizadas.
- Supervisor: todas las conversaciones del tenant.
- Administrador: configuración del tenant.
- Superadmin: acceso operacional explícito; soporte con sesión auditada.

### Escritura

- `tenant_id` no puede cambiarse.
- Mensaje humano requiere propiedad vigente y modo humano.
- Reasignación requiere permiso `conversation.reassign`.
- Publicación de agente requiere `agent.publish`.
- Cambios de planes/cuotas requieren superadmin.

## 4. Toma atómica de conversación

La propiedad humana canónica futura es `assigned_membership_id`. Su predecesor físico es `assigned_agent_id`, que **hoy ya representa al empleado propietario** (una referencia humana a `auth.users`, no un agente IA — confirmado en `docs/sin-limite-agent/implementation/PHASE_0_AUDIT.md` §9, corregido en ADR-014 de `14_DECISIONS.md`). `assigned_membership_id` se alcanza mediante backfill desde `assigned_agent_id` y una ventana de compatibilidad con retiro gradual de la columna legacy, no mediante una columna desconectada del campo existente.

Implementar RPC o función transaccional `claim_conversation`:

- Recibe conversación, membership y versión esperada.
- Verifica tenant, permisos, estado y propietario nulo.
- Actualiza propietario y control humano con `WHERE assigned_membership_id IS NULL`.
- Inserta historial y outbox.
- Retorna conflicto si otro empleado la tomó.

`send_human_message` vuelve a comprobar propiedad; no basta con que la UI muestre el composer.

## 5. Transferencia y supervisor

`reassign_conversation` debe:

- Verificar permiso.
- Bloquear la fila de conversación.
- Validar que el nuevo empleado pertenece al tenant y departamento permitido.
- Cambiar propietario.
- Insertar historial con actor, motivo y valores anterior/nuevo.
- Invalidar leases efímeros del propietario anterior.
- Emitir evento Realtime/outbox.

## 6. Secretos

- Cifrado en reposo con servicio de secretos o Vault.
- El navegador nunca recibe tokens de canal, proveedores o service role.
- Rotación y revocación por conexión.
- Logs redactan Authorization, cookies, tokens y PII sensible.
- Claves diferentes por ambiente.

## 7. Storage

Buckets privados por finalidad:

- `knowledge-originals`
- `knowledge-derived`
- `conversation-media`
- `catalog-media`
- `exports`

Paths prefijados por tenant y políticas RLS. URLs firmadas con duración corta. Validar MIME real, tamaño, extensión, hash y malware.

## 8. Protección de datos

- Retención configurable.
- Exportación y eliminación de datos de contacto.
- Consentimiento y base legal según canal y jurisdicción.
- Cifrado de campos especialmente sensibles cuando corresponda.
- Auditoría de acceso administrativo.
- Backups y pruebas de restauración.

## 9. Riesgos de IA

- Prompt injection: separar instrucciones, contenido recuperado y datos de usuario.
- Tool injection: solo herramientas registradas y argumentos validados.
- Exfiltración: filtros de tenant y conocimiento aplicados antes de recuperar.
- Acciones sensibles: confirmación humana o políticas explícitas.
- Contenido inseguro: moderación y escalamiento.
- Límites de tokens, tiempo, costo, delegaciones y reintentos.

## 10. Requisitos de pruebas de seguridad

- Usuario A no puede leer ni inferir datos de tenant B.
- Empleado no propietario no puede enviar.
- Usuario sin permiso no puede reasignar.
- URL firmada expirada no descarga.
- Webhook con firma inválida se rechaza sin procesar.
- Evento duplicado no crea mensaje duplicado.
- Service role nunca aparece en bundle del frontend.
- Prompt no puede forzar acceso a otra base de conocimiento.
