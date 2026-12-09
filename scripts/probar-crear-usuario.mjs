/* Prueba de api/crear-usuario.js sin red: se simula fetch (Supabase) y la respuesta de Vercel.
   Uso: node scripts/probar-crear-usuario.mjs */
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
const handler = createRequire(import.meta.url)('../api/crear-usuario.js');

let creadas = [], adminOk = true, existe = false;
globalThis.fetch = async (url, op) => {
  if (url.endsWith('/rpc/ef_es_admin')) return { ok: true, json: async () => adminOk && op.headers.Authorization === 'Bearer t-admin' };
  if (url.endsWith('/auth/v1/admin/users')) {
    assert.equal(op.headers.Authorization, 'Bearer llave-servicio');
    if (existe) return { ok: false, status: 422, json: async () => ({ msg: 'A user with this email address has already been registered' }) };
    creadas.push(JSON.parse(op.body)); return { ok: true, status: 200, json: async () => ({ id: 'u1' }) };
  }
  throw new Error('URL inesperada ' + url);
};
const llamar = async (method, body, token) => {
  const out = {}; const res = { setHeader() { }, status(s) { out.s = s; return this; }, json(j) { out.j = j; return this; } };
  await handler({ method, body, headers: token ? { authorization: 'Bearer ' + token } : {} }, res); return out;
};

delete process.env.SUPABASE_SERVICE_ROLE_KEY;
assert.deepEqual((await llamar('GET')).j, { configurada: false });
assert.equal((await llamar('POST', { correo: 'a@b.co', clave: 'x'.repeat(10) }, 't-admin')).s, 503);
process.env.SUPABASE_SERVICE_ROLE_KEY = 'llave-servicio';
assert.equal((await llamar('POST', { correo: 'a@b.co', clave: 'x'.repeat(10) })).s, 403, 'sin sesión');
assert.equal((await llamar('POST', { correo: 'a@b.co', clave: 'x'.repeat(10) }, 't-otro')).s, 403, 'sesión que no es admin');
assert.equal((await llamar('POST', { correo: 'no-es-correo', clave: 'x'.repeat(10) }, 't-admin')).s, 400);
assert.equal((await llamar('POST', { correo: 'a@b.co', clave: 'corta' }, 't-admin')).s, 400);
const ok = await llamar('POST', { correo: ' Tienda@B.co ', clave: 'clave-larga-1' }, 't-admin');
assert.equal(ok.s, 201); assert.deepEqual(creadas, [{ email: 'tienda@b.co', password: 'clave-larga-1', email_confirm: true }]);
existe = true; assert.equal((await llamar('POST', { correo: 'a@b.co', clave: 'x'.repeat(10) }, 't-admin')).s, 409);
assert.equal((await llamar('DELETE', {}, 't-admin')).s, 405);
console.log('api/crear-usuario: 9 casos OK');
