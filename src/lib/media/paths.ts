/** Dirección pública de las imágenes subidas al depósito "media" de Supabase. */
export function storagePrefix(): string {
  return `${(process.env.NEXT_PUBLIC_SUPABASE_URL ?? "").replace(/\/$/, "")}/storage/v1/object/public/media/`;
}

/**
 * Solo se aceptan imágenes propias del sitio (/media/…) o subidas al depósito
 * de la clínica. Ninguna otra dirección (evita imágenes de terceros).
 */
export function isAllowedImagePath(path: string): boolean {
  if (path.includes("..")) return false;
  if (/^\/media\/[\w\-./]+\.(webp|jpe?g|png|avif|svg)$/i.test(path)) return true;
  const prefix = storagePrefix();
  return prefix.length > 40 && path.startsWith(prefix) && /^[\w\-./]+\.(webp|jpe?g|png|avif)$/i.test(path.slice(prefix.length));
}
