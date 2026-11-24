-- =============================================================================
-- Lumina Dental · setup.sql
-- Pega TODO este archivo en Supabase > SQL Editor > New query y pulsa Run.
-- Crea las tablas, la seguridad (RLS), las funciones de reserva y los datos
-- de ejemplo. Generado por `npm run db:build`: no editar a mano.
-- =============================================================================

-- >>> 0001_schema.sql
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

-- >>> 0002_booking.sql
-- =============================================================================
-- Lumina Dental · 0002 · Funciones de reserva
--
-- Todas son SECURITY DEFINER y solo las puede ejecutar el servidor
-- (rol service_role, clave secreta). La web pública nunca las llama
-- directamente: pasa por las acciones del servidor, que validan con Zod y
-- aplican el límite de intentos por IP.
--
-- Errores: se lanzan como excepción con mensaje 'LUMINA:<código>' para que
-- el servidor los traduzca a un texto amable.
-- =============================================================================

-- Fecha + hora local de la clínica -> instante UTC
create or replace function public.local_to_utc(p_date date, p_time time, p_tz text)
returns timestamptz
language sql
immutable
set search_path = ''
as $$
  select (p_date + p_time) at time zone p_tz
$$;

-- Teléfono -> solo dígitos con código de país (Perú por defecto)
create or replace function public.normalize_phone(p_phone text)
returns text
language sql
immutable
set search_path = ''
as $$
  select case
    when length(d) = 9 and left(d, 1) = '9' then '51' || d   -- celular peruano sin código
    when length(d) = 8 and left(d, 1) = '1' then '51' || d   -- fijo de Lima sin código
    else d
  end
  from (select regexp_replace(coalesce(p_phone, ''), '\D', '', 'g') as d) s
$$;

-- Código corto legible: LUM-XXXXXX (sin 0/O/1/I para evitar confusiones)
create or replace function public.generate_appointment_code()
returns text
language plpgsql
volatile
set search_path = ''
as $$
declare
  alphabet constant text := '23456789ABCDEFGHJKLMNPQRSTUVWXYZ';
  candidate text;
begin
  loop
    candidate := 'LUM-';
    for i in 1..6 loop
      candidate := candidate || substr(alphabet, 1 + floor(random() * length(alphabet))::int, 1);
    end loop;
    exit when not exists (select 1 from public.appointments a where a.code = candidate);
  end loop;
  return candidate;
end;
$$;

-- ¿Se puede atender esta cita? Devuelve null si sí, o el código del motivo.
-- Comprueba: catálogo activo, que el dentista haga el servicio, horario del
-- dentista Y de la sede cubriendo la cita, y ausencia de bloqueos.
-- (La superposición con otras citas la garantiza la restricción de exclusión.)
create or replace function public.slot_problem(
  p_dentist uuid,
  p_location uuid,
  p_service uuid,
  p_start timestamptz,
  p_end timestamptz
)
returns text
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_tz text;
  v_local_start timestamp;
  v_local_end timestamp;
  v_weekday smallint;
  v_before int;
  v_after int;
begin
  select b.timezone into v_tz from public.booking_settings b where b.id = 1;
  if v_tz is null then return 'not_configured'; end if;

  select s.buffer_before_minutes, s.buffer_after_minutes into v_before, v_after
  from public.services s
  where s.id = p_service and s.active and s.bookable;
  if not found then return 'service_unavailable'; end if;

  if not exists (select 1 from public.locations l where l.id = p_location and l.active) then
    return 'location_unavailable';
  end if;

  if not exists (
    select 1 from public.dentists d
    join public.dentist_services ds on ds.dentist_id = d.id and ds.service_id = p_service
    where d.id = p_dentist and d.active and d.accepts_online_booking
  ) then
    return 'dentist_unavailable';
  end if;

  v_local_start := p_start at time zone v_tz;
  v_local_end := p_end at time zone v_tz;
  if v_local_start::date <> v_local_end::date and v_local_end::time <> '00:00' then
    return 'outside_hours'; -- no se atiende de un día para otro
  end if;
  v_weekday := extract(dow from v_local_start)::smallint;

  if not exists (
    select 1 from public.dentist_schedules ds
    where ds.dentist_id = p_dentist and ds.location_id = p_location and ds.weekday = v_weekday
      and ds.start_time <= v_local_start::time and ds.end_time >= v_local_end::time
  ) then
    return 'outside_hours';
  end if;

  if not exists (
    select 1 from public.location_hours lh
    where lh.location_id = p_location and lh.weekday = v_weekday
      and lh.start_time <= v_local_start::time and lh.end_time >= v_local_end::time
  ) then
    return 'outside_hours';
  end if;

  if exists (
    select 1 from public.time_blocks tb
    where (tb.dentist_id is null or tb.dentist_id = p_dentist)
      and (tb.location_id is null or tb.location_id = p_location)
      and tstzrange(tb.starts_at, tb.ends_at, '[)') && tstzrange(p_start, p_end, '[)')
  ) then
    return 'blocked';
  end if;

  return null;
end;
$$;

-- Rangos ocupados (con colchones) de ciertos dentistas, SIN datos del paciente.
create or replace function public.get_busy_intervals(p_from timestamptz, p_to timestamptz, p_dentist_ids uuid[])
returns table (dentist_id uuid, starts_at timestamptz, ends_at timestamptz)
language sql
stable
security definer
set search_path = ''
as $$
  select a.dentist_id, lower(a.occupied), upper(a.occupied)
  from public.appointments a
  where a.dentist_id = any (p_dentist_ids)
    and a.status in ('pending', 'confirmed')
    and a.occupied && tstzrange(p_from, p_to, '[)')
$$;

-- Reservar. Prueba los dentistas en el orden dado (para "cualquiera
-- disponible") y se queda con el primero libre. Todo en una transacción.
create or replace function public.book_appointment(
  p_service uuid,
  p_location uuid,
  p_dentist_ids uuid[],
  p_start timestamptz,
  p_patient_name text,
  p_phone text,
  p_email text,
  p_notes text,
  p_token_hash text,
  p_source public.appointment_source default 'web',
  p_enforce_rules boolean default true,
  p_created_by uuid default null
)
returns table (appointment_id uuid, code text, dentist_id uuid, starts_at timestamptz, ends_at timestamptz, status public.appointment_status)
language plpgsql
volatile
security definer
set search_path = ''
as $$
#variable_conflict use_column
declare
  v_settings public.booking_settings;
  v_service public.services;
  v_end timestamptz;
  v_occupied tstzrange;
  v_phone text := public.normalize_phone(p_phone);
  v_patient uuid;
  v_dentist uuid;
  v_status public.appointment_status;
  v_code text;
  v_id uuid;
  v_last_problem text := 'slot_unavailable';
begin
  if coalesce(trim(p_patient_name), '') = '' or length(v_phone) < 8 then
    raise exception 'LUMINA:invalid_patient';
  end if;
  if p_token_hash is null or length(p_token_hash) < 32 then
    raise exception 'LUMINA:invalid_token';
  end if;
  if coalesce(array_length(p_dentist_ids, 1), 0) = 0 then
    raise exception 'LUMINA:dentist_unavailable';
  end if;

  select * into v_settings from public.booking_settings where id = 1;
  select * into v_service from public.services s where s.id = p_service and s.active and s.bookable;
  if v_service.id is null then raise exception 'LUMINA:service_unavailable'; end if;

  v_end := p_start + make_interval(mins => v_service.duration_minutes);
  v_occupied := tstzrange(
    p_start - make_interval(mins => v_service.buffer_before_minutes),
    v_end + make_interval(mins => v_service.buffer_after_minutes),
    '[)'
  );

  if p_enforce_rules then
    if p_start < now() + make_interval(mins => v_settings.min_notice_minutes) then
      raise exception 'LUMINA:too_soon';
    end if;
    if p_start > now() + make_interval(days => v_settings.max_advance_days) then
      raise exception 'LUMINA:too_far';
    end if;
    if (
      select count(*) from public.appointments a
      join public.patients pt on pt.id = a.patient_id
      where pt.phone_normalized = v_phone and a.status in ('pending', 'confirmed') and a.starts_at > now()
    ) >= v_settings.max_future_per_phone then
      raise exception 'LUMINA:too_many_for_phone';
    end if;
  end if;

  -- Paciente: se reutiliza por teléfono. No se sobrescriben datos existentes
  -- desde la web (nadie puede renombrar a otro paciente sabiendo su número).
  insert into public.patients (full_name, phone, phone_normalized, email)
  values (trim(p_patient_name), trim(p_phone), v_phone, nullif(trim(coalesce(p_email, '')), ''))
  on conflict (phone_normalized) do nothing
  returning id into v_patient;
  if v_patient is null then
    select id into v_patient from public.patients where phone_normalized = v_phone;
  end if;

  v_status := case when v_settings.auto_confirm or p_source <> 'web' then 'confirmed' else 'pending' end;

  foreach v_dentist in array p_dentist_ids loop
    v_last_problem := coalesce(public.slot_problem(v_dentist, p_location, p_service, p_start, v_end), 'ok');
    continue when v_last_problem <> 'ok';
    begin
      v_code := public.generate_appointment_code();
      insert into public.appointments (
        code, manage_token_hash, patient_id, service_id, dentist_id, location_id,
        starts_at, ends_at, occupied, status, source, patient_notes, created_by
      ) values (
        v_code, p_token_hash, v_patient, p_service, v_dentist, p_location,
        p_start, v_end, v_occupied, v_status, p_source, coalesce(trim(p_notes), ''), p_created_by
      )
      returning id into v_id;

      return query select v_id, v_code, v_dentist, p_start, v_end, v_status;
      return;
    exception
      when exclusion_violation then
        v_last_problem := 'slot_unavailable'; -- alguien la tomó justo antes: probar con el siguiente
    end;
  end loop;

  raise exception 'LUMINA:%', case when v_last_problem = 'ok' then 'slot_unavailable' else v_last_problem end;
end;
$$;

-- Ver una cita con su código y enlace secreto (datos mínimos)
create or replace function public.get_appointment_by_token(p_code text, p_token_hash text)
returns table (
  appointment_id uuid, code text, status public.appointment_status,
  starts_at timestamptz, ends_at timestamptz,
  service_id uuid, service_name text, dentist_id uuid, dentist_name text,
  location_id uuid, location_name text, location_address text,
  patient_first_name text, can_change boolean
)
language sql
stable
security definer
set search_path = ''
as $$
  select a.id, a.code, a.status, a.starts_at, a.ends_at,
         s.id, s.name, d.id, trim(d.title || ' ' || d.name),
         l.id, l.name, l.address,
         split_part(p.full_name, ' ', 1),
         (a.status in ('pending', 'confirmed')
           and a.starts_at > now() + make_interval(hours => b.cancel_window_hours))
  from public.appointments a
  join public.services s on s.id = a.service_id
  join public.dentists d on d.id = a.dentist_id
  join public.locations l on l.id = a.location_id
  join public.patients p on p.id = a.patient_id
  cross join public.booking_settings b
  where a.code = upper(trim(p_code)) and a.manage_token_hash = p_token_hash and b.id = 1
$$;

create or replace function public.cancel_appointment_by_token(p_code text, p_token_hash text, p_reason text default '')
returns public.appointment_status
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  v_appt public.appointments;
  v_window int;
begin
  select * into v_appt from public.appointments a
  where a.code = upper(trim(p_code)) and a.manage_token_hash = p_token_hash
  for update;
  if v_appt.id is null then raise exception 'LUMINA:not_found'; end if;
  if v_appt.status not in ('pending', 'confirmed') then raise exception 'LUMINA:not_active'; end if;

  select cancel_window_hours into v_window from public.booking_settings where id = 1;
  if v_appt.starts_at <= now() + make_interval(hours => v_window) then
    raise exception 'LUMINA:outside_cancel_window';
  end if;

  update public.appointments
  set status = 'cancelled', cancelled_at = now(), cancel_reason = left(coalesce(p_reason, ''), 500)
  where id = v_appt.id;
  return 'cancelled';
end;
$$;

-- Reprogramar en la misma sede y servicio. Mantiene el código y el enlace.
create or replace function public.reschedule_appointment_by_token(
  p_code text, p_token_hash text, p_new_start timestamptz, p_dentist_ids uuid[]
)
returns table (starts_at timestamptz, ends_at timestamptz, dentist_id uuid)
language plpgsql
volatile
security definer
set search_path = ''
as $$
#variable_conflict use_column
declare
  v_appt public.appointments;
  v_settings public.booking_settings;
  v_service public.services;
  v_end timestamptz;
  v_dentist uuid;
  v_last_problem text := 'slot_unavailable';
begin
  select * into v_appt from public.appointments a
  where a.code = upper(trim(p_code)) and a.manage_token_hash = p_token_hash
  for update;
  if v_appt.id is null then raise exception 'LUMINA:not_found'; end if;
  if v_appt.status not in ('pending', 'confirmed') then raise exception 'LUMINA:not_active'; end if;

  select * into v_settings from public.booking_settings where id = 1;
  if v_appt.starts_at <= now() + make_interval(hours => v_settings.cancel_window_hours) then
    raise exception 'LUMINA:outside_cancel_window';
  end if;
  if p_new_start < now() + make_interval(mins => v_settings.min_notice_minutes) then
    raise exception 'LUMINA:too_soon';
  end if;
  if p_new_start > now() + make_interval(days => v_settings.max_advance_days) then
    raise exception 'LUMINA:too_far';
  end if;

  select * into v_service from public.services where id = v_appt.service_id;
  v_end := p_new_start + make_interval(mins => v_service.duration_minutes);

  foreach v_dentist in array coalesce(p_dentist_ids, array[v_appt.dentist_id]) loop
    v_last_problem := coalesce(public.slot_problem(v_dentist, v_appt.location_id, v_appt.service_id, p_new_start, v_end), 'ok');
    continue when v_last_problem <> 'ok';
    begin
      update public.appointments
      set starts_at = p_new_start,
          ends_at = v_end,
          dentist_id = v_dentist,
          occupied = tstzrange(
            p_new_start - make_interval(mins => v_service.buffer_before_minutes),
            v_end + make_interval(mins => v_service.buffer_after_minutes), '[)')
      where id = v_appt.id;
      return query select p_new_start, v_end, v_dentist;
      return;
    exception
      when exclusion_violation then
        v_last_problem := 'slot_unavailable';
    end;
  end loop;

  raise exception 'LUMINA:%', case when v_last_problem = 'ok' then 'slot_unavailable' else v_last_problem end;
end;
$$;

-- Límite de intentos: true si se permite, false si se superó.
create or replace function public.hit_rate_limit(p_key text, p_limit int, p_window_seconds int)
returns boolean
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  v_hits int;
begin
  insert into public.rate_limits as r (key, window_start, hits)
  values (p_key, now(), 1)
  on conflict (key) do update
    set hits = case when r.window_start < now() - make_interval(secs => p_window_seconds) then 1 else r.hits + 1 end,
        window_start = case when r.window_start < now() - make_interval(secs => p_window_seconds) then now() else r.window_start end
  returning hits into v_hits;
  return v_hits <= p_limit;
end;
$$;

-- Solo el servidor (service_role) puede ejecutar estas funciones
revoke execute on function
  public.slot_problem(uuid, uuid, uuid, timestamptz, timestamptz),
  public.get_busy_intervals(timestamptz, timestamptz, uuid[]),
  public.book_appointment(uuid, uuid, uuid[], timestamptz, text, text, text, text, text, public.appointment_source, boolean, uuid),
  public.get_appointment_by_token(text, text),
  public.cancel_appointment_by_token(text, text, text),
  public.reschedule_appointment_by_token(text, text, timestamptz, uuid[]),
  public.hit_rate_limit(text, int, int),
  public.generate_appointment_code()
from public, anon, authenticated;

grant execute on function
  public.slot_problem(uuid, uuid, uuid, timestamptz, timestamptz),
  public.get_busy_intervals(timestamptz, timestamptz, uuid[]),
  public.book_appointment(uuid, uuid, uuid[], timestamptz, text, text, text, text, text, public.appointment_source, boolean, uuid),
  public.get_appointment_by_token(text, text),
  public.cancel_appointment_by_token(text, text, text),
  public.reschedule_appointment_by_token(text, text, timestamptz, uuid[]),
  public.hit_rate_limit(text, int, int),
  public.generate_appointment_code()
to service_role;

-- Tiempo real: el panel escucha citas nuevas (con RLS aplicada)
alter publication supabase_realtime add table public.appointments;

-- >>> 0003_private_helpers.sql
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

-- >>> 0004_grants.sql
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

-- >>> 0005_booking_horizon.sql
-- =============================================================================
-- Lumina Dental · 0005 · Anticipación máxima hasta el final del día local
-- "Reservar hasta N días" = hasta las 23:59 del día N en la hora de la
-- clínica (igual que el motor de disponibilidad), no N×24 horas exactas.
-- =============================================================================

create or replace function public.booking_horizon(p_tz text, p_days int)
returns timestamptz
language sql
stable
set search_path = ''
as $$
  select (((now() at time zone p_tz)::date + p_days + 1)::timestamp) at time zone p_tz
$$;

create or replace function public.book_appointment(
  p_service uuid,
  p_location uuid,
  p_dentist_ids uuid[],
  p_start timestamptz,
  p_patient_name text,
  p_phone text,
  p_email text,
  p_notes text,
  p_token_hash text,
  p_source public.appointment_source default 'web',
  p_enforce_rules boolean default true,
  p_created_by uuid default null
)
returns table (appointment_id uuid, code text, dentist_id uuid, starts_at timestamptz, ends_at timestamptz, status public.appointment_status)
language plpgsql
volatile
security definer
set search_path = ''
as $$
#variable_conflict use_column
declare
  v_settings public.booking_settings;
  v_service public.services;
  v_end timestamptz;
  v_occupied tstzrange;
  v_phone text := public.normalize_phone(p_phone);
  v_patient uuid;
  v_dentist uuid;
  v_status public.appointment_status;
  v_code text;
  v_id uuid;
  v_last_problem text := 'slot_unavailable';
begin
  if coalesce(trim(p_patient_name), '') = '' or length(v_phone) < 8 then
    raise exception 'LUMINA:invalid_patient';
  end if;
  if p_token_hash is null or length(p_token_hash) < 32 then
    raise exception 'LUMINA:invalid_token';
  end if;
  if coalesce(array_length(p_dentist_ids, 1), 0) = 0 then
    raise exception 'LUMINA:dentist_unavailable';
  end if;

  select * into v_settings from public.booking_settings where id = 1;
  select * into v_service from public.services s where s.id = p_service and s.active and s.bookable;
  if v_service.id is null then raise exception 'LUMINA:service_unavailable'; end if;

  v_end := p_start + make_interval(mins => v_service.duration_minutes);
  v_occupied := tstzrange(
    p_start - make_interval(mins => v_service.buffer_before_minutes),
    v_end + make_interval(mins => v_service.buffer_after_minutes),
    '[)'
  );

  if p_enforce_rules then
    if p_start < now() + make_interval(mins => v_settings.min_notice_minutes) then
      raise exception 'LUMINA:too_soon';
    end if;
    if p_start >= public.booking_horizon(v_settings.timezone, v_settings.max_advance_days) then
      raise exception 'LUMINA:too_far';
    end if;
    if (
      select count(*) from public.appointments a
      join public.patients pt on pt.id = a.patient_id
      where pt.phone_normalized = v_phone and a.status in ('pending', 'confirmed') and a.starts_at > now()
    ) >= v_settings.max_future_per_phone then
      raise exception 'LUMINA:too_many_for_phone';
    end if;
  end if;

  -- Paciente: se reutiliza por teléfono. No se sobrescriben datos existentes
  -- desde la web (nadie puede renombrar a otro paciente sabiendo su número).
  insert into public.patients (full_name, phone, phone_normalized, email)
  values (trim(p_patient_name), trim(p_phone), v_phone, nullif(trim(coalesce(p_email, '')), ''))
  on conflict (phone_normalized) do nothing
  returning id into v_patient;
  if v_patient is null then
    select id into v_patient from public.patients where phone_normalized = v_phone;
  end if;

  v_status := case when v_settings.auto_confirm or p_source <> 'web' then 'confirmed' else 'pending' end;

  foreach v_dentist in array p_dentist_ids loop
    v_last_problem := coalesce(public.slot_problem(v_dentist, p_location, p_service, p_start, v_end), 'ok');
    continue when v_last_problem <> 'ok';
    begin
      v_code := public.generate_appointment_code();
      insert into public.appointments (
        code, manage_token_hash, patient_id, service_id, dentist_id, location_id,
        starts_at, ends_at, occupied, status, source, patient_notes, created_by
      ) values (
        v_code, p_token_hash, v_patient, p_service, v_dentist, p_location,
        p_start, v_end, v_occupied, v_status, p_source, coalesce(trim(p_notes), ''), p_created_by
      )
      returning id into v_id;

      return query select v_id, v_code, v_dentist, p_start, v_end, v_status;
      return;
    exception
      when exclusion_violation then
        v_last_problem := 'slot_unavailable'; -- alguien la tomó justo antes: probar con el siguiente
    end;
  end loop;

  raise exception 'LUMINA:%', case when v_last_problem = 'ok' then 'slot_unavailable' else v_last_problem end;
end;
$$;


create or replace function public.reschedule_appointment_by_token(
  p_code text, p_token_hash text, p_new_start timestamptz, p_dentist_ids uuid[]
)
returns table (starts_at timestamptz, ends_at timestamptz, dentist_id uuid)
language plpgsql
volatile
security definer
set search_path = ''
as $$
#variable_conflict use_column
declare
  v_appt public.appointments;
  v_settings public.booking_settings;
  v_service public.services;
  v_end timestamptz;
  v_dentist uuid;
  v_last_problem text := 'slot_unavailable';
begin
  select * into v_appt from public.appointments a
  where a.code = upper(trim(p_code)) and a.manage_token_hash = p_token_hash
  for update;
  if v_appt.id is null then raise exception 'LUMINA:not_found'; end if;
  if v_appt.status not in ('pending', 'confirmed') then raise exception 'LUMINA:not_active'; end if;

  select * into v_settings from public.booking_settings where id = 1;
  if v_appt.starts_at <= now() + make_interval(hours => v_settings.cancel_window_hours) then
    raise exception 'LUMINA:outside_cancel_window';
  end if;
  if p_new_start < now() + make_interval(mins => v_settings.min_notice_minutes) then
    raise exception 'LUMINA:too_soon';
  end if;
  if p_new_start >= public.booking_horizon(v_settings.timezone, v_settings.max_advance_days) then
    raise exception 'LUMINA:too_far';
  end if;

  select * into v_service from public.services where id = v_appt.service_id;
  v_end := p_new_start + make_interval(mins => v_service.duration_minutes);

  foreach v_dentist in array coalesce(p_dentist_ids, array[v_appt.dentist_id]) loop
    v_last_problem := coalesce(public.slot_problem(v_dentist, v_appt.location_id, v_appt.service_id, p_new_start, v_end), 'ok');
    continue when v_last_problem <> 'ok';
    begin
      update public.appointments
      set starts_at = p_new_start,
          ends_at = v_end,
          dentist_id = v_dentist,
          occupied = tstzrange(
            p_new_start - make_interval(mins => v_service.buffer_before_minutes),
            v_end + make_interval(mins => v_service.buffer_after_minutes), '[)')
      where id = v_appt.id;
      return query select p_new_start, v_end, v_dentist;
      return;
    exception
      when exclusion_violation then
        v_last_problem := 'slot_unavailable';
    end;
  end loop;

  raise exception 'LUMINA:%', case when v_last_problem = 'ok' then 'slot_unavailable' else v_last_problem end;
end;
$$;


-- >>> 0006_booking_locks.sql
-- =============================================================================
-- Lumina Dental · 0006 · Turno por dentista al reservar y al cambiar de hora
-- Dos reservas simultáneas de la misma franja podían esperarse mutuamente en
-- la restricción de exclusión y Postgres cancelaba una con "deadlock
-- detected" (nunca hubo reservas dobles, pero el error no era el correcto).
-- Ahora cada operación toma un candado de transacción por dentista, en orden
-- fijo, antes de revisar y guardar la franja. La segunda en llegar espera,
-- ve la franja ocupada y recibe LUMINA:slot_unavailable.
-- =============================================================================

create or replace function public.book_appointment(
  p_service uuid,
  p_location uuid,
  p_dentist_ids uuid[],
  p_start timestamptz,
  p_patient_name text,
  p_phone text,
  p_email text,
  p_notes text,
  p_token_hash text,
  p_source public.appointment_source default 'web',
  p_enforce_rules boolean default true,
  p_created_by uuid default null
)
returns table (appointment_id uuid, code text, dentist_id uuid, starts_at timestamptz, ends_at timestamptz, status public.appointment_status)
language plpgsql
volatile
security definer
set search_path = ''
as $$
#variable_conflict use_column
declare
  v_settings public.booking_settings;
  v_service public.services;
  v_end timestamptz;
  v_occupied tstzrange;
  v_phone text := public.normalize_phone(p_phone);
  v_patient uuid;
  v_dentist uuid;
  v_status public.appointment_status;
  v_code text;
  v_id uuid;
  v_last_problem text := 'slot_unavailable';
begin
  if coalesce(trim(p_patient_name), '') = '' or length(v_phone) < 8 then
    raise exception 'LUMINA:invalid_patient';
  end if;
  if p_token_hash is null or length(p_token_hash) < 32 then
    raise exception 'LUMINA:invalid_token';
  end if;
  if coalesce(array_length(p_dentist_ids, 1), 0) = 0 then
    raise exception 'LUMINA:dentist_unavailable';
  end if;

  select * into v_settings from public.booking_settings where id = 1;
  select * into v_service from public.services s where s.id = p_service and s.active and s.bookable;
  if v_service.id is null then raise exception 'LUMINA:service_unavailable'; end if;

  v_end := p_start + make_interval(mins => v_service.duration_minutes);
  v_occupied := tstzrange(
    p_start - make_interval(mins => v_service.buffer_before_minutes),
    v_end + make_interval(mins => v_service.buffer_after_minutes),
    '[)'
  );

  if p_enforce_rules then
    if p_start < now() + make_interval(mins => v_settings.min_notice_minutes) then
      raise exception 'LUMINA:too_soon';
    end if;
    if p_start >= public.booking_horizon(v_settings.timezone, v_settings.max_advance_days) then
      raise exception 'LUMINA:too_far';
    end if;
    if (
      select count(*) from public.appointments a
      join public.patients pt on pt.id = a.patient_id
      where pt.phone_normalized = v_phone and a.status in ('pending', 'confirmed') and a.starts_at > now()
    ) >= v_settings.max_future_per_phone then
      raise exception 'LUMINA:too_many_for_phone';
    end if;
  end if;

  -- Paciente: se reutiliza por teléfono. No se sobrescriben datos existentes
  -- desde la web (nadie puede renombrar a otro paciente sabiendo su número).
  insert into public.patients (full_name, phone, phone_normalized, email)
  values (trim(p_patient_name), trim(p_phone), v_phone, nullif(trim(coalesce(p_email, '')), ''))
  on conflict (phone_normalized) do nothing
  returning id into v_patient;
  if v_patient is null then
    select id into v_patient from public.patients where phone_normalized = v_phone;
  end if;

  v_status := case when v_settings.auto_confirm or p_source <> 'web' then 'confirmed' else 'pending' end;

  -- Turno por dentista: quien llega segundo espera a que termine el primero
  -- y luego ve la franja ocupada. Sin esto, dos inserciones a la vez en la
  -- restricción de exclusión pueden esperarse mutuamente ("deadlock").
  -- Siempre en el mismo orden (por id) para que nunca se esperen en círculo.
  for v_dentist in select distinct u from unnest(p_dentist_ids) u order by u loop
    perform pg_advisory_xact_lock(7301, hashtext(v_dentist::text));
  end loop;

  foreach v_dentist in array p_dentist_ids loop
    v_last_problem := coalesce(public.slot_problem(v_dentist, p_location, p_service, p_start, v_end), 'ok');
    continue when v_last_problem <> 'ok';
    begin
      v_code := public.generate_appointment_code();
      insert into public.appointments (
        code, manage_token_hash, patient_id, service_id, dentist_id, location_id,
        starts_at, ends_at, occupied, status, source, patient_notes, created_by
      ) values (
        v_code, p_token_hash, v_patient, p_service, v_dentist, p_location,
        p_start, v_end, v_occupied, v_status, p_source, coalesce(trim(p_notes), ''), p_created_by
      )
      returning id into v_id;

      return query select v_id, v_code, v_dentist, p_start, v_end, v_status;
      return;
    exception
      when exclusion_violation then
        v_last_problem := 'slot_unavailable'; -- alguien la tomó justo antes: probar con el siguiente
    end;
  end loop;

  raise exception 'LUMINA:%', case when v_last_problem = 'ok' then 'slot_unavailable' else v_last_problem end;
end;
$$;


create or replace function public.reschedule_appointment_by_token(
  p_code text, p_token_hash text, p_new_start timestamptz, p_dentist_ids uuid[]
)
returns table (starts_at timestamptz, ends_at timestamptz, dentist_id uuid)
language plpgsql
volatile
security definer
set search_path = ''
as $$
#variable_conflict use_column
declare
  v_appt public.appointments;
  v_settings public.booking_settings;
  v_service public.services;
  v_end timestamptz;
  v_dentist uuid;
  v_last_problem text := 'slot_unavailable';
begin
  select * into v_appt from public.appointments a
  where a.code = upper(trim(p_code)) and a.manage_token_hash = p_token_hash
  for update;
  if v_appt.id is null then raise exception 'LUMINA:not_found'; end if;
  if v_appt.status not in ('pending', 'confirmed') then raise exception 'LUMINA:not_active'; end if;

  select * into v_settings from public.booking_settings where id = 1;
  if v_appt.starts_at <= now() + make_interval(hours => v_settings.cancel_window_hours) then
    raise exception 'LUMINA:outside_cancel_window';
  end if;
  if p_new_start < now() + make_interval(mins => v_settings.min_notice_minutes) then
    raise exception 'LUMINA:too_soon';
  end if;
  if p_new_start >= public.booking_horizon(v_settings.timezone, v_settings.max_advance_days) then
    raise exception 'LUMINA:too_far';
  end if;

  select * into v_service from public.services where id = v_appt.service_id;
  v_end := p_new_start + make_interval(mins => v_service.duration_minutes);

  -- Mismo turno por dentista que en book_appointment (ver arriba)
  for v_dentist in select distinct u from unnest(coalesce(p_dentist_ids, array[v_appt.dentist_id])) u order by u loop
    perform pg_advisory_xact_lock(7301, hashtext(v_dentist::text));
  end loop;

  foreach v_dentist in array coalesce(p_dentist_ids, array[v_appt.dentist_id]) loop
    v_last_problem := coalesce(public.slot_problem(v_dentist, v_appt.location_id, v_appt.service_id, p_new_start, v_end), 'ok');
    continue when v_last_problem <> 'ok';
    begin
      update public.appointments
      set starts_at = p_new_start,
          ends_at = v_end,
          dentist_id = v_dentist,
          occupied = tstzrange(
            p_new_start - make_interval(mins => v_service.buffer_before_minutes),
            v_end + make_interval(mins => v_service.buffer_after_minutes), '[)')
      where id = v_appt.id;
      return query select p_new_start, v_end, v_dentist;
      return;
    exception
      when exclusion_violation then
        v_last_problem := 'slot_unavailable';
    end;
  end loop;

  raise exception 'LUMINA:%', case when v_last_problem = 'ok' then 'slot_unavailable' else v_last_problem end;
end;
$$;


-- >>> 0007_media_storage.sql
-- =============================================================================
-- Lumina Dental · 0007 · Depósito público de imágenes subidas desde el panel
-- Lectura pública (las imágenes se ven en el sitio). Subir y borrar: solo
-- dueño y administración (el servidor además lo comprueba antes de subir).
-- Máximo 10 MB por archivo y solo formatos de imagen.
-- =============================================================================

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('media', 'media', true, 10485760, array['image/webp', 'image/jpeg', 'image/png', 'image/avif'])
on conflict (id) do update
  set public = excluded.public,
      file_size_limit = excluded.file_size_limit,
      allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists "admin sube imágenes" on storage.objects;
create policy "admin sube imágenes" on storage.objects for insert to authenticated
  with check (bucket_id = 'media' and (select private.has_role(array['owner', 'admin']::public.staff_role[])));

drop policy if exists "admin borra imágenes" on storage.objects;
create policy "admin borra imágenes" on storage.objects for delete to authenticated
  using (bucket_id = 'media' and (select private.has_role(array['owner', 'admin']::public.staff_role[])));

-- >>> 0008_assistant.sql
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

-- >>> 0009_assistant_daily_limit.sql
-- =============================================================================
-- Lumina Dental · 0009 · Tope diario del asistente en 50 respuestas con IA
-- Una cuenta gratuita de OpenRouter tiene un cupo diario pequeño para modelos
-- gratis: el asistente pasa al modo básico antes de que OpenRouter rechace.
-- (0008 ya nace con 50; esto corrige bases creadas con el valor anterior.)
-- =============================================================================

alter table public.assistant_settings alter column daily_ai_limit set default 50;
update public.assistant_settings set daily_ai_limit = 50 where id = 1 and daily_ai_limit = 300;

-- >>> seed.sql
-- =============================================================================
-- Lumina Dental · Datos iniciales de EJEMPLO (generado por scripts/build-db.ts)
-- No editar a mano: cambia src/seed/*.ts y ejecuta `npm run db:build`.
-- Solo se aplica si la base está vacía.
-- =============================================================================
do $seed$
begin
  if exists (select 1 from public.site_settings) then
    raise notice 'La base ya tiene datos: no se carga la semilla.';
    return;
  end if;

  insert into public.site_settings (id, data, theme) values (1, '{"name":"Lumina Dental","shortName":"Lumina","tagline":"Odontología precisa, trato humano.","description":"Clínica dental en Miraflores y San Isidro. Diagnóstico digital, especialistas en cada área y citas en línea con disponibilidad real.","locale":"es-PE","currency":"USD","contact":{"phone":"+5115550100","phoneDisplay":"(01) 555 0100","whatsapp":"51955500100","whatsappDisplay":"+51 955 500 100","whatsappMessage":"Hola, Lumina Dental. Quisiera información para agendar una cita.","email":"hola@lumina-dental.example"},"announcement":{"enabled":true,"text":"Nueva sede en San Isidro: la primera evaluación es sin costo hasta el 31 de enero.","href":"/reservar?sede=san-isidro","linkLabel":"Reservar"},"nav":[{"label":"Servicios","href":"/servicios","menu":"services"},{"label":"Equipo","href":"/equipo"},{"label":"Sedes","href":"/sedes"},{"label":"Precios","href":"/precios"},{"label":"Nosotros","href":"/nosotros"},{"label":"Blog","href":"/blog"}],"social":[{"network":"instagram","label":"Instagram","url":"https://instagram.com/"},{"network":"facebook","label":"Facebook","url":"https://facebook.com/"}],"footer":{"signoff":"Te esperamos.","message":"Escríbenos o llámanos: respondemos el mismo día, de lunes a sábado. Si tienes dolor o una urgencia, dilo en tu primer mensaje y te priorizamos.","contactLabels":{"phone":"Llámanos","whatsapp":"Escríbenos por WhatsApp","email":"Correo"},"legalLinks":[{"label":"Privacidad","href":"/privacidad"},{"label":"Términos","href":"/terminos"},{"label":"Aviso médico","href":"/aviso-medico"}],"imprint":"© {year} Lumina Dental · Lima, Perú"},"servicesHelp":{"title":"¿No sabes qué tratamiento necesitas?","text":"Empieza por una evaluación: revisamos tu boca completa y te explicamos opciones y costos por escrito.","link":{"label":"Reservar evaluación","href":"/reservar?servicio=evaluacion"}},"labels":{"book":"Reservar cita","bookShort":"Reservar","call":"Llamar","whatsapp":"WhatsApp","menu":"Menú","closeMenu":"Cerrar menú","services":"Servicios","allServices":"Ver todos los servicios","skipToContent":"Saltar al contenido","home":"Inicio","breadcrumbLabel":"Estás aquí","openNow":"Abierto ahora","closedNow":"Cerrado ahora","closedToday":"Hoy cerrado","closesAt":"cierra a las {time}","opensAt":"abre a las {time}","opensDayAt":"abre el {day} a las {time}","locationsHeading":"Sedes","contactHeading":"Contacto","servicesHeading":"Servicios","legalHeading":"Legal","directions":"Cómo llegar","primaryNavLabel":"Navegación principal","mobileBarLabel":"Acciones rápidas","dismissAnnouncement":"Ocultar aviso","weekdaysShort":["dom","lun","mar","mié","jue","vie","sáb"],"weekdays":["Domingo","Lunes","Martes","Miércoles","Jueves","Viernes","Sábado"],"closed":"Cerrado","rangeSeparator":"a","nextSlot":"Próxima hora libre","nextSlotNone":"Ver horas disponibles","today":"hoy","tomorrow":"mañana","weekdaysLong":["domingo","lunes","martes","miércoles","jueves","viernes","sábado"]}}'::jsonb, '{}'::jsonb);
  insert into public.booking_settings (id, timezone, slot_step_minutes, min_notice_minutes, max_advance_days, max_future_per_phone, cancel_window_hours, auto_confirm)
    values (1, 'America/Lima', 15, 120, 60, 2, 24, true);
  insert into public.service_categories (slug, name, sort_order) values ('prevencion', 'Prevención', 1);
  insert into public.service_categories (slug, name, sort_order) values ('estetica', 'Estética', 2);
  insert into public.service_categories (slug, name, sort_order) values ('ortodoncia', 'Ortodoncia', 3);
  insert into public.service_categories (slug, name, sort_order) values ('rehabilitacion', 'Rehabilitación', 4);
  insert into public.service_categories (slug, name, sort_order) values ('urgencias', 'Urgencias', 5);
  insert into public.services (slug, category_id, name, summary, description, details, price_note, image_path, duration_minutes, buffer_before_minutes, buffer_after_minutes, price_from, sort_order)
    values ('evaluacion', (select id from public.service_categories where slug = 'prevencion'), 'Evaluación y diagnóstico', 'Examen completo, fotos intraorales y plan de tratamiento por escrito.', 'La primera cita para entender tu boca completa. Revisamos dientes, encías y mordida, tomamos fotos y radiografías digitales y te mostramos en pantalla lo que vemos.
    Sales con un plan por escrito: qué conviene hacer, en qué orden, cuánto cuesta cada etapa y qué puede esperar.', '{"forWho":["Si hace más de un año que no vas al dentista","Si quieres una segunda opinión","Si no sabes qué tratamiento necesitas"],"includes":["Examen de dientes, encías y articulación","Fotos intraorales y radiografías digitales","Plan de tratamiento con costos por escrito"],"steps":[{"title":"Conversamos","text":"Nos cuentas qué te molesta y qué esperas."},{"title":"Revisamos","text":"Examen, fotos y radiografías que ves en la pantalla."},{"title":"Te explicamos","text":"Opciones, prioridades y costos. Tú decides."}],"faqs":[{"question":"¿Me hacen algún tratamiento ese día?","answer":"Solo si es urgente o muy simple y estás de acuerdo. La evaluación está pensada para decidir con calma."},{"question":"¿Puedo traer radiografías anteriores?","answer":"Sí, nos ayudan a comparar. Si son recientes, quizá no haga falta repetirlas."}]}'::jsonb, 'Incluye radiografías digitales y plan por escrito.', '/media/stock/dentist-reviewing-xrays.webp', 45, 0, 10, 35, 1);
  insert into public.services (slug, category_id, name, summary, description, details, price_note, image_path, duration_minutes, buffer_before_minutes, buffer_after_minutes, price_from, sort_order)
    values ('limpieza-profunda', (select id from public.service_categories where slug = 'prevencion'), 'Limpieza dental profunda', 'Retiro de sarro con ultrasonido y pulido, sin prisas.', 'Retiramos el sarro de encima y de debajo de la encía con ultrasonido y terminamos con un pulido que deja la superficie lisa, para que la placa se adhiera menos.
    Es la base para cualquier otro tratamiento y la mejor forma de prevenir caries y problemas de encías.', '{"forWho":["Encías que sangran al cepillarte","Sarro visible o mal aliento","Mantenimiento cada seis meses"],"includes":["Revisión de encías","Ultrasonido y raspado manual fino","Pulido y recomendaciones de cepillado"],"steps":[{"title":"Revisamos tus encías","text":"Medimos si hay inflamación o bolsas."},{"title":"Limpiamos","text":"Ultrasonido y pulido, con anestesia tópica si hay sensibilidad."},{"title":"Te enseñamos","text":"Técnica de cepillado e hilo para tu caso."}],"faqs":[{"question":"¿Duele?","answer":"Lo normal es sentir vibración y algo de sensibilidad. Si tus encías están inflamadas usamos anestesia tópica."},{"question":"¿Cada cuánto debo hacerla?","answer":"En general cada seis meses. Si tienes enfermedad de encías, puede ser cada tres o cuatro."}]}'::jsonb, 'Si hay bolsas en las encías, se planifica aparte.', '/media/stock/scaling-with-mirror.webp', 60, 0, 15, 60, 2);
  insert into public.services (slug, category_id, name, summary, description, details, price_note, image_path, duration_minutes, buffer_before_minutes, buffer_after_minutes, price_from, sort_order)
    values ('odontopediatria', (select id from public.service_categories where slug = 'prevencion'), 'Odontopediatría', 'Primeras visitas tranquilas para niños desde los 2 años.', 'Atendemos a niñas y niños desde los 2 años. La primera visita es corta y sirve para que conozcan el consultorio, el sillón y al especialista sin presión.
    Prevenimos con flúor y sellantes, tratamos caries con técnicas pensadas para su edad y acompañamos el recambio de dientes.', '{"forWho":["Primera visita desde los 2 años","Controles cada seis meses","Caries o dolor en dientes de leche"],"includes":["Revisión y limpieza suave","Flúor y sellantes cuando corresponde","Consejos de higiene para casa"],"steps":[{"title":"Conocemos el lugar","text":"Les mostramos los instrumentos y el sillón antes de usarlos."},{"title":"Revisamos jugando","text":"Contamos dientes y explicamos todo con palabras simples."},{"title":"Hablamos con ustedes","text":"Les contamos qué vimos y cómo cuidar en casa."}],"faqs":[{"question":"¿Puedo entrar con mi hijo?","answer":"Sí, mamá o papá pueden acompañar todo el tiempo."},{"question":"¿Y si llora o no quiere?","answer":"No forzamos. Volvemos a intentarlo en otra cita corta hasta que gane confianza."}]}'::jsonb, 'La primera visita es corta y sin tratamientos invasivos.', '/media/site/kid-thumbs-up.webp', 45, 0, 10, 40, 3);
  insert into public.services (slug, category_id, name, summary, description, details, price_note, image_path, duration_minutes, buffer_before_minutes, buffer_after_minutes, price_from, sort_order)
    values ('blanqueamiento', (select id from public.service_categories where slug = 'estetica'), 'Blanqueamiento', 'Blanqueamiento en consultorio con control de sensibilidad.', 'Aclaramos el color de tus dientes en el consultorio con gel profesional y control de sensibilidad. Antes medimos el tono inicial para que veas el cambio real.
    No funciona sobre coronas, carillas ni resinas; si las tienes, te explicamos cómo quedaría el conjunto.', '{"forWho":["Dientes amarillentos por café, té o tabaco","Antes de un evento importante","Dientes sanos, sin caries activas"],"includes":["Medición del tono inicial y final","Protección de encías","Gel desensibilizante al terminar"],"steps":[{"title":"Evaluamos","text":"Confirmamos que tus dientes y encías estén sanos."},{"title":"Aplicamos","text":"Tres sesiones cortas de gel en una misma cita."},{"title":"Cuidamos","text":"48 horas de dieta blanca para mantener el resultado."}],"faqs":[{"question":"¿Cuánto dura el resultado?","answer":"Entre uno y dos años, según tus hábitos. Un retoque en casa lo prolonga."},{"question":"¿Da sensibilidad?","answer":"Puede dar sensibilidad leve por uno o dos días. Usamos gel desensibilizante para reducirla."}]}'::jsonb, 'Requiere limpieza previa reciente.', '/media/stock/bright-smile-closeup.webp', 90, 0, 15, 220, 4);
  insert into public.services (slug, category_id, name, summary, description, details, price_note, image_path, duration_minutes, buffer_before_minutes, buffer_after_minutes, price_from, sort_order)
    values ('carillas', (select id from public.service_categories where slug = 'estetica'), 'Carillas de porcelana', 'Diseño de sonrisa digital antes de tocar un diente.', 'Láminas finas de porcelana que cambian forma, color y tamaño de los dientes visibles. Diseñamos tu sonrisa en digital y te la mostramos antes de tocar un diente.
    Puedes probar una versión temporal en tu boca y decidir con ella.', '{"forWho":["Dientes con manchas que no se blanquean","Dientes desgastados, separados o con forma irregular","Quien busca un cambio estético duradero"],"includes":["Diseño de sonrisa digital","Prueba temporal en boca","Carillas de porcelana a medida"],"steps":[{"title":"Diseñamos","text":"Fotos y escaneo para crear tu sonrisa en pantalla."},{"title":"Pruebas","text":"Una versión temporal para ver cómo te queda."},{"title":"Colocamos","text":"Carillas definitivas, ajustadas a tu mordida."}],"faqs":[{"question":"¿Hay que desgastar los dientes?","answer":"Muy poco y solo en la cara visible. En algunos casos no hace falta."},{"question":"¿Cuánto duran?","answer":"Con buenos cuidados, más de diez años."}]}'::jsonb, 'Precio por pieza. El diseño digital se entrega antes de empezar.', '/media/stock/woman-laughing.webp', 90, 10, 15, 380, 5);
  insert into public.services (slug, category_id, name, summary, description, details, price_note, image_path, duration_minutes, buffer_before_minutes, buffer_after_minutes, price_from, sort_order)
    values ('brackets', (select id from public.service_categories where slug = 'ortodoncia'), 'Brackets', 'Ortodoncia fija metálica o estética, con controles mensuales.', 'Ortodoncia fija con brackets metálicos o estéticos para alinear los dientes y corregir la mordida. Te mostramos el plan y la duración estimada antes de empezar.
    Los controles son mensuales y cortos.', '{"forWho":["Adolescentes y adultos","Dientes apiñados o separados","Mordidas que necesitan corrección"],"includes":["Estudio de ortodoncia con radiografías","Brackets metálicos o estéticos","Controles mensuales y retenedores"],"steps":[{"title":"Estudiamos","text":"Radiografías, fotos y escaneo de tu mordida."},{"title":"Colocamos","text":"Instalación en una cita de una hora."},{"title":"Acompañamos","text":"Controles mensuales hasta el resultado."}],"faqs":[{"question":"¿Cuánto dura el tratamiento?","answer":"Entre 12 y 24 meses en la mayoría de los casos. Te damos una estimación en el estudio."},{"question":"¿Duele?","answer":"Los primeros días después de cada ajuste puedes sentir presión. Se pasa en dos o tres días."}]}'::jsonb, 'Tratamiento completo, en cuotas sin intereses.', '/media/stock/braces-checkup.webp', 60, 0, 15, 1200, 6);
  insert into public.services (slug, category_id, name, summary, description, details, price_note, image_path, duration_minutes, buffer_before_minutes, buffer_after_minutes, price_from, sort_order)
    values ('alineadores', (select id from public.service_categories where slug = 'ortodoncia'), 'Alineadores invisibles', 'Plan 3D que ves antes de empezar, cambios cada dos semanas.', 'Férulas transparentes que se cambian cada dos semanas y mueven los dientes poco a poco. Antes de empezar ves en 3D cómo va a quedar tu sonrisa.
    Se retiran para comer y cepillarte; casi nadie nota que las usas.', '{"forWho":["Adultos que prefieren algo discreto","Apiñamiento leve o moderado","Recaídas después de ortodoncia"],"includes":["Escaneo 3D y simulación del resultado","Juego completo de alineadores","Controles y retenedores finales"],"steps":[{"title":"Escaneamos","text":"Sin pastas: tu boca en 3D en minutos."},{"title":"Ves el plan","text":"La simulación de cada etapa antes de decidir."},{"title":"Empiezas","text":"Un alineador nuevo cada dos semanas."}],"faqs":[{"question":"¿Cuántas horas al día se usan?","answer":"Entre 20 y 22 horas. Solo te los quitas para comer y cepillarte."},{"question":"¿Sirven para cualquier caso?","answer":"Para la mayoría. En el escaneo te decimos si son la mejor opción o conviene otra."}]}'::jsonb, 'Incluye planificación 3D y retenedores.', '/media/stock/aligner-being-placed.webp', 60, 0, 10, 1900, 7);
  insert into public.services (slug, category_id, name, summary, description, details, price_note, image_path, duration_minutes, buffer_before_minutes, buffer_after_minutes, price_from, sort_order)
    values ('implantes', (select id from public.service_categories where slug = 'rehabilitacion'), 'Implante dental', 'Implante guiado por tomografía, con corona incluida.', 'Reemplazamos un diente perdido con un implante de titanio y una corona a medida. Planificamos con tomografía para colocarlo con precisión y menos molestias.
    Te entregamos el plan y el presupuesto completo por escrito.', '{"forWho":["Una o varias piezas perdidas","Prótesis removibles que molestan","Hueso suficiente o posibilidad de injerto"],"includes":["Tomografía y planificación guiada","Implante de titanio","Corona de zirconio a medida"],"steps":[{"title":"Planificamos","text":"Tomografía y diseño del implante en 3D."},{"title":"Colocamos","text":"Cirugía con anestesia local, en una cita."},{"title":"Coronamos","text":"Tras la integración, la corona definitiva."}],"faqs":[{"question":"¿Duele la cirugía?","answer":"Se hace con anestesia local. Después hay molestias leves que se controlan con analgésicos comunes."},{"question":"¿Cuánto tiempo toma todo?","answer":"Entre tres y seis meses desde la cirugía hasta la corona, según tu hueso."}]}'::jsonb, 'Por implante, con corona de zirconio incluida.', '/media/stock/implant-with-crown.webp', 90, 15, 20, 950, 8);
  insert into public.services (slug, category_id, name, summary, description, details, price_note, image_path, duration_minutes, buffer_before_minutes, buffer_after_minutes, price_from, sort_order)
    values ('coronas', (select id from public.service_categories where slug = 'rehabilitacion'), 'Coronas y prótesis', 'Coronas de zirconio fabricadas a medida.', 'Coronas de zirconio fabricadas a medida para proteger dientes muy reconstruidos o después de una endodoncia, y prótesis para devolver la función cuando faltan piezas.', '{"forWho":["Dientes con grandes restauraciones","Después de una endodoncia","Piezas fracturadas"],"includes":["Escaneo digital","Corona provisional","Corona definitiva de zirconio"],"steps":[{"title":"Preparamos","text":"Tallado del diente y escaneo."},{"title":"Protegemos","text":"Corona provisional mientras se fabrica la definitiva."},{"title":"Cementamos","text":"Ajuste fino a tu mordida."}],"faqs":[{"question":"¿Se nota que es una corona?","answer":"El zirconio imita el color y la translucidez del diente natural."}]}'::jsonb, 'Por pieza, en zirconio.', '/media/stock/prosthesis-handcrafted.webp', 60, 0, 15, 320, 9);
  insert into public.services (slug, category_id, name, summary, description, details, price_note, image_path, duration_minutes, buffer_before_minutes, buffer_after_minutes, price_from, sort_order)
    values ('endodoncia', (select id from public.service_categories where slug = 'rehabilitacion'), 'Endodoncia', 'Tratamiento de conducto con anestesia y microscopio.', 'Tratamiento de conducto para salvar un diente con el nervio inflamado o infectado. Lo hacemos con anestesia y microscopio para limpiar cada conducto con precisión.', '{"forWho":["Dolor intenso o al masticar","Sensibilidad que no se pasa","Infección o absceso"],"includes":["Radiografías antes, durante y después","Limpieza y sellado de conductos","Restauración provisional"],"steps":[{"title":"Anestesiamos","text":"El tratamiento no duele."},{"title":"Limpiamos","text":"Con microscopio, conducto por conducto."},{"title":"Sellamos","text":"Y protegemos el diente hasta la corona."}],"faqs":[{"question":"¿Necesito corona después?","answer":"En muelas, casi siempre. Protege el diente de fracturas."}]}'::jsonb, 'Varía según el número de conductos del diente.', '/media/stock/mirror-and-explorer.webp', 90, 0, 15, 180, 10);
  insert into public.services (slug, category_id, name, summary, description, details, price_note, image_path, duration_minutes, buffer_before_minutes, buffer_after_minutes, price_from, sort_order)
    values ('periodoncia', (select id from public.service_categories where slug = 'rehabilitacion'), 'Periodoncia', 'Tratamiento de encías que sangran o se retraen.', 'Tratamos encías que sangran, se inflaman o se retraen. Controlar la enfermedad de encías a tiempo evita que los dientes se aflojen.', '{"forWho":["Encías que sangran o se retraen","Dientes que se mueven","Mal aliento persistente"],"includes":["Medición de bolsas","Raspado y alisado radicular","Controles de mantenimiento"],"steps":[{"title":"Medimos","text":"La profundidad de las encías, diente por diente."},{"title":"Tratamos","text":"Limpieza profunda por zonas, con anestesia."},{"title":"Mantenemos","text":"Controles cada tres o cuatro meses."}],"faqs":[{"question":"¿Se cura?","answer":"Se controla. Con mantenimiento, las encías se estabilizan y los dientes se conservan."}]}'::jsonb, 'Por cuadrante, según la evaluación de encías.', '/media/stock/gum-probing.webp', 60, 0, 15, 90, 11);
  insert into public.services (slug, category_id, name, summary, description, details, price_note, image_path, duration_minutes, buffer_before_minutes, buffer_after_minutes, price_from, sort_order)
    values ('urgencia', (select id from public.service_categories where slug = 'urgencias'), 'Urgencia dental', 'Dolor, golpe o pieza rota: te atendemos el mismo día.', 'Dolor fuerte, golpe o pieza rota: reservamos espacios cada día para atenderte. Diagnosticamos con radiografía y aliviamos el dolor en la misma cita.', '{"forWho":["Dolor que no te deja dormir","Diente roto o caído","Hinchazón o pus en la encía"],"includes":["Radiografía digital","Alivio del dolor","Plan para el tratamiento definitivo"],"steps":[{"title":"Llámanos","text":"Te decimos a qué hora venir hoy."},{"title":"Diagnosticamos","text":"Radiografía y revisión de la zona."},{"title":"Aliviamos","text":"Tratamiento de urgencia y siguiente paso."}],"faqs":[{"question":"¿Atienden sin cita?","answer":"Llámanos antes: así te damos una hora y no esperas."},{"question":"¿Y si es de noche o domingo?","answer":"Si hay hinchazón, fiebre o dificultad para tragar, acude a una emergencia hospitalaria."}]}'::jsonb, 'El tratamiento definitivo, si hace falta, se presupuesta aparte.', '/media/stock/toothache-jaw-pain.webp', 45, 0, 10, 50, 12);
  insert into public.locations (slug, name, district, address, reference, phone, phone_display, lat, lng, sort_order)
    values ('miraflores', 'Miraflores', 'Miraflores, Lima', 'Av. José Larco 812, piso 3', 'A dos cuadras del Parque Kennedy', '+5115550100', '(01) 555 0100', -12.1226, -77.0296, 1);
  insert into public.location_hours (location_id, weekday, start_time, end_time) values ((select id from public.locations where slug = 'miraflores'), 1, '09:00', '13:00');
  insert into public.location_hours (location_id, weekday, start_time, end_time) values ((select id from public.locations where slug = 'miraflores'), 1, '15:00', '20:00');
  insert into public.location_hours (location_id, weekday, start_time, end_time) values ((select id from public.locations where slug = 'miraflores'), 2, '09:00', '13:00');
  insert into public.location_hours (location_id, weekday, start_time, end_time) values ((select id from public.locations where slug = 'miraflores'), 2, '15:00', '20:00');
  insert into public.location_hours (location_id, weekday, start_time, end_time) values ((select id from public.locations where slug = 'miraflores'), 3, '09:00', '13:00');
  insert into public.location_hours (location_id, weekday, start_time, end_time) values ((select id from public.locations where slug = 'miraflores'), 3, '15:00', '20:00');
  insert into public.location_hours (location_id, weekday, start_time, end_time) values ((select id from public.locations where slug = 'miraflores'), 4, '09:00', '13:00');
  insert into public.location_hours (location_id, weekday, start_time, end_time) values ((select id from public.locations where slug = 'miraflores'), 4, '15:00', '20:00');
  insert into public.location_hours (location_id, weekday, start_time, end_time) values ((select id from public.locations where slug = 'miraflores'), 5, '09:00', '13:00');
  insert into public.location_hours (location_id, weekday, start_time, end_time) values ((select id from public.locations where slug = 'miraflores'), 5, '15:00', '20:00');
  insert into public.location_hours (location_id, weekday, start_time, end_time) values ((select id from public.locations where slug = 'miraflores'), 6, '09:00', '14:00');
  insert into public.locations (slug, name, district, address, reference, phone, phone_display, lat, lng, sort_order)
    values ('san-isidro', 'San Isidro', 'San Isidro, Lima', 'Calle Las Begonias 450, oficina 201', 'A cinco minutos del Parque El Olivar', '+5115550200', '(01) 555 0200', -12.0968, -77.0352, 2);
  insert into public.location_hours (location_id, weekday, start_time, end_time) values ((select id from public.locations where slug = 'san-isidro'), 1, '08:00', '19:00');
  insert into public.location_hours (location_id, weekday, start_time, end_time) values ((select id from public.locations where slug = 'san-isidro'), 2, '08:00', '19:00');
  insert into public.location_hours (location_id, weekday, start_time, end_time) values ((select id from public.locations where slug = 'san-isidro'), 3, '08:00', '19:00');
  insert into public.location_hours (location_id, weekday, start_time, end_time) values ((select id from public.locations where slug = 'san-isidro'), 4, '08:00', '19:00');
  insert into public.location_hours (location_id, weekday, start_time, end_time) values ((select id from public.locations where slug = 'san-isidro'), 5, '08:00', '19:00');
  insert into public.location_hours (location_id, weekday, start_time, end_time) values ((select id from public.locations where slug = 'san-isidro'), 6, '09:00', '13:00');
  insert into public.time_blocks (kind, starts_at, ends_at, reason)
    values ('holiday', public.local_to_utc('2026-12-25'::date, '00:00', 'America/Lima'), public.local_to_utc('2026-12-25'::date + 1, '00:00', 'America/Lima'), 'Navidad');
  insert into public.time_blocks (kind, starts_at, ends_at, reason)
    values ('holiday', public.local_to_utc('2027-01-01'::date, '00:00', 'America/Lima'), public.local_to_utc('2027-01-01'::date + 1, '00:00', 'America/Lima'), 'Año Nuevo');
  insert into public.dentists (slug, name, title, specialty, license, bio, photo_path, languages, sort_order)
    values ('valentina-rojas', 'Valentina Rojas', 'Dra.', 'Ortodoncia y alineadores', 'COP 31245', 'Ortodoncista con doce años de práctica. Planifica cada tratamiento en 3D y te muestra el resultado esperado antes de empezar. Atiende a adolescentes y adultos que buscan corregir su mordida sin interrumpir su vida.', '/media/team/dra-valentina-rojas.webp', array['Español', 'Inglés']::text[], 1);
  insert into public.dentist_services (dentist_id, service_id) values ((select id from public.dentists where slug = 'valentina-rojas'), (select id from public.services where slug = 'evaluacion'));
  insert into public.dentist_services (dentist_id, service_id) values ((select id from public.dentists where slug = 'valentina-rojas'), (select id from public.services where slug = 'limpieza-profunda'));
  insert into public.dentist_services (dentist_id, service_id) values ((select id from public.dentists where slug = 'valentina-rojas'), (select id from public.services where slug = 'brackets'));
  insert into public.dentist_services (dentist_id, service_id) values ((select id from public.dentists where slug = 'valentina-rojas'), (select id from public.services where slug = 'alineadores'));
  insert into public.dentist_services (dentist_id, service_id) values ((select id from public.dentists where slug = 'valentina-rojas'), (select id from public.services where slug = 'carillas'));
  insert into public.dentist_services (dentist_id, service_id) values ((select id from public.dentists where slug = 'valentina-rojas'), (select id from public.services where slug = 'urgencia'));
  insert into public.dentist_schedules (dentist_id, location_id, weekday, start_time, end_time) values ((select id from public.dentists where slug = 'valentina-rojas'), (select id from public.locations where slug = 'miraflores'), 1, '09:00', '13:00');
  insert into public.dentist_schedules (dentist_id, location_id, weekday, start_time, end_time) values ((select id from public.dentists where slug = 'valentina-rojas'), (select id from public.locations where slug = 'miraflores'), 1, '15:00', '20:00');
  insert into public.dentist_schedules (dentist_id, location_id, weekday, start_time, end_time) values ((select id from public.dentists where slug = 'valentina-rojas'), (select id from public.locations where slug = 'miraflores'), 2, '09:00', '13:00');
  insert into public.dentist_schedules (dentist_id, location_id, weekday, start_time, end_time) values ((select id from public.dentists where slug = 'valentina-rojas'), (select id from public.locations where slug = 'miraflores'), 2, '15:00', '20:00');
  insert into public.dentist_schedules (dentist_id, location_id, weekday, start_time, end_time) values ((select id from public.dentists where slug = 'valentina-rojas'), (select id from public.locations where slug = 'miraflores'), 3, '09:00', '13:00');
  insert into public.dentist_schedules (dentist_id, location_id, weekday, start_time, end_time) values ((select id from public.dentists where slug = 'valentina-rojas'), (select id from public.locations where slug = 'miraflores'), 3, '15:00', '20:00');
  insert into public.dentist_schedules (dentist_id, location_id, weekday, start_time, end_time) values ((select id from public.dentists where slug = 'valentina-rojas'), (select id from public.locations where slug = 'san-isidro'), 4, '08:00', '13:00');
  insert into public.dentist_schedules (dentist_id, location_id, weekday, start_time, end_time) values ((select id from public.dentists where slug = 'valentina-rojas'), (select id from public.locations where slug = 'san-isidro'), 4, '14:00', '19:00');
  insert into public.dentist_schedules (dentist_id, location_id, weekday, start_time, end_time) values ((select id from public.dentists where slug = 'valentina-rojas'), (select id from public.locations where slug = 'san-isidro'), 5, '08:00', '13:00');
  insert into public.dentist_schedules (dentist_id, location_id, weekday, start_time, end_time) values ((select id from public.dentists where slug = 'valentina-rojas'), (select id from public.locations where slug = 'san-isidro'), 5, '14:00', '19:00');
  insert into public.dentist_schedules (dentist_id, location_id, weekday, start_time, end_time) values ((select id from public.dentists where slug = 'valentina-rojas'), (select id from public.locations where slug = 'miraflores'), 6, '09:00', '14:00');
  insert into public.dentists (slug, name, title, specialty, license, bio, photo_path, languages, sort_order)
    values ('andres-salazar', 'Andrés Salazar', 'Dr.', 'Implantes y rehabilitación oral', 'COP 28710', 'Especialista en implantes guiados por tomografía y en devolver la función a bocas que han perdido piezas. Explica cada paso con calma y entrega el plan y el presupuesto por escrito.', '/media/team/dr-andres-salazar.webp', array['Español']::text[], 2);
  insert into public.dentist_services (dentist_id, service_id) values ((select id from public.dentists where slug = 'andres-salazar'), (select id from public.services where slug = 'evaluacion'));
  insert into public.dentist_services (dentist_id, service_id) values ((select id from public.dentists where slug = 'andres-salazar'), (select id from public.services where slug = 'implantes'));
  insert into public.dentist_services (dentist_id, service_id) values ((select id from public.dentists where slug = 'andres-salazar'), (select id from public.services where slug = 'coronas'));
  insert into public.dentist_services (dentist_id, service_id) values ((select id from public.dentists where slug = 'andres-salazar'), (select id from public.services where slug = 'endodoncia'));
  insert into public.dentist_services (dentist_id, service_id) values ((select id from public.dentists where slug = 'andres-salazar'), (select id from public.services where slug = 'periodoncia'));
  insert into public.dentist_services (dentist_id, service_id) values ((select id from public.dentists where slug = 'andres-salazar'), (select id from public.services where slug = 'urgencia'));
  insert into public.dentist_schedules (dentist_id, location_id, weekday, start_time, end_time) values ((select id from public.dentists where slug = 'andres-salazar'), (select id from public.locations where slug = 'san-isidro'), 1, '08:00', '13:00');
  insert into public.dentist_schedules (dentist_id, location_id, weekday, start_time, end_time) values ((select id from public.dentists where slug = 'andres-salazar'), (select id from public.locations where slug = 'san-isidro'), 1, '14:00', '19:00');
  insert into public.dentist_schedules (dentist_id, location_id, weekday, start_time, end_time) values ((select id from public.dentists where slug = 'andres-salazar'), (select id from public.locations where slug = 'san-isidro'), 2, '08:00', '13:00');
  insert into public.dentist_schedules (dentist_id, location_id, weekday, start_time, end_time) values ((select id from public.dentists where slug = 'andres-salazar'), (select id from public.locations where slug = 'san-isidro'), 2, '14:00', '19:00');
  insert into public.dentist_schedules (dentist_id, location_id, weekday, start_time, end_time) values ((select id from public.dentists where slug = 'andres-salazar'), (select id from public.locations where slug = 'san-isidro'), 3, '08:00', '13:00');
  insert into public.dentist_schedules (dentist_id, location_id, weekday, start_time, end_time) values ((select id from public.dentists where slug = 'andres-salazar'), (select id from public.locations where slug = 'san-isidro'), 3, '14:00', '19:00');
  insert into public.dentist_schedules (dentist_id, location_id, weekday, start_time, end_time) values ((select id from public.dentists where slug = 'andres-salazar'), (select id from public.locations where slug = 'miraflores'), 4, '09:00', '13:00');
  insert into public.dentist_schedules (dentist_id, location_id, weekday, start_time, end_time) values ((select id from public.dentists where slug = 'andres-salazar'), (select id from public.locations where slug = 'miraflores'), 4, '15:00', '20:00');
  insert into public.dentist_schedules (dentist_id, location_id, weekday, start_time, end_time) values ((select id from public.dentists where slug = 'andres-salazar'), (select id from public.locations where slug = 'miraflores'), 5, '09:00', '13:00');
  insert into public.dentist_schedules (dentist_id, location_id, weekday, start_time, end_time) values ((select id from public.dentists where slug = 'andres-salazar'), (select id from public.locations where slug = 'miraflores'), 5, '15:00', '20:00');
  insert into public.dentists (slug, name, title, specialty, license, bio, photo_path, languages, sort_order)
    values ('camila-figueroa', 'Camila Figueroa', 'Dra.', 'Odontología general, estética y niños', 'COP 35902', 'Odontóloga general con formación en estética y odontopediatría. Es quien recibe a la mayoría de pacientes nuevos: escucha primero, revisa después y nunca empieza un tratamiento sin que entiendas por qué.', '/media/team/dra-camila-figueroa.webp', array['Español', 'Inglés']::text[], 3);
  insert into public.dentist_services (dentist_id, service_id) values ((select id from public.dentists where slug = 'camila-figueroa'), (select id from public.services where slug = 'evaluacion'));
  insert into public.dentist_services (dentist_id, service_id) values ((select id from public.dentists where slug = 'camila-figueroa'), (select id from public.services where slug = 'limpieza-profunda'));
  insert into public.dentist_services (dentist_id, service_id) values ((select id from public.dentists where slug = 'camila-figueroa'), (select id from public.services where slug = 'odontopediatria'));
  insert into public.dentist_services (dentist_id, service_id) values ((select id from public.dentists where slug = 'camila-figueroa'), (select id from public.services where slug = 'blanqueamiento'));
  insert into public.dentist_services (dentist_id, service_id) values ((select id from public.dentists where slug = 'camila-figueroa'), (select id from public.services where slug = 'carillas'));
  insert into public.dentist_services (dentist_id, service_id) values ((select id from public.dentists where slug = 'camila-figueroa'), (select id from public.services where slug = 'endodoncia'));
  insert into public.dentist_services (dentist_id, service_id) values ((select id from public.dentists where slug = 'camila-figueroa'), (select id from public.services where slug = 'urgencia'));
  insert into public.dentist_schedules (dentist_id, location_id, weekday, start_time, end_time) values ((select id from public.dentists where slug = 'camila-figueroa'), (select id from public.locations where slug = 'san-isidro'), 1, '08:00', '13:00');
  insert into public.dentist_schedules (dentist_id, location_id, weekday, start_time, end_time) values ((select id from public.dentists where slug = 'camila-figueroa'), (select id from public.locations where slug = 'san-isidro'), 1, '14:00', '19:00');
  insert into public.dentist_schedules (dentist_id, location_id, weekday, start_time, end_time) values ((select id from public.dentists where slug = 'camila-figueroa'), (select id from public.locations where slug = 'san-isidro'), 2, '08:00', '13:00');
  insert into public.dentist_schedules (dentist_id, location_id, weekday, start_time, end_time) values ((select id from public.dentists where slug = 'camila-figueroa'), (select id from public.locations where slug = 'san-isidro'), 2, '14:00', '19:00');
  insert into public.dentist_schedules (dentist_id, location_id, weekday, start_time, end_time) values ((select id from public.dentists where slug = 'camila-figueroa'), (select id from public.locations where slug = 'san-isidro'), 3, '08:00', '13:00');
  insert into public.dentist_schedules (dentist_id, location_id, weekday, start_time, end_time) values ((select id from public.dentists where slug = 'camila-figueroa'), (select id from public.locations where slug = 'san-isidro'), 3, '14:00', '19:00');
  insert into public.dentist_schedules (dentist_id, location_id, weekday, start_time, end_time) values ((select id from public.dentists where slug = 'camila-figueroa'), (select id from public.locations where slug = 'san-isidro'), 4, '08:00', '13:00');
  insert into public.dentist_schedules (dentist_id, location_id, weekday, start_time, end_time) values ((select id from public.dentists where slug = 'camila-figueroa'), (select id from public.locations where slug = 'san-isidro'), 4, '14:00', '19:00');
  insert into public.dentist_schedules (dentist_id, location_id, weekday, start_time, end_time) values ((select id from public.dentists where slug = 'camila-figueroa'), (select id from public.locations where slug = 'san-isidro'), 5, '08:00', '13:00');
  insert into public.dentist_schedules (dentist_id, location_id, weekday, start_time, end_time) values ((select id from public.dentists where slug = 'camila-figueroa'), (select id from public.locations where slug = 'san-isidro'), 5, '14:00', '19:00');
  insert into public.dentist_schedules (dentist_id, location_id, weekday, start_time, end_time) values ((select id from public.dentists where slug = 'camila-figueroa'), (select id from public.locations where slug = 'san-isidro'), 6, '09:00', '13:00');
  insert into public.dentist_schedules (dentist_id, location_id, weekday, start_time, end_time) values ((select id from public.dentists where slug = 'camila-figueroa'), (select id from public.locations where slug = 'miraflores'), 1, '15:00', '20:00');
  insert into public.dentist_schedules (dentist_id, location_id, weekday, start_time, end_time) values ((select id from public.dentists where slug = 'camila-figueroa'), (select id from public.locations where slug = 'miraflores'), 3, '15:00', '20:00');
  insert into public.faqs (question, answer, category, sort_order) values ('¿Cómo reservo una cita?', 'Desde el botón Reservar cita: eliges el servicio, el dentista (o cualquiera disponible), la sede, el día y la hora. Recibes un código de cita y un enlace para verla, cambiarla o cancelarla.', 'reservas', 1);
  insert into public.faqs (question, answer, category, sort_order) values ('¿Puedo cambiar o cancelar mi cita?', 'Sí, con el enlace que recibes al reservar. Puedes hacerlo hasta 24 horas antes. Si falta menos, llámanos o escríbenos por WhatsApp y lo resolvemos contigo.', 'reservas', 2);
  insert into public.faqs (question, answer, category, sort_order) values ('¿Qué pasa si llego tarde?', 'Te esperamos hasta 15 minutos. Si llegas después, intentaremos atenderte ese día o te ofreceremos la siguiente hora libre, sin costo adicional.', 'reservas', 3);
  insert into public.faqs (question, answer, category, sort_order) values ('¿Los precios de la web son definitivos?', 'Son precios orientativos desde los que parte cada tratamiento. El presupuesto exacto te lo damos por escrito después de la evaluación, antes de empezar nada.', 'precios', 4);
  insert into public.faqs (question, answer, category, sort_order) values ('¿Qué medios de pago aceptan?', 'Efectivo, tarjetas de débito y crédito, Yape y Plin. En tratamientos largos, como ortodoncia o implantes, puedes pagar en cuotas sin intereses.', 'precios', 5);
  insert into public.faqs (question, answer, category, sort_order) values ('¿Trabajan con seguros?', 'Emitimos boleta o factura y el informe que pida tu aseguradora para que solicites el reembolso. Consúltanos por tu plan antes de la cita.', 'precios', 6);
  insert into public.faqs (question, answer, category, sort_order) values ('¿Duele la limpieza dental?', 'Lo normal es una sensación de vibración y algo de sensibilidad. Si tus encías están inflamadas, usamos anestesia tópica para que estés cómodo.', 'tratamientos', 7);
  insert into public.faqs (question, answer, category, sort_order) values ('¿Desde qué edad atienden a niños?', 'Desde los 2 años. La primera visita es corta y sirve para que el niño conozca el consultorio sin presión.', 'tratamientos', 8);
  insert into public.faqs (question, answer, category, sort_order) values ('Tengo dolor fuerte, ¿qué hago?', 'Llámanos o escríbenos por WhatsApp: reservamos espacios cada día para urgencias. Si hay hinchazón en la cara, fiebre o dificultad para tragar o respirar, acude a una emergencia hospitalaria de inmediato.', 'urgencias', 9);
  insert into public.faqs (question, answer, category, sort_order) values ('¿Tienen estacionamiento?', 'En Miraflores hay estacionamientos públicos a una cuadra. En San Isidro el edificio tiene estacionamiento para visitas: avísanos tu placa al reservar.', 'sedes', 10);
  insert into public.testimonials (author, context, quote, is_sample, sort_order) values ('Lucía M.', 'Alineadores invisibles', 'Vi en la pantalla cómo iban a quedar mis dientes antes de decidir. Un año después, quedaron así. Nunca me apuraron.', true, 1);
  insert into public.testimonials (author, context, quote, is_sample, sort_order) values ('Jorge P.', 'Implante dental', 'Tenía miedo a la cirugía. El doctor me explicó cada paso y fue más tranquilo que una extracción.', true, 2);
  insert into public.testimonials (author, context, quote, is_sample, sort_order) values ('Mariana T.', 'Mamá de un paciente de 6 años', 'Mi hijo salió contento y quiere volver. Para nosotros eso vale más que cualquier otra cosa.', true, 3);
  insert into public.testimonials (author, context, quote, is_sample, sort_order) values ('Carlos R.', 'Limpieza dental profunda', 'Me explicaron qué estaban haciendo en cada momento. Por primera vez no salí con miedo de volver.', true, 4);
  insert into public.testimonials (author, context, quote, is_sample, sort_order) values ('Sofía L.', 'Blanqueamiento', 'Me dieron el precio por escrito antes de empezar y fue exactamente lo que pagué.', true, 5);
  insert into public.testimonials (author, context, quote, is_sample, sort_order) values ('Diego A.', 'Urgencia dental', 'Escribí un sábado con dolor y me atendieron esa misma mañana en San Isidro.', true, 6);
  insert into public.posts (slug, title, excerpt, body, cover_path, author_dentist_id, status, published_at)
    values ('alineadores-o-brackets', 'Alineadores o brackets: cómo elegir', 'Los dos alinean los dientes. La diferencia está en tu caso, tus hábitos y cuánto quieres que se note.', 'Es la pregunta que más escuchamos en la consulta de ortodoncia. La respuesta corta: **los dos funcionan**, pero no para las mismas personas.
    ## Cuándo convienen los alineadores
    Los alineadores son férulas transparentes que cambias cada dos semanas. Funcionan muy bien en apiñamientos leves y moderados, en espacios entre dientes y en recaídas después de una ortodoncia anterior.
    - Casi no se notan.
    - Te los quitas para comer y cepillarte.
    - Exigen disciplina: hay que usarlos entre 20 y 22 horas al día.
    ## Cuándo convienen los brackets
    Los brackets van fijos, así que trabajan las 24 horas sin depender de ti. Son la opción más predecible en mordidas complejas, rotaciones grandes o cuando hay que mover raíces.
    - No hay riesgo de olvidarlos.
    - Los estéticos, de cerámica, se notan bastante menos que los metálicos.
    - Piden más cuidado al cepillarte.
    ## Cómo lo decidimos juntos
    En el estudio de ortodoncia escaneamos tu boca y vemos la simulación. Si los alineadores pueden lograr el resultado, te lo mostramos etapa por etapa; si no, te explicamos por qué conviene otra opción. La decisión final es tuya, con toda la información en la mano.', '/media/stock/aligners-vs-braces-models.webp', (select id from public.dentists where slug = 'valentina-rojas'), 'published', '2026-10-28T14:00:00Z');
  insert into public.posts (slug, title, excerpt, body, cover_path, author_dentist_id, status, published_at)
    values ('encias-que-sangran', 'Si tus encías sangran al cepillarte, no es normal', 'Es la señal más temprana de inflamación. Detectarla a tiempo evita problemas mucho más grandes.', 'Muchas personas creen que un poco de sangre al cepillarse es normal. No lo es: es la forma en que la encía avisa que está inflamada.
    ## Por qué pasa
    La placa bacteriana que queda en el borde de la encía la irrita. Si no se retira, se endurece y forma sarro, que el cepillo ya no puede quitar. La encía responde inflamándose y sangrando.
    ## Qué hacer
    1. **No dejes de cepillarte esa zona.** Al contrario: cepíllala con suavidad y usa hilo dental todos los días.
    2. **Agenda una limpieza profunda.** Retiramos el sarro de encima y de debajo de la encía.
    3. **Vuelve a control.** Si el sangrado sigue después de la limpieza, medimos las encías para descartar enfermedad periodontal.
    ## Por qué no conviene esperar
    La inflamación que no se trata puede avanzar hacia el hueso que sostiene los dientes. En esa etapa los dientes se aflojan y el tratamiento es más largo. Atendida a tiempo, en cambio, se resuelve con limpieza y buenos hábitos.', '/media/stock/gum-probing.webp', (select id from public.dentists where slug = 'andres-salazar'), 'published', '2026-10-10T14:00:00Z');
  insert into public.posts (slug, title, excerpt, body, cover_path, author_dentist_id, status, published_at)
    values ('primera-visita-de-los-ninos', 'La primera visita de los niños al dentista', 'Cuándo llevarlos, cómo prepararlos y qué pasa en esa primera cita corta.', 'La primera visita marca cómo tu hijo se va a sentir con el dentista por años. Por eso la hacemos corta, tranquila y sin tratamientos invasivos.
    ## Cuándo llevarlos
    Recomendamos la primera visita alrededor de los 2 años, o antes si notas manchas o algo que te preocupe. Llegar antes de que haya dolor es la mejor forma de que la experiencia sea buena.
    ## Cómo prepararlos
    - Habla del dentista con naturalidad. Evita frases como "no te va a doler".
    - Elige una hora en la que no tenga sueño ni hambre.
    - Si tiene un juguete favorito, puede traerlo.
    ## Qué pasa en la cita
    Le mostramos el sillón, la luz y los instrumentos antes de usarlos. Contamos sus dientes, revisamos jugando y, si está cómodo, hacemos una limpieza suave. Al final te contamos qué vimos y cómo cuidar sus dientes en casa.
    Si ese día no quiere, no pasa nada: volvemos a intentarlo en otra cita corta.', '/media/site/kid-thumbs-up.webp', (select id from public.dentists where slug = 'camila-figueroa'), 'published', '2026-09-22T14:00:00Z');
end
$seed$;

-- Páginas: se agregan las que falten, sin tocar las existentes
insert into public.pages (slug, title, sections, seo) values ('inicio', 'Inicio', '{"hero":{"chapters":[{"title":"Odontología precisa, trato humano.","text":"Clínica dental en Miraflores y San Isidro, con un equipo que te explica cada paso antes de empezar.","primary":{"label":"Agenda tu evaluación","href":"/reservar?servicio=evaluacion"},"secondary":{"label":"Ver servicios","href":"/servicios"}},{"title":"Luz natural y tecnología al día.","text":"Consultorios pensados para que estés tranquilo desde que te sientas."},{"title":"Tu próxima cita, en dos minutos.","text":"Elige servicio, dentista y hora. Queda confirmada al instante.","primary":{"label":"Reservar mi cita","href":"/reservar"},"secondary":{"label":"Ver servicios","href":"/servicios"},"showNextSlot":true}],"skipLabel":"Saltar la intro","nextSlotService":"evaluacion","imageAlt":"Consultorio de Lumina Dental: sillón dental junto a una ventana grande con luz de día"},"intro":{"statement":"Primero te escuchamos. Después te mostramos qué pasa en tu boca y cuánto cuesta arreglarlo. Solo entonces empezamos.","text":"Así trabajamos desde la primera cita: sin prisa, con tus radiografías en pantalla y un plan por escrito que entiendes sin ser dentista.","link":{"label":"Conoce cómo trabajamos","href":"/nosotros"},"values":[{"title":"Precios claros","text":"Recibes el presupuesto por escrito antes de cualquier tratamiento."},{"title":"Citas puntuales","text":"Agendamos con margen para atenderte a la hora que reservaste."},{"title":"Un solo equipo","text":"Ortodoncia, implantes y estética coordinados en la misma clínica."}],"image":{"src":"/media/stock/operatory-teal-cabinets.webp","alt":"Consultorio dental con pantalla de radiografías"}},"services":{"heading":"Lo que hacemos, de la limpieza al implante","text":"Doce tratamientos con su duración y su precio de referencia. Elige el tuyo y reserva en línea.","linkLabel":"Ver todos los servicios","durationUnit":"min","hoursUnit":"h","fromLabel":"Desde","featured":[{"slug":"limpieza-profunda","variant":"tint"},{"slug":"odontopediatria","variant":"photo","image":{"src":"/media/site/kid-thumbs-up.webp","alt":"Niño sonriendo con el pulgar arriba en el consultorio"}},{"slug":"implantes","variant":"wide","image":{"src":"/media/stock/implant-anatomy-model.webp","alt":"Maqueta de un implante dental junto a dientes naturales"}}]},"technology":{"heading":"Ves lo mismo que tu dentista","background":{"src":"/media/site/operatory-xray-screen.webp","alt":"Radiografía panorámica en la pantalla del consultorio"},"card":{"title":"Diagnóstico digital","line":"Radiografía panorámica y escáner intraoral 3D","fact":"Tus imágenes en pantalla en segundos, y una copia para ti","image":{"src":"/media/stock/dental-3d-scan.webp","alt":"Modelo 3D de una dentadura en la pantalla del escáner"},"actionLabel":"Reservar evaluación"}},"stats":{"foundedYear":2014,"items":[{"kind":"years","unit":"años","label":"de experiencia clínica","text":"Desde que abrimos la primera consulta en Miraflores."},{"kind":"dentists","unit":"especialistas","label":"en un mismo equipo","text":"Cada caso se revisa entre colegas antes de proponerte un plan."},{"kind":"services","unit":"tratamientos","label":"con precio de referencia","text":"De la limpieza al implante, todos con duración y precio publicados."},{"kind":"locations","unit":"sedes","label":"en Lima","text":"Miraflores y San Isidro, de lunes a sábado."}]},"team":{"heading":"Tres especialistas, un mismo criterio","text":"Cada caso se conversa en equipo. Tú eliges con quién atenderte.","linkLabel":"Conoce al equipo"},"firstVisit":{"heading":"Tu primera visita, sin sorpresas","text":"Esto es lo que pasa desde que cruzas la puerta.","steps":[{"title":"Llegas y te recibimos","text":"Recepción confirma tus datos en un minuto. Si reservaste en línea, ya tenemos todo."},{"title":"Conversamos","text":"Antes de mirar, escuchamos: qué te molesta, qué te preocupa y qué esperas del tratamiento."},{"title":"Revisamos juntos","text":"Examen completo con fotos y radiografía digital. Ves en pantalla lo mismo que tu dentista."},{"title":"Sales con un plan","text":"Opciones, prioridades y costos por escrito. Tú decides cuándo y por dónde empezar."}],"cta":{"label":"Reservar mi primera visita","href":"/reservar?servicio=evaluacion"},"video":{"mp4":"/media/motion/team-at-work.mp4","webm":"/media/motion/team-at-work.webm","poster":"/media/motion/team-at-work-poster.webp","label":"Especialistas de Lumina Dental atendiendo a un paciente"}},"testimonial":{"heading":"Lo que cuentan nuestros pacientes","prevLabel":"Testimonio anterior","nextLabel":"Testimonio siguiente","counter":"{n} de {total}"},"payments":{"heading":"Pagar no debería ser el problema","text":"Aceptamos los medios de pago más usados en Lima y te damos el presupuesto por escrito antes de empezar.","groups":[{"title":"Formas de pago","items":[{"initials":"S/","title":"Efectivo","text":"Soles o dólares, al tipo de cambio del día."},{"initials":"TC","title":"Tarjetas","text":"Débito y crédito, en una sola cuota o en varias."},{"initials":"Y","title":"Yape","text":"Pago al instante desde tu celular."},{"initials":"P","title":"Plin","text":"Desde la app de tu banco."},{"initials":"TR","title":"Transferencia","text":"Bancaria, el mismo día de la cita."}]},{"title":"Convenios","items":[{"initials":"SS","title":"Seguros de salud","text":"Te damos factura e informe para pedir el reembolso."},{"initials":"EM","title":"Empresas","text":"Tarifas especiales para colaboradores de empresas en convenio."}]},{"title":"Financiamiento","items":[{"initials":"0%","title":"Cuotas sin intereses","text":"Ortodoncia e implantes en pagos mensuales durante el tratamiento."}]}]},"pricing":{"heading":"Precios orientativos","note":"Precios desde, en dólares. El presupuesto exacto te lo damos por escrito después de la evaluación, antes de empezar nada.","linkLabel":"Ver todos los precios","image":{"src":"/media/stock/woman-smiling-outdoors.webp","alt":"Mujer sonriendo al aire libre"}},"locations":{"title":"Dos sedes en Lima","text":"Elige la que te quede más cerca. Las dos atienden de lunes a sábado."},"faq":{"heading":"Preguntas que nos hacen todos los días","linkLabel":"Ver todas las preguntas","limit":6},"cta":{"headingStart":"Tu sonrisa merece una","headingEnd":"cita sin apuros","text":"Reserva en línea en menos de dos minutos, sin llamadas. Recibes tu código de cita al instante.","image":{"src":"/media/site/team-treatment-close.webp","alt":"Especialistas de Lumina Dental atendiendo a una paciente"},"primary":{"label":"Reservar mi cita","href":"/reservar"},"whatsappLabel":"Escribir por WhatsApp"}}'::jsonb, '{}'::jsonb) on conflict (slug) do nothing;
insert into public.pages (slug, title, sections, seo) values ('servicios', 'Tratamientos', '{"seo":{"title":"Tratamientos dentales en Lima","description":"Doce tratamientos con su duración y precio de referencia: limpieza, ortodoncia, alineadores, implantes, estética y urgencias en Miraflores y San Isidro."},"intro":{"title":"Tratamientos","lead":"Cada tratamiento con lo que incluye, cuánto dura y desde cuánto cuesta. Si no sabes cuál necesitas, empieza por una evaluación.","image":{"src":"/media/stock/dentist-at-work.webp","alt":"Dentista revisando a un paciente con luz natural"}},"detail":{"forWhoHeading":"Para quién es","includesHeading":"Qué incluye","stepsHeading":"Cómo es el proceso","faqHeading":"Preguntas frecuentes","durationLabel":"Duración de la cita","priceLabel":"Precio de referencia","priceToEvaluate":"Se define en la evaluación","bookLabel":"Reservar este tratamiento","teamHeading":"Quién lo realiza","relatedHeading":"Otros tratamientos"}}'::jsonb, '{"title":"Tratamientos dentales en Lima","description":"Doce tratamientos con su duración y precio de referencia: limpieza, ortodoncia, alineadores, implantes, estética y urgencias en Miraflores y San Isidro."}'::jsonb) on conflict (slug) do nothing;
insert into public.pages (slug, title, sections, seo) values ('equipo', 'El equipo', '{"seo":{"title":"Nuestro equipo de especialistas","description":"Conoce a las y los especialistas de Lumina Dental: ortodoncia, implantes, odontología general, estética y niños."},"intro":{"title":"El equipo","lead":"Especialistas que conversan cada caso entre sí antes de proponerte un plan. Tú eliges con quién atenderte."},"detail":{"licenseLabel":"Colegiatura","languagesLabel":"Idiomas","servicesHeading":"Tratamientos que realiza","scheduleHeading":"Dónde y cuándo atiende","bookLabel":"Reservar con {name}","othersHeading":"Resto del equipo"}}'::jsonb, '{"title":"Nuestro equipo de especialistas","description":"Conoce a las y los especialistas de Lumina Dental: ortodoncia, implantes, odontología general, estética y niños."}'::jsonb) on conflict (slug) do nothing;
insert into public.pages (slug, title, sections, seo) values ('sedes', 'Sedes', '{"seo":{"title":"Sedes en Miraflores y San Isidro","description":"Dos sedes en Lima con horario de lunes a sábado. Dirección, cómo llegar, horario y estado en vivo de cada una."},"intro":{"title":"Sedes","lead":"Dos consultorios con el mismo equipo y la misma forma de trabajar. Elige el que te quede más cerca."},"detail":{"hoursHeading":"Horario","arriveHeading":"Cómo llegar","mapTitle":"Mapa de la sede {name}","openMapLabel":"Abrir el mapa completo","teamHeading":"Quién atiende aquí","bookLabel":"Reservar en {name}","phoneLabel":"Teléfono"}}'::jsonb, '{"title":"Sedes en Miraflores y San Isidro","description":"Dos sedes en Lima con horario de lunes a sábado. Dirección, cómo llegar, horario y estado en vivo de cada una."}'::jsonb) on conflict (slug) do nothing;
insert into public.pages (slug, title, sections, seo) values ('precios', 'Precios de referencia', '{"seo":{"title":"Precios de referencia","description":"Precios orientativos de cada tratamiento en Lumina Dental. El presupuesto exacto te lo damos por escrito después de la evaluación."},"intro":{"title":"Precios de referencia","lead":"Lo que cuesta cada tratamiento desde su forma más simple. El presupuesto exacto te lo damos por escrito antes de empezar nada."},"notes":[{"title":"Por escrito y antes","text":"Después de la evaluación recibes el plan con cada etapa y su costo. No empezamos sin tu visto bueno."},{"title":"Sin cobros sorpresa","text":"Si durante el tratamiento algo cambia, te lo explicamos y lo apruebas antes de seguir."},{"title":"En cuotas","text":"Ortodoncia, alineadores e implantes se pueden pagar en cuotas sin intereses durante el tratamiento."}],"columnTreatment":"Tratamiento","columnDuration":"Duración","columnPrice":"Desde","toEvaluate":"A evaluar"}'::jsonb, '{"title":"Precios de referencia","description":"Precios orientativos de cada tratamiento en Lumina Dental. El presupuesto exacto te lo damos por escrito después de la evaluación."}'::jsonb) on conflict (slug) do nothing;
insert into public.pages (slug, title, sections, seo) values ('nosotros', 'Odontología precisa, trato humano', '{"seo":{"title":"Quiénes somos","description":"Lumina Dental nació en Miraflores para hacer odontología precisa con trato humano: explicar antes de tratar y entregar todo por escrito."},"intro":{"title":"Odontología precisa, trato humano","lead":"Abrimos la primera consulta en Miraflores con una idea simple: nadie debería salir del dentista sin entender qué le hicieron y por qué.","image":{"src":"/media/site/clinic-operatory-wide.webp","alt":"Consultorio de Lumina Dental con luz natural"}},"story":{"heading":"Cómo empezamos","paragraphs":["Lumina Dental empezó como un consultorio pequeño en Miraflores. Las primeras pacientes llegaron por recomendación y volvieron por una razón que repetían: les explicamos todo con calma, con fotos de su propia boca en la pantalla.","Con los años sumamos especialistas, equipos de diagnóstico digital y una segunda sede en San Isidro. La forma de trabajar no cambió: primero escuchamos, después mostramos lo que vemos y recién entonces proponemos un plan."],"image":{"src":"/media/site/team-treatment-wide.webp","alt":"Especialistas de Lumina Dental trabajando juntos"}},"principles":{"heading":"Lo que no negociamos","items":[{"title":"Explicar antes de tratar","text":"Ves en la pantalla lo mismo que tu dentista y entiendes cada opción antes de decidir."},{"title":"Todo por escrito","text":"Plan, etapas y costos en un documento que te llevas. Sin cambios sin tu aprobación."},{"title":"Sin prisas","text":"Las citas tienen el tiempo que el tratamiento necesita. No atendemos a dos personas a la vez."},{"title":"Esterilización visible","text":"El instrumental se abre frente a ti, en bolsas selladas, cada vez."}]},"technology":{"heading":"Tecnología que explica","text":"Usamos el diagnóstico digital para ver mejor y, sobre todo, para que tú también veas.","items":[{"title":"Escáner intraoral 3D","text":"Reemplaza las impresiones con pasta. En minutos tienes tu boca en la pantalla."},{"title":"Radiografía digital","text":"Menos radiación que la radiografía tradicional y la imagen al instante."},{"title":"Planificación guiada","text":"Implantes y alineadores se planifican en 3D antes de empezar."}],"image":{"src":"/media/stock/dental-3d-scan.webp","alt":"Escaneo dental en 3D en una pantalla"}},"team":{"heading":"Las personas detrás","text":"Especialistas en ortodoncia, implantes, estética y niños que revisan juntos los casos complejos.","link":{"label":"Conoce al equipo","href":"/equipo"}}}'::jsonb, '{"title":"Quiénes somos","description":"Lumina Dental nació en Miraflores para hacer odontología precisa con trato humano: explicar antes de tratar y entregar todo por escrito."}'::jsonb) on conflict (slug) do nothing;
insert into public.pages (slug, title, sections, seo) values ('blog', 'Blog', '{"seo":{"title":"Blog de salud dental","description":"Artículos claros sobre limpieza, ortodoncia, implantes y cuidado diario, escritos por el equipo de Lumina Dental."},"intro":{"title":"Blog","lead":"Respuestas claras a lo que nos preguntan en el consultorio, escritas por el equipo."},"readingTime":"{n} min de lectura","byLabel":"Por {name}","empty":"Todavía no hay artículos publicados. Vuelve pronto.","relatedHeading":"Sigue leyendo","allLabel":"Todos los artículos","disclaimer":"Este artículo es informativo y no reemplaza una consulta. Cada boca es distinta: si tienes dudas, agenda una evaluación."}'::jsonb, '{"title":"Blog de salud dental","description":"Artículos claros sobre limpieza, ortodoncia, implantes y cuidado diario, escritos por el equipo de Lumina Dental."}'::jsonb) on conflict (slug) do nothing;
insert into public.pages (slug, title, sections, seo) values ('preguntas-frecuentes', 'Preguntas frecuentes', '{"seo":{"title":"Preguntas frecuentes","description":"Respuestas sobre reservas, precios, medios de pago, tratamientos, urgencias y sedes de Lumina Dental."},"intro":{"title":"Preguntas frecuentes","lead":"Lo que más nos preguntan antes de la primera cita. Si no encuentras tu respuesta, escríbenos."},"searchLabel":"Buscar una pregunta","searchPlaceholder":"Por ejemplo: cuotas, niños, dolor","allLabel":"Todas","resultsCount":"{n} preguntas","noResults":"No encontramos preguntas con “{q}”. Prueba con otra palabra o escríbenos.","categories":{"reservas":"Reservas","precios":"Precios y pagos","tratamientos":"Tratamientos","urgencias":"Urgencias","sedes":"Sedes","general":"General"},"contact":{"heading":"¿No está tu pregunta?","text":"Escríbenos por WhatsApp o por el formulario. Respondemos el mismo día, de lunes a sábado.","link":{"label":"Ir a contacto","href":"/contacto"}}}'::jsonb, '{"title":"Preguntas frecuentes","description":"Respuestas sobre reservas, precios, medios de pago, tratamientos, urgencias y sedes de Lumina Dental."}'::jsonb) on conflict (slug) do nothing;
insert into public.pages (slug, title, sections, seo) values ('urgencias', '¿Tienes una urgencia?', '{"seo":{"title":"Urgencias dentales el mismo día","description":"Dolor fuerte, golpe o pieza rota: reservamos espacios cada día para urgencias en Miraflores y San Isidro. Llámanos o escríbenos."},"intro":{"title":"¿Tienes una urgencia?","lead":"Reservamos espacios cada día para dolor fuerte, golpes y piezas rotas. Llámanos o escríbenos y te decimos a qué hora venir."},"callLabel":"Llamar ahora","whatsappLabel":"Escribir por WhatsApp","whatsappMessage":"Hola, tengo una urgencia dental. ¿Me pueden atender hoy?","steps":{"heading":"Mientras llegas","items":[{"title":"Si se rompió o salió un diente","text":"Guarda el pedazo o el diente en leche o en tu propia saliva. No lo frotes ni lo laves con agua de caño."},{"title":"Si hay dolor","text":"Enjuágate con agua tibia y sal. Un analgésico de venta libre puede ayudar; evita aspirina si hay sangrado."},{"title":"Si hay hinchazón","text":"Aplica frío por fuera de la cara, 15 minutos sí y 15 no. No pongas calor."}]},"warning":{"heading":"Ve a una emergencia hospitalaria si","text":"Estos signos necesitan atención médica inmediata, no solo dental:","items":["Hinchazón que cierra el ojo o baja hacia el cuello","Dificultad para tragar o para respirar","Fiebre alta junto con dolor dental","Un golpe fuerte en la cara o la cabeza"]},"cases":{"heading":"Lo que atendemos el mismo día","items":[{"title":"Dolor fuerte","text":"Diagnóstico con radiografía y alivio en la misma cita."},{"title":"Pieza rota o caída","text":"Reconstrucción temporal o reimplante si llegas a tiempo."},{"title":"Brackets o prótesis sueltas","text":"Ajuste para que puedas comer y hablar con normalidad."},{"title":"Encía inflamada o con pus","text":"Limpieza de la zona y tratamiento para controlar la infección."}]}}'::jsonb, '{"title":"Urgencias dentales el mismo día","description":"Dolor fuerte, golpe o pieza rota: reservamos espacios cada día para urgencias en Miraflores y San Isidro. Llámanos o escríbenos."}'::jsonb) on conflict (slug) do nothing;
insert into public.pages (slug, title, sections, seo) values ('contacto', 'Hablemos', '{"seo":{"title":"Contacto","description":"Llámanos, escríbenos por WhatsApp o déjanos un mensaje. Respondemos el mismo día, de lunes a sábado."},"intro":{"title":"Hablemos","lead":"Respondemos el mismo día, de lunes a sábado. Si es una urgencia, mejor llámanos o escríbenos por WhatsApp."},"channelsHeading":"Escríbenos o llámanos","formHeading":"Déjanos un mensaje","form":{"name":"Nombre","phone":"Teléfono","email":"Correo","subject":"Asunto","message":"Mensaje","optional":"opcional","submit":"Enviar mensaje","sending":"Enviando…","successTitle":"Mensaje recibido","successText":"Gracias, {name}. Te respondemos hoy mismo si escribiste en horario de atención, o el siguiente día hábil.","sendAnother":"Enviar otro mensaje","privacy":"Usamos tus datos solo para responderte.","privacyLink":"Política de privacidad","errors":{"name":"Escribe tu nombre.","contact":"Déjanos un teléfono o un correo para responderte.","email":"Revisa el correo: parece incompleto.","message":"Cuéntanos en qué te ayudamos (al menos 10 caracteres).","rate":"Recibimos varios mensajes seguidos desde tu conexión. Espera unos minutos o escríbenos por WhatsApp.","generic":"No pudimos enviar tu mensaje. Inténtalo otra vez o escríbenos por WhatsApp."}}}'::jsonb, '{"title":"Contacto","description":"Llámanos, escríbenos por WhatsApp o déjanos un mensaje. Respondemos el mismo día, de lunes a sábado."}'::jsonb) on conflict (slug) do nothing;
insert into public.pages (slug, title, sections, seo) values ('reservar', 'Reserva tu cita', '{"seo":{"title":"Reservar cita","description":"Elige tratamiento, sede, especialista, día y hora. Reserva en línea en menos de dos minutos y recibe tu código al instante."},"title":"Reserva tu cita","lead":"Cinco pasos cortos. Solo te mostramos horas libres de verdad.","stepLabel":"Paso {n} de {total}","steps":{"service":"Tratamiento","location":"Sede","dentist":"Especialista","time":"Día y hora","details":"Tus datos"},"stepHeadings":{"service":"¿Qué necesitas?","location":"¿En qué sede?","dentist":"¿Con quién?","time":"Elige día y hora","details":"Tus datos para la cita"},"back":"Atrás","next":"Continuar","change":"Cambiar","anyDentist":{"title":"Cualquier especialista disponible","text":"Te asignamos a quien tenga la hora que elijas."},"noDentists":"Por ahora nadie atiende este tratamiento en esta sede. Elige la otra sede o escríbenos por WhatsApp.","summary":{"heading":"Tu cita","empty":"Elige un tratamiento para empezar.","service":"Tratamiento","location":"Sede","dentist":"Especialista","time":"Día y hora","duration":"Duración","price":"Desde"},"calendar":{"morning":"Mañana","afternoon":"Tarde","evening":"Noche","loading":"Buscando horas libres…","empty":"No hay horas libres en estos días. Prueba con más días, otra sede o escríbenos.","noSlotsDay":"Sin horas","moreDays":"Ver más días","slotsCount":"{n} horas libres","error":"No pudimos cargar las horas libres.","retry":"Intentar de nuevo","selectedTime":"{day} a las {time}"},"form":{"name":"Nombre y apellido","phone":"Teléfono celular","phoneHint":"Te escribimos por WhatsApp solo para confirmar o recordarte la cita.","email":"Correo","emailHint":"Para enviarte el detalle de la cita.","notes":"¿Algo que debamos saber?","notesHint":"Por ejemplo: dolor, miedo al dentista, alguna alergia.","optional":"opcional","consent":"Acepto que usen mis datos para gestionar mi cita, según la","consentLink":"política de privacidad","submit":"Confirmar cita","submitting":"Reservando…","errors":{"name":"Escribe tu nombre y apellido.","phone":"Revisa el teléfono: necesitamos al menos 9 dígitos.","email":"Revisa el correo: parece incompleto.","consent":"Necesitamos tu autorización para guardar tus datos."}},"errors":{"slot_unavailable":"Esa hora se acaba de ocupar. Elige otra: tus datos siguen guardados.","too_soon":"Esa hora ya está muy cerca para reservar en línea. Elige otra o llámanos.","too_far":"Esa fecha está más allá de lo que se puede reservar en línea. Elige una más cercana.","too_many_for_phone":"Ya tienes citas próximas con este teléfono. Para otra, escríbenos por WhatsApp o llámanos.","service_unavailable":"Este tratamiento no se puede reservar en línea por ahora. Escríbenos y te ayudamos.","dentist_unavailable":"Ese especialista ya no tiene esa hora. Elige otra hora o cualquier especialista.","location_unavailable":"Esa sede no atiende a esa hora. Elige otra hora.","invalid_patient":"Revisa tu nombre y tu teléfono.","rate":"Hiciste muchos intentos seguidos desde tu conexión. Espera unos minutos o escríbenos por WhatsApp.","generic":"No pudimos completar la reserva. Inténtalo otra vez o escríbenos por WhatsApp."},"help":{"heading":"¿Prefieres hablar con alguien?","text":"Escríbenos por WhatsApp o llámanos. Respondemos el mismo día."}}'::jsonb, '{"title":"Reservar cita","description":"Elige tratamiento, sede, especialista, día y hora. Reserva en línea en menos de dos minutos y recibe tu código al instante."}'::jsonb) on conflict (slug) do nothing;
insert into public.pages (slug, title, sections, seo) values ('cita', 'Tu cita', '{"seo":{"title":"Tu cita","description":"Ver, cambiar o cancelar tu cita en Lumina Dental."},"bookedTitle":"¡Listo, {name}! Tu cita está reservada","bookedText":"Guarda este enlace: con él puedes ver, cambiar o cancelar tu cita.","title":"Tu cita","codeLabel":"Código de cita","status":{"pending":"Pendiente de confirmar","confirmed":"Confirmada","cancelled":"Cancelada","completed":"Atendida","no_show":"No asistió"},"whenLabel":"Cuándo","serviceLabel":"Tratamiento","dentistLabel":"Especialista","locationLabel":"Dónde","addToCalendar":"Añadir al calendario","googleCalendar":"Google Calendar","downloadIcs":"Apple, Outlook y otros","share":"Compartir por WhatsApp","shareText":"Mi cita en {clinic}: {service}, {when}, sede {location}. Código {code}.","saveLink":"Copiar enlace de mi cita","reschedule":"Cambiar fecha u hora","rescheduleHeading":"Elige la nueva fecha y hora","rescheduleConfirm":"Cambiar a esta hora","rescheduled":"Listo, tu cita cambió de hora.","cancel":"Cancelar cita","cancelHeading":"¿Cancelar tu cita?","cancelText":"La hora quedará libre para otra persona. Si quieres, cuéntanos por qué.","cancelReason":"Motivo","cancelConfirm":"Sí, cancelar","cancelKeep":"No, mantenerla","cancelled":"Tu cita fue cancelada. Cuando quieras, reserva otra.","tooLate":"Faltan menos de {hours} horas para tu cita. Para cambiarla o cancelarla, llámanos o escríbenos por WhatsApp.","notFound":{"title":"No encontramos esta cita","text":"Revisa que el enlace esté completo. Si el problema sigue, escríbenos con tu código de cita."},"calendarTitle":"{service} · {clinic}","calendarDescription":"Código de cita {code}. Para ver, cambiar o cancelar: {link}"}'::jsonb, '{"title":"Tu cita","description":"Ver, cambiar o cancelar tu cita en Lumina Dental."}'::jsonb) on conflict (slug) do nothing;
insert into public.pages (slug, title, sections, seo) values ('privacidad', 'Política de privacidad', '{"seo":{"title":"Política de privacidad","description":"Cómo Lumina Dental trata tus datos personales y de salud, conforme a la Ley N.° 29733."},"title":"Política de privacidad","updated":"Actualizada el 24 de noviembre de 2026","body":"Esta política explica qué datos recogemos, para qué los usamos y cómo puedes ejercer tus derechos, conforme a la Ley N.° 29733, Ley de Protección de Datos Personales, y su reglamento.\n\n## Qué datos recogemos\n\n- **Al reservar:** nombre, teléfono y, si lo das, correo y comentarios sobre tu consulta.\n- **Al escribirnos:** los datos y el mensaje que envías por el formulario, WhatsApp o correo.\n- **En la consulta:** tu historia clínica, que se rige además por la normativa de salud.\n\nNo usamos cookies de publicidad ni vendemos tus datos.\n\n## Para qué los usamos\n\n- Gestionar tus citas y recordarte la fecha.\n- Responder tus mensajes.\n- Llevar tu historia clínica y darte el tratamiento acordado.\n\n## Cuánto tiempo los guardamos\n\nLos datos de reservas y mensajes se conservan mientras seas paciente o hasta que pidas su eliminación. La historia clínica se conserva el tiempo que exige la normativa de salud.\n\n## Tus derechos\n\nPuedes pedir acceso, rectificación, cancelación u oposición al tratamiento de tus datos escribiendo a nuestro correo de contacto. Respondemos en los plazos que establece la ley. Si no estás conforme, puedes acudir a la Autoridad Nacional de Protección de Datos Personales."}'::jsonb, '{"title":"Política de privacidad","description":"Cómo Lumina Dental trata tus datos personales y de salud, conforme a la Ley N.° 29733."}'::jsonb) on conflict (slug) do nothing;
insert into public.pages (slug, title, sections, seo) values ('terminos', 'Términos de uso', '{"seo":{"title":"Términos de uso","description":"Condiciones de uso del sitio web y de las reservas en línea de Lumina Dental."},"title":"Términos de uso","updated":"Actualizados el 24 de noviembre de 2026","body":"Al usar este sitio y reservar en línea aceptas estas condiciones.\n\n## Reservas\n\n- La reserva en línea separa un horario con el especialista elegido. Recibes un código y un enlace para verla, cambiarla o cancelarla.\n- Puedes cambiar o cancelar hasta 24 horas antes. Con menos anticipación, llámanos o escríbenos.\n- Si llegas más de 15 minutos tarde, intentaremos atenderte ese día o te ofreceremos otra hora.\n\n## Precios\n\nLos precios publicados son de referencia y parten de la forma más simple de cada tratamiento. El presupuesto definitivo se entrega por escrito después de la evaluación.\n\n## Contenido del sitio\n\nLos textos del sitio y del blog son informativos y no reemplazan una consulta profesional."}'::jsonb, '{"title":"Términos de uso","description":"Condiciones de uso del sitio web y de las reservas en línea de Lumina Dental."}'::jsonb) on conflict (slug) do nothing;
insert into public.pages (slug, title, sections, seo) values ('aviso-medico', 'Aviso médico', '{"seo":{"title":"Aviso médico","description":"La información de este sitio es orientativa y no reemplaza la evaluación de un profesional de la salud."},"title":"Aviso médico","updated":"Actualizado el 24 de noviembre de 2026","body":"La información de este sitio, incluido el blog y el asistente, es orientativa. No es un diagnóstico ni reemplaza la evaluación de un odontólogo.\n\nCada tratamiento se indica después de examinarte. Los resultados dependen de cada persona y de seguir las indicaciones del especialista.\n\n**Si tienes hinchazón en la cara, fiebre o dificultad para tragar o respirar, acude de inmediato a una emergencia hospitalaria.**"}'::jsonb, '{"title":"Aviso médico","description":"La información de este sitio es orientativa y no reemplaza la evaluación de un profesional de la salud."}'::jsonb) on conflict (slug) do nothing;
insert into public.pages (slug, title, sections, seo) values ('errores', 'errores', '{"notFound":{"title":"No encontramos esta página","text":"Puede que el enlace haya cambiado. Desde aquí puedes volver al inicio o ver los tratamientos.","homeLabel":"Volver al inicio","servicesLabel":"Ver tratamientos"},"error":{"title":"Algo no cargó bien","text":"Fue un problema de nuestra parte. Vuelve a intentarlo; si sigue pasando, llámanos o escríbenos por WhatsApp.","retryLabel":"Intentar de nuevo","homeLabel":"Volver al inicio"}}'::jsonb, '{}'::jsonb) on conflict (slug) do nothing;
insert into public.pages (slug, title, sections, seo) values ('asistente', 'Asistente de Lumina', '{"launcher":{"label":"Pregúntanos","open":"Abrir el asistente","close":"Cerrar el asistente"},"title":"Asistente de Lumina","subtitle":"Horarios, sedes, precios y citas al instante","greeting":"¡Hola! Soy el asistente de Lumina Dental. Pregúntame por horarios, sedes, precios o cómo reservar.","disclaimer":"Doy información general, no diagnósticos. Si tienes dolor fuerte o una urgencia, llámanos.","quickReplies":["¿Cuál es el horario?","¿Dónde están?","¿Cuánto cuesta una limpieza?","Quiero reservar una cita","Tengo una urgencia"],"placeholder":"Escribe tu pregunta","send":"Enviar","typing":"Escribiendo","newReply":"Nueva respuesta del asistente","basicMode":"Por ahora respondo las preguntas más frecuentes. Para algo más específico, te pongo en contacto con el equipo.","errors":{"rate":"Recibimos muchas preguntas seguidas desde tu conexión. Espera unos minutos o escríbenos por WhatsApp.","generic":"No pude responder ahora. Vuelve a intentarlo o escríbenos por WhatsApp.","tooLong":"Tu mensaje es muy largo. Resúmelo en pocas líneas, por favor.","offline":"Parece que no hay conexión a internet. Revisa tu conexión y vuelve a intentarlo."},"retry":"Intentar de nuevo","answers":{"greeting":"¡Hola! Cuéntame qué necesitas: horarios, sedes, precios o reservar una cita.","thanks":"¡Con gusto! Si necesitas algo más, aquí estoy.","hours":"Estos son nuestros horarios:","hoursClosed":"Aviso: {location} estará cerrada {dates} ({reason}).","locations":"Te esperamos en {count} sedes:","priceFrom":"{service}: desde {price}","priceOnEvaluation":"{service}: se cotiza después de una evaluación","priceAsk":"¿De qué tratamiento quieres saber el precio? Estos son algunos:","priceQuestion":"¿Cuánto cuesta {service}?","priceNote":"Son precios de referencia. El monto final se confirma en tu evaluación, sin compromiso.","booking":"Puedes reservar en línea en menos de un minuto: eliges tratamiento, sede, especialista y hora.","bookingService":"Te llevo directo a reservar {service}. Solo falta elegir sede y hora.","emergency":"Si tienes dolor fuerte, un golpe o una pieza rota, llámanos o escríbenos ahora: guardamos espacios cada día para urgencias.","emergencySevere":"Por lo que describes, ve ahora a una emergencia hospitalaria o llama al 106 (SAMU). La hinchazón que cierra el ojo o baja al cuello, la dificultad para tragar o respirar y la fiebre alta necesitan atención médica inmediata.","contact":"Puedes llamarnos al {phone}, escribirnos por WhatsApp al {whatsapp} o enviarnos un correo a {email}.","payments":"Sobre pagos:","medical":"No puedo dar diagnósticos ni indicar medicamentos por chat: eso necesita que un especialista te examine. Si quieres, te ayudo a reservar una evaluación.","outOfScope":"Solo puedo ayudarte con temas de Lumina Dental: tratamientos, precios, horarios, sedes y citas.","fallback":"No tengo una respuesta segura para eso. Una persona del equipo puede ayudarte."},"actions":{"book":"Reservar cita","prices":"Ver precios","locations":"Ver sedes","emergency":"Qué hacer en una urgencia","service":"Ver {service}","human":"Contactar a un asesor(a)","faq":"Ver preguntas frecuentes"},"human":{"heading":"Contactar a un asesor(a)","text":"Escríbenos por WhatsApp o llámanos. Si prefieres, déjanos tu número y te contactamos en horario de atención.","name":"Tu nombre","phone":"Tu teléfono","message":"¿Sobre qué quieres hablar?","optional":"opcional","consent":"Acepto que Lumina Dental use estos datos para contactarme.","consentLink":"Política de privacidad","submit":"Pedir que me llamen","submitting":"Enviando","success":"Listo, {name}. Te llamaremos en horario de atención.","back":"Volver al chat","subject":"Pide una llamada desde el asistente","transcript":"Lo que preguntó en el asistente:","errors":{"name":"Escribe tu nombre.","phone":"Escribe un teléfono válido.","consent":"Necesitamos tu autorización para contactarte.","rate":"Ya recibimos varios pedidos desde tu conexión. Escríbenos por WhatsApp, por favor.","generic":"No se pudo enviar. Escríbenos por WhatsApp o llámanos."}}}'::jsonb, '{}'::jsonb) on conflict (slug) do nothing;
