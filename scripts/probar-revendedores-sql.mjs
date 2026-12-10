/* Prueba de supabase/fase-4c-revendedores.sql (después de la 4B) en un Postgres local (PGlite), sin tocar Supabase.
   Uso: node scripts/probar-revendedores-sql.mjs <ruta a node_modules/@electric-sql/pglite/dist/index.js> */
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';

const { PGlite } = await import(process.argv[2] ? pathToFileURL(process.argv[2]).href : '@electric-sql/pglite');
const leer = f => readFileSync(new URL('../supabase/' + f, import.meta.url), 'utf8');
const db = new PGlite();
const U = { admin: '00000000-0000-0000-0000-00000000000a', rev: '00000000-0000-0000-0000-00000000000b',
  rev2: '00000000-0000-0000-0000-00000000000c', mayo: '00000000-0000-0000-0000-00000000000d' };
const catalogo = { items: { 'EF-CC-001': { name: 'Cable', price: 13000 }, 'EF-AU-001': { name: 'Audífonos', price: 0 }, 'EF-AC-001': { name: 'Soporte', price: 45150 } } };

await db.exec(`
  create role anon nologin; create role authenticated nologin;
  create schema auth;
  create table auth.users (id uuid primary key, email text);
  create function auth.uid() returns uuid language sql stable as
    $$ select nullif(current_setting('request.jwt.claim.sub', true), '')::uuid $$;
  grant usage on schema auth, public to anon, authenticated;
  grant execute on function auth.uid() to anon, authenticated;
  alter default privileges in schema public grant all on tables to anon, authenticated;
  alter default privileges in schema public grant all on functions to anon, authenticated;
  create table public.ep_store (path text primary key, data jsonb, updated_at timestamptz);
  grant all on public.ep_store to anon, authenticated;
  insert into public.ep_store values ('public/catalog', '${JSON.stringify(catalogo)}', now());
  insert into auth.users values ('${U.admin}', 'admin@prueba.test'), ('${U.rev}', 'rev@prueba.test'),
    ('${U.rev2}', 'rev2@prueba.test'), ('${U.mayo}', 'mayo@prueba.test');
`);
await db.exec(leer('fase-4b-portal.sql').replace("'pon-aqui-el-correo-admin'", "'admin@prueba.test'"));
await db.exec(leer('fase-4c-revendedores.sql'));
await db.exec(leer('fase-4c-revendedores.sql')); // se puede correr dos veces sin romper nada

async function como(quien, fn) {
  await db.exec('reset role');
  await db.query(`select set_config('request.jwt.claim.sub', $1, false)`, [quien === 'anon' ? '' : U[quien]]);
  await db.exec(`set role ${quien === 'anon' ? 'anon' : 'authenticated'}`);
  try { return await fn(); } finally { await db.exec('reset role'); }
}
const filas = async (sql, p) => (await db.query(sql, p)).rows;
const uno = async (sql, p) => (await filas(sql, p))[0];
const guardar = (correo, base, pct, wa = '3001234567', activo = true) =>
  uno(`select ef_guardar_revendedor($1, 'Tienda Ana', $2, $3, $4, $5) as c`, [correo, wa, base, pct, activo]).then(r => r.c);
const cat = codigo => uno(`select ef_catalogo_revendedor($1) as j`, [codigo]).then(r => r.j);

// 1. El admin crea un revendedor con base mayorista y 20 %; recibe un código aleatorio.
let codigo;
await como('admin', async () => {
  await db.query(`select ef_asignar_rol('mayo@prueba.test', 'mayorista')`);
  await db.query(`select ef_publicar_mayoristas($1)`, [JSON.stringify([{ sku: 'EF-CC-001', precio: 10000 }, { sku: 'EF-AC-001', precio: 33333 }])]);
  codigo = await guardar('REV@prueba.test', 'mayorista', 20);
  assert.match(codigo, /^[a-f0-9]{12}$/);
  await assert.rejects(guardar('nadie@prueba.test', 'mayorista', 20), /No hay ninguna cuenta/);
  await assert.rejects(guardar('admin@prueba.test', 'mayorista', 20), /propia cuenta/);
  await assert.rejects(guardar('mayo@prueba.test', 'mayorista', 20), /ya tiene el rol mayorista/);
  await assert.rejects(guardar('rev@prueba.test', 'otra', 20), /base/);
  await assert.rejects(guardar('rev@prueba.test', 'mayorista', -1), /porcentaje/);
  await assert.rejects(guardar('rev@prueba.test', 'mayorista', 20, '12345'), /WhatsApp/);
  const l = await filas(`select * from ef_revendedores_admin()`);
  assert.deepEqual([l[0].correo, l[0].whatsapp, l[0].base, Number(l[0].pct), l[0].activo], ['rev@prueba.test', '573001234567', 'mayorista', 20, true]);
});

// 2. Sin sesión, el link devuelve solo el precio final (base + 20 %, a la centena hacia arriba).
await como('anon', async () => {
  const j = await cat(codigo);
  assert.deepEqual(j, { nombre: 'Tienda Ana', whatsapp: '573001234567', precios: { 'EF-CC-001': 12000, 'EF-AC-001': 40000 } }); // 33.333 × 1,2 = 39.999,6 → 40.000
  assert.equal(JSON.stringify(j).includes('10000'), false, 'no expone la base');
  assert.equal(await cat('noexiste1234'), null);
  assert.equal(await cat("x' or 1=1 --"), null);
  await assert.rejects(db.query(`select * from ef_revendedores`), /permission denied/);
  await assert.rejects(db.query(`select * from ef_revendedores_admin()`), /permission denied/);
  await assert.rejects(db.query(`select ef_guardar_revendedor('rev@prueba.test', 'X', '3001234567', 'publico', 1)`), /permission denied/);
});

// 3. Base público: usa el precio del catálogo público; los productos sin precio no salen.
await como('admin', async () => { assert.equal(await guardar('rev@prueba.test', 'publico', 10), codigo, 'editar no cambia el link'); });
await como('anon', async () => assert.deepEqual((await cat(codigo)).precios, { 'EF-CC-001': 14300, 'EF-AC-001': 49700 })); // 45.150 × 1,1 = 49.665 → 49.700

// 4. El revendedor ve su fila (para su link); con base público no ve precios mayoristas, con base mayorista sí.
await como('rev', async () => {
  assert.equal((await filas(`select codigo from ef_revendedores`))[0].codigo, codigo);
  assert.equal((await uno(`select ef_ve_mayoristas() as v`)).v, false);
  await db.query(`update ef_revendedores set pct = 200`); // RLS: no cambia nada
  await assert.rejects(db.query(`select ef_nuevo_codigo_revendedor($1)`, [U.rev]), /administrador/);
});
await como('admin', () => guardar('rev@prueba.test', 'mayorista', 10));
await como('rev', async () => assert.equal((await uno(`select ef_ve_mayoristas() as v`)).v, true));
await como('rev2', async () => assert.equal((await filas(`select * from ef_revendedores`)).length, 0));

// 5. Link nuevo: el viejo deja de funcionar. Desactivar: el link deja de funcionar.
const nuevo = await como('admin', () => uno(`select ef_nuevo_codigo_revendedor($1) as c`, [U.rev]).then(r => r.c));
assert.notEqual(nuevo, codigo);
await como('anon', async () => { assert.equal(await cat(codigo), null); assert.notEqual(await cat(nuevo), null); });
await como('admin', () => guardar('rev@prueba.test', 'mayorista', 10, '3001234567', false));
await como('anon', async () => assert.equal(await cat(nuevo), null));
await como('rev', async () => assert.equal((await uno(`select ef_ve_mayoristas() as v`)).v, false));

// 6. Si el admin le cambia el rol en «Cuentas», el link deja de funcionar.
await como('admin', async () => { await guardar('rev@prueba.test', 'mayorista', 10); await db.query(`select ef_asignar_rol('rev@prueba.test', 'mayorista')`); });
await como('anon', async () => assert.equal(await cat(nuevo), null));

// 7. Fase 4D: cuatro bases leídas del Inventario sincronizado (store/products).
await db.exec(leer('fase-4d-bases-revendedor.sql'));
await db.exec(leer('fase-4d-bases-revendedor.sql')); // se puede correr dos veces
await db.query(`insert into ep_store values ('store/products', $1, now())`, [JSON.stringify({ v: [
  { code: 'ef-cc-001', cost: 5000, price: 13000, price2: 9000, price3: 8000 },
  { code: 'EF-AC-001', cost: '4150', price: 0, price2: 7777, price3: null },
  { code: 'DEMO-1', cost: 1, price: 1, price2: 1, price3: 1, seed: true },
  { code: '', cost: 1000, price: 2000 },
  { code: 'EF-XX-001', cost: 'abc', price: 'n/a' },
] })]);
const esperado = { costo: { 'EF-CC-001': 6000, 'EF-AC-001': 5000 }, punto: { 'EF-CC-001': 10800, 'EF-AC-001': 9400 },
  mayorista: { 'EF-CC-001': 9600 }, publico: { 'EF-CC-001': 15600 } };
for (const [base, precios] of Object.entries(esperado)) {
  const c = await como('admin', () => guardar('rev2@prueba.test', base, 20));
  await como('anon', async () => assert.deepEqual((await cat(c)).precios, precios, base));
}
await como('admin', () => assert.rejects(guardar('rev2@prueba.test', 'otra', 20), /costo, punto, mayorista o público/));

console.log('Fase 4C y 4D: SQL probado, 7 escenarios OK');
