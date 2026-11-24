/**
 * Completa un valor leído de la base con los de la semilla: cada clave que
 * falte (por ejemplo, de una versión anterior o de una caché vieja) toma el
 * valor de respaldo. Las listas vacías también se reemplazan.
 */
export function withDefaults<T>(defaults: T, value: unknown): T {
  if (Array.isArray(defaults)) return (Array.isArray(value) && value.length > 0 ? value : defaults) as T;
  if (typeof defaults !== "object" || defaults === null) return (value === undefined || value === null ? defaults : value) as T;
  const v = typeof value === "object" && value !== null && !Array.isArray(value) ? (value as Record<string, unknown>) : {};
  const out: Record<string, unknown> = { ...v };
  for (const [k, d] of Object.entries(defaults)) out[k] = withDefaults(d, v[k]);
  return out as T;
}
