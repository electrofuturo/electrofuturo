-- ============================================================
-- ELECTROFUTURO · Fase 4C: revendedores con link privado de precios
--
-- NO SE HA EJECUTADO. Va DESPUÉS de supabase/fase-4b-portal.sql.
-- Lee docs/portal/fase-4c-revendedores.md antes de correrlo.
--
-- Qué agrega:
--   rol 'revendedor' en ef_perfiles
--   ef_revendedores               base (mayorista o público), % de ganancia, WhatsApp y código del link
--   ef_guardar_revendedor         el admin crea o edita un revendedor (la cuenta ya debe existir)
--   ef_nuevo_codigo_revendedor    el admin cambia el código si el link se filtró
--   ef_revendedores_admin         lista para el portal admin (con el correo)
--   ef_catalogo_revendedor        lo usa la página /c/<código>: devuelve SOLO los precios finales
-- ============================================================
begin;

-- ---------- 1. Rol revendedor ----------
alter table public.ef_perfiles drop constraint if exists ef_perfiles_rol_check;
alter table public.ef_perfiles add constraint ef_perfiles_rol_check
  check (rol in ('admin','mayorista','asesor','revendedor'));

-- ---------- 2. Revendedores ----------
create table if not exists public.ef_revendedores (
  user_id     uuid primary key references auth.users(id) on delete cascade,
  codigo      text unique not null check (codigo ~ '^[a-z0-9]{10,16}$'),
  nombre      text not null check (length(trim(nombre)) between 2 and 80),
  whatsapp    text not null check (whatsapp ~ '^57[0-9]{10}$'),   -- a este número llegan los pedidos del link
  base        text not null default 'mayorista' check (base in ('mayorista','publico')),
  pct         numeric(5,2) not null default 0 check (pct between 0 and 300),
  activo      boolean not null default true,
  creado      timestamptz not null default now(),
  actualizado timestamptz not null default now()
);

-- 12 caracteres hexadecimales de gen_random_uuid (aleatorio criptográfico): no se pueden adivinar.
create or replace function public.ef_codigo_aleatorio() returns text
language sql volatile as $$
  select substr(replace(gen_random_uuid()::text, '-', ''), 1, 12);
$$;

-- Un revendedor con base mayorista también ve los precios mayoristas en /mayoristas.
create or replace function public.ef_ve_mayoristas() returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from ef_perfiles p where p.user_id = auth.uid() and p.activo
                 and (p.rol in ('admin','mayorista') or (p.rol = 'asesor' and p.ve_mayoristas)
                      or (p.rol = 'revendedor' and exists (select 1 from ef_revendedores r
                                                           where r.user_id = p.user_id and r.activo and r.base = 'mayorista'))));
$$;

-- El portal admin ya no deja asignar 'revendedor' desde «Cuentas»: se hace en «Revendedores».
-- ef_asignar_rol sigue aceptando solo admin, mayorista y asesor (ver fase 4B).

-- ---------- 3. Funciones del portal admin ----------
create or replace function public.ef_guardar_revendedor(p_correo text, p_nombre text, p_whatsapp text,
                                                        p_base text, p_pct numeric, p_activo boolean default true)
returns text
language plpgsql security definer set search_path = public as $$
declare v_user uuid; v_rol text; v_codigo text; v_wa text;
begin
  if not ef_es_admin() then raise exception 'Solo un administrador puede crear revendedores.' using errcode = '42501'; end if;
  select id into v_user from auth.users where lower(email) = lower(trim(p_correo));
  if v_user is null then raise exception 'No hay ninguna cuenta con el correo %.', trim(p_correo); end if;
  if v_user = auth.uid() then raise exception 'Tu propia cuenta no se cambia desde aquí.'; end if;
  select rol into v_rol from ef_perfiles where user_id = v_user;
  if v_rol is not null and v_rol <> 'revendedor' then
    raise exception 'Esa cuenta ya tiene el rol %. Usa otro correo o cámbiale el rol en «Cuentas».', v_rol;
  end if;
  if p_base is null or p_base not in ('mayorista','publico') then raise exception 'La base debe ser mayorista o público.'; end if;
  if p_pct is null or p_pct < 0 or p_pct > 300 then raise exception 'El porcentaje debe estar entre 0 y 300.'; end if;
  v_wa := regexp_replace(coalesce(p_whatsapp, ''), '\D', '', 'g');
  if length(v_wa) = 10 then v_wa := '57' || v_wa; end if;
  if v_wa !~ '^57[0-9]{10}$' then raise exception 'WhatsApp no válido: escribe el celular de 10 dígitos.'; end if;

  insert into ef_perfiles (user_id, rol, nombre, activo) values (v_user, 'revendedor', trim(p_nombre), coalesce(p_activo, true))
  on conflict (user_id) do update set rol = 'revendedor', nombre = excluded.nombre, activo = excluded.activo;

  insert into ef_revendedores (user_id, codigo, nombre, whatsapp, base, pct, activo)
  values (v_user, ef_codigo_aleatorio(), trim(p_nombre), v_wa, p_base, round(p_pct, 2), coalesce(p_activo, true))
  on conflict (user_id) do update set nombre = excluded.nombre, whatsapp = excluded.whatsapp, base = excluded.base,
                                      pct = excluded.pct, activo = excluded.activo, actualizado = now()
  returning codigo into v_codigo;
  return v_codigo;
end $$;

create or replace function public.ef_nuevo_codigo_revendedor(p_user uuid)
returns text
language plpgsql security definer set search_path = public as $$
declare v_codigo text;
begin
  if not ef_es_admin() then raise exception 'Solo un administrador puede cambiar el link.' using errcode = '42501'; end if;
  update ef_revendedores set codigo = ef_codigo_aleatorio(), actualizado = now() where user_id = p_user returning codigo into v_codigo;
  if v_codigo is null then raise exception 'Ese revendedor no existe.'; end if;
  return v_codigo;
end $$;

create or replace function public.ef_revendedores_admin()
returns table (user_id uuid, correo text, nombre text, whatsapp text, base text, pct numeric, codigo text, activo boolean)
language plpgsql stable security definer set search_path = public as $$
begin
  if not ef_es_admin() then raise exception 'Solo un administrador puede ver los revendedores.' using errcode = '42501'; end if;
  return query
    select r.user_id, u.email::text, r.nombre, r.whatsapp, r.base, r.pct, r.codigo, r.activo and coalesce(p.activo, false)
    from ef_revendedores r join auth.users u on u.id = r.user_id
    left join ef_perfiles p on p.user_id = r.user_id and p.rol = 'revendedor'
    order by r.nombre;
end $$;

-- ---------- 4. Catálogo del link (sin sesión) ----------
-- Devuelve el nombre, el WhatsApp del revendedor y el precio final por SKU:
-- base × (1 + % / 100), redondeado a la centena hacia arriba. Nunca devuelve la base ni el %.
-- Código inexistente, revendedor inactivo o cuenta sin rol revendedor: null.
create or replace function public.ef_catalogo_revendedor(p_codigo text)
returns jsonb
language plpgsql stable security definer set search_path = public as $$
declare r ef_revendedores;
begin
  if p_codigo is null or p_codigo !~ '^[a-z0-9]{10,16}$' then return null; end if;
  select x.* into r from ef_revendedores x join ef_perfiles p on p.user_id = x.user_id
   where x.codigo = p_codigo and x.activo and p.activo and p.rol = 'revendedor';
  if r.user_id is null then return null; end if;
  return jsonb_build_object('nombre', r.nombre, 'whatsapp', r.whatsapp, 'precios', coalesce((
    select jsonb_object_agg(b.sku, ceil(b.precio * (1 + r.pct / 100) / 100) * 100)
    from (
      select m.sku, m.precio from ef_precios_mayoristas m where r.base = 'mayorista'
      union all
      select upper(e.key), (e.value->>'price')::numeric
      from ep_store s, jsonb_each(coalesce(s.data->'items', '{}'::jsonb)) e
      where r.base = 'publico' and s.path = 'public/catalog'
        and jsonb_typeof(e.value->'price') = 'number' and (e.value->>'price')::numeric > 0
    ) b), '{}'::jsonb));
end $$;

-- ---------- 5. Acceso ----------
alter table public.ef_revendedores enable row level security;
drop policy if exists revendedores_leer  on public.ef_revendedores;
drop policy if exists revendedores_admin on public.ef_revendedores;
-- El revendedor lee su propia fila (para ver su link en /mayoristas); solo el admin la cambia.
create policy revendedores_leer  on public.ef_revendedores for select to authenticated using (user_id = auth.uid() or public.ef_es_admin());
create policy revendedores_admin on public.ef_revendedores for all    to authenticated using (public.ef_es_admin()) with check (public.ef_es_admin());

revoke all on public.ef_revendedores from anon;
grant select, insert, update, delete on public.ef_revendedores to authenticated;

revoke all on function public.ef_codigo_aleatorio(), public.ef_guardar_revendedor(text, text, text, text, numeric, boolean),
              public.ef_nuevo_codigo_revendedor(uuid), public.ef_revendedores_admin(), public.ef_catalogo_revendedor(text)
  from public, anon;
grant execute on function public.ef_guardar_revendedor(text, text, text, text, numeric, boolean),
              public.ef_nuevo_codigo_revendedor(uuid), public.ef_revendedores_admin() to authenticated;
-- El link se abre sin sesión: anon solo puede llamar esta función.
grant execute on function public.ef_catalogo_revendedor(text) to anon, authenticated;

commit;
