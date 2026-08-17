# Prompt 02 — Fundación Supabase

```text
Con la Fase 0 aprobada, ejecuta únicamente la Fase 1.

WACRM ya incluye Supabase, migraciones, Auth, Storage y RLS. Audita físicamente esa base y extiéndela; no ejecutes `supabase init`, no crees un segundo cliente Supabase y no dupliques identidad, conversaciones ni conocimiento. Reconcíliala con docs/sin-limite-agent/03_SUPABASE_DATA_MODEL.md y crea solo migraciones nuevas hacia adelante para brechas demostradas como multiempresa SaaS, auditoría, outbox o jobs.

Implementa:
- Validación y, solo si falta, ajuste de supabase/config, seeds ficticios y comandos reset.
- Reutilización y endurecimiento de los clientes browser/servidor existentes.
- Tipos generados y repositorios/servicios base.
- Convención de errores, request_id/trace_id y logs estructurados.
- Health checks de aplicación y conexión.
- CI inicial: lint, tipos, pruebas, migración limpia y build.
- .env.example con nombres y comentarios, nunca valores reales.

No edites migraciones históricas ni ejecutes cambios destructivos en bases remotas. Prueba el historial completo desde cero en local. Escribe docs/sin-limite-agent/implementation/PHASE_1_REPORT.md con una tabla `existía / se extendió / se añadió` y gate PASS/BLOCKED. No avances a identidad completa.
```
