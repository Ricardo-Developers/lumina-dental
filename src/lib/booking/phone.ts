/**
 * Teléfono solo con dígitos y código de país, igual que public.normalize_phone
 * en la base: un celular peruano de 9 dígitos (9…) o un fijo de Lima de 8 (1…)
 * reciben el 51 delante. Es la forma de reconocer al mismo paciente.
 */
export function normalizePhone(phone: string): string {
  const d = phone.replace(/\D/g, "");
  if (d.length === 9 && d.startsWith("9")) return `51${d}`;
  if (d.length === 8 && d.startsWith("1")) return `51${d}`;
  return d;
}
