/* Portal de mayoristas (/mayoristas).
   Inicia sesión con Supabase Auth (correo y contraseña). Los precios mayoristas salen de
   ef_precios_mayoristas, que la base solo entrega a cuentas con rol mayorista, asesor autorizado
   o admin (reglas de acceso por fila). El catálogo es el público del portal admin (public/catalog).
   También atiende /c/<código> (revendedor.html, con data-revendedor): sin sesión, la base devuelve solo
   los precios finales de ese revendedor (ef_catalogo_revendedor) y el pedido va a su WhatsApp. */
(() => {
  // Mismo proyecto y misma clave pública (anon) que admin.html. No es secreta: los permisos los da la base.
  const SUPA = { url: 'https://etbmoehmjrgkzincqmis.supabase.co', key: 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImV0Ym1vZWhtanJna3ppbmNxbWlzIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTA3Nzg1MjcsImV4cCI6MjEwNjM1NDUyN30.3mw7kw6PBFMPdrVScHWaH6iLBEDj7XgRycOCt2Gz8yY' };
  const CLAVE = 'ef_mayorista_sesion', MAX_SESION = 12 * 3600e3;
  const $ = s => document.querySelector(s);
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const money = n => '$' + Math.round(n).toLocaleString('es-CO');
  const ST = { ses: null, productos: [], precios: new Map(), pedido: new Map(), fallos: 0, bloqueo: 0, rev: null };
  const CATALOGO = 'ep_store?path=eq.public%2Fcatalog&select=data';
  // Página del link: código de /c/<código>; '' si la URL no trae uno válido. null = portal con sesión.
  const LINK = document.querySelector('[data-revendedor]') ? ((location.pathname.match(/^\/c\/([a-z0-9]{10,16})\/?$/) || [])[1] || '') : null;

  function mostrar(id) { ['may-entrar', 'may-cargando', 'may-sin', 'may-portal'].forEach(x => { $('#' + x).hidden = x !== id; }); }
  function leerSesion() {
    try { const s = JSON.parse(localStorage.getItem(CLAVE) || 'null'); if (s && s.at && Date.now() - s.inicio < MAX_SESION) return s; } catch (e) { }
    localStorage.removeItem(CLAVE); return null;
  }
  async function auth(grant, body) {
    const r = await fetch(SUPA.url + '/auth/v1/token?grant_type=' + grant, { method: 'POST', headers: { apikey: SUPA.key, 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
    const j = await r.json().catch(() => ({}));
    if (!r.ok) throw Object.assign(new Error(j.error_description || j.msg || 'No se pudo iniciar sesión'), { status: r.status });
    return { at: j.access_token, rt: j.refresh_token, exp: Date.now() + ((j.expires_in || 3600) - 60) * 1000, email: j.user && j.user.email };
  }
  async function token() {
    if (!ST.ses) return null;
    if (Date.now() - ST.ses.inicio >= MAX_SESION) { salir(); return null; }
    if (Date.now() > ST.ses.exp) {
      try { ST.ses = { ...(await auth('refresh_token', { refresh_token: ST.ses.rt })), inicio: ST.ses.inicio }; localStorage.setItem(CLAVE, JSON.stringify(ST.ses)); }
      catch (e) { salir(); return null; }
    }
    return ST.ses.at;
  }
  async function api(ruta, opciones = {}) {
    const t = await token(); if (!t) throw new Error('sesion');
    const r = await fetch(SUPA.url + '/rest/v1/' + ruta, { ...opciones, headers: { apikey: SUPA.key, Authorization: 'Bearer ' + t, 'Content-Type': 'application/json' } });
    if (r.status === 401) { salir(); throw new Error('sesion'); }
    if (!r.ok) throw new Error('api ' + r.status);
    return r.json();
  }
  function salir() {
    const t = ST.ses && ST.ses.at;
    if (t) fetch(SUPA.url + '/auth/v1/logout', { method: 'POST', headers: { apikey: SUPA.key, Authorization: 'Bearer ' + t } }).catch(() => { });
    ST.ses = null; ST.precios = new Map(); ST.pedido = new Map(); localStorage.removeItem(CLAVE);
    $('#may-lista').innerHTML = ''; $('#may-items').innerHTML = ''; $('#may-clave').value = '';
    mostrar('may-entrar');
  }

  // Sin sesión (página del link): solo la clave pública; la función de la base decide qué devolver.
  async function anon(ruta, body) {
    const r = await fetch(SUPA.url + '/rest/v1/' + ruta, { method: body ? 'POST' : 'GET', headers: { apikey: SUPA.key, Authorization: 'Bearer ' + SUPA.key, 'Content-Type': 'application/json' }, body });
    if (!r.ok) throw new Error('api ' + r.status);
    return r.json();
  }
  function enlace(r) {
    const caja = $('#may-enlace'); if (!caja) return;
    caja.hidden = !(r && r.activo);
    if (caja.hidden) return;
    const url = location.origin + '/c/' + r.codigo;
    $('#may-enlace-url').value = url;
    $('#may-enlace-texto').textContent = `Quien abra este link ve el precio ${r.base === 'publico' ? 'público' : 'mayorista'} + ${Number(r.pct).toLocaleString('es-CO')} %, redondeado a la centena, y te pide por WhatsApp a ti.`;
    $('#may-enlace-wa').href = 'https://wa.me/?text=' + encodeURIComponent('Mira mi catálogo con precios: ' + url);
  }
  async function cargarLink() {
    mostrar('may-cargando');
    try {
      const j = LINK && await anon('rpc/ef_catalogo_revendedor', JSON.stringify({ p_codigo: LINK }));
      if (!j) return mostrar('may-entrar');
      ST.rev = { nombre: String(j.nombre || ''), whatsapp: String(j.whatsapp || '') };
      armar(Object.entries(j.precios || {}), await anon(CATALOGO));
      $('#may-cuenta').textContent = ST.rev.nombre;
      document.querySelectorAll('[data-rev-nombre]').forEach(e => { e.textContent = ST.rev.nombre; });
      document.title = 'Catálogo de ' + ST.rev.nombre + ' | Electrofuturo';
      mostrar('may-portal'); pintar(); pintarPedido();
    } catch (e) { mostrar('may-entrar'); }
  }
  // precios: [[sku, valor]]; null = el precio público del mismo catálogo.
  function armar(precios, cat, sufijo) {
    const items = (cat[0] && cat[0].data && cat[0].data.items) || {};
    if (!precios) precios = Object.entries(items).filter(([, p]) => p && Number(p.price) > 0).map(([sku, p]) => [sku, p.price]);
    ST.precios = new Map(precios.map(([sku, v]) => [sku, Number(v)]));
    ST.sufijo = sufijo || '';
      ST.productos = Object.entries(items).filter(([, p]) => p && !p.hidden && p.name)
        .map(([sku, p]) => ({ sku, nombre: String(p.name), cat: String(p.cat || 'Otros'), img: /^https:\/\//.test(p.img || '') ? p.img : '', agotado: !!p.agotado }))
        .sort((a, b) => (ST.precios.has(b.sku) - ST.precios.has(a.sku)) || a.nombre.localeCompare(b.nombre, 'es'));
    const cats = [...new Set(ST.productos.map(p => p.cat))].sort((a, b) => a.localeCompare(b, 'es'));
    $('#may-cat').innerHTML = '<option value="">Todas</option>' + cats.map(c => `<option>${esc(c)}</option>`).join('');
  }

  async function cargar() {
    mostrar('may-cargando');
    try {
      // La base decide: mayorista, admin, asesor autorizado o revendedor con base mayorista.
      // Un revendedor con base público no ve precios mayoristas: compra al precio público.
      const [ve, rev] = await Promise.all([api('rpc/ef_ve_mayoristas', { method: 'POST', body: '{}' }),
        api('ef_revendedores?select=codigo,base,pct,activo').catch(e => { if (e.message === 'sesion') throw e; return []; })]);
      const r = rev[0];
      if (ve !== true && !(r && r.activo)) return mostrar('may-sin');
      const [precios, cat] = await Promise.all([ve === true ? api('ef_precios_mayoristas?select=sku,precio') : null, api(CATALOGO)]);
      armar(precios && precios.map(p => [p.sku, p.precio]), cat, ve === true ? 'mayorista' : 'público');
      $('#may-etiqueta').textContent = ve === true ? 'Precios mayoristas' : 'Precios al público';
      $('#may-cuenta').textContent = ST.ses.email || '';
      enlace(r);
      mostrar('may-portal'); pintar(); pintarPedido();
    } catch (e) {
      if (e.message === 'sesion') return;
      mostrar('may-entrar'); $('#may-error').textContent = 'No pudimos cargar el catálogo. Intenta de nuevo en un momento.';
    }
  }

  function pintar() {
    const q = $('#may-buscar').value.trim().toLowerCase(), c = $('#may-cat').value;
    const lista = ST.productos.filter(p => (!c || p.cat === c) && (!q || (p.nombre + ' ' + p.sku).toLowerCase().includes(q)));
    $('#may-conteo').textContent = lista.length + (lista.length === 1 ? ' producto' : ' productos');
    $('#may-lista').innerHTML = lista.slice(0, 240).map(p => {
      const pr = ST.precios.get(p.sku);
      return `<li class="tarj may-tarj"><div>
        <div class="tarj-foto">${p.img ? `<img src="${esc(p.img)}" alt="" width="200" height="200" loading="lazy" referrerpolicy="no-referrer">` : ''}</div>
        <span class="tarj-marca">${esc(p.sku)}</span>
        <span class="tarj-nombre">${esc(p.nombre)}</span>
        ${pr ? `<span class="tarj-precio">${money(pr)}${ST.sufijo ? ' <small>' + ST.sufijo + '</small>' : ''}</span>` : '<span class="may-consultar">Consultar precio</span>'}
        ${p.agotado ? '<span class="may-agotado">Agotado</span>' : `<button class="btn btn-sec may-agregar" type="button" data-sku="${esc(p.sku)}" aria-label="Agregar ${esc(p.nombre)} al pedido">Agregar</button>`}
      </div></li>`;
    }).join('') || '<li class="may-nota">No hay productos con ese filtro.</li>';
  }
  function pintarPedido() {
    const filas = [...ST.pedido.entries()].map(([sku, n]) => ({ p: ST.productos.find(x => x.sku === sku), n, pr: ST.precios.get(sku) })).filter(x => x.p);
    $('#may-items').innerHTML = filas.map(({ p, n, pr }) => `<li><div><strong>${esc(p.nombre)}</strong><span>${esc(p.sku)} · ${pr ? money(pr) + ' c/u' : 'Consultar precio'}</span></div>
      <div class="may-cant"><button type="button" data-menos="${esc(p.sku)}" aria-label="Quitar una unidad de ${esc(p.nombre)}">−</button><span aria-live="polite">${n}</span><button type="button" data-mas="${esc(p.sku)}" aria-label="Agregar una unidad de ${esc(p.nombre)}">+</button></div></li>`).join('')
      || '<li class="may-nota">Aún no has agregado productos.</li>';
    const total = filas.reduce((a, x) => a + (x.pr || 0) * x.n, 0), sinPrecio = filas.some(x => !x.pr);
    $('#may-total').textContent = filas.length ? 'Total: ' + money(total) + (sinPrecio ? ' + productos por cotizar' : '') : '';
    $('#may-enviar').disabled = !filas.length;
    const uds = filas.reduce((a, x) => a + x.n, 0), ir = $('#may-ir');
    ir.hidden = !uds; ir.textContent = 'Ver pedido · ' + uds + (uds === 1 ? ' unidad' : ' unidades');
  }
  function cambiar(sku, d) {
    const n = Math.max(0, Math.min(9999, (ST.pedido.get(sku) || 0) + d));
    if (n) ST.pedido.set(sku, n); else ST.pedido.delete(sku);
    pintarPedido();
  }
  function enviar() {
    const filas = [...ST.pedido.entries()].map(([sku, n]) => ({ p: ST.productos.find(x => x.sku === sku), n, pr: ST.precios.get(sku) })).filter(x => x.p);
    if (!filas.length) return;
    const total = filas.reduce((a, x) => a + (x.pr || 0) * x.n, 0), notas = $('#may-notas').value.trim();
    const txt = [ST.rev ? '*PEDIDO · CATÁLOGO DE ' + ST.rev.nombre.toUpperCase() + '*' : '*PEDIDO MAYORISTA ELECTROFUTURO*', ST.rev ? null : 'Cuenta: ' + (ST.ses.email || ''), '', '*Productos*',
      ...filas.map(x => `• ${x.n}× ${x.p.nombre}\n   ${x.p.sku} — ${x.pr ? money(x.pr) + ' c/u' : 'consultar precio'}`), '',
      `*Total: ${money(total)}*${filas.some(x => !x.pr) ? ' + productos por cotizar' : ''}`, notas ? '*Notas:* ' + notas : null].filter(s => s !== null).join('\n');
    const wa = ST.rev ? ST.rev.whatsapp : (typeof EF_CONFIG !== 'undefined' && EF_CONFIG.WHATSAPP) || '573134135751';
    window.open('https://wa.me/' + wa + '?text=' + encodeURIComponent(txt), '_blank', 'noopener');
  }

  document.addEventListener('DOMContentLoaded', () => {
    if (LINK === null) $('#may-form').addEventListener('submit', async e => {
      e.preventDefault();
      const err = $('#may-error'), correo = $('#may-correo').value.trim(), clave = $('#may-clave').value;
      err.textContent = '';
      if (Date.now() < ST.bloqueo) { err.textContent = `Demasiados intentos. Espera ${Math.ceil((ST.bloqueo - Date.now()) / 1000)} segundos.`; return; }
      if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(correo) || !clave) { err.textContent = 'Escribe tu correo y tu contraseña.'; return; }
      const btn = e.submitter || $('#may-form button'); btn.disabled = true;
      try {
        ST.ses = { ...(await auth('password', { email: correo, password: clave })), inicio: Date.now() };
        localStorage.setItem(CLAVE, JSON.stringify(ST.ses)); ST.fallos = 0; $('#may-clave').value = '';
        await cargar();
      } catch (x) {
        ST.fallos++; if (ST.fallos >= 5) ST.bloqueo = Date.now() + Math.min(300, 30 * (ST.fallos - 4)) * 1000;
        err.textContent = x.status === 429 ? 'Demasiados intentos. Espera unos minutos.' : 'Correo o contraseña incorrectos.';
      } finally { btn.disabled = false; }
    });
    document.addEventListener('click', e => {
      const t = e.target.closest('button'); if (!t) return;
      if (t.hasAttribute('data-may-salir')) return salir();
      if (t.dataset.sku) { cambiar(t.dataset.sku, 1); t.textContent = 'Agregado ✓'; setTimeout(() => { t.textContent = 'Agregar'; }, 1200); return; }
      if (t.dataset.mas) return cambiar(t.dataset.mas, 1);
      if (t.dataset.menos) return cambiar(t.dataset.menos, -1);
      if (t.id === 'may-enviar') return enviar();
      if (t.hasAttribute('data-may-copiar')) { const i = $('#may-enlace-url'); i.select(); (navigator.clipboard ? navigator.clipboard.writeText(i.value) : Promise.reject()).then(() => { t.textContent = 'Copiado ✓'; setTimeout(() => { t.textContent = 'Copiar'; }, 1500); }).catch(() => document.execCommand('copy')); }
    });
    let espera; $('#may-buscar').addEventListener('input', () => { clearTimeout(espera); espera = setTimeout(pintar, 200); });
    $('#may-cat').addEventListener('change', pintar);
    if (LINK !== null) return cargarLink();
    ST.ses = leerSesion();
    if (ST.ses) cargar(); else mostrar('may-entrar');
  });
})();
