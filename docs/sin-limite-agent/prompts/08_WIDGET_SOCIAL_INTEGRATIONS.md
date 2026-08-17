# Prompt 08 — Widget, redes e integraciones

```text
Ejecuta únicamente la Fase 7 usando docs/sin-limite-agent/08_CHANNELS_WIDGET_SOCIAL.md y docs/sin-limite-agent/10_API_EVENTS_INTEGRATIONS.md.

Construye un widget embebible versionado con snippet, dominios permitidos, tema básico, token efímero, rate limit, sesión por visitante, adjuntos y continuidad. Debe usar el mismo agente, RAG, CRM, agenda y handoff que WhatsApp sin compartir sesiones entre visitantes.

Añade adaptadores oficiales disponibles para Instagram y Facebook. Conserva account/page, thread, external_user y post/comment de origen. Una respuesta siempre vuelve al canal, cuenta, hilo y usuario correctos. Implementa deduplicación y respeto por las restricciones reales de cada API.

Implementa editor/calendario de publicaciones con medios, caption, menciones, hashtags, aprobación, programación, estado externo y asociación campaña/post/conversación. La aprobación humana es el valor por defecto.

Añade framework de integraciones personalizadas: credenciales cifradas, scopes, schema validation, allowlist, timeout, retries, circuit breaker, logs seguros y webhooks firmados. Prueba identidad cruzada entre canales, dominios del widget y fallos/reintentos. Genera PHASE_7_REPORT.md y detente.
```
