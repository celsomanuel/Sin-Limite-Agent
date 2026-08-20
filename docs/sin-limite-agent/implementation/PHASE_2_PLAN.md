# FASE 2A — Planificación física de Auth, Multiempresa, Entitlements y RLS

Estado del documento: **PLAN**, no implementación. Ningún archivo de `src/` ni `supabase/` fue modificado para producir este documento. Fase 2B (implementación) requiere aprobación explícita separada.

**Revisión 3** — corrige la revisión 2 tras una ronda de inspección física adicional (`supabase/migrations/018_account_member_rpcs.sql`, `supabase/migrations/019_invitation_rpcs.sql`, `src/app/api/account/route.ts`, todos los consumidores de eliminación de cuenta, las firmas físicas de las cuatro RPCs en `src/types/database.generated.ts`, `src/lib/auth/account.ts`, la API de cookies de Next.js 16 instalada, y `.github/workflows/migrations.yml`) que reveló errores de diseño concretos en la revisión 2: las firmas de las RPCs heredadas asumidas no coincidían con las firmas físicas reales (lo que habría creado sobrecargas silenciosas en lugar de reemplazos), `account_role_enum` tiene cuatro valores (`owner`/`admin`/`agent`/`viewer`), no tres, `redeem_invitation` ejecuta hoy un movimiento destructivo con validaciones específicas que deben podarse quirúrgicamente en vez de sustituirse en bloque, `profiles.account_id` tiene `ON DELETE CASCADE` desde `accounts`, no existe ninguna capacidad de eliminación de cuenta en el código actual, `next/headers.cookies()` es asíncrona y solo escribible desde Route Handlers/Server Actions, y las pruebas SQL propuestas no estaban conectadas a CI. Esta revisión corrige las doce áreas señaladas explícitamente. Ningún archivo fuera de este documento fue modificado para producirla.

---

## 1. Branch, commit y estado inicial

Sin cambios respecto de la revisión 2: branch `phase/02-auth-rls-entitlements`, HEAD `26166c8de7a8adab7e4733cd7bba160f75b15ea5`, árbol de trabajo limpio salvo este documento, `product/sin-limite-agent` sincronizado, Supabase local detenido, sin contenedores Docker activos, 39 migraciones contiguas `001`–`039`, próximo número disponible `040`.

---

## 2. Evidencia física del modelo actual

### 2.1–2.12 — heredado de la revisión 2 (sin cambios, releído y confirmado nuevamente)

Todo lo documentado en la revisión 2 sobre `profiles` 1:1, `accounts`/`account_invitations`/`account_role_enum`/`is_account_member` (definición original), `verify-schema.sql` (restricción de bloque `DO` único), la ruta real de canje, el copy obsoleto de `join/[token]/page.tsx`, los consumidores exhaustivos de las cuatro RPCs, las rutas de `account/invitations`, la ausencia total de pruebas para `account/**` e `invitations/[token]/redeem`, `idx_accounts_one_per_owner`, los sitios de creación de `accounts`, los sitios de escritura de `profiles.account_id`/`account_role`, `UUID_V4_PATTERN`, y los mecanismos de `ci.yml`/`migrations.yml` permanece vigente. No se repite aquí. La sección 2.13 añade exclusivamente lo inspeccionado en esta ronda.

### 2.13 Hallazgos de la ronda de corrección de seguridad y ejecución

**`account_role_enum` tiene cuatro valores, no tres.** `src/lib/auth/roles.ts:18` declara `AccountRole = "owner" | "admin" | "agent" | "viewer"` con rango explícito `owner=4, admin=3, agent=2, viewer=1` (líneas 32-43). La definición física de `is_account_member` en `017_account_sharing.sql:136-165` usa exactamente ese mismo `CASE` de cuatro ramas. **La revisión 2 omitió `agent`** en toda su prosa de diseño (aunque su SQL de `is_account_member` no llegó a mostrarse con el cuerpo completo, cualquier redefinición que solo distinga `viewer`/`admin`/`owner` sería incorrecta). Corregido en §7.1: la redefinición de `is_account_member` reproduce el `CASE` de cuatro ramas contra `account_memberships`, y el `GRANT` original a `authenticated, service_role` (`017_account_sharing.sql:167`) —no solo `authenticated`, como asumió la revisión 2— se preserva.

**Firmas físicas reales de las cuatro RPCs** (`supabase/migrations/018_account_member_rpcs.sql` y `019_invitation_rpcs.sql`, releídas completas; confirmadas de forma independiente contra `src/types/database.generated.ts:2024-2040`, que es lo que PostgREST/Supabase realmente expone hoy):

| RPC | Firma física real | Lo que asumía la revisión 2 |
|---|---|---|
| `set_member_role` | `(p_user_id UUID, p_new_role account_role_enum)` — **2 argumentos** | `(p_account_id, p_user_id, p_new_role)` — 3 argumentos |
| `remove_account_member` | `(p_user_id UUID)` — **1 argumento** | `(p_account_id, p_user_id)` — 2 argumentos |
| `transfer_account_ownership` | `(p_new_owner_user_id UUID)` — **1 argumento** | `(p_account_id, p_new_owner_user_id)` — 2 argumentos |
| `redeem_invitation` | `(p_token_hash TEXT)` — **1 argumento** | `(p_token_hash)` — sin cambio (la única que la revisión 2 acertó) |

Esto confirma exactamente el riesgo que motiva la Corrección 1: `CREATE OR REPLACE FUNCTION set_member_role(p_account_id UUID, p_user_id UUID, p_new_role account_role_enum)` no habría tocado la función de 2 argumentos — la habría dejado **activa y sin RLS de `account_memberships`**, como una segunda función con distinta lista de argumentos (sobrecarga), mientras los tres consumidores reales (§2.12) seguirían invocando exactamente la firma de 2 argumentos, ejecutando en producción la lógica vieja basada en `profiles` sin ningún error visible. Este era un defecto de seguridad silencioso en la revisión 2, no solo un defecto cosmético. Corregido en §7.

**Cuerpo real de `redeem_invitation` (`019_invitation_rpcs.sql:125-233`)**, releído completo — es sustancialmente distinto de lo que la revisión 2 describía. Validaciones físicas presentes hoy, en orden:
1. `auth.uid() IS NULL` → `42501`.
2. `SELECT ... FOR UPDATE` sobre la fila de `account_invitations` por `token_hash` — bloqueo pesimista contra doble canje concurrente del mismo token.
3. `NOT FOUND` → `22023` ("Invitation not found").
4. `accepted_at IS NOT NULL` → `22023` ("already been redeemed") — idempotencia.
5. `expires_at <= NOW()` → `22023` ("expired").
6. Resuelve la cuenta actual del llamante (`profiles.account_id`) y su owner.
7. `v_old_account_id = v_inv.account_id` → `23505` ("already a member of this account") — caso "ya soy miembro de la cuenta destino".
8. `v_old_account_owner <> v_caller_id` → `23505` — **verificación de que el llamante es el ÚNICO owner de su cuenta actual**, es decir, que su cuenta actual es una cuenta personal fresca sin compañeros. Esta comprobación existe únicamente para proteger el paso 10 (`DELETE FROM accounts`) de abandonar a un equipo o de dejar huérfanos a los compañeros del llamante — es semántica específica del modelo "mover".
9. Verificación de "sin datos de dominio" (10 tablas: `contacts`, `conversations`, `broadcasts`, `automations`, `flows`, `pipelines`, `message_templates`, `tags`, `custom_fields`, `contact_notes`, `whatsapp_config`) → `23505` — protege contra pérdida silenciosa de datos al **borrar** la cuenta antigua. También semántica específica del modelo "mover/borrar".
10. `UPDATE profiles SET account_id = ..., account_role = ...` (el "mover").
11. `UPDATE account_invitations SET accepted_at = NOW(), accepted_by_user_id = ...`.
12. `DELETE FROM accounts WHERE id = v_old_account_id` (el "vaciar/limpiar").
13. `RETURN v_inv.account_id`.

**No existe ninguna verificación de email del invitado contra el usuario autenticado.** `account_invitations` (`017_account_sharing.sql:90-101`, releída) no tiene columna `email` — solo `account_id`, `token_hash`, `role`, `created_by_user_id`, `label`, `expires_at`, `accepted_at`, `accepted_by_user_id`. Las invitaciones son por token+rol, no por email; no hay nada que preservar ni que eliminar en esa dimensión porque nunca existió.

**Códigos SQLSTATE consumidos por la ruta**, ya confirmados en la revisión 2 y re-verificados: `42501→401`, `22023→400`, `23505→409` (`src/app/api/invitations/[token]/redeem/route.ts`). Se mantienen sin cambio de contrato.

**Clasificación de qué se conserva y qué se elimina** (Corrección 3): los pasos 1-7, 10 (adaptado), 11 se conservan porque protegen contra reutilización de un token robado, condiciones de carrera, expiración y doble canje — son seguridad genuina, independiente del modelo de datos. Los pasos 8 y 9 se **eliminan** porque existen exclusivamente para proteger un `DELETE` que la decisión 8 (aceptar añade, no mueve) elimina de raíz — no protegen contra ningún riesgo de seguridad una vez que no hay `DELETE FROM accounts` que ejecutar. El paso 12 se elimina íntegramente. El paso 10 se reemplaza por un `INSERT INTO account_memberships` aditivo. Detalle completo en §7.2.

**`src/app/api/account/route.ts`** (104 líneas, releída completa): expone únicamente `GET` (cualquier miembro, devuelve `{ account, role }` desde `ctx`) y `PATCH` (admin+, renombra `accounts.name` vía `UPDATE ... WHERE id = ctx.accountId`, confía en la RLS `accounts_update` que ya exige `is_account_member(id, 'admin')`). **No existe ningún método `DELETE` en este archivo.**

**Búsqueda exhaustiva de eliminación de cuenta** (Corrección 5): `Glob` de `src/app/api/account/**/*.ts` confirma exactamente 8 archivos de ruta (`api-keys/route.ts`, `api-keys/[id]/route.ts`, `invitations/route.ts`, `invitations/[id]/route.ts`, `members/route.ts`, `members/[userId]/route.ts`, `route.ts`, `transfer-ownership/route.ts`) — ninguno exporta `DELETE` sobre el recurso cuenta (los `DELETE` que sí existen, en `invitations/[id]`, `members/[userId]`, `api-keys/[id]`, eliminan una invitación, una membresía o una API key — nunca la cuenta misma). `Grep` de `delete_account|DELETE FROM accounts|deleteAccount` sobre `src/` completo: cero coincidencias. `Grep` de `delete_account|DROP.*accounts` sobre `supabase/migrations/`: las únicas coincidencias son `020_account_sharing_followups.sql` y `021_account_default_currency.sql`, ambas sobre `DROP INDEX`/`DROP COLUMN` no relacionadas con eliminar cuentas. **Conclusión demostrada, no afirmada: la eliminación de una cuenta no es una funcionalidad que exista hoy en ninguna capa de la aplicación.** `src/app/api/account/route.ts` no requiere ningún cambio de comportamiento en Fase 2B — su contrato (`GET`/`PATCH` sobre `ctx.accountId`/`ctx.account`/`ctx.role`) permanece idéntico porque `getCurrentAccount()` sigue devolviendo esa misma forma, solo resuelta de otra manera internamente (§10).

**Hallazgo colateral relevante para diseño futuro, no para Fase 2B**: `profiles.account_id UUID REFERENCES accounts(id) ON DELETE CASCADE` (`017_account_sharing.sql:121`, releída). Si alguna vía externa a la aplicación (una consola de administración de base de datos, un script manual) borrara hoy una fila de `accounts`, el `CASCADE` **borraría también la fila de `profiles`** de cualquier usuario cuyo `account_id` legado apuntara a esa cuenta — no solo perdería acceso, perdería su perfil entero. Documentado como riesgo latente pre-existente (§21) y como restricción de diseño para cualquier fase futura que añada una función real de "eliminar cuenta": esa función tendría que reapuntar `profiles.account_id`/`account_role` de cada usuario afectado a otra membresía viva **antes** del `DELETE`, exactamente con el mismo patrón determinístico que `remove_account_member` usa hoy (§7.2), o el `CASCADE` heredado destruirá perfiles enteros como efecto secundario. Fase 2B no construye esa función —no existe hoy y nada la requiere— pero el riesgo queda documentado para que nadie la añada sin leer esto primero.

**API de cookies de Next.js instalada**: `package.json:59` confirma `"next": "16.2.12"`. `src/lib/supabase/server.ts` (releído completo) confirma que `cookies()` de `next/headers` es **asíncrona** (`const cookieStore = await cookies()`) y que `cookieStore.set(...)` está envuelto en `try { ... } catch { /* … can be ignored if you have middleware refreshing sessions */ }` — el propio comentario del archivo documenta que `setAll`/`set` lanza cuando se invoca desde un Server Component (solo Route Handlers y Server Actions pueden escribir cookies en Next.js 16) y que hoy ese caso se traga silenciosamente. Esto confirma físicamente la preocupación de la Corrección 8: cualquier diseño de `getCurrentAccount()` que prometa emitir `Set-Cookie` fallaría silenciosamente cada vez que se invoque desde un Server Component (que es exactamente donde se invoca hoy para renderizar páginas protegidas). Corregido en §10.

**`.github/workflows/migrations.yml`** (87 líneas, releído completo en esta ronda —no solo citado de memoria): confirma, además de lo ya documentado en la revisión 2, el nombre exacto de cada paso (`Start Postgres`, `Replay every migration from scratch`, `Verify the resulting schema`, `Check generated types are up to date`) y que el job corre en `ubuntu-latest` sin ningún paso previo que instale `postgresql-client` — es decir, si Fase 2B necesita invocar `psql` directamente (necesario para los tests con `BEGIN`/`ROLLBACK`, ver §17.4), debe verificarse en tiempo de implementación si el runner `ubuntu-latest` trae `psql` preinstalado (es el caso en la imagen estándar de GitHub Actions a la fecha de esta revisión, mantenida por `actions/runner-images`) o si hace falta un paso adicional `sudo apt-get install -y postgresql-client`. El plan asume que está preinstalado pero documenta la verificación como parte de la incorporación de §17.4 a este workflow, no como un supuesto no verificable.

---

## 3. Brechas confirmadas

Igual que la revisión 2 (G1–G17), más las siguientes, identificadas en esta ronda:

| # | Brecha | Evidencia |
|---|---|---|
| G18 | Las firmas de RPC de la revisión 2 no coincidían con las firmas físicas reales — habrían creado sobrecargas activas en paralelo con las funciones viejas, dejando la lógica basada solo en `profiles` ejecutándose sin cambios para los tres consumidores reales | §2.13 |
| G19 | `is_account_member` y toda comprobación de rol de la revisión 2 ignoraban el rol `agent`, cuarto valor real de `account_role_enum` | §2.13 |
| G20 | Las funciones `SECURITY DEFINER` de la revisión 2 usaban `SET search_path = public` en vez de `SET search_path = ''`, dejando resolución de nombres dependiente de que ningún objeto malicioso ni ambiguo aparezca antes en el `search_path` del rol `postgres` | Corrección 2 |
| G21 | Ninguna de las RPCs de la revisión 2 bloqueaba explícitamente filas antes de leer/mutar — dos administradores concurrentes podían dejar a un usuario sin ninguna membresía y sin cuenta personal de seguridad | Corrección 4 |
| G22 | `redeem_invitation` de la revisión 2 sustituía por completo la función original sin enumerar qué validaciones físicas reales se conservaban o se eliminaban, arriesgando pérdida silenciosa de protecciones | §2.13 |
| G23 | Ninguna RPC de la revisión 2 aceptaba `request_id`, pese a que la tabla de auditoría prometía persistirlo "cuando existe" | Corrección 6 |
| G24 | `plans.limits` (JSONB) se declaraba pero no se consumía por ningún helper — ningún límite cuantitativo era accionable | Corrección 7 |
| G25 | `has_membership_feature` de la revisión 2 permitía a cualquier miembro autenticado consultar los overrides de cualquier otro usuario de la misma cuenta suministrando un `p_user_id` arbitrario | Corrección 7 |
| G26 | El diseño de cuenta activa de la revisión 2 asumía que `getCurrentAccount()` podía emitir `Set-Cookie` de forma incondicional — falso en Next.js 16 fuera de Route Handlers/Server Actions | §2.13 |
| G27 | Las cuatro pruebas SQL nuevas quedaban como arnés manual sin ninguna vía de ejecución automática — una regresión de aislamiento crítico podía fusionarse sin que ningún CI la detectara | Corrección 9 |
| G28 | Contradicción entre §17.3 y §24 de la revisión 2 sobre si `members/[userId]/route.test.ts` es un archivo separado o está plegado en `members/route.test.ts` | Corrección 10 |
| G29 | La revisión 2 declaraba `src/app/api/account/route.ts` "sin cambios" sin haber inspeccionado el archivo ni buscado consumidores de eliminación de cuenta | Corrección 5 |

---

## 4. Modelo objetivo

### 4.1 Nomenclatura

Sin cambios respecto de la revisión 2 (§4.1): `accounts`/`account_id`/`account_memberships` es la familia física canónica; "tenant" es puramente lógico; sin `tenant_id` paralelo.

### 4.2 Multi-cuenta, multi-ownership y roles

Sin cambios de fondo respecto de la revisión 2, con una corrección de precisión: el rol interno tiene **cuatro** niveles (`owner` > `admin` > `agent` > `viewer`, rango 4/3/2/1, `src/lib/auth/roles.ts:32-43`), no tres. Toda referencia de este documento a "admin+" significa `role IN ('admin','owner')`; toda referencia a "cualquier miembro" incluye los cuatro roles.

### 4.3 Resumen del modelo objetivo (actualizado)

1. `account_memberships` — N:N, `UNIQUE(account_id, user_id)`, reutiliza `account_role_enum` de cuatro valores, sin `CREATE TYPE` nuevo.
2. `idx_accounts_one_per_owner` eliminado mediante migración hacia adelante.
3. `profiles.account_id`/`account_role` conservados como puntero legado, sincronizado por las RPCs.
4. `is_account_member(account_id, min_role)` redefinida sobre `account_memberships`, reproduciendo el `CASE` de cuatro ramas exacto.
5. `profiles_select` redefinida sobre membresía compartida real.
6. Cuenta activa: **sin** promesa de escritura de cookie desde `getCurrentAccount()` (§10) — la escritura vive exclusivamente en los dos Route Handlers de `/api/account/active`.
7. Las cuatro RPCs heredadas se conservan **exactamente con su firma física actual**, redefinidas en el mismo nombre y misma lista de tipos (`CREATE OR REPLACE` legítimo, sin sobrecarga) como wrappers de compatibilidad que resuelven `p_account_id` a partir del puntero legado del llamante y delegan en cuatro funciones **nuevas**, con firma distinta y sin ambigüedad de resolución para PostgREST, que reciben `p_account_id` explícito y (salvo la propia `redeem_invitation`, ver §7.2) `p_request_id` opcional.
8. Entitlements: tablas booleanas de la revisión 2, más `account_limit_overrides` y `get_account_limit()` para los límites cuantitativos de `plans.limits`.
9. Superadmin: sin cambios respecto de la revisión 2.
10. Auditoría: sin cambios de esquema; ahora recibe `request_id` real desde las RPCs nuevas.
11. `conversations.assigned_agent_id`/`ai_configs.handoff_agent_id`: sin cambios.
12. Eliminación de cuenta: confirmada como inexistente hoy; explícitamente fuera de alcance de Fase 2B (no se construye), con el riesgo de `ON DELETE CASCADE` de `profiles.account_id` documentado para quien la construya después (§2.13, §21).
13. Las cuatro pruebas SQL más una prueba de concurrencia se ejecutan automáticamente en `.github/workflows/migrations.yml`, no solo localmente.

---

## 5. Diagrama textual de transición (actualizado)

```
RPCs heredadas — firma física preservada exactamente, redefinidas EN SITIO
──────────────────────────────────────────────────────────────────────────
set_member_role(UUID, account_role_enum)                         [2 args, SIN CAMBIO DE FIRMA]
  CREATE OR REPLACE FUNCTION set_member_role(p_user_id UUID, p_new_role account_role_enum)
  → resuelve p_account_id := (SELECT account_id FROM profiles WHERE user_id = auth.uid())
  → PERFORM set_member_role(v_account_id, p_user_id, p_new_role, NULL);  -- delega

set_member_role(UUID, UUID, account_role_enum, UUID)              [4 args, NUEVA]
  (p_account_id, p_user_id, p_new_role, p_request_id DEFAULT NULL)
  → lógica real sobre account_memberships, bloqueo FOR UPDATE, sync profiles, auditoría

-- mismo patrón para remove_account_member y transfer_account_ownership:
remove_account_member(UUID)                                       [1 arg, SIN CAMBIO] → wrapper
remove_account_member(UUID, UUID, UUID)                            [3 args, NUEVA]
  (p_account_id, p_user_id, p_request_id DEFAULT NULL)

transfer_account_ownership(UUID)                                  [1 arg, SIN CAMBIO] → wrapper
transfer_account_ownership(UUID, UUID, UUID)                       [3 args, NUEVA]
  (p_account_id, p_new_owner_user_id, p_request_id DEFAULT NULL)

redeem_invitation(TEXT)                                           [1 arg, SIN CAMBIO] → wrapper
redeem_invitation(TEXT, UUID)                                      [2 args, NUEVA — p_request_id
  (p_token_hash, p_request_id)                                     SIN DEFAULT: si llevara
                                                                     DEFAULT NULL, una llamada
                                                                     con solo p_token_hash
                                                                     sería ambigua entre las
                                                                     dos firmas. Por eso, y
                                                                     solo en este caso, el
                                                                     nuevo parámetro es
                                                                     obligatorio.]

Ningún DROP de firma heredada. PostgREST resuelve por nombres de argumento suministrados;
como los dos conjuntos de nombres no se solapan de forma ambigua para ninguna de las cuatro
RPCs (ver razonamiento completo en §7), ambas conviven sin error PGRST203.

Cada REVOKE/GRANT nombra la firma completa con tipos — ver §7 para el listado exacto; un
REVOKE/GRANT sin tipos sobre un nombre con dos sobrecargas falla con "function name is
not unique".

Cuenta activa — sin promesa de escritura de cookie fuera de un Route Handler
──────────────────────────────────────────────────────────────────────────
getCurrentAccount()  → SOLO lee + resuelve + fallback. Nunca llama a cookies().set().
GET  /api/account/active  → Route Handler: repara/limpia la cookie en su propia respuesta.
POST /api/account/active  → Route Handler: valida Origin, valida membresía, fija la cookie.
use-auth.tsx → llama GET al inicializar → la reparación ocurre en un contexto autorizado.
Cualquier otra ruta / Server Component → usa getCurrentAccount() de solo lectura, nunca
  intenta escribir headers.

FUERA DE ALCANCE DE FASE 2B
──────────────────────────────────────────────────────────────────────────
assigned_agent_id / handoff_agent_id (sin cambios) — eliminación real de cuenta (no existe
hoy, no se construye; riesgo de ON DELETE CASCADE de profiles.account_id documentado para
una fase futura que sí la construya).
```

El resto del diagrama de la revisión 2 (modelo de datos `profiles`→`account_memberships`, entitlements, auditoría) permanece vigente sin cambios.

---

## 6. Tablas / columnas / constraints / índices propuestos

### 6.1–6.7 — heredado de la revisión 2 sin cambios de esquema

`account_memberships`, eliminación de `idx_accounts_one_per_owner`, los dos triggers de protección de columnas privilegiadas, el backfill, las seis tablas de entitlements booleanas, `platform_admins`, `privileged_operations_audit` — sin cambios de columnas/constraints respecto de la revisión 2. Los triggers `enforce_membership_privilege_columns`/`enforce_accounts_owner_column` se endurecen con `SET search_path = ''` y referencias calificadas (§7.0), sin cambio de comportamiento.

### 6.8 `account_limit_overrides` (nueva — migración `041`, cierra G24)

`plans.limits JSONB` existe desde la revisión 2 pero ningún helper lo consumía. Se añade una tabla de overrides cuantitativos por cuenta, paralela en forma a `account_feature_overrides` pero con un valor JSONB en vez de un booleano, porque un límite (p. ej. `max_contacts`, `max_broadcasts_per_month`) no es un interruptor:

```sql
CREATE TABLE account_limit_overrides (
  account_id UUID NOT NULL REFERENCES accounts(id) ON DELETE CASCADE,
  limit_key TEXT NOT NULL,
  limit_value JSONB NOT NULL,
  set_by UUID,
  set_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  PRIMARY KEY (account_id, limit_key)
);
```

`set_by` es `UUID` sin FK, mismo razonamiento que el resto de columnas de auditoría secundaria (§6.7). No se añade un equivalente a nivel de membresía (`membership_limit_overrides`) — un override cuantitativo por-usuario no tiene ningún consumidor identificado en `07_BUSINESS_MODULES.md` ni en el resto de la documentación de producto inspeccionada; añadirlo ahora sería anticipar un requisito no confirmado. Queda como decisión pendiente real en §22 si aparece un caso de uso.

---

## 7. Funciones y RPCs

### 7.0 Convención de endurecimiento aplicada a toda función de esta sección (Corrección 2)

Toda función `SECURITY DEFINER` nueva o redefinida en esta revisión usa `SET search_path = ''` (nunca `SET search_path = public`) y **cada** referencia a un objeto se califica explícitamente: `public.account_memberships`, `public.accounts`, `public.profiles`, `public.account_invitations`, `public.account_role_enum` (incluso en declaraciones `DECLARE v_role public.account_role_enum;`), `public.privileged_operations_audit`, `auth.uid()`, `public.uuid_generate_v4()` (la extensión `uuid-ossp` se instaló sin cláusula `SCHEMA` en `001_initial_schema.sql:8`, por lo que reside en `public` — confirmado por grep, no asumido) y `public.is_account_member(...)`. `NOW()` no requiere calificar: es una función de `pg_catalog`, que Postgres consulta implícitamente incluso con `search_path` vacío. Cada función además: rechaza `auth.uid() IS NULL`; nunca confía en un `account_id` o `user_id` suministrado por el cliente sin revalidar membresía/rol contra `account_memberships` dentro de la propia función; nunca lee ni depende de ninguna cookie (la resolución de cuenta activa vive exclusivamente en la capa de aplicación, §10); impide ejecución desde `PUBLIC`/`anon` salvo `peek_invitation` (que ya lo requiere para la página pública de invitación, sin cambios) y `is_platform_admin()` (`authenticated` únicamente, sin cambios).

Los dos triggers de `enforce_*` de §6.3 (revisión 2) se reescriben con la misma disciplina, aunque no son `SECURITY DEFINER`:

```sql
CREATE OR REPLACE FUNCTION public.enforce_membership_privilege_columns()
RETURNS TRIGGER LANGUAGE plpgsql SET search_path = '' AS $$
BEGIN
  IF current_user = 'authenticated' THEN
    RAISE EXCEPTION 'account_memberships rows can only be written via the account RPCs'
      USING ERRCODE = 'insufficient_privilege';
  END IF;
  RETURN COALESCE(NEW, OLD);
END;
$$;

CREATE OR REPLACE FUNCTION public.enforce_accounts_owner_column()
RETURNS TRIGGER LANGUAGE plpgsql SET search_path = '' AS $$
BEGIN
  IF NEW.owner_user_id IS DISTINCT FROM OLD.owner_user_id
     AND current_user = 'authenticated'
  THEN
    RAISE EXCEPTION 'accounts.owner_user_id can only change via transfer_account_ownership'
      USING ERRCODE = 'insufficient_privilege';
  END IF;
  RETURN NEW;
END;
$$;
```

(Sin referencias internas a tablas — no requieren calificación adicional; el `DROP TRIGGER IF EXISTS ... CREATE TRIGGER ...` de la revisión 2 permanece sin cambios.)

### 7.1 `is_account_member` — redefinida (migración `040`, cierra G19, G20)

```sql
CREATE OR REPLACE FUNCTION public.is_account_member(
  target_account_id UUID,
  min_role public.account_role_enum DEFAULT 'viewer'
) RETURNS BOOLEAN
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = '' AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.account_memberships m
    WHERE m.user_id = auth.uid()
      AND m.account_id = target_account_id
      AND CASE m.role
            WHEN 'owner'  THEN 4
            WHEN 'admin'  THEN 3
            WHEN 'agent'  THEN 2
            WHEN 'viewer' THEN 1
          END
        >=
          CASE min_role
            WHEN 'owner'  THEN 4
            WHEN 'admin'  THEN 3
            WHEN 'agent'  THEN 2
            WHEN 'viewer' THEN 1
          END
  );
$$;

ALTER FUNCTION public.is_account_member(UUID, public.account_role_enum) OWNER TO postgres;
REVOKE ALL ON FUNCTION public.is_account_member(UUID, public.account_role_enum) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.is_account_member(UUID, public.account_role_enum)
  TO authenticated, service_role;
```

Reproduce el `CASE` de cuatro ramas de `017_account_sharing.sql:150-161` exactamente (corrige G19) y preserva el `GRANT ... TO authenticated, service_role` original (`017_account_sharing.sql:167`), que la revisión 2 había restringido solo a `authenticated` sin justificación — el `service_role` lo necesita para jobs de servicio que evalúan RLS en nombre de un usuario simulado o para consultas administrativas que reutilizan las mismas políticas.

### 7.2 Las cuatro RPCs — wrapper heredado (misma firma) + función nueva (firma extendida)

Diseño único, aplicado a las cuatro: la firma **física actual** se redefine en sitio (mismo nombre, mismos tipos de parámetro — un `CREATE OR REPLACE` legítimo que reemplaza, no que sobrecarga) para actuar como **wrapper de compatibilidad**: resuelve `p_account_id` a partir del puntero legado del propio llamante (`profiles.account_id`, validado — nunca un valor de cliente) y delega en una función **nueva**, de firma distinta, que contiene toda la lógica real sobre `account_memberships`. Ninguna firma heredada conserva lógica antigua basada solo en `profiles` — delega, no duplica.

**Resolución de ambigüedad PostgREST**: PostgREST elige la función candidata comparando el conjunto de nombres de argumento recibidos en el cuerpo JSON contra la lista de parámetros de cada sobrecarga con ese nombre. Para `set_member_role`, `remove_account_member` y `transfer_account_ownership`, la firma nueva siempre incluye `p_account_id` (que la firma heredada no tiene), así que un conjunto de argumentos que incluya `p_account_id` nunca coincide con la heredada, y viceversa — sin ambigüedad, incluso con `p_request_id DEFAULT NULL` en la firma nueva (un `DEFAULT` solo colapsa la ambigüedad si el conjunto de argumentos restante también es un subconjunto válido de otra sobrecarga; aquí `p_account_id` ya distingue ambas por sí solo). Para `redeem_invitation` esto **no aplica**: la única diferencia entre la firma heredada `(TEXT)` y la nueva es `p_request_id`. Si `p_request_id` tuviera `DEFAULT NULL`, una llamada con solo `p_token_hash` sería válida para ambas firmas (`(TEXT)` y `(TEXT, UUID DEFAULT NULL)` llamada con un solo argumento) y PostgreSQL/PostgREST la rechazaría con "function is not unique" / `PGRST203`. Por eso, **únicamente en `redeem_invitation`**, `p_request_id UUID` en la firma nueva es obligatorio, sin `DEFAULT` — su presencia o ausencia en la llamada es lo único que distingue las dos firmas de forma no ambigua.

Cada bloque `REVOKE`/`GRANT` de esta sección nombra la firma completa con tipos — con dos funciones que comparten nombre, `REVOKE ALL ON FUNCTION public.set_member_role FROM PUBLIC` sin tipos falla con "function name ... is not unique"; toda sentencia de esta sección evita ese error por construcción.

#### `set_member_role`

```sql
-- FIRMA NUEVA (3+1 args) — lógica real.
CREATE OR REPLACE FUNCTION public.set_member_role(
  p_account_id UUID,
  p_user_id UUID,
  p_new_role public.account_role_enum,
  p_request_id UUID DEFAULT NULL
) RETURNS VOID
LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $$
DECLARE
  v_caller UUID := auth.uid();
  v_target_role public.account_role_enum;
BEGIN
  IF v_caller IS NULL THEN
    RAISE EXCEPTION 'Unauthorized' USING ERRCODE = '42501';
  END IF;
  IF NOT public.is_account_member(p_account_id, 'admin') THEN
    RAISE EXCEPTION 'This action requires the admin role or higher' USING ERRCODE = '42501';
  END IF;
  IF p_user_id = v_caller THEN
    RAISE EXCEPTION 'Cannot change your own role' USING ERRCODE = '22023';
  END IF;
  IF p_new_role = 'owner' THEN
    RAISE EXCEPTION 'Use transfer_account_ownership to promote to owner' USING ERRCODE = '22023';
  END IF;

  -- Bloquea la fila objetivo antes de leer/mutar (Corrección 4).
  SELECT role INTO v_target_role
  FROM public.account_memberships
  WHERE account_id = p_account_id AND user_id = p_user_id
  FOR UPDATE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Target user is not a member of this account' USING ERRCODE = '22023';
  END IF;
  IF v_target_role = 'owner' THEN
    RAISE EXCEPTION 'Use transfer_account_ownership to demote an owner' USING ERRCODE = '22023';
  END IF;

  UPDATE public.account_memberships SET role = p_new_role, updated_at = NOW()
    WHERE account_id = p_account_id AND user_id = p_user_id;

  UPDATE public.profiles SET account_role = p_new_role
    WHERE user_id = p_user_id AND account_id = p_account_id;

  INSERT INTO public.privileged_operations_audit
    (actor_user_id, account_id, action, target, metadata, request_id)
  VALUES (v_caller, p_account_id, 'set_member_role',
          jsonb_build_object('user_id', p_user_id),
          jsonb_build_object('new_role', p_new_role), p_request_id);
END;
$$;

ALTER FUNCTION public.set_member_role(UUID, UUID, public.account_role_enum, UUID) OWNER TO postgres;
REVOKE ALL ON FUNCTION public.set_member_role(UUID, UUID, public.account_role_enum, UUID) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.set_member_role(UUID, UUID, public.account_role_enum, UUID) TO authenticated;

-- FIRMA HEREDADA (2 args) — wrapper, misma firma física que 018_account_member_rpcs.sql:37-40.
CREATE OR REPLACE FUNCTION public.set_member_role(
  p_user_id UUID,
  p_new_role public.account_role_enum
) RETURNS VOID
LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $$
DECLARE
  v_account_id UUID;
BEGIN
  IF auth.uid() IS NULL THEN
    RAISE EXCEPTION 'Unauthorized' USING ERRCODE = '42501';
  END IF;
  SELECT account_id INTO v_account_id FROM public.profiles WHERE user_id = auth.uid();
  IF v_account_id IS NULL THEN
    RAISE EXCEPTION 'Caller has no account' USING ERRCODE = '42501';
  END IF;
  PERFORM public.set_member_role(v_account_id, p_user_id, p_new_role, NULL);
END;
$$;

ALTER FUNCTION public.set_member_role(UUID, public.account_role_enum) OWNER TO postgres;
REVOKE ALL ON FUNCTION public.set_member_role(UUID, public.account_role_enum) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.set_member_role(UUID, public.account_role_enum) TO authenticated;
```

#### `remove_account_member`

```sql
-- FIRMA NUEVA (2+1 args).
CREATE OR REPLACE FUNCTION public.remove_account_member(
  p_account_id UUID,
  p_user_id UUID,
  p_request_id UUID DEFAULT NULL
) RETURNS UUID
LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $$
DECLARE
  v_caller UUID := auth.uid();
  v_target_role public.account_role_enum;
  v_had_legacy_pointer BOOLEAN;
  v_other_memberships INT;
  v_new_personal_account UUID;
BEGIN
  IF v_caller IS NULL THEN
    RAISE EXCEPTION 'Unauthorized' USING ERRCODE = '42501';
  END IF;
  IF NOT public.is_account_member(p_account_id, 'admin') THEN
    RAISE EXCEPTION 'This action requires the admin role or higher' USING ERRCODE = '42501';
  END IF;
  IF p_user_id = v_caller THEN
    RAISE EXCEPTION 'Cannot remove yourself; transfer ownership or leave the account instead'
      USING ERRCODE = '22023';
  END IF;

  -- Bloqueo lógico por usuario objetivo (no por fila): un advisory lock
  -- transaccional serializa CUALQUIER remoción concurrente que apunte al
  -- mismo p_user_id, sin importar de qué cuenta, para que dos admins no
  -- puedan cada uno "ver" la membresía que el otro está a punto de borrar
  -- y ambos concluyan erróneamente "todavía le queda otra" (Corrección 4).
  PERFORM pg_advisory_xact_lock(hashtextextended(p_user_id::text, 0));

  SELECT role INTO v_target_role
  FROM public.account_memberships
  WHERE account_id = p_account_id AND user_id = p_user_id
  FOR UPDATE;

  IF NOT FOUND THEN
    -- Cero filas afectadas: no se escribe auditoría de éxito (Corrección 4).
    RAISE EXCEPTION 'Target user is not a member of this account' USING ERRCODE = '22023';
  END IF;
  IF v_target_role = 'owner' THEN
    RAISE EXCEPTION 'Cannot remove the account owner; transfer ownership first'
      USING ERRCODE = '22023';
  END IF;

  v_had_legacy_pointer := EXISTS (
    SELECT 1 FROM public.profiles WHERE user_id = p_user_id AND account_id = p_account_id
  );

  DELETE FROM public.account_memberships WHERE account_id = p_account_id AND user_id = p_user_id;

  SELECT count(*) INTO v_other_memberships
    FROM public.account_memberships WHERE user_id = p_user_id;

  IF v_other_memberships = 0 THEN
    INSERT INTO public.accounts (name, owner_user_id) VALUES ('Personal', p_user_id)
      RETURNING id INTO v_new_personal_account;
    INSERT INTO public.account_memberships (account_id, user_id, role)
      VALUES (v_new_personal_account, p_user_id, 'owner');
    UPDATE public.profiles SET account_id = v_new_personal_account, account_role = 'owner'
      WHERE user_id = p_user_id;
  ELSIF v_had_legacy_pointer THEN
    UPDATE public.profiles p SET account_id = m.account_id, account_role = m.role
      FROM (
        SELECT account_id, role FROM public.account_memberships
        WHERE user_id = p_user_id ORDER BY created_at ASC LIMIT 1
      ) m
      WHERE p.user_id = p_user_id;
  END IF;

  INSERT INTO public.privileged_operations_audit
    (actor_user_id, account_id, action, target, metadata, request_id)
  VALUES (v_caller, p_account_id, 'remove_account_member',
          jsonb_build_object('user_id', p_user_id),
          jsonb_build_object('new_personal_account_id', v_new_personal_account), p_request_id);

  RETURN v_new_personal_account;
END;
$$;

ALTER FUNCTION public.remove_account_member(UUID, UUID, UUID) OWNER TO postgres;
REVOKE ALL ON FUNCTION public.remove_account_member(UUID, UUID, UUID) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.remove_account_member(UUID, UUID, UUID) TO authenticated;

-- FIRMA HEREDADA (1 arg) — wrapper, misma firma física que 018_account_member_rpcs.sql:127-129.
CREATE OR REPLACE FUNCTION public.remove_account_member(p_user_id UUID) RETURNS UUID
LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $$
DECLARE
  v_account_id UUID;
BEGIN
  IF auth.uid() IS NULL THEN
    RAISE EXCEPTION 'Unauthorized' USING ERRCODE = '42501';
  END IF;
  SELECT account_id INTO v_account_id FROM public.profiles WHERE user_id = auth.uid();
  IF v_account_id IS NULL THEN
    RAISE EXCEPTION 'Caller has no account' USING ERRCODE = '42501';
  END IF;
  RETURN public.remove_account_member(v_account_id, p_user_id, NULL);
END;
$$;

ALTER FUNCTION public.remove_account_member(UUID) OWNER TO postgres;
REVOKE ALL ON FUNCTION public.remove_account_member(UUID) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.remove_account_member(UUID) TO authenticated;
```

`hashtextextended(text, seed)` es una función interna estable de Postgres (usada para índices hash) apropiada para derivar una clave `bigint` determinística de un `UUID` sin colisiones prácticas entre distintos usuarios dentro del alcance de una sola transacción; el `seed` fijo en `0` es solo un espacio de nombres arbitrario para este advisory lock, sin significado propio.

#### `transfer_account_ownership`

```sql
-- FIRMA NUEVA (2+1 args).
CREATE OR REPLACE FUNCTION public.transfer_account_ownership(
  p_account_id UUID,
  p_new_owner_user_id UUID,
  p_request_id UUID DEFAULT NULL
) RETURNS VOID
LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $$
DECLARE
  v_caller UUID := auth.uid();
  v_current_owner UUID;
BEGIN
  IF v_caller IS NULL THEN
    RAISE EXCEPTION 'Unauthorized' USING ERRCODE = '42501';
  END IF;

  -- Bloquea la fila de accounts objetivo primero: serializa cualquier
  -- transferencia concurrente sobre la MISMA cuenta (Corrección 4).
  SELECT owner_user_id INTO v_current_owner
  FROM public.accounts WHERE id = p_account_id FOR UPDATE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Account not found' USING ERRCODE = '22023';
  END IF;
  IF v_current_owner <> v_caller THEN
    RAISE EXCEPTION 'Only the account owner can transfer ownership' USING ERRCODE = '42501';
  END IF;
  IF p_new_owner_user_id = v_caller THEN
    RAISE EXCEPTION 'You are already the owner' USING ERRCODE = '22023';
  END IF;

  -- Bloquea ambas filas de membership afectadas, orden determinístico por
  -- user_id para no deadlockear contra una transferencia inversa concurrente
  -- (aunque el lock de accounts ya las serializa; defensa en profundidad).
  PERFORM 1 FROM public.account_memberships
    WHERE account_id = p_account_id AND user_id IN (v_caller, p_new_owner_user_id)
    ORDER BY user_id FOR UPDATE;

  IF NOT EXISTS (
    SELECT 1 FROM public.account_memberships
    WHERE account_id = p_account_id AND user_id = p_new_owner_user_id
  ) THEN
    RAISE EXCEPTION 'Target user is not a member of this account' USING ERRCODE = '22023';
  END IF;

  UPDATE public.account_memberships SET role = 'admin', updated_at = NOW()
    WHERE account_id = p_account_id AND user_id = v_caller;
  UPDATE public.account_memberships SET role = 'owner', updated_at = NOW()
    WHERE account_id = p_account_id AND user_id = p_new_owner_user_id;
  UPDATE public.accounts SET owner_user_id = p_new_owner_user_id WHERE id = p_account_id;

  UPDATE public.profiles SET account_role = 'admin'
    WHERE user_id = v_caller AND account_id = p_account_id;
  UPDATE public.profiles SET account_role = 'owner'
    WHERE user_id = p_new_owner_user_id AND account_id = p_account_id;

  INSERT INTO public.privileged_operations_audit
    (actor_user_id, account_id, action, target, metadata, request_id)
  VALUES (v_caller, p_account_id, 'transfer_account_ownership',
          jsonb_build_object('new_owner_user_id', p_new_owner_user_id), '{}', p_request_id);
END;
$$;

ALTER FUNCTION public.transfer_account_ownership(UUID, UUID, UUID) OWNER TO postgres;
REVOKE ALL ON FUNCTION public.transfer_account_ownership(UUID, UUID, UUID) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.transfer_account_ownership(UUID, UUID, UUID) TO authenticated;

-- FIRMA HEREDADA (1 arg) — wrapper, misma firma física que 018_account_member_rpcs.sql:217-219.
CREATE OR REPLACE FUNCTION public.transfer_account_ownership(p_new_owner_user_id UUID) RETURNS VOID
LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $$
DECLARE
  v_account_id UUID;
BEGIN
  IF auth.uid() IS NULL THEN
    RAISE EXCEPTION 'Unauthorized' USING ERRCODE = '42501';
  END IF;
  SELECT account_id INTO v_account_id FROM public.profiles WHERE user_id = auth.uid();
  IF v_account_id IS NULL THEN
    RAISE EXCEPTION 'Caller has no account' USING ERRCODE = '42501';
  END IF;
  PERFORM public.transfer_account_ownership(v_account_id, p_new_owner_user_id, NULL);
END;
$$;

ALTER FUNCTION public.transfer_account_ownership(UUID) OWNER TO postgres;
REVOKE ALL ON FUNCTION public.transfer_account_ownership(UUID) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.transfer_account_ownership(UUID) TO authenticated;
```

#### `redeem_invitation`

Conserva los pasos 1-7 y 10-11 de §2.13 (autenticación, `FOR UPDATE` sobre la invitación, no-encontrada, ya-aceptada, expirada, ya-miembro-de-la-cuenta-destino, marcar aceptada); elimina los pasos 8-9-12 (verificación de único-owner-de-la-cuenta-actual, verificación de cero-datos-de-dominio, `DELETE FROM accounts`), que eran exclusivos del modelo "mover/vaciar" que la decisión 8 descarta.

```sql
-- FIRMA NUEVA (2 args, p_request_id SIN DEFAULT — ver razonamiento de
-- ambigüedad más arriba).
CREATE OR REPLACE FUNCTION public.redeem_invitation(
  p_token_hash TEXT,
  p_request_id UUID
) RETURNS UUID
LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $$
DECLARE
  v_caller UUID := auth.uid();
  v_inv public.account_invitations%ROWTYPE;
BEGIN
  IF v_caller IS NULL THEN
    RAISE EXCEPTION 'Unauthorized' USING ERRCODE = '42501';
  END IF;

  -- Conservado del cuerpo físico original (019_invitation_rpcs.sql):
  -- bloqueo pesimista contra doble canje concurrente del mismo token.
  SELECT * INTO v_inv FROM public.account_invitations
    WHERE token_hash = p_token_hash FOR UPDATE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Invitation not found' USING ERRCODE = '22023';
  END IF;
  IF v_inv.accepted_at IS NOT NULL THEN
    RAISE EXCEPTION 'Invitation has already been redeemed' USING ERRCODE = '22023';
  END IF;
  IF v_inv.expires_at <= NOW() THEN
    RAISE EXCEPTION 'Invitation has expired' USING ERRCODE = '22023';
  END IF;

  IF EXISTS (
    SELECT 1 FROM public.account_memberships
    WHERE account_id = v_inv.account_id AND user_id = v_caller
  ) THEN
    RAISE EXCEPTION 'You are already a member of this account' USING ERRCODE = '23505';
  END IF;

  -- ELIMINADO respecto de 019: verificación de único-owner-de-la-cuenta-
  -- actual y de cero-datos-de-dominio. Ambas protegían el DELETE que ya
  -- no existe (decisión 8: aceptar AÑADE, nunca borra ni mueve). Ninguna
  -- de las dos protege contra un riesgo de seguridad independiente del
  -- DELETE — se retiran junto con él, no se reemplazan.
  INSERT INTO public.account_memberships (account_id, user_id, role)
    VALUES (v_inv.account_id, v_caller, v_inv.role);

  UPDATE public.account_invitations SET accepted_at = NOW(), accepted_by_user_id = v_caller
    WHERE id = v_inv.id;

  -- ELIMINADO: DELETE FROM accounts WHERE id = v_old_account_id.
  -- profiles.account_id/account_role del llamante NO se tocan aquí.

  INSERT INTO public.privileged_operations_audit
    (actor_user_id, account_id, action, target, metadata, request_id)
  VALUES (v_caller, v_inv.account_id, 'redeem_invitation',
          jsonb_build_object('invitation_id', v_inv.id),
          jsonb_build_object('role', v_inv.role), p_request_id);

  RETURN v_inv.account_id;
END;
$$;

ALTER FUNCTION public.redeem_invitation(TEXT, UUID) OWNER TO postgres;
REVOKE ALL ON FUNCTION public.redeem_invitation(TEXT, UUID) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.redeem_invitation(TEXT, UUID) TO authenticated;

-- FIRMA HEREDADA (1 arg) — wrapper, misma firma física que 019_invitation_rpcs.sql:125-127.
CREATE OR REPLACE FUNCTION public.redeem_invitation(p_token_hash TEXT) RETURNS UUID
LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $$
BEGIN
  IF auth.uid() IS NULL THEN
    RAISE EXCEPTION 'Unauthorized' USING ERRCODE = '42501';
  END IF;
  RETURN public.redeem_invitation(p_token_hash, NULL);
END;
$$;

ALTER FUNCTION public.redeem_invitation(TEXT) OWNER TO postgres;
REVOKE ALL ON FUNCTION public.redeem_invitation(TEXT) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.redeem_invitation(TEXT) TO authenticated;
```

### 7.3 Estrategia de `request_id` (Corrección 6, cierra G23)

1. Toda ruta de aplicación ya recibe `x-request-id` validado como UUID v4 estricto por `src/middleware.ts` (§2.12 de la revisión 2) antes de que el handler se ejecute — la ruta lo lee de `request.headers.get('x-request-id')`, sin revalidar (ya viene garantizado válido o regenerado por el middleware).
2. Las cuatro rutas modificadas (`members/[userId]/route.ts` `PATCH`/`DELETE`, `transfer-ownership/route.ts`, `invitations/[token]/redeem/route.ts`) pasan ese valor como `p_request_id` a la **firma nueva** de la RPC correspondiente — es decir, dejan de invocar la firma heredada de 1/2 argumentos y pasan a invocar explícitamente la de 3/4/2 argumentos con `p_account_id: ctx.accountId` (ya resuelto por `getCurrentAccount()`) y `p_request_id: requestId`.
3. Los wrappers heredados (§7.2) siempre delegan con `p_request_id = NULL` — cualquier invocador externo que siga usando la firma de 1/2 argumentos (fuera de las rutas de esta aplicación, p. ej. un script administrativo) queda auditado sin `request_id`, lo cual es correcto: nunca tuvo uno que propagar.
4. Solo `redeem_invitation` exige `p_request_id` no nulo en su firma nueva (§7.2); las rutas que la invocan siempre tienen un `request_id` disponible desde el middleware, así que nunca falta en la práctica.

### 7.4 Superadmin — sin cambios de fondo respecto de la revisión 2

`is_platform_admin()`/`_is_platform_admin_internal()` conservan su diseño, con `SET search_path = ''` y referencias calificadas (`public.platform_admins`) aplicando la convención de §7.0.

### 7.5 Entitlements (migración `041`, corrige G24, G25)

```sql
CREATE OR REPLACE FUNCTION public.has_account_feature(p_account_id UUID, p_feature_key TEXT)
RETURNS BOOLEAN
LANGUAGE plpgsql SECURITY DEFINER STABLE SET search_path = '' AS $$
BEGIN
  IF NOT public.is_account_member(p_account_id) THEN
    RETURN false;
  END IF;
  RETURN COALESCE(
    (SELECT enabled FROM public.account_feature_overrides
       WHERE account_id = p_account_id AND feature_key = p_feature_key),
    (SELECT pf.enabled FROM public.account_plan ap JOIN public.plan_features pf
       ON pf.plan_id = ap.plan_id
       WHERE ap.account_id = p_account_id AND pf.feature_key = p_feature_key),
    false
  );
END;
$$;

-- Corrige G25: un miembro solo puede consultar SUS PROPIOS overrides
-- (p_user_id = auth.uid()) salvo que sea admin+ de la misma cuenta.
-- Fail-closed: la comprobación devuelve false, no un error, para no
-- filtrar por canal lateral si el usuario objetivo existe o no.
CREATE OR REPLACE FUNCTION public.has_membership_feature(
  p_account_id UUID, p_user_id UUID, p_feature_key TEXT
) RETURNS BOOLEAN
LANGUAGE plpgsql SECURITY DEFINER STABLE SET search_path = '' AS $$
BEGIN
  IF NOT public.is_account_member(p_account_id) THEN
    RETURN false;
  END IF;
  IF p_user_id <> auth.uid() AND NOT public.is_account_member(p_account_id, 'admin') THEN
    RETURN false;
  END IF;
  RETURN COALESCE(
    (SELECT enabled FROM public.membership_feature_overrides
       WHERE account_id = p_account_id AND user_id = p_user_id AND feature_key = p_feature_key),
    (SELECT enabled FROM public.account_feature_overrides
       WHERE account_id = p_account_id AND feature_key = p_feature_key),
    (SELECT pf.enabled FROM public.account_plan ap JOIN public.plan_features pf
       ON pf.plan_id = ap.plan_id
       WHERE ap.account_id = p_account_id AND pf.feature_key = p_feature_key),
    false
  );
END;
$$;

-- Nueva (cierra G24): límites cuantitativos de plans.limits, con override
-- por cuenta. Fail-closed: ausencia de configuración devuelve NULL, y el
-- helper de servidor (src/lib/auth/entitlements.ts) trata NULL como "0 /
-- sin permiso", nunca como "ilimitado" — un plan que sí quiere ser
-- ilimitado en una clave debe decirlo explícitamente en su JSONB
-- (p. ej. {"unlimited": true}), nunca por omisión.
CREATE OR REPLACE FUNCTION public.get_account_limit(p_account_id UUID, p_limit_key TEXT)
RETURNS JSONB
LANGUAGE plpgsql SECURITY DEFINER STABLE SET search_path = '' AS $$
BEGIN
  IF NOT public.is_account_member(p_account_id) THEN
    RETURN NULL;
  END IF;
  RETURN COALESCE(
    (SELECT limit_value FROM public.account_limit_overrides
       WHERE account_id = p_account_id AND limit_key = p_limit_key),
    (SELECT p.limits -> p_limit_key FROM public.account_plan ap JOIN public.plans p
       ON p.id = ap.plan_id
       WHERE ap.account_id = p_account_id)
  );
END;
$$;

REVOKE ALL ON FUNCTION public.has_account_feature(UUID, TEXT) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.has_account_feature(UUID, TEXT) TO authenticated;
REVOKE ALL ON FUNCTION public.has_membership_feature(UUID, UUID, TEXT) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.has_membership_feature(UUID, UUID, TEXT) TO authenticated;
REVOKE ALL ON FUNCTION public.get_account_limit(UUID, TEXT) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.get_account_limit(UUID, TEXT) TO authenticated;
```

`src/lib/auth/entitlements.ts` (§12) expone además `getEffectiveLimit(ctx, limitKey): Promise<number | "unlimited" | 0>` sobre `get_account_limit`, con la misma regla fail-closed que la SQL: `NULL` o clave ausente → `0`.

### 7.6 `peek_invitation` — sin cambios

### 7.7 Cuenta activa — rediseñada (Corrección 8, cierra G26; ver §10 para el diseño completo)

Se elimina cualquier función SQL `set_active_account()` — decisión ya cerrada en la revisión 2 y reafirmada aquí. La validación de membresía para la cuenta activa la hace la propia ruta con una consulta directa protegida por RLS, no una RPC.

---

## 8. Matriz RLS completa por tabla y operación

Sin cambios de fondo respecto de la revisión 2, con dos adiciones:

| Tabla | SELECT | INSERT | UPDATE | DELETE |
|---|---|---|---|---|
| `account_limit_overrides` | `is_account_member(account_id, 'admin')` | Ninguna política de cliente | Ninguna | Ninguna |

Todas las demás filas de la matriz de la revisión 2 (§8, §8.1, §8.2) permanecen sin cambios, incluida la política redefinida de `profiles_select` basada en membresía compartida y la lista de casos negativos obligatorios.

---

## 9. Backfill y compatibilidad

Sin cambios de fondo respecto de la revisión 2 (§9.1-9.6), con una precisión: la sincronización de `profiles.account_id`/`account_role` descrita ahí ahora ocurre dentro de las funciones **nuevas** de firma extendida (§7.2), no en las heredadas — las heredadas la heredan por delegación, nunca la duplican.

---

## 10. Plan de cuenta activa (rediseñado — Corrección 8, cierra G26)

### 10.1 `getCurrentAccount()` — solo lectura, nunca muta cookies

```
1. Autenticar al usuario (auth.getUser()); sin sesión → UnauthorizedError.
2. Leer (nunca escribir) la cookie `sla_active_account_id` — lectura de
   cookies es válida en cualquier contexto de renderizado de Next.js,
   a diferencia de la escritura.
3. Si el valor coincide con UUID_V4_PATTERN Y el usuario tiene una
   membresía real en esa cuenta (consulta directa a account_memberships,
   protegida por RLS `auth.uid() = user_id`) → usar esa cuenta.
4. Si no, y profiles.account_id sigue apuntando a una membresía real
   → usar esa cuenta.
5. Si no, la membresía más antigua por (user_id, created_at ASC)
   → usar esa cuenta.
6. Si no hay ninguna membresía → ForbiddenError.
```

`getCurrentAccount()` devuelve, además de los campos ya definidos en la revisión 2 (`supabase`, `userId`, `accountId`, `role`, `account`), un campo booleano `cookieOutOfSync: boolean` — verdadero si el paso 3 no fue el que decidió la cuenta resuelta (cookie ausente, con formato inválido, o apuntando a una membresía que ya no existe). Este campo es informativo: **ningún llamador de `getCurrentAccount()` intenta escribir una cookie a partir de él** — solo los dos Route Handlers de `/api/account/active` (§10.2, §10.3) tienen la capacidad de escribir cookies, y ambos resuelven su propio estado independientemente en vez de confiar en este campo como una promesa de reparación.

### 10.2 `GET /api/account/active` — Route Handler, lee + repara/limpia

Contrato de respuesta exacto:

```
200 OK
{ "activeAccountId": "<uuid>",
  "memberships": [ { "accountId": "<uuid>", "accountName": "<string>", "role": "<owner|admin|agent|viewer>" }, ... ] }

401 Unauthorized  { "error": "Unauthorized" }        — sin sesión; cookie no se toca.
403 Forbidden      { "error": "no account membership" } — el usuario no tiene ninguna
                    membresía (no debería ocurrir tras handle_new_user, pero es el
                    mismo defensive-guard que getCurrentAccount ya usa); la cookie
                    existente, si la había, se limpia (Max-Age=0).
```

Comportamiento: llama a `getCurrentAccount()`; si resuelve con éxito y `cookieOutOfSync` es verdadero (o la cookie estaba simplemente ausente), fija `Set-Cookie: sla_active_account_id=<activeAccountId>; HttpOnly; SameSite=Lax; Secure(prod)` en la misma respuesta — auto-reparación. Si `getCurrentAccount()` lanza `ForbiddenError`, limpia cualquier cookie existente (`Max-Age=0`) y responde 403. Es la única vía por la que una cookie corrupta/obsoleta se corrige, y ocurre en un Route Handler, contexto donde `cookies().set()` funciona sin excepción (confirmado por la lectura de la API de Next.js 16 en §2.13).

`use-auth.tsx` invoca este endpoint durante la inicialización del cliente (reemplaza cualquier lectura implícita de cuenta activa que hoy dependa de un Server Component) — es el punto exacto donde la reparación de cookie ocurre en un contexto autorizado para escribirla.

### 10.3 `POST /api/account/active` — Route Handler, valida + fija

Contrato de respuesta exacto:

```
Body: { "accountId": "<uuid>" }

200 OK   { "ok": true, "activeAccountId": "<uuid>" }
400 Bad Request  { "error": "accountId must be a valid UUID" } — formato inválido; cookie no se toca.
401 Unauthorized { "error": "Unauthorized" } — sin sesión; cookie no se toca.
403 Forbidden    { "error": "invalid origin" } — Origin ausente/no coincidente; cookie no se toca; verificado
                  ANTES de tocar la base de datos.
403 Forbidden    { "error": "not a member of this account" } — usuario autenticado sin membresía real en
                  accountId; cookie no se toca.
```

Validación de Origin reutiliza la misma lógica de resolución de host que `getBaseUrl()` en `src/app/api/account/invitations/route.ts` (ya inspeccionada en la revisión 2), sin reinventarla. Validación de membresía: consulta directa `SELECT 1 FROM account_memberships WHERE account_id = :id AND user_id = :uid` protegida por RLS — no invoca `is_account_member` (función `SECURITY DEFINER` pensada para políticas RLS, innecesaria aquí porque el propio cliente SSR de la ruta ya está scoped al usuario autenticado). Si válida, fija la cookie en la misma respuesta.

### 10.4 El resto de rutas

Toda ruta que no sea `/api/account/active` (incluyendo Server Components que renderizan páginas protegidas) usa `getCurrentAccount()`/`requireRole()` de solo lectura (§10.1) y **nunca** intenta escribir `Set-Cookie` — no hay ningún otro punto de escritura en todo el diseño. Esto es lo que hace seguro invocar `getCurrentAccount()` desde un Server Component: ya no promete nada que Next.js 16 no le permita cumplir ahí.

### 10.5 Resto del diseño — sin cambios respecto de la revisión 2

Nombre de cookie, `httpOnly`/`SameSite=Lax`/`Secure` en producción, validación estricta de formato con `UUID_V4_PATTERN`, la cookie nunca es prueba de autorización por sí sola (RLS vía `is_account_member` sigue siendo la única autoridad real).

---

## 11. Roles y autorización — invariante de owner (ampliado — Corrección 11)

El índice parcial `idx_account_memberships_one_owner` garantiza únicamente **"como máximo uno"** — nunca "exactamente uno". La garantía "exactamente uno" no es una propiedad de una sola sentencia SQL; es una propiedad **compuesta** que depende de que las siguientes rutas, y solo estas, puedan afectar la cardinalidad de owners de una cuenta:

| Ruta que toca la cardinalidad de owner | Cómo preserva "exactamente uno" |
|---|---|
| Creación de cuenta (`handle_new_user`, cuenta personal de seguridad en `remove_account_member`) | Inserta exactamente una fila `role = 'owner'` junto con la fila de `accounts`, en la misma transacción — nunca cero, nunca dos. |
| `transfer_account_ownership` | Bloquea la fila `accounts` objetivo (§7.2) antes de leer el owner actual; nunca hay un estado intermedio observable con cero o dos owners, porque la democión y la promoción ocurren en la misma transacción de función, después de adquirir el lock. |
| `remove_account_member` | Rechaza explícitamente remover una fila `role = 'owner'` (§7.2) — el único camino para que un owner deje de serlo es `transfer_account_ownership`. |
| Eliminación de cuenta | No existe como funcionalidad (§2.13) — no hay ruta que remover aquí. |
| Concurrencia | `transfer_account_ownership` bloquea `accounts` primero; dos transferencias concurrentes sobre la misma cuenta se serializan — la segunda espera a que la primera confirme o revierta antes de leer `owner_user_id`, así que nunca actúa sobre un valor obsoleto. |
| Escrituras directas de cliente | `enforce_accounts_owner_column` (§7.0) rechaza cualquier `UPDATE accounts SET owner_user_id = ...` con `current_user = 'authenticated'`; `enforce_membership_privilege_columns` rechaza cualquier escritura de cliente sobre `account_memberships`, incluida una promoción directa a `role = 'owner'`. |
| Sincronización con `accounts.owner_user_id` | `transfer_account_ownership` es la única función que escribe ambas estructuras (`account_memberships.role` y `accounts.owner_user_id`), en la misma transacción — nunca pueden divergir por una escritura parcial exitosa, porque una excepción en cualquier paso revierte toda la función. |

**Pruebas de desincronización deliberada exigidas** (Corrección 11, incorporadas a `supabase/tests/owner_invariant.sql`, §17.3): (a) intentar `UPDATE accounts SET owner_user_id = <otro_miembro> WHERE id = <cuenta>` directamente vía el rol `authenticated` — debe rechazarse por el trigger; (b) intentar `UPDATE account_memberships SET role = 'owner' WHERE account_id = <cuenta> AND user_id = <no-owner>` directamente — debe rechazarse por el trigger, dejando el índice parcial como defensa en profundidad no alcanzada; (c) tras una `transfer_account_ownership` exitosa, verificar en la misma prueba que `accounts.owner_user_id`, la única fila `account_memberships.role = 'owner'` de esa cuenta, y `profiles.account_role` de ambos usuarios afectados (si su `profiles.account_id` apuntaba a esa cuenta) son mutuamente consistentes — cero desincronización tolerada; (d) confirmar que un mismo `user_id` puede tener `role = 'owner'` en dos cuentas distintas simultáneamente (multi-ownership, decisión 4) sin que el índice parcial (que es por `account_id`, no por `user_id`) lo bloquee.

---

## 12. Entitlements (ampliado)

Sin cambios de fondo respecto de la revisión 2 en el diseño booleano (§12 de la revisión 2). Se añade:

- `get_account_limit(account_id, limit_key)` (§7.5) y el helper de servidor `getEffectiveLimit(ctx, limitKey): Promise<number | "unlimited" | 0>` en `src/lib/auth/entitlements.ts`, fail-closed a `0` cuando no hay límite configurado, nunca a "ilimitado" por omisión.
- `requireFeature` conserva su diseño de la revisión 2. Se añade `requireLimit(ctx, limitKey, requestedAmount): Promise<void>`, que compara `requestedAmount` contra `getEffectiveLimit` y lanza `ForbiddenError` si se excede — mismo tipo de error que `requireRole`/`requireFeature`, mismo contrato HTTP. Su instrumentación en módulos de negocio existentes queda diferida a una fase posterior, igual que `requireFeature` (revisión 2, sin cambio de alcance).
- La corrección de acceso de `has_membership_feature` (§7.5, cierra G25) se refleja en el wrapper TypeScript: `requireFeature`/cualquier lectura de override de membresía ajena a través de la capa de servidor hereda automáticamente el fail-closed de la función SQL — no hay una vía en TypeScript que la bordee.

---

## 13. Superadmin — sin cambios respecto de la revisión 2

---

## 14. Auditoría (ampliado)

Sin cambios de esquema respecto de la revisión 2 (`privileged_operations_audit` sin FKs en `actor_user_id`/`account_id`, retención indefinida, escritura solo desde dentro de las RPCs). Ahora, además: `request_id` se persiste con el valor real propagado por §7.3 quien lo suministre; cuando la RPC se invoca vía su firma heredada (sin `request_id`), la columna queda `NULL`, comportamiento correcto y ya documentado, no un defecto. Ninguna auditoría de éxito se escribe para una operación que afectó cero filas (§7.2, `remove_account_member`) — una función que falla antes de cualquier efecto nunca llega a su propio `INSERT` de auditoría porque el `RAISE EXCEPTION` interrumpe la ejecución (y revierte cualquier escritura previa de la misma transacción).

---

## 15. Archivos exactos a crear/modificar

Ver manifiesto cerrado, §24.

---

## 16. Migraciones exactas propuestas y su responsabilidad

| Migración | Responsabilidad (actualizada) |
|---|---|
| `040_account_memberships.sql` | Igual que la revisión 2, más: `is_account_member()` redefinida con el `CASE` de cuatro ramas real (§7.1) y `GRANT` a `authenticated, service_role`; los dos triggers `enforce_*` con `SET search_path = ''` (§7.0). |
| `041_entitlements_platform_audit.sql` | Igual que la revisión 2, más: `account_limit_overrides` (§6.8), `get_account_limit()` (§7.5), corrección de acceso de `has_membership_feature` (§7.5). |
| `042_membership_rpcs.sql` | Redefine las cuatro RPCs **en su firma física real** (2/1/1/1 argumentos, no 3/2/2/1) como wrappers de compatibilidad, y añade cuatro funciones nuevas de firma extendida (4/3/3/2 argumentos) con toda la lógica real, bloqueos explícitos (Corrección 4) y `request_id` (Corrección 6) — cuerpos completos en §7.2. |

Orden y dirección de dependencias sin cambios respecto de la revisión 2. Ninguna migración existente (`001`-`039`) se edita.

---

## 17. Pruebas exactas (ampliado — Correcciones 4, 9, 10)

### 17.1 Positivas — igual que la revisión 2, más:

- Un caller que invoca la firma **heredada** de cualquiera de las cuatro RPCs obtiene el mismo efecto observable que invocar la firma nueva con su propio `p_account_id` resuelto desde `profiles.account_id` — prueba de equivalencia wrapper↔función nueva.
- `redeem_invitation` ya no borra la cuenta de origen del llamante bajo ninguna circunstancia, incluso cuando esa cuenta está vacía y el llamante es su único owner (el caso que el código de 2019 sí borraba) — prueba explícita de que el `DELETE` eliminado no ocurre.
- `request_id` suministrado por una ruta se persiste exactamente en `privileged_operations_audit.request_id` para las cuatro operaciones.
- `get_account_limit`/`getEffectiveLimit`: override de cuenta anula el límite del plan; ausencia de ambos resuelve a `0`, nunca a "ilimitado".

### 17.2 Negativas — igual que la revisión 2, más:

- Invocar `set_member_role(p_account_id, p_user_id, p_new_role)` (3 argumentos, sin `p_request_id`) y por separado con los 4 — ambas formas deben resolver a la misma función nueva sin error de ambigüedad `PGRST203`; invocar la firma heredada de 2 argumentos por separado debe resolver al wrapper, nunca a la nueva.
- `redeem_invitation('hash')` (1 argumento) debe seguir resolviendo al wrapper heredado incluso después de que exista la firma nueva de 2 argumentos — prueba explícita de que no se rompió la resolución de PostgREST para los consumidores existentes.
- `has_membership_feature(account_id, <otro_user_id>, feature_key)` invocada por un miembro no-admin sobre un `p_user_id` que no es el suyo: `false`, no error, no filtración (cierra G25).
- Dos llamadas concurrentes a `remove_account_member` dirigidas a las dos únicas membresías del mismo usuario objetivo (una por cada una de sus dos cuentas, desde dos administradores distintos) deben serializarse: la segunda espera a la primera; al final el usuario tiene exactamente una membresía (la cuenta personal de seguridad creada por quien ejecutó en segundo lugar), nunca cero — prueba de concurrencia real, no solo de diseño (§17.4).
- `remove_account_member` sobre un `p_user_id` que no es miembro de `p_account_id`: `22023`, y `privileged_operations_audit` no gana ninguna fila nueva (verificado por conteo antes/después).
- Las pruebas de desincronización deliberada de owner (§11).

### 17.3 Ubicación exacta (cerrada — resuelve la contradicción G28, Corrección 10)

**Decisión**: se conserva una prueba separada para el sub-recurso `[userId]`, no plegada en la suite de `members/route.ts`. `src/app/api/account/members/[userId]/route.test.ts` es un archivo del manifiesto por derecho propio.

Pruebas TypeScript (Vitest):
- `src/lib/auth/active-account.test.ts`
- `src/lib/auth/entitlements.test.ts`
- `src/lib/auth/account.test.ts` (existente, actualizado)
- `src/app/api/account/active/route.test.ts` (cubre los contratos exactos de §10.2/§10.3)
- `src/app/api/account/members/route.test.ts`
- `src/app/api/account/members/[userId]/route.test.ts` (separado — no plegado)
- `src/app/api/account/transfer-ownership/route.test.ts`
- `src/app/api/invitations/[token]/redeem/route.test.ts`

Pruebas SQL (`supabase/tests/*.sql`, ejecutadas automáticamente en CI — §17.4, §19):
- `supabase/tests/account_memberships_rls.sql`
- `supabase/tests/owner_invariant.sql`
- `supabase/tests/entitlements_rls.sql`
- `supabase/tests/legacy_rpc_compatibility.sql` — ahora incluye explícitamente las pruebas de resolución de sobrecarga de §17.2.

Prueba de concurrencia (nueva — Corrección 4, no expresable como SQL declarativo puro):
- `supabase/tests/concurrency_serialization.sh` — orquesta dos procesos `psql` concurrentes vía `bash` (uno mantiene un `pg_advisory_xact_lock`/bloqueo de fila abierto con `pg_sleep`, el otro intenta la operación equivalente y se mide que espera hasta que el primero libera) para demostrar que `remove_account_member` serializa sobre el mismo `p_user_id`. Se documenta como script, no como `.sql`, precisamente porque la concurrencia real no puede expresarse de forma determinista dentro de una sola conexión `psql`.

### 17.4 Ejecución en CI (nueva — cierra G27, ver §19)

Cada archivo `supabase/tests/*.sql` se estructura como `BEGIN; DO $$ ... RAISE EXCEPTION en cualquier aserción fallida ... $$; ROLLBACK;` — transaccional, determinista, sin dejar datos persistentes (ni siquiera en el caso de éxito). Se ejecuta vía `psql` (no `supabase db query --local --file`, que solo admite una sentencia de nivel superior por archivo — restricción física confirmada en §2.12/revisión 2 — y por tanto no puede ejecutar `BEGIN`/`DO`/`ROLLBACK` como comandos separados) contra la instancia local que `supabase db start` ya expone en `postgresql://postgres:postgres@127.0.0.1:54322/postgres` (puerto por defecto documentado del CLI de Supabase). `supabase/tests/concurrency_serialization.sh` se invoca como paso de shell independiente, no dentro del bucle `for f in supabase/tests/*.sql`. Ninguno de los archivos usa secretos — la contraseña local `postgres` es la credencial de desarrollo fija que el propio CLI genera para la instancia efímera del runner, sin relación con ningún entorno real.

---

## 18. Validación local Supabase — ampliado

Igual que la revisión 2 (§18, pasos 1-9), con el paso 4-7 ahora ejecutados vía `psql` en vez de `supabase db query --local --file` (§17.4), y un paso adicional `psql`/`bash supabase/tests/concurrency_serialization.sh` antes de `npm test`.

---

## 19. Validación CI (rediseñado — cierra G27, Corrección 9)

`.github/workflows/migrations.yml` se modifica (no solo se lee) para añadir, después de `Verify the resulting schema` y antes de `Check generated types are up to date`, dos pasos nuevos:

```yaml
      - name: Run RLS / invariant / entitlements / compatibility test suite
        run: |
          for f in supabase/tests/*.sql; do
            echo "Running $f"
            psql -h 127.0.0.1 -p 54322 -U postgres -d postgres -v ON_ERROR_STOP=1 -f "$f"
          done
        env:
          PGPASSWORD: postgres

      - name: Run concurrency serialization test
        run: bash supabase/tests/concurrency_serialization.sh
        env:
          PGPASSWORD: postgres
```

Estos pasos corren **después** del reset (`supabase db reset --local --no-seed`) y de `verify-schema.sql`, y **antes** de la comparación de tipos generados — coherente con que cada archivo hace `ROLLBACK` y no deja rastro de esquema ni de datos que pudiera afectar `supabase gen types --local` (que de todos modos solo refleja esquema, nunca datos, pero la disciplina de limpieza se mantiene igual por higiene, tal como exige la Corrección 9). Si `psql` no está preinstalado en la imagen `ubuntu-latest` vigente al momento de implementar Fase 2B (verificación pendiente, documentada en §2.13 y en §22), se añade `sudo apt-get update && sudo apt-get install -y postgresql-client` como paso previo. El resto de `migrations.yml` (disparadores, versión fijada del CLI, pasos existentes) no cambia. `ci.yml` no requiere cambios — sin cambios respecto de la revisión 2.

---

## 20. Rollback — sin cambios de fondo respecto de la revisión 2

Con una precisión: revertir las funciones nuevas (`set_member_role(UUID,UUID,account_role_enum,UUID)`, etc.) requiere un `DROP FUNCTION` explícito con la firma completa con tipos, no solo restaurar el cuerpo — porque, a diferencia de los wrappers heredados (que siempre existieron con esa firma y solo cambian de cuerpo), las funciones nuevas no existían antes de `042`; un rollback de emergencia que solo quisiera restaurar el comportamiento pre-Fase-2B de los wrappers heredados sin eliminar las funciones nuevas dejaría estas últimas huérfanas pero inofensivas (nadie las invoca si las rutas de aplicación también se revierten).

---

## 21. Riesgos (ampliado)

Los nueve riesgos de la revisión 2 permanecen, más:

10. **Riesgo latente pre-existente, no introducido por Fase 2B**: `profiles.account_id ON DELETE CASCADE` desde `accounts` (§2.13) — documentado como restricción de diseño obligatoria para cualquier fase futura que construya una función real de eliminación de cuenta (que hoy no existe).
11. Confiar en `psql` preinstalado en `ubuntu-latest` sin verificación explícita en el momento de implementar §19 — mitigado documentando el paso de instalación condicional.
12. Un futuro desarrollador que añada un quinto parámetro a cualquiera de las cuatro RPCs sin releer §7.2 podría reintroducir una sobrecarga ambigua para PostgREST — mitigado por dejar el razonamiento de resolución de ambigüedad explícito en el propio código SQL (comentarios) y en este documento, no solo en la cabeza de quien lo escribió.
13. El advisory lock de `remove_account_member` (`hashtextextended`) tiene una probabilidad de colisión no nula (aunque criptográficamente irrelevante para este volumen) entre dos `user_id` distintos — aceptado como riesgo estándar de cualquier esquema de advisory lock basado en hash, documentado, no bloqueante.

---

## 22. Decisiones pendientes reales (ampliado)

Las cinco de la revisión 2 permanecen, más:

6. Si `psql` no viene preinstalado en la imagen `ubuntu-latest` vigente al implementar Fase 2B, decidir entre instalarlo como paso explícito o fijar una imagen de runner distinta — verificación operativa pendiente, no bloquea el diseño.
7. Si en el futuro aparece un caso de uso real para overrides cuantitativos a nivel de membresía individual (paralelo a `membership_feature_overrides` pero para límites), se diseñará entonces — no se anticipa en Fase 2B sin un consumidor confirmado.
8. Si y cuándo se construye una función real de eliminación de cuenta, debe leer primero el riesgo de `ON DELETE CASCADE` documentado en §2.13/§21 antes de diseñarse.

---

## 23. Criterios de aceptación de Fase 2B (ampliado)

Los 13 de la revisión 2 permanecen, más:

14. Las cuatro RPCs heredadas conservan exactamente su firma física original (2/1/1/1 argumentos); las cuatro funciones nuevas existen con firma extendida (4/3/3/2 argumentos); ninguna invocación desde ningún consumidor existente produce un error de ambigüedad de PostgREST (`PGRST203` o equivalente) — probado explícitamente (§17.2).
15. `is_account_member` reconoce los cuatro roles (`owner`/`admin`/`agent`/`viewer`) con el mismo ranking que `src/lib/auth/roles.ts`.
16. Toda función `SECURITY DEFINER` nueva o redefinida usa `SET search_path = ''` con referencias completamente calificadas — verificado por lectura de cada cuerpo, no solo declarado.
17. `remove_account_member`, `transfer_account_ownership` y `set_member_role` bloquean explícitamente la(s) fila(s) relevante(s) antes de leer/mutar; la prueba de concurrencia de §17.4 pasa en CI, no solo localmente.
18. `remove_account_member` con un `p_user_id` que no es miembro de la cuenta no escribe ninguna fila de auditoría.
19. `redeem_invitation` ya no ejecuta ningún `DELETE FROM accounts`; conserva el bloqueo `FOR UPDATE`, la comprobación de expiración/aceptación/ya-miembro y los mismos SQLSTATEs consumidos por la ruta.
20. `has_membership_feature` deniega (no filtra) el acceso a overrides de un `p_user_id` distinto del llamante salvo para admin+ de la misma cuenta.
21. `get_account_limit`/`getEffectiveLimit` fail-closed a `0`, nunca a "ilimitado", cuando no hay límite configurado.
22. `getCurrentAccount()` no invoca `cookies().set()` bajo ninguna circunstancia; `GET`/`POST /api/account/active` cumplen exactamente los contratos JSON de §10.2/§10.3.
23. Las cuatro pruebas SQL y la prueba de concurrencia se ejecutan automáticamente en `.github/workflows/migrations.yml` y bloquean el merge si fallan.
24. `src/app/api/account/route.ts` no cambia de comportamiento observable — verificado, no solo declarado (§2.13).
25. El manifiesto de §24 no contiene ninguna cifra contradictoria entre secciones.

---

## 24. Manifiesto de archivos cerrado para implementación (recalculado — Corrección 10, Corrección 12)

Sin "si existe", sin "a confirmar", sin "o equivalente", sin conteos condicionales.

**Migraciones nuevas (3)**
1. `supabase/migrations/040_account_memberships.sql`
2. `supabase/migrations/041_entitlements_platform_audit.sql`
3. `supabase/migrations/042_membership_rpcs.sql`

**Código nuevo (3)**
4. `src/lib/auth/active-account.ts`
5. `src/app/api/account/active/route.ts`
6. `src/lib/auth/entitlements.ts`

**Código modificado (8)**
7. `src/lib/auth/account.ts`
8. `src/hooks/use-auth.tsx`
9. `src/app/api/account/members/route.ts`
10. `src/app/api/account/members/[userId]/route.ts`
11. `src/app/api/account/transfer-ownership/route.ts`
12. `src/app/api/invitations/[token]/redeem/route.ts`
13. `src/app/join/[token]/page.tsx`
14. `src/lib/auth/account.test.ts`

**Regenerado, no editado a mano (1)**
15. `src/types/database.generated.ts`

**Pruebas TypeScript nuevas (7)**
16. `src/lib/auth/active-account.test.ts`
17. `src/lib/auth/entitlements.test.ts`
18. `src/app/api/account/active/route.test.ts`
19. `src/app/api/account/transfer-ownership/route.test.ts`
20. `src/app/api/invitations/[token]/redeem/route.test.ts`
21. `src/app/api/account/members/route.test.ts`
22. `src/app/api/account/members/[userId]/route.test.ts` (separado — resuelve G28)

**Pruebas SQL nuevas (4)**
23. `supabase/tests/account_memberships_rls.sql`
24. `supabase/tests/owner_invariant.sql`
25. `supabase/tests/entitlements_rls.sql`
26. `supabase/tests/legacy_rpc_compatibility.sql`

**Prueba de concurrencia nueva (1)**
27. `supabase/tests/concurrency_serialization.sh`

**CI modificado (2)**
28. `supabase/ci/verify-schema.sql`
29. `.github/workflows/migrations.yml`

**Reporte nuevo (1)**
30. `docs/sin-limite-agent/implementation/PHASE_2_REPORT.md`

**Total: 30 artefactos exactos.** (3+3+8+1+7+4+1+2+1 = 30.) `src/app/api/account/route.ts` **no** está en esta lista — inspeccionado físicamente en esta revisión (§2.13), confirmado sin cambio de comportamiento, deliberadamente excluido, no omitido por descuido. Ningún archivo relacionado con eliminación de cuenta aparece en el manifiesto porque esa funcionalidad no existe hoy y Fase 2B no la construye (§2.13, decisión de alcance explícita, no un vacío). Ningún otro archivo de `src/` o `supabase/` se toca; la lista de "sin cambios" explícitos de la revisión 2 (`conversations`, `messages`, `ai_configs`, motores de IA, canales, CRM, agenda, catálogo, automatizaciones, `src/lib/whatsapp/`, `src/lib/ai/`, `src/lib/flows/`, `src/lib/automations/`, las tres rutas ya adecuadas de `account/invitations*`, y ahora también `src/app/api/account/route.ts`) permanece vigente.

---

## 25. Orden de ejecución incremental (actualizado)

1. Escribir y aplicar `040_account_memberships.sql` (incluye `is_account_member` de cuatro ramas y los triggers endurecidos); verificar backfill y ausencia de `idx_accounts_one_per_owner`.
2. Escribir `supabase/tests/account_memberships_rls.sql` y `supabase/tests/owner_invariant.sql` (con las pruebas de desincronización de §11); ejecutarlos vía `psql` con `BEGIN`/`ROLLBACK`.
3. Escribir y aplicar `041_entitlements_platform_audit.sql` (incluye `account_limit_overrides`/`get_account_limit`); escribir y ejecutar `supabase/tests/entitlements_rls.sql` (incluye la prueba negativa de `has_membership_feature`, G25).
4. Escribir y aplicar `042_membership_rpcs.sql` (las cuatro RPCs heredadas + las cuatro nuevas, con bloqueos explícitos y `request_id`); escribir y ejecutar `supabase/tests/legacy_rpc_compatibility.sql` (incluye las pruebas de resolución de sobrecarga de §17.2); volver a ejecutar `owner_invariant.sql`.
5. Escribir `supabase/tests/concurrency_serialization.sh` y ejecutarlo contra el estado resultante de los pasos 1-4.
6. Reescribir `src/lib/auth/account.ts` (`getCurrentAccount` de solo lectura, sin mutación de cookies) y actualizar `src/lib/auth/account.test.ts`.
7. Añadir `src/lib/auth/active-account.ts` + su prueba; añadir `src/app/api/account/active/route.ts` (`GET`+`POST` con los contratos exactos de §10.2/§10.3) + su prueba.
8. Añadir `src/lib/auth/entitlements.ts` (incluye `getEffectiveLimit`/`requireLimit`) + su prueba.
9. Actualizar `src/hooks/use-auth.tsx` para llamar `GET /api/account/active` en la inicialización.
10. Actualizar `src/app/api/account/members/route.ts`, `src/app/api/account/members/[userId]/route.ts`, `src/app/api/account/transfer-ownership/route.ts` para invocar las firmas **nuevas** de las RPCs con `p_account_id`/`p_request_id` explícitos (leído de `x-request-id`); añadir/actualizar sus pruebas, incluyendo la prueba separada de `[userId]/route.test.ts`.
11. Actualizar `src/app/api/invitations/[token]/redeem/route.ts` para invocar la firma nueva de `redeem_invitation` con `p_request_id`; añadir su prueba.
12. Actualizar `src/app/join/[token]/page.tsx` (copy de "moves"/"cleaned up" y el modal de conflicto).
13. Regenerar `src/types/database.generated.ts`; ejecutar `npm run lint && npm run typecheck && npm test && npm run build`.
14. Extender `supabase/ci/verify-schema.sql` (dentro del único bloque `DO $$ ... $$`) con las aserciones de la revisión 2 más `account_limit_overrides`.
15. Modificar `.github/workflows/migrations.yml` para añadir los dos pasos de §19; verificar en el propio runner si `psql` está preinstalado y añadir el paso de instalación condicional si no lo está.
16. Ejecutar la batería completa de §17 localmente y en un `workflow_dispatch` de prueba de `migrations.yml`; documentar resultados y las decisiones pendientes de §22 (incluida la verificación de `psql`) en `docs/sin-limite-agent/implementation/PHASE_2_REPORT.md`.
17. Marcar el gate de Fase 2B como `PASS` o `BLOCKED` y detenerse.

---

## Validación final de esta sesión (Fase 2A — revisión 3)

`docs/sin-limite-agent/implementation/PHASE_2_PLAN.md` es el único archivo modificado. Ningún otro archivo de `src/`, `supabase/`, workflows o `package.json` fue tocado durante esta inspección — las lecturas realizadas (`018_account_member_rpcs.sql`, `019_invitation_rpcs.sql`, `src/app/api/account/route.ts`, `src/types/database.generated.ts`, `src/lib/auth/account.ts`, `src/lib/auth/roles.ts`, `src/lib/supabase/server.ts`, `package.json`, `.github/workflows/migrations.yml`, `017_account_sharing.sql`) fueron todas de solo lectura. No se ejecutó `git add`, `commit`, `push`, Docker, Supabase local ni ninguna migración.

```
git status --short   → ?? docs/sin-limite-agent/implementation/PHASE_2_PLAN.md
```

PHASE 2A SECURITY/EXECUTION CORRECTION GATE: PASS
