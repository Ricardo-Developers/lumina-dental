/**
 * Conversión entre hora local de la clínica y UTC, sin depender de la zona
 * horaria del servidor ni del navegador (solo Intl). Funciona con zonas que
 * cambian de horario (verano/invierno), aunque Lima no lo hace.
 */
import { toLocal } from "@/lib/time/opening";

export { toLocal };

const MINUTE = 60_000;

/** Diferencia en minutos entre la hora local de `timeZone` y UTC en un instante. */
export function offsetMinutes(instant: Date, timeZone: string): number {
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    hourCycle: "h23",
  }).formatToParts(instant);
  const n = (type: Intl.DateTimeFormatPartTypes) => Number(parts.find((p) => p.type === type)?.value ?? 0);
  const asUtc = Date.UTC(n("year"), n("month") - 1, n("day"), n("hour"), n("minute"), n("second"));
  return Math.round((asUtc - instant.getTime()) / MINUTE);
}

/**
 * "2026-12-01" + "09:30" en `timeZone` -> instante UTC.
 * En horas que no existen (salto de horario) avanza a la siguiente válida.
 */
export function zonedToUtc(date: string, time: string, timeZone: string): Date {
  const [y, m, d] = date.split("-").map(Number) as [number, number, number];
  const [hh, mm] = time.split(":").map(Number) as [number, number];
  const naive = Date.UTC(y, m - 1, d, hh, mm);
  // Dos pasadas para cubrir el cambio de horario
  let guess = naive - offsetMinutes(new Date(naive), timeZone) * MINUTE;
  guess = naive - offsetMinutes(new Date(guess), timeZone) * MINUTE;
  return new Date(guess);
}

/** Lista de fechas "YYYY-MM-DD" entre dos fechas (ambas incluidas). */
export function dateRange(from: string, to: string): string[] {
  const out: string[] = [];
  const cur = new Date(`${from}T12:00:00Z`);
  const end = new Date(`${to}T12:00:00Z`);
  while (cur <= end && out.length < 400) {
    out.push(cur.toISOString().slice(0, 10));
    cur.setUTCDate(cur.getUTCDate() + 1);
  }
  return out;
}

/** Día de la semana (0 = domingo) de una fecha "YYYY-MM-DD" (calendario, sin zona). */
export function weekdayOf(date: string): number {
  return new Date(`${date}T12:00:00Z`).getUTCDay();
}
