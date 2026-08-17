# Sin Límite Agent — Inicio de desarrollo

## Propósito

Este paquete define cómo transformar el fork existente de WACRM en **Sin Límite Agent**, una plataforma SaaS multiempresa y omnicanal para agentes de IA, atención humana, CRM, agenda, conocimiento, catálogos, automatizaciones, integraciones y supervisión.

La transformación sigue una política **preserve-first**: conservar lo que ya funciona en WACRM, extenderlo donde sea suficiente, corregirlo donde incumpla los requisitos y reemplazarlo solo con evidencia. El diseño de referencia no se instalará como una segunda aplicación; se trasladará progresivamente a los componentes existentes.

La base de datos y plataforma de identidad será **Supabase**:

- PostgreSQL como sistema de registro.
- Supabase Auth para autenticación.
- Row Level Security para aislamiento multiempresa.
- Supabase Storage para documentos y multimedia.
- Supabase Realtime para bandeja, presencia y asignaciones.
- `pgvector` para búsqueda semántica inicial.
- Edge Functions cuando una operación encaje en ese runtime; los workers pesados permanecen en servicios backend.

## Decisiones obligatorias

1. El nombre del producto es **Sin Límite Agent**.
2. El producto inicial no incluye marca blanca.
3. Se parte del fork existente de WACRM 0.8.x; primero se audita y luego se refactoriza de forma incremental.
4. Supabase será el sistema de registro. No se mantendrán dos bases autoritativas.
5. La arquitectura será multiempresa desde el primer migration.
6. Cada registro de negocio debe quedar contextualizado por el tenant lógico (empresa cliente). Físicamente, ese tenant se mapea inicialmente sobre `accounts`/`account_id`, ya existentes en el esquema de WACRM; no se crea un `tenant_id` paralelo mientras `account_id` cumpla el aislamiento (ADR-013 en `14_DECISIONS.md`).
7. Una conversación puede tener un solo propietario humano activo.
8. Solo el propietario puede enviar mensajes humanos; supervisores observan o reasignan.
9. La IA se pausa cuando un humano toma el control.
10. Todo mensaje humano mostrará y guardará el nombre e ID del empleado remitente.
11. Las notas internas nunca se envían al cliente.
12. Los canales se normalizan internamente, pero la respuesta siempre sale por el canal y cuenta correctos.
13. Las capacidades se habilitan por plan, empresa, rol, usuario, agente y canal.
14. Las credenciales de integraciones nunca se exponen al modelo ni al navegador.
15. Toda acción sensible debe ser auditable e idempotente.
16. No se duplicarán tablas, rutas, servicios o componentes que WACRM ya resuelva correctamente.
17. Las migraciones existentes son históricas e inmutables; toda evolución se añade hacia adelante.
18. El estilo y la marca pueden modificarse, preservando los flujos funcionales hasta tener reemplazo probado.

## Orden de lectura

1. `00A_WACRM_BASELINE.md`
2. `01_PRODUCT_REQUIREMENTS.md`
3. `02_ARCHITECTURE.md`
4. `03_SUPABASE_DATA_MODEL.md`
5. `04_SECURITY_MULTI_TENANCY_RLS.md`
6. `05_AI_AGENTS_RAG_MULTIMODAL.md`
7. `06_OMNICHANNEL_INBOX_SUPERVISION.md`
8. `07_BUSINESS_MODULES.md`
9. `08_CHANNELS_WIDGET_SOCIAL.md`
10. `09_FEATURES_PLANS_SUPERADMIN.md`
11. `10_API_EVENTS_INTEGRATIONS.md`
12. `11_UI_UX_SPEC.md`
13. `12_TESTING_OBSERVABILITY_DEVOPS.md`
14. `13_ROADMAP_ACCEPTANCE.md`
15. `14_DECISIONS.md`
16. `15_GLOSSARY.md`

Después, Claude Code debe seguir los prompts de `prompts/` en orden numérico. No ejecutar todos los prompts como un único cambio masivo.

## Método de ejecución

Para cada fase:

1. Inspeccionar el repositorio y confirmar el estado real.
2. Presentar un plan breve y los archivos que serán modificados.
3. Implementar únicamente el alcance de la fase.
4. Crear migraciones versionadas y reversibles cuando corresponda.
5. Ejecutar lint, tipos, pruebas unitarias, integración y build.
6. Probar contra Supabase local o un proyecto de desarrollo, nunca directamente en producción.
7. Documentar decisiones y desviaciones.
8. Detenerse si falla una puerta de calidad.

## Definición de terminado global

El producto se considera completo cuando:

- No quedan mocks en flujos productivos.
- Auth, RLS y aislamiento multiempresa han sido probados.
- WhatsApp y widget web procesan mensajes reales de extremo a extremo.
- La bandeja evita respuestas humanas simultáneas.
- La supervisión permite observar y reasignar con auditoría.
- El CRM, agenda, catálogo, conocimiento y automatizaciones persisten en Supabase.
- Los agentes usan prompts versionados, modelos configurables, herramientas y bases autorizadas.
- Audio, imágenes y documentos pasan por pipelines seguros.
- Los módulos y cuotas se aplican en backend y frontend.
- Existen métricas, logs, alertas, backups, runbooks y pruebas de recuperación.
- Se satisfacen los criterios de aceptación de `13_ROADMAP_ACCEPTANCE.md`.
