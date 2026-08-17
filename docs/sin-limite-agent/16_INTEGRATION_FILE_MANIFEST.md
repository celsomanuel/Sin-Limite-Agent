# Manifiesto de integración de archivos

## Archivos que se agregan ahora

Todo el contenido de este directorio se añade bajo:

```text
docs/sin-limite-agent/
```

Incluye especificaciones `00` a `16`, prompts, referencia visual y futuras evidencias de implementación.

## Único archivo raíz que se modifica ahora

`CLAUDE.md` conserva su línea original:

```text
@AGENTS.md
```

Y añade una segunda línea:

```text
@docs/sin-limite-agent/CLAUDE_PRODUCT.md
```

No se modifica `AGENTS.md`: su advertencia sobre Next.js 16 permanece vigente.

## Archivos que no deben reemplazarse

- `AGENTS.md`
- `LICENSE`
- `package.json` y `package-lock.json`
- `next.config.ts`
- `tsconfig.json`
- configuración de Tailwind/PostCSS
- archivos `.env*`
- migraciones existentes en `supabase/migrations/`
- documentación original en `docs/`

## Archivos que probablemente se modificarán después de la auditoría

Las rutas exactas deben salir de `PHASE_0_AUDIT.md`; no se adivinan. Por categoría:

| Área | Cambios esperados |
|---|---|
| Identidad del producto | Metadatos, textos, logo, favicon y navegación |
| UI | Tokens, layout, sidebar, dashboard, inbox, agentes y configuración |
| Supabase | Nuevas migraciones hacia adelante, RLS, RPC y Storage policies |
| Conversaciones | Propiedad exclusiva, snapshots de autor, supervisión y SLA |
| IA | Configuración de modelos, prompts, herramientas, RAG y multimodal |
| Negocio | Agenda, catálogo, seguimientos, verticales y pagos |
| Canales | Widget, redes sociales y adaptadores adicionales |
| Plataforma | Features, planes, cuotas, superadmin y auditoría |
| Calidad | Pruebas, fixtures, observabilidad, CI y runbooks |

## Regla para parches de código

No aplicar un parche productivo basado solo en el repositorio público. Claude Code debe generarlo contra el commit y estado reales del fork local, mostrar primero los archivos afectados y limitarlo a una fase. Cada parche debe pasar `npm run lint`, `npm run typecheck`, `npm test` y `npm run build` cuando apliquen.
