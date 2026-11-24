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

