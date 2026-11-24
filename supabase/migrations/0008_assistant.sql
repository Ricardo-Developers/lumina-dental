-- =============================================================================
-- Lumina Dental · 0008 · Asistente del sitio
-- Configuración técnica del asistente (encendido, uso de IA, orden de modelos
-- gratuitos de OpenRouter y límite diario). Sus textos viven en `pages`
-- (slug "asistente") y se editan con el editor de páginas.
-- El visitante NO lee esta tabla: la consulta el servidor con su clave.
-- =============================================================================

create table public.assistant_settings (
  id smallint primary key default 1 check (id = 1),
  enabled boolean not null default true,          -- muestra la burbuja en el sitio
  ai_enabled boolean not null default true,       -- usa IA para preguntas abiertas (si no: solo reglas)
  models text[] not null default '{}',            -- orden de prueba; vacío = orden sugerido del código
  daily_ai_limit int not null default 50 check (daily_ai_limit between 0 and 5000),
  updated_at timestamptz not null default now()
);

insert into public.assistant_settings (id) values (1) on conflict (id) do nothing;

create trigger touch before update on public.assistant_settings
  for each row execute function public.touch_updated_at();

alter table public.assistant_settings enable row level security;

create policy "equipo lee asistente" on public.assistant_settings for select to authenticated
  using ((select private.is_staff()));
create policy "admin edita asistente" on public.assistant_settings for update to authenticated
  using ((select private.has_role(array['owner', 'admin']::public.staff_role[])));

-- Permisos explícitos (el proyecto no concede nada por defecto)
revoke all on public.assistant_settings from anon;
grant select, update on public.assistant_settings to authenticated;
grant all on public.assistant_settings to service_role;
