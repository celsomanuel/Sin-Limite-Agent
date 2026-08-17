# Requisitos de producto

## 1. Visión

Sin Límite Agent convierte conversaciones provenientes de WhatsApp, widget web y redes autorizadas en atención, reservas, ventas, oportunidades y seguimientos medibles. Una empresa configura sus agentes, conocimiento, horarios, catálogos, reglas de transferencia, empleados, departamentos, canales e integraciones desde un panel único.

## 2. Actores

### Superadministrador de plataforma

- Administra organizaciones, planes, cuotas, módulos, conectores y salud global.
- No puede acceder silenciosamente a datos de clientes; todo soporte debe ser explícito y auditado.

### Administrador de empresa

- Configura negocio, canales, agentes, conocimiento, agenda, catálogo, automatizaciones y equipo.
- Administra roles y permisos dentro de su tenant.

### Supervisor

- Observa todas las conversaciones autorizadas de su empresa.
- Visualiza propietario, departamento, prioridad, canal, SLA y carga de empleados.
- Reasigna conversaciones y libera bloqueos con motivo obligatorio.
- No responde simultáneamente sin tomar propiedad.

### Empleado

- Atiende exclusivamente las conversaciones que posee o que toma de una cola autorizada.
- Puede transferir, agregar notas internas, resolver y devolver el control a la IA.

### Agente de IA

- Atiende según prompt versionado, herramientas, canales y conocimiento asignados.
- Nunca ejecuta una herramienta fuera de su lista permitida.
- Transfiere según reglas, confianza, intención y riesgo.

### Cliente final

- Interactúa por el canal elegido y conserva continuidad contextual permitida.

## 3. Módulos funcionales

1. Inicio y métricas operativas.
2. Bandeja omnicanal.
3. Supervisión y reasignación.
4. CRM y pipeline.
5. Agenda, disponibilidad y reservas.
6. Catálogo multimedia y disponibilidad.
7. Agentes de IA y orquestación.
8. Base de conocimiento y RAG.
9. Automatizaciones y seguimientos.
10. Canales, widget y redes sociales.
11. Integraciones y herramientas.
12. Contenido y campañas sociales.
13. Analítica.
14. Equipo, departamentos, roles y permisos.
15. Módulos, planes, cuotas y consumo.
16. Configuración de empresa.
17. Superadministración.

## 4. Requisitos de conversación

- Identidad estable por tenant, canal, cuenta del canal y contacto externo.
- Idempotencia de webhooks y mensajes salientes.
- Historial ordenado por timestamp del proveedor y secuencia interna.
- Soporte para texto, imagen, audio, video, documento, ubicación, contacto y respuestas interactivas cuando el canal lo permita.
- Estado de entrega: pendiente, enviado, entregado, leído, fallido.
- Autor obligatorio: cliente, agente de IA, empleado o sistema.
- Para mensajes humanos: `sender_user_id`, `sender_display_name` y rol capturados en el momento del envío.
- Propiedad exclusiva durante atención humana.
- Notas internas visual y técnicamente separadas.

## 5. Requisitos de agentes

- Prompt del sistema por agente y versionado.
- Proveedor, modelo principal, modelo alternativo, temperatura, límites y presupuesto.
- Herramientas autorizadas por agente.
- Bases de conocimiento autorizadas con modo siempre, automático, manual o restringido.
- Canales autorizados.
- Pruebas en simulador antes de publicar una versión.
- Coordinador opcional con subagentes especializados.
- Máximo de delegaciones, tiempo y costo por ejecución.
- Traza de decisiones y herramientas sin almacenar razonamiento privado del modelo.

## 6. Requisitos multimodales

- Audio: descarga segura, análisis de tipo, antivirus, transcripción, idioma, intención y respuesta.
- Imagen: OCR, análisis visual, extracción estructurada y reglas de riesgo.
- Documentos: extracción, versiones, fragmentación, embeddings, indexación y eliminación completa.
- Excel/CSV grandes: almacenamiento estructurado más índice semántico; no convertir todo en texto sin modelo tabular.

## 7. Requisitos por vertical

No se crean forks separados. Se crean plantillas configurables:

- Clínica: tratamientos, profesionales, duración, restricciones y citas.
- Restaurante: menú, imágenes, ingredientes, mesas, capacidad y reservas.
- Inmobiliaria: propiedades, unidades, imágenes, disponibilidad, leads y visitas.
- Estética/barbería: servicios, profesionales y citas.
- Taller: vehículos, servicios, diagnósticos y seguimientos.
- Comercio: productos, inventario, pedidos, pagos y despacho.

## 8. Fuera del alcance inicial

- Marca blanca.
- Marketplace público de agentes.
- Modelos entrenados por cada cliente.
- Acceso directo del modelo a SQL o credenciales.
- Automatización no oficial de redes que infrinja términos de plataformas.
- Decisiones médicas, financieras o legales sin salvaguardas y aprobación humana.
