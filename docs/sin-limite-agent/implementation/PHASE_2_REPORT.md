# Fase 2B — Auth, multiempresa, entitlements, superadmin, auditoría y RLS

Estado: **BLOCKED antes de escribir ningún artefacto de implementación.** Ningún archivo de `src/` ni `supabase/` fue creado ni modificado. El único archivo nuevo de esta sesión es este mismo informe.

## 1. Rama y estado inicial

- Rama: `phase/02-auth-rls-entitlements` (confirmada con `git branch --show-current`).
- `HEAD` al iniciar: `5b84ea5` ("docs: define phase 2 auth RLS and entitlements plan"), 1 commit por delante de `origin/product/sin-limite-agent` (`26166c8`).
- `git status --short` al iniciar: limpio.
- `git diff --check` al iniciar: limpio (sin salida).
- Ninguna de estas condiciones cambió durante la sesión: no se ejecutó `git add`/`commit`/`push`/`merge`/`pull`, no se conectó Supabase remoto, no se ejecutó `supabase start`/`db reset` ni ningún comando Docker más allá de la inspección de solo lectura descrita en §3.

## 2. Lectura obligatoria completada

Se leyó, en el orden exigido, la totalidad de: `AGENTS.md`, `CLAUDE.md`, `docs/sin-limite-agent/CLAUDE_PRODUCT.md`, `00_START_HERE.md`, `00A_WACRM_BASELINE.md`, `03_SUPABASE_DATA_MODEL.md`, `04_SECURITY_MULTI_TENANCY_RLS.md`, `09_FEATURES_PLANS_SUPERADMIN.md`, `10_API_EVENTS_INTEGRATIONS.md`, `13_ROADMAP_ACCEPTANCE.md`, `14_DECISIONS.md` (incluida ADR-014 completa), `implementation/CURRENT_STATE.md`, `implementation/PHASE_0_AUDIT.md` (451 líneas, íntegro), `implementation/PHASE_1_REPORT.md` (íntegro), `implementation/PHASE_2_PLAN.md` (1112 líneas, íntegro, releído desde disco en esta sesión — no solo recordado), `prompts/03_AUTH_RLS_ENTITLEMENTS.md`. También se releyeron `.github/workflows/ci.yml`, `.github/workflows/migrations.yml`, `src/middleware.ts`, `src/middleware.test.ts`, `supabase/config.toml`, y las tres migraciones fundacionales `017_account_sharing.sql`, `018_account_member_rpcs.sql`, `019_invitation_rpcs.sql` completas, para verificar el plan contra el estado físico antes de escribir la primera línea de implementación.

## 3. Snapshot Docker/Nexus Vision (solo lectura, protocolo de seguridad)

Capturado antes de cualquier operación Supabase/Docker: contenedores `nexus-postgres`, `nexus-nginx`, `nexus-redis`, `nexus-qdrant`, `nexus-minio` (todos `Exited`, proyecto `nexus-vision`), más dos contenedores no relacionados (`brave_shirley`, `blissful_perlman`, imagen `dockurr/windows`) que tampoco pertenecen a `supabase_*_wacrm`. Volúmenes con ambas variantes de nombre `nexus-vision_*` y `nexusvision_*`, más un volumen de terceros `supabase_edge_runtime_tenderos-core-foundation` — ninguno de estos está autorizado para gestión, solo lo que lleve etiqueta `supabase_*_wacrm`. Red `nexus-network` identificada como intocable. Como la implementación no llegó a iniciar Supabase local (bloqueada en la etapa de lectura del plan, ver §4), no hubo ninguna operación Docker posterior que comparar contra este snapshot — permanece idéntico por construcción, ya que no se ejecutó ningún comando Docker mutante durante la sesión.

## 4. Motivo del bloqueo

`docs/sin-limite-agent/implementation/PHASE_2_PLAN.md` revisión 3 —el contrato operativo aprobado que esta ejecución debía implementar "exactamente"— **no es un documento autocontenido**. Es, por diseño explícito de su propio encabezado, un conjunto de correcciones ("doce áreas señaladas explícitamente") superpuesto a una "revisión 2" que el propio texto de la revisión 3 referencia constantemente como fuente de la definición física completa ("§6.1–6.7 — heredado de la revisión 2 sin cambios de esquema", "§8 — sin cambios de fondo respecto de la revisión 2", "§9.1–9.6 sin cambios", "§12 sin cambios de fondo en el diseño booleano", "§13 sin cambios", "§20 sin cambios de fondo") **sin volver a incluir el texto de esa revisión 2 en ningún lugar del archivo, ni de ningún otro archivo del repositorio.**

`git log` y `git status` confirman que `PHASE_2_PLAN.md` es el único archivo de planificación de Fase 2 que existe físicamente en el repositorio — no hay una `PHASE_2_PLAN_v2.md` ni ningún commit anterior que contenga una "revisión 2" recuperable con `git show`. El contenido de esa revisión 2 solo existió, en algún momento, en el contexto conversacional de la sesión que la redactó; no fue nunca persistido a disco como artefacto propio, y el resumen de continuidad de esta sesión tampoco preserva su texto SQL literal — solo la narrativa de qué se corrigió sobre ella.

Esto deja **sin definición física verificable, dentro del propio plan aprobado**, exactamente los siguientes elementos que el manifiesto cerrado de §24 exige implementar "sin condicional, sin conteo condicional":

1. **`CREATE TABLE account_memberships` completa.** ADR-014 (`14_DECISIONS.md`, lectura obligatoria) fija su alcance de Fase 2 como `account_memberships(id, account_id, user_id, role, created_at)` con `UNIQUE(account_id, user_id)` — cinco columnas. Pero el cuerpo SQL de `set_member_role`/`transfer_account_ownership` en §7.2 de la revisión 3 (texto literal, no interpretado) ejecuta `UPDATE public.account_memberships SET role = ..., updated_at = NOW()` — una columna `updated_at` que **no aparece en ADR-014** y que la revisión 3 nunca declara explícitamente en ninguna sentencia `CREATE TABLE` o `ALTER TABLE ADD COLUMN`. No puedo determinar, a partir del texto aprobado, si `updated_at` debe añadirse a la definición de tabla (y con qué tipo, default y trigger, si alguno) o si su presencia en el cuerpo de la función es un residuo de la revisión 2 que la revisión 3 olvidó reconciliar con ADR-014.
2. **El índice parcial `idx_account_memberships_one_owner`**, referenciado por nombre en §11 como la garantía "como máximo un owner por cuenta", pero cuya sentencia `CREATE UNIQUE INDEX ... WHERE role = 'owner'` exacta (columnas, si es parcial por `account_id` únicamente como el texto de §11 punto (d) da a entender) no está escrita en ningún lugar de la revisión 3.
3. **Las sentencias `CREATE TRIGGER`** que adjuntan `enforce_membership_privilege_columns`/`enforce_accounts_owner_column` (cuerpos sí dados literalmente en §7.0) a sus tablas — nombre de trigger, `BEFORE`/`AFTER`, `INSERT OR UPDATE OR DELETE`, no están escritos; el texto solo dice "el `DROP TRIGGER IF EXISTS ... CREATE TRIGGER ...` de la revisión 2 permanece sin cambios".
4. **Las seis tablas booleanas de entitlements** (`features`, `plans`, `plan_features`, `account_plan`, `account_feature_overrides`, `membership_feature_overrides`) y `platform_admins`/`privileged_operations_audit`: solo son reconstruibles *parcialmente* por inferencia desde su uso dentro de los cuerpos de función de §7.5 (p. ej. `account_feature_overrides(account_id, feature_key, enabled)`, `plans(id, limits)`) — sin PKs, FKs, `NOT NULL`, `ON DELETE`, ni índices declarados explícitamente en la revisión 3.
5. **La matriz RLS completa §8/§8.1/§8.2** (políticas por tabla y operación, casos negativos obligatorios) para todas las tablas anteriores — la revisión 3 solo añade una fila (`account_limit_overrides`) y remite el resto a "sin cambios respecto de la revisión 2", que no existe como texto legible.
6. **El backfill exacto** de `account_memberships` desde `profiles.account_id` (paso 1 del orden de ejecución, §25) — su lógica se menciona en prosa ("compatible backfill") pero el `INSERT INTO account_memberships SELECT ...` literal no está en la revisión 3.

Reconstruir estos seis puntos por inferencia razonable es exactamente el tipo de decisión estructural que `CLAUDE_PRODUCT.md` prohíbe tomar de forma improvisada ("No implementar... cambios estructurales improvisados fuera del plan"; "Antes de crear una tabla... demostrar que no existe una implementación reutilizable"), y es precisamente el escenario que la instrucción de esta fase anticipó de forma explícita: *"Si existe cualquier contradicción entre el plan aprobado y el repositorio físico, detente antes de improvisar."* Aunque la contradicción aquí es entre dos partes del propio plan aprobado (la revisión 3 y ADR-014) y entre el plan y su propia completitud declarada ("manifiesto cerrado... sin condicional"), el principio es el mismo: implementar un esquema de base de datos y una matriz RLS completa de multi-tenencia a partir de columnas inferidas por el uso, sin la definición DDL explícita y aprobada, arriesgaría exactamente lo que la Fase 2A revisión 3 pasó doce correcciones tratando de prevenir (sobrecargas ambiguas, columnas faltantes, políticas RLS incompletas) — no es una decisión que deba tomar unilateralmente en la etapa de implementación.

## 5. Qué sí quedó verificado como implementable sin ambigüedad

Para que la reconciliación sea lo más acotada posible, se deja registrado explícitamente que las siguientes partes del manifiesto **sí** tienen texto SQL completo y sin ambigüedad en la revisión 3, y no requieren reconciliación:

- Las firmas físicas heredadas exactas de las cuatro RPCs (`set_member_role(UUID, account_role_enum)`, `remove_account_member(UUID)`, `transfer_account_ownership(UUID)`, `redeem_invitation(TEXT)`) y sus cuatro funciones nuevas de firma extendida — cuerpo completo, `REVOKE`/`GRANT` con tipos, en §7.2.
- `is_account_member` redefinida (§7.1), cuerpo completo.
- `has_account_feature`, `has_membership_feature`, `get_account_limit` (§7.5), cuerpo completo.
- `account_limit_overrides` (§6.8), `CREATE TABLE` completa.
- Los dos cuerpos de trigger `enforce_membership_privilege_columns`/`enforce_accounts_owner_column` (§7.0) — falta únicamente el `CREATE TRIGGER` que los adjunta (punto 3 de §4 arriba).
- El diseño completo de cuenta activa sin cookies (`getCurrentAccount()`, `GET`/`POST /api/account/active`) con contratos JSON exactos (§10).
- El paso de CI a añadir a `migrations.yml` (§19), literal.
- El manifiesto de 30 artefactos (§24) y el orden de ejecución (§25).

## 6. Reconciliación propuesta (la más conservadora disponible)

No se aplicó ninguna de estas opciones — se documentan para que el usuario decida:

**Opción A (recomendada):** producir una revisión 4 de `PHASE_2_PLAN.md` que sea verdaderamente autocontenida — inline explícito de los seis puntos de §4 (con `updated_at` en `account_memberships` reconciliado explícitamente contra ADR-014, ya sea justificando su adición con un ADR-015 corto o eliminándolo de los cuerpos de función), antes de reanudar la implementación de Fase 2B.

**Opción B:** el usuario confirma, para cada uno de los seis puntos de §4, la decisión exacta (p. ej. "sí, añade `updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()` a `account_memberships`; el índice parcial es `CREATE UNIQUE INDEX ... ON account_memberships(account_id) WHERE role = 'owner'`; ...") en el propio hilo, y autoriza expresamente que esa confirmación se trate como parte del contrato aprobado para esta ejecución.

**Opción C:** el usuario indica que la "revisión 2" completa existe en algún artefacto no revisado por esta sesión (otro documento, otra rama, un mensaje anterior) y señala dónde leerla.

## 7. Estado final

- Ningún archivo de `src/`, `supabase/`, `.github/`, `package.json`/`package-lock.json` fue creado, modificado o eliminado.
- No se ejecutó `supabase start`, `db reset`, `db push`, `migration repair`, ni ningún comando Docker mutante.
- No se creó ningún archivo `.env`.
- No se ejecutó `git add`/`commit`/`push`/`merge`/`pull`.
- No se inició la Fase 3.
- `git status --short` al finalizar: `?? docs/sin-limite-agent/implementation/PHASE_2_REPORT.md` (este informe, único archivo nuevo).
- `git diff --check` al finalizar: limpio.
- Snapshot Docker/Nexus Vision final: idéntico al inicial (§3) — no se ejecutó ninguna operación Docker mutante en toda la sesión.
- `package-lock.json`: sin cambios (no se ejecutó ningún comando de npm que pudiera tocarlo).

## 8. Siguiente paso sugerido

Responder con la opción (A, B o C) de §6, o instrucciones equivalentes, para que la implementación de Fase 2B pueda reanudarse desde el paso 1 de `PHASE_2_PLAN.md` §25 sobre una base física completamente definida.

PHASE 2B AUTH/RLS IMPLEMENTATION GATE: BLOCKED
