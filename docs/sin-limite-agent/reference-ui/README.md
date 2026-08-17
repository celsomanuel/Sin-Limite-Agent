# Referencia visual de Sin Límite Agent

## Sí se utilizará el artifact

La referencia publicada está en:

`https://sin-limite-ia-crm.cm-delossanto.chatgpt.site`

Archivos incluidos:

- `page.reference.tsx`: estructura y estados interactivos del prototipo.
- `styles.reference.css`: tokens, layouts y estilos de referencia.

## Cómo se utiliza

1. Inventariar los componentes y rutas reales de WACRM.
2. Extraer del artifact identidad, navegación, jerarquía y estados.
3. Mapear cada pantalla a componentes existentes.
4. Reestilizar pantalla por pantalla sin romper sus flujos.
5. Crear componentes nuevos solo para funciones que WACRM no tenga.
6. Verificar responsive, accesibilidad y pruebas funcionales.

## Cómo no se utiliza

- No copiar `page.reference.tsx` como nueva página principal.
- No importar `styles.reference.css` globalmente sin reconciliar tokens.
- No reemplazar el `package.json` de WACRM.
- No mantener dos menús, dos inbox o dos configuraciones de agentes.
- No convertir datos del prototipo en mocks productivos.

El artifact es referencia visual y funcional; WACRM sigue siendo la base de código productiva.
