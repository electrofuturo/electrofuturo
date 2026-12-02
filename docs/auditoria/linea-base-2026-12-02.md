# Línea base — www.electrofuturo.co (2 dic 2026)

Medido con Lighthouse 12 en este equipo (Chrome sin interfaz). PageSpeed Insights no se pudo usar porque su cupo diario gratuito estaba agotado.
Los reportes completos están en esta misma carpeta, en los archivos `linea-base-2026-12-02-celular.json` y `linea-base-2026-12-02-escritorio.json`.

## Puntajes

| | Rendimiento | Accesibilidad | Buenas prácticas | SEO |
|---|---|---|---|---|
| Celular | 68 | 90 | 96 | 100 |
| Escritorio | 93 | 87 | 96 | 100 |

## Métricas

| | LCP | CLS | TBT | FCP | Peso | Elementos del DOM |
|---|---|---|---|---|---|---|
| Celular | 4,3 s | 0,081 | 340 ms | 3,6 s | 3,9 MB | 5.313 |
| Escritorio | 1,2 s | 0,026 | 0 ms | 1,2 s | 6,8 MB | 5.308 |

No hay datos de campo de Core Web Vitals (CrUX, de visitas reales en Chrome) porque el sitio aún no tiene tráfico suficiente. El INP real tampoco se puede medir todavía. En el laboratorio, la latencia potencial de la primera interacción en celular es de 2.060 ms.

## Hallazgos de la medición

- **Recursos que bloquean el renderizado:**
  - la hoja de fuentes de Google Fonts, 961 ms;
  - el archivo `glass.css`, 178 ms.
- **Elemento LCP:** es el `<h1>`, y espera a que carguen las fuentes.
- **Contraste insuficiente:** el código SKU de las tarjetas de producto, en 7 casos.
- **Orden de títulos:** dos `<h4>` aparecen sin el título del nivel anterior.
- **ARIA:** las pestañas de secciones tienen `role="tablist"`, pero sus enlaces no tienen `role="tab"`.
- **Nombres accesibles distintos del texto visible:** botones "Agregar" y fotos de producto, en 7 casos.
- **Imágenes:** 352 imágenes sin `width` ni `height`.
- **DOM:** más de 5.000 elementos, porque se pintan las 309 tarjetas de producto de una vez.
- **Consola:** un error 404, porque la página pide `assets/js/auth.js`, que no existe.
- **Escritorio:** hay áreas táctiles demasiado pequeñas.

## Inventario

- **Stack:**
  - HTML, CSS y JavaScript estáticos, sin framework;
  - Vercel con despliegue automático desde la rama `main`;
  - una función serverless (`/api/asistente`, el asesor con IA de Claude).
- **Páginas:**
  - `/` es la tienda completa en una sola página;
  - `/cuenta` es el seguimiento del pedido;
  - `/admin` es el portal administrativo.

  No hay URL propias por categoría ni por producto: las categorías y las fichas se abren dentro de la misma página.
- **Formularios:**
  - buscador;
  - cotizador;
  - lista de precios (nombre y teléfono);
  - pedido (nombre, teléfono, correo, ciudad, dirección y notas, con casilla de autorización de datos);
  - chat del asesor con IA.
- **Integraciones:**
  - WhatsApp, con tres números distintos (ver más abajo);
  - enlaces a Instagram, TikTok y Facebook;
  - Google Maps;
  - el asesor con IA de Claude;
  - Supabase preparado pero no conectado.

  No hay analítica ni píxeles instalados.
- **Legal:**
  - solo existe la política de tratamiento de datos, en una ventana emergente;
  - en el pie, "Términos y condiciones", "Cookies" y "Aviso legal" apuntan a `#`;
  - no aparecen la razón social ni el NIT;
  - no hay enlace a la SIC ni canal de PQRS;
  - no hay panel de cookies.
- **Cabeceras:**
  - solo HSTS;
  - faltan `nosniff`, `Referrer-Policy`, `X-Frame-Options`, `Permissions-Policy` y CSP.
- **Redirecciones:**
  - `http` pasa a `https`;
  - `electrofuturo.co` pasa a `www.electrofuturo.co` con 308;
  - `/admin.html` pasa a `/admin`.
- **Números de WhatsApp:**
  - 313 413 5751: menú, portada, asesor con IA y `config.js`;
  - 313 215 7690: botón flotante, contacto y datos para Google;
  - 313 255 4289: contacto secundario.
