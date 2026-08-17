# Prompt 05 — Bandeja, empleados y supervisión

```text
Ejecuta únicamente la Fase 4. La referencia de comportamiento es docs/sin-limite-agent/06_OMNICHANNEL_INBOX_SUPERVISION.md y docs/sin-limite-agent/11_UI_UX_SPEC.md; el artifact visual es una guía, no sustituye seguridad del servidor.

WACRM ya incluye bandeja compartida, asignación, estados y notas. Primero demuestra qué partes cumplen esta especificación. Conserva las que pasen las pruebas y completa únicamente las brechas:
- Bandeja Mías, Mi equipo, Sin asignar y Todas según permiso.
- Historial, información de contacto, canal, oportunidad, agenda, notas y estados.
- owner_user_id humano único, claim/release/transfer mediante operaciones atómicas.
- Bloqueo del compositor cuando otro empleado es propietario.
- Revalidación de propiedad al enviar; no confiar en el estado de la UI.
- IA activa, humano activo, pausada y resuelta.
- Vista de supervisor de todas las conversaciones autorizadas, filtros, SLA, carga y reasignación con motivo.
- Realtime para propiedad, mensajes, presencia y estados.
- Auditoría de tomar, transferir, reasignar, resolver y reabrir.

Autoría obligatoria: cada mensaje guarda sender_type, sender_user_id cuando aplique, sender_name_snapshot y sender_role_snapshot. En UI, cada mensaje de empleado muestra el nombre real del empleado que escribió, respondió o envió; nunca un genérico como “Equipo”.

Prueba una carrera real de dos empleados reclamando la misma conversación, envío simultáneo, cambio de propiedad con borrador abierto y reasignación del supervisor. Genera PHASE_4_REPORT.md y termina PASS/BLOCKED.
```
