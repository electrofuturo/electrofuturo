/* IDs públicos de medición, leídos de las variables de entorno de Vercel.
   No son secretos (terminan en el navegador), pero viven fuera del código para no publicar IDs
   de prueba ni cambiar el sitio cada vez que cambian. Si una variable no está o no tiene el
   formato esperado, se devuelve null y assets/js/medicion.js no carga esa etiqueta.
   Variables: GTM_ID (GTM-XXXX), GA4_ID (G-XXXX), GOOGLE_ADS_ID (AW-123), META_PIXEL_ID (solo dígitos). */

const FORMATOS = {
  gtm: ['GTM_ID', /^GTM-[A-Z0-9]{4,12}$/],
  ga4: ['GA4_ID', /^G-[A-Z0-9]{4,15}$/],
  ads: ['GOOGLE_ADS_ID', /^AW-\d{6,15}$/],
  meta: ['META_PIXEL_ID', /^\d{10,20}$/],
};

function leerIds(env) {
  const ids = {};
  for (const [clave, [nombre, re]] of Object.entries(FORMATOS)) {
    const v = String(env[nombre] || '').trim();
    ids[clave] = re.test(v) ? v : null;
  }
  return ids;
}

module.exports = (req, res) => {
  if (req.method !== 'GET') return res.status(405).json({ error: 'Método no permitido' });
  res.setHeader('Cache-Control', 'public, max-age=300, s-maxage=3600');
  return res.status(200).json(leerIds(process.env));
};
module.exports.leerIds = leerIds;
