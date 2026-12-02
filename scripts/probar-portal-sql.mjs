/* Prueba de supabase/fase-4b-portal.sql en un Postgres local (PGlite), sin tocar Supabase.
   Uso: npm i @electric-sql/pglite en otra carpeta y luego
        node scripts/probar-portal-sql.mjs <ruta a node_modules/@electric-sql/pglite/dist/index.js>
   Imita lo mínimo de Supabase: roles anon y authenticated, auth.users, auth.uid() y ep_store. */
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';

const { PGlite } = await import(process.argv[2] ? pathToFileURL(process.argv[2]).href : '@electric-sql/pglite');
const SQL = readFileSync(new URL('../supabase/fase-4b-portal.sql', import.meta.url), 'utf8');
const db = new PGlite();

const U = {
  admin: '00000000-0000-0000-0000-00000000000a', mayo: '00000000-0000-0000-0000-00000000000b',
  aseA: '00000000-0000-0000-0000-00000000000c', aseB: '00000000-0000-0000-0000-00000000000d',
  curioso: '00000000-0000-0000-0000-00000000000e',
};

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
  alter default privileges in schema public grant all on sequences to anon, authenticated;
  create table public.ep_store (path text primary key, data jsonb, updated_at timestamptz);
  alter table public.ep_store enable row level security;
  create policy viejo_todo on public.ep_store for all to authenticated using (true) with check (true);
  create policy viejo_catalogo on public.ep_store for select to anon using (path = 'public/catalog');
  grant all on public.ep_store to anon, authenticated;
  insert into public.ep_store values ('public/catalog', '{}', now()), ('store/sales', '{}', now()), ('store/clients', '{}', now());
  insert into auth.users values
    ('${U.admin}', 'admin@prueba.test'), ('${U.mayo}', 'mayo@prueba.test'), ('${U.aseA}', 'a@prueba.test'),
    ('${U.aseB}', 'b@prueba.test'), ('${U.curioso}', 'curioso@prueba.test');
`);

// 1. Sin correos de admin, el script se detiene y no deja nada creado.
await assert.rejects(db.exec(SQL), /No hay ningún administrador/);
await db.exec('rollback');
assert.equal((await db.query(`select to_regclass('public.ef_perfiles') as t`)).rows[0].t, null);

await db.exec(SQL.replace("'pon-aqui-el-correo-admin'", "'admin@prueba.test'"));

async function como(quien, fn) {
  await db.exec('reset role');
  await db.query(`select set_config('request.jwt.claim.sub', $1, false)`, [quien === 'anon' ? '' : U[quien]]);
  await db.exec(`set role ${quien === 'anon' ? 'anon' : 'authenticated'}`);
  try { return await fn(); } finally { await db.exec('reset role'); }
}
const filas = async (sql, p) => (await db.query(sql, p)).rows;
const uno = async (sql, p) => (await filas(sql, p))[0];
const denegado = /permission denied|violates row-level security|Solo un administrador/;

// 2. El admin (por las reglas, no como superusuario) arma asesores, perfiles, precios y ventas.
const ids = await como('admin', async () => {
  const A = (await uno(`insert into ef_asesores (nombre, documento, pct, pct_categoria) values ('Ana Asesora', '1000001', 3, '{"Celulares": 1.5}') returning id, codigo`));
  const B = (await uno(`insert into ef_asesores (nombre, documento, pct) values ('Beto Asesor', '1000002', 5) returning id, codigo`));
  assert.equal(A.codigo, 'AS-001');
  await assert.rejects(db.query(`insert into ef_asesores (nombre, documento, pct_categoria) values ('Mal', '1000003', '{"X": 150}')`), /ef_pct_valido|check/);
  await db.query(`insert into ef_perfiles (user_id, rol) values ($1, 'mayorista')`, [U.mayo]);
  await db.query(`insert into ef_perfiles (user_id, rol, asesor_id) values ($1, 'asesor', $2), ($3, 'asesor', $4)`, [U.aseA, A.id, U.aseB, B.id]);
  await db.query(`insert into ef_precios_mayoristas values ('EF-CC-001', 10000, now())`);
  await db.query(`insert into ef_clientes_asesor (cliente_doc, asesor_id) values ('900123', $1)`, [A.id]);

  const venta = async (codigo, extra, items) => {
    const v = await uno(`insert into ef_ventas (codigo, asesor_id, origen_asesor, cliente_doc, iva, envio)
                         values ($1, $2, $3, $4, 22800, 15000) returning id, asesor_id, origen_asesor`,
      [codigo, extra.asesor ?? null, extra.origen ?? null, extra.cliente ?? null]);
    for (const [cat, cant, precio] of items)
      await db.query(`insert into ef_venta_items (venta_id, sku, categoria, cantidad, precio_neto) values ($1, 'EF-CC-001', $2, $3, $4)`, [v.id, cat, cant, precio]);
    return v;
  };
  const V1 = await venta('V1', { asesor: A.id, origen: 'enlace' }, [['Cargadores', 2, 10000], ['Celulares', 1, 100000]]);
  const V2 = await venta('V2', { asesor: B.id, origen: 'manual' }, [['Cargadores', 1, 50000]]);
  const V3 = await venta('V3', { cliente: '900123' }, [['Cargadores', 1, 20000]]);
  assert.equal(Number(V3.asesor_id), Number(A.id), 'cliente con asesor fijo');
  assert.equal(V3.origen_asesor, 'cliente');
  return { A: A.id, B: B.id, V1: V1.id, V2: V2.id, V3: V3.id };
});

const comision = async (vid) => como('admin', () => uno(`select base, comision, estado_comision from ef_comisiones where venta_id = $1`, [vid]));

// 3. Comisión con % por categoría; IVA y envío no cuentan.
let c = await comision(ids.V1);
assert.equal(Number(c.base), 120000); assert.equal(Number(c.comision), 600 + 1500); assert.equal(c.estado_comision, 'pendiente');

// 4. Cambiar el % del asesor no altera lo ya registrado; las ventas nuevas sí toman el % nuevo.
await como('admin', () => db.query(`update ef_asesores set pct = 10 where id = $1`, [ids.A]));
assert.equal(Number((await comision(ids.V1)).comision), 2100);
const V4 = await como('admin', async () => {
  const v = await uno(`insert into ef_ventas (codigo, asesor_id, origen_asesor) values ('V4', $1, 'enlace') returning id`, [ids.A]);
  await db.query(`insert into ef_venta_items (venta_id, sku, categoria, cantidad, precio_neto) values ($1, 'EF-CC-001', 'Cargadores', 1, 10000)`, [v.id]);
  return v.id;
});
assert.equal(Number((await comision(V4)).comision), 1000);

// 5. Devolución descuenta; anulación deja la comisión en cero.
await como('admin', () => db.query(`update ef_venta_items set devueltas = 1 where venta_id = $1 and categoria = 'Cargadores'`, [ids.V1]));
c = await comision(ids.V1); assert.equal(Number(c.base), 110000); assert.equal(Number(c.comision), 300 + 1500);
await como('admin', () => db.query(`update ef_ventas set estado = 'anulada' where id = $1`, [ids.V2]));
c = await comision(ids.V2); assert.equal(Number(c.comision), 0); assert.equal(c.estado_comision, 'anulada');

// 6. Venta pagada → aprobada → pagada al asesor; después no se puede tocar.
await como('admin', () => db.query(`update ef_ventas set estado = 'pagada' where id = $1`, [ids.V1]));
assert.equal((await comision(ids.V1)).estado_comision, 'aprobada');
await como('admin', async () => {
  await assert.rejects(db.query(`select ef_pagar_comisiones($1, current_date, '')`, [ids.A]), /soporte/);
  const pago = await uno(`select ef_pagar_comisiones($1, current_date, 'CMP-001') as id`, [ids.A]);
  assert.equal(Number((await uno(`select valor from ef_pagos_comision where id = $1`, [pago.id])).valor), 1800);
  await assert.rejects(db.query(`update ef_ventas set asesor_id = $1 where id = $2`, [ids.B, ids.V1]), /ya se pagó/);
  await assert.rejects(db.query(`update ef_venta_items set devueltas = 2 where venta_id = $1`, [ids.V1]), /ya se pagó/);
  await assert.rejects(db.query(`delete from ef_ventas where id = $1`, [ids.V1]), /ya se pagó/);
});
assert.equal((await comision(ids.V1)).estado_comision, 'pagada');

// 7. Corregir el asesor de una venta sin pagar recalcula con el % del nuevo asesor.
await como('admin', () => db.query(`update ef_ventas set asesor_id = $1, origen_asesor = 'admin' where id = $2`, [ids.B, ids.V3]));
assert.equal(Number((await comision(ids.V3)).comision), 1000); // 5 % de 20.000

// 8. Informe por periodo.
const inf = await como('admin', () => filas(`select * from ef_informe_comisiones(current_date - 30, current_date)`));
const iA = inf.find(r => r.asesor_codigo === 'AS-001');
assert.deepEqual([iA.causada, iA.pagada, iA.pendiente_pago, iA.por_aprobar].map(Number), [1800, 1800, 0, 1000]);

// 9. Sin sesión: nada de precios mayoristas, asesores, ventas ni comisiones; ep_store solo el catálogo.
await como('anon', async () => {
  for (const t of ['ef_precios_mayoristas', 'ef_asesores', 'ef_ventas', 'ef_venta_items', 'ef_comisiones', 'ef_perfiles', 'ef_pagos_comision', 'ef_clientes_asesor'])
    await assert.rejects(db.query(`select * from ${t}`), denegado, t);
  await assert.rejects(db.query(`select ef_ve_mayoristas()`), /permission denied/);
  assert.deepEqual((await filas(`select path from ep_store`)).map(r => r.path), ['public/catalog']);
});

// 10. Cuenta sin perfil (alguien que se registró solo): rol público, nada privado.
await como('curioso', async () => {
  assert.equal((await uno(`select ef_rol() as r`)).r, 'publico');
  assert.equal((await filas(`select * from ef_precios_mayoristas`)).length, 0);
  assert.equal((await filas(`select * from ef_ventas`)).length, 0);
  assert.deepEqual((await filas(`select path from ep_store`)).map(r => r.path), ['public/catalog'], 'antes veía todo ep_store');
  await assert.rejects(db.query(`insert into ef_perfiles (user_id, rol) values ($1, 'admin')`, [U.curioso]), denegado);
});

// 11. Mayorista: ve precios mayoristas; no ve comisiones, asesores ni datos del admin.
await como('mayo', async () => {
  assert.equal((await filas(`select * from ef_precios_mayoristas`)).length, 1);
  assert.equal((await filas(`select * from ef_comisiones`)).length, 0);
  assert.equal((await filas(`select * from ef_asesores`)).length, 0);
  assert.equal((await filas(`select * from ep_store where path like 'store/%'`)).length, 0);
});

// 12. Asesor: solo lo suyo; no cambia su %; no paga; precios mayoristas solo si el admin lo autoriza.
await como('aseA', async () => {
  assert.deepEqual((await filas(`select codigo from ef_ventas order by codigo`)).map(r => r.codigo), ['V1', 'V4']);
  assert.equal((await filas(`select * from ef_asesores`)).length, 1);
  assert.equal((await filas(`select * from ef_comisiones`)).every(r => Number(r.asesor_id) === Number(ids.A)), true);
  assert.deepEqual((await filas(`select asesor_codigo from ef_informe_comisiones(current_date - 30, current_date)`)).map(r => r.asesor_codigo), ['AS-001']);
  assert.equal((await filas(`select * from ef_precios_mayoristas`)).length, 0);
  await db.query(`update ef_asesores set pct = 50 where id = $1`, [ids.A]); // RLS: no afecta filas
  await assert.rejects(db.query(`select ef_pagar_comisiones($1, current_date, 'X')`, [ids.A]), denegado);
});
assert.equal(Number((await como('admin', () => uno(`select pct from ef_asesores where id = $1`, [ids.A]))).pct), 10);
await como('admin', () => db.query(`update ef_perfiles set ve_mayoristas = true where user_id = $1`, [U.aseA]));
await como('aseA', async () => assert.equal((await filas(`select * from ef_precios_mayoristas`)).length, 1));

// 13. Asesor desactivado: pierde el acceso.
await como('admin', () => db.query(`update ef_perfiles set activo = false where user_id = $1`, [U.aseB]));
await como('aseB', async () => assert.equal((await filas(`select * from ef_ventas`)).length, 0));

console.log('Fase 4B: SQL probado, 13 escenarios OK');
