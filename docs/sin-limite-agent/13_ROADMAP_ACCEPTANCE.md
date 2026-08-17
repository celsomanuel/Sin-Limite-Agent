# 13. Roadmap y aceptación

> **ADR-013 (ver `14_DECISIONS.md`):** "tenant" en este roadmap es el concepto lógico de empresa cliente; su mapeo físico inicial es `accounts`/`account_id`. Las fases que mencionan "RLS por tenant" o "aislamiento entre tenants" se ejecutan sobre `account_id` mientras sea suficiente, sin crear un `tenant_id` paralelo.

## Principio de ejecución

Claude Code debe trabajar por fases pequeñas, producir un informe al terminar cada una y detenerse si el gate no pasa. No debe intentar reescribir WACRM completo en una sola ejecución.

## Fase 0 — Auditoría del fork

**Objetivo:** entender la base heredada antes de extenderla.

- Confirmar licencia y obligaciones de atribución.
- Inventariar stack, autenticación, persistencia, canales, jobs y dependencias.
- Identificar código muerto, vulnerabilidades, secretos y acoplamientos.
- Mapear qué se conserva, adapta, encapsula o reemplaza.
- Ejecutar build y pruebas existentes.

**Gate:** `docs/sin-limite-agent/implementation/PHASE_0_AUDIT.md` aprobado, aplicación base reproducible y sin secretos expuestos.

## Fase 1 — Reconciliación y extensión de Supabase

- Validar la configuración Supabase, migraciones, seeds, tipos y entornos que WACRM ya incluye.
- Mapear el esquema existente contra el modelo objetivo sin duplicar entidades.
- Añadir solo las migraciones hacia adelante necesarias para tenant context, auditoría, outbox o jobs faltantes.
- Establecer convenciones de API, errores y logging.

**Gate:** migraciones desde cero, reset local y CI en verde.

## Fase 2 — Extensión de identidad, multiempresa y entitlements

- Reutilizar Auth, cuentas, perfiles, membresías, roles e invitaciones existentes.
- Extender departamentos y permisos granulares donde falten.
- RLS por tenant (físicamente `account_id`, ADR-013) en todas las tablas.
- Verificar técnicamente si `account_id` soporta los casos de multiempresa centralizada (usuario en varias cuentas, superadmin transversal separado de owner/admin/agent/viewer, cuotas por cuenta) antes de dar por cerrada esta fase.
- Catálogo de funciones, planes, cuotas y excepciones.
- Superadmin separado de la administración del tenant.

**Gate:** matriz RLS automática demuestra aislamiento entre al menos dos tenants.

## Fase 3 — Extensión del modelo omnicanal

- Reutilizar contactos, WhatsApp, conversaciones y mensajes existentes.
- Auditar y endurecer el adaptador WhatsApp Cloud API e idempotencia.
- Archivos en Supabase Storage.
- Normalización de estados y Realtime.

**Gate:** un fixture entrante crea exactamente una conversación/mensaje y una respuesta conserva canal e identidad.

## Fase 4 — Extensión de bandeja, propiedad y supervisión

- Reutilizar la bandeja, historial, asignación, estados y notas existentes.
- Añadir filtros por alcance y paneles que falten.
- Claim, liberación y transferencia atómicos.
- Bloqueo del compositor para no propietarios.
- Autor visible por mensaje mediante snapshot.
- Vista de supervisor, carga, SLA y reasignación.

**Gate:** E2E de carrera entre dos empleados y reasignación por supervisor pasa sin doble envío.

## Fase 5 — Agentes, RAG y multimodal

- Configuración de modelo, prompt versionado, herramientas y handoff.
- Agente coordinador y subagentes autorizados.
- Fuentes de conocimiento, versiones, chunks, embeddings y filtros.
- Audio y visión con almacenamiento y trazabilidad.
- Evaluaciones y límites de costo.

**Gate:** casos de texto, documento, audio, imagen y delegación funcionan sin fuga de tenant ni herramientas no autorizadas.

## Fase 6 — CRM, agenda, catálogo y automatizaciones

- Contactos, oportunidades, actividades y pipeline.
- Disponibilidad, reservas, visitas, reuniones y recordatorios.
- Catálogo y medios para platos, propiedades y servicios.
- Seguimientos idempotentes y reglas de negocio.

**Gate:** reservas sin conflictos y envío de medios correcto para al menos restaurante e inmobiliaria.

## Fase 7 — Widget, redes e integraciones

- Widget embebible con dominios permitidos.
- Instagram y Facebook mediante APIs oficiales disponibles.
- Publicación de contenido con aprobación y campañas asociadas.
- Conectores personalizados, webhooks y herramientas API.

**Gate:** identidad, canal y conversación se mantienen separados en pruebas cruzadas.

## Fase 8 — Analítica, módulos y superadmin

- Dashboards operativos y de negocio.
- Consumo, cuotas, costos y salud de canales.
- Gestión de tenants, planes y feature overrides.
- Auditoría y soporte impersonado con controles estrictos, si se aprueba.

**Gate:** backend y frontend rechazan de forma consistente una función deshabilitada.

## Fase 9 — Endurecimiento y salida

- Pruebas de carga, seguridad y recuperación.
- Alertas, runbooks, backups y restauración.
- Importación o migración de datos necesaria.
- Staging, piloto controlado y checklist de producción.

**Gate:** aceptación funcional completa, cero hallazgos críticos abiertos y plan de rollback probado.

## Matriz de aceptación final

| Área | Resultado requerido |
|---|---|
| Multiempresa | Ninguna lectura o escritura cruza tenants (físicamente `accounts`/`account_id`, ADR-013) |
| Conversaciones | Propietario único y cambios atómicos |
| Autoría | Cada mensaje humano muestra el nombre del empleado |
| Supervisión | Vista global autorizada y reasignación auditable |
| IA | Prompt, modelo, fallback, herramientas y límites configurables |
| Conocimiento | Fuentes asignables, versionables, reemplazables y eliminables |
| Multimodal | Audio e imagen procesados con trazabilidad |
| Agenda | Reserva, visita o reunión sin conflicto y con recordatorios |
| Catálogo | Envío de imágenes del elemento exacto solicitado |
| Omnicanal | Respuesta por el mismo canal e identidad correcta |
| Widget | Mismo agente y conocimiento, sesión aislada por visitante |
| Redes | Mensajes y comentarios no se mezclan entre cuentas o usuarios |
| Planes | Funciones y cuotas aplicadas en backend y frontend |
| Integraciones | Credenciales seguras, timeout, retries e idempotencia |
| Operación | Logs, métricas, alertas, backups y runbooks disponibles |

## Formato de informe por fase

Cada fase termina con:

1. Resumen de cambios.
2. Archivos y migraciones añadidos.
3. Decisiones y supuestos.
4. Comandos ejecutados y resultados.
5. Evidencia de criterios de aceptación.
6. Riesgos o deuda pendiente.
7. Estado del gate: `PASS` o `BLOCKED`.
8. Próxima fase recomendada, sin comenzarla automáticamente.
