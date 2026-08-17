# Bandeja omnicanal, propiedad y supervisión

## 1. Regla central

Una conversación puede ser visible para varios usuarios autorizados, pero solo tiene **un propietario humano activo**. Visibilidad no equivale a permiso de envío.

## 2. Vistas de empleado

- Mis conversaciones.
- Cola de mi departamento.
- Sin asignar.
- Atendidas por IA.
- Esperando cliente.
- Resueltas.

## 3. Vista de supervisor

- Todas las conversaciones del tenant o departamentos autorizados.
- Cliente, canal, modo, propietario, departamento, prioridad, SLA y última actividad.
- Carga por empleado.
- Filtros por canal, estado, departamento, agente, empleado y riesgo.
- Reasignación con motivo.
- Liberación de conversaciones abandonadas.
- Historial completo de asignaciones.

## 4. Controles de concurrencia

- Claim atómico en base de datos.
- Validación de propiedad en cada envío.
- Supabase Realtime para reflejar cambios.
- Presencia y typing indicators son informativos, no autorizan envío.
- Si dos empleados toman una conversación, solo la primera transacción gana.
- Si dos sesiones del mismo empleado envían, usar versión/idempotency key para evitar duplicados.

## 5. Autoría del mensaje

Cada burbuja muestra:

- Cliente: nombre del contacto y etiqueta Cliente.
- IA: nombre del agente y etiqueta Agente IA.
- Humano: nombre completo y rol/departamento del empleado.
- Sistema: descripción del evento.

Persistir snapshots:

- `sender_user_id`
- `sender_membership_id`
- `sender_display_name_snapshot`
- `sender_role_snapshot`

## 6. Modo IA/humano

### IA

- Agente puede responder.
- Empleado puede observar.
- Intervenir ejecuta claim, pausa IA y cambia a humano.

### Humano

- Solo propietario envía.
- IA puede sugerir borradores o resúmenes, no enviar.
- Otros usuarios agregan notas internas.
- Propietario resuelve, transfiere o devuelve control a IA.

## 7. Notas internas

- Dirección `internal` o tabla separada.
- Estilo visual diferente.
- Soporta menciones y adjuntos internos.
- Nunca pasa al adaptador del canal.
- Visible según permisos.

## 8. Transferencia

Campos obligatorios:

- Propietario anterior.
- Nuevo empleado o cola.
- Motivo.
- Prioridad.
- Actor.
- Timestamp.
- Resumen opcional generado por IA.

El composer del anterior se bloquea en cuanto se confirma la transacción.

## 9. Resolución

Estados:

`new → queued → assigned → in_progress → waiting_customer → resolved → closed/reopened`

Al resolver:

- Código de resultado.
- Venta, reserva, queja o soporte relacionado.
- Notas y próxima acción.
- Seguimiento y fecha.
- Retorno opcional a IA.

## 10. SLA y abandono

- SLA por prioridad, canal, horario y plan.
- Alertas antes y después del vencimiento.
- Conversación no se libera por una ausencia breve.
- Supervisores reciben lista de propietarios desconectados y casos estancados.
- Liberación o reasignación siempre auditada.
