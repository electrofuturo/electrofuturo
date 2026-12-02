// Comprueba que /api/medicion solo deja pasar IDs con formato válido. Uso: node scripts/probar-medicion.js
const assert = require('node:assert');
const { leerIds } = require('../api/medicion.js');
assert.deepStrictEqual(leerIds({}), { gtm: null, ga4: null, ads: null, meta: null });
assert.deepStrictEqual(
  leerIds({ GTM_ID: ' GTM-AB12CD ', GA4_ID: 'G-ABC123XYZ', GOOGLE_ADS_ID: 'AW-1234567890', META_PIXEL_ID: '123456789012345' }),
  { gtm: 'GTM-AB12CD', ga4: 'G-ABC123XYZ', ads: 'AW-1234567890', meta: '123456789012345' });
assert.deepStrictEqual(
  leerIds({ GTM_ID: 'GTM-<script>', GA4_ID: 'UA-1234-1', GOOGLE_ADS_ID: 'AW-abc', META_PIXEL_ID: '12ab' }),
  { gtm: null, ga4: null, ads: null, meta: null });
console.log('medicion: ok');
