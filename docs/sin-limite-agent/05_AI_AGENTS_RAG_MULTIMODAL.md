# Agentes de IA, RAG y multimodalidad

## 1. Configuración por agente

Cada agente contiene:

- Nombre, descripción, rol y objetivo.
- Versión de prompt del sistema.
- Proveedor y modelo principal.
- Modelo alternativo.
- Temperatura, tokens, timeout y presupuesto.
- Guardrails y temas prohibidos.
- Herramientas permitidas.
- Bases de conocimiento permitidas.
- Canales permitidos.
- Reglas de transferencia.

Una edición crea borrador; publicar fija una versión inmutable. Las conversaciones nuevas usan la versión publicada. Definir política explícita para conversaciones ya iniciadas.

## 2. Abstracción de proveedores

Crear una interfaz interna común para:

- Mensajes y tool calls.
- Texto, imagen y audio cuando el proveedor lo permita.
- Streaming.
- Uso y costos.
- Errores normalizados.
- Modelos alternativos y circuit breaker.

No dispersar SDKs de proveedores en el dominio.

## 3. Coordinador y especialistas

El coordinador puede delegar a agentes especializados mediante herramientas estructuradas, no chats libres recursivos.

Cada vínculo define:

- Intenciones permitidas.
- Datos mínimos compartidos.
- Bases y herramientas accesibles.
- Máximo de saltos.
- Timeout y presupuesto.
- Resultado esperado mediante JSON Schema.

Comenzar con un coordinador y pocos especialistas. No crear un enjambre autónomo para el MVP.

## 4. Recuperación de conocimiento

Pipeline:

1. Detectar intención y restricciones.
2. Resolver bases elegibles por binding del agente.
3. Aplicar tenant, confidencialidad, vigencia y filtros de metadatos.
4. Ejecutar búsqueda híbrida: semántica + texto completo + filtros exactos.
5. Reordenar resultados cuando sea necesario.
6. Construir contexto con citas internas.
7. Responder o declarar insuficiencia.

El agente nunca selecciona una base fuera de su allowlist.

## 5. Documentos y versiones

- Conservar original y hash.
- Detectar duplicados.
- Extraer texto y estructura.
- Crear chunks conscientes de títulos, tablas y páginas.
- Generar embeddings con modelo versionado.
- Reemplazo crea nueva versión y activa solo al completar indexación.
- Eliminación desactiva inmediatamente y purga archivos/chunks según política.

## 6. Excel y datasets

Para el dataset de aproximadamente 14,000 registros:

- Validar columnas y tipos.
- Importar filas a estructura consultable.
- Crear índices SQL para búsquedas exactas.
- Generar representación semántica de campos relevantes.
- Registrar errores por fila.
- Permitir reemplazo por versión y rollback.

No incrustar cada fila sin estrategia ni enviar miles de filas al modelo.

## 7. Audio

1. Descargar desde canal con autorización.
2. Validar archivo y malware.
3. Guardar privado.
4. Transcribir con timestamps e idioma.
5. Extraer intención y entidades.
6. Procesar como mensaje, conservando vínculo con audio.
7. Responder en texto o voz según capacidad habilitada.

## 8. Imagen

Casos: OCR, producto, propiedad, comprobante, documento, menú o evidencia. El modelo visual produce una salida estructurada con confianza. Las decisiones transaccionales se validan contra sistemas de registro.

## 9. Herramientas

Cada herramienta define:

- Nombre y descripción no ambigua.
- JSON Schema de entrada y salida.
- Operaciones de lectura/escritura.
- Permisos y feature requerida.
- Idempotency key.
- Timeout, retry y circuit breaker.
- Requisito de aprobación humana.

El modelo propone; el backend autoriza y ejecuta.

## 10. Evaluación

Mantener datasets de evaluación por vertical:

- Exactitud factual.
- Selección de base correcta.
- Selección de herramienta.
- Transferencia apropiada.
- No alucinación de precios/disponibilidad.
- Resistencia a prompt injection.
- Calidad y tono.
- Costo y latencia.
