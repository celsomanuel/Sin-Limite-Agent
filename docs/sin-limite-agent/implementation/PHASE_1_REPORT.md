# FASE 1B — Foundation Supabase — Informe de implementación

**Estado del gate: `PHASE 1B IMPLEMENTATION GATE: PASS`**

Este informe documenta el trabajo completo de Fase 1B, incluidos los tres
bloqueos encontrados durante la implementación y su resolución vía Manifest
Amendment 001, 002 y 003, cada uno autorizado explícitamente antes de
aplicarse. No se ha hecho commit ni push. No se ha iniciado Fase 2. El
hallazgo documentado en la §9 (error de tipos pre-existente destapado por la
consolidación de `admin.ts`) quedó resuelto por Manifest Amendment 003
(§10) — ver esa sección para la validación final completa.

## 1. Aislamiento Docker / Nexus Vision

- `supabase/config.toml` verificado: `project_id = "wacrm"` (no contiene
  "nexus"). Directorio de trabajo confirmado: `C:\Projects\Sin-Limite-Agent`.
- `NEXUS_SNAPSHOT_BEFORE` capturado (5 contenedores `nexus-vision`, todos
  `Exited`) antes de tocar Docker.
- Puertos de `config.toml` (54322 DB / 54320 shadow) no colisionan con los
  puertos observados de Nexus (5432, 8080, 6379, 6333-6334, 9000-9001).
- `npx supabase@2.113.0 start` ejecutado exclusivamente desde el directorio
  de Sin Límite Agent. Resultado: 12 contenedores `supabase_*_wacrm`
  levantados; las 39 migraciones (001-039) aplicaron limpiamente contra
  Postgres nuevo; `WARN: no files matched pattern: supabase/seed.sql`
  (esperado, no existe seed.sql en el repo).
- `NEXUS_SNAPSHOT_AFTER_START` comparado contra `NEXUS_SNAPSHOT_BEFORE`:
  **idéntico** (mismos IDs, nombres, estados). Ningún contenedor, volumen
  o red de Nexus fue tocado. El filtro `name=wacrm` no mostró ninguna
  coincidencia con nombres/labels de `nexus-vision`.
- Nota menor observada (no accionada): el contenedor
  `supabase_vector_wacrm` (sidecar de logs Logflare/Vector) mostró
  `Restarting` momentos después del `start`. No forma parte de
  Postgres/PostgREST/esquema y no bloquea `db reset` / `verify-schema.sql`
  / `gen types`; se deja registrado para seguimiento si persiste.
- Supabase local se dejó **en ejecución** al llegar al bloqueo (no se
  ejecutó `stop` todavía, ya que la validación final — que incluye el
  snapshot de Nexus post-`stop` — no se ha alcanzado).

## 2. Trabajo completado antes del bloqueo (Implementación 1 — consolidación del cliente admin)

Archivos creados (dentro del manifiesto cerrado de 10):

- `src/lib/supabase/admin.ts` — factory único compartido del cliente
  `service_role`, `import 'server-only'` como primera línea, singleton
  perezoso, validación de env solo dentro del factory, error genérico
  `"Missing Supabase admin configuration"` sin interpolar nombres/valores.
  Réplica exacta de la firma `createClient(url, key)` de los 5
  originales (sin opciones adicionales).
- `src/lib/supabase/admin.test.ts` — 4 pruebas: singleton (`===`),
  argumentos correctos de `createClient`, error genérico sin
  `SUPABASE_SERVICE_ROLE_KEY`, mensaje de error sin fuga de secretos.
  Mockea `server-only` inline (`vi.mock('server-only', () => ({}))`)
  antes del import del módulo bajo prueba, tal como especifica el plan
  §4. **Las 4 pruebas pasan.**

Archivos modificados (dentro del manifiesto cerrado de 11):

- `src/lib/ai/admin-client.ts`, `src/lib/automations/admin-client.ts`,
  `src/lib/flows/admin-client.ts` → cada uno reducido a
  `export { supabaseAdmin } from '@/lib/supabase/admin'`.
- `src/app/api/whatsapp/webhook/route.ts` → eliminada la función local
  `supabaseAdmin()` (antiguas líneas 25-36), reemplazada por
  `import { supabaseAdmin } from '@/lib/supabase/admin'`. Cero cambios
  de lógica de negocio.
- `src/app/api/whatsapp/config/route.ts` → eliminada la función local
  `supabaseAdmin()` (antiguas líneas 39-48), reemplazada por el import
  compartido. Cero cambios de lógica de negocio.

`git status --short` confirma que solo estos 7 archivos (5 modificados +
2 creados) están afectados, más los directorios de estado local de
Supabase CLI (`supabase/.branches/`, `supabase/.temp/`) generados por
`supabase start` — no se ha tocado ningún archivo fuera del manifiesto
cerrado.

## 3. Conflicto encontrado (motivo del bloqueo)

Al ejecutar la suite completa de pruebas (`TZ=UTC npx vitest run`) tras
completar la Implementación 1, **6 archivos de test existentes** —
ninguno de ellos en el manifiesto cerrado de 21 archivos — fallan en la
**carga del módulo** (0 tests ejecutados, no un fallo de aserción):

1. `src/app/api/whatsapp/webhook/route.test.ts`
2. `src/lib/flows/engine.test.ts`
3. `src/lib/flows/dispatch.test.ts`
4. `src/lib/whatsapp/broadcast-resume.test.ts`
5. `src/lib/api/v1/contacts.test.ts`
6. `src/lib/whatsapp/resolve-conversation.test.ts`

Error idéntico en los seis, con distinta cadena de import:

```
Error: Cannot find package 'server-only' imported from
.../src/lib/supabase/admin.ts
 ❯ src/lib/supabase/admin.ts:1:1
 ❯ src/lib/{automations|flows}/admin-client.ts:1:1   (o import directo del
   route.ts consolidado)
```

**Causa raíz:** `import 'server-only'` en `src/lib/supabase/admin.ts`
(requerido textualmente por la especificación cerrada del plan, §4) es
un paquete que Next.js resuelve internamente en su bundler pero que
**no existe como paquete instalable** (no está en `package.json` ni en
`package-lock.json`, y no debe añadirse — regla no negociable "no
instalar dependencias"). Vitest, al ejecutarse fuera del bundler de
Next.js, intenta resolver el specifier literalmente y falla.

El plan (§4 líneas 59-73 y §8.3 líneas 190-192) ya anticipa este
problema y establece la solución: `vi.mock('server-only', () => ({}))`
declarado **inline, al inicio de cada archivo de test que lo necesite**
— explícitamente sin `setupFiles` global ni archivo de utilidades
compartido. Esa guía se aplicó correctamente a los 3 archivos de test
*nuevos* de esta fase (`admin.test.ts`, y, más adelante,
`log.test.ts` / `health/ready/route.test.ts`).

Lo que el plan **no anticipó** es que la propia consolidación que él
mismo ordena en §13 (eliminar los 5 factories locales duplicados y
enrutar sus consumidores a través de `admin.ts`) hace que
`import 'server-only'` se propague **transitivamente** a seis archivos
de test preexistentes que antes no dependían de `server-only` en
absoluto — y que el plan, en §15 (líneas 363-365), da por hecho que
tres de ellos (`webhook/route.test.ts` y las suites de automatizaciones
y flows) seguirán pasando **sin modificar**. Eso es empíricamente falso
tal como está escrita hoy la especificación de `admin.ts`: sin el mock,
esos módulos ni siquiera cargan.

Esto es una contradicción interna entre dos partes igualmente cerradas
del plan aprobado:

- §4 / §13 (cerrado): `admin.ts` debe llevar `import 'server-only'` y
  los 5 puntos de uso deben consolidarse.
- §15 (cerrado): esas mismas suites deben pasar sin modificación.
- El manifiesto cerrado de 21 archivos no incluye ninguno de los 6
  archivos que ahora fallan.

Conforme a la regla no negociable de este proyecto ("si existe una
diferencia [entre partes de las instrucciones], deténte, documenta el
conflicto y propón la reconciliación más conservadora") y al protocolo
explícito de BLOCKED por archivo fuera del manifiesto, se detiene aquí
la implementación en vez de modificar unilateralmente 6 archivos no
autorizados.

## 4. Reconciliación conservadora propuesta

Extender el mock ya aprobado por el plan (§4, mismo patrón exacto,
mismo criterio "inline, sin setupFiles global, sin archivo de utilidades
nuevo") a los 6 archivos afectados, agregando **una sola línea** al
inicio de cada uno, sin ningún otro cambio:

```ts
vi.mock('server-only', () => ({}))
```

- Ningún cambio de lógica de test, ninguna aserción modificada.
- No introduce dependencias nuevas, no toca `setupFiles`, no crea
  archivos nuevos.
- Es la misma técnica ya validada empíricamente en `admin.test.ts`
  (las 4 pruebas de ese archivo pasan con exactamente este mock).

Esto requiere ampliar el manifiesto cerrado de archivos modificables en
exactamente estos 6 archivos (solo para añadir esa línea), lo cual está
fuera de lo autorizado en el prompt vigente sin confirmación explícita.

## 5. Qué falta si se autoriza continuar

Implementaciones 2-8 completas (TZ UTC, CI, migrations.yml drift check,
scripts npm, reset + gen types, logger, request_id, health checks),
validación incremental y final completa (incluyendo el `stop` de
Supabase con verificación de snapshot Nexus post-stop), y este mismo
informe ampliado a sus 25 secciones requeridas.

## 6. Manifest Amendment 001 — Compatibilidad server-only en tests (aplicado parcialmente)

Autorizado por el usuario tras revisar la Sección 3. Cambio exacto aplicado
en los 6 archivos: una línea `vi.mock('server-only', () => ({}))` (o
`vi.mock("server-only", () => ({}));` según el estilo de comillas del
archivo) inmediatamente después del import de `vitest`, sin tocar ninguna
otra línea. `vi` se añadió al import de `vitest` en 3 de los 6 archivos
donde no estaba presente:

| Archivo | `vi` ya estaba en el import | Resultado del patch |
|---|---|---|
| `src/lib/supabase/admin.test.ts` (ya existente de la Implementación 1) | Sí | — |
| `src/app/api/whatsapp/webhook/route.test.ts` | Sí | Carga OK; **15 de 73 pruebas fallan por una causa distinta (ver abajo)** |
| `src/lib/flows/engine.test.ts` | No — se añadió `vi` | Carga OK; todas las pruebas pasan |
| `src/lib/flows/dispatch.test.ts` | Sí | Carga OK; todas las pruebas pasan |
| `src/lib/whatsapp/broadcast-resume.test.ts` | Sí | Carga OK; todas las pruebas pasan |
| `src/lib/api/v1/contacts.test.ts` | No — se añadió `vi` | Carga OK; todas las pruebas pasan |
| `src/lib/whatsapp/resolve-conversation.test.ts` | No — se añadió `vi` | Carga OK; todas las pruebas pasan |

Ninguna aserción, fixture, mock existente (salvo la línea añadida),
nombre de test o configuración global de Vitest fue modificada.

**Resultado de las 7 suites focalizadas:** 6 de 7 archivos cargan y pasan
al 100%. `admin.test.ts`: 4/4. Los otros 5 (engine, dispatch,
broadcast-resume, contacts, resolve-conversation): todas sus pruebas
pasan. `webhook/route.test.ts`: carga correctamente (el error
`Cannot find package 'server-only'` desapareció por completo), pero
**15 de sus 73 pruebas fallan por una causa nueva y distinta**, no
relacionada con `server-only`.

**Resultado de la suite completa:** 79 de 80 archivos pasan (814/829
pruebas). El único archivo con fallos es
`src/app/api/whatsapp/webhook/route.test.ts`.

### Segundo hallazgo — distinto del original, mismo archivo

Las 15 pruebas fallan con:

```
Error processing webhook: Error: Missing Supabase admin configuration
    at supabaseAdmin (src/lib/supabase/admin.ts:15:13)
    at processWebhook (src/app/api/whatsapp/webhook/route.ts:253:62)
```

**Causa raíz:** `admin.ts` (§4, especificación cerrada) valida
`NEXT_PUBLIC_SUPABASE_URL` y `SUPABASE_SERVICE_ROLE_KEY` **dentro del
factory**, antes de llamar a `createClient`. La antigua función local de
`webhook/route.ts` **no validaba nada** — usaba
`process.env.NEXT_PUBLIC_SUPABASE_URL!` con aserción de no-nulidad y
pasaba el valor (incluso `undefined`) directamente a `createClient`.
`webhook/route.test.ts` mockea `@supabase/supabase-js` en la capa más
baja (no mockea `@/lib/supabase/admin` ni los `admin-client.ts`), así
que la validación real de `admin.ts` se ejecuta de verdad — y como el
proceso de test no tiene definidas esas dos variables de entorno
(`vitest.config.ts` solo define `ENCRYPTION_KEY` y `META_APP_SECRET`),
la validación falla en cada llamada.

Esto **no es un problema de `server-only`** — es un cambio de
comportamiento real introducido por la consolidación ya aprobada en
§4/§13: el cliente compartido valida configuración donde el factory
local no validaba nada. Los otros 5 archivos del Amendment 001 no lo
sufren porque ninguno ejercita la función real de `admin.ts` sin
mockearla (mockean `./admin-client` completo, o no invocan
`supabaseAdmin()` en el camino probado).

**Está fuera del alcance exacto autorizado en Manifest Amendment 001**,
que limitó el cambio en estos 6 archivos a una sola línea
(`vi.mock('server-only', ...)`) y prohibió explícitamente tocar
configuración global de Vitest o cualquier otro mock. Por eso se
detiene aquí de nuevo, sin aplicar un segundo cambio no autorizado.

**Reconciliación conservadora propuesta (pendiente de autorización):**
en `src/app/api/whatsapp/webhook/route.test.ts` únicamente (ya
autorizado en el manifiesto), fijar
`process.env.NEXT_PUBLIC_SUPABASE_URL` y
`process.env.SUPABASE_SERVICE_ROLE_KEY` a valores dummy de test antes
del `vi.mock('@supabase/supabase-js', ...)` existente — mismo patrón ya
usado en `admin.test.ts`. Alternativa de alcance mayor (no recomendada
como primera opción): añadir esas dos variables a
`vitest.config.ts:test.env` junto a `TZ`, lo que afecta a los 80
archivos de test en vez de a 1.

## 7. Manifest Amendment 002 — dummy env vars en `webhook/route.test.ts` (aplicado, PASS)

Autorizado por el usuario tras revisar la Sección 6. Cambio exacto aplicado,
**solo** en `src/app/api/whatsapp/webhook/route.test.ts`:

```ts
import { describe, it, expect, vi, beforeEach, beforeAll, afterAll } from 'vitest'

vi.mock('server-only', () => ({}))

beforeAll(() => {
  vi.stubEnv('NEXT_PUBLIC_SUPABASE_URL', 'https://test.supabase.invalid')
  vi.stubEnv('SUPABASE_SERVICE_ROLE_KEY', 'test-service-role-key')
})

afterAll(() => {
  vi.unstubAllEnvs()
})
```

- **Root cause confirmado:** exactamente el descrito en la Sección 6 —
  `admin.ts` valida `NEXT_PUBLIC_SUPABASE_URL`/`SUPABASE_SERVICE_ROLE_KEY`
  dentro del factory antes de invocar el `createClient` mockeado; el
  proceso de test no tenía esas variables definidas.
- **Confirmación de valores dummy:** `https://test.supabase.invalid` (dominio
  reservado no-ruteable, RFC 2606) y `test-service-role-key` — ninguno es
  una credencial real, ninguno toca Supabase Cloud, no se creó `.env`. Se
  usó `vi.stubEnv`/`vi.unstubAllEnvs()` (no mutación directa de
  `process.env`) por preferencia explícita del usuario. Las variables se
  fijan en `beforeAll`, que Vitest ejecuta antes de cualquier `it()` — y
  por tanto antes de cualquier invocación real de `supabaseAdmin()` dentro
  del handler bajo prueba, aunque textualmente `beforeAll` aparezca antes
  del import de `./route` en el archivo.
- **No se tocó `admin.ts`** (la validación sigue intacta). **No se añadió**
  nada a `vitest.config.ts`. Ninguna aserción, fixture, mock o
  comportamiento funcional del webhook fue modificado. Sin dependencias
  nuevas. `package-lock.json` sin cambios.

**Resultados de validación (orden exacto exigido):**

1. `webhook/route.test.ts` solo: **15/15** (el archivo contiene 15 `it()`
   en total — el conteo de "73" de la Sección 6 era la suma combinada de
   las 7 suites focalizadas de Amendment 001, no el conteo de este archivo
   por sí solo).
2. 7 suites focalizadas juntas: **73/73** (suma: admin 4 + engine + dispatch
   + broadcast-resume + contacts + resolve-conversation + webhook 15 = 73).
3. Suite completa con `TZ=UTC`: **80/80 archivos, 829/829 pruebas** — el
   mínimo exacto exigido por Amendment 002.

Ningún archivo fuera del manifiesto autorizado (21 original + 6 de
Amendment 001) resultó afectado.

## 8. Implementaciones 2-8 (completadas)

### 8.1 Implementación 2 — determinismo UTC

`vitest.config.ts`: añadido `TZ: "UTC"` a `test.env`, junto a
`ENCRYPTION_KEY`/`META_APP_SECRET` ya existentes. Sin otro cambio.

### 8.2 Implementación 3 — CI en ramas reales del producto + drift check

`.github/workflows/ci.yml`:
- `on.pull_request.branches` y `on.push.branches` ampliados a
  `[main, product/sin-limite-agent, "phase/**"]`.
- `TZ: UTC` añadido al `env` del job `check`.
- Paso nuevo `Audit dependencies` (`npm audit --audit-level=high`), ubicado
  entre `Install dependencies` (`npm ci`) y `Lint`, sin `--fix`.

`.github/workflows/migrations.yml`:
- `on.pull_request.paths` y `on.push.paths` ampliados con
  `src/types/database.generated.ts`.
- `on.push.branches` ampliado a `[main, product/sin-limite-agent, "phase/**"]`
  (`pull_request` no necesita `branches` — ya cubre cualquier rama destino).
- Paso nuevo `Check generated types are up to date`, después de
  "Verify the resulting schema": genera a `/tmp/database.generated.ts` con
  el mismo binario ya pineado (`supabase/setup-cli@v1`, `version: 2.113.0`)
  y compara (`diff`) contra el archivo versionado del repo. Nunca sobrescribe
  el archivo versionado. Nunca compara contra `src/types/index.ts`.

### 8.3 Implementación 4 — scripts npm

`package.json`, dentro de `scripts`, 4 líneas nuevas exactas:

```json
"supabase:start": "npx supabase@2.113.0 start",
"supabase:reset": "npx supabase@2.113.0 db reset --local --no-seed",
"supabase:verify": "npx supabase@2.113.0 db query --local --file supabase/ci/verify-schema.sql",
"supabase:types": "npx supabase@2.113.0 gen types --local > src/types/database.generated.ts"
```

No se añadió `supabase` a `dependencies`/`devDependencies`.
`package-lock.json` verificado sin cambios (hash de blob Git
`aa9731e33a0d052ef8d1ccb66d7973bd2dbdac59`, idéntico antes y después).

### 8.4 Implementación 5 — reset local + generación de tipos

Con Supabase local ya en ejecución (`status` confirmó project_id `wacrm`):

- `npm run supabase:reset` → 39 migraciones (001-039) aplicadas limpiamente
  contra base nueva. `NEXUS_SNAPSHOT` re-verificado idéntico inmediatamente
  después (mismos 5 IDs/nombres/estados `Exited`).
- `npm run supabase:verify` → `DO` (bloque de asserts de
  `supabase/ci/verify-schema.sql` sin error).
- `npm run supabase:types` → generó `src/types/database.generated.ts`
  (2175 líneas, archivo nuevo del manifiesto de creación cerrado).
- **Determinismo probado:** segunda generación a un archivo temporal
  (`npx supabase@2.113.0 gen types --local > /tmp/database.generated.ts.check`)
  y `diff` contra el archivo versionado → **sin diferencias** (exit code 0).
  Archivos temporales eliminados tras la comparación.
- `src/types/index.ts` no fue tocado. `database.generated.ts` no es
  importado desde ningún código productivo (`grep` confirmó cero
  referencias fuera de sí mismo).

### 8.5 Implementación 6 — logger estructurado

Creados `src/lib/log.ts` y `src/lib/log.test.ts` per §8.3 del plan:
`import 'server-only'` como primera línea, salida de una línea JSON por
evento vía `console.error/warn/info` + `JSON.stringify`, forma
`{ level, event, timestamp, request_id?, ...context }`, redacción
recursiva (insensible a mayúsculas) de claves que contienen
`authorization`/`cookie`/`set-cookie`/`token`/`secret`/`password`/`key`,
tolerancia a valores `Error` (→ `{ name, message }`, sin `stack`). Sin
dependencias nuevas. `log.test.ts` mockea `server-only` inline. **4/4
pruebas pasan** (redacción simple, redacción anidada, tolerancia a
`Error`, forma/JSON de una línea).

### 8.6 Implementación 7 — `x-request-id` en `middleware.ts`

`src/middleware.ts`: UUID v4 entrante validado con regex estricta de 36
caracteres (versión/variante correctas); si falta, está vacío, excede 36
caracteres o no matchea el patrón, se reemplaza por
`crypto.randomUUID()`. Propagación mediante clon de headers
(`new Headers(request.headers)` → `NextResponse.next({ request: { headers } })`),
sin mutar `request.headers` directamente, en **ambas** construcciones de
`supabaseResponse` (la inicial y la que reconstruye el callback `setAll`
de cookies). `withRefreshedCookies` extendido para además hacer
`response.headers.set('x-request-id', requestId)` — cubre las dos rutas
`redirect`, la respuesta `401` JSON, y la respuesta final `supabaseResponse`
(esta última se hizo pasar también por `withRefreshedCookies` para que
las 4 ramas de retorno queden cubiertas desde el único punto, sin
construir un segundo `NextResponse`).

`src/middleware.test.ts` (archivo existente, extendido): 6 pruebas
nuevas — UUID generado cuando no hay header entrante; UUID válido
entrante devuelto sin cambios; 3 casos de UUID inválido (vacío, cadena
arbitraria, valor de más de 36 caracteres) reemplazados por uno nuevo;
cookies de Auth preservadas junto con `x-request-id`, con y sin valor
entrante. (Nota: un salto de línea literal en el valor del header no es
construible vía la API `Headers` del Fetch estándar — la lanza como
`TypeError` — por lo que la cobertura de "valor inválido" se probó con
cadena arbitraria y valor sobre-longitud, que ejercitan la misma rama de
rechazo del patrón estricto). Ninguna de las 4 pruebas preexistentes fue
modificada. **10/10 pruebas pasan** (4 preexistentes + 6 nuevas).

### 8.7 Implementación 8 — health checks

- `src/app/api/health/route.ts` (liveness): `200 { status: "ok" }`
  inmediato, `Cache-Control: no-store`, sin tocar Supabase.
  `src/app/api/health/route.test.ts`: confirma 200, header, y **cero**
  llamadas a `supabaseAdmin` (spy). **1/1** prueba pasa.
- `src/app/api/health/ready/route.ts` (readiness): usa el cliente admin
  compartido, `supabaseAdmin().from('accounts').select('id').limit(1).abortSignal(AbortSignal.timeout(2000))`.
  `200 { status: "ok" }` en éxito; `503 { status: "unavailable" }` en
  fallo o timeout (mismo cuerpo genérico en ambos casos de error);
  `Cache-Control: no-store` en ambas respuestas; el error real se emite
  únicamente vía `src/lib/log.ts` (§8.3), nunca en el cuerpo de la
  respuesta. `src/app/api/health/ready/route.test.ts` mockea
  `server-only` (transitivo vía `admin.ts` y `log.ts`), `@/lib/supabase/admin`
  y `@/lib/log`: 3 pruebas — éxito (200, logger no invocado), fallo de
  query (503, logger invocado 1 vez, cuerpo sin `accounts`/mensaje
  original/URL), timeout simulado vía `AbortSignal` (503, logger invocado
  1 vez, cuerpo sin el mensaje de la excepción). **3/3** pruebas pasan.

### 8.8 Validación incremental y final

- Suite completa `TZ=UTC npx vitest run`: **83/83 archivos, 843/843
  pruebas**, subiendo desde el 80/80 archivos y 829/829 pruebas
  confirmados al cierre de Amendment 002 (§7). Diferencia: +3 archivos
  nuevos (`log.test.ts`, `health/route.test.ts`,
  `health/ready/route.test.ts`) y +14 pruebas — 4 + 1 + 3 = 8 pruebas de
  esos 3 archivos nuevos, más 6 pruebas nuevas añadidas dentro del
  archivo ya existente `middleware.test.ts` (§8.6) = 14.
- `npm run lint`: **sin errores** (ejecutado en segundo plano, exit 0).
- `npm audit --audit-level=high`: **0 vulnerabilidades**.
- `npm run typecheck`: **1 error**, documentado como nuevo hallazgo
  bloqueante en la Sección 9 (no se intentó una corrección no autorizada
  de lógica de negocio fuera de manifiesto).
- `package-lock.json`: verificado sin cambios en cada checkpoint (hash de
  blob Git constante: `aa9731e33a0d052ef8d1ccb66d7973bd2dbdac59`).

### 8.9 Cierre de Supabase local / Docker

- Snapshot Nexus re-verificado idéntico antes de `stop` (5 IDs, mismos
  nombres/estados `Exited`).
- `npx supabase@2.113.0 stop` ejecutado exclusivamente desde
  `C:\Projects\Sin-Limite-Agent`; salida confirmó
  `"project_id_filter":"wacrm"` — ninguna otra pila Docker fue tocada.
- Snapshot Nexus re-verificado idéntico después de `stop`: sin cambios.
- Contenedores `supabase_*_wacrm` (incluido el sidecar
  `supabase_vector_wacrm`, antes en estado `Restarting`, mencionado como
  deuda no bloqueante en la Sección 1) confirmados **ausentes** tras
  `stop` — `docker ps -a --filter name=supabase_` no devolvió filas.
- Cumplidas las precondiciones de seguridad de ruta para
  `supabase/.temp` y `supabase/.branches` (prefijo absoluto bajo
  `C:\Projects\Sin-Limite-Agent\supabase\`, no symlinks/junctions, sin
  referencias a `nexus`, sin globs, exactamente esas dos rutas) — ambos
  directorios **eliminados**.

## 9. Hallazgo bloqueante actual — error de tipos pre-existente destapado por la consolidación de `admin.ts`

`npm run typecheck` reporta:

```
src/app/api/whatsapp/webhook/route.ts(425,18): error TS2352: Conversion of type
'{ account_id: any; }[]' to type '{ account_id: string; }' may be a mistake
because neither type sufficiently overlaps with the other. If this was
intentional, convert the expression to 'unknown' first.
  Property 'account_id' is missing in type '{ account_id: any; }[]' but
  required in type '{ account_id: string; }'.
```

**Causa raíz confirmada:** la función local `supabaseAdmin()` que existía
antes en `webhook/route.ts` (eliminada en la Implementación 1, autorizada
en §4/§13 del plan) declaraba `let _adminClient: any = null`, por lo que
toda la cadena `supabaseAdmin().from(...).select(...)` devolvía `any` —
enmascarando silenciosamente este `as { account_id: string }` ya
incorrecto en la línea 425 (el embed `conversations(account_id)` de
PostgREST se tipa como array `{ account_id: any }[]`, no como objeto
único, salvo que se declare explícitamente la relación como to-one). El
cliente compartido `src/lib/supabase/admin.ts` está correctamente tipado
(`SupabaseClient` real), así que TypeScript ahora detecta el cast
incorrecto que ya existía en el código de negocio, sin relación con
`server-only` ni con las dos causas ya resueltas.

**Por qué se detiene aquí:** corregir la línea 425 requeriría tocar
lógica de negocio de `webhook/route.ts` más allá de "eliminar la función
local, importar la compartida" — el único cambio autorizado en ese
archivo por el manifiesto cerrado (§13 de `PHASE_1_PLAN.md`, y
reiterado en cada Manifest Amendment de esta sesión: "cero cambios de
lógica de negocio"). El propio bug es pre-existente (estaba en el código
antes de esta fase, solo invisible a `tsc` por el `any`) y no forma parte
del alcance de Fase 1B ("no reemplazar lógica funcional existente" /
"preservar primero las capacidades productivas de WACRM").

**Reconciliación conservadora propuesta (pendiente de autorización), dos
alternativas:**

1. **Cast a través de `unknown` (mínimo, recomendado):** cambiar la línea
   425 de
   `msgRow.conversations as { account_id: string } | null` a
   `msgRow.conversations as unknown as { account_id: string } | null`
   — exactamente lo que TypeScript sugiere en el propio mensaje de error,
   sin cambiar el comportamiento en tiempo de ejecución (sigue siendo un
   cast, no una validación nueva), un cambio de una sola línea dentro del
   archivo ya autorizado.
2. **No tocar `webhook/route.ts`; usar `@ts-expect-error` de una línea**
   documentando el bug pre-existente para una fase posterior. Alcance
   equivalente, pero dejaría constancia explícita en el código de que es
   deuda pendiente en vez de silenciarla con un segundo cast.

Ninguna de las dos altera el comportamiento observable del webhook; ambas
son cambios de una sola línea en un archivo ya dentro del manifiesto
autorizado. Se recomienda la opción 1 por ser textualmente la que
TypeScript mismo sugiere y no dejar supresores de tipo en código
productivo.

**Estado de todo lo demás:** con esta única línea pendiente, el resto de
la validación final (tests 843/843, lint limpio, audit limpio, Nexus
intacto, Supabase detenido, manifiesto respetado) está completo. No se
ha ejecutado `next build` todavía — se difiere hasta resolver este
hallazgo, ya que un `tsc --noEmit` en rojo haría que `next build` fallara
por el mismo motivo antes de llegar a ninguna otra señal nueva.

## 10. Manifest Amendment 003 — typed relation compatibility bridge

Autorizado por el usuario tras revisar la Sección 9. Diagnóstico completo
de TypeScript ya registrado ahí (reproducido aquí por referencia
inmediata):

```
src/app/api/whatsapp/webhook/route.ts(425,18): error TS2352: Conversion of type
'{ account_id: any; }[]' to type '{ account_id: string; }' may be a mistake
because neither type sufficiently overlaps with the other. If this was
intentional, convert the expression to 'unknown' first.
  Property 'account_id' is missing in type '{ account_id: any; }[]' but
  required in type '{ account_id: string; }'.
```

**Causa raíz:** la misma que la Sección 9 — el factory local eliminado en
la Implementación 1 devolvía `any`, ocultando que `msgRow.conversations`
(embed `conversations(account_id)` de PostgREST) se tipa como
`{ account_id: any }[]`, no como objeto único. El cliente compartido,
correctamente tipado, destapó el cast ya incorrecto que existía en el
código de negocio antes de esta fase.

**Expresión anterior** (línea 425):

```ts
const conv = msgRow.conversations as { account_id: string } | null
```

**Expresión aplicada** — puente de tipos vía `unknown`, exactamente la
opción 1 propuesta en la Sección 9 y la que TypeScript sugiere en su
propio mensaje de error:

```ts
const conv = msgRow.conversations as unknown as {
  account_id: string
} | null
```

**Confirmación: cambio solo de tipos.** El cast `as unknown as T` no
genera ninguna instrucción JavaScript en tiempo de ejecución — `tsc` lo
borra por completo al compilar (a diferencia de `Object.assign`,
`JSON.parse`/`stringify`, o cualquier conversión real de valor). El
comportamiento observable de `processWebhook` no cambia: sigue leyendo
`conv?.account_id` del mismo valor en runtime que antes, con la misma
forma de dato real devuelta por Supabase (la relación y el comportamiento
productivo ya existían, tal como confirma la justificación del usuario).
No se usó `any`, `@ts-ignore`, `@ts-expect-error`, ninguna directiva
`eslint-disable`, ni non-null assertions. No se tocó la consulta
Supabase (`.from('messages').select(...)`), `accountId`,
`dispatchWebhookEvent`, ni la lógica de status updates. Ningún otro
archivo fue modificado para resolver este error. Sin dependencias
nuevas. `package-lock.json` sin cambios.

### 10.1 Resultados de validación (orden exacto exigido)

1. `npm run typecheck` → **0 errores.**
2. `src/app/api/whatsapp/webhook/route.test.ts` (solo) → **15/15 pruebas
   pasan.**
3. Suite completa `TZ=UTC npx vitest run` → **Test Files: 83 passed (83)
   · Tests: 843 passed (843)** — exactamente el resultado exigido.
4. `npm run lint` → **0 errores** (38 warnings preexistentes, ninguno
   nuevo; ninguno bloquea el gate — el criterio exigido era "sin
   errores", no "sin warnings").
5. `npm audit --audit-level=high` → **0 vulnerabilidades.**
6. `npm run build`, con exactamente el mismo conjunto de variables dummy
   ya usado para la validación de CI
   (`NEXT_PUBLIC_SUPABASE_URL=https://ci.example.supabase.co`,
   `NEXT_PUBLIC_SUPABASE_ANON_KEY=ci-dummy-anon-key`,
   `ENCRYPTION_KEY=00...00` de 68 caracteres,
   `META_APP_SECRET=ci-dummy-meta-secret`, `TZ=UTC`), fijadas antes del
   build y **eliminadas del entorno inmediatamente después** → **build
   completo exitoso** (exit code 0, sin errores), incluyendo las rutas
   nuevas `/api/health` y `/api/health/ready` listadas en la salida de
   Next.js junto al resto de rutas `ƒ` (dinámicas).

### 10.2 Supabase local / Docker — sin reinicio

Conforme a la instrucción explícita de Amendment 003, **no se reinició
Supabase local ni Docker** para esta corrección — el cambio es
exclusivamente de tipos, no afecta esquema, migraciones ni base de
datos, por lo que las validaciones reset/verify/types de la
Implementación 5 (§8.4) siguen vigentes sin necesidad de repetirlas.

- `docker ps -a --filter name=supabase_` → **sin filas** (confirmado:
  Supabase local sigue detenido, tal como quedó al cierre de la sección
  8.9).
- Snapshot final de Nexus Vision (`docker ps -a --filter
  label=com.docker.compose.project=nexus-vision`) → **idéntico** a
  todos los snapshots previos de esta sesión: mismos 5 IDs
  (`1cb84ec242e4` nexus-postgres, `2f63b9dc82b1` nexus-nginx,
  `bf9e24d1f978` nexus-redis, `38611922c12f` nexus-qdrant,
  `e617125fe0f8` nexus-minio), mismos nombres, mismos estados `Exited`.
  Ningún comando de inicio/parada/reinicio/eliminación/limpieza global
  de Docker fue ejecutado contra ningún recurso `nexus-vision`.
- `package-lock.json`: hash de blob Git verificado sin cambios
  (`aa9731e33a0d052ef8d1ccb66d7973bd2dbdac59`, idéntico en todos los
  checkpoints de la sesión, incluido este cierre).

### 10.3 Manifiesto final de Fase 1B

**Exactamente 27 archivos** dentro del alcance autorizado (21 originales
+ 6 de Manifest Amendment 001; Amendment 002 y 003 solo modificaron
archivos ya presentes en ese conjunto de 27):

**17 modificados:**

`.github/workflows/ci.yml`, `.github/workflows/migrations.yml`,
`package.json`, `src/app/api/whatsapp/config/route.ts`,
`src/app/api/whatsapp/webhook/route.test.ts`,
`src/app/api/whatsapp/webhook/route.ts`, `src/lib/ai/admin-client.ts`,
`src/lib/api/v1/contacts.test.ts`,
`src/lib/automations/admin-client.ts`, `src/lib/flows/admin-client.ts`,
`src/lib/flows/dispatch.test.ts`, `src/lib/flows/engine.test.ts`,
`src/lib/whatsapp/broadcast-resume.test.ts`,
`src/lib/whatsapp/resolve-conversation.test.ts`,
`src/middleware.test.ts`, `src/middleware.ts`, `vitest.config.ts`.

**10 creados:**

`docs/sin-limite-agent/implementation/PHASE_1_REPORT.md`,
`src/app/api/health/route.ts`, `src/app/api/health/route.test.ts`,
`src/app/api/health/ready/route.ts`,
`src/app/api/health/ready/route.test.ts`, `src/lib/log.test.ts`,
`src/lib/log.ts`, `src/lib/supabase/admin.test.ts`,
`src/lib/supabase/admin.ts`, `src/types/database.generated.ts`.

Ningún archivo fuera de este conjunto de 27 fue tocado en ningún punto
de la sesión (verificado en cada checkpoint vía `git status --short` /
`git diff --name-only`).

---

**PHASE 1B IMPLEMENTATION GATE: PASS**
