# Módulos, planes, cuotas y superadministración

## 1. Jerarquía de entitlements

1. Plan define disponibilidad y máximos.
2. Superadmin puede autorizar override de empresa.
3. Empresa asigna permisos a roles y usuarios.
4. Agente y canal restringen capacidades operativas.

La regla efectiva nunca puede exceder el máximo autorizado por plataforma salvo override explícito y auditado.

## 2. Features sugeridas

- `channel.whatsapp`
- `channel.webchat`
- `channel.instagram`
- `channel.facebook`
- `ai.multimodal.audio`
- `ai.multimodal.vision`
- `ai.subagents`
- `knowledge.rag`
- `knowledge.structured_datasets`
- `crm`
- `scheduling`
- `catalog.multimedia`
- `automation`
- `integration.custom_api`
- `social.publisher`
- `inbox.human_handoff`
- `inbox.supervision`
- `analytics.advanced`

## 3. Cuotas

- Usuarios.
- Agentes y subagentes.
- Cuentas de canal.
- Mensajes.
- Tokens y costo de IA.
- Minutos de audio.
- Imágenes procesadas.
- Documentos, chunks y almacenamiento.
- Automatizaciones.
- Llamadas de integraciones.

Aplicar cuota en backend antes de reservar recursos y registrar consumo con idempotencia.

## 4. Superadmin

- Organizaciones y estado.
- Plan, ciclo y cuotas.
- Módulos efectivos.
- Consumo y costo.
- Salud de canales, workers e integraciones.
- Modelos disponibles y precios internos.
- Auditoría y alertas de seguridad.
- Sesiones de soporte auditadas.

El superadmin no debe tener una consulta global sin contexto. Todas las operaciones indican tenant objetivo y motivo.

## 5. Gestión por empresa

El administrador ve únicamente:

- Plan y consumo de su empresa.
- Features habilitadas.
- Usuarios, roles, agentes y canales dentro de límites.
- Solicitud de upgrade cuando exceda cuota.

## 6. Aplicación frontend/backend

- Frontend oculta o bloquea controles con explicación.
- Backend vuelve a evaluar entitlement y permiso.
- Jobs asíncronos reservan cuota antes de procesar.
- Consumo se reconcilia con eventos de proveedores.
- Un downgrade no borra datos; deshabilita creación/uso según política.
