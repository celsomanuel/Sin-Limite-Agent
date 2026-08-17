# Prompt 03 — Auth, RLS y capacidades

```text
Ejecuta únicamente la Fase 2 y usa docs/sin-limite-agent/04_SECURITY_MULTI_TENANCY_RLS.md y docs/sin-limite-agent/09_FEATURES_PLANS_SUPERADMIN.md como contrato.

WACRM ya incluye Supabase Auth, cuentas, equipos, roles e invitaciones. Audita sus tablas y políticas antes de crear nada. Reutiliza o extiende profiles, accounts/tenants, memberships y roles existentes; crea departments, permisos granulares, features, planes o contadores solo cuando el mapa de brechas demuestre que faltan. Define el tenant activo sin aceptar un tenant_id arbitrario del cliente.

Requisitos:
- RLS activa en toda tabla de tenant, sin excepciones silenciosas.
- Matriz de permisos reutilizable en backend y UI.
- Superadmin separado y auditable; no usarlo para flujos normales.
- Entitlements y cuotas aplicados en servidor, no solo ocultando botones.
- Pruebas con tenant A, tenant B, empleado, supervisor, admin y usuario desactivado.
- Seeds con empresas y usuarios ficticios.

No implementes conversaciones todavía. Genera docs/sin-limite-agent/implementation/PHASE_2_REPORT.md, incluye tabla de políticas RLS y evidencia automatizada de que A no accede a B. Termina en PASS/BLOCKED.
```
