// Genera las páginas estáticas de categoría y de producto a partir de assets/js/productos.js,
// el sitemap.xml y las redirecciones 301 cuando cambia la URL de un producto.
// Uso: node scripts/generar-paginas.mjs   (sin dependencias; correr después de editar productos.js)
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { fileURLToPath } from 'node:url';

const RAIZ = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const SITIO = 'https://www.electrofuturo.co';
const MARCA = 'Electrofuturo';
const WA = '573132554289'; // WhatsApp principal (gerencia); el secundario es 313 215 7690
const HOY = new Date().toISOString().slice(0, 10);
import { PAGINAS as LEGAL, BORRADOR, EMPRESA } from './legal.mjs';
const VCSS = 4; // subir cuando cambie assets/css/paginas.css

// ---------- datos ----------
const ctx = { window: {} };
vm.runInNewContext(fs.readFileSync(path.join(RAIZ, 'assets/js/productos.js'), 'utf8'), ctx);
const PRODUCTOS = ctx.window.EF_PRODUCTOS;
if (!Array.isArray(PRODUCTOS) || !PRODUCTOS.length) throw new Error('productos.js sin productos');

// Textos de categoría: los mismos de la tienda (assets/js/catpage.js)
const CAT_DESC = {
  'Cargadores y cables': 'Cubos, cables de datos, cargadores de carro y adaptadores de carga rápida.',
  'Audífonos y parlantes': 'Audífonos inalámbricos, diademas, parlantes Bluetooth y más.',
  'Accesorios': 'Soportes, trípodes, iluminación, accesorios para tablet y TV, y gadgets para el día a día.',
  'Computación': 'Mouse, teclados, hubs USB, micrófonos, cables y periféricos.',
  'Smartwatch': 'Relojes inteligentes para adultos y niños.',
  'Power bank y tomas': 'Baterías portátiles, power banks inalámbricos y tomacorrientes.',
  'Herramientas': 'Pegantes, cintas, pastas de soldar, flux y herramientas para el taller.',
  'Celulares': 'Celulares Xiaomi y Alcatel, nuevos y en caja sellada.'
};

const slug = s => String(s).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
const esc = s => String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const recorta = (s, n) => s.length <= n ? s : s.slice(0, n - 1).replace(/[\s,.;:·-]+\S*$/, '') + '…';
// Arma un texto con las frases que quepan enteras (sin cortar a mitad)
const encaja = (partes, n) => partes.filter(Boolean).reduce((t, p) => (t ? t + ' ' + p : p).length <= n ? (t ? t + ' ' + p : p) : t, '');
const pesos = n => '$' + Number(n).toLocaleString('es-CO');
const urlCat = c => `/categoria/${slug(c)}`;
const urlProd = p => `/producto/${slug(p.nombre)}-${slug(p.sku)}`;
const imgAbs = p => SITIO + '/' + p.imagen.replace(/^\//, '');

// Tamaño real de cada foto webp (para width/height y evitar saltos de diseño)
function tamWebp(archivo) {
  try {
    const b = fs.readFileSync(archivo);
    const t = b.toString('ascii', 12, 16);
    if (t === 'VP8X') return [1 + b.readUIntLE(24, 3), 1 + b.readUIntLE(27, 3)];
    if (t === 'VP8 ') return [b.readUInt16LE(26) & 0x3fff, b.readUInt16LE(28) & 0x3fff];
    if (t === 'VP8L') { const v = b.readUInt32LE(21); return [1 + (v & 0x3fff), 1 + ((v >> 14) & 0x3fff)]; }
  } catch (e) { }
  return [800, 800];
}
const dims = {};
PRODUCTOS.forEach(p => { dims[p.sku] = tamWebp(path.join(RAIZ, p.imagen.split('?')[0])); });

// Guía corta de compra por categoría: criterios técnicos generales, sin promesas del negocio
const CAT_GUIA = {
  'Cargadores y cables': 'Revisa la potencia en vatios (W) que admite el equipo y el conector que usa: USB-C, Lightning o micro USB. Para carga rápida, el cubo y el cable deben soportar el mismo estándar, por ejemplo Power Delivery.',
  'Audífonos y parlantes': 'Compara la autonomía de la batería, la conexión (Bluetooth o cable) y si trae micrófono para llamadas. En parlantes, fíjate en la potencia en vatios y en la resistencia al agua si se van a usar al aire libre.',
  'Accesorios': 'Confirma que el accesorio sirva para el tamaño del celular o la tablet y el tipo de montaje que necesitas: pinza, ventosa o magnético. En iluminación y trípodes, revisa la altura máxima y cómo se alimentan.',
  'Computación': 'Elige entre conexión inalámbrica (receptor USB o Bluetooth) y por cable, y confirma los puertos del computador (USB-A, USB-C o HDMI) antes de comprar hubs, adaptadores y cables.',
  'Smartwatch': 'Confirma que el reloj sea compatible con Android o con iPhone, cuánto dura la batería y qué funciones trae: notificaciones, llamadas, medición de actividad o GPS.',
  'Power bank y tomas': 'La capacidad se mide en mAh, y la carga que entrega en la práctica es menor por las pérdidas de conversión. Revisa también la potencia de salida y los puertos. Para viajar en avión, las aerolíneas suelen limitar el tamaño de las baterías que se llevan en cabina.',
  'Herramientas': 'Para soldar en placas, elige flux y pasta según la temperatura de trabajo y el tipo de componente. Para pegar pantallas y tapas, usa adhesivos hechos para electrónica, que no dañan los módulos.',
  'Celulares': 'Compara memoria RAM, almacenamiento, batería y cámara según el uso, y confirma que el equipo funcione con las bandas de los operadores de Colombia.'
};

// ---------- piezas comunes ----------
// Marcas aliadas (scripts/marcas.json): logo, colores y los nombres de marca del catálogo que agrupa cada una
const MARCAS = JSON.parse(fs.readFileSync(path.join(RAIZ, 'scripts/marcas.json'), 'utf8')).map(m => {
  const ps = PRODUCTOS.filter(p => m.catalogo.includes(p.marca));
  const cats = ps.reduce((a, p) => (a[p.categoria] = (a[p.categoria] || 0) + 1, a), {});
  return { ...m, n: ps.length, cats: Object.keys(cats).sort((a, b) => cats[b] - cats[a]) };
}).sort((a, b) => b.n - a.n || a.nombre.localeCompare(b.nombre, 'es'));
const urlMarca = m => `/marcas/${m.slug}`;
// Colores de cada marca → variables CSS. --m-ui lleva texto blanco encima (contraste ≥ 4.5), --m-ui2 ≥ 3.
const rgb = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
const hex = c => '#' + c.map(v => Math.round(Math.max(0, Math.min(255, v))).toString(16).padStart(2, '0')).join('');
const mezcla = (a, b, t) => hex(rgb(a).map((v, i) => v + (rgb(b)[i] - v) * t));
const lumi = h => { const [r, g, b] = rgb(h).map(v => (v /= 255) <= .03928 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4); return .2126 * r + .7152 * g + .0722 * b; };
const contraBlanco = h => 1.05 / (lumi(h) + .05);
const oscurecer = (h, min) => { let c = h; for (let i = 0; i < 40 && contraBlanco(c) < min; i++) c = mezcla(c, '#000000', .06); return c; };
const rgba = (h, a) => `rgba(${rgb(h).join(',')},${a})`;
const oscuroMarca = m => mezcla(m.colores[0], '#05070a', .8);
const varsMarca = m => {
  const [c1, c2, c3] = m.colores;
  return [['--m1', c1], ['--m2', c2], ['--m3', c3], ['--m-ui', oscurecer(c1, 4.5)], ['--m-ui2', oscurecer(c1, 3)],
    ['--m-oscuro', oscuroMarca(m)], ['--m-medio', mezcla(c1, '#05070a', .3)], ['--m-tinte', mezcla(c1, '#ffffff', .93)],
    ['--m-humo', rgba(c1, .16)], ['--m-glow2', rgba(c2, .7)], ['--m-glow3', rgba(c3, .5)]].map(([k, v]) => `${k}:${v}`).join(';');
};
const paginaDeMarca = nombre => MARCAS.find(m => m.n && m.catalogo.includes(nombre));
const waLink = txt => `https://wa.me/${WA}?text=${encodeURIComponent(txt)}`;
const CATS = [...new Set(PRODUCTOS.map(p => p.categoria))];

// simple: cabecera sin enlaces a la tienda (página del link de un revendedor)
function cabeza({ titulo, desc, canon, imagen, tipo = 'website', ld = [], noindex = false, simple = false }) {
  return `<!DOCTYPE html>
<html lang="es-CO">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>${esc(titulo)}</title>
<meta name="description" content="${esc(desc)}">
${noindex ? '<meta name="robots" content="noindex, follow">' : `<link rel="canonical" href="${SITIO}${canon}">`}
<meta name="theme-color" content="#0A0F13">
<meta property="og:site_name" content="${MARCA}">
<meta property="og:title" content="${esc(titulo)}">
<meta property="og:description" content="${esc(desc)}">
<meta property="og:url" content="${SITIO}${canon}">
<meta property="og:type" content="${tipo}">
<meta property="og:locale" content="es_CO">
<meta property="og:image" content="${esc(imagen || SITIO + '/assets/img/marca/og-electrofuturo.jpg')}">
<meta name="twitter:card" content="summary_large_image">
<link rel="icon" href="/favicon.ico" sizes="48x48">
<link rel="apple-touch-icon" href="/apple-touch-icon.png">
<link rel="preload" href="/assets/fonts/inter.woff2" as="font" type="font/woff2" crossorigin>
<link rel="preload" href="/assets/fonts/poppins-700.woff2" as="font" type="font/woff2" crossorigin>
<link rel="stylesheet" href="/assets/css/paginas.css?v=${VCSS}">
${ld.map(o => `<script type="application/ld+json">${JSON.stringify(o).replace(/</g, '\\u003c')}</script>`).join('\n')}
</head>
<body>
<a class="saltar" href="#contenido">Saltar al contenido</a>
<header class="cab">
  <div class="cont cab-in">
${simple ? `    <span class="cab-logo"><img src="/assets/img/marca/logo-nav.webp" alt="${MARCA}" width="800" height="100"></span>` : `    <a class="cab-logo" href="/" aria-label="${MARCA}, inicio"><img src="/assets/img/marca/logo-nav.webp" alt="${MARCA}" width="800" height="100"></a>
    <nav class="cab-nav" aria-label="Principal">
      <a href="/#catalogo">Catálogo</a>
      <a href="/#cotizador">Cotizar</a>
      <a class="btn-wa" href="${waLink('Hola, quiero información sobre productos de Electrofuturo')}" target="_blank" rel="noopener">WhatsApp</a>
    </nav>`}
  </div>
</header>
<main id="contenido">`;
}

function migas(items) {
  return `<nav class="migas cont" aria-label="Ruta de navegación"><ol>${items.map((it, i) => i < items.length - 1
    ? `<li><a href="${it.url}">${esc(it.nombre)}</a></li>` : `<li aria-current="page">${esc(it.nombre)}</li>`).join('')}</ol></nav>`;
}
const ldMigas = items => ({
  '@context': 'https://schema.org', '@type': 'BreadcrumbList',
  itemListElement: items.map((it, i) => ({ '@type': 'ListItem', position: i + 1, name: it.nombre, item: SITIO + it.url }))
});

function pie({ simple = false } = {}) {
  return `</main>
<footer class="pie">
  ${simple ? `<div class="cont"><ul class="pie-legal">${LEGAL.map(l => `<li><a href="/legal/${l.slug}">${l.corto}</a></li>`).join('')}<li><button type="button" class="pie-boton" data-cookies-abrir>Configurar cookies</button></li></ul></div>` : `<div class="cont pie-grid">
    <div>
      <img src="/assets/img/marca/logo-footer.webp" alt="${MARCA}" width="800" height="100" class="pie-logo">
      <p>Distribución mayorista de accesorios, repuestos y computación desde Ibagué, con envíos a toda Colombia.</p>
      <p>Cra. 6 #18-49, Local 3, Edificio Belvedere, Ibagué, Tolima<br>WhatsApp: <a href="${waLink('Hola, quiero información sobre productos de Electrofuturo')}" target="_blank" rel="noopener">313 255 4289</a></p>
    </div>
    <div>
      <h2>Categorías</h2>
      <ul>${CATS.map(c => `<li><a href="${urlCat(c)}">${esc(c)}</a></li>`).join('')}</ul>
    </div>
    <div>
      <h2>Tienda</h2>
      <ul>
        <li><a href="/#catalogo">Catálogo completo</a></li>
        <li><a href="/#cotizador">Cotizar en 3 pasos</a></li>
        <li><a href="/#ubicacion">Ubicación</a></li>
        <li><a href="/cuenta">Seguimiento de mi pedido</a></li>
      </ul>
    </div>
    <div>
      <h2>Legal</h2>
      <ul>${LEGAL.map(l => `<li><a href="/legal/${l.slug}">${l.corto}</a></li>`).join('')}
        <li><button type="button" class="pie-boton" data-cookies-abrir>Configurar cookies</button></li>
        <li><a href="https://www.sic.gov.co" target="_blank" rel="noopener">Superintendencia de Industria y Comercio</a></li>
      </ul>
    </div>
  </div>`}
  <div class="cont pie-bajo">© ${new Date().getFullYear()} ${MARCA}, establecimiento de ${EMPRESA.razon} · NIT ${EMPRESA.nit}. Precios en pesos colombianos, sujetos a disponibilidad y a confirmación por WhatsApp.</div>
</footer>
<script src="/assets/js/consentimiento.js?v=1" defer></script>
<script src="/assets/js/medicion.js?v=2" defer></script>
</body>
</html>
`;
}

function tarjeta(p) {
  const [w, h] = dims[p.sku];
  return `<li class="tarj"><a href="${urlProd(p)}">
    <span class="tarj-foto"><img src="/${p.imagen}" alt="${esc(p.nombre)}" width="${w}" height="${h}" loading="lazy" decoding="async"></span>
    <span class="tarj-marca">${esc(p.marca)}</span>
    <span class="tarj-nombre">${esc(p.nombre)}</span>
    <span class="tarj-precio">${p.precio ? pesos(p.precio) : 'Consultar precio'}</span>
  </a></li>`;
}

// ---------- página de producto ----------
const NOMBRE_REPETIDO = (() => {
  const n = new Map(), base = x => recorta(x.nombre, 60 - (' | ' + MARCA).length);
  PRODUCTOS.forEach(x => n.set(base(x), (n.get(base(x)) || 0) + 1));
  return new Set([...n].filter(([, c]) => c > 1).map(([k]) => k));
})();
function paginaProducto(p) {
  const cat = p.categoria;
  const ruta = [{ nombre: 'Inicio', url: '/' }, { nombre: cat, url: urlCat(cat) }, { nombre: p.nombre, url: urlProd(p) }];
  const specs = Object.entries(p.specs || {});
  const resumen = specs.slice(0, 2).map(([k, v]) => `${k.toLowerCase()} ${v}`).join(', ');
  // Productos con el mismo nombre (otro color o versión): el SKU hace único el título y la descripción
  const sku = NOMBRE_REPETIDO.has(recorta(p.nombre, 60 - (' | ' + MARCA).length)) ? ' · ' + p.sku : '';
  const titulo = `${recorta(p.nombre, 60 - (sku + ' | ' + MARCA).length)}${sku} | ${MARCA}`;
  const conMarca = p.marca && p.marca !== 'Genérico' && !p.nombre.toLowerCase().includes(p.marca.toLowerCase()) ? ' ' + p.marca : '';
  const desc = encaja([recorta(`${p.nombre}${conMarca}${sku ? ' (' + p.sku + ')' : ''} al por mayor en Ibagué.`, 150), resumen && resumen[0].toUpperCase() + resumen.slice(1) + '.',
    p.precio ? 'Precio ' + pesos(p.precio) + '.' : 'Cotiza por WhatsApp.', 'Despacho el mismo día.', 'Envíos a toda Colombia.'], 160);
  const prod = {
    '@context': 'https://schema.org', '@type': 'Product', name: p.nombre, sku: p.sku, image: [imgAbs(p)],
    category: `${cat} > ${p.subcategoria}`, url: SITIO + urlProd(p),
    ...(p.marca && p.marca !== 'Genérico' ? { brand: { '@type': 'Brand', name: p.marca } } : {}),
    ...(specs.length ? { additionalProperty: specs.map(([k, v]) => ({ '@type': 'PropertyValue', name: k, value: String(v) })) } : {}),
    // Google rechaza un Product sin offers, review ni aggregateRating: sin precio público no se publica Product
    ...(p.precio ? { offers: { '@type': 'Offer', price: p.precio, priceCurrency: 'COP', availability: p.agotado ? 'https://schema.org/OutOfStock' : 'https://schema.org/InStock', url: SITIO + urlProd(p), seller: { '@id': SITIO + '/#tienda' } } } : {})
  };
  // Datos para el evento view_item de medicion.js (no dependen del JSON-LD)
  const item = { item_id: p.sku, item_name: p.nombre, item_brand: prod.brand && prod.brand.name, item_category: cat, price: p.precio || undefined };
  const relacionados = PRODUCTOS.filter(x => x.sku !== p.sku && x.subcategoria === p.subcategoria && x.categoria === cat).slice(0, 8);
  const [w, h] = dims[p.sku];
  const msj = `Hola, me interesa ${p.nombre} (${p.sku}). ¿Me confirman precio y disponibilidad?`;
  return cabeza({ titulo, desc, canon: urlProd(p), imagen: imgAbs(p), tipo: 'product', ld: p.precio ? [prod, ldMigas(ruta)] : [ldMigas(ruta)] }) + `
${migas(ruta)}
<article class="cont ficha" data-item="${esc(JSON.stringify(item))}">
  <div class="ficha-foto"><img src="/${p.imagen}" alt="${esc(p.nombre)}" width="${w}" height="${h}" fetchpriority="high"></div>
  <div class="ficha-info">
    <p class="ficha-cat"><a href="${urlCat(cat)}">${esc(cat)}</a> · ${esc(p.subcategoria)}</p>
    <h1>${esc(p.nombre)}</h1>
    <p class="ficha-meta">${p.marca && p.marca !== 'Genérico' ? `Marca <b>${paginaDeMarca(p.marca) ? `<a href="${urlMarca(paginaDeMarca(p.marca))}">${esc(p.marca)}</a>` : esc(p.marca)}</b> · ` : ''}Código <b>${esc(p.sku)}</b></p>
    <p class="ficha-precio">${p.precio ? pesos(p.precio) + ' <small>COP</small>' : 'Consultar precio'}</p>
    ${p.agotado ? '<p class="ficha-agotado">Agotado por ahora</p>' : ''}
    <div class="ficha-cta">
      <a class="btn btn-prim" href="${waLink(msj)}" target="_blank" rel="noopener">Pedir por WhatsApp</a>
      <a class="btn btn-sec" href="/#catalogo">Ver el catálogo</a>
    </div>
    <ul class="ficha-garant">
      <li>Despacho el mismo día en pedidos antes de las 3 p.m.</li>
      <li>Envíos a toda Colombia y retiro en el local de Ibagué.</li>
      <li>Garantía legal según el Estatuto del Consumidor (Ley 1480 de 2011).</li>
    </ul>
    ${specs.length ? `<h2>Especificaciones</h2>
    <table class="ficha-specs"><tbody>${specs.map(([k, v]) => `<tr><th scope="row">${esc(k)}</th><td>${esc(v)}</td></tr>`).join('')}</tbody></table>` : ''}
  </div>
</article>
${relacionados.length ? `<section class="cont relac" aria-labelledby="relac-t">
  <h2 id="relac-t">Más en ${esc(p.subcategoria)}</h2>
  <ul class="rejilla">${relacionados.map(tarjeta).join('')}</ul>
</section>` : ''}
` + pie();
}

// ---------- página de categoría ----------
function paginaCategoria(cat) {
  const prods = PRODUCTOS.filter(p => p.categoria === cat);
  const subs = [...new Set(prods.map(p => p.subcategoria))];
  const ruta = [{ nombre: 'Inicio', url: '/' }, { nombre: cat, url: urlCat(cat) }];
  const titulo = recorta(`${cat} al por mayor en Ibagué`, 60 - (' | ' + MARCA).length) + ` | ${MARCA}`;
  const desc = encaja([CAT_DESC[cat] || cat, `${prods.length} referencias al por mayor en Ibagué.`, 'Despacho el mismo día.', 'Envíos a toda Colombia.'], 160);
  const lista = {
    '@context': 'https://schema.org', '@type': 'ItemList', name: cat, numberOfItems: prods.length,
    itemListElement: prods.map((p, i) => ({ '@type': 'ListItem', position: i + 1, url: SITIO + urlProd(p), name: p.nombre }))
  };
  const img = `assets/img/cat-${slug(cat).replace(/-/g, '_')}.webp`;
  const tieneImg = fs.existsSync(path.join(RAIZ, img));
  return cabeza({ titulo, desc, canon: urlCat(cat), imagen: tieneImg ? `${SITIO}/${img}` : '', ld: [lista, ldMigas(ruta)] }) + `
${migas(ruta)}
<section class="cont cat-cab">
  <div>
    <h1>${esc(cat)} al por mayor</h1>
    <p>${esc(CAT_DESC[cat] || '')} ${prods.length} referencias disponibles en Electrofuturo, Ibagué. Pide tu cotización por WhatsApp y despachamos el mismo día en pedidos antes de las 3 p.m.</p>
    ${subs.length > 1 ? `<nav class="cat-subs" aria-label="Subcategorías">${subs.map(s => `<a href="#${slug(s)}">${esc(s)}</a>`).join('')}</nav>` : ''}
  </div>
  ${tieneImg ? `<img class="cat-img" src="/${img}" alt="${esc(cat)} en Electrofuturo" width="1400" height="600">` : ''}
</section>
${subs.map(s => `<section class="cont cat-bloque" id="${slug(s)}" aria-labelledby="t-${slug(s)}">
  <h2 id="t-${slug(s)}">${esc(s)}</h2>
  <ul class="rejilla">${prods.filter(p => p.subcategoria === s).map(tarjeta).join('')}</ul>
</section>`).join('\n')}
${CAT_GUIA[cat] ? `<section class="cont cat-bloque cat-guia" aria-labelledby="t-guia">
  <h2 id="t-guia">Cómo elegir: ${esc(cat.toLowerCase())}</h2>
  <p>${CAT_GUIA[cat]}</p>
  <p>Si tienes dudas sobre compatibilidad, <a href="${waLink(`Hola, tengo una duda sobre ${cat}`)}" target="_blank" rel="noopener">escríbenos por WhatsApp</a> antes de pedir.</p>
</section>` : ''}
` + pie();
}

// ---------- páginas legales ----------
function paginaLegal(l) {
  const url = '/legal/' + l.slug;
  const ruta = [{ nombre: 'Inicio', url: '/' }, { nombre: l.titulo, url }];
  return cabeza({ titulo: `${l.titulo} | ${MARCA}`.length <= 60 ? `${l.titulo} | ${MARCA}` : l.titulo, desc: l.desc, canon: url, ld: [ldMigas(ruta)] }) + `
${migas(ruta)}
<div class="cont legal-cont">
  <article class="legal">
    <h1>${l.titulo}</h1>
    ${BORRADOR ? '<p class="borrador" role="note">Borrador pendiente de revisión por un abogado. Lo resaltado en amarillo falta por confirmar.</p>' : ''}
    ${l.html.trim()}
  </article>
  <nav class="legal-nav" aria-label="Documentos legales">
    <h2>Documentos legales</h2>
    <ul>${LEGAL.map(o => `<li><a href="/legal/${o.slug}"${o.slug === l.slug ? ' aria-current="page"' : ''}>${o.corto}</a></li>`).join('')}</ul>
  </nav>
</div>` + pie();
}

// ---------- escritura ----------
function limpiar(dir) {
  const d = path.join(RAIZ, dir);
  fs.mkdirSync(d, { recursive: true });
  fs.readdirSync(d).filter(f => f.endsWith('.html')).forEach(f => fs.unlinkSync(path.join(d, f)));
  return d;
}
const dCat = limpiar('categoria'), dProd = limpiar('producto'), dLegal = limpiar('legal');
LEGAL.forEach(l => fs.writeFileSync(path.join(dLegal, l.slug + '.html'), paginaLegal(l)));
CATS.forEach(c => fs.writeFileSync(path.join(dCat, slug(c) + '.html'), paginaCategoria(c)));
PRODUCTOS.forEach(p => fs.writeFileSync(path.join(RAIZ, urlProd(p).slice(1) + '.html'), paginaProducto(p)));

// Página 404 útil: categorías y vuelta al catálogo
fs.writeFileSync(path.join(RAIZ, '404.html'), cabeza({ titulo: `Página no encontrada | ${MARCA}`, desc: 'La página que buscas no existe o cambió de dirección.', canon: '/404', noindex: true }) + `
<section class="cont no-hay">
  <h1>No encontramos esta página</h1>
  <p>Puede que el producto haya cambiado de nombre o ya no esté en el catálogo. Busca en estas categorías o escríbenos por WhatsApp.</p>
  <div class="ficha-cta"><a class="btn btn-prim" href="/#catalogo">Ir al catálogo</a><a class="btn btn-sec" href="${waLink('Hola, estoy buscando un producto en la web de Electrofuturo')}" target="_blank" rel="noopener">Preguntar por WhatsApp</a></div>
</section>
<section class="cont"><ul class="rejilla rejilla-cat">${CATS.map(c => `<li class="tarj"><a href="${urlCat(c)}"><span class="tarj-nombre">${esc(c)}</span><span class="tarj-precio">${PRODUCTOS.filter(p => p.categoria === c).length} referencias</span></a></li>`).join('')}</ul></section>
` + pie());

// Portal de mayoristas: privado (noindex, fuera del sitemap). Los precios llegan solo con sesión, desde Supabase.
fs.writeFileSync(path.join(RAIZ, 'mayoristas.html'), cabeza({ titulo: `Portal de mayoristas | ${MARCA}`, desc: 'Acceso para clientes mayoristas de Electrofuturo.', canon: '/mayoristas', noindex: true }) + `
<section class="cont may" aria-live="polite">
  <div id="may-entrar" class="may-caja" hidden>
    <h1>Portal de mayoristas</h1>
    <p>Entra con la cuenta que te dio Electrofuturo para ver los precios mayoristas y hacer tu pedido.</p>
    <form id="may-form" class="may-form" novalidate>
      <div class="campo"><label for="may-correo">Correo</label><input id="may-correo" type="email" autocomplete="username" required maxlength="120"></div>
      <div class="campo"><label for="may-clave">Contraseña</label><input id="may-clave" type="password" autocomplete="current-password" required maxlength="72"></div>
      <p id="may-error" class="pqrs-error" role="alert"></p>
      <button class="btn btn-prim" type="submit">Entrar</button>
    </form>
    <p class="may-nota">¿No tienes cuenta o olvidaste la contraseña? <a href="${waLink('Hola, soy cliente mayorista y necesito acceso al portal de Electrofuturo')}" target="_blank" rel="noopener">Escríbenos por WhatsApp</a>.</p>
  </div>
  <div id="may-cargando" class="may-caja"><p>Cargando…</p></div>
  <div id="may-sin" class="may-caja" hidden>
    <h1>Tu cuenta no tiene acceso de mayorista</h1>
    <p>Si eres cliente mayorista, escríbenos y activamos tu cuenta.</p>
    <div class="pqrs-acciones"><a class="btn btn-prim" href="${waLink('Hola, mi cuenta no tiene acceso al portal de mayoristas de Electrofuturo')}" target="_blank" rel="noopener">Escribir por WhatsApp</a><button class="btn btn-sec" type="button" data-may-salir>Cerrar sesión</button></div>
  </div>
  <div id="may-portal" hidden>
    <div class="may-barra">
      <div><span id="may-etiqueta" class="may-etiqueta">Precios mayoristas</span><span id="may-cuenta" class="may-cuenta"></span></div>
      <button class="btn btn-sec" type="button" data-may-salir>Cerrar sesión</button>
    </div>
    <div id="may-enlace" class="may-enlace" hidden>
      <h2>Tu link para clientes</h2>
      <p id="may-enlace-texto" class="may-nota"></p>
      <div class="may-enlace-fila"><input id="may-enlace-url" type="text" readonly aria-label="Tu link para clientes"><button class="btn btn-sec" type="button" data-may-copiar>Copiar</button><a id="may-enlace-wa" class="btn btn-prim" target="_blank" rel="noopener">Compartir por WhatsApp</a></div>
    </div>
    <h1 class="may-titulo">Catálogo mayorista</h1>
    <div class="may-filtros">
      <div class="campo"><label for="may-buscar">Buscar</label><input id="may-buscar" type="search" placeholder="Nombre o código" autocomplete="off"></div>
      <div class="campo"><label for="may-cat">Categoría</label><select id="may-cat"><option value="">Todas</option></select></div>
    </div>
    <div class="may-cuerpo">
      <div><p id="may-conteo" class="may-nota"></p><ul id="may-lista" class="rejilla may-rejilla"></ul></div>
      <aside class="may-pedido" aria-labelledby="may-pedido-t">
        <h2 id="may-pedido-t">Tu pedido</h2>
        <ul id="may-items" class="may-items"></ul>
        <p id="may-total" class="may-total"></p>
        <div class="campo"><label for="may-notas">Notas (opcional)</label><textarea id="may-notas" rows="2" maxlength="400"></textarea></div>
        <button id="may-enviar" class="btn btn-prim" type="button" disabled>Pedir por WhatsApp</button>
        <p class="may-nota">Los precios se confirman por WhatsApp según disponibilidad. Precios en pesos colombianos.</p>
      </aside>
    </div>
    <a id="may-ir" class="btn btn-prim may-ir" href="#may-pedido-t" hidden></a>
  </div>
</section>
<script src="/assets/js/config.js?v=1" defer></script>
<script src="/assets/js/mayoristas.js?v=4" defer></script>
` + pie());


// Marcas aliadas: tarjetas en la pestaña «Marcas» de index.html y una página por marca (/marcas/<slug>).
// La página es una copia de index.html con <base href="/">, sin el hero y con el catálogo filtrado a la marca
// (app.js lee <body data-marca>): correr este script cada vez que cambie index.html.
const fIndex = path.join(RAIZ, 'index.html');
const MARCADORES = /(<!-- MARCAS:INICIO[^>]*-->)[\s\S]*?(<!-- MARCAS:FIN -->)/;
let INDEX = fs.readFileSync(fIndex, 'utf8');
if (!MARCADORES.test(INDEX)) throw new Error('index.html sin los marcadores MARCAS:INICIO / MARCAS:FIN');
const tarjetasMarcas = `    <div class="marcas-grid">
${MARCAS.map(m => `      <a class="marca-card" href="${urlMarca(m)}" style="${varsMarca(m)}">
        <span class="marca-card-logo" style="background:${m.fondo}"><img src="${m.logo.slice(1)}" alt="${esc(m.nombre)}" width="${m.ancho}" height="${m.alto}" loading="lazy" decoding="async"></span>
        <span class="marca-card-pie"><b>${esc(m.nombre)}</b><small>${m.n ? `${m.n} producto${m.n === 1 ? '' : 's'}` : m.servicios ? `${m.servicios.length} servicios` : 'Muy pronto'}</small></span>
      </a>`).join('\n')}
    </div>`;
INDEX = INDEX.replace(MARCADORES, (_, a, b) => `${a}\n${tarjetasMarcas}\n${b}`);
fs.writeFileSync(fIndex, INDEX);
const cambia = (h, re, val) => { if (!re.test(h)) throw new Error('index.html cambió: no encuentro ' + re); return h.replace(re, () => val); };
const dMarcas = limpiar('marcas');
for (const m of MARCAS) {
  const titulo = `${m.nombre} en Ibagué | Marcas aliadas | ${MARCA}`;
  const desc = m.n
    ? recorta(`Productos ${m.nombre} en Electrofuturo, Ibagué: ${m.cats.slice(0, 3).join(', ').toLowerCase()}. Arma tu pedido y envíalo por WhatsApp.`, 158)
    : m.servicios ? recorta(`Servicios de ${m.nombre}, marca aliada de Electrofuturo en Ibagué: ${m.servicios.slice(0, 4).map(s => s.nombre.toLowerCase()).join(', ')} y más.`, 158)
    : `${m.nombre}, marca aliada de Electrofuturo en Ibagué. Pregúntanos por WhatsApp qué productos ${m.nombre} tenemos disponibles.`;
  const waServicio = s => `https://wa.me/${m.whatsapp}?text=${encodeURIComponent(`Hola, los vi en la web de Electrofuturo. Quiero información ${s ? `de *${s.nombre}*` : 'de sus servicios'}.`)}`;
  const portada = `
<section class="marca-portada">
  <div class="wrap marca-portada-in">
    <div class="marca-portada-txt">
      <a class="marca-volver" href="/#marcas">← Todas las marcas</a>
      <p class="eyebrow">Marca aliada</p>
      <h1>${esc(m.nombre)}</h1>
      <p>${m.n ? `Los productos ${esc(m.nombre)} que tenemos en Electrofuturo, organizados por categoría. Agrégalos al pedido y envíalo por WhatsApp.`
        : m.servicios ? `Los servicios de ${esc(m.nombre)} para hacer crecer tu negocio. Elige uno y cotiza directo por WhatsApp.`
        : `Muy pronto vas a encontrar aquí los productos ${esc(m.nombre)}. Mientras tanto, escríbenos y te contamos qué tenemos disponible.`}</p>
      ${m.n ? `<div class="marca-datos"><span><b>${m.n}</b> producto${m.n === 1 ? '' : 's'}</span><span><b>${m.cats.length}</b> categoría${m.cats.length === 1 ? '' : 's'}</span></div>`
        : m.servicios ? `<a class="btn btn-wa" href="${waServicio()}" target="_blank" rel="noopener">Cotizar por WhatsApp</a>`
        : '<a class="btn btn-wa" href="#" data-wa target="_blank" rel="noopener">Preguntar por WhatsApp</a>'}
    </div>
    <div class="marca-logo" style="background:${m.fondo}"><img src="${m.logo}" alt="Logo de ${esc(m.nombre)}" width="${m.ancho}" height="${m.alto}" fetchpriority="high"></div>
  </div>
</section>${!m.servicios ? '' : `
<section class="marca-servicios seccion">
  <div class="wrap">
    <h2>Servicios de ${esc(m.nombre)}</h2>
    <ul class="servicios-grid">
${m.servicios.map(s => `      <li><a class="servicio" href="${waServicio(s)}" target="_blank" rel="noopener">
        <img src="${s.imagen}" alt="" width="720" height="450" loading="lazy" decoding="async">
        <h3><span aria-hidden="true">${s.emoji}</span> ${esc(s.nombre)}</h3>
        <p>${esc(s.texto)}</p>
        <span class="servicio-pie"><b>${esc(s.precio)}</b><span>Cotizar →</span></span>
      </a></li>`).join('\n')}
    </ul>
    <p class="servicios-mas"><a href="${m.sitio}" target="_blank" rel="noopener">Ver qué incluye cada servicio</a> <a href="/#academy">Ver los cursos de servicio técnico</a></p>
  </div>
</section>`}`;
  let h = INDEX.replace(MARCADORES, '');
  h = cambia(h, /^<!--[\s\S]*?-->\s*/, `<!-- Generado por scripts/generar-paginas.mjs a partir de index.html: no editar a mano. -->\n`);
  h = cambia(h, /<head>/, '<head>\n<base href="/">');
  h = cambia(h, /<title>[^<]*<\/title>/, `<title>${esc(titulo)}</title>`);
  h = cambia(h, /<meta name="description" content="[^"]*">/, `<meta name="description" content="${esc(desc)}">${m.n || m.servicios ? '' : '\n<meta name="robots" content="noindex, follow">'}`);
  h = cambia(h, /<link rel="canonical" href="[^"]*">/, `<link rel="canonical" href="${SITIO}${urlMarca(m)}">`);
  h = cambia(h, /<meta property="og:title" content="[^"]*">/, `<meta property="og:title" content="${esc(titulo)}">`);
  h = cambia(h, /<meta property="og:description" content="[^"]*">/, `<meta property="og:description" content="${esc(desc)}">`);
  h = cambia(h, /<meta property="og:url" content="[^"]*">/, `<meta property="og:url" content="${SITIO}${urlMarca(m)}">`);
  h = h.replace(/<script type="application\/ld\+json">[\s\S]*?<\/script>\n?/g, '');
  h = h.replace(/<link rel="preload" as="image" href="assets\/img\/hero[^>]*>\n?/g, '');
  h = cambia(h, /<header class="hero-v"[\s\S]*?<\/header>\n?/, ''); // sin hero no se cargan sus 190 cuadros
  h = cambia(h, /<body>/, `<body class="modo-marca${m.n ? '' : ' marca-vacia'}" data-marca="${esc(m.catalogo.join('|'))}" style="${varsMarca(m)}">`);
  h = cambia(h, /<meta name="theme-color" content="[^"]*">/, `<meta name="theme-color" content="${oscuroMarca(m)}">`);
  h = cambia(h, /<div class="ef-tab" data-tab="catalogo">/, `<div class="ef-tab" data-tab="catalogo">${portada}`);
  if ((h.match(/<h1[\s>]/g) || []).length !== 1) throw new Error(`/marcas/${m.slug}: debe tener un solo h1`);
  fs.writeFileSync(path.join(dMarcas, m.slug + '.html'), h);
}

// Redirecciones 301: si un producto cambia de URL (por ejemplo, al editar su nombre), la vieja apunta a la nueva
const fUrls = path.join(RAIZ, 'scripts/urls-producto.json');
const previas = fs.existsSync(fUrls) ? JSON.parse(fs.readFileSync(fUrls, 'utf8')) : {};
const actuales = Object.fromEntries(PRODUCTOS.map(p => [p.sku, urlProd(p)]));
const vercel = JSON.parse(fs.readFileSync(path.join(RAIZ, 'vercel.json'), 'utf8'));
let redir = (vercel.redirects || []);
for (const [sku, vieja] of Object.entries(previas)) {
  const nueva = actuales[sku] || '/#catalogo'; // producto retirado: al catálogo
  if (vieja !== nueva && !redir.some(r => r.source === vieja)) redir.push({ source: vieja, destination: nueva, permanent: true });
}
// Una redirección no puede apuntar a otra ni tapar una URL vigente
const vigentes = new Set(Object.values(actuales));
redir = redir.filter(r => !vigentes.has(r.source)).map(r => ({ ...r, destination: redir.find(x => x.source === r.destination)?.destination || r.destination }));
if (redir.length) vercel.redirects = redir; else delete vercel.redirects;
fs.writeFileSync(path.join(RAIZ, 'vercel.json'), JSON.stringify(vercel, null, 2) + '\n');
fs.writeFileSync(fUrls, JSON.stringify({ ...previas, ...actuales }, null, 1) + '\n');

// Sitemap
const porUrl = Object.fromEntries(PRODUCTOS.map(p => [urlProd(p), p]));
const urls = [['/', '1.0'], ...CATS.map(c => [urlCat(c), '0.8']), ...PRODUCTOS.map(p => [urlProd(p), '0.6']), ...LEGAL.map(l => ['/legal/' + l.slug, '0.3']), ...MARCAS.filter(m => m.n || m.servicios).map(m => [urlMarca(m), '0.7'])];
fs.writeFileSync(path.join(RAIZ, 'sitemap.xml'), `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:image="http://www.google.com/schemas/sitemap-image/1.1">
${urls.map(([u, pr]) => {
  const p = porUrl[u]; // las fichas de producto llevan su foto, para Google Imágenes
  return `  <url><loc>${SITIO}${u}</loc><lastmod>${HOY}</lastmod><priority>${pr}</priority>${p ? `<image:image><image:loc>${esc(imgAbs(p))}</image:loc></image:image>` : ''}</url>`;
}).join('\n')}
</urlset>
`);

// Autocomprobación: URLs únicas y cada página con un solo h1
const todas = urls.map(u => u[0]);
if (new Set(todas).size !== todas.length) throw new Error('URL repetida en el sitemap');
console.log(`Listo: ${CATS.length} categorías, ${MARCAS.length} marcas, ${PRODUCTOS.length} productos, ${urls.length} URL en el sitemap, ${redir.length} redirecciones.`);
