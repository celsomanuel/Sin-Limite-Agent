# Arquitectura de referencia

## 1. Principios

- Monolito modular al inicio, con workers separados para cargas asíncronas.
- Contratos de dominio antes que acoplamiento a proveedores.
- Supabase como sistema de registro.
- Multiempresa y RLS desde el primer día.
- Procesamiento dirigido por eventos, idempotente y auditable.
- Adaptadores por canal y proveedor de IA.
- Escalado horizontal de recepción, procesamiento y envío.

## 2. Capas

### Aplicación web

- Panel administrativo, bandeja, supervisión, CRM, agenda y configuración.
- Consume APIs autenticadas; no contiene claves privilegiadas.

### API de aplicación

- Casos de uso y políticas.
- Valida tenant, permisos, cuotas, propiedad e idempotencia.
- Es la única capa autorizada para operaciones privilegiadas.

### Gateway de canales

- Verifica firmas de webhooks.
- Normaliza eventos.
- Resuelve tenant y cuenta del canal.
- Persiste evento bruto y trabajo de procesamiento.

### Motor de conversaciones

- Crea contactos, conversaciones y mensajes.
- Controla estado IA/humano, propiedad, colas y SLA.
- Enruta respuestas al adaptador correcto.

### Runtime de agentes

- Carga una versión publicada del agente.
- Recupera contexto y conocimiento autorizado.
- Invoca herramientas mediante esquemas validados.
- Aplica límites, timeouts, presupuestos y guardrails.

### Workers

- Ingesta y embeddings.
- Audio, visión, OCR y antivirus.
- Automatizaciones y seguimientos.
- Envíos de canal, reintentos y reconciliación.
- Importaciones masivas y analítica derivada.

### Supabase

- Postgres, Auth, Storage, Realtime, pgvector y funciones seguras.

## 3. Flujo de mensaje entrante

1. El canal envía webhook.
2. El gateway valida firma y registra `channel_event` con clave idempotente.
3. Se resuelve `tenant_id`, `channel_account_id` y contacto externo.
4. Se crea o actualiza contacto y conversación.
5. El mensaje se persiste antes de procesarse.
6. Si el modo es humano, se notifica al propietario o cola.
7. Si el modo es IA, el runtime ejecuta agente, RAG y herramientas.
8. La respuesta se guarda como pendiente.
9. Un worker la envía por el adaptador del canal.
10. Los webhooks de estado actualizan envío, entrega y lectura.

## 4. Flujo de toma humana

1. Empleado solicita tomar conversación.
2. Backend ejecuta compare-and-set atómico si no existe propietario.
3. Se cambia modo a humano y se pausa la IA.
4. Realtime actualiza todas las sesiones.
5. Cada envío humano vuelve a validar propietario en backend.
6. Transferencia cambia propietario en transacción y genera auditoría.

## 5. Topología de despliegue inicial

- Frontend y API en contenedores separados o aplicación full-stack compatible con el fork.
- Worker de mensajes.
- Worker de conocimiento/multimedia.
- Redis administrado para colas, locks efímeros, rate limiting y caché.
- Supabase administrado.
- Almacenamiento Supabase con buckets privados.
- Proveedor de observabilidad con logs, errores y métricas.

Kubernetes no es obligatorio para el lanzamiento. Docker Compose en desarrollo y un servicio de contenedores administrado o VPS bien operado es suficiente. Adoptar Kubernetes cuando la carga y el equipo lo justifiquen.

## 6. Límites de servicios

- `identity`: tenants, usuarios, roles, departamentos.
- `channels`: cuentas, webhooks, plantillas, widget.
- `conversations`: contactos, conversaciones, mensajes, asignaciones.
- `agents`: agentes, versiones, ejecuciones, herramientas y orquestación.
- `knowledge`: fuentes, archivos, chunks, embeddings, recuperación.
- `crm`: pipelines, oportunidades, actividades y seguimientos.
- `scheduling`: recursos, horarios, disponibilidad y reservas.
- `catalog`: elementos, variantes, media, precio y disponibilidad.
- `automations`: reglas, ejecuciones, tareas programadas.
- `integrations`: conexiones, credenciales, acciones y webhooks.
- `entitlements`: planes, módulos, cuotas y consumo.
- `audit`: eventos inmutables y trazabilidad.

Mantener estos límites como módulos aunque inicialmente compartan repositorio y base de datos.
