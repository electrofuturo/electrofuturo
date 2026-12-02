// Textos legales de Electrofuturo (Colombia). Los usa scripts/generar-paginas.mjs para crear /legal/*.
// BORRADOR: todo esto debe revisarlo un abogado antes de darlo por definitivo.
// Lo que no está en el sitio se marca con pend('...') y se ve resaltado en la página.

export const BORRADOR = true; // poner en false cuando el abogado apruebe los textos
export const VIGENCIA = '2 de diciembre de 2026';

const pend = t => `<mark class="pend">[Pendiente: ${t}]</mark>`;

// Datos del certificado de matrícula mercantil (Cámara de Comercio de Ibagué, expedido el 20/05/2025)
export const EMPRESA = {
  nombre: 'Electrofuturo',
  razon: 'Luz Estrella Acosta Pimiento', // persona natural, propietaria del establecimiento
  nit: '38259012-1',
  matricula: 'Persona natural n.º 349739 y establecimiento Electrofuturo n.º 349740, Cámara de Comercio de Ibagué',
  direccion: 'Cra. 6 #18-49, Local 3, Edificio Belvedere, Ibagué, Tolima',
  correo: 'electrofuturo1hora@gmail.com',
  telefono: '313 255 4289', // WhatsApp principal (gerencia)
  telefono2: '313 215 7690', // WhatsApp secundario; también atiende las solicitudes sobre datos personales
  cartera: '321 915 8107',
  horario: 'lunes a viernes de 8 a.m. a 6 p.m. y sábados de 8 a.m. a 2 p.m.',
};
const E = EMPRESA;
const SIC = '<a href="https://www.sic.gov.co" target="_blank" rel="noopener">Superintendencia de Industria y Comercio (www.sic.gov.co)</a>';
const contacto = `WhatsApp ${E.telefono} o ${E.telefono2}, correo <a href="mailto:${E.correo}">${E.correo}</a> o en el local de ${E.direccion} (${E.horario})`;

const empresaBloque = `<dl class="legal-datos">
  <dt>Nombre comercial</dt><dd>${E.nombre}</dd>
  <dt>Titular</dt><dd>${E.razon} (persona natural)</dd>
  <dt>NIT</dt><dd>${E.nit}</dd>
  <dt>Matrícula mercantil</dt><dd>${E.matricula}</dd>
  <dt>Dirección del local</dt><dd>${E.direccion} ${pend('confirmar que coincida con la dirección del establecimiento registrada en la Cámara de Comercio')}</dd>
  <dt>Correo</dt><dd><a href="mailto:${E.correo}">${E.correo}</a></dd>
  <dt>WhatsApp</dt><dd>${E.telefono} (principal) · ${E.telefono2}</dd>
  <dt>Horario</dt><dd>${E.horario[0].toUpperCase() + E.horario.slice(1)}</dd>
</dl>`;

export const PAGINAS = [
  {
    slug: 'tratamiento-de-datos',
    titulo: 'Política de tratamiento de datos personales',
    corto: 'Tratamiento de datos',
    desc: 'Cómo Electrofuturo recoge, usa y protege tus datos personales según la Ley 1581 de 2012, y cómo ejercer tus derechos de consulta y reclamo.',
    html: `
<p>Esta política cumple la Ley 1581 de 2012 y el Decreto 1377 de 2013, hoy compilado en el Decreto 1074 de 2015.</p>
<h2>1. Responsable del tratamiento</h2>
${empresaBloque}
<h2>2. Qué datos recogemos</h2>
<ul>
  <li><b>De contacto e identificación:</b> nombre o negocio, número de documento, teléfono o WhatsApp, correo, ciudad y dirección de entrega.</li>
  <li><b>De tus pedidos:</b> productos, cantidades, forma de entrega y pago, comprobantes y estado del pedido.</li>
  <li><b>De servicio técnico y cursos:</b> datos del equipo que dejas en servicio y datos de inscripción a cursos.</li>
  <li><b>Del asesor virtual:</b> las preguntas que escribes en el chat del sitio.</li>
</ul>
<p>No pedimos datos sensibles (salud, origen racial, opiniones políticas, datos biométricos) ni datos de niños, niñas o adolescentes. Si eres menor de edad, no envíes tus datos.</p>
<h2>3. Para qué los usamos</h2>
<ul>
  <li>Atender solicitudes, cotizaciones y preguntas.</li>
  <li>Procesar, despachar y hacer seguimiento a tus pedidos.</li>
  <li>Gestionar pagos, facturación, cartera y garantías.</li>
  <li>Prestar servicio técnico y postventa.</li>
  <li>Inscribirte en cursos y emitir tu certificado.</li>
  <li>Enviarte la lista de precios, promociones y novedades, solo si lo autorizas. Puedes pedir que dejemos de hacerlo en cualquier momento.</li>
  <li>Atender peticiones, quejas, reclamos y sugerencias (PQRS).</li>
  <li>Cumplir obligaciones legales, contables y tributarias.</li>
</ul>
<h2>4. Autorización</h2>
<p>Tratamos tus datos con tu autorización previa, expresa e informada. La das al marcar la casilla de autorización en los formularios del sitio, que siempre aparece sin marcar, o al escribirnos por WhatsApp o correo después de conocer el <a href="/legal/aviso-de-privacidad">aviso de privacidad</a>. Guardamos prueba de esa autorización.</p>
<h2>5. Tus derechos</h2>
<p>Según el artículo 8 de la Ley 1581 de 2012, tienes derecho a:</p>
<ul>
  <li>Conocer, actualizar y rectificar tus datos.</li>
  <li>Pedir prueba de la autorización que otorgaste.</li>
  <li>Saber, si lo pides, qué uso le hemos dado a tus datos.</li>
  <li>Presentar quejas ante la ${SIC}, después de haber hecho la consulta o el reclamo ante nosotros.</li>
  <li>Revocar la autorización o pedir que borremos tus datos, cuando no exista un deber legal o contractual de conservarlos.</li>
  <li>Acceder gratis a tus datos.</li>
</ul>
<h2>6. Cómo ejercer tus derechos</h2>
<p>Escríbenos por ${contacto}. También puedes usar el <a href="/legal/pqrs">formulario de PQRS</a>. Indica tu nombre, tu documento, qué pides y un dato de contacto para responderte.</p>
<ul>
  <li><b>Consultas:</b> respondemos en máximo 10 días hábiles. Si no alcanzamos, te avisamos el motivo y respondemos en máximo 5 días hábiles más.</li>
  <li><b>Reclamos</b> (corrección, actualización, supresión o incumplimiento): respondemos en máximo 15 días hábiles. Si no alcanzamos, te avisamos el motivo y respondemos en máximo 8 días hábiles más. Si el reclamo está incompleto, te pedimos lo que falte dentro de los 5 días siguientes. Si pasan 2 meses sin respuesta tuya, se entiende que desististe.</li>
</ul>
<p>Área responsable de atender estas solicitudes: área comercial, WhatsApp ${E.telefono2}.</p>
<h2>7. Con quién compartimos tus datos</h2>
<p>No vendemos ni cedemos tus datos. Solo los compartimos con quien es necesario para cumplirte:</p>
<ul>
  <li><b>Transportadoras,</b> para entregar tu pedido.</li>
  <li><b>Entidades financieras,</b> para procesar el pago.</li>
  <li><b>Fundación PubliFuturo Colombia,</b> cuando te inscribes en un curso.</li>
  <li><b>Proveedores tecnológicos que actúan por nuestra cuenta</b> (encargados del tratamiento):
    <ul>
      <li>Vercel Inc., alojamiento del sitio web, con servidores en Estados Unidos.</li>
      <li>Anthropic PBC, que procesa las preguntas del asesor virtual, con servidores en Estados Unidos.</li>
      <li>Meta Platforms (WhatsApp), cuando nos escribes por ese medio.</li>
      <li>Supabase Inc., base de datos de pedidos y clientes, cuando se active ${pend('confirmar fecha de activación y región de los servidores')}.</li>
    </ul>
  </li>
</ul>
<p>Como algunos de estos proveedores están fuera de Colombia, al autorizar el tratamiento también autorizas la transmisión internacional de tus datos a esos encargados, solo para las finalidades de esta política. ${pend('confirmar con el abogado los contratos de transmisión con cada proveedor')}</p>
<h2>8. Seguridad y conservación</h2>
<p>Aplicamos controles de acceso por usuario y contraseña, y solo el personal autorizado consulta la información. No guardamos números completos de tarjeta, claves ni credenciales bancarias: el pago se hace en las plataformas de las entidades financieras. Conservamos tus datos mientras exista la relación comercial y, después, durante el tiempo que exijan las normas contables y tributarias.</p>
<h2>9. Datos en tu navegador</h2>
<p>El sitio guarda en tu navegador tu pedido en curso y algunas preferencias. Lo explicamos en la <a href="/legal/cookies">política de cookies</a>.</p>
<h2>10. Registro Nacional de Bases de Datos</h2>
<p>Por ahora la empresa no está obligada a inscribir sus bases de datos en el Registro Nacional de Bases de Datos de la SIC, porque esa obligación aplica a sociedades y entidades con activos totales superiores a 100.000 UVT. Si eso cambia, las inscribiremos.</p>
<h2>11. Vigencia y cambios</h2>
<p>Esta política rige desde el ${VIGENCIA}. Si cambia algo importante, publicaremos la nueva versión en esta página con su fecha y te avisaremos por los medios de contacto que nos diste.</p>`
  },
  {
    slug: 'aviso-de-privacidad',
    titulo: 'Aviso de privacidad',
    corto: 'Aviso de privacidad',
    desc: 'Resumen de quién trata tus datos personales en Electrofuturo, para qué los usa y cómo puedes consultarlos, corregirlos o pedir que se borren.',
    html: `
<p><b>${E.nombre}</b>, establecimiento de ${E.razon} (NIT ${E.nit}), con local en ${E.direccion}, es responsable del tratamiento de los datos personales que nos das en este sitio, por WhatsApp, por correo o en el local.</p>
<h2>Para qué usamos tus datos</h2>
<p>Para atender tus cotizaciones y pedidos, despachar, facturar, gestionar garantías y servicio técnico, inscribirte en cursos, atender PQRS y, solo si lo autorizas, enviarte la lista de precios y promociones.</p>
<h2>Tus derechos</h2>
<p>Puedes conocer, actualizar, rectificar y pedir que borremos tus datos, revocar tu autorización, pedir prueba de ella y presentar quejas ante la ${SIC}. No estás obligado a responder preguntas sobre datos sensibles.</p>
<h2>Cómo contactarnos</h2>
<p>Por ${contacto}, o con el <a href="/legal/pqrs">formulario de PQRS</a>.</p>
<p>Lee la <a href="/legal/tratamiento-de-datos">política de tratamiento de datos completa</a>, que incluye con quién compartimos la información y los plazos para responderte.</p>`
  },
  {
    slug: 'terminos-y-condiciones',
    titulo: 'Términos y condiciones',
    corto: 'Términos y condiciones',
    desc: 'Condiciones de compra en Electrofuturo: pedidos, precios, pagos, envíos, derecho de retracto, reversión del pago, garantías y atención de PQRS.',
    html: `
<h2>1. Quiénes somos</h2>
${empresaBloque}
<h2>2. Alcance</h2>
<p>Estos términos aplican a las compras que haces con base en el catálogo de www.electrofuturo.co y que se confirman por WhatsApp. Al enviar un pedido aceptas estos términos.</p>
<p>Vendemos a talleres, tiendas, técnicos y distribuidores, y también a personas que compran para su propio uso. Los derechos de la Ley 1480 de 2011 (Estatuto del Consumidor) aplican a quien compra como destinatario final. Si compras para revender o como insumo de tu actividad, la relación se rige por las normas comerciales. Aun así, te damos la garantía descrita en la página de <a href="/legal/garantias">garantías</a>. ${pend('revisar con el abogado el tratamiento de compradores mayoristas')}</p>
<h2>3. Productos, precios y disponibilidad</h2>
<ul>
  <li>Los precios están en pesos colombianos y no incluyen IVA. Si tu compra lleva IVA, te lo indicamos por separado en la cotización, antes de pagar. ${pend('revisar con el contador y el abogado: el artículo 26 de la Ley 1480 exige mostrar al consumidor final el precio total con impuestos incluidos')}</li>
  <li>Las fotos son de referencia. Cada ficha indica la marca, el código y las especificaciones disponibles.</li>
  <li>Muchas referencias aparecen como "Consultar precio". El precio, la disponibilidad y el valor del envío se confirman por WhatsApp antes de pagar, y lo que acordemos ahí es lo que cobramos.</li>
  <li>Descuento por volumen: 5 % desde 5 unidades y 10 % desde 12 unidades del pedido completo.</li>
</ul>
<h2>4. Cómo se hace un pedido</h2>
<ol>
  <li>Armas tu lista en el sitio y la envías por WhatsApp, o nos escribes directamente.</li>
  <li>Te confirmamos disponibilidad, precio total y valor del envío.</li>
  <li>Pagas y te despachamos. El pedido queda en firme cuando confirmamos el pago.</li>
</ol>
<p>Puedes seguir tu pedido en <a href="/cuenta">Seguimiento de mi pedido</a>.</p>
<h2>5. Pagos</h2>
<p>Con clientes nuevos trabajamos con pago anticipado por transferencia. Con clientes que ya tienen historial de pedidos podemos acordar contra entrega o plazo, según el volumen. Medios de pago: Bre-B con llave desde cualquier banco, transferencia a la cuenta de ahorros de Bancolombia y Nequi. ${pend('confirmar si Lulo Bank sigue activo; el pedido del sitio todavía lo muestra')} Los datos de la cuenta te los damos en el pedido y por WhatsApp. Los pagos van siempre a nombre de ${E.razon}, titular de Electrofuturo: si alguien te pide pagar a otro nombre, no pagues y avísanos. Envía el comprobante por WhatsApp a gerencia (${E.telefono}) o cartera (${E.cartera}). No guardamos datos de tarjetas ni claves bancarias.</p>
<h2>6. Envíos y entregas</h2>
<p>Las condiciones están en la página de <a href="/legal/envios">envíos y entregas</a>.</p>
<h2 id="retracto">7. Derecho de retracto</h2>
<p>Si compraste como consumidor final por un medio a distancia (catálogo web, WhatsApp, teléfono), puedes retractarte de la compra dentro de los <b>5 días hábiles siguientes a la entrega</b> (artículo 47 de la Ley 1480 de 2011).</p>
<ul>
  <li>Avísanos por los medios de contacto de esta página.</li>
  <li>Devuelve el producto en las mismas condiciones en que lo recibiste: sin uso, sin instalar y con empaque, accesorios y manuales.</li>
  <li>Los costos de transporte de la devolución corren por tu cuenta.</li>
  <li>Te devolvemos el dinero en máximo 30 días calendario desde que ejerces el retracto.</li>
</ul>
<p>Según la ley, el retracto no aplica, entre otros casos, a bienes confeccionados según tus especificaciones o claramente personalizados, ni a bienes que por su naturaleza no puedan devolverse. ${pend('confirmar con el abogado si algún producto queda por fuera del retracto, por ejemplo repuestos ya instalados')}</p>
<h2>8. Reversión del pago</h2>
<p>Si pagaste con tarjeta de crédito, débito u otro instrumento de pago electrónico, puedes pedir la reversión del pago (artículo 51 de la Ley 1480 de 2011 y Decreto 587 de 2016) en estos casos:</p>
<ul>
  <li>fuiste víctima de fraude;</li>
  <li>se trata de una operación que no solicitaste;</li>
  <li>el producto no te llegó;</li>
  <li>el producto no corresponde a lo que pediste o es defectuoso.</li>
</ul>
<p>Debes presentar la queja ante nosotros dentro de los 5 días hábiles siguientes a la fecha en que conociste el problema y avisar al mismo tiempo a la entidad que emitió el medio de pago. Si el producto se entregó, debes devolverlo.</p>
<h2>9. Garantía</h2>
<p>Ver <a href="/legal/garantias">garantías</a>.</p>
<h2>10. PQRS</h2>
<p>Puedes presentar peticiones, quejas, reclamos y sugerencias con el <a href="/legal/pqrs">formulario de PQRS</a> o por ${contacto}. Respondemos en máximo 15 días hábiles.</p>
<h2>11. Datos personales y cookies</h2>
<p>Ver la <a href="/legal/tratamiento-de-datos">política de tratamiento de datos</a> y la <a href="/legal/cookies">política de cookies</a>.</p>
<h2>12. Ley aplicable y autoridad</h2>
<p>Estos términos se rigen por las leyes de Colombia, en especial la Ley 1480 de 2011 y la Ley 527 de 1999. La autoridad de protección al consumidor es la ${SIC}.</p>
<p>Vigentes desde el ${VIGENCIA}.</p>`
  },
  {
    slug: 'garantias',
    titulo: 'Garantías',
    corto: 'Garantías',
    desc: 'Cómo funciona la garantía de los productos de Electrofuturo: qué cubre, qué no cubre, cuánto dura y cómo solicitarla en Ibagué o desde otra ciudad.',
    html: `
<h2>Garantía legal</h2>
<p>Todos los productos que vendemos tienen garantía legal: deben servir para lo que se venden, con la calidad y la idoneidad anunciadas (artículo 7 de la Ley 1480 de 2011). No tiene costo adicional.</p>
<h2>Cuánto dura</h2>
<ul>
  <li><b>Productos certificados:</b> 1 año.</li>
  <li><b>Demás productos:</b> 6 meses.</li>
</ul>
<p>El plazo empieza el día de la entrega. Si tienes dudas sobre si un producto es certificado, pregúntanos antes de comprar. ${pend('marcar en el catálogo cuáles productos son certificados')}</p>
<h2>Qué hacemos antes de despachar</h2>
<p>Las pantallas y baterías se prueban antes de despachar. Te recomendamos revisar el producto apenas lo recibas y antes de instalarlo.</p>
<h2>Qué cubre</h2>
<p>Fallas de fábrica. Si el producto llega con falla de fábrica, lo cambiamos. Si la garantía aplica, primero se intenta la reparación; si la falla se repite o no se puede reparar, se cambia el producto o se devuelve el dinero, como indica el artículo 11 de la Ley 1480 de 2011.</p>
<h2>Qué no cubre</h2>
<p>Según el artículo 16 de la Ley 1480 de 2011, no responderemos cuando el daño se deba a:</p>
<ul>
  <li>fuerza mayor o caso fortuito;</li>
  <li>el hecho de un tercero;</li>
  <li>el uso indebido del producto;</li>
  <li>no haber seguido las instrucciones de instalación, uso o mantenimiento.</li>
</ul>
<p>En repuestos, eso incluye el daño por instalación, golpe o humedad posterior a la entrega.</p>
<h2>Cómo pedir la garantía</h2>
<ol>
  <li>Escríbenos por ${contacto}, o usa el <a href="/legal/pqrs">formulario de PQRS</a> eligiendo "Reclamo".</li>
  <li>Cuéntanos el número de pedido o factura, el producto y qué falla tiene. Si puedes, envía fotos o un video.</li>
  <li>Te indicamos cómo entregarlo: en el local o por envío. ${pend('quién paga el envío de la garantía desde otras ciudades')}</li>
</ol>
<p>Respondemos la solicitud de garantía en máximo 15 días hábiles.</p>`
  },
  {
    slug: 'envios',
    titulo: 'Envíos y entregas',
    corto: 'Envíos y entregas',
    desc: 'Cómo despacha Electrofuturo: recogida en el local de Ibagué, domicilio en la ciudad y envío nacional, con tiempos, costos y qué revisar al recibir.',
    html: `
<h2>Opciones de entrega</h2>
<table class="legal-tabla">
  <thead><tr><th scope="col">Opción</th><th scope="col">Tiempo</th><th scope="col">Costo</th></tr></thead>
  <tbody>
    <tr><td>Recogida en el local de Ibagué</td><td>Listo en 2 horas</td><td>Gratis</td></tr>
    <tr><td>Domicilio en Ibagué</td><td>El mismo día</td><td>$8.000</td></tr>
    <tr><td>Envío nacional</td><td>1 a 3 días hábiles</td><td>$15.000</td></tr>
  </tbody>
</table>
<p>Estos son los valores que muestra el pedido en el sitio. El valor final del envío depende de la ciudad y el peso, y te lo confirmamos por WhatsApp antes de pagar. ${pend('confirmar que las tarifas de la tabla están vigentes')}</p>
<h2>Despacho</h2>
<p>Despachamos el mismo día si el pedido entra y se confirma antes de las 3 p.m., de lunes a sábado. A las ciudades principales suele llegar en 1 o 2 días hábiles.</p>
<h2>Envío gratis en el primer pedido</h2>
<p>Al registrarte en la lista de precios, tu primer pedido tiene envío gratis si suma <b>$150.000 o más</b>. ${pend('confirmar si aplica a todas las ciudades y hasta qué fecha')}</p>
<h2>Transportadoras</h2>
<p>Despachamos con Transprensa, Interrapidísimo, Coordinadora y Envía, según la ciudad de destino. Te enviamos el número de guía por WhatsApp para que sigas el envío.</p>
<h2>Al recibir</h2>
<p>Revisa que la caja llegue cerrada y en buen estado, y que el contenido corresponda a tu pedido. Si algo está mal, escríbenos ese mismo día con fotos.</p>
<h2>Retracto y garantías</h2>
<p>Ver <a href="/legal/terminos-y-condiciones#retracto">derecho de retracto</a> y <a href="/legal/garantias">garantías</a>.</p>`
  },
  {
    slug: 'cookies',
    titulo: 'Política de cookies',
    corto: 'Cookies',
    desc: 'Qué guarda el sitio de Electrofuturo en tu navegador, para qué sirve cada dato, qué contenido de terceros usamos y cómo cambiar tus preferencias.',
    html: `
<p>El sitio no usa cookies propias. Guarda algunos datos en el almacenamiento de tu navegador (localStorage y sessionStorage) para que la tienda funcione. Esos datos no salen de tu equipo hasta que envías un pedido. Tampoco usamos analítica ni publicidad por ahora; si lo hacemos, solo se activarán con tu permiso.</p>
<p><button type="button" class="btn btn-sec" data-cookies-abrir>Cambiar mis preferencias</button></p>
<h2>Necesarios (siempre activos)</h2>
<table class="legal-tabla">
  <thead><tr><th scope="col">Nombre</th><th scope="col">Para qué sirve</th><th scope="col">Duración</th></tr></thead>
  <tbody>
    <tr><td><code>ef_pedido</code>, <code>ef_historial</code></td><td>Tu pedido en curso y tus pedidos anteriores en este equipo</td><td>Hasta que los borres</td></tr>
    <tr><td><code>ef_asesor</code></td><td>El código del asesor comercial que te compartió su enlace, para ponerlo en tu pedido. Solo el código, sin datos tuyos</td><td>30 días</td></tr>
    <tr><td><code>ef_mayorista_sesion</code></td><td>Tu sesión en el portal de mayoristas, si tienes cuenta</td><td>12 horas o hasta que cierres sesión</td></tr>
    <tr><td><code>ef_cliente</code></td><td>Tus datos de entrega, para no escribirlos de nuevo</td><td>Hasta que los borres</td></tr>
    <tr><td><code>ef_sesion</code>, <code>ef_session</code></td><td>Tu sesión en el seguimiento de pedidos</td><td>Hasta cerrar el navegador</td></tr>
    <tr><td><code>ef_db_v2</code>, <code>ef_web_inbox</code>, <code>ef_web_cola</code>, <code>ef_pedido_nuevo</code>, <code>ef_stock_publico</code>, <code>ef_gestion_v*</code></td><td>Catálogo, existencias y pedidos pendientes de enviar</td><td>Hasta que los borres</td></tr>
    <tr><td><code>ef_asesor_chat_v*</code></td><td>La conversación con el asesor virtual</td><td>Hasta que la borres</td></tr>
    <tr><td><code>ef_anuncio</code></td><td>Recordar que cerraste el aviso de arriba</td><td>Hasta cerrar el navegador</td></tr>
    <tr><td><code>ef_consentimiento</code></td><td>Recordar tus preferencias de esta política</td><td>12 meses</td></tr>
  </tbody>
</table>
<h2>Contenido de terceros (opcional)</h2>
<table class="legal-tabla">
  <thead><tr><th scope="col">Servicio</th><th scope="col">Para qué sirve</th><th scope="col">Qué puede guardar</th></tr></thead>
  <tbody>
    <tr><td>Google Maps</td><td>Mostrar el mapa de cómo llegar al local</td><td>Cookies de Google. Ver la <a href="https://policies.google.com/technologies/cookies?hl=es" target="_blank" rel="noopener">política de Google</a>.</td></tr>
  </tbody>
</table>
<p>Si no aceptas esta categoría, el mapa no se carga, pero puedes abrirlo con un clic.</p>
<h2>Analítica y publicidad (opcional, no activas)</h2>
<p>Hoy no usamos herramientas de medición ni píxeles de publicidad. Si los activamos, aparecerán aquí con su nombre, su finalidad y su duración, y solo funcionarán si los aceptas.</p>
<h2>Cómo borrar estos datos</h2>
<p>Puedes borrarlos desde la configuración de tu navegador, en la opción para borrar los datos de sitios. Si los borras, se pierde el pedido que tengas en curso.</p>`
  },
  {
    slug: 'pqrs',
    titulo: 'Peticiones, quejas, reclamos y sugerencias (PQRS)',
    corto: 'PQRS',
    desc: 'Envía a Electrofuturo una petición, queja, reclamo o sugerencia, incluidas garantías y solicitudes sobre tus datos personales. Respondemos en 15 días hábiles.',
    html: `
<p>Usa este formulario para cualquier petición, queja, reclamo (incluidas garantías y retracto) o sugerencia, o para ejercer tus derechos sobre tus datos personales. Respondemos en máximo 15 días hábiles. Las consultas sobre datos personales se responden en máximo 10 días hábiles.</p>
<form class="pqrs" id="pqrs" novalidate data-wa="57${E.telefono.replace(/\D/g, '')}" data-correo="${E.correo}">
  <div class="campo">
    <label for="pq-tipo">Tipo de solicitud</label>
    <select id="pq-tipo" required>
      <option value="">Elige una opción</option>
      <option>Petición</option><option>Queja</option><option>Reclamo o garantía</option><option>Retracto</option>
      <option>Sugerencia</option><option>Mis datos personales</option>
    </select>
  </div>
  <div class="campo"><label for="pq-nombre">Nombre completo o negocio</label><input id="pq-nombre" autocomplete="name" required maxlength="120"></div>
  <div class="campo"><label for="pq-doc">Cédula o NIT</label><input id="pq-doc" inputmode="numeric" required maxlength="20"></div>
  <div class="campo"><label for="pq-tel">WhatsApp o teléfono</label><input id="pq-tel" type="tel" autocomplete="tel" required maxlength="20"></div>
  <div class="campo"><label for="pq-correo">Correo (opcional)</label><input id="pq-correo" type="email" autocomplete="email" maxlength="120"></div>
  <div class="campo"><label for="pq-pedido">Número de pedido o factura (opcional)</label><input id="pq-pedido" maxlength="40"></div>
  <div class="campo campo-ancho"><label for="pq-msj">Cuéntanos qué pasó o qué necesitas</label><textarea id="pq-msj" rows="5" required maxlength="2000"></textarea></div>
  <label class="check campo-ancho"><input type="checkbox" id="pq-datos" required>
    <span>Autorizo a ${E.nombre} a tratar mis datos personales para atender esta solicitud, según la <a href="/legal/tratamiento-de-datos">política de tratamiento de datos</a>.</span></label>
  <p class="pqrs-error campo-ancho" id="pq-error" role="alert" hidden></p>
  <div class="campo-ancho pqrs-acciones">
    <button type="submit" class="btn btn-prim">Enviar por WhatsApp</button>
    <button type="button" class="btn btn-sec" id="pq-correo-btn">Enviar por correo</button>
  </div>
</form>
<div class="pqrs-ok" id="pq-ok" hidden role="status">
  <h2>Tu solicitud está lista</h2>
  <p>Tu código de referencia es <b id="pq-radicado"></b>. Guárdalo para hacerle seguimiento. Se abrió WhatsApp o tu correo con el mensaje; solo falta que lo envíes.</p>
</div>
<p class="legal-nota">Este formulario no guarda tu información en el sitio: arma el mensaje y lo envías tú por WhatsApp o correo. ${pend('registro de PQRS con número de radicado en la base de datos, en la Fase 4B')}</p>
<p class="legal-nota">Si no quedas conforme con nuestra respuesta, puedes acudir a la ${SIC}.</p>
<script src="/assets/js/pqrs.js?v=1" defer></script>`
  },
];
