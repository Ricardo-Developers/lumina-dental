/** Reemplaza {llaves} en un texto editable: fill("cierra a las {time}", { time: "20:00" }). */
export function fill(template: string, values: Record<string, string | number>): string {
  return template.replace(/\{(\w+)\}/g, (match, key: string) => (key in values ? String(values[key]) : match));
}

/** Enlace de WhatsApp con mensaje precargado. */
export function whatsappHref(number: string, message: string): string {
  return `https://wa.me/${number.replace(/\D/g, "")}?text=${encodeURIComponent(message)}`;
}

/** Enlace tel: limpio. */
export function telHref(phone: string): string {
  return `tel:${phone.replace(/[^\d+]/g, "")}`;
}

/** Ruta de Google Maps a unas coordenadas (no requiere clave). */
export function directionsHref(lat: number, lng: number): string {
  return `https://www.google.com/maps/dir/?api=1&destination=${lat},${lng}`;
}

/** Precio en la moneda del sitio: "USD 35" (sin decimales si son ,00). */
export function formatPrice(amount: number, settings: { locale: string; currency: string }): string {
  return new Intl.NumberFormat(settings.locale, {
    style: "currency",
    currency: settings.currency,
    currencyDisplay: "code",
    maximumFractionDigits: Number.isInteger(amount) ? 0 : 2,
  })
    .format(amount)
    .replace(/[\u00a0\u202f]/g, " "); // espacios duros de Intl -> espacios normales
}

/** Duración legible: 45 → "45 min", 90 → "1 h 30 min", 60 → "1 h". */
export function formatDuration(minutes: number, units: { hoursUnit: string; durationUnit: string }): string {
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  if (h === 0) return `${m} ${units.durationUnit}`;
  return m === 0 ? `${h} ${units.hoursUnit}` : `${h} ${units.hoursUnit} ${m} ${units.durationUnit}`;
}

/** Fecha legible en el idioma y la zona horaria de la clínica: "28 de octubre de 2026". */
export function formatDate(iso: string, settings: { locale: string; timezone: string }): string {
  return new Intl.DateTimeFormat(settings.locale, { day: "numeric", month: "long", year: "numeric", timeZone: settings.timezone }).format(new Date(iso));
}
