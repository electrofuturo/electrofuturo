/* Formulario de PQRS (/legal/pqrs): valida, arma el mensaje y lo abre en WhatsApp o en el correo.
   No guarda nada en el sitio; el registro con radicado en base de datos llega con Supabase (Fase 4B). */
(function () {
  var f = document.getElementById('pqrs');
  if (!f) return;
  var $ = function (id) { return document.getElementById(id); };
  var err = $('pq-error');

  function referencia() {
    var d = new Date(), p = function (n) { return String(n).padStart(2, '0'); };
    return 'PQRS-' + d.getFullYear() + p(d.getMonth() + 1) + p(d.getDate()) + '-' + p(d.getHours()) + p(d.getMinutes()) + p(d.getSeconds());
  }

  function validar() {
    var faltan = [];
    [['pq-tipo', 'el tipo de solicitud'], ['pq-nombre', 'tu nombre'], ['pq-doc', 'tu cédula o NIT'],
     ['pq-tel', 'tu WhatsApp o teléfono'], ['pq-msj', 'el mensaje']].forEach(function (c) {
      var el = $(c[0]), vacio = !el.value.trim();
      el.setAttribute('aria-invalid', vacio ? 'true' : 'false');
      if (vacio) faltan.push(c[1]);
    });
    var tel = $('pq-tel').value.replace(/\D/g, '');
    if ($('pq-tel').value.trim() && tel.length < 7) { faltan.push('un teléfono válido'); $('pq-tel').setAttribute('aria-invalid', 'true'); }
    var correo = $('pq-correo').value.trim();
    if (correo && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(correo)) { faltan.push('un correo válido'); $('pq-correo').setAttribute('aria-invalid', 'true'); }
    if (!$('pq-datos').checked) faltan.push('la autorización de tratamiento de datos');
    if (faltan.length) {
      err.textContent = 'Falta ' + faltan.join(', ') + '.';
      err.hidden = false;
      var primero = f.querySelector('[aria-invalid="true"]') || $('pq-datos');
      primero.focus();
      return false;
    }
    err.hidden = true;
    return true;
  }

  function mensaje(ref) {
    var v = function (id) { return $(id).value.trim(); };
    return [
      'Solicitud ' + ref,
      'Tipo: ' + v('pq-tipo'),
      'Nombre: ' + v('pq-nombre'),
      'Cédula o NIT: ' + v('pq-doc'),
      'Teléfono: ' + v('pq-tel'),
      v('pq-correo') ? 'Correo: ' + v('pq-correo') : null,
      v('pq-pedido') ? 'Pedido o factura: ' + v('pq-pedido') : null,
      '',
      v('pq-msj'),
      '',
      'Autorizo el tratamiento de mis datos para atender esta solicitud.'
    ].filter(function (l) { return l !== null; }).join('\n');
  }

  function enviar(porCorreo) {
    if (!validar()) return;
    var ref = referencia(), txt = mensaje(ref);
    var url = porCorreo
      ? 'mailto:' + f.dataset.correo + '?subject=' + encodeURIComponent('PQRS ' + ref + ' - ' + $('pq-tipo').value) + '&body=' + encodeURIComponent(txt)
      : 'https://wa.me/' + f.dataset.wa + '?text=' + encodeURIComponent(txt);
    $('pq-radicado').textContent = ref;
    $('pq-ok').hidden = false;
    window.open(url, porCorreo ? '_self' : '_blank', 'noopener');
    $('pq-ok').scrollIntoView({ block: 'center' });
  }

  f.addEventListener('submit', function (e) { e.preventDefault(); enviar(false); });
  $('pq-correo-btn').addEventListener('click', function () { enviar(true); });
  f.addEventListener('input', function (e) { if (e.target.getAttribute('aria-invalid') === 'true' && e.target.value.trim()) e.target.setAttribute('aria-invalid', 'false'); });
})();
