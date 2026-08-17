# 11. Especificación UI/UX

## 1. Objetivo

La interfaz de **Sin Límite Agent** debe permitir operar múltiples canales, agentes de IA y equipos humanos sin perder contexto ni duplicar trabajo. El artifact incluido en este repositorio es la referencia visual inicial; esta especificación define el comportamiento obligatorio detrás de esa interfaz.

## 2. Estructura global

La aplicación autenticada usa una navegación lateral con estas áreas:

1. **Operación:** Inicio, Conversaciones, Supervisión, Contactos, Agenda y Seguimientos.
2. **Inteligencia:** Agentes IA, Base de conocimiento, Canales y widget, Integraciones.
3. **Gestión:** Equipo y permisos, Catálogo, Automatizaciones, Analítica, Módulos y planes.
4. **Administración de plataforma:** solo para superadministradores.

La cabecera debe mostrar empresa activa, búsqueda global, notificaciones y perfil. Cuando un usuario pertenece a varias empresas, el cambio de empresa debe invalidar el contexto anterior y volver a consultar datos bajo las políticas RLS del nuevo `tenant_id`.

## 3. Bandeja de conversaciones

### 3.1 Distribución

- Columna izquierda: filtros y lista de conversaciones.
- Centro: historial, estado, propiedad y compositor.
- Panel derecho: contacto, oportunidad, próximas actividades, etiquetas y datos del canal.
- En móvil: navegación secuencial lista → conversación → información.

### 3.2 Filtros mínimos

- Mías.
- Mi equipo, cuando el permiso lo permita.
- Sin asignar.
- Todas, solo para supervisores y administradores.
- Canal, departamento, agente IA, empleado, estado, prioridad, etiqueta y riesgo de SLA.

### 3.3 Propiedad y concurrencia

- Debe existir un único propietario humano activo por conversación.
- El encabezado muestra el nombre y presencia del propietario.
- Si otro empleado tiene la conversación, el compositor queda bloqueado.
- La acción **Tomar conversación** usa una operación atómica; dos empleados no pueden obtenerla a la vez.
- Si el propietario pierde la asignación mientras escribe, el compositor se bloquea y el borrador local no se envía.
- La transferencia muestra destino, motivo, autor y fecha.

### 3.4 Autoría obligatoria

Cada mensaje debe mostrar:

- Nombre del cliente, empleado o agente IA.
- Tipo de autor: Cliente, Empleado, Supervisor, Agente IA o Sistema.
- Fecha y hora.
- Estado de entrega cuando aplique.
- Canal de origen cuando el historial unifica varios canales.

Para empleados, se usa el nombre guardado como snapshot al enviar el mensaje; no se sustituye por “Equipo”, “Soporte” ni otro nombre genérico.

### 3.5 Modos de atención

- **IA activa:** el agente puede responder según su política.
- **Humano activo:** la IA no envía respuestas, salvo asistencia interna no visible para el cliente.
- **Pausada:** nadie responde automáticamente.
- **Resuelta:** no acepta mensajes internos o externos salvo reapertura.

Los cambios de modo se registran en auditoría y se comunican por Realtime.

### 3.6 Compositor

Debe admitir texto, emoji, archivos, imágenes, audio, plantillas autorizadas y notas internas. Antes de enviar debe validar propiedad, permisos, estado del canal y ventana de mensajería. El selector “Responder / Nota interna” debe ser explícito para evitar enviar notas privadas al cliente.

## 4. Supervisión

La vista de supervisión permite:

- Ver todas las conversaciones autorizadas del tenant en tiempo real.
- Filtrar y ordenar por propietario, departamento, canal, estado, prioridad y SLA.
- Identificar sin asignar, bloqueadas, en riesgo y vencidas.
- Ver carga por empleado: activas, esperando cliente y riesgo de SLA.
- Abrir cualquier conversación en modo lectura.
- Reasignar a un empleado o departamento con motivo obligatorio.
- Tomar control cuando tenga el permiso correspondiente.

Una reasignación debe actualizar la tabla sin recargar, bloquear al propietario anterior y crear un evento de auditoría. El supervisor nunca debe mezclarse con otro tenant.

## 5. Configuración de agentes

Pantallas mínimas:

- Identidad: nombre, descripción, avatar y estado.
- Modelo: proveedor, modelo principal, fallback, temperatura y límites.
- Instrucciones: prompt del sistema con historial de versiones.
- Conocimiento: fuentes asignadas, prioridad, modo y filtros.
- Herramientas: agenda, CRM, catálogo, API y subagentes permitidos.
- Handoff: departamentos, horarios, motivos y reglas.
- Canales: conexiones en las que puede actuar.
- Simulador: conversación de prueba con trazas y fuentes.
- Evaluaciones: casos, resultado y regresiones.

Los secretos de proveedores nunca aparecen completos en el navegador.

## 6. Conocimiento

La vista debe mostrar documentos, URL, texto y datos estructurados con estado `cargando`, `procesando`, `listo`, `error` o `archivado`. Las acciones permitidas son reemplazar, crear nueva versión, reprocesar, desactivar y eliminar. La UI debe distinguir borrar el archivo original de retirar una versión del índice vectorial.

## 7. Canales, widget y redes sociales

- Estado de conexión y última actividad.
- Identidad exacta de página, número o widget.
- Agent IA asignado y regla de fallback.
- Código copiable del widget y lista de dominios permitidos.
- Publicaciones y campañas con estado de aprobación y respuesta asociada al canal correcto.

## 8. Módulos y planes

La pantalla muestra módulos habilitados, uso contra cuota y motivo de bloqueo. Los interruptores administrativos no sustituyen la validación del backend. Un usuario sin permiso no ve controles de activación; un plan sin capacidad muestra una ruta clara de actualización, sin exponer datos de otros clientes.

## 9. Estados de interfaz

Toda pantalla implementa:

- Carga mediante skeleton estable.
- Vacío con siguiente acción útil.
- Error recuperable con identificador de soporte.
- Sin permiso, diferente de “no encontrado”.
- Sin conexión y reconexión Realtime.
- Confirmación para acciones destructivas.

## 10. Accesibilidad y responsive

- Cumplir WCAG 2.2 AA como objetivo.
- Navegación completa por teclado y foco visible.
- Etiquetas accesibles en iconos y campos.
- No depender solo del color para estados o prioridad.
- Contraste suficiente y tamaño táctil mínimo de 44 px.
- Tablas críticas se convierten en tarjetas o permiten desplazamiento horizontal controlado en pantallas pequeñas.

## 11. Criterios de aceptación UI

- Ningún empleado puede enviar desde una conversación propiedad de otro.
- El nombre del empleado aparece en todos sus mensajes históricos y nuevos.
- Un supervisor ve y reasigna conversaciones sin recargar la página.
- Una conversación conserva contacto, canal, agente, oportunidad y agenda asociados.
- Los estados de error y permiso no filtran información sensible.
