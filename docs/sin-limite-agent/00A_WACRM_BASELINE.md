# Línea base confirmada de WACRM

## Fuente

- Upstream: `https://github.com/ArnasDon/wacrm`
- Rama base: `main`
- Versión observada al preparar este paquete: `0.8.0`
- Licencia: MIT. Se conserva el archivo `LICENSE` y sus avisos.

La Fase 0 debe volver a verificar estos datos contra el commit exacto del fork local. Este documento no sustituye la inspección física.

## Stack que ya existe

- Next.js 16.2.12 con App Router.
- React 19.2.4 y TypeScript 6.
- Tailwind CSS 4 y shadcn.
- Supabase Postgres, Auth, Storage y RLS.
- WhatsApp Business mediante Meta Cloud API oficial.
- Vitest, ESLint, TypeScript y build de Next.js.
- Node.js 20 o superior y npm.

## Capacidades declaradas por WACRM que se preservan

- Bandeja compartida de WhatsApp.
- Contactos, etiquetas, campos personalizados, importación y deduplicación.
- Pipelines y oportunidades vinculadas a conversaciones.
- Campañas con plantillas de Meta y seguimiento de entrega/lectura.
- Automatizaciones visuales con triggers, condiciones, esperas y webhooks.
- Asistente de respuesta IA y bot automático con handoff humano.
- Conocimiento híbrido: texto completo de Postgres y `pgvector` cuando hay embeddings.
- Dashboard y actividad transversal.
- Cuentas de equipo, roles, invitaciones y transferencia de propiedad.
- API REST con claves revocables.
- Servidor MCP (`mcp-server/`, paquete Node independiente, wrapper de solo-API sobre `/api/v1`).
- Cifrado de tokens, RLS, verificación HMAC, CSP y rate limiting declarados.

“Preservar” no significa aceptar sin pruebas: cada capacidad debe pasar el gate de seguridad y comportamiento antes de considerarse productiva.

## Decisión de producto (ADR-013)

El modelo comercial de Sin Límite Agent es **SaaS centralizado multiempresa**: una sola aplicación y una plataforma de datos compartida, no instalaciones self-hosted independientes por cliente. El README original de WACRM (self-hosted, "fork it, brand it, host it") describe la base upstream heredada, no el modelo comercial final; ese README no se modifica. El tenant lógico (empresa cliente) se mapea inicialmente sobre la tabla física `accounts`/`account_id` ya existente — no se crea un `tenant_id` paralelo mientras `account_id` sea suficiente. Detalle completo en `docs/sin-limite-agent/14_DECISIONS.md`, ADR-013.

## Brechas objetivo a verificar

- SaaS multiempresa centralizado con planes, cuotas y superadministración.
- Supervisor con vista global, carga, SLA y reasignación auditable.
- Propietario humano exclusivo y bloqueo atómico del compositor.
- Nombre inmutable del empleado en cada mensaje mediante snapshot.
- Agenda propia: citas, reservas, visitas, recursos y recordatorios.
- Seguimientos de ventas y postventa idempotentes.
- Agentes configurables con modelo, proveedor, prompt versionado, herramientas y subagentes.
- Bases de conocimiento asignables por agente, versionadas y reemplazables.
- Audio, transcripción, visión y respuesta multimodal.
- Catálogo genérico con imágenes de platos, propiedades, servicios y productos.
- Widget web conectado al mismo agente y conocimiento.
- Instagram, Facebook, publicaciones y asociación correcta de comentarios/mensajes.
- Integraciones personalizadas y herramientas API controladas.
- Módulos habilitables por plan, empresa, rol y usuario.
- Verticales configurables sin duplicar el núcleo.

## Política de integración

Para cada capacidad se documenta una de estas decisiones:

| Decisión | Uso |
|---|---|
| Conservar | Cumple requisitos y pruebas sin cambios sustanciales |
| Extender | La base es correcta y solo necesita campos, reglas o UI adicionales |
| Corregir | Tiene defectos de seguridad, concurrencia o comportamiento |
| Encapsular | Se mantiene temporalmente detrás de una interfaz estable |
| Reemplazar | Solo cuando la implementación existente no puede cumplir de forma segura |

## Política de interfaz

El estilo de WACRM sí puede cambiar. La referencia de Sin Límite Agent se usa para identidad, navegación, jerarquía, supervisión, agentes y módulos. La implementación se realiza dentro de los componentes y rutas existentes de Next.js; no se añade una segunda aplicación ni se copia un `package.json` alternativo.
