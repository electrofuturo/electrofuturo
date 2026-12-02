/* Preferencias de cookies y contenido de terceros (Ley 1581 de 2012).
   - Lo necesario funciona siempre; lo opcional (mapa de Google, analítica, publicidad) solo con permiso.
   - Deja listo el modo de consentimiento v2 de Google: todo "denied" hasta que la persona acepte.
     Las etiquetas de Google (Fase 3) deben cargarse después de este archivo y leer window.efConsentimiento.
   - Un iframe con data-consent-src="terceros" solo se carga con permiso, o si la persona pulsa "Cargar". */
(function () {
  var CLAVE = 'ef_consentimiento', VERSION = 1, VIGENCIA_DIAS = 365;
  var CATS = [
    { id: 'terceros', nombre: 'Contenido de terceros', txt: 'El mapa de Google para llegar al local. Google puede guardar sus propias cookies.' },
    { id: 'analitica', nombre: 'Analítica', txt: 'Medir cuántas personas visitan el sitio y qué páginas usan. No se usa por ahora.' },
    { id: 'publicidad', nombre: 'Publicidad', txt: 'Medir anuncios en Google o Meta y mostrarte anuncios relevantes. No se usa por ahora.' }
  ];

  // Modo de consentimiento de Google: por defecto todo negado
  window.dataLayer = window.dataLayer || [];
  function gtag() { window.dataLayer.push(arguments); }
  window.gtag = window.gtag || gtag;
  window.gtag('consent', 'default', {
    ad_storage: 'denied', ad_user_data: 'denied', ad_personalization: 'denied', analytics_storage: 'denied',
    functionality_storage: 'granted', security_storage: 'granted', wait_for_update: 500
  });

  function leer() {
    try {
      var d = JSON.parse(localStorage.getItem(CLAVE) || 'null');
      if (!d || d.v !== VERSION || Date.now() - new Date(d.fecha).getTime() > VIGENCIA_DIAS * 864e5) return null;
      return d;
    } catch (e) { return null; }
  }
  var actual = leer();

  function aplicar(d) {
    window.gtag('consent', 'update', {
      analytics_storage: d.analitica ? 'granted' : 'denied',
      ad_storage: d.publicidad ? 'granted' : 'denied',
      ad_user_data: d.publicidad ? 'granted' : 'denied',
      ad_personalization: d.publicidad ? 'granted' : 'denied'
    });
    if (d.terceros) document.querySelectorAll('iframe[data-consent-src]').forEach(cargarIframe);
    document.dispatchEvent(new CustomEvent('ef:consentimiento', { detail: d }));
  }
  function guardar(d) {
    d.v = VERSION; d.fecha = new Date().toISOString();
    try { localStorage.setItem(CLAVE, JSON.stringify(d)); } catch (e) { }
    actual = d; aplicar(d); cerrarBanner();
  }
  window.efConsentimiento = {
    get: function () { return actual; },
    abrir: abrirPanel
  };

  // ---------- iframes de terceros ----------
  function cargarIframe(f) {
    if (!f.dataset.src) return;
    f.src = f.dataset.src; f.removeAttribute('data-src');
    var aviso = f.parentNode.querySelector('.efc-bloqueo');
    if (aviso) aviso.remove();
  }
  function bloquearIframes() {
    document.querySelectorAll('iframe[data-consent-src]').forEach(function (f) {
      if (actual && actual.terceros) return cargarIframe(f);
      if (f.parentNode.querySelector('.efc-bloqueo')) return;
      var b = document.createElement('div');
      b.className = 'efc-bloqueo';
      b.innerHTML = '<p>' + (f.dataset.consentTxt || 'Este contenido es de un tercero y puede guardar cookies.') + '</p>' +
        '<button type="button" class="efc-btn efc-prim">Cargar ' + (f.dataset.consentNombre || 'contenido') + '</button>' +
        (f.dataset.consentEnlace ? '<a href="' + f.dataset.consentEnlace + '" target="_blank" rel="noopener">Abrir en otra pestaña</a>' : '');
      b.querySelector('button').addEventListener('click', function () { cargarIframe(f); });
      f.parentNode.insertBefore(b, f);
    });
  }

  // ---------- estilos ----------
  var css = '' +
    '.efc-banner{position:fixed;left:16px;bottom:16px;z-index:10000;max-width:420px;background:rgba(10,15,19,.96);color:#E8EEF2;border:1px solid rgba(255,255,255,.12);border-radius:18px;padding:18px 18px 16px;box-shadow:0 18px 50px rgba(0,0,0,.35);font:400 .9rem/1.5 Inter,system-ui,sans-serif}' +
    '.efc-banner p{margin:0 0 12px}.efc-banner a{color:#7FE3F0}' +
    '.efc-acciones{display:flex;flex-wrap:wrap;gap:8px}' +
    '.efc-btn{font:600 .875rem/1 Inter,system-ui,sans-serif;min-height:44px;padding:0 16px;border-radius:999px;border:1px solid rgba(255,255,255,.3);background:transparent;color:#fff;cursor:pointer;flex:1 1 auto}' +
    '.efc-btn:hover{border-color:#fff}.efc-btn:focus-visible{outline:3px solid #19C1D6;outline-offset:2px}' +
    '.efc-prim{background:#fff;color:#0A0F13;border-color:#fff}' +
    '.efc-panel{border:0;border-radius:20px;padding:0;max-width:min(520px,calc(100% - 32px));width:100%;color:#1F2933;font:400 .95rem/1.5 Inter,system-ui,sans-serif;box-shadow:0 30px 80px rgba(0,0,0,.35)}' +
    '.efc-panel::backdrop{background:rgba(10,15,19,.55)}' +
    '.efc-panel form{padding:22px}.efc-panel h2{font:700 1.2rem/1.2 Poppins,system-ui,sans-serif;margin:0 0 6px;color:#1B2126}' +
    '.efc-panel>form>p{margin:0 0 14px;color:#52606D}' +
    '.efc-cat{display:flex;gap:14px;align-items:flex-start;justify-content:space-between;padding:12px 0;border-top:1px solid #E3E8EE}' +
    '.efc-cat b{display:block;color:#1B2126}.efc-cat span{font-size:.85rem;color:#52606D}' +
    '.efc-cat input{appearance:none;-webkit-appearance:none;flex:none;width:46px;height:28px;border-radius:999px;background:#C9D2DA;position:relative;cursor:pointer;margin-top:2px;transition:background .2s}' +
    '.efc-cat input::after{content:"";position:absolute;top:3px;left:3px;width:22px;height:22px;border-radius:50%;background:#fff;box-shadow:0 1px 3px rgba(0,0,0,.3);transition:transform .2s}' +
    '.efc-cat input:checked{background:#0B7A89}.efc-cat input:checked::after{transform:translateX(18px)}' +
    '.efc-cat input:disabled{opacity:.6;cursor:not-allowed}.efc-cat input:focus-visible{outline:3px solid #19C1D6;outline-offset:2px}' +
    '.efc-panel .efc-acciones{margin-top:14px}.efc-panel .efc-btn{color:#1B2126;border-color:#C9D2DA}.efc-panel .efc-btn:hover{border-color:#0B7A89}' +
    '.efc-panel .efc-prim{background:#0B7A89;color:#fff;border-color:#0B7A89}' +
    '.efc-bloqueo{position:absolute;inset:0;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:10px;padding:20px;text-align:center;background:#EEF3F7;color:#1F2933;font:400 .9rem/1.5 Inter,system-ui,sans-serif;z-index:1}' +
    '.efc-bloqueo p{margin:0;max-width:34ch}.efc-bloqueo .efc-btn{flex:none;background:#0B7A89;border-color:#0B7A89;color:#fff}.efc-bloqueo a{color:#0B7A89}' +
    '@media (max-width:560px){.efc-banner{left:12px;right:12px;bottom:12px;max-width:none}}' +
    '@media (prefers-reduced-motion:reduce){.efc-cat input,.efc-cat input::after{transition:none}}';

  // ---------- banner ----------
  var banner = null;
  function mostrarBanner() {
    banner = document.createElement('section');
    banner.className = 'efc-banner';
    banner.setAttribute('aria-label', 'Preferencias de cookies');
    banner.innerHTML = '<p>Guardamos en tu navegador lo necesario para que la tienda funcione. Con tu permiso también cargamos contenido de terceros, como el mapa de Google. <a href="/legal/cookies">Política de cookies</a></p>' +
      '<div class="efc-acciones"><button type="button" class="efc-btn" data-efc="rechazar">Rechazar</button>' +
      '<button type="button" class="efc-btn" data-efc="configurar">Configurar</button>' +
      '<button type="button" class="efc-btn efc-prim" data-efc="aceptar">Aceptar todas</button></div>';
    banner.addEventListener('click', function (e) {
      var b = e.target.closest('[data-efc]');
      if (!b) return;
      if (b.dataset.efc === 'aceptar') guardar({ terceros: true, analitica: true, publicidad: true });
      if (b.dataset.efc === 'rechazar') guardar({ terceros: false, analitica: false, publicidad: false });
      if (b.dataset.efc === 'configurar') abrirPanel();
    });
    document.body.appendChild(banner);
  }
  function cerrarBanner() { if (banner) { banner.remove(); banner = null; } }

  // ---------- panel ----------
  var panel = null;
  function abrirPanel() {
    if (!panel) {
      panel = document.createElement('dialog');
      panel.className = 'efc-panel';
      panel.setAttribute('aria-labelledby', 'efc-titulo');
      panel.innerHTML = '<form method="dialog"><h2 id="efc-titulo">Preferencias de cookies</h2>' +
        '<p>Elige qué permites. Puedes cambiarlo cuando quieras desde el enlace "Configurar cookies" del pie de página.</p>' +
        '<label class="efc-cat"><span><b>Necesarias</b><span>Tu pedido, tu sesión y estas preferencias. Sin ellas la tienda no funciona.</span></span><input type="checkbox" checked disabled></label>' +
        CATS.map(function (c) {
          return '<label class="efc-cat"><span><b>' + c.nombre + '</b><span>' + c.txt + '</span></span><input type="checkbox" role="switch" name="' + c.id + '"></label>';
        }).join('') +
        '<div class="efc-acciones"><button type="button" class="efc-btn" data-efc="rechazar">Rechazar todas</button>' +
        '<button type="button" class="efc-btn" data-efc="guardar">Guardar selección</button>' +
        '<button type="button" class="efc-btn efc-prim" data-efc="aceptar">Aceptar todas</button></div></form>';
      panel.addEventListener('click', function (e) {
        if (e.target === panel) return panel.close();
        var b = e.target.closest('[data-efc]');
        if (!b) return;
        var d = {};
        CATS.forEach(function (c) {
          var v = b.dataset.efc === 'aceptar' ? true : b.dataset.efc === 'rechazar' ? false : panel.querySelector('[name="' + c.id + '"]').checked;
          d[c.id] = v;
        });
        guardar(d);
        panel.close();
      });
      document.body.appendChild(panel);
    }
    CATS.forEach(function (c) { panel.querySelector('[name="' + c.id + '"]').checked = !!(actual && actual[c.id]); });
    if (typeof panel.showModal === 'function') panel.showModal(); else panel.setAttribute('open', '');
  }

  function iniciar() {
    var st = document.createElement('style');
    st.textContent = css;
    document.head.appendChild(st);
    bloquearIframes();
    if (actual) aplicar(actual); else mostrarBanner();
    document.addEventListener('click', function (e) {
      if (e.target.closest('[data-cookies-abrir]')) { e.preventDefault(); abrirPanel(); }
    });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', iniciar); else iniciar();
})();
