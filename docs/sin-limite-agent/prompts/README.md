# Prompts para Claude Code

## Uso

1. Copia esta carpeta completa en `docs/sin-limite-agent/` dentro de tu fork WACRM.
2. Conserva el `CLAUDE.md`, `AGENTS.md` y `docs/` originales.
3. Aplica el parche incluido para que el `CLAUDE.md` raíz importe `CLAUDE_PRODUCT.md`.
4. Abre Claude Code en la raíz del repositorio.
5. Ejecuta `00_MASTER_PROMPT.md` una sola vez para establecer el contrato de trabajo.
6. Ejecuta los prompts `01` a `11` en orden.
7. Revisa el informe y el gate de cada fase antes de autorizar la siguiente.

No pegues todos los prompts juntos. El sistema contiene migraciones, seguridad multiempresa, canales externos y trabajos asíncronos; debe construirse y verificarse por incrementos.

## Variables que debes completar

- Rutas o paquetes reales del fork WACRM.
- Proveedores de IA aprobados y claves disponibles por ambiente.
- Proyecto Supabase de desarrollo/staging/producción.
- Credenciales sandbox de Meta y otros canales.
- Región, moneda, zona horaria y política de retención iniciales.

Claude Code no debe pedir secretos en el chat ni escribirlos en archivos versionados.
