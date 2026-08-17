# Canales, widget y redes sociales

## 1. Modelo de adaptadores

Definir interfaz común:

- Verificar webhook.
- Normalizar evento entrante.
- Descargar media.
- Enviar mensaje.
- Enviar media/interacciones.
- Actualizar estado.
- Mapear errores y rate limits.

El dominio no depende de payloads específicos de Meta.

## 2. WhatsApp

- Objetivo productivo: WhatsApp Cloud API oficial.
- Validación de firmas.
- Webhooks idempotentes.
- Texto, plantillas, documentos, audio, imágenes, ubicación y botones según soporte.
- Estados sent/delivered/read/failed.
- Gestión de plantillas y ventanas de conversación.

Si el fork trae un proveedor no oficial, encapsularlo como adaptador temporal, documentar riesgo y no convertirlo en dependencia central.

## 3. Widget web

- Script generado por agente/canal.
- `public_widget_id` no secreto.
- Allowlist de dominios.
- Sesión anónima firmada y rotación de token.
- Tema, logo, idioma, posición y mensaje inicial.
- Archivos/audio opcionales por feature.
- Human handoff y continuidad en la misma bandeja.
- Rate limiting, CAPTCHA adaptativo y protección antiabuso.

## 4. Instagram y Facebook

- Cuentas profesionales/páginas autorizadas.
- OAuth y almacenamiento seguro de tokens.
- DMs, comentarios, menciones y contexto de publicación cuando la API lo permita.
- Respuestas públicas o privadas bajo políticas de la plataforma.
- App Review y permisos tratados como dependencia externa.

## 5. Identidad y no mezcla

Cada evento debe resolver:

- `tenant_id`
- `channel`
- `channel_account_id`
- `external_user_id`
- `external_thread_id`
- `post_id`, `comment_id` o `ad_id` cuando aplique
- `external_message_id`

Nunca unir por nombre visible. La unificación de contactos entre canales requiere verificación o acción autorizada.

## 6. Contenido y campañas

- Biblioteca de media.
- Borradores con caption, hashtags y menciones.
- Calendario editorial.
- Selección de cuentas.
- Aprobación humana.
- Publicación/scheduling donde la API lo permita.
- Estado: draft, review, approved, scheduled, publishing, published, failed.
- Almacenar ID externo y reconciliar timeouts.

## 7. Conversaciones originadas por contenido

Cuando llega comentario o mensaje:

- Conservar publicación/anuncio de origen.
- Incluir contexto del producto/promoción.
- Responder al usuario correcto por el mismo canal.
- Aplicar límites y políticas de privacidad.
- Crear lead/oportunidad solo según reglas del tenant.

## 8. Restricciones

No prometer soporte universal. Cada conector debe declarar capacidades reales y degradar de forma explícita. No usar scraping ni automatización de interfaz para evadir APIs.
