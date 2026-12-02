# Medición y SEM: Electrofuturo

Todo está preparado y apagado. No se ha creado ninguna cuenta, no se conectó ninguna herramienta y no se ha gastado presupuesto. Las etiquetas solo se cargan cuando se cumplen las dos condiciones:

1. Hay IDs reales en las variables de entorno de Vercel.
2. La persona que visita el sitio aceptó la categoría correspondiente en el panel de cookies.

## 1. Cómo se activa

En Vercel, entra a **Project → Settings → Environment Variables**, entorno **Production**, y agrega solo las variables que vayas a usar:

| Variable | Formato | Para qué |
|---|---|---|
| `GTM_ID` | `GTM-XXXXXXX` | Google Tag Manager. Si existe, se usa en lugar de las dos siguientes. |
| `GA4_ID` | `G-XXXXXXXXXX` | Google Analytics 4. Se carga si se aceptó "Analítica". |
| `GOOGLE_ADS_ID` | `AW-XXXXXXXXXX` | Conversiones de Google Ads. Se carga si se aceptó "Publicidad". |
| `META_PIXEL_ID` | solo números | Píxel de Meta. Se carga si se aceptó "Publicidad". |

Después de guardarlas, haz un nuevo despliegue. Para comprobarlas, abre `https://www.electrofuturo.co/api/medicion`: debe mostrar los IDs. Si una variable aparece en `null`, falta o tiene un formato no válido.

Recomendación: usar solo `GTM_ID` y configurar GA4, Ads y Meta dentro de Tag Manager, con el modo de consentimiento activado en cada etiqueta. El sitio ya envía el consentimiento por defecto en "denied" y lo actualiza cuando la persona elige.

Antes de activar Meta, actualiza la tabla de la [política de cookies](../../scripts/legal.mjs) (página `cookies`, sección "Analítica y publicidad") con el nombre de cada herramienta, su finalidad y su duración. Después corre `node scripts/generar-paginas.mjs`.

## 2. Eventos que ya envía el sitio

Los eventos usan los nombres de GA4 y llegan a `dataLayer`.

| Evento | Cuándo | Datos | En Meta |
|---|---|---|---|
| `view_item` | Al abrir la ventana de un producto o su ficha | `items`, `value` | ViewContent |
| `add_to_cart` | Al agregar al pedido | `items`, `value` | AddToCart |
| `search` | Búsqueda de 3 letras o más, tras 1,5 s sin escribir | `search_term` | Search |
| `begin_checkout` | Al pasar al paso de datos del pedido | `items`, `value` | InitiateCheckout |
| `generate_lead` | Pedido confirmado (`lead_source: pedido`, con `transaction_id` y `value`), lista de precios (`lista_precios`) o cotizador (`cotizador`) | según el caso | Lead |
| `contact` | Clic en cualquier enlace de WhatsApp | `method: whatsapp`, `page_path` | Contact |

Los eventos no llevan nombre, teléfono ni correo de la persona.

### Conversiones sugeridas

- **Principal:** `generate_lead` con `lead_source = pedido`, es decir, el pedido enviado por WhatsApp. Usa su `value` como valor de la conversión.
- **Secundarias:** `generate_lead` de la lista de precios y del cotizador, y `contact`.
- **No sirve como conversión:** `purchase`. El pago se confirma por fuera del sitio. Si más adelante se quiere medir ventas cerradas, hay que importar conversiones sin conexión desde el portal administrativo.

## 3. Google Ads: estructura propuesta

Los volúmenes de búsqueda y los precios por clic no se incluyen porque no se han medido. Hay que revisarlos en el Planificador de palabras clave antes de fijar el presupuesto, que lo decides tú.

### Campaña 1: Búsqueda local, Ibagué

Segmentación: Ibagué y unos 30 km alrededor; personas que están en la zona, no solo interesadas en ella.

| Grupo de anuncios | Ejemplos de palabras clave (concordancia de frase) | Página de destino |
|---|---|---|
| Mayorista accesorios | "accesorios para celular al por mayor ibagué", "distribuidor de accesorios celular ibagué" | `/` |
| Cargadores y cables | "cargadores al por mayor ibagué", "cables usb c por mayor" | `/categoria/cargadores-y-cables` |
| Repuestos y técnicos | "pantallas para celular ibagué", "baterías para celular ibagué", "repuestos celular ibagué" | `/#tecnica` |
| Herramientas de taller | "flux y pasta de soldar ibagué", "herramientas para técnico de celulares" | `/categoria/herramientas` |
| Audio y computación | "audífonos al por mayor ibagué", "mouse y teclados al por mayor" | `/categoria/audifonos-y-parlantes`, `/categoria/computacion` |

### Campaña 2: Búsqueda nacional, mayoristas

Segmentación: Colombia, sin Ibagué para no competir con la campaña 1. Usa los mismos grupos, sin "ibagué" y con términos como "por mayor", "distribuidor" y "para revender". Empezar solo cuando la campaña 1 tenga conversiones.

### Palabras negativas iniciales

gratis, empleo, trabajo, curso gratis, usado, segunda mano, reparación a domicilio, cómo hacer, pdf, mercado libre, temu, shein.

Hay que revisar el informe de términos de búsqueda cada semana durante el primer mes.

### Extensiones

- **Ubicación:** requiere vincular el Perfil de Empresa de Google.
- **Llamada o WhatsApp:** con el número principal `[Pendiente: confirmar]`.
- **Enlaces a sitio:** categorías y lista de precios.
- **Textos destacados**, solo con lo que el sitio ya afirma: despacho el mismo día antes de las 3 p.m., envíos a toda Colombia, retiro en el local y descuento por volumen desde 5 unidades.

### Shopping y Merchant Center

Por ahora no. La mayoría de los productos no tienen precio público ("Consultar precio"), y Merchant Center exige precio y disponibilidad. Se puede reconsiderar cuando haya precios publicados.

## 4. Meta (Facebook e Instagram)

- Úsalo para remarketing de quien vio fichas o agregó al pedido (`ViewContent`, `AddToCart`) y para campañas de mensajes a WhatsApp.
- Solo funciona con el consentimiento de "Publicidad", así que las audiencias van a ser más pequeñas que el tráfico real. Es lo esperado.

## 5. Antes de gastar

- [ ] Confirmar el número de WhatsApp principal. Hoy el sitio usa tres.
- [ ] Crear o reclamar el Perfil de Empresa de Google con el mismo nombre, dirección, teléfono y horario del sitio.
- [ ] Activar las variables de entorno y validar los eventos con la vista previa de Tag Manager o con DebugView de GA4.
- [ ] Marcar las conversiones en GA4 y en Google Ads.
- [ ] Revisar con el abogado la política de cookies con las herramientas reales.
- [ ] Definir el presupuesto diario y un tope mensual.
