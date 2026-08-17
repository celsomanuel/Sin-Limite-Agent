# CLAUDE_PRODUCT.md — Sin Límite Agent

Este archivo **complementa** el `CLAUDE.md` y el `AGENTS.md` originales de WACRM. No los sustituye. Si existe una diferencia, se debe detener la implementación, documentar el conflicto y proponer la reconciliación más conservadora.

## Misión

Construir **Sin Límite Agent** sobre el fork local de WACRM, usando Supabase como plataforma de datos. El producto es un CRM multiempresa con agentes IA, WhatsApp y otros canales, bandeja humana segura, supervisión, RAG, multimodalidad, CRM, agenda, catálogo, automatizaciones e integraciones.

## Fuente de verdad

Lee en este orden antes de modificar código:

1. `AGENTS.md` y las instrucciones originales del repositorio.
2. `docs/sin-limite-agent/00_START_HERE.md`
3. `docs/sin-limite-agent/00A_WACRM_BASELINE.md`
4. `docs/sin-limite-agent/01_PRODUCT_REQUIREMENTS.md`
5. `docs/sin-limite-agent/02_ARCHITECTURE.md`
6. `docs/sin-limite-agent/03_SUPABASE_DATA_MODEL.md`
7. `docs/sin-limite-agent/04_SECURITY_MULTI_TENANCY_RLS.md`
8. Los documentos específicos de la fase activa.
9. `docs/sin-limite-agent/13_ROADMAP_ACCEPTANCE.md`
10. `docs/sin-limite-agent/14_DECISIONS.md`

Los prompts operativos están en `docs/sin-limite-agent/prompts/`. Ejecuta uno por fase; no ejecutes todo el proyecto en un solo paso.

## Reglas no negociables

- Supabase Postgres/Auth/Storage/Realtime y `pgvector` son la base.
- Sin Límite Agent es un **SaaS centralizado multiempresa**: una sola aplicación y una plataforma de datos compartida. Cada empresa cliente es un tenant lógico, mapeado físicamente en esta etapa sobre `accounts`/`account_id` (ya existentes en el esquema de WACRM). No se crea un `tenant_id` paralelo ni se renombra masivamente `account_id` mientras `account_id` cumpla el aislamiento requerido (ADR-013 en `docs/sin-limite-agent/14_DECISIONS.md`).
- Toda entidad de cliente está aislada por tenant (físicamente `account_id`) y RLS probada.
- Nunca usar la service role en el navegador.
- Una conversación tiene como máximo un propietario humano activo.
- Claim y reasignación deben ser atómicos.
- Un empleado no puede enviar en una conversación propiedad de otro.
- Cada mensaje humano guarda y muestra el nombre del empleado que escribió, respondió o envió.
- Los supervisores pueden ver el alcance completo autorizado y reasignar con auditoría.
- Los eventos externos son idempotentes y los efectos se procesan mediante jobs/outbox.
- Las herramientas de IA validan permiso, tenant, esquema, timeout, costo y auditoría.
- Las funciones por plan se validan en backend y frontend.
- No implementar marca blanca en la fase inicial.
- Usar APIs oficiales de canales para producción; encapsular cualquier legado no oficial.
- No borrar ni reescribir cambios del usuario sin entenderlos.
- Preservar primero las capacidades productivas de WACRM. Antes de crear una tabla, servicio, ruta, componente o integración, demostrar que no existe una implementación reutilizable.
- No editar migraciones Supabase ya aplicadas; añadir migraciones hacia adelante.
- No reemplazar el frontend completo. Reestilizar e integrar pantalla por pantalla sobre los flujos funcionales existentes.
- Conservar el archivo `LICENSE` y las atribuciones requeridas por MIT.

## Flujo obligatorio por fase

1. Audita el estado actual y lista supuestos.
2. Produce un mapa `conservar / extender / corregir / reemplazar` para la fase.
3. Presenta un plan limitado a la fase.
4. Implementa cambios incrementales y migraciones hacia adelante.
5. Añade o actualiza pruebas, tipos, seeds y documentación.
6. Ejecuta lint, tipos, pruebas y build aplicables.
7. Verifica RLS y casos de error.
8. Escribe `docs/sin-limite-agent/implementation/PHASE_N_REPORT.md` con evidencia.
9. Marca el gate `PASS` o `BLOCKED` y detente. No inicies la fase siguiente sin aprobación.

## Convenciones

- TypeScript estricto; evitar `any` salvo frontera documentada.
- Validar entradas y salidas con esquemas.
- Separar dominio, adaptadores de canal, proveedores de IA y UI.
- No acoplar el dominio a payloads externos.
- Migraciones, funciones, seeds y tipos de Supabase quedan versionados.
- Errores al usuario son seguros; logs internos usan identificadores de correlación.
- Todo secreto se referencia desde variables seguras y jamás se imprime.

## Definition of Done

La fase solo termina si pasa su gate en `docs/sin-limite-agent/13_ROADMAP_ACCEPTANCE.md` y cumple `docs/sin-limite-agent/12_TESTING_OBSERVABILITY_DEVOPS.md`. Si una dependencia, licencia o requisito no está claro, documenta el bloqueo y pregunta; no inventes una solución irreversible.
