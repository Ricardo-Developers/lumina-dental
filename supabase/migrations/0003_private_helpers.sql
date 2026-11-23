-- =============================================================================
-- Lumina Dental · 0003 · Ayudantes de RLS fuera de la API pública
-- Las funciones que usan las políticas (rol del usuario, dentista asociado)
-- se mueven al esquema "private", que la API REST de Supabase no expone.
-- Las políticas existentes siguen funcionando: referencian la función por su
-- identificador interno, no por su nombre.
-- =============================================================================

create schema if not exists private;
revoke all on schema private from public, anon;
grant usage on schema private to authenticated, service_role;

alter function public.current_staff_role() set schema private;
alter function public.current_dentist_id() set schema private;
alter function public.is_staff() set schema private;
alter function public.has_role(public.staff_role[]) set schema private;

-- has_role llama a current_staff_role: actualizar su referencia
create or replace function private.has_role(roles public.staff_role[])
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select coalesce((select private.current_staff_role()) = any (roles), false)
$$;

revoke execute on all functions in schema private from public, anon;
grant execute on all functions in schema private to authenticated, service_role;
