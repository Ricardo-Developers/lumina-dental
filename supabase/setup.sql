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

  insert into public.site_settings (id, data, theme) values (1, '{"name":"Lumina Dental","shortName":"Lumina","tagline":"Odontología precisa, trato humano.","description":"Clínica dental en Miraflores y San Isidro. Diagnóstico digital, especialistas en cada área y citas en línea con disponibilidad real.","locale":"es-PE","currency":"USD","contact":{"phone":"+5115550100","phoneDisplay":"(01) 555 0100","whatsapp":"51955500100","whatsappDisplay":"+51 955 500 100","whatsappMessage":"Hola, Lumina Dental. Quisiera información para agendar una cita.","email":"hola@lumina-dental.example"},"announcement":{"enabled":true,"text":"Nueva sede en San Isidro: la primera evaluación es sin costo hasta el 31 de enero.","href":"/reservar?sede=san-isidro","linkLabel":"Reservar"},"nav":[{"label":"Servicios","href":"/servicios","menu":"services"},{"label":"Equipo","href":"/equipo"},{"label":"Sedes","href":"/sedes"},{"label":"Precios","href":"/precios"},{"label":"Nosotros","href":"/nosotros"},{"label":"Blog","href":"/blog"}],"social":[{"network":"instagram","label":"Instagram","url":"https://instagram.com/"},{"network":"facebook","label":"Facebook","url":"https://facebook.com/"}],"footer":{"signoff":"Te esperamos.","message":"Escríbenos o llámanos: respondemos el mismo día, de lunes a sábado. Si tienes dolor o una urgencia, dilo en tu primer mensaje y te priorizamos.","contactLabels":{"phone":"Llámanos","whatsapp":"Escríbenos por WhatsApp","email":"Correo"},"legalLinks":[{"label":"Privacidad","href":"/privacidad"},{"label":"Términos","href":"/terminos"},{"label":"Aviso médico","href":"/aviso-medico"}],"imprint":"© {year} Lumina Dental · Lima, Perú"},"servicesHelp":{"title":"¿No sabes qué tratamiento necesitas?","text":"Empieza por una evaluación: revisamos tu boca completa y te explicamos opciones y costos por escrito.","link":{"label":"Reservar evaluación","href":"/reservar?servicio=evaluacion"}},"labels":{"book":"Reservar cita","bookShort":"Reservar","call":"Llamar","whatsapp":"WhatsApp","menu":"Menú","closeMenu":"Cerrar menú","services":"Servicios","allServices":"Ver todos los servicios","skipToContent":"Saltar al contenido","openNow":"Abierto ahora","closedNow":"Cerrado ahora","closedToday":"Hoy cerrado","closesAt":"cierra a las {time}","opensAt":"abre a las {time}","opensDayAt":"abre el {day} a las {time}","locationsHeading":"Sedes","contactHeading":"Contacto","servicesHeading":"Servicios","legalHeading":"Legal","directions":"Cómo llegar","primaryNavLabel":"Navegación principal","mobileBarLabel":"Acciones rápidas","dismissAnnouncement":"Ocultar aviso","weekdaysShort":["dom","lun","mar","mié","jue","vie","sáb"],"weekdays":["Domingo","Lunes","Martes","Miércoles","Jueves","Viernes","Sábado"],"closed":"Cerrado","rangeSeparator":"a","nextSlot":"Próxima hora libre","nextSlotNone":"Ver horas disponibles","today":"hoy","tomorrow":"mañana","weekdaysLong":["domingo","lunes","martes","miércoles","jueves","viernes","sábado"]}}'::jsonb, '{}'::jsonb);
  insert into public.booking_settings (id, timezone, slot_step_minutes, min_notice_minutes, max_advance_days, max_future_per_phone, cancel_window_hours, auto_confirm)
    values (1, 'America/Lima', 15, 120, 60, 2, 24, true);
  insert into public.service_categories (slug, name, sort_order) values ('prevencion', 'Prevención', 1);
  insert into public.service_categories (slug, name, sort_order) values ('estetica', 'Estética', 2);
  insert into public.service_categories (slug, name, sort_order) values ('ortodoncia', 'Ortodoncia', 3);
  insert into public.service_categories (slug, name, sort_order) values ('rehabilitacion', 'Rehabilitación', 4);
  insert into public.service_categories (slug, name, sort_order) values ('urgencias', 'Urgencias', 5);
  insert into public.services (slug, category_id, name, summary, duration_minutes, buffer_before_minutes, buffer_after_minutes, price_from, sort_order)
    values ('evaluacion', (select id from public.service_categories where slug = 'prevencion'), 'Evaluación y diagnóstico', 'Examen completo, fotos intraorales y plan de tratamiento por escrito.', 45, 0, 10, 35, 1);
  insert into public.services (slug, category_id, name, summary, duration_minutes, buffer_before_minutes, buffer_after_minutes, price_from, sort_order)
    values ('limpieza-profunda', (select id from public.service_categories where slug = 'prevencion'), 'Limpieza dental profunda', 'Retiro de sarro con ultrasonido y pulido, sin prisas.', 60, 0, 15, 60, 2);
  insert into public.services (slug, category_id, name, summary, duration_minutes, buffer_before_minutes, buffer_after_minutes, price_from, sort_order)
    values ('odontopediatria', (select id from public.service_categories where slug = 'prevencion'), 'Odontopediatría', 'Primeras visitas tranquilas para niños desde los 2 años.', 45, 0, 10, 40, 3);
  insert into public.services (slug, category_id, name, summary, duration_minutes, buffer_before_minutes, buffer_after_minutes, price_from, sort_order)
    values ('blanqueamiento', (select id from public.service_categories where slug = 'estetica'), 'Blanqueamiento', 'Blanqueamiento en consultorio con control de sensibilidad.', 90, 0, 15, 220, 4);
  insert into public.services (slug, category_id, name, summary, duration_minutes, buffer_before_minutes, buffer_after_minutes, price_from, sort_order)
    values ('carillas', (select id from public.service_categories where slug = 'estetica'), 'Carillas de porcelana', 'Diseño de sonrisa digital antes de tocar un diente.', 90, 10, 15, 380, 5);
  insert into public.services (slug, category_id, name, summary, duration_minutes, buffer_before_minutes, buffer_after_minutes, price_from, sort_order)
    values ('brackets', (select id from public.service_categories where slug = 'ortodoncia'), 'Brackets', 'Ortodoncia fija metálica o estética, con controles mensuales.', 60, 0, 15, 1200, 6);
  insert into public.services (slug, category_id, name, summary, duration_minutes, buffer_before_minutes, buffer_after_minutes, price_from, sort_order)
    values ('alineadores', (select id from public.service_categories where slug = 'ortodoncia'), 'Alineadores invisibles', 'Plan 3D que ves antes de empezar, cambios cada dos semanas.', 60, 0, 10, 1900, 7);
  insert into public.services (slug, category_id, name, summary, duration_minutes, buffer_before_minutes, buffer_after_minutes, price_from, sort_order)
    values ('implantes', (select id from public.service_categories where slug = 'rehabilitacion'), 'Implante dental', 'Implante guiado por tomografía, con corona incluida.', 90, 15, 20, 950, 8);
  insert into public.services (slug, category_id, name, summary, duration_minutes, buffer_before_minutes, buffer_after_minutes, price_from, sort_order)
    values ('coronas', (select id from public.service_categories where slug = 'rehabilitacion'), 'Coronas y prótesis', 'Coronas de zirconio fabricadas a medida.', 60, 0, 15, 320, 9);
  insert into public.services (slug, category_id, name, summary, duration_minutes, buffer_before_minutes, buffer_after_minutes, price_from, sort_order)
    values ('endodoncia', (select id from public.service_categories where slug = 'rehabilitacion'), 'Endodoncia', 'Tratamiento de conducto con anestesia y microscopio.', 90, 0, 15, 180, 10);
  insert into public.services (slug, category_id, name, summary, duration_minutes, buffer_before_minutes, buffer_after_minutes, price_from, sort_order)
    values ('periodoncia', (select id from public.service_categories where slug = 'rehabilitacion'), 'Periodoncia', 'Tratamiento de encías que sangran o se retraen.', 60, 0, 15, 90, 11);
  insert into public.services (slug, category_id, name, summary, duration_minutes, buffer_before_minutes, buffer_after_minutes, price_from, sort_order)
    values ('urgencia', (select id from public.service_categories where slug = 'urgencias'), 'Urgencia dental', 'Dolor, golpe o pieza rota: te atendemos el mismo día.', 45, 0, 10, 50, 12);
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
end
$seed$;

-- Páginas: se agregan las que falten, sin tocar las existentes
insert into public.pages (slug, title, sections, seo) values ('inicio', 'Inicio', '{"hero":{"chapters":[{"title":"Odontología precisa, trato humano.","text":"Clínica dental en Miraflores y San Isidro, con un equipo que te explica cada paso antes de empezar.","primary":{"label":"Agenda tu evaluación","href":"/reservar?servicio=evaluacion"},"secondary":{"label":"Ver servicios","href":"/servicios"}},{"title":"Luz natural y tecnología al día.","text":"Consultorios pensados para que estés tranquilo desde que te sientas."},{"title":"Tu próxima cita, en dos minutos.","text":"Elige servicio, dentista y hora. Queda confirmada al instante.","primary":{"label":"Reservar mi cita","href":"/reservar"},"secondary":{"label":"Ver servicios","href":"/servicios"},"showNextSlot":true}],"skipLabel":"Saltar la intro","nextSlotService":"evaluacion","imageAlt":"Consultorio de Lumina Dental: sillón dental junto a una ventana grande con luz de día"},"intro":{"statement":"Primero te escuchamos. Después te mostramos qué pasa en tu boca y cuánto cuesta arreglarlo. Solo entonces empezamos.","text":"Así trabajamos desde la primera cita: sin prisa, con tus radiografías en pantalla y un plan por escrito que entiendes sin ser dentista.","link":{"label":"Conoce cómo trabajamos","href":"/nosotros"},"values":[{"title":"Precios claros","text":"Recibes el presupuesto por escrito antes de cualquier tratamiento."},{"title":"Citas puntuales","text":"Agendamos con margen para atenderte a la hora que reservaste."},{"title":"Un solo equipo","text":"Ortodoncia, implantes y estética coordinados en la misma clínica."}],"image":{"src":"/media/stock/operatory-teal-cabinets.webp","alt":"Consultorio dental con pantalla de radiografías"}},"services":{"heading":"Lo que hacemos, de la limpieza al implante","text":"Doce tratamientos con su duración y su precio de referencia. Elige el tuyo y reserva en línea.","linkLabel":"Ver todos los servicios","durationUnit":"min","hoursUnit":"h","fromLabel":"Desde","featured":[{"slug":"limpieza-profunda","variant":"tint"},{"slug":"odontopediatria","variant":"photo","image":{"src":"/media/site/kid-thumbs-up.webp","alt":"Niño sonriendo con el pulgar arriba en el consultorio"}},{"slug":"implantes","variant":"wide","image":{"src":"/media/stock/implant-anatomy-model.webp","alt":"Maqueta de un implante dental junto a dientes naturales"}}]},"technology":{"heading":"Ves lo mismo que tu dentista","background":{"src":"/media/site/operatory-xray-screen.webp","alt":"Radiografía panorámica en la pantalla del consultorio"},"card":{"title":"Diagnóstico digital","line":"Radiografía panorámica y escáner intraoral 3D","fact":"Tus imágenes en pantalla en segundos, y una copia para ti","image":{"src":"/media/stock/dental-3d-scan.webp","alt":"Modelo 3D de una dentadura en la pantalla del escáner"},"actionLabel":"Reservar evaluación"}},"stats":{"foundedYear":2014,"items":[{"kind":"years","unit":"años","label":"de experiencia clínica","text":"Desde que abrimos la primera consulta en Miraflores."},{"kind":"dentists","unit":"especialistas","label":"en un mismo equipo","text":"Cada caso se revisa entre colegas antes de proponerte un plan."},{"kind":"services","unit":"tratamientos","label":"con precio de referencia","text":"De la limpieza al implante, todos con duración y precio publicados."},{"kind":"locations","unit":"sedes","label":"en Lima","text":"Miraflores y San Isidro, de lunes a sábado."}]},"team":{"heading":"Tres especialistas, un mismo criterio","text":"Cada caso se conversa en equipo. Tú eliges con quién atenderte.","linkLabel":"Conoce al equipo"},"firstVisit":{"heading":"Tu primera visita, sin sorpresas","text":"Esto es lo que pasa desde que cruzas la puerta.","steps":[{"title":"Llegas y te recibimos","text":"Recepción confirma tus datos en un minuto. Si reservaste en línea, ya tenemos todo."},{"title":"Conversamos","text":"Antes de mirar, escuchamos: qué te molesta, qué te preocupa y qué esperas del tratamiento."},{"title":"Revisamos juntos","text":"Examen completo con fotos y radiografía digital. Ves en pantalla lo mismo que tu dentista."},{"title":"Sales con un plan","text":"Opciones, prioridades y costos por escrito. Tú decides cuándo y por dónde empezar."}],"cta":{"label":"Reservar mi primera visita","href":"/reservar?servicio=evaluacion"},"video":{"mp4":"/media/motion/team-at-work.mp4","webm":"/media/motion/team-at-work.webm","poster":"/media/motion/team-at-work-poster.webp","label":"Especialistas de Lumina Dental atendiendo a un paciente"}},"testimonial":{"heading":"Lo que cuentan nuestros pacientes","prevLabel":"Testimonio anterior","nextLabel":"Testimonio siguiente","counter":"{n} de {total}"},"payments":{"heading":"Pagar no debería ser el problema","text":"Aceptamos los medios de pago más usados en Lima y te damos el presupuesto por escrito antes de empezar.","groups":[{"title":"Formas de pago","items":[{"initials":"S/","title":"Efectivo","text":"Soles o dólares, al tipo de cambio del día."},{"initials":"TC","title":"Tarjetas","text":"Débito y crédito, en una sola cuota o en varias."},{"initials":"Y","title":"Yape","text":"Pago al instante desde tu celular."},{"initials":"P","title":"Plin","text":"Desde la app de tu banco."},{"initials":"TR","title":"Transferencia","text":"Bancaria, el mismo día de la cita."}]},{"title":"Convenios","items":[{"initials":"SS","title":"Seguros de salud","text":"Te damos factura e informe para pedir el reembolso."},{"initials":"EM","title":"Empresas","text":"Tarifas especiales para colaboradores de empresas en convenio."}]},{"title":"Financiamiento","items":[{"initials":"0%","title":"Cuotas sin intereses","text":"Ortodoncia e implantes en pagos mensuales durante el tratamiento."}]}]},"pricing":{"heading":"Precios orientativos","note":"Precios desde, en dólares. El presupuesto exacto te lo damos por escrito después de la evaluación, antes de empezar nada.","linkLabel":"Ver todos los precios","image":{"src":"/media/stock/woman-smiling-outdoors.webp","alt":"Mujer sonriendo al aire libre"}},"locations":{"title":"Dos sedes en Lima","text":"Elige la que te quede más cerca. Las dos atienden de lunes a sábado."},"faq":{"heading":"Preguntas que nos hacen todos los días","linkLabel":"Ver todas las preguntas","limit":6},"cta":{"headingStart":"Tu sonrisa merece una","headingEnd":"cita sin apuros","text":"Reserva en línea en menos de dos minutos, sin llamadas. Recibes tu código de cita al instante.","image":{"src":"/media/site/team-treatment-close.webp","alt":"Especialistas de Lumina Dental atendiendo a una paciente"},"primary":{"label":"Reservar mi cita","href":"/reservar"},"whatsappLabel":"Escribir por WhatsApp"}}'::jsonb, '{}'::jsonb) on conflict (slug) do nothing;
