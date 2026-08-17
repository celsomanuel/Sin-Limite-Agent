# Prompt 09 — Analítica, planes y superadmin

```text
Ejecuta únicamente la Fase 8.

Implementa dashboards operativos y de negocio: conversaciones, SLA, carga por empleado, resolución, handoff, tokens/costo, uso de herramientas, reservas, pipeline y canales. Define métricas de forma estable y filtra por tenant, tiempo, canal, agente y equipo.

Completa módulos, planes, cuotas y overrides por tenant. El sistema debe permitir habilitar o deshabilitar capacidades por plan, empresa y usuario cuando la política lo contemple. Valida cada operación protegida en backend y refleja el estado en UI con motivo y uso.

Construye el panel de superadmin separado: tenants, estado, plan, uso, salud, canales, incidentes y auditoría. Acciones sensibles requieren permiso explícito, motivo, confirmación y registro. No implementes marca blanca.

Prueba que un tenant no ve métricas de otro, que una cuota concurrente no se excede y que deshabilitar un módulo bloquea API, jobs y UI. Genera PHASE_8_REPORT.md y termina PASS/BLOCKED.
```
