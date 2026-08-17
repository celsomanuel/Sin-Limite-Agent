# CRM, agenda, catálogo y automatizaciones

## CRM

### Capacidades

- Contacto canónico y sus identidades por canal.
- Pipeline configurable por tenant.
- Oportunidades con valor, probabilidad, producto/servicio y propietario.
- Actividades, tareas, notas, etiquetas y campos personalizados.
- Historial de cambios de etapa.
- Creación automática desde conversaciones y herramientas del agente.

### Reglas

- Una conversación no crea oportunidades duplicadas sin política explícita.
- Toda actualización del agente incluye fuente y `agent_run_id`.
- Acciones comerciales sensibles pueden requerir confirmación humana.

## Agenda y reservas

### Entidades

- Sucursales, recursos, empleados, servicios, duración y capacidad.
- Reglas recurrentes, excepciones, feriados y bloqueos.
- Reservas con estado, participantes, origen y recordatorios.

### Flujo

1. Agente consulta disponibilidad real.
2. Presenta opciones.
3. Cliente elige.
4. Backend revalida y crea reserva transaccionalmente.
5. Se envía confirmación.
6. Se programan recordatorios y seguimientos.

Evitar overbooking con locks o restricciones transaccionales.

## Catálogo multimedia

Cada elemento soporta:

- Tipo y categoría.
- Título, descripción y atributos.
- Precio y moneda.
- Disponibilidad/inventario.
- Variantes.
- Imágenes, videos y documentos.
- Etiquetas semánticas.
- Estado y vigencia.

El agente selecciona contenido por intención, filtros exactos y ranking semántico. Antes de enviar, valida tenant, canal, disponibilidad y permisos.

## Automatizaciones

### Eventos

- Mensaje recibido.
- Conversación asignada/resuelta.
- Reserva creada/cancelada.
- Oportunidad cambia de etapa.
- Cliente inactivo.
- Pago actualizado.
- Fecha programada.

### Acciones

- Enviar plantilla o mensaje permitido.
- Crear tarea.
- Asignar conversación.
- Actualizar CRM.
- Invocar integración.
- Solicitar aprobación.
- Notificar usuario o departamento.

### Requisitos

- Versionadas.
- Idempotentes.
- Con dry-run o simulador.
- Límites por plan.
- Historial de ejecuciones.
- Reintentos y dead-letter queue.
- Respeto a ventanas de mensajería y consentimiento del canal.

## Seguimiento

El seguimiento no es un simple cron. Debe conservar contexto, motivo, plantilla, canal, consentimiento, estado de conversación y cancelación si el cliente ya respondió o completó la acción.
