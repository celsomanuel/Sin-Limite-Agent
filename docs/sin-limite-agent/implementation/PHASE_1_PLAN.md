# Fase 1A — Plan físico de Foundation Supabase

> Generado en modo exclusivamente de análisis y planificación, según `docs/sin-limite-agent/prompts/02_FOUNDATION_SUPABASE.md`. Corregido en una segunda pasada ("FASE 1A — CORRECCIÓN FINAL DEL PLAN FOUNDATION") para eliminar ambigüedades, opcionalidades y una prueba imposible. No se modificó `src/`, `supabase/`, CI, configuración, `package.json`/`package-lock.json`, ni se crearon archivos `.env`. No se ejecutó `supabase start`, `supabase db reset`, `supabase db push`, `supabase link` ni ninguna migración. No se implementó nada de lo aquí descrito.

## 1. Identificación de rama, commit y estado inicial

- Rama: `phase/01-foundation`.
- Commit verificado: `f6ccadc4c7fbc5dbb05f7027ec97ba40953bf5ff`.
- `git status --short` al iniciar esta corrección: solo `?? docs/sin-limite-agent/implementation/PHASE_1_PLAN.md` (el propio plan de la pasada anterior).
- `git diff --check` al iniciar: exit 0, sin errores.
- Condiciones de la verificación inicial obligatoria: **cumplidas**.

## 2. Resumen ejecutivo

WACRM ya trae una fundación Supabase notablemente más completa de lo que sugiere el prompt de fase: 39 migraciones versionadas, un workflow de CI (`migrations.yml`) que reconstruye el esquema desde cero contra Postgres real y lo verifica con asserts de humo, clientes browser/server ya correctamente separados, y una convención de errores `{code, message}` ya vigente y documentada en la capa `/api/v1`. No existe: `seed.sql`, generación/verificación de tipos en CI, `request_id`/`trace_id`, logger estructurado, health checks, `npm audit` en CI, ni las tablas `audit_events`/`outbox_events`/`processed_events`/`dead_letter_jobs` del modelo objetivo.

El hallazgo más relevante de esta inspección es una **duplicación física confirmada**: existen **5 construcciones independientes y casi idénticas** de un cliente Supabase con `service_role` (`src/lib/ai/admin-client.ts`, `src/lib/automations/admin-client.ts`, `src/lib/flows/admin-client.ts`, y clientes locales embebidos en `src/app/api/whatsapp/webhook/route.ts` y `src/app/api/whatsapp/config/route.ts`), todas con el mismo patrón de singleton perezoso. Es candidata directa a **extender/consolidar**, no a duplicar más.

Fase 1B se plantea como una fase de **endurecimiento de aplicación y CI, sin ninguna migración SQL nueva** (ver §12: las cuatro tablas candidatas del modelo objetivo se difieren explícitamente por falta de consumidor demostrado). Tras la corrección, el plan queda además cerrado en tres puntos que antes eran ambiguos u opcionales:

- **Seed:** no se crea ningún `supabase/seed.sql` en Fase 1B, ni siquiera vacío. Se difiere completo a Fase 2 (§3, §21).
- **Tipos generados:** se añade `src/types/database.generated.ts` como archivo nuevo, generado y verificado en CI contra drift, sin tocar `src/types/index.ts` ni los imports productivos existentes (§4, §12).
- **`respond.ts`:** se difiere sin cambios; `request_id` se implementa en Fase 1B únicamente como response header de `middleware.ts`, no como campo del envelope `/api/v1` (§8, §13).

## 3. Inventario físico de Supabase existente

- `supabase/config.toml`: existe, es mínimo y deliberado (comentarios propios explican que es solo lo que el CLI necesita para levantar Postgres efímero en CI; no espeja el proyecto hosteado). `project_id = "wacrm"`, `db.port = 54322`, `db.shadow_port = 54320`, `db.major_version = 17`. **No requiere cambios. No se modifica en Fase 1B.**
- `supabase/seed.sql`: **no existe y Fase 1B no lo crea.** Decisión (corregida, ya no "opcional"):
  - Fase 1B sigue usando `--no-seed` en todo reset local y en CI, exactamente como hoy.
  - El seed multiempresa se difiere íntegramente a Fase 2.
  - Razón: los `usuarios`, `accounts`, `memberships`, roles y fixtures de RLS que un seed representativo necesitaría dependen del diseño N:N de `account_memberships` (ADR-014, Fase 2). Un seed escrito contra el modelo de propiedad actual (`assigned_agent_id` 1:1 vía `auth.users`) quedaría obsoleto en cuanto `account_memberships` exista.
  - Crear un seed ahora causaría retrabajo garantizado y no validaría el modelo objetivo multiempresa que Fase 2 introduce.
  - **No se crea un seed vacío como placeholder** — un archivo vacío no aporta evidencia ni valor y solo generaría la pregunta de por qué existe sin contenido.
- `supabase/migrations/**`: 39 archivos, `001` a `039`, confirmados físicamente (ver listado completo y análisis en `PHASE_0_AUDIT.md` §5). Inmutables; ninguno se modifica. Confirmado en esta pasada: `accounts` se crea físicamente en `017_account_sharing.sql:60-65` (`CREATE TABLE IF NOT EXISTS accounts (id UUID PRIMARY KEY DEFAULT uuid_generate_v4(), name TEXT NOT NULL, ...)`) — evidencia física para el endpoint de readiness (§8).
- `supabase/ci/verify-schema.sql`: existe. Único `DO $$ ... $$` (restricción documentada en el propio archivo: `supabase db query --file` no admite múltiples sentencias). Verifica existencia de `messages`, `whatsapp_config`, `storage.buckets`, bucket `chat-media`, bucket `flow-media`, `accounts`. Es un smoke test de objetos, **no verifica RLS**. **No se modifica en Fase 1B.**
- Generación de tipos: **no existe ningún mecanismo hoy.** `src/types/index.ts` está escrito a mano; no hay script `gen:types`, no hay `supabase` en `dependencies`/`devDependencies` de `package.json` (invocable solo vía `npx supabase@2.113.0`, versión confirmada instalable sin instalación global). Fase 1B cierra esta brecha con `src/types/database.generated.ts` (§4, §12) sin tocar `package.json` más allá de los 4 scripts de §7.
- Storage: 3 buckets declarados vía migración (`avatars` en 008, `flow-media` en 016/020, `chat-media` en 023/039). `chat-media` es **público** (hallazgo ya registrado en `PHASE_0_AUDIT.md` §14/§18, fuera del alcance de Fase 1 — no se toca aquí).
- Extensiones PostgreSQL: `uuid-ossp` (001), `vector` (030, pgvector). No hay `pg_cron`. No hay `supabase/functions/` (sin Edge Functions).
- Realtime: tablas añadidas explícitamente a `supabase_realtime` en migraciones puntuales (`messages`/`conversations` en 001, `flow_runs` en 010, `member_presence` en 024, `notifications` en 027, con `REPLICA IDENTITY FULL` donde aplica).
- Verificación de RLS: **no existe una prueba automatizada de políticas RLS**; solo existencia de objetos (`verify-schema.sql`). Diferido a Fase 2, junto a la matriz RLS multi-tenant (`account_memberships`).

## 4. Inventario de clientes Supabase y tipos

| Cliente | Ruta | Responsabilidad | Uso de `service_role` |
|---|---|---|---|
| Browser | `src/lib/supabase/client.ts` | Singleton `createBrowserClient` con anon key; usado en componentes cliente/hooks | No — solo `NEXT_PUBLIC_*` |
| Server (request-scoped) | `src/lib/supabase/server.ts` | `createServerClient` con cookies de la request; usado en Server Components y route handlers autenticados | No |
| Middleware | `src/middleware.ts` | Construye su propio `createServerClient` inline (patrón `request.cookies`/`supabaseResponse` propio de middleware) | No |
| Admin — IA | `src/lib/ai/admin-client.ts` | `supabaseAdmin()`, singleton perezoso con `service_role` | Sí |
| Admin — Automatizaciones | `src/lib/automations/admin-client.ts` | Idéntico patrón | Sí |
| Admin — Flows | `src/lib/flows/admin-client.ts` | Idéntico patrón | Sí |
| Admin — Webhook WhatsApp | `src/app/api/whatsapp/webhook/route.ts:28-34` | Función local `supabaseAdmin()`, mismo patrón, no exportada | Sí |
| Admin — Config WhatsApp | `src/app/api/whatsapp/config/route.ts:42-46` | `createAdminClient()` local, mismo patrón | Sí |

**Hallazgo de duplicación confirmado:** 5 implementaciones independientes del mismo patrón exacto (singleton perezoso + `createClient(url, service_role_key)`), sin un módulo compartido. Cero riesgo de `service_role` en frontend detectado — las 5 están en archivos server-only.

**Especificación corregida de `src/lib/supabase/admin.ts`** (reemplaza la versión anterior del plan):

- Primera línea del archivo: `import 'server-only'` — falla el build si algún módulo cliente intenta importarlo transitivamente, en vez de depender de una prueba de runtime imposible de expresar con Vitest en `environment: "node"`.
- Inicialización perezosa: mismo patrón `let _adminClient: SupabaseClient | null = null` que los 5 originales.
- Validación de `NEXT_PUBLIC_SUPABASE_URL` y `SUPABASE_SERVICE_ROLE_KEY` ocurre solo dentro de la función factory (server-only por construcción), nunca en top-level de un módulo que pudiera cargarse en el cliente.
- Si falta alguna variable, lanza un `Error` con un mensaje genérico ("Missing Supabase admin configuration") — **nunca** interpola el nombre exacto de la variable con su valor, y nunca imprime `process.env` completo ni parcial.
- Preserva exactamente las mismas opciones que los 5 clientes actuales usan hoy: ninguno de los 5 pasa un tercer argumento de opciones a `createClient(url, key)`, por lo que `admin.ts` tampoco lo hace — no se introducen `auth.persistSession`/`auth.autoRefreshToken` que no estaban antes, para no cambiar comportamiento observado. (Nota: si una inspección línea a línea en Fase 1B encontrara que alguno de los 5 sí pasa opciones adicionales no capturadas en la lectura de esta fase, `admin.ts` debe replicarlas exactamente antes de que los 5 puntos de uso se reduzcan a un import.)
- Los tres `admin-client.ts` existentes (`ai`, `automations`, `flows`) **reexportan temporalmente** la función compartida para compatibilidad: `export { supabaseAdmin } from '@/lib/supabase/admin'` — no se tocan sus consumidores en esta fase.

**Pruebas corregidas de `admin.ts`** (reemplazan la prueba anterior de "no se puede importar desde `use client`", que no es verificable en Vitest):

1. Singleton: dos llamadas sucesivas a `supabaseAdmin()` devuelven la misma instancia (`===`).
2. Configuración esperada: el cliente se construye con la URL y la key de `service_role` provistas por el entorno de prueba (verificable inspeccionando los argumentos pasados al mock de `createClient`, no el comportamiento real de red).
3. Error seguro si falta configuración: con `SUPABASE_SERVICE_ROLE_KEY` eliminada del entorno de prueba, `supabaseAdmin()` lanza, y el mensaje del error no contiene el valor de ninguna otra variable de entorno del proceso.
4. El mensaje de error no contiene la subcadena de ningún valor de `.env` de prueba (verificación por `expect(message).not.toContain(...)` contra los valores dummy usados en `vitest.config.ts`).

**Mock de `server-only` en `admin.test.ts` (añadido).** `src/lib/supabase/admin.ts` lleva `import 'server-only'` (§4). El paquete `server-only` está diseñado para fallar solo en un bundler de cliente (webpack/Next.js), no en Node/Vitest — pero para mantener el import productivo intacto sin depender de ese detalle de implementación, `src/lib/supabase/admin.test.ts` debe mockearlo explícitamente antes de importar el módulo bajo prueba: `vi.mock('server-only', () => ({}))`, colocado al inicio del archivo de test para aprovechar el hoisting automático de `vi.mock` que Vitest ya aplica (no se requiere `vi.hoisted` porque el factory no referencia variables externas). Inspección física confirmada en esta pasada: el repositorio no tiene hoy ninguna convención equivalente de mock de `server-only` (el único precedente físico, `src/lib/auth/account.ts`, evita deliberadamente el paquete `server-only` y documenta por qué en su propio comentario de cabecera — usa el límite natural de `next/headers` en su lugar). Por tanto, este mock se declara **inline en cada archivo de test que lo necesite**, sin crear un `setupFiles` global ni un archivo de utilidades nuevo solo para esto.

## 5. Estado de configuración, seed y reset

- Configuración (`config.toml`): cubierta, no requiere cambios.
- Seed: decisión cerrada en §3 — no se crea en Fase 1B, se difiere a Fase 2, no se crea un placeholder vacío.
- Reset: el mecanismo ya existe y está probado en CI (`migrations.yml`, `supabase db reset --local --no-seed`). Fase 1B añade scripts npm que fijan la versión del CLI explícitamente (§7), sin cambiar el comando que CI ya usa con éxito.

## 6. Estado de CI y workflows

| Elemento del checklist de Fase 1 | Estado antes de Fase 1B | Acción en Fase 1B |
|---|---|---|
| `npm ci` | Cubierto (`ci.yml`) | Sin cambio |
| Lint | Cubierto (`ci.yml`) | Sin cambio |
| Typecheck | Cubierto (`ci.yml`) | Sin cambio |
| Tests con `TZ=UTC` | **No cubierto** — `ci.yml` no fija `TZ`; pasa hoy solo porque `ubuntu-latest` ya es UTC | Añadir `TZ: UTC` explícito al `env` del job en `ci.yml` |
| Build con variables dummy | Cubierto (`ci.yml`) | Sin cambio |
| Reset local/CI de Supabase | Cubierto (`migrations.yml`, `supabase db start` + `db reset --local --no-seed`) | Sin cambio al comando; ver §9 para triggers |
| Verificación del esquema | Cubierto (`verify-schema.sql`) | Sin cambio al archivo |
| Tipos generados sin diferencias | **No cubierto** | Añadir paso en `migrations.yml` que genera y compara `src/types/database.generated.ts` (§12) |
| `npm audit` sin `--fix` | **No cubierto en CI** | Añadir paso en `ci.yml`, inmediatamente después de `npm ci`, sin `--fix` |
| Cobertura de ramas reales del producto | **No cubierto** — `ci.yml` restringe `pull_request`/`push` a `branches: [main]` únicamente | Ampliar triggers de `ci.yml` y `push` de `migrations.yml` (§9) |
| Detección de secretos | **No cubierto** | Diferido a fase posterior — no forma parte del alcance mínimo de Fase 1B |

Confirmado físicamente en esta pasada (`.github/workflows/ci.yml:3-7`): `pull_request: branches: [main]` y `push: branches: [main]` — ambos triggers están hoy limitados a `main`, no cubren `product/sin-limite-agent` ni `phase/**`. Confirmado en `migrations.yml:16-32`: el `pull_request` **no** tiene filtro de `branches` (ya cubre PRs contra cualquier rama, incluida `main` y `product/sin-limite-agent`), pero su `push` sí está limitado a `branches: [main]`.

## 7. Comandos Supabase pineados (corregido)

Ningún script depende de un binario global `supabase`. Todo comando usa `npx supabase@2.113.0` explícitamente — la misma versión pineada en `migrations.yml` vía `supabase/setup-cli@v1`. `supabase` **no** se añade a `dependencies` ni `devDependencies`; `package-lock.json` no cambia.

Scripts nuevos y cerrados a añadir en `package.json` (`scripts`):

```json
"supabase:start": "npx supabase@2.113.0 start",
"supabase:reset": "npx supabase@2.113.0 db reset --local --no-seed",
"supabase:verify": "npx supabase@2.113.0 db query --local --file supabase/ci/verify-schema.sql",
"supabase:types": "npx supabase@2.113.0 gen types --local > src/types/database.generated.ts"
```

Distinción exacta de comandos:

- **Desarrollo local completo** (deja el entorno arriba para trabajar): `npx supabase@2.113.0 start`.
- **Reset local** (reconstrucción desde cero, usado para validar migraciones): `npx supabase@2.113.0 db reset --local --no-seed`.
- **CI actual de migraciones**: `migrations.yml` usa `supabase db start` seguido de `supabase db reset --local --no-seed` (confirmado físicamente en `migrations.yml:53-64`) — **se conserva sin cambios**, es el comando que ya funciona en el runner `ubuntu-latest`.

**Verificación física del comando de generación de tipos** (obligatoria por la corrección, no adivinada): se ejecutó `npx supabase@2.113.0 gen types --help` en este entorno. Salida relevante:

```
USAGE
  supabase gen types [flags] [<language>]
FLAGS
  --local    Generate types from the local dev database.
  --lang choice    Output language of the generated types. (default typescript) (choices: typescript, go, swift, python)
EXAMPLES
  # Generate types from the local dev database
  supabase gen types --local
```

Confirmado: en `2.113.0`, `--lang` es un flag válido y también existe un argumento posicional `[<language>]`, pero el valor por defecto de salida ya es `typescript` sin necesidad de especificarlo. El comando exacto y mínimo, tal como aparece en el ejemplo oficial del propio `--help`, es:

```
npx supabase@2.113.0 gen types --local
```

No se usa `npx supabase@2.113.0 gen types typescript --local` (forma posicional) ni `--lang typescript` porque ninguna es necesaria — serían redundantes frente al default ya verificado, y el plan no debe introducir sintaxis no requerida.

**Windows / bloqueo de `db start`:** si `supabase start` o `supabase db reset` fallan o se cuelgan en Windows (dependencia de Docker Desktop, WSL2, o virtualización), Fase 1B **no improvisará una corrección destructiva** (no se reinstala Docker automáticamente, no se fuerza `docker system prune`, no se cambia configuración de virtualización sin aprobación). Se probará primero el comando oficial (`npx supabase@2.113.0 start`) con la evidencia de su fallo documentada tal cual (mensaje de error completo, sin redactar, porque no contiene secretos de producción), y si no se resuelve con el flujo oficial de Supabase CLI, el gate de Fase 1B para esa validación local específica se marca `BLOCKED` con esa evidencia — la validación en CI (`ubuntu-latest`, ya probada y verde) sigue siendo la fuente de verdad para el gate global si el bloqueo es exclusivamente del entorno Windows local.

## 8. Estado de errores, request_id, logging y health checks

### 8.1 Convención de errores (`respond.ts`) — decisión cerrada

Coexisten dos convenciones, ya documentadas como intencionalmente distintas en el propio código (`src/lib/api/v1/respond.ts:10-14`): el envelope `{ data }` / `{ error: { code, message } }` de `/api/v1`, y el `{ error: string }` ad-hoc de las 101 ocurrencias en rutas internas del dashboard.

**Decisión aplicada: Opción A.** `src/lib/api/v1/respond.ts` **no se modifica en Fase 1B.** Razón: modificar el envelope para añadir un campo `request_id` que ningún endpoint todavía popula ni ningún cliente todavía consume sería un cambio de superficie pública sin consumidor demostrado — la misma regla anti-especulativa que ya rige la decisión de diferir `audit_events`/`outbox_events` (§11) se aplica aquí. `request_id` se implementa en Fase 1B exclusivamente como **response header** (`x-request-id`) generado/propagado en `src/middleware.ts` (§8.2), visible para cualquier consumidor sin tocar el contrato JSON de ninguna API todavía. La adopción de `request_id` dentro del envelope de `/api/v1` (y la extensión equivalente para las rutas internas) queda diferida a la fase en la que se modifique un endpoint concreto por otra razón y pueda demostrarse con un test de compatibilidad — no en esta fase mínima.

### 8.2 `request_id` (corregido)

- `x-request-id` entrante se acepta **únicamente si es un UUID válido** (formato v4 estándar, validado con una expresión regular estricta de 36 caracteres con guiones en las posiciones correctas). Cualquier valor ausente, vacío, más largo de 36 caracteres, con saltos de línea, o que no matchee el patrón UUID, se descarta y se reemplaza por `crypto.randomUUID()`.
- **Propagación mediante clon de headers, no mutación directa (corregido).** `NextRequest.headers` no se muta in place. El patrón exacto, verificado contra el `src/middleware.ts` físico actual (confirmado en esta pasada: construye `let supabaseResponse = NextResponse.next({ request })` al inicio y lo reconstruye idénticamente dentro del callback `setAll` de las cookies, líneas 5 y 17):
  1. Calcular `requestId` (UUID entrante validado o `crypto.randomUUID()`) antes de construir cualquier `NextResponse`.
  2. `const requestHeaders = new Headers(request.headers)`.
  3. `requestHeaders.set('x-request-id', requestId)`.
  4. Reemplazar **ambas** apariciones físicas de `NextResponse.next({ request })` (la inicial y la que el callback `setAll` reconstruye tras rotar cookies de Auth) por `NextResponse.next({ request: { headers: requestHeaders } })`, de modo que `supabaseResponse` — en cualquiera de sus dos construcciones — porte siempre los headers propagados hacia los route handlers.
  5. Extender `withRefreshedCookies` (la función ya existente que copia las cookies de `supabaseResponse` sobre cualquier respuesta devuelta) para que, en el mismo paso, también haga `response.headers.set('x-request-id', requestId)` — así cada rama de retorno (los dos `redirect`, el `401` JSON, y el `supabaseResponse` final) queda cubierta desde un único punto, sin construir un segundo `NextResponse` incompatible y sin omitir ninguna rama.
  6. No se muta `request.headers` directamente en ningún punto — el único mecanismo de propagación hacia los handlers aguas abajo es el `NextResponse.next({ request: { headers } })` del paso 4.
- **Preservación estricta de cookies de Auth:** el mecanismo de `withRefreshedCookies` y el fix documentado de refresco de cookies (referencia a "issue #288") no se alteran — solo se extienden para además estampar `x-request-id`, sobre las mismas respuestas que ya gestionan las cookies de Supabase Auth. No se crea un segundo `NextResponse` en paralelo.
- No se implementa `traceparent` distribuido ni tracing simulado. El tipo del logger (§8.3) reserva un campo `trace_id?: string` para cuando exista una fuente real de tracing (jobs/eventos), pero Fase 1B no lo puebla ni lo simula.

**Pruebas a añadir en `src/middleware.test.ts`** (archivo confirmado existente, no un archivo nuevo):

1. Request sin `x-request-id` → la respuesta lleva un `x-request-id` con formato UUID v4 válido.
2. Request con `x-request-id` UUID válido → la respuesta devuelve exactamente el mismo valor.
3. Request con `x-request-id` inválido (vacío, con salto de línea, o cadena arbitraria no-UUID) → la respuesta lleva un UUID nuevo generado, no el valor inválido recibido.
4. Las cookies de sesión que el middleware de Supabase Auth ya establece siguen presentes y sin alteración en la respuesta, con y sin `x-request-id` entrante (regresión explícita contra el fix de "issue #288").

### 8.3 Logger con consumidor real (corregido)

`src/lib/log.ts` no queda como código muerto: en Fase 1B se usa desde `GET /api/health/ready` (§8.4) cuando la verificación de Supabase falla o agota el timeout — ese es su único consumidor productivo en esta fase, y es suficiente para justificar su existencia sin ser especulativo.

Especificación:

- `import 'server-only'` como primera línea.
- Produce una única línea JSON por evento (`console.error`/`console.warn`/`console.info` según `level`, con `JSON.stringify` del objeto de evento completo — nunca `console.log` con múltiples argumentos separados).
- Forma del evento: `{ level, event, timestamp, request_id?, ...context }` — `timestamp` en ISO 8601, `request_id` solo si se provee explícitamente por el llamador.
- Redacción **recursiva**: recorre objetos anidados (incluyendo arrays) y reemplaza por `"[REDACTED]"` cualquier valor cuya clave (insensible a mayúsculas) sea o contenga `authorization`, `cookie`, `set-cookie`, `token`, `secret`, `password`, o `key`.
- Tolera un `Error` como valor de contexto: si algún campo es una instancia de `Error`, se serializa como `{ name, message }` (sin `stack` por defecto, para no filtrar rutas de archivo internas en logs que pudieran exponerse) en vez de lanzar o producir `{}`.
- No registra el cuerpo de mensajes de conversación, prompts de IA, ni ningún contenido de usuario final — solo metadatos de operación (evento, IDs, códigos de estado).
- No reemplaza ningún `console.*` existente en el resto del repositorio — los 79 archivos que hoy usan `console.*` directamente quedan fuera de esta fase, adopción incremental fase a fase.

**Pruebas a añadir en `src/lib/log.test.ts`:**

1. Un contexto con `{ authorization: 'Bearer x', cookie: 'y', api_key: 'z', account_id: '123' }` produce una salida serializada donde `account_id` es visible pero los valores de `authorization`/`cookie`/`api_key` no aparecen en ninguna parte del string resultante.
2. Redacción recursiva: una clave sensible anidada dentro de un objeto (`{ meta: { nested: { password: 'p' } } }`) también se redacta.
3. Un valor `Error` en el contexto no lanza y produce `{ name, message }` en la salida.
4. La salida es JSON parseable de una sola línea (sin saltos de línea internos) y contiene `level`, `event`, `timestamp`.

**Mock de `server-only` en `log.test.ts` (añadido).** Igual que en `admin.test.ts` (§4): `src/lib/log.ts` lleva `import 'server-only'`, por lo que `src/lib/log.test.ts` debe declarar `vi.mock('server-only', () => ({}))` antes del import efectivo del módulo bajo prueba, aprovechando el hoisting automático de `vi.mock`. Sin `setupFiles` global ni archivo de utilidades nuevo — mismo criterio que §4, ya que la inspección física no encontró una convención equivalente existente en el repositorio.

**Extensión a tests que importan estos módulos indirectamente.** `src/app/api/health/ready/route.test.ts` (§8.4) importa `src/app/api/health/ready/route.ts`, que a su vez importa `src/lib/supabase/admin.ts` (y, en el camino de error, `src/lib/log.ts`) — ambos con `import 'server-only'`. Por tanto `src/app/api/health/ready/route.test.ts` debe declarar el mismo `vi.mock('server-only', () => ({}))` al inicio del archivo. `src/app/api/health/route.test.ts` no lo necesita: la especificación de liveness (§8.4) no invoca `supabaseAdmin()` ni el logger.

### 8.4 `GET /api/health` y `GET /api/health/ready` (corregido)

**`GET /api/health` (liveness):** no depende de Supabase ni de ningún servicio externo; responde `200 { status: "ok" }` de inmediato. Incluye `Cache-Control: no-store`.

**`GET /api/health/ready` (readiness), especificación exacta:**

- Usa el cliente admin compartido y server-only de `src/lib/supabase/admin.ts` (§4) — no depende de una sesión de usuario ni de cookies.
- Realiza una lectura mínima: `supabaseAdmin().from('accounts').select('id').limit(1)` — `accounts` es una tabla estable confirmada físicamente en `017_account_sharing.sql:60` (§3); se selecciona solamente la columna `id`, limitada a una fila. **No se describe como "select 1"** — PostgREST/`supabase-js` no ejecuta SQL arbitrario sin una función RPC explícita; esto es una consulta `select` normal contra una tabla real, acotada a una columna y una fila.
- Aplica un timeout corto encadenando `.abortSignal(AbortSignal.timeout(2000))` sobre el query builder — confirmado físicamente en esta pasada que el método `abortSignal(signal: AbortSignal)` existe en `PostgrestTransformBuilder` de la versión instalada de `@supabase/postgrest-js` (dependencia transitiva de `@supabase/supabase-js@^2.107.0` ya declarada en `package.json`), incluyendo el uso de `AbortSignal.timeout(ms)` documentado en su propio comentario de ejemplo.
- Responde `200` con `{ status: "ok" }` cuando la consulta tiene éxito.
- Responde `503` con `{ status: "unavailable" }` cuando la consulta falla o el `AbortSignal` dispara el timeout — misma estructura genérica en ambos casos de error, sin distinguir el motivo en el cuerpo.
- Incluye `Cache-Control: no-store` en ambas respuestas (200 y 503) para que ningún proxy/CDN cachee el estado de salud.
- **Nunca** incluye en el cuerpo de la respuesta: URL de Supabase, claves, SQL, stack trace, nombre interno de tabla (`accounts` no se menciona en la respuesta), ni el mensaje de error original devuelto por Supabase/PostgREST.
- El error real (mensaje de PostgREST, código, causa del timeout) se emite **solamente** a través de `src/lib/log.ts` (§8.3), con redacción, como único consumidor productivo del logger en esta fase.

**Pruebas a añadir:**

- `src/app/api/health/route.test.ts`: `GET` responde `200` con `{ status: 'ok' }`, con `Cache-Control: no-store`, sin invocar ningún cliente Supabase (verificable con un spy que confirme cero llamadas a `supabaseAdmin`).
- `src/app/api/health/ready/route.test.ts`: `GET` responde `200` cuando el mock de la consulta tiene éxito; responde `503` cuando el mock falla o cuando se simula el disparo del `AbortSignal`; en ambos casos el cuerpo no contiene `NEXT_PUBLIC_SUPABASE_URL`, ninguna clave, ni el mensaje de error original; se confirma que el logger fue invocado exactamente en el camino de error, no en el de éxito.

## 9. CI en las ramas reales del producto (corregido)

Confirmado físicamente: `ci.yml` restringe hoy `pull_request` y `push` a `branches: [main]` (`.github/workflows/ci.yml:3-7`); `migrations.yml` no restringe `pull_request` por rama pero sí su `push` a `[main]` (`.github/workflows/migrations.yml:16-32`).

**Cambios propuestos a `ci.yml`:**

```yaml
on:
  pull_request:
    branches: [main, product/sin-limite-agent]
  push:
    branches: [main, product/sin-limite-agent, 'phase/**']
```

**Cambios propuestos a `migrations.yml`** (conservando exactamente los `paths` existentes y ampliándolos solo con lo que la corrección exige verificar):

```yaml
on:
  pull_request:
    paths:
      - 'supabase/**'
      - 'src/types/database.generated.ts'
      - '.github/workflows/migrations.yml'
  push:
    branches: [main, product/sin-limite-agent, 'phase/**']
    paths:
      - 'supabase/**'
      - 'src/types/database.generated.ts'
      - '.github/workflows/migrations.yml'
```

(El `pull_request` de `migrations.yml` no necesita lista de `branches` — ya cubre PRs contra cualquier rama de destino, incluidas `main` y `product/sin-limite-agent`, sin cambio necesario en ese campo.)

**`TZ=UTC` explícito:** se añade `TZ: UTC` al bloque `env` del job `check` en `ci.yml`.

**`npm audit`:** se añade como paso `Audit dependencies`, ubicado inmediatamente después de `Install dependencies` (`npm ci`) y antes de `Lint`, ejecutando `npm audit --audit-level=high` sin `--fix`.

## 10. Tabla: capacidad / existe / extender / crear / diferir / evidencia física

| Capacidad | Existe | Extender | Crear | Diferir | Evidencia física |
|---|---|---|---|---|---|
| `supabase/config.toml` | Sí | — | — | — | `supabase/config.toml` |
| Seed ficticio | No | — | — | **Sí → Fase 2** (no se crea, ni vacío) | Ausente; `--no-seed` en `migrations.yml:64` |
| Reset local reproducible | Sí (CI) | Sí (scripts npm pineados, §7) | — | — | `.github/workflows/migrations.yml` |
| Verificación de esquema (objetos) | Sí | — | — | — | `supabase/ci/verify-schema.sql` |
| Verificación de RLS automatizada | No | — | — | Sí → Fase 2 | Sin test equivalente hoy |
| Generación/diff de tipos en CI | No | — | Sí (`database.generated.ts` + paso CI) | — | Ausente; `src/types/index.ts` manual |
| Cliente browser | Sí | — | — | — | `src/lib/supabase/client.ts` |
| Cliente server (request) | Sí | — | — | — | `src/lib/supabase/server.ts` |
| Cliente admin (`service_role`) | Sí, 5 veces duplicado | Sí (consolidar en 1) | — | — | §4 |
| Convención de errores `/api/v1` | Sí | **No** (diferido, §8.1) | — | Sí → fase donde se toque un endpoint concreto | `src/lib/api/v1/respond.ts` |
| Convención de errores `/api/*` interna | Sí (ad-hoc) | — | — | Sí → incremental, fase a fase | 101 ocurrencias de `NextResponse.json({ error` |
| `request_id` | No | — | Sí (mínimo, como header, §8.2) | — | Cero resultados en `src/` |
| Logger estructurado JSON | No | — | Sí (con consumidor real, §8.3) | — | Solo `console.*` disperso |
| Health check liveness | No | — | Sí | — | Sin rutas `*health*` |
| Health check readiness | No | — | Sí (especificado exacto, §8.4) | — | Sin rutas `*health*` |
| CI: `TZ=UTC` en tests | No | Sí (una línea en `ci.yml`) | — | — | `.github/workflows/ci.yml` |
| CI: `npm audit` | No | Sí (paso nuevo en `ci.yml`) | — | — | Ausente en ambos workflows |
| CI: cobertura de ramas del producto | No | Sí (`ci.yml`, `push` de `migrations.yml`) | — | — | §9 |
| CI: detección de secretos | No | — | — | Sí → fase posterior | Ausente |
| `audit_events` | No | — | — | **Sí** (sin consumidor en Fase 1) | `PHASE_0_AUDIT.md` §5 |
| `outbox_events` | No | — | — | **Sí** (Fase 3/7) | Ídem |
| `processed_events` | No | — | — | **Sí** (Fase 3) | Ídem |
| `dead_letter_jobs` | No | — | — | **Sí** (Fase 6/7) | Ídem |
| `account_memberships` | No | — | — | Prohibido crear en Fase 1 | ADR-014 |
| `assigned_membership_id` | No | — | — | Prohibido crear en Fase 1 | ADR-014 |

## 11. Migraciones propuestas

**Ninguna.** Las cuatro tablas candidatas evaluadas (`audit_events`, `outbox_events`, `processed_events`, `dead_letter_jobs`) no tienen consumidor demostrado dentro del alcance de Fase 1 — análisis completo sin cambios respecto a la pasada anterior de este plan (mismas razones: cada una depende de infraestructura o de un segundo canal que todavía no existe). No se crea `account_memberships` ni `assigned_membership_id` (Fase 2/4, ADR-014). No se modifica `assigned_agent_id`, `conversations`, `messages`, ni su RLS. No se crean `channel_accounts`/`channel_events`, roles/permisos/departamentos, ni planes/cuotas. Si en el futuro se propone una migración nueva, el siguiente número físicamente disponible es `040`.

## 12. Especificación cerrada de `src/types/database.generated.ts`

Archivo nuevo, generado, **no manual**:

- Se genera desde la base Supabase local reconstruida (`npx supabase@2.113.0 db reset --local --no-seed` seguido de `npx supabase@2.113.0 gen types --local`, §7).
- **No reemplaza** `src/types/index.ts`. `src/types/index.ts` sigue siendo la capa manual/compatibilidad usada por el código productivo existente; ningún import productivo cambia en Fase 1B; `src/types/index.ts` no participa en el diff de CI de esta fase.
- **Qué detecta exactamente el drift (corregido).** CI reconstruye el esquema desde cero a partir de las 39 migraciones (+ eventuales futuras), genera con ese esquema reconstruido un *snapshot nuevo* de tipos, y compara ese snapshot contra `src/types/database.generated.ts` versionado en el repositorio (`diff` entre ambos). Esto detecta drift entre **el esquema reconstruido desde las migraciones y el snapshot generado versionado** — es decir, confirma que `database.generated.ts` sigue siendo un reflejo fiel de lo que las migraciones producen. **No demuestra** que `src/types/index.ts` (manual) esté sincronizado con el esquema — esa capa manual queda fuera del diff en esta fase; su migración/adopción incremental hacia los tipos generados se hace fase a fase, endpoint por endpoint, en fases posteriores.
- **No se edita manualmente** — cualquier corrección necesaria se hace regenerando desde el esquema, nunca a mano.

**Verificación reproducible añadida a `migrations.yml`**, como paso nuevo tras "Verify the resulting schema":

```yaml
- name: Generate types and check for drift
  run: |
    supabase gen types --local > /tmp/database.generated.ts
    diff src/types/database.generated.ts /tmp/database.generated.ts
```

El `diff` compara el snapshot recién generado (`/tmp/database.generated.ts`, derivado del esquema reconstruido en el mismo job) contra el archivo versionado del repositorio — nunca contra `src/types/index.ts`.

- Arranca/resetea Supabase local (pasos ya existentes en el mismo job, sin duplicar).
- Genera tipos usando la versión pineada del CLI (`supabase/setup-cli@v1` con `version: 2.113.0`, ya configurado en el job — el paso nuevo reutiliza el mismo binario, no reinstala nada).
- Compara el resultado generado contra el archivo versionado (`diff`, que sale con código distinto de cero y falla el job si difieren).
- **No sobrescribe** el archivo versionado dentro de CI — la generación ocurre en `/tmp/`, nunca sobre `src/types/database.generated.ts` del checkout; solo se compara.
- Si el diff falla, el mensaje de CI indica que `src/types/database.generated.ts` está desactualizado y debe regenerarse localmente y commitearse — no hay auto-fix.

## 13. Lista cerrada de archivos que Fase 1B modificaría

| Archivo | Cambio |
|---|---|
| `src/lib/ai/admin-client.ts` | Reemplazar cuerpo por reexport de `@/lib/supabase/admin` |
| `src/lib/automations/admin-client.ts` | Ídem |
| `src/lib/flows/admin-client.ts` | Ídem |
| `src/app/api/whatsapp/webhook/route.ts` | Eliminar función local `supabaseAdmin()` (líneas 28-34), importar la compartida |
| `src/app/api/whatsapp/config/route.ts` | Eliminar función local `createAdminClient()` (líneas 42-46), importar la compartida |
| `src/middleware.ts` | Generar/validar `x-request-id` y propagarlo mediante clon de `Headers` mediante `NextResponse.next({ request: { headers } })` (§8.2), extendiendo `withRefreshedCookies` para estampar el header en toda respuesta devuelta, sin mutar `request.headers` directamente |
| `src/middleware.test.ts` (archivo existente, confirmado físicamente) | Añadir las 4 pruebas de `request_id` y de preservación de cookies (§8.2) |
| `vitest.config.ts` | Añadir `TZ: "UTC"` a `test.env` |
| `.github/workflows/ci.yml` | Ampliar `on.pull_request.branches`/`on.push.branches` (§9), añadir `TZ: UTC` al `env` del job, añadir paso `npm audit --audit-level=high` tras `npm ci` |
| `.github/workflows/migrations.yml` | Ampliar `on.push.branches` y `paths` (§9), añadir paso de generación/diff de tipos (§12) |
| `package.json` | Añadir los 4 scripts de §7 (`supabase:start`, `supabase:reset`, `supabase:verify`, `supabase:types`); no se añade `supabase` a dependencias |

**Archivos que explícitamente no se modifican:** `package-lock.json`, `src/types/index.ts`, `supabase/config.toml`, `supabase/seed.sql` (no existe y no se crea), las 39 migraciones, `supabase/ci/verify-schema.sql`, cualquier lógica o RLS de `conversations`/`messages`, `src/lib/api/v1/respond.ts` (§8.1).

## 14. Lista cerrada de archivos que Fase 1B crearía

| Archivo | Propósito |
|---|---|
| `src/lib/supabase/admin.ts` | Único factory compartido del cliente `service_role`, server-only (§4) |
| `src/types/database.generated.ts` | Tipos generados desde el esquema local, evidencia de drift (§12) |
| `src/lib/log.ts` | Logger estructurado JSON server-only, con redacción recursiva (§8.3) |
| `src/lib/log.test.ts` | Pruebas de redacción y tolerancia a `Error` (§8.3) |
| `src/app/api/health/route.ts` | Liveness (§8.4) |
| `src/app/api/health/route.test.ts` | Prueba de liveness (§8.4) |
| `src/app/api/health/ready/route.ts` | Readiness contra `accounts.id` con timeout (§8.4) |
| `src/app/api/health/ready/route.test.ts` | Pruebas de readiness éxito/fallo/timeout (§8.4) |
| `src/lib/supabase/admin.test.ts` | Pruebas de singleton, configuración y error seguro (§4) |
| `docs/sin-limite-agent/implementation/PHASE_1_REPORT.md` | Informe de cierre de Fase 1B con tabla `existía/se extendió/se añadió` y gate PASS/BLOCKED |

No hay archivos "opcionales" en esta lista — todos son de creación obligatoria en Fase 1B.

## 15. Pruebas exactas que se añadirían

Consolidado de §4, §8.2, §8.3 y §8.4 — conteo corregido y cerrado:

**4 archivos de prueba nuevos:**

1. `src/lib/supabase/admin.test.ts` — singleton, configuración esperada, error seguro sin configuración, mensaje de error sin secretos (§4).
2. `src/lib/log.test.ts` — redacción de claves sensibles (incluida anidada), tolerancia a `Error`, salida JSON de una línea (§8.3).
3. `src/app/api/health/route.test.ts` — 200 siempre, `Cache-Control: no-store`, cero llamadas a Supabase (§8.4).
4. `src/app/api/health/ready/route.test.ts` — 200 en éxito, 503 en fallo/timeout, cuerpo sin secretos ni mensaje original, logger invocado solo en el camino de error (§8.4).

**1 archivo de prueba existente modificado:**

5. `src/middleware.test.ts` (extensión) — UUID entrante válido preservado, UUID entrante inválido reemplazado, ausencia genera UUID nuevo, cookies de Auth preservadas en todos los casos (§8.2).

**Suites de regresión existentes que se ejecutan sin ser modificadas** (no son archivos nuevos ni se listan en §14):

- `src/app/api/whatsapp/webhook/route.test.ts` (webhook de WhatsApp).
- Pruebas existentes de automatizaciones.
- Pruebas existentes de flows.

Las tres deben seguir pasando sin cambios tras la consolidación del cliente admin (§4).

## 16. Comandos exactos para validación local

```bash
# Instalación y calidad
npm ci
npm audit --audit-level=high
npm run lint
npm run typecheck
TZ=UTC npm test
# PowerShell equivalente para el paso anterior:
#   $env:TZ = "UTC"; npm test; Remove-Item Env:TZ

# Build con variables dummy (no secretas, iguales a CI)
NEXT_PUBLIC_SUPABASE_URL=https://ci.example.supabase.co \
NEXT_PUBLIC_SUPABASE_ANON_KEY=ci-dummy-anon-key \
ENCRYPTION_KEY=0000000000000000000000000000000000000000000000000000000000000000 \
META_APP_SECRET=ci-dummy-meta-secret \
npm run build

# Supabase local (requiere Docker Desktop en ejecución) — vía scripts npm pineados (§7)
npm run supabase:start
npm run supabase:reset
npm run supabase:verify
npm run supabase:types
git diff --exit-code src/types/database.generated.ts
npx supabase@2.113.0 stop
```

## 17. Comandos exactos para CI

- `ci.yml` (extendido): `npm ci` → `npm audit --audit-level=high` → `npm run lint` → `npm run typecheck` → `npm test` (con `env.TZ: UTC` en el job) → `npm run build`. Triggers ampliados según §9.
- `migrations.yml` (extendido): `supabase db start` → `supabase db reset --local --no-seed` → `supabase db query --local --file supabase/ci/verify-schema.sql` → generación y diff de `database.generated.ts` (§12). Triggers ampliados según §9.

## 18. Estrategia de compatibilidad y rollback/compensación

Fase 1B no propone ninguna migración SQL, por lo que no hay estado de base de datos que revertir. Todos los cambios son de aplicación/CI y se revierten con un simple revert de commit:

- Consolidación del cliente admin: extracción pura sin cambio de comportamiento; las pruebas existentes de webhook/automatizaciones/flows actúan como red de seguridad.
- `request_id`/logger/health checks: aditivos, no reemplazan lógica existente en `middleware.ts` más allá de propagar `x-request-id` mediante el clon de `Headers` y extender `withRefreshedCookies` (§8.2) para estamparlo en cada respuesta.
- `respond.ts`: sin cambios (§8.1) — cero riesgo de compatibilidad porque no se toca.
- `database.generated.ts`: archivo nuevo, no consumido por código productivo en esta fase; eliminarlo no rompe nada, solo desactiva el chequeo de drift en CI.
- CI (`TZ=UTC`, `npm audit`, triggers ampliados): cambios de configuración de pipeline, reversibles con un revert; `npm audit` sin `--fix` no modifica `package-lock.json`.

## 19. Dependencias y prerrequisitos locales

- Node.js `v22.22.3` (cumple `engines: >=20.0.0`), npm `10.9.8` — ya disponibles.
- Docker — requerido únicamente para `npm run supabase:start`/`supabase:reset` local; no requerido para lint/typecheck/test/build. Si falla en Windows, ver protocolo de §7 (no destructivo, posible `BLOCKED` acotado al entorno local).
- Supabase CLI: no instalado globalmente; invocado exclusivamente vía `npx supabase@2.113.0`, idéntico a la versión pineada en `migrations.yml` — sin desvío de versión entre entornos tras esta corrección.
- Ninguna dependencia npm nueva: el logger usa solo `JSON.stringify`/`console`; `request_id` usa `crypto.randomUUID()` ya usado en el repo (`src/lib/webhooks/deliver.ts`, entre otros); el readiness usa `abortSignal`/`AbortSignal.timeout` ya disponible en la versión instalada de `@supabase/postgrest-js` (confirmado físicamente en esta pasada).

## 20. Elementos expresamente fuera de alcance

- `account_memberships`, `assigned_membership_id` (Fase 2/4, ADR-014).
- Cualquier cambio a `assigned_agent_id`, `conversations`, `messages`, o su RLS.
- Roles, permisos, departamentos, planes, cuotas.
- `channel_accounts`, `channel_events`.
- Omnicanalidad, bandeja/supervisión, agentes IA, RAG, multimodal, agenda, catálogo, superadmin.
- Reescritura masiva de las 101 rutas internas `/api/*` a un nuevo envelope de error.
- Modificación de `src/lib/api/v1/respond.ts` (§8.1).
- `audit_events`, `outbox_events`, `processed_events`, `dead_letter_jobs` (diferidas, §11).
- Seed multiempresa (`supabase/seed.sql`), diferido a Fase 2 (§3).
- `traceparent`/tracing distribuido real (§8.2).
- Sentry, OpenTelemetry, Redis o cualquier servicio externo de observabilidad.
- Detección automatizada de secretos en CI (diferida a fase posterior).
- Corrección del bucket `chat-media` público (hallazgo de Fase 0, pendiente para su propia fase de hardening de Storage).

## 21. Riesgos y bloqueos

1. **[Riesgo bajo]** Docker es requisito para `npm run supabase:start`/`supabase:reset` local; protocolo no destructivo ante fallo documentado en §7 — puede resultar en un `BLOCKED` acotado al entorno Windows local sin bloquear el gate de CI (ya verde en `ubuntu-latest`).
2. **[Riesgo bajo]** La consolidación del cliente admin toca `src/app/api/whatsapp/webhook/route.ts`, una ruta productiva crítica y ya bien probada. Mitigación: extracción mecánica sin cambio de lógica, correr la suite completa (`TZ=UTC npm test`) antes y después.
3. **[Riesgo bajo]** Si alguno de los 5 clientes admin actuales resultara tener opciones de `createClient` no capturadas en la lectura de esta fase, `admin.ts` debe replicarlas exactamente antes de consolidar — verificación línea a línea obligatoria al implementar, no asumida.
4. **[Sin bloqueo]** No se identificó ningún bloqueo que impida iniciar Fase 1B con el alcance aquí descrito.

## 22. Criterios del gate de Fase 1B (corregido)

- Cliente admin consolidado en `src/lib/supabase/admin.ts` y probado (singleton, configuración, error seguro).
- `GET /api/health` y `GET /api/health/ready` probados, incluyendo camino de error/timeout con logger invocado.
- `request_id` probado (UUID válido preservado, inválido reemplazado, ausente genera uno nuevo) sin romper cookies de Auth.
- Logger probado y usado por readiness — no es código muerto.
- `src/types/database.generated.ts` generado y versionado, sin reemplazar `src/types/index.ts`.
- CI detecta drift entre `database.generated.ts` y el esquema real (paso de diff en `migrations.yml`).
- `TZ: UTC` explícito en `ci.yml`.
- `npm audit --audit-level=high` sin `--fix`, inmediatamente tras `npm ci`.
- Reset completo de las 39 migraciones mediante CLI `2.113.0` (`npm run supabase:reset`).
- `supabase/ci/verify-schema.sql` pasa.
- Lint sin errores.
- Typecheck pasa.
- Los 825/825 tests existentes más los nuevos de esta fase pasan (con `TZ=UTC`).
- Build pasa con variables dummy.
- `package-lock.json` permanece byte-idéntico (sin diff).
- Ninguna migración SQL nueva.
- `docs/sin-limite-agent/implementation/PHASE_1_REPORT.md` completo, con tabla `existía/se extendió/se añadió` y gate PASS/BLOCKED.

## 23. Orden recomendado de implementación en commits pequeños

1. Consolidar el cliente admin (`src/lib/supabase/admin.ts` + `admin.test.ts` + actualizar los 5 puntos de uso) — riesgo más alto, se hace primero para validarlo con la suite completa cuanto antes.
2. Añadir `TZ: "UTC"` a `vitest.config.ts`.
3. Ampliar triggers y añadir `TZ: UTC` + `npm audit` a `.github/workflows/ci.yml`.
4. Ampliar triggers de `.github/workflows/migrations.yml`.
5. Añadir los 4 scripts npm pineados (§7) a `package.json`.
6. Generar `src/types/database.generated.ts` localmente y añadir el paso de diff en `migrations.yml`.
7. Añadir `src/lib/log.ts` + `src/lib/log.test.ts`.
8. Añadir `request_id` en `src/middleware.ts` + extender `src/middleware.test.ts`.
9. Añadir `GET /api/health` y `GET /api/health/ready` con sus pruebas (consumiendo el logger del paso 7).
10. Escribir `docs/sin-limite-agent/implementation/PHASE_1_REPORT.md` con evidencia de cada paso.

## 24. Estado final del planning gate

`PHASE 1A PLANNING GATE: PASS`
