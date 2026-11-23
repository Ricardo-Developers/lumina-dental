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
