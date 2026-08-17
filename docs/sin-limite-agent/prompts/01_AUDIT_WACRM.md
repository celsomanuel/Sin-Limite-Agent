# Prompt 01 — Auditoría de WACRM

```text
Ejecuta únicamente la Fase 0 de docs/sin-limite-agent/13_ROADMAP_ACCEPTANCE.md.

Audita físicamente el fork WACRM completo sin hacer una reescritura. Contrasta el commit local con docs/sin-limite-agent/00A_WACRM_BASELINE.md. Revisa licencia y atribuciones, arquitectura, paquetes, autenticación, persistencia, canales, realtime, colas/jobs, almacenamiento, integraciones, seguridad, secretos, calidad, pruebas y despliegue. Ejecuta de forma segura instalación, lint, tipos, pruebas y build disponibles. Identifica cambios locales y presérvalos.

Entrega:
- docs/sin-limite-agent/implementation/PHASE_0_AUDIT.md.
- Inventario “conservar / extender / corregir / encapsular / reemplazar”.
- Diagrama textual de módulos y dependencias.
- Registro de vulnerabilidades por severidad y evidencia.
- Auditoría del conector WhatsApp Cloud API oficial: firma, idempotencia, estados, medios, errores y aislamiento.
- Plan de migración incremental para evitar romper funciones útiles.
- Comandos exactos para reproducir el estado.

No corrijas código en esta fase salvo que un problema mínimo impida físicamente ejecutar la auditoría y primero lo documentes. No reinicialices ni conectes Supabase remoto y no inicies la Fase 1. Termina con gate PASS o BLOCKED y espera aprobación.
```
