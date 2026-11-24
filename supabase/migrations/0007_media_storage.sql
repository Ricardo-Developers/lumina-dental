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
