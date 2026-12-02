/* Medición preparada, apagada por defecto (Fase 3).
   - Solo carga etiquetas si (1) la persona aceptó la categoría en el panel de cookies y
     (2) hay IDs válidos en las variables de entorno de Vercel (/api/medicion). Sin las dos cosas no sale nada.
   - Con GTM_ID carga Google Tag Manager, que recibe los eventos por dataLayer. Sin GTM, usa gtag.js
     con GA4_ID (analítica) y GOOGLE_ADS_ID (publicidad). META_PIXEL_ID carga el píxel de Meta (publicidad).
   - window.efMedir(evento, datos) registra eventos con nombres de GA4: view_item, add_to_cart, search,
     begin_checkout, generate_lead y contact. Necesita consentimiento.js cargado antes. */
(function () {
  window.dataLayer = window.dataLayer || [];
  var gtag = window.gtag || function () { window.dataLayer.push(arguments); };
  var ids = null, pedidos = null, cargado = {}, modo = null;
  var META = { view_item: 'ViewContent', add_to_cart: 'AddToCart', search: 'Search', begin_checkout: 'InitiateCheckout', generate_lead: 'Lead', contact: 'Contact' };

  function script(src) { var s = document.createElement('script'); s.async = true; s.src = src; document.head.appendChild(s); }
  function obtenerIds() {
    if (!pedidos) pedidos = fetch('/api/medicion', { credentials: 'omit' })
      .then(function (r) { return r.ok ? r.json() : null; })
      .catch(function () { return null; })
      .then(function (d) { ids = d; return d; });
    return pedidos;
  }

  function meta(id) {
    /* Código oficial del píxel de Meta */
    !function (f, b, e, v, n, t, s) { if (f.fbq) return; n = f.fbq = function () { n.callMethod ? n.callMethod.apply(n, arguments) : n.queue.push(arguments); }; if (!f._fbq) f._fbq = n; n.push = n; n.loaded = !0; n.version = '2.0'; n.queue = []; t = b.createElement(e); t.async = !0; t.src = v; s = b.getElementsByTagName(e)[0]; s.parentNode.insertBefore(t, s); }(window, document, 'script', 'https://connect.facebook.net/en_US/fbevents.js');
    window.fbq('init', id);
    window.fbq('track', 'PageView');
  }

  function activar(c) {
    if (window.fbq) window.fbq('consent', c && c.publicidad ? 'grant' : 'revoke');
    if (!c || !(c.analitica || c.publicidad)) return;
    obtenerIds().then(function (d) {
      if (!d) return;
      if (d.gtm) {
        if (!cargado.gtm) { cargado.gtm = modo = 'gtm'; window.dataLayer.push({ 'gtm.start': Date.now(), event: 'gtm.js' }); script('https://www.googletagmanager.com/gtm.js?id=' + d.gtm); }
      } else {
        var ga = d.ga4 && c.analitica, ads = d.ads && c.publicidad;
        if ((ga || ads) && !cargado.gtag) { cargado.gtag = modo = 'gtag'; script('https://www.googletagmanager.com/gtag/js?id=' + (ga ? d.ga4 : d.ads)); gtag('js', new Date()); }
        if (ga && !cargado.ga4) { cargado.ga4 = 1; gtag('config', d.ga4); }
        if (ads && !cargado.ads) { cargado.ads = 1; gtag('config', d.ads); }
      }
      if (d.meta && c.publicidad && !cargado.meta) { cargado.meta = 1; meta(d.meta); }
    });
  }

  window.efMedir = function (evento, datos) {
    datos = datos || {};
    var comercio = datos.items ? { items: datos.items, value: datos.value, currency: datos.currency || 'COP' } : null;
    if (comercio) window.dataLayer.push({ ecommerce: null });
    var obj = { event: evento };
    for (var k in datos) if (k !== 'items' && k !== 'value' && k !== 'currency') obj[k] = datos[k];
    if (comercio) obj.ecommerce = comercio;
    window.dataLayer.push(obj); // lo lee GTM, incluso si se carga después del consentimiento
    if (modo === 'gtag') gtag('event', evento, datos);
    if (window.fbq && META[evento]) {
      var p = {};
      if (datos.value) { p.value = datos.value; p.currency = datos.currency || 'COP'; }
      if (datos.items) { p.content_ids = datos.items.map(function (i) { return i.item_id; }); p.content_type = 'product'; }
      if (datos.search_term) p.search_string = datos.search_term;
      window.fbq('track', META[evento], p);
    }
  };

  // Clics a WhatsApp desde enlaces (botones flotantes, fichas, contacto)
  document.addEventListener('click', function (e) {
    var a = e.target.closest && e.target.closest('a[href*="wa.me/"]');
    if (a) window.efMedir('contact', { method: 'whatsapp', link_url: a.pathname, page_path: location.pathname });
  });

  // Ficha de producto estática: view_item con los datos del JSON-LD de la página
  document.querySelectorAll('script[type="application/ld+json"]').forEach(function (s) {
    try {
      var o = JSON.parse(s.textContent);
      if (o['@type'] !== 'Product') return;
      window.efMedir('view_item', {
        value: o.offers ? Number(o.offers.price) : undefined,
        items: [{ item_id: o.sku, item_name: o.name, item_brand: o.brand && o.brand.name, item_category: String(o.category || '').split(' > ')[0], price: o.offers ? Number(o.offers.price) : undefined }]
      });
    } catch (err) { }
  });

  activar(window.efConsentimiento && window.efConsentimiento.get());
  document.addEventListener('ef:consentimiento', function (e) { activar(e.detail); });
})();
