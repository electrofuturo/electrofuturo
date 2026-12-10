-- ============================================================
-- ELECTROFUTURO · Fase 4D: cuatro precios base para revendedores
--
-- Va DESPUÉS de supabase/fase-4c-revendedores.sql. Se puede correr más de una vez.
--
-- La base de un revendedor ahora puede ser:
--   costo      el costo unitario del producto (campo «Costo» del Inventario)
--   punto      «Precio punto»      (precio 2 del Inventario)
--   mayorista  «Precio mayorista»  (precio 3 del Inventario)
--   publico    «Precio público»    (precio 1, cliente final)
-- Los valores se leen del Inventario que el portal admin sincroniza en la nube
-- (ep_store, fila store/products). El link sigue recibiendo SOLO el precio final.
-- ============================================================
begin;

alter table public.ef_revendedores drop constraint if exists ef_revendedores_base_check;
alter table public.ef_revendedores add constraint ef_revendedores_base_check
  check (base in ('costo','punto','mayorista','publico'));

-- Igual que en 4C; solo cambia la lista de bases aceptadas.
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
  if p_base is null or p_base not in ('costo','punto','mayorista','publico') then
    raise exception 'La base debe ser costo, punto, mayorista o público.';
  end if;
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

-- Precio final = base × (1 + % / 100), redondeado a la centena hacia arriba. Nunca devuelve la base ni el %.
create or replace function public.ef_catalogo_revendedor(p_codigo text)
returns jsonb
language plpgsql stable security definer set search_path = public as $$
declare r ef_revendedores; v_campo text;
begin
  if p_codigo is null or p_codigo !~ '^[a-z0-9]{10,16}$' then return null; end if;
  select x.* into r from ef_revendedores x join ef_perfiles p on p.user_id = x.user_id
   where x.codigo = p_codigo and x.activo and p.activo and p.rol = 'revendedor';
  if r.user_id is null then return null; end if;
  v_campo := case r.base when 'costo' then 'cost' when 'punto' then 'price2' when 'mayorista' then 'price3' else 'price' end;
  return jsonb_build_object('nombre', r.nombre, 'whatsapp', r.whatsapp, 'precios', coalesce((
    select jsonb_object_agg(b.sku, ceil(b.precio * (1 + r.pct / 100) / 100) * 100)
    from (
      select upper(trim(p->>'code')) sku, (p->>v_campo)::numeric precio
      from ep_store s, jsonb_array_elements(s.data->'v') p
      where s.path = 'store/products' and jsonb_typeof(s.data->'v') = 'array'
        and coalesce(p->>'seed', 'false') <> 'true'
        and coalesce(trim(p->>'code'), '') <> ''
        and coalesce(p->>v_campo, '') ~ '^[0-9]+(\.[0-9]+)?$'
    ) b where b.precio > 0), '{}'::jsonb));
end $$;

revoke all on function public.ef_catalogo_revendedor(text), public.ef_guardar_revendedor(text, text, text, text, numeric, boolean)
  from public, anon;
grant execute on function public.ef_guardar_revendedor(text, text, text, text, numeric, boolean) to authenticated;
grant execute on function public.ef_catalogo_revendedor(text) to anon, authenticated;

commit;
