-- ============================================================
-- ELECTROFUTURO · Fase 4E: el pedido con código de asesor va a su WhatsApp
--
-- Va DESPUÉS de la Fase 4B. Se puede correr más de una vez.
-- La tienda (sin sesión) solo puede preguntar «¿cuál es el WhatsApp del asesor AS-014?».
-- No devuelve nombre, documento, correo ni comisiones. Asesor inactivo o sin WhatsApp: null.
-- ============================================================
begin;

create or replace function public.ef_whatsapp_asesor(p_codigo text)
returns text
language sql stable security definer set search_path = public as $$
  select case when length(w) = 10 then '57' || w when w ~ '^57[0-9]{10}$' then w end
  from (select regexp_replace(coalesce(a.whatsapp, ''), '\D', '', 'g') w
        from ef_asesores a
        where p_codigo ~ '^AS-[0-9]{3,5}$' and a.codigo = upper(p_codigo) and a.activo) x;
$$;

revoke all on function public.ef_whatsapp_asesor(text) from public;
grant execute on function public.ef_whatsapp_asesor(text) to anon, authenticated;

commit;
