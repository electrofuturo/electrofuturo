# SEO, medición y legal: dónde está cada cosa

Guía para mantener lo que se hizo en las fases 0 a 6 (diciembre de 2026). El detalle de cada fase está en `docs/`.

## 1. Páginas y SEO técnico

| Qué | Dónde | Cómo se cambia |
|---|---|---|
| Portada (tienda completa) | `index.html` | A mano. Título, descripción, Open Graph y datos para Google (`ElectronicsStore`, `WebSite`, `FAQPage`) están en el `<head>`. Si cambias una pregunta frecuente, cámbiala también en el bloque `FAQPage`. |
| 8 páginas de categoría | `categoria/*.html` | **No editar a mano.** Se generan. |
| 309 fichas de producto | `producto/*.html` | **No editar a mano.** Se generan desde `assets/data/productos.json`. |
| 7 páginas legales y 404 | `legal/*.html`, `404.html` | **No editar a mano.** Los textos están en `scripts/legal.mjs`. |
| Sitemap | `sitemap.xml` | Se genera: 325 URL, con la imagen de cada producto. |
| Robots | `robots.txt` | A mano. Bloquea `/admin`, `/cuenta`, `/mayoristas`, `/revendedor`, `/c/` y `/api/`. |
| Cabeceras, caché y URL limpias | `vercel.json` | A mano. Seguridad (HSTS, CSP, `nosniff`, `Referrer-Policy`, `X-Frame-Options`, `Permissions-Policy`), `noindex` en admin, cuenta, mayoristas y los links de revendedores (`/c/…`), caché larga de fuentes e imágenes. `cleanUrls` quita el `.html` con una redirección 308. |
| Imagen para redes | `assets/img/marca/og-electrofuturo.jpg` | Las fichas usan la foto del producto. |

**Después de cambiar productos, categorías o textos legales, corre:**

```
node scripts/generar-paginas.mjs
```

El generador:
- rehace las páginas de categoría, producto y legales, la 404 y el sitemap;
- si una URL de producto cambia, agrega sola la redirección 301 en `vercel.json` (lleva el registro en `scripts/urls-producto.json`), así que ninguna URL vieja queda en 404;
- agrega el SKU al título de los productos que comparten nombre, para que no haya títulos repetidos.

Las guías "Cómo elegir" de cada categoría y sus descripciones están en `CAT_GUIA` y `CAT_DESC`, dentro de `scripts/generar-paginas.mjs`.

## 2. Medición (Google Analytics, Google Ads, Meta)

Está **preparada y apagada**. No carga nada hasta que pasen dos cosas: hay un ID real en Vercel **y** la persona acepta esa categoría en el panel de cookies.

| Pieza | Dónde |
|---|---|
| Panel y banner de cookies, modo de consentimiento de Google (todo en "denied" por defecto) | `assets/js/consentimiento.js` |
| Carga de etiquetas y eventos (`view_item`, `add_to_cart`, `search`, `begin_checkout`, `generate_lead`, `contact`) | `assets/js/medicion.js` y llamadas `medir(...)` en `assets/js/app.js` |
| IDs leídos de las variables de entorno | `api/medicion.js` (prueba: `node scripts/probar-medicion.js`) |
| Plan de campañas, conversiones y palabras clave | `docs/sem/plan-medicion-y-sem.md` |

### Cómo activarla cuando tengas los IDs

1. Vercel → Project → Settings → Environment Variables → Production. Agrega solo las que uses:

   | Variable | Formato |
   |---|---|
   | `GTM_ID` | `GTM-XXXXXXX` (recomendado: si está, se usa solo Tag Manager) |
   | `GA4_ID` | `G-XXXXXXXXXX` |
   | `GOOGLE_ADS_ID` | `AW-XXXXXXXXXX` |
   | `META_PIXEL_ID` | solo números |

2. Haz un nuevo despliegue.
3. Abre `https://www.electrofuturo.co/api/medicion`: deben aparecer los IDs. Si uno sale `null`, falta o tiene mal el formato.
4. Antes de activar Meta o Google Ads, agrega cada herramienta (nombre, finalidad, duración) a la tabla de la política de cookies en `scripts/legal.mjs` y regenera las páginas.
5. Verifica los eventos con la vista previa de Tag Manager o con DebugView de GA4. Comprueba que al **rechazar** en el panel de cookies no se carga ninguna etiqueta.

## 3. Legal (Colombia)

Todos los textos son **borradores para revisión del abogado**. Lo que falta por confirmar sale resaltado en amarillo en cada página como `[Pendiente: …]` y desaparece del código cuando se resuelve en `scripts/legal.mjs`.

| Página | URL | Norma principal |
|---|---|---|
| Política de tratamiento de datos | `/legal/tratamiento-de-datos` | Ley 1581 de 2012, Decreto 1377 de 2013 |
| Aviso de privacidad | `/legal/aviso-de-privacidad` | Decreto 1377 de 2013 |
| Términos y condiciones (incluye retracto y reversión del pago) | `/legal/terminos-y-condiciones` | Ley 1480 de 2011, Ley 527 de 1999 |
| Garantías | `/legal/garantias` | Ley 1480 de 2011 |
| Envíos y entregas | `/legal/envios` | Ley 1480 de 2011 |
| Cookies | `/legal/cookies` | Ley 1581 de 2012 |
| PQRS (formulario que arma el mensaje para WhatsApp o correo) | `/legal/pqrs` | Ley 1480 de 2011 |

- **Datos de la empresa:** objeto `EMPRESA` en `scripts/legal.mjs`. Salen en las páginas legales y en el pie de todas las páginas.
- **Cuándo rigen los textos:** `VIGENCIA` en el mismo archivo.
- **Aviso de borrador:** cuando el abogado apruebe, cambia `BORRADOR` a `false` en ese archivo y regenera las páginas.
- **Pie de la portada:** el pie de `index.html` (enlaces legales, SIC, NIT) se edita a mano.
- **Consentimiento en formularios:** la lista de precios pide marcar la autorización de datos, y el pedido ya la pedía.

## 4. Portal de mayoristas y asesores (Fase 4B)

SQL, pantallas del admin («Asesores y Comisiones»), enlace de asesor en la tienda y página `/mayoristas` listos, **sin aplicar en Supabase**. Ver `docs/portal/fase-4b-diseno.md`, `supabase/fase-4b-portal.sql` y la prueba `scripts/probar-portal-sql.mjs`.

Revendedores con link privado de precios (Fase 4C), también **sin aplicar**: `docs/portal/fase-4c-revendedores.md`.

## 5. Auditorías

| Informe | Archivo |
|---|---|
| Línea base del sitio publicado | `docs/auditoria/linea-base-2026-12-02.md` |
| Rendimiento y accesibilidad | `docs/auditoria/fase-5-2026-12-02.md` |
| Auditoría final, antes y después, y checklist | `docs/auditoria/fase-6-2026-12-02.md` |

## 6. Lo que depende de ti

| Pendiente | Dónde se pone cuando lo tengas |
|---|---|
| Revisión del abogado de todas las páginas legales y de los `[Pendiente]` | `scripts/legal.mjs` |
| Dirección del local frente a la registrada en la Cámara de Comercio, y renovación 2026 de la matrícula | `EMPRESA` en `scripts/legal.mjs` |
| Precios con o sin IVA para consumidor final (artículo 26 de la Ley 1480) | `scripts/legal.mjs` y catálogo |
| Lulo Bank: ¿sigue activo? | Pedido en `index.html` y `scripts/legal.mjs` |
| IDs de GA4, Google Ads y Meta | Variables de entorno en Vercel (sección 2) |
| Verificar el dominio en Google Search Console y enviar `sitemap.xml` | Search Console, con un registro TXT en el DNS |
| Crear o reclamar el Perfil de Empresa de Google, con el mismo nombre, dirección, teléfono y horario del sitio | Google Business Profile |
| DNS y dominio principal: hoy `electrofuturo.co` redirige a `www.electrofuturo.co`; mantenerlo así | Vercel → Domains |
| Lista de precios mayoristas | Admin → Asesores y Comisiones → Precios mayoristas (después de correr el SQL) |
| Asesores iniciales con su porcentaje de comisión | Admin → Asesores y Comisiones → Asesores |
| Cuentas de administrador y de mayoristas | Invitarlas en Supabase → Authentication y darles acceso en Admin → Asesores y Comisiones → Cuentas |
| Desactivar el registro abierto de cuentas en Supabase | Supabase → Authentication → Sign In / Providers |
| Marcar en el catálogo qué productos son certificados (garantía de 1 año) | `assets/data/productos.json` |
| Contrato con los asesores comerciales | Abogado |
