# Prompt 07 — CRM, agenda, catálogo y seguimiento

```text
Ejecuta únicamente la Fase 6 con docs/sin-limite-agent/07_BUSINESS_MODULES.md como contrato.

Implementa contactos, campos personalizados, oportunidades, pipelines, etapas, actividades, notas, etiquetas e historial. Añade agenda con recursos, servicios, horarios, excepciones, reservas, visitas, reuniones, zonas horarias, confirmación, cancelación, reprogramación y recordatorios. Evita doble reserva con restricciones o transacciones, no solo validación en UI.

Implementa catálogo genérico con tipos, atributos y múltiples medios ordenados. Debe servir variantes de restaurante, inmobiliaria, clínica y servicios sin duplicar el núcleo. Cuando el cliente pregunte por un plato o propiedad, el agente debe consultar el elemento exacto y enviar sus imágenes autorizadas por el mismo canal.

Añade motor de automatización/seguimiento: triggers, condiciones, acciones, espera, quiet hours, opt-out, idempotencia, límites y auditoría. Casos mínimos: lead sin respuesta, reserva próxima, oportunidad estancada y postventa.

Incluye E2E de reserva sin conflicto, visita inmobiliaria, foto de plato, foto de propiedad y seguimiento cancelado cuando el cliente responde. Genera PHASE_6_REPORT.md y termina PASS/BLOCKED.
```
