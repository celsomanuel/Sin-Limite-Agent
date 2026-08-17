# Prompt 06 — Agentes, RAG, audio e imágenes

```text
Ejecuta únicamente la Fase 5 según docs/sin-limite-agent/05_AI_AGENTS_RAG_MULTIMODAL.md.

Implementa configuración de agentes: proveedor/modelo principal, fallback, parámetros, prompt versionado, canales, conocimiento, herramientas, handoff, límites y evaluaciones. Usa una abstracción de proveedor para no acoplar el dominio a un solo modelo.

Construye RAG multiempresa con knowledge_bases, sources, source_versions, chunks, embeddings y asignaciones por agente. Los usuarios pueden cargar varios documentos, texto, URL y datos estructurados; pueden reemplazar, versionar, desactivar, reprocesar y eliminar. La recuperación filtra siempre tenant, agente/base y versión activa. Para datos tabulares grandes, perfila esquema y consulta de forma estructurada en lugar de insertar filas ciegamente como chunks.

Implementa audio: almacenamiento privado, transcripción, idioma, trazabilidad y respuesta. Implementa imágenes: validación, análisis visual, extracción segura y tool call solo con autorización. Conserva el original según retención.

Implementa coordinador/subagentes como herramientas explícitas con alcance, timeout, costo y protección contra ciclos. Añade simulador y evals de regresión. Prueba prompt injection, fuga entre tenants, fuentes reemplazadas, audio, imagen y herramienta denegada. Genera PHASE_5_REPORT.md y detente.
```
