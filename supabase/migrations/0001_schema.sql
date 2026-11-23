-- =============================================================================
-- Lumina Dental · 0001 · Esquema base
-- Tablas, tipos, índices y seguridad por filas (RLS) en TODAS las tablas.
--
-- Reglas:
--  * Fechas y horas de citas en timestamptz (UTC). Los horarios semanales
--    (time) se interpretan en la zona horaria de booking_settings.timezone.
--  * La web pública (rol anon) solo lee contenido publicado. Nunca citas
--    ni pacientes. El servidor usa la clave secreta para reservar.
-- =============================================================================

create extension if not exists btree_gist with schema extensions;
create extension if not exists pgcrypto with schema extensions;

-- ---------------------------------------------------------------------------
-- Tipos
-- ---------------------------------------------------------------------------
create type public.staff_role as enum ('owner', 'admin', 'reception', 'dentist');
create type public.appointment_status as enum ('pending', 'confirmed', 'completed', 'cancelled', 'no_show');
create type public.appointment_source as enum ('web', 'admin', 'phone', 'chat');
create type public.block_kind as enum ('vacation', 'block', 'closure', 'holiday');
create type public.message_status as enum ('new', 'read', 'archived');
create type public.post_status as enum ('draft', 'published');

-- Marca de tiempo de actualización automática
create or replace function public.touch_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at := now();
  return new;
end;
$$;

-- ---------------------------------------------------------------------------
-- Configuración (filas únicas)
-- ---------------------------------------------------------------------------
create table public.site_settings (
  id smallint primary key default 1 check (id = 1),
  data jsonb not null,          -- textos, contactos, navegación, etiquetas (SiteSettings)
  theme jsonb not null default '{}'::jsonb, -- colores y tipografías editables
  updated_at timestamptz not null default now()
);

create table public.booking_settings (
  id smallint primary key default 1 check (id = 1),
  timezone text not null default 'America/Lima',
  slot_step_minutes int not null default 15 check (slot_step_minutes between 5 and 120),
  min_notice_minutes int not null default 120 check (min_notice_minutes >= 0),
  max_advance_days int not null default 60 check (max_advance_days between 1 and 365),
  max_future_per_phone int not null default 2 check (max_future_per_phone between 1 and 20),
  cancel_window_hours int not null default 24 check (cancel_window_hours between 0 and 336),
  auto_confirm boolean not null default true,
  updated_at timestamptz not null default now()
);

-- ---------------------------------------------------------------------------
-- Catálogo: servicios, sedes, dentistas
-- ---------------------------------------------------------------------------
create table public.service_categories (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique check (slug ~ '^[a-z0-9-]+$'),
  name text not null,
  sort_order int not null default 0,
  active boolean not null default true
);

create table public.services (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique check (slug ~ '^[a-z0-9-]+$'),
  category_id uuid not null references public.service_categories (id) on delete restrict,
  name text not null,
  summary text not null default '',
  description text not null default '',   -- Markdown
  details jsonb not null default '{}'::jsonb, -- qué incluye, para quién, preguntas, etc.
  duration_minutes int not null check (duration_minutes between 5 and 480),
  buffer_before_minutes int not null default 0 check (buffer_before_minutes between 0 and 120),
  buffer_after_minutes int not null default 10 check (buffer_after_minutes between 0 and 120),
  price_from numeric(10, 2) check (price_from is null or price_from >= 0),
  price_note text not null default '',
  image_path text,
  bookable boolean not null default true,
  active boolean not null default true,
  sort_order int not null default 0,
  updated_at timestamptz not null default now()
);
create index services_category_idx on public.services (category_id);

create table public.locations (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique check (slug ~ '^[a-z0-9-]+$'),
  name text not null,
  district text not null default '',
  address text not null,
  reference text not null default '',
  phone text not null default '',
  phone_display text not null default '',
  email text not null default '',
  lat double precision,
  lng double precision,
  image_path text,
  description text not null default '',
  active boolean not null default true,
  sort_order int not null default 0,
  updated_at timestamptz not null default now()
);

-- Horario de atención de la sede (puede tener varias franjas por día)
create table public.location_hours (
  id uuid primary key default gen_random_uuid(),
  location_id uuid not null references public.locations (id) on delete cascade,
  weekday smallint not null check (weekday between 0 and 6), -- 0 = domingo
  start_time time not null,
  end_time time not null,
  check (end_time > start_time)
);
create index location_hours_location_idx on public.location_hours (location_id, weekday);

create table public.dentists (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique check (slug ~ '^[a-z0-9-]+$'),
  name text not null,
  title text not null default '',        -- "Dra.", "Dr."
  specialty text not null default '',
  license text not null default '',      -- colegiatura (COP)
  bio text not null default '',
  photo_path text,
  languages text[] not null default '{}',
  active boolean not null default true,
  accepts_online_booking boolean not null default true,
  sort_order int not null default 0,
  updated_at timestamptz not null default now()
);

create table public.dentist_services (
  dentist_id uuid not null references public.dentists (id) on delete cascade,
  service_id uuid not null references public.services (id) on delete cascade,
  primary key (dentist_id, service_id)
);
create index dentist_services_service_idx on public.dentist_services (service_id);

-- Horario semanal del dentista en cada sede (turno partido = varias filas)
create table public.dentist_schedules (
  id uuid primary key default gen_random_uuid(),
  dentist_id uuid not null references public.dentists (id) on delete cascade,
  location_id uuid not null references public.locations (id) on delete cascade,
  weekday smallint not null check (weekday between 0 and 6),
  start_time time not null,
  end_time time not null,
  check (end_time > start_time)
);
create index dentist_schedules_idx on public.dentist_schedules (dentist_id, location_id, weekday);

-- Bloqueos: vacaciones, cierres de sede y feriados.
--  dentist_id y location_id nulos  -> cierre de toda la clínica (feriado)
--  solo location_id               -> cierre de una sede
--  dentist_id                     -> el dentista no atiende (en esa sede o en todas)
create table public.time_blocks (
  id uuid primary key default gen_random_uuid(),
  dentist_id uuid references public.dentists (id) on delete cascade,
  location_id uuid references public.locations (id) on delete cascade,
  kind public.block_kind not null default 'block',
  starts_at timestamptz not null,
  ends_at timestamptz not null,
  reason text not null default '',
  created_by uuid references auth.users (id) on delete set null,
  created_at timestamptz not null default now(),
  check (ends_at > starts_at)
);
create index time_blocks_range_idx on public.time_blocks using gist (tstzrange(starts_at, ends_at, '[)'));
create index time_blocks_dentist_idx on public.time_blocks (dentist_id);

-- ---------------------------------------------------------------------------
-- Equipo del panel (roles). Sin registro público: el primer usuario lo crea
-- un script con la clave secreta.
-- ---------------------------------------------------------------------------
create table public.staff (
  user_id uuid primary key references auth.users (id) on delete cascade,
  full_name text not null,
  email text not null,
  role public.staff_role not null,
  dentist_id uuid unique references public.dentists (id) on delete set null,
  active boolean not null default true,
  created_at timestamptz not null default now()
);

-- ---------------------------------------------------------------------------
-- Pacientes y citas (PRIVADO: nunca visibles para la web pública)
-- ---------------------------------------------------------------------------
create table public.patients (
  id uuid primary key default gen_random_uuid(),
  full_name text not null,
  phone text not null,
  phone_normalized text not null,         -- solo dígitos, con código de país
  email text,
  birth_date date,
  notes text not null default '',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create unique index patients_phone_idx on public.patients (phone_normalized);

create table public.appointments (
  id uuid primary key default gen_random_uuid(),
  code text not null unique,                       -- código corto para el paciente
  manage_token_hash text not null,                 -- sha256 del enlace secreto
  patient_id uuid not null references public.patients (id) on delete restrict,
  service_id uuid not null references public.services (id) on delete restrict,
  dentist_id uuid not null references public.dentists (id) on delete restrict,
  location_id uuid not null references public.locations (id) on delete restrict,
  starts_at timestamptz not null,                  -- inicio real (UTC)
  ends_at timestamptz not null,                    -- fin real (UTC)
  -- Rango ocupado incluyendo colchones de limpieza/preparación
  occupied tstzrange not null,
  status public.appointment_status not null default 'pending',
  source public.appointment_source not null default 'web',
  patient_notes text not null default '',
  internal_notes text not null default '',
  cancel_reason text not null default '',
  cancelled_at timestamptz,
  rescheduled_from uuid references public.appointments (id) on delete set null,
  created_by uuid references auth.users (id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (ends_at > starts_at),
  -- SIN DOBLES RESERVAS: un dentista no puede tener dos citas activas que se
  -- crucen (colchones incluidos). Postgres lo garantiza aunque dos personas
  -- reserven en el mismo instante.
  constraint appointments_no_overlap exclude using gist (
    dentist_id with =,
    occupied with &&
  ) where (status in ('pending', 'confirmed'))
);
create index appointments_starts_idx on public.appointments (starts_at);
create index appointments_patient_idx on public.appointments (patient_id);
create index appointments_location_idx on public.appointments (location_id, starts_at);

-- ---------------------------------------------------------------------------
-- Contenido editable del sitio
-- ---------------------------------------------------------------------------
create table public.pages (
  slug text primary key,                 -- 'inicio', 'nosotros', 'privacidad'…
  title text not null,
  seo jsonb not null default '{}'::jsonb,
  sections jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now()
);

create table public.faqs (
  id uuid primary key default gen_random_uuid(),
  question text not null,
  answer text not null,
  category text not null default 'general',
  sort_order int not null default 0,
  active boolean not null default true,
  updated_at timestamptz not null default now()
);

create table public.testimonials (
  id uuid primary key default gen_random_uuid(),
  author text not null,
  context text not null default '',       -- "Paciente de ortodoncia"
  quote text not null,
  photo_path text,
  is_sample boolean not null default false, -- contenido de ejemplo a reemplazar
  active boolean not null default true,
  sort_order int not null default 0,
  updated_at timestamptz not null default now()
);

create table public.posts (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique check (slug ~ '^[a-z0-9-]+$'),
  title text not null,
  excerpt text not null default '',
  body text not null default '',          -- Markdown
  cover_path text,
  author_dentist_id uuid references public.dentists (id) on delete set null,
  status public.post_status not null default 'draft',
  published_at timestamptz,
  seo jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now()
);

create table public.media (
  id uuid primary key default gen_random_uuid(),
  path text not null unique,              -- /media/... o ruta de Storage
  alt text not null default '',
  width int,
  height int,
  blur_data_url text,
  credit text not null default '',
  created_at timestamptz not null default now()
);

-- ---------------------------------------------------------------------------
-- Operación: mensajes, actividad, límites de intentos
-- ---------------------------------------------------------------------------
create table public.messages (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  email text,
  phone text,
  subject text not null default '',
  body text not null,
  source text not null default 'contact', -- 'contact' | 'chat'
  status public.message_status not null default 'new',
  created_at timestamptz not null default now()
);

create table public.activity_log (
  id bigint generated always as identity primary key,
  actor_id uuid references auth.users (id) on delete set null,
  action text not null,
  entity text not null,
  entity_id text,
  details jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);
create index activity_log_created_idx on public.activity_log (created_at desc);

create table public.rate_limits (
  key text primary key,                   -- 'booking:<hash de IP>'
  window_start timestamptz not null,
  hits int not null
);

-- Triggers de updated_at
create trigger touch before update on public.site_settings for each row execute function public.touch_updated_at();
create trigger touch before update on public.booking_settings for each row execute function public.touch_updated_at();
create trigger touch before update on public.services for each row execute function public.touch_updated_at();
create trigger touch before update on public.locations for each row execute function public.touch_updated_at();
create trigger touch before update on public.dentists for each row execute function public.touch_updated_at();
create trigger touch before update on public.patients for each row execute function public.touch_updated_at();
create trigger touch before update on public.appointments for each row execute function public.touch_updated_at();
create trigger touch before update on public.pages for each row execute function public.touch_updated_at();
create trigger touch before update on public.faqs for each row execute function public.touch_updated_at();
create trigger touch before update on public.testimonials for each row execute function public.touch_updated_at();
create trigger touch before update on public.posts for each row execute function public.touch_updated_at();

-- =============================================================================
-- Seguridad por filas (RLS)
-- =============================================================================

-- Ayudantes: rol del usuario conectado (security definer para no recursar RLS)
create or replace function public.current_staff_role()
returns public.staff_role
language sql
stable
security definer
set search_path = ''
as $$
  select s.role from public.staff s where s.user_id = (select auth.uid()) and s.active
$$;

create or replace function public.current_dentist_id()
returns uuid
language sql
stable
security definer
set search_path = ''
as $$
  select s.dentist_id from public.staff s where s.user_id = (select auth.uid()) and s.active
$$;

create or replace function public.is_staff()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (select 1 from public.staff s where s.user_id = (select auth.uid()) and s.active)
$$;

create or replace function public.has_role(roles public.staff_role[])
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select coalesce((select public.current_staff_role()) = any (roles), false)
$$;

revoke execute on function public.current_staff_role(), public.current_dentist_id(), public.is_staff(), public.has_role(public.staff_role[]) from public, anon;
grant execute on function public.current_staff_role(), public.current_dentist_id(), public.is_staff(), public.has_role(public.staff_role[]) to authenticated;

alter table public.site_settings enable row level security;
alter table public.booking_settings enable row level security;
alter table public.service_categories enable row level security;
alter table public.services enable row level security;
alter table public.locations enable row level security;
alter table public.location_hours enable row level security;
alter table public.dentists enable row level security;
alter table public.dentist_services enable row level security;
alter table public.dentist_schedules enable row level security;
alter table public.time_blocks enable row level security;
alter table public.staff enable row level security;
alter table public.patients enable row level security;
alter table public.appointments enable row level security;
alter table public.pages enable row level security;
alter table public.faqs enable row level security;
alter table public.testimonials enable row level security;
alter table public.posts enable row level security;
alter table public.media enable row level security;
alter table public.messages enable row level security;
alter table public.activity_log enable row level security;
alter table public.rate_limits enable row level security;

-- --- Lectura pública (solo contenido publicado) ---
create policy "público lee ajustes del sitio" on public.site_settings for select to anon, authenticated using (true);
create policy "público lee reglas de reserva" on public.booking_settings for select to anon, authenticated using (true);
create policy "público lee categorías activas" on public.service_categories for select to anon, authenticated using (active or (select public.is_staff()));
create policy "público lee servicios activos" on public.services for select to anon, authenticated using (active or (select public.is_staff()));
create policy "público lee sedes activas" on public.locations for select to anon, authenticated using (active or (select public.is_staff()));
create policy "público lee horario de sedes" on public.location_hours for select to anon, authenticated using (true);
create policy "público lee dentistas activos" on public.dentists for select to anon, authenticated using (active or (select public.is_staff()));
create policy "público lee servicios por dentista" on public.dentist_services for select to anon, authenticated using (true);
create policy "público lee horarios de dentistas" on public.dentist_schedules for select to anon, authenticated using (true);
-- Del público, solo cierres de sede/clínica (no vacaciones de personas)
create policy "público lee cierres y feriados" on public.time_blocks for select to anon, authenticated
  using (dentist_id is null or (select public.is_staff()));
create policy "público lee páginas" on public.pages for select to anon, authenticated using (true);
create policy "público lee preguntas activas" on public.faqs for select to anon, authenticated using (active or (select public.is_staff()));
create policy "público lee testimonios activos" on public.testimonials for select to anon, authenticated using (active or (select public.is_staff()));
create policy "público lee artículos publicados" on public.posts for select to anon, authenticated
  using ((status = 'published' and published_at <= now()) or (select public.is_staff()));
create policy "público lee medios" on public.media for select to anon, authenticated using (true);

-- --- Escritura del equipo: contenido y configuración (dueño y administrador) ---
create policy "admin edita ajustes" on public.site_settings for update to authenticated
  using ((select public.has_role(array['owner', 'admin']::public.staff_role[])));
create policy "admin edita reglas" on public.booking_settings for update to authenticated
  using ((select public.has_role(array['owner', 'admin']::public.staff_role[])));

do $$
declare t text;
begin
  foreach t in array array['service_categories', 'services', 'locations', 'location_hours', 'dentists',
                           'dentist_services', 'dentist_schedules', 'pages', 'faqs', 'testimonials', 'posts', 'media']
  loop
    execute format(
      'create policy "admin gestiona %1$s" on public.%1$I for all to authenticated
         using ((select public.has_role(array[''owner'', ''admin'']::public.staff_role[])))
         with check ((select public.has_role(array[''owner'', ''admin'']::public.staff_role[])))', t);
  end loop;
end $$;

-- Bloqueos: dueño, administrador y recepción; cada dentista los suyos
create policy "equipo gestiona bloqueos" on public.time_blocks for all to authenticated
  using ((select public.has_role(array['owner', 'admin', 'reception']::public.staff_role[]))
         or (dentist_id is not null and dentist_id = (select public.current_dentist_id())))
  with check ((select public.has_role(array['owner', 'admin', 'reception']::public.staff_role[]))
         or (dentist_id is not null and dentist_id = (select public.current_dentist_id())));

-- --- Equipo ---
create policy "equipo se ve a sí mismo, admin ve a todos" on public.staff for select to authenticated
  using (user_id = (select auth.uid()) or (select public.has_role(array['owner', 'admin']::public.staff_role[])));
create policy "dueño gestiona equipo" on public.staff for all to authenticated
  using ((select public.has_role(array['owner']::public.staff_role[])))
  with check ((select public.has_role(array['owner']::public.staff_role[])));

-- --- Pacientes y citas: solo equipo; el dentista ve lo suyo ---
create policy "recepción gestiona pacientes" on public.patients for all to authenticated
  using ((select public.has_role(array['owner', 'admin', 'reception']::public.staff_role[])))
  with check ((select public.has_role(array['owner', 'admin', 'reception']::public.staff_role[])));
create policy "dentista ve sus pacientes" on public.patients for select to authenticated
  using (exists (
    select 1 from public.appointments a
    where a.patient_id = patients.id and a.dentist_id = (select public.current_dentist_id())
  ));

create policy "recepción gestiona citas" on public.appointments for all to authenticated
  using ((select public.has_role(array['owner', 'admin', 'reception']::public.staff_role[])))
  with check ((select public.has_role(array['owner', 'admin', 'reception']::public.staff_role[])));
create policy "dentista ve sus citas" on public.appointments for select to authenticated
  using (dentist_id = (select public.current_dentist_id()));
create policy "dentista actualiza sus citas" on public.appointments for update to authenticated
  using (dentist_id = (select public.current_dentist_id()))
  with check (dentist_id = (select public.current_dentist_id()));

-- --- Mensajes y actividad: solo equipo (se insertan desde el servidor) ---
create policy "equipo lee mensajes" on public.messages for select to authenticated using ((select public.is_staff()));
create policy "equipo gestiona mensajes" on public.messages for update to authenticated
  using ((select public.has_role(array['owner', 'admin', 'reception']::public.staff_role[])));
create policy "admin lee actividad" on public.activity_log for select to authenticated
  using ((select public.has_role(array['owner', 'admin']::public.staff_role[])));

-- rate_limits: sin políticas = nadie salvo el servidor (clave secreta)
