-- ============================================================
-- ELECTROFUTURO · Fase 4B: portal de mayoristas y asesores con comisión
--
-- NO SE HA EJECUTADO. Es para el proyecto Supabase que ya usa admin.html.
-- Antes de correrlo, lee docs/portal/fase-4b-diseno.md (pasos 1 a 3).
--
-- Qué agrega:
--   ef_perfiles            rol de cada cuenta: admin, mayorista o asesor (sin fila = público)
--   ef_precios_mayoristas  precio mayorista por SKU; solo lo leen sesiones autorizadas
--   ef_asesores            asesores, código AS-001, % de comisión y % por categoría
--   ef_clientes_asesor     clientes con asesor fijo
--   ef_ventas / ef_venta_items  ventas con asesor; el % queda congelado en cada ítem
--   ef_pagos_comision      pagos al asesor, con fecha y soporte
--   ef_comisiones          vista: comisión por venta y su estado
--   ef_informe_comisiones  informe por periodo
--   ef_pagar_comisiones    marca comisiones aprobadas como pagadas
--   ef_cuentas, ef_asignar_rol, ef_publicar_mayoristas, ef_registrar_venta: las usa admin.html
-- Y restringe ep_store (datos del portal admin) a cuentas con rol admin.
--
-- Todo va en una transacción: si algo falla, no queda nada a medias.
-- ============================================================
begin;

-- ---------- 1. Perfiles y roles ----------
create table if not exists public.ef_perfiles (
  user_id       uuid primary key references auth.users(id) on delete cascade,
  rol           text not null check (rol in ('admin','mayorista','asesor')),
  nombre        text,
  asesor_id     bigint,                          -- solo para rol asesor
  ve_mayoristas boolean not null default false,  -- asesor autorizado a ver precios mayoristas
  activo        boolean not null default true,
  creado        timestamptz not null default now()
);

create or replace function public.ef_rol() returns text
language sql stable security definer set search_path = public as $$
  select coalesce((select rol from ef_perfiles where user_id = auth.uid() and activo), 'publico');
$$;

create or replace function public.ef_es_admin() returns boolean
language sql stable security definer set search_path = public as $$
  select ef_rol() = 'admin';
$$;

create or replace function public.ef_mi_asesor() returns bigint
language sql stable security definer set search_path = public as $$
  select asesor_id from ef_perfiles where user_id = auth.uid() and activo and rol = 'asesor';
$$;

create or replace function public.ef_ve_mayoristas() returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from ef_perfiles where user_id = auth.uid() and activo
                 and (rol in ('admin','mayorista') or (rol = 'asesor' and ve_mayoristas)));
$$;

-- ---------- 2. Precios mayoristas ----------
-- Un SKU sin fila aquí se muestra como "Consultar precio" en la vista mayorista.
create table if not exists public.ef_precios_mayoristas (
  sku         text primary key check (sku ~ '^[A-Z0-9-]{3,30}$'),
  precio      numeric(12,0) not null check (precio > 0),
  actualizado timestamptz not null default now()
);

-- ---------- 3. Asesores ----------
create or replace function public.ef_pct_valido(j jsonb) returns boolean
language sql immutable as $$
  select jsonb_typeof(j) = 'object' and not exists (
    select 1 from jsonb_each(j) e
    where jsonb_typeof(e.value) <> 'number' or (e.value)::text::numeric not between 0 and 100);
$$;

create sequence if not exists public.ef_asesor_seq;
create table if not exists public.ef_asesores (
  id            bigint generated always as identity primary key,
  codigo        text unique not null default ('AS-' || lpad(nextval('public.ef_asesor_seq')::text, 3, '0'))
                check (codigo ~ '^AS-[0-9]{3,5}$'),
  nombre        text not null check (length(trim(nombre)) between 2 and 120),
  documento     text not null check (length(trim(documento)) between 5 and 20),
  telefono      text,
  whatsapp      text,
  correo        text,
  pct           numeric(5,2) not null default 0 check (pct between 0 and 100),
  pct_categoria jsonb not null default '{}'::jsonb check (public.ef_pct_valido(pct_categoria)),  -- {"Celulares": 1.5}
  activo        boolean not null default true,
  creado        timestamptz not null default now()
);

do $$ begin
  alter table public.ef_perfiles add constraint ef_perfiles_asesor_fk
    foreign key (asesor_id) references public.ef_asesores(id);
exception when duplicate_object then null; end $$;

create or replace function public.ef_pct_para(p_asesor bigint, p_categoria text) returns numeric
language sql stable security definer set search_path = public as $$
  select coalesce((pct_categoria ->> p_categoria)::numeric, pct) from ef_asesores where id = p_asesor;
$$;

-- ---------- 4. Clientes con asesor fijo ----------
create table if not exists public.ef_clientes_asesor (
  cliente_doc    text primary key,   -- documento o NIT, como en el portal admin
  cliente_nombre text,
  asesor_id      bigint not null references public.ef_asesores(id),
  creado         timestamptz not null default now()
);

-- ---------- 5. Ventas, ítems y pagos de comisión ----------
create table if not exists public.ef_pagos_comision (
  id        bigint generated always as identity primary key,
  asesor_id bigint not null references public.ef_asesores(id),
  fecha     date not null default current_date,
  valor     numeric(12,0) not null check (valor > 0),
  soporte   text not null,   -- n.º de comprobante o enlace
  nota      text,
  creado    timestamptz not null default now()
);

create table if not exists public.ef_ventas (
  id               bigint generated always as identity primary key,
  codigo           text unique not null,    -- factura o pedido
  fecha            date not null default current_date,
  cliente_doc      text,
  cliente_nombre   text,
  asesor_id        bigint references public.ef_asesores(id),
  origen_asesor    text check (origen_asesor in ('enlace','manual','cliente','admin')),
  iva              numeric(12,0) not null default 0,  -- informativo: no entra en la comisión
  envio            numeric(12,0) not null default 0,  -- informativo: no entra en la comisión
  estado           text not null default 'pendiente' check (estado in ('pendiente','pagada','anulada')),
  pagada_fecha     date,
  pago_comision_id bigint references public.ef_pagos_comision(id),
  creado           timestamptz not null default now()
);

create table if not exists public.ef_venta_items (
  id          bigint generated always as identity primary key,
  venta_id    bigint not null references public.ef_ventas(id) on delete cascade,
  sku         text not null,
  categoria   text,
  cantidad    integer not null check (cantidad > 0),
  devueltas   integer not null default 0 check (devueltas >= 0),
  precio_neto numeric(12,0) not null check (precio_neto >= 0),  -- unitario, sin IVA y con descuentos aplicados
  pct         numeric(5,2) check (pct between 0 and 100),       -- se congela al registrar
  check (devueltas <= cantidad)
);

create index if not exists ix_ef_ventas_asesor on public.ef_ventas (asesor_id, fecha);
create index if not exists ix_ef_items_venta   on public.ef_venta_items (venta_id);

-- Venta: asesor fijo del cliente, fecha de pago y bloqueo cuando la comisión ya se pagó.
create or replace function public.ef_venta_antes() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if tg_op = 'DELETE' then
    if old.pago_comision_id is not null then
      raise exception 'La comisión de la venta % ya se pagó; no se puede borrar.', old.codigo;
    end if;
    return old;
  end if;
  if tg_op = 'UPDATE' and old.pago_comision_id is not null
     and (new.asesor_id is distinct from old.asesor_id or new.estado is distinct from old.estado) then
    raise exception 'La comisión de la venta % ya se pagó; no se puede cambiar el asesor ni el estado.', old.codigo;
  end if;
  if new.asesor_id is null and new.cliente_doc is not null then
    select asesor_id into new.asesor_id from ef_clientes_asesor where cliente_doc = new.cliente_doc;
    if new.asesor_id is not null then new.origen_asesor := 'cliente'; end if;
  end if;
  if new.asesor_id is not null and (tg_op = 'INSERT' or new.asesor_id is distinct from old.asesor_id)
     and not exists (select 1 from ef_asesores where id = new.asesor_id and activo) then
    raise exception 'El asesor no existe o está inactivo.';
  end if;
  if new.estado = 'pagada' and new.pagada_fecha is null then new.pagada_fecha := current_date; end if;
  if new.estado <> 'pagada' then new.pagada_fecha := null; end if;
  return new;
end $$;

drop trigger if exists ef_venta_antes on public.ef_ventas;
create trigger ef_venta_antes before insert or update or delete on public.ef_ventas
  for each row execute function public.ef_venta_antes();

-- Si el admin corrige el asesor, los ítems toman el % de ese asesor en ese momento.
create or replace function public.ef_venta_despues() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if new.asesor_id is distinct from old.asesor_id then
    update ef_venta_items set pct = case when new.asesor_id is null then null
                                         else ef_pct_para(new.asesor_id, categoria) end
    where venta_id = new.id;
  end if;
  return null;
end $$;

drop trigger if exists ef_venta_despues on public.ef_ventas;
create trigger ef_venta_despues after update of asesor_id on public.ef_ventas
  for each row execute function public.ef_venta_despues();

-- Ítem: congela el % vigente y no deja tocar ventas con comisión pagada.
create or replace function public.ef_item_antes() returns trigger
language plpgsql security definer set search_path = public as $$
declare v ef_ventas;
begin
  select * into v from ef_ventas where id = coalesce(new.venta_id, old.venta_id);
  if v.pago_comision_id is not null then
    raise exception 'La comisión de la venta % ya se pagó; registra el ajuste aparte.', v.codigo;
  end if;
  if tg_op = 'DELETE' then return old; end if;
  if tg_op = 'INSERT' and new.pct is null and v.asesor_id is not null then
    new.pct := ef_pct_para(v.asesor_id, new.categoria);
  end if;
  return new;
end $$;

drop trigger if exists ef_item_antes on public.ef_venta_items;
create trigger ef_item_antes before insert or update or delete on public.ef_venta_items
  for each row execute function public.ef_item_antes();

-- ---------- 6. Comisiones ----------
-- Base = cantidades no devueltas × precio neto. Anulada = 0.
-- Estados: pendiente (venta sin pagar) → aprobada (venta pagada) → pagada (al asesor).
create or replace view public.ef_comisiones with (security_invoker = true) as
select v.id as venta_id, v.codigo, v.fecha, v.asesor_id,
       a.codigo as asesor_codigo, a.nombre as asesor_nombre,
       v.cliente_nombre, v.estado as estado_venta,
       case when v.estado = 'anulada' then 0
            else coalesce(sum((i.cantidad - i.devueltas) * i.precio_neto), 0) end::numeric(12,0) as base,
       case when v.estado = 'anulada' then 0
            else round(coalesce(sum((i.cantidad - i.devueltas) * i.precio_neto * coalesce(i.pct, 0) / 100), 0)) end::numeric(12,0) as comision,
       case when v.estado = 'anulada' then 'anulada'
            when v.pago_comision_id is not null then 'pagada'
            when v.estado = 'pagada' then 'aprobada'
            else 'pendiente' end as estado_comision,
       v.pago_comision_id
from public.ef_ventas v
join public.ef_asesores a on a.id = v.asesor_id
left join public.ef_venta_items i on i.venta_id = v.id
group by v.id, a.id;

create or replace function public.ef_informe_comisiones(p_desde date, p_hasta date)
returns table (asesor_id bigint, asesor_codigo text, asesor_nombre text, ventas bigint,
               total_vendido numeric, por_aprobar numeric, causada numeric, pagada numeric, pendiente_pago numeric)
language sql stable security invoker set search_path = public as $$
  select c.asesor_id, c.asesor_codigo, c.asesor_nombre,
         count(*) filter (where c.estado_comision <> 'anulada'),
         coalesce(sum(c.base), 0),
         coalesce(sum(c.comision) filter (where c.estado_comision = 'pendiente'), 0),
         coalesce(sum(c.comision) filter (where c.estado_comision in ('aprobada','pagada')), 0),
         coalesce(sum(c.comision) filter (where c.estado_comision = 'pagada'), 0),
         coalesce(sum(c.comision) filter (where c.estado_comision = 'aprobada'), 0)
  from ef_comisiones c
  where c.fecha between p_desde and p_hasta
  group by c.asesor_id, c.asesor_codigo, c.asesor_nombre
  order by c.asesor_codigo;
$$;

create or replace function public.ef_pagar_comisiones(p_asesor bigint, p_hasta date, p_soporte text,
                                                      p_fecha date default current_date, p_nota text default null)
returns bigint
language plpgsql security definer set search_path = public as $$
declare v_id bigint; v_total numeric;
begin
  if not ef_es_admin() then raise exception 'Solo un administrador puede registrar pagos.' using errcode = '42501'; end if;
  if coalesce(trim(p_soporte), '') = '' then raise exception 'Falta el soporte del pago.'; end if;
  select coalesce(sum(comision), 0) into v_total from ef_comisiones
   where asesor_id = p_asesor and estado_comision = 'aprobada' and fecha <= p_hasta;
  if v_total <= 0 then raise exception 'No hay comisiones aprobadas para pagar.'; end if;
  insert into ef_pagos_comision (asesor_id, fecha, valor, soporte, nota)
  values (p_asesor, p_fecha, v_total, trim(p_soporte), p_nota) returning id into v_id;
  update ef_ventas set pago_comision_id = v_id
   where asesor_id = p_asesor and estado = 'pagada' and pago_comision_id is null and fecha <= p_hasta;
  return v_id;
end $$;

-- ---------- 6b. Funciones que usa el portal admin ----------
-- Un SKU aparece una sola vez por venta (las líneas repetidas se agrupan).
create unique index if not exists ux_ef_items_venta_sku on public.ef_venta_items (venta_id, sku);

-- Cuentas con rol y su correo. auth.users solo se lee aquí, y solo un admin.
create or replace function public.ef_cuentas()
returns table (user_id uuid, correo text, rol text, nombre text, asesor_codigo text, ve_mayoristas boolean, activo boolean)
language plpgsql stable security definer set search_path = public as $$
begin
  if not ef_es_admin() then raise exception 'Solo un administrador puede ver las cuentas.' using errcode = '42501'; end if;
  return query
    select p.user_id, u.email::text, p.rol, p.nombre, a.codigo, p.ve_mayoristas, p.activo
    from ef_perfiles p join auth.users u on u.id = p.user_id
    left join ef_asesores a on a.id = p.asesor_id
    order by p.rol, u.email;
end $$;

-- Da o cambia el rol de una cuenta ya creada en Supabase → Authentication → Invite user.
create or replace function public.ef_asignar_rol(p_correo text, p_rol text, p_nombre text default null,
                                                 p_asesor_codigo text default null, p_ve_mayoristas boolean default false,
                                                 p_activo boolean default true)
returns uuid
language plpgsql security definer set search_path = public as $$
declare v_user uuid; v_asesor bigint;
begin
  if not ef_es_admin() then raise exception 'Solo un administrador puede asignar roles.' using errcode = '42501'; end if;
  if p_rol is null or p_rol not in ('admin','mayorista','asesor') then raise exception 'Rol no válido.'; end if;
  select id into v_user from auth.users where lower(email) = lower(trim(p_correo));
  if v_user is null then
    raise exception 'No hay ninguna cuenta con el correo %. Créala primero en Supabase → Authentication → Invite user.', trim(p_correo);
  end if;
  if v_user = auth.uid() then raise exception 'Tu propia cuenta no se cambia desde aquí.'; end if;
  if p_rol = 'asesor' then
    select id into v_asesor from ef_asesores where codigo = upper(trim(coalesce(p_asesor_codigo, '')));
    if v_asesor is null then raise exception 'Para el rol asesor elige un asesor que exista.'; end if;
  end if;
  insert into ef_perfiles (user_id, rol, nombre, asesor_id, ve_mayoristas, activo)
  values (v_user, p_rol, nullif(trim(coalesce(p_nombre, '')), ''), v_asesor, p_rol = 'asesor' and coalesce(p_ve_mayoristas, false),
          coalesce(p_activo, true))
  on conflict (user_id) do update set rol = excluded.rol, nombre = excluded.nombre, asesor_id = excluded.asesor_id,
                                      ve_mayoristas = excluded.ve_mayoristas, activo = excluded.activo;
  return v_user;
end $$;

-- Reemplaza toda la lista de precios mayoristas: [{"sku": "EF-CC-001", "precio": 12000}, …]
create or replace function public.ef_publicar_mayoristas(p_lista jsonb)
returns integer
language plpgsql security definer set search_path = public as $$
declare n integer;
begin
  if not ef_es_admin() then raise exception 'Solo un administrador puede publicar precios.' using errcode = '42501'; end if;
  if jsonb_typeof(p_lista) is distinct from 'array' or jsonb_array_length(p_lista) = 0 then
    raise exception 'La lista de precios está vacía.';
  end if;
  delete from ef_precios_mayoristas where sku is not null;
  insert into ef_precios_mayoristas (sku, precio)
  select upper(trim(x->>'sku')), round((x->>'precio')::numeric) from jsonb_array_elements(p_lista) x;
  get diagnostics n = row_count;
  return n;
end $$;

-- Crea o actualiza una venta del POS con su asesor. Si la comisión ya se pagó, no cambia nada.
-- {"codigo","fecha","cliente_doc","cliente_nombre","asesor_codigo","origen","iva","envio","estado",
--  "items":[{"sku","categoria","cantidad","devueltas","precio_neto"}]}
create or replace function public.ef_registrar_venta(p jsonb)
returns text
language plpgsql security definer set search_path = public as $$
declare v ef_ventas; v_asesor bigint; v_id bigint;
begin
  if not ef_es_admin() then raise exception 'Solo un administrador puede registrar ventas.' using errcode = '42501'; end if;
  if coalesce(trim(p->>'codigo'), '') = '' then raise exception 'Falta el código de la venta.'; end if;
  if coalesce(p->>'asesor_codigo', '') <> '' then
    select id into v_asesor from ef_asesores where codigo = upper(trim(p->>'asesor_codigo'));
    if v_asesor is null then raise exception 'No existe el asesor %.', p->>'asesor_codigo'; end if;
  end if;
  select * into v from ef_ventas where codigo = trim(p->>'codigo');
  if v.pago_comision_id is not null then return 'pagada'; end if;
  if v.id is null then
    insert into ef_ventas (codigo, fecha, cliente_doc, cliente_nombre, asesor_id, origen_asesor, iva, envio, estado)
    values (trim(p->>'codigo'), coalesce((p->>'fecha')::date, current_date), nullif(p->>'cliente_doc', ''), p->>'cliente_nombre',
            v_asesor, case when v_asesor is null then null else coalesce(nullif(p->>'origen', ''), 'admin') end,
            coalesce((p->>'iva')::numeric, 0), coalesce((p->>'envio')::numeric, 0), coalesce(nullif(p->>'estado', ''), 'pendiente'))
    returning id into v_id;
  else
    v_id := v.id;
    update ef_ventas set fecha = coalesce((p->>'fecha')::date, fecha), cliente_doc = nullif(p->>'cliente_doc', ''),
           cliente_nombre = p->>'cliente_nombre', asesor_id = v_asesor,
           origen_asesor = case when v_asesor is null then null
                                when v_asesor is distinct from v.asesor_id then coalesce(nullif(p->>'origen', ''), 'admin')
                                else origen_asesor end,
           iva = coalesce((p->>'iva')::numeric, 0), envio = coalesce((p->>'envio')::numeric, 0),
           estado = coalesce(nullif(p->>'estado', ''), 'pendiente')
     where id = v_id;
  end if;
  -- Ítems: los que siguen conservan su % congelado; los nuevos toman el % de hoy.
  create temp table if not exists ef_tmp_items (sku text, categoria text, cantidad int, devueltas int, precio_neto numeric) on commit drop;
  delete from ef_tmp_items;
  insert into ef_tmp_items
  select upper(trim(e->>'sku')), max(e->>'categoria'), sum((e->>'cantidad')::int), sum(coalesce((e->>'devueltas')::int, 0)),
         coalesce(round(sum((e->>'cantidad')::int * (e->>'precio_neto')::numeric) / nullif(sum((e->>'cantidad')::int), 0)), 0)
  from jsonb_array_elements(coalesce(p->'items', '[]'::jsonb)) e group by 1;
  delete from ef_venta_items i where i.venta_id = v_id and not exists (select 1 from ef_tmp_items x where x.sku = i.sku);
  insert into ef_venta_items (venta_id, sku, categoria, cantidad, devueltas, precio_neto)
  select v_id, sku, categoria, cantidad, devueltas, precio_neto from ef_tmp_items
  on conflict (venta_id, sku) do update set categoria = excluded.categoria, cantidad = excluded.cantidad,
                                           devueltas = excluded.devueltas, precio_neto = excluded.precio_neto;
  return case when v.id is null then 'creada' else 'actualizada' end;
end $$;

-- ---------- 7. Reglas de acceso por fila ----------
alter table public.ef_perfiles           enable row level security;
alter table public.ef_precios_mayoristas enable row level security;
alter table public.ef_asesores           enable row level security;
alter table public.ef_clientes_asesor    enable row level security;
alter table public.ef_ventas             enable row level security;
alter table public.ef_venta_items        enable row level security;
alter table public.ef_pagos_comision     enable row level security;

drop policy if exists perfiles_leer  on public.ef_perfiles;
drop policy if exists perfiles_admin on public.ef_perfiles;
create policy perfiles_leer  on public.ef_perfiles for select to authenticated using (user_id = auth.uid() or public.ef_es_admin());
create policy perfiles_admin on public.ef_perfiles for all    to authenticated using (public.ef_es_admin()) with check (public.ef_es_admin());

drop policy if exists mayoristas_leer  on public.ef_precios_mayoristas;
drop policy if exists mayoristas_admin on public.ef_precios_mayoristas;
create policy mayoristas_leer  on public.ef_precios_mayoristas for select to authenticated using (public.ef_ve_mayoristas());
create policy mayoristas_admin on public.ef_precios_mayoristas for all    to authenticated using (public.ef_es_admin()) with check (public.ef_es_admin());

drop policy if exists asesores_leer  on public.ef_asesores;
drop policy if exists asesores_admin on public.ef_asesores;
create policy asesores_leer  on public.ef_asesores for select to authenticated using (public.ef_es_admin() or id = public.ef_mi_asesor());
create policy asesores_admin on public.ef_asesores for all    to authenticated using (public.ef_es_admin()) with check (public.ef_es_admin());

drop policy if exists clientes_asesor_leer  on public.ef_clientes_asesor;
drop policy if exists clientes_asesor_admin on public.ef_clientes_asesor;
create policy clientes_asesor_leer  on public.ef_clientes_asesor for select to authenticated using (public.ef_es_admin() or asesor_id = public.ef_mi_asesor());
create policy clientes_asesor_admin on public.ef_clientes_asesor for all    to authenticated using (public.ef_es_admin()) with check (public.ef_es_admin());

drop policy if exists ventas_leer  on public.ef_ventas;
drop policy if exists ventas_admin on public.ef_ventas;
create policy ventas_leer  on public.ef_ventas for select to authenticated using (public.ef_es_admin() or asesor_id = public.ef_mi_asesor());
create policy ventas_admin on public.ef_ventas for all    to authenticated using (public.ef_es_admin()) with check (public.ef_es_admin());

drop policy if exists items_leer  on public.ef_venta_items;
drop policy if exists items_admin on public.ef_venta_items;
create policy items_leer  on public.ef_venta_items for select to authenticated using (
  public.ef_es_admin() or exists (select 1 from public.ef_ventas v where v.id = venta_id and v.asesor_id = public.ef_mi_asesor()));
create policy items_admin on public.ef_venta_items for all to authenticated using (public.ef_es_admin()) with check (public.ef_es_admin());

drop policy if exists pagos_leer  on public.ef_pagos_comision;
drop policy if exists pagos_admin on public.ef_pagos_comision;
create policy pagos_leer  on public.ef_pagos_comision for select to authenticated using (public.ef_es_admin() or asesor_id = public.ef_mi_asesor());
create policy pagos_admin on public.ef_pagos_comision for all    to authenticated using (public.ef_es_admin()) with check (public.ef_es_admin());

-- Sin sesión no se lee nada de esto (Supabase da permisos por defecto a anon; se quitan).
revoke all on public.ef_perfiles, public.ef_precios_mayoristas, public.ef_asesores, public.ef_clientes_asesor,
              public.ef_ventas, public.ef_venta_items, public.ef_pagos_comision, public.ef_comisiones from anon;
grant select, insert, update, delete on public.ef_perfiles, public.ef_precios_mayoristas, public.ef_asesores,
              public.ef_clientes_asesor, public.ef_ventas, public.ef_venta_items, public.ef_pagos_comision to authenticated;
grant select on public.ef_comisiones to authenticated;
grant usage on sequence public.ef_asesor_seq to authenticated;

revoke all on function public.ef_rol(), public.ef_es_admin(), public.ef_mi_asesor(), public.ef_ve_mayoristas(),
              public.ef_pct_para(bigint, text), public.ef_informe_comisiones(date, date),
              public.ef_pagar_comisiones(bigint, date, text, date, text), public.ef_cuentas(),
              public.ef_asignar_rol(text, text, text, text, boolean, boolean), public.ef_publicar_mayoristas(jsonb),
              public.ef_registrar_venta(jsonb) from public, anon;
grant execute on function public.ef_rol(), public.ef_es_admin(), public.ef_mi_asesor(), public.ef_ve_mayoristas(),
              public.ef_pct_para(bigint, text), public.ef_informe_comisiones(date, date),
              public.ef_pagar_comisiones(bigint, date, text, date, text), public.ef_cuentas(),
              public.ef_asignar_rol(text, text, text, text, boolean, boolean), public.ef_publicar_mayoristas(jsonb),
              public.ef_registrar_venta(jsonb) to authenticated;

-- ---------- 8. Administradores ----------
-- [Pendiente] Escribe los correos de las cuentas que hoy entran a la nube del portal admin.
insert into public.ef_perfiles (user_id, rol, nombre)
select id, 'admin', email from auth.users
where lower(email) in ('pon-aqui-el-correo-admin')
on conflict (user_id) do update set rol = 'admin', activo = true;

do $$ begin
  if not exists (select 1 from public.ef_perfiles where rol = 'admin' and activo) then
    raise exception 'No hay ningún administrador. Escribe los correos en el paso 8; no se aplicó ningún cambio.';
  end if;
end $$;

-- ---------- 9. ep_store (portal admin) solo para admin ----------
-- Hoy cualquier cuenta que inicie sesión pasa como "authenticated". Con mayoristas y asesores
-- iniciando sesión, los datos del portal admin (ventas, clientes, costos) deben quedar solo para admin.
-- El catálogo público (public/catalog, sin costos ni precios mayoristas) sigue legible como hoy.
-- En un proyecto nuevo la tabla aún no existe: se crea vacía (el admin la llena al conectarse).
create table if not exists public.ep_store (path text primary key, data jsonb, updated_at timestamptz default now());
grant select on public.ep_store to anon;
grant select, insert, update, delete on public.ep_store to authenticated;
do $$ declare p record; begin
  for p in select policyname from pg_policies where schemaname = 'public' and tablename = 'ep_store' loop
    execute format('drop policy %I on public.ep_store', p.policyname);
  end loop;
end $$;
alter table public.ep_store enable row level security;
create policy ep_store_catalogo on public.ep_store for select to anon, authenticated using (path = 'public/catalog');
create policy ep_store_admin    on public.ep_store for all to authenticated using (public.ef_es_admin()) with check (public.ef_es_admin());

commit;
