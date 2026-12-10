/* ============================================================
   ELECTROFUTURO — Imagen de pedido o cotización (tipo remisión)
   EFRemision.generar(datos) → Promise<Blob PNG>
   EFRemision.enviar({ blob, archivo, texto, numero, ventana }) comparte la
   imagen (celular) o la descarga y abre el chat de WhatsApp (computador).
   WhatsApp no deja adjuntar archivos desde un enlace wa.me: por eso en el
   computador la imagen se descarga y el cliente la adjunta en el chat.
   ============================================================ */
(function () {
  const W = 1080, M = 64;
  const C = { tinta: '#1B2126', gris: '#6A737B', linea: '#DFE4E8', niebla: '#F1F4F6', cian: '#19C1D6', hondo: '#0E93A5', azul: '#2F6BFF' };
  const plata = n => n == null ? 'Por confirmar' : '$' + Math.round(n).toLocaleString('es-CO');
  const fuente = (() => { try { return getComputedStyle(document.body).fontFamily || 'system-ui, sans-serif'; } catch (e) { return 'system-ui, sans-serif'; } })();
  const f = (peso, tam) => `${peso} ${tam}px ${fuente}`;

  function cargarImg(src) {
    return new Promise(res => { const i = new Image(); i.onload = () => res(i); i.onerror = () => res(null); i.src = src; });
  }
  // Parte el texto en líneas que caben en «ancho»
  function lineas(ctx, txt, ancho, max = 3) {
    const pal = String(txt || '').split(/\s+/), out = [];
    let l = '';
    pal.forEach(p => { const t = l ? l + ' ' + p : p; if (ctx.measureText(t).width > ancho && l) { out.push(l); l = p; } else l = t; });
    if (l) out.push(l);
    if (out.length > max) { out.length = max; out[max - 1] = out[max - 1].replace(/\s*\S*$/, '') + '…'; }
    return out;
  }

  function dibujar(ctx, d, logo) {
    let y = 0;
    // Encabezado
    ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, W, 9999);
    ctx.fillStyle = C.cian; ctx.fillRect(0, 0, W, 14);
    y = 56;
    if (logo) { const h = 56, w = logo.width * h / logo.height; ctx.drawImage(logo, M, y, Math.min(w, 460), h); }
    else { ctx.fillStyle = C.tinta; ctx.font = f(800, 44); ctx.fillText('Electrofuturo', M, y + 44); }
    ctx.textAlign = 'right';
    ctx.fillStyle = C.hondo; ctx.font = f(800, 40); ctx.fillText(d.tipo, W - M, y + 30);
    ctx.fillStyle = C.tinta; ctx.font = f(700, 26); ctx.fillText(d.numero, W - M, y + 66);
    ctx.fillStyle = C.gris; ctx.font = f(400, 22);
    ctx.fillText(d.fecha.toLocaleString('es-CO', { day: 'numeric', month: 'long', year: 'numeric', hour: '2-digit', minute: '2-digit' }), W - M, y + 98);
    ctx.textAlign = 'left';
    y += 96;
    ctx.fillStyle = C.tinta; ctx.font = f(700, 26); ctx.fillText(d.vende.titulo, M, y);
    ctx.fillStyle = C.gris; ctx.font = f(400, 21);
    (d.vende.lineas || []).forEach(t => { y += 30; ctx.fillText(t, M, y); });
    y += 34;
    ctx.fillStyle = C.linea; ctx.fillRect(M, y, W - 2 * M, 2);

    // Datos del cliente y del pedido
    const datos = [
      ['Cliente', d.cliente && d.cliente.nombre], ['WhatsApp', d.cliente && d.cliente.telefono],
      ['Ciudad', d.cliente && d.cliente.ciudad], ['Dirección', d.cliente && d.cliente.direccion],
      ['Entrega', d.entrega], ['Pago', d.pago], ['Asesor', d.asesor], ['Notas', d.notas]
    ].filter(([, v]) => v);
    if (datos.length) {
      y += 24;
      const col = (W - 2 * M) / 2;
      datos.forEach(([k, v], i) => {
        const x = M + (i % 2) * col;
        if (i % 2 === 0 && i) y += 64;
        ctx.fillStyle = C.gris; ctx.font = f(600, 18); ctx.fillText(k.toUpperCase(), x, y + 18);
        ctx.fillStyle = C.tinta; ctx.font = f(500, 23); ctx.fillText(lineas(ctx, v, col - 24, 1)[0], x, y + 48);
      });
      y += 82;
      ctx.fillStyle = C.linea; ctx.fillRect(M, y, W - 2 * M, 2);
    }

    // Tabla de productos
    y += 22;
    const xC = M, xP = M + 90, xU = W - M - 250, xT = W - M;
    ctx.fillStyle = C.niebla; ctx.fillRect(M, y, W - 2 * M, 48);
    ctx.fillStyle = C.gris; ctx.font = f(700, 18);
    ctx.fillText('CANT.', xC + 14, y + 31); ctx.fillText('PRODUCTO', xP, y + 31);
    ctx.textAlign = 'right'; ctx.fillText('V. UNITARIO', xU + 120, y + 31); ctx.fillText('TOTAL', xT - 14, y + 31); ctx.textAlign = 'left';
    y += 48;
    d.items.forEach((it, i) => {
      ctx.font = f(600, 23);
      const ls = lineas(ctx, it.nombre, xU - xP - 140, 2), alto = 22 + ls.length * 30 + 30;
      if (i % 2) { ctx.fillStyle = '#FAFBFC'; ctx.fillRect(M, y, W - 2 * M, alto); }
      ctx.fillStyle = C.tinta; ctx.font = f(700, 24); ctx.fillText(String(it.qty), xC + 14, y + 44);
      ctx.font = f(600, 23); ls.forEach((t, k) => ctx.fillText(t, xP, y + 44 + k * 30));
      ctx.fillStyle = C.gris; ctx.font = f(400, 19); ctx.fillText(it.sku, xP, y + 44 + ls.length * 30);
      ctx.textAlign = 'right'; ctx.fillStyle = C.tinta; ctx.font = f(500, 23);
      ctx.fillText(plata(it.precio), xU + 120, y + 44);
      ctx.font = f(700, 23); ctx.fillText(it.precio == null ? '—' : plata(it.precio * it.qty), xT - 14, y + 44);
      ctx.textAlign = 'left';
      y += alto;
      ctx.fillStyle = C.linea; ctx.fillRect(M, y, W - 2 * M, 1);
    });

    // Totales
    y += 20;
    const fila = (k, v, fuerte) => {
      y += fuerte ? 52 : 38;
      ctx.textAlign = 'right';
      ctx.fillStyle = fuerte ? C.tinta : C.gris; ctx.font = f(fuerte ? 800 : 500, fuerte ? 30 : 22); ctx.fillText(k, xU, y);
      ctx.fillStyle = C.tinta; ctx.fillText(v, xT - 14, y);
      ctx.textAlign = 'left';
    };
    fila('Subtotal', plata(d.subtotal));
    if (d.descuento) fila(`Descuento (${d.descuentoPct} %)`, '− ' + plata(d.descuento));
    if (d.envio) fila('Envío', plata(d.envio));
    fila('TOTAL', plata(d.total), true);
    if (d.items.some(it => it.precio == null)) {
      y += 34; ctx.fillStyle = C.hondo; ctx.font = f(500, 20); ctx.textAlign = 'right';
      ctx.fillText('Los productos «Por confirmar» se cotizan por WhatsApp.', xT - 14, y); ctx.textAlign = 'left';
    }

    // Datos de pago
    if (d.cuentas && d.cuentas.length) {
      y += 40;
      const alto = 64 + Math.ceil(d.cuentas.length / 2) * 64;
      ctx.fillStyle = '#E7F8FB'; ctx.fillRect(M, y, W - 2 * M, alto);
      ctx.fillStyle = C.hondo; ctx.font = f(800, 22); ctx.fillText('DATOS DE PAGO', M + 24, y + 40);
      const col = (W - 2 * M - 48) / 2;
      d.cuentas.forEach(([k, v], i) => {
        const x = M + 24 + (i % 2) * col, yy = y + 64 + Math.floor(i / 2) * 64;
        ctx.fillStyle = C.gris; ctx.font = f(600, 17); ctx.fillText(k.toUpperCase(), x, yy + 16);
        ctx.fillStyle = C.tinta; ctx.font = f(700, 23); ctx.fillText(v, x, yy + 44);
      });
      y += alto;
    }

    // Pie
    y += 40;
    ctx.fillStyle = C.gris; ctx.font = f(400, 19);
    lineas(ctx, d.pie, W - 2 * M, 4).forEach(t => { ctx.fillText(t, M, y); y += 28; });
    y += 18;
    ctx.fillStyle = C.cian; ctx.fillRect(0, y, W, 10);
    return y + 10;
  }

  async function generar(d) {
    const logo = await cargarImg('/assets/img/marca/logo-nav.webp');
    if (document.fonts && document.fonts.ready) await document.fonts.ready;
    const borrador = document.createElement('canvas'); borrador.width = W; borrador.height = 1200 + d.items.length * 140;
    const alto = dibujar(borrador.getContext('2d'), d, logo);
    const c = document.createElement('canvas'); c.width = W; c.height = alto;
    c.getContext('2d').drawImage(borrador, 0, 0);
    return new Promise(res => c.toBlob(res, 'image/png'));
  }

  const esCelular = () => matchMedia('(pointer: coarse)').matches;
  const chat = (numero, texto) => `https://wa.me/${numero}?text=${encodeURIComponent(texto)}`;
  function descargar(blob, archivo) {
    const u = URL.createObjectURL(blob), a = document.createElement('a');
    a.href = u; a.download = archivo; document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(u), 4000);
  }
  // «ventana» se abre antes de generar la imagen (en el clic) para que el navegador no la bloquee.
  async function enviar({ blob, archivo, texto, numero, ventana }) {
    const file = new File([blob], archivo, { type: 'image/png' });
    if (esCelular() && navigator.canShare && navigator.canShare({ files: [file] })) {
      if (ventana) ventana.close();
      try { await navigator.share({ files: [file], text: texto }); return 'compartido'; }
      catch (e) { if (e.name === 'AbortError') return 'cancelado'; }
    }
    descargar(blob, archivo);
    if (ventana && !ventana.closed) ventana.location.href = chat(numero, texto);
    else window.open(chat(numero, texto), '_blank');
    return 'descargado';
  }

  window.EFRemision = { generar, enviar, descargar, chat, esCelular };
})();
