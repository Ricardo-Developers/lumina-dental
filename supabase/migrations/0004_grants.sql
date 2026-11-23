-- =============================================================================
-- Lumina Dental · 0004 · Permisos explícitos por rol
-- Los proyectos nuevos de Supabase no conceden permisos por defecto: aquí se
-- dan solo los necesarios. RLS sigue filtrando fila por fila.
--
--  anon (visitante)       -> SOLO lectura de contenido público.
--                            Nada sobre citas, pacientes, equipo, mensajes.
--  authenticated (equipo) -> acceso a tablas; las políticas RLS deciden.
--  service_role (servidor)-> todo (salta RLS; solo vive en el servidor).
-- =============================================================================

grant usage on schema public to anon, authenticated, service_role;

-- Visitante: contenido publicado
grant select on
  public.site_settings, public.booking_settings,
  public.service_categories, public.services,
  public.locations, public.location_hours,
  public.dentists, public.dentist_services, public.dentist_schedules,
  public.time_blocks,
  public.pages, public.faqs, public.testimonials, public.posts, public.media
to anon;

-- Equipo con sesión (RLS decide qué filas)
grant select, insert, update, delete on all tables in schema public to authenticated;
revoke insert, update, delete on public.activity_log, public.rate_limits from authenticated;
revoke select on public.rate_limits from authenticated;

-- Servidor
grant all on all tables in schema public to service_role;
grant usage, select on all sequences in schema public to service_role, authenticated;

-- is_staff() aparece en políticas que también evalúa el visitante
-- (devuelve false sin sesión). El esquema private no se expone por la API.
grant usage on schema private to anon;
grant execute on function private.is_staff() to anon;

-- Tablas futuras: mismos permisos para el equipo y el servidor (nunca anon)
alter default privileges in schema public grant select, insert, update, delete on tables to authenticated;
alter default privileges in schema public grant all on tables to service_role;
