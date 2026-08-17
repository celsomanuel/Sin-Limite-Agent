# 12. Pruebas, observabilidad y DevOps

## 1. Estrategia de calidad

No se considera terminada una fase solo porque compila. Cada entrega debe incluir migraciones, tipos, pruebas, métricas, documentación y una verificación manual reproducible.

## 2. Pirámide de pruebas

### Unitarias

- Normalización de eventos de canales.
- Cálculo de permisos y entitlements.
- Selección de agente, conocimiento y herramienta.
- Ventanas de agenda y conflictos.
- Reglas de seguimiento y SLA.
- Firma y reintento de webhooks.

### Integración

- RLS con usuarios de tenants diferentes.
- Inserción idempotente de mensajes.
- Claim y transferencia atómicos.
- Procesamiento de documentos y búsqueda vectorial.
- Audio → transcripción → agente → respuesta.
- Imagen → análisis → herramienta autorizada.
- Outbox, jobs y reintentos.

### Contrato

- Adaptadores de WhatsApp, webchat, Instagram y Facebook.
- Proveedores de IA, transcripción, almacenamiento y agenda.
- Webhooks entrantes y salientes con fixtures versionados.

### End-to-end

1. Cliente inicia por WhatsApp; el agente responde y conserva la identidad del canal.
2. Agente recomienda un plato o propiedad y envía sus imágenes correctas.
3. Agente crea una reserva o visita y agenda seguimiento.
4. IA transfiere por regla; empleado reclama la conversación y responde con su nombre visible.
5. Otro empleado intenta responder y queda bloqueado.
6. Supervisor ve todas, reasigna y el propietario anterior pierde el compositor.
7. Se carga y reemplaza un documento; el agente cita solo la versión activa.
8. Nota de voz se transcribe y se responde por el mismo canal.
9. Imagen recibida se analiza sin ejecutar herramientas no autorizadas.
10. Widget conversa con el mismo agente y su conocimiento asignado.
11. Comentario o DM social se responde en la cuenta y conversación correctas.
12. Función deshabilitada por plan devuelve error controlado en UI y API.

## 3. Matriz de seguridad obligatoria

Para cada tabla sensible probar:

- Usuario del tenant A no puede leer, insertar, modificar ni borrar datos de B.
- Empleado no puede escalar su rol.
- Supervisor opera solo en su alcance.
- Service role no se entrega al navegador.
- URLs privadas expiran y respetan permisos.
- Payloads de webhook inválidos o repetidos no crean efectos duplicados.
- Prompt injection no puede obtener secretos ni saltar permisos de herramientas.

Estas pruebas se ejecutan contra una instancia efímera o aislada de Supabase, nunca contra producción.

## 4. Pruebas de carga y resiliencia

Escenarios iniciales:

- Picos de mensajes entrantes por tenant y canal.
- Cientos de operadores conectados mediante Realtime.
- Procesamiento paralelo de archivos grandes.
- Lotes de seguimientos y publicaciones programadas.
- Caída temporal de proveedor de IA o canal.

Objetivos iniciales, ajustables tras medir:

- API interna p95 menor de 500 ms sin invocación de IA.
- Confirmación de recepción de webhook menor de 2 s.
- Actualización Realtime de propiedad menor de 2 s.
- Cero mensajes duplicados ante reintentos conocidos.
- Recuperación automática de jobs transitorios con backoff y cola de fallidos.

## 5. Observabilidad

### Logs estructurados

Cada evento debe incluir, cuando exista:

- `request_id`, `trace_id` y `event_id`.
- `tenant_id`, `channel_connection_id` y `conversation_id`.
- `agent_id`, `user_id` y `job_id`.
- Tipo de operación, duración, resultado y código de error.

No registrar secretos, prompts con datos sensibles, audio completo ni contenido personal innecesario.

### Métricas

- Mensajes recibidos, enviados, fallidos y duplicados.
- Latencia por canal, agente y herramienta.
- Tokens, costo estimado y tasa de fallback por proveedor.
- Conversaciones sin asignar, por empleado y en riesgo de SLA.
- Jobs pendientes, reintentados y muertos.
- Documentos procesados, chunks, errores y tiempo de indexación.
- Reservas creadas, canceladas y no-show.

### Alertas

- Webhook con errores sostenidos.
- Cola acumulada o job muerto.
- Canal desconectado.
- Aumento de errores de proveedor.
- Violación o anomalía de RLS.
- Cuota, costo o latencia fuera del umbral.

## 6. Entornos

- **Local:** Supabase CLI, datos semilla ficticios y proveedores simulados.
- **Preview:** por pull request, con secretos aislados.
- **Staging:** configuración similar a producción y canales sandbox.
- **Producción:** proyecto Supabase y secretos propios, backups y acceso mínimo.

Nunca compartir bases de datos, service keys o buckets entre entornos.

## 7. CI/CD

El pipeline mínimo ejecuta:

1. Instalación reproducible.
2. Formato, lint y verificación de tipos.
3. Pruebas unitarias e integración.
4. Validación de migraciones y tipos generados.
5. Análisis de dependencias y secretos.
6. Build de producción.
7. E2E críticos en preview o staging.
8. Despliegue con aprobación según ambiente.
9. Smoke test y registro de versión.

Las migraciones avanzan hacia adelante. Un rollback de aplicación debe ser compatible con la migración ya aplicada o venir acompañado por una migración compensatoria segura.

## 8. Supabase operativo

- Versionar `supabase/migrations`, funciones y seeds.
- Generar tipos de base de datos en CI y detectar diferencias.
- Activar PITR o política de backups acorde al plan contratado.
- Probar restauración periódica.
- Aplicar políticas de retención para mensajes, archivos, auditoría y transcripciones.
- Supervisar tamaño de índices vectoriales y consultas lentas.

## 9. Definition of Done técnica

- Historia y casos de error implementados.
- RLS y permisos probados.
- Trazas y métricas añadidas.
- Migración reversible o compensable.
- Documentación actualizada.
- Sin secretos en repositorio o navegador.
- Prueba manual descrita y ejecutada.
- Criterios de aceptación de la fase aprobados.
