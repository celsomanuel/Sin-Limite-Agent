# Prompt 04 — Canales y conversación canónica

```text
Ejecuta únicamente la Fase 3.

WACRM ya contiene contactos, conversaciones, mensajes y WhatsApp Cloud API oficial. Mapea el dominio existente contra docs/sin-limite-agent/03_SUPABASE_DATA_MODEL.md, docs/sin-limite-agent/08_CHANNELS_WIDGET_SOCIAL.md y docs/sin-limite-agent/10_API_EVENTS_INTEGRATIONS.md. Reutiliza tablas y servicios existentes; amplíalos solo para brechas demostradas como identidades omnicanal, múltiples conexiones por tenant, participantes, medios o recibos.

Audita el adaptador WhatsApp Cloud API existente y sus webhooks. Conserva lo correcto; añade contrato `ChannelAdapter` solo si reduce acoplamiento sin reescribir el flujo productivo. Completa verificación, normalización, firma, idempotencia, deduplicación, correlación y estados donde falten.

Archivos privados van a Supabase Storage con políticas y URLs firmadas. Los efectos externos salen por outbox/jobs con retries y dead-letter. Añade Realtime seguro por tenant.

Prueba fixtures duplicados, mensajes fuera de orden, archivos, fallos del proveedor y separación de dos números/tenants. No construyas todavía la bandeja final. Escribe PHASE_3_REPORT.md y termina PASS/BLOCKED.
```
