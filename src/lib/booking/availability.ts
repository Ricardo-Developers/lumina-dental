/**
 * MOTOR DE DISPONIBILIDAD
 *
 * Franjas libres = horario del dentista ∩ horario de la sede
 *                  − bloqueos (vacaciones, cierres, feriados)
 *                  − citas activas (con sus colchones)
 *                  y con espacio para la duración completa del servicio.
 *
 * Es una función pura: no lee la base de datos ni el reloj del sistema
 * (recibe `now`), así que se puede probar con cualquier caso. Todo se
 * calcula en la zona horaria de la clínica. La base de datos vuelve a
 * comprobar todo al reservar y la restricción de exclusión impide las
 * dobles reservas aunque dos personas lleguen a la vez.
 */
import { addDays, toMinutes } from "@/lib/time/opening";
import { dateRange, toLocal, weekdayOf, zonedToUtc } from "./zoned-time";

export type TimeWindow = { start: string; end: string }; // "HH:MM" local

export type ScheduleEntry = { locationId: string; weekday: number; start: string; end: string };

export type DentistAvailabilityInput = { id: string; schedules: ScheduleEntry[] };

export type BlockInput = { dentistId: string | null; locationId: string | null; start: Date; end: Date };

/** Rango ocupado de una cita (colchones incluidos), como lo guarda la base. */
export type BusyInput = { dentistId: string; start: Date; end: Date };

export type BookingRules = {
  slotStepMinutes: number;
  minNoticeMinutes: number;
  maxAdvanceDays: number;
};

export type ServiceTiming = {
  durationMinutes: number;
  bufferBeforeMinutes: number;
  bufferAfterMinutes: number;
};

export type AvailabilityInput = {
  timezone: string;
  now: Date;
  rules: BookingRules;
  service: ServiceTiming;
  locationId: string;
  /** Horario de la sede por día de semana (0 = domingo). */
  locationHours: Record<number, TimeWindow[]>;
  /** Dentistas que hacen el servicio (ya filtrados). */
  dentists: DentistAvailabilityInput[];
  blocks: BlockInput[];
  busy: BusyInput[];
  /** Fechas locales "YYYY-MM-DD", ambas incluidas. */
  from: string;
  to: string;
};

export type Slot = {
  /** Instante UTC en ISO. */
  start: string;
  /** Hora local "HH:MM". */
  time: string;
  /** Dentistas libres en esa hora (para "cualquiera disponible"). */
  dentistIds: string[];
};

export type DayAvailability = { date: string; slots: Slot[] };

const MIN = 60_000;

function pad(n: number) {
  return String(n).padStart(2, "0");
}
function hhmm(minutes: number) {
  return `${pad(Math.floor(minutes / 60))}:${pad(minutes % 60)}`;
}

/** Intersección de dos listas de ventanas (en minutos del día). */
function intersect(a: [number, number][], b: [number, number][]): [number, number][] {
  const out: [number, number][] = [];
  for (const [as, ae] of a) {
    for (const [bs, be] of b) {
      const s = Math.max(as, bs);
      const e = Math.min(ae, be);
      if (e > s) out.push([s, e]);
    }
  }
  return out.sort((x, y) => x[0] - y[0]);
}

function overlaps(aStart: number, aEnd: number, bStart: number, bEnd: number) {
  return aStart < bEnd && bStart < aEnd; // rangos semiabiertos [inicio, fin)
}

export function computeAvailability(input: AvailabilityInput): DayAvailability[] {
  const { timezone, now, rules, service, locationId } = input;
  const step = Math.max(5, rules.slotStepMinutes);
  const earliest = now.getTime() + rules.minNoticeMinutes * MIN;
  const duration = service.durationMinutes * MIN;
  const before = service.bufferBeforeMinutes * MIN;
  const after = service.bufferAfterMinutes * MIN;

  // No mirar antes de hoy (hora local de la clínica)
  const today = toLocal(now, timezone).date;
  // "Hasta N días" = hasta el final del día N (hora local), no N×24 h exactas
  const latest = zonedToUtc(addDays(today, rules.maxAdvanceDays + 1), "00:00", timezone).getTime() - 1;
  const from = input.from < today ? today : input.from;

  const days: DayAvailability[] = [];

  for (const date of dateRange(from, input.to)) {
    const weekday = weekdayOf(date);
    const locWindows = (input.locationHours[weekday] ?? []).map(
      (w) => [toMinutes(w.start), toMinutes(w.end)] as [number, number],
    );
    if (locWindows.length === 0) {
      days.push({ date, slots: [] });
      continue;
    }

    const byStart = new Map<number, Set<string>>();

    for (const dentist of input.dentists) {
      const dentistWindows = dentist.schedules
        .filter((s) => s.locationId === locationId && s.weekday === weekday)
        .map((s) => [toMinutes(s.start), toMinutes(s.end)] as [number, number]);
      const windows = intersect(dentistWindows, locWindows);
      if (windows.length === 0) continue;

      const blocks = input.blocks.filter(
        (b) => (b.dentistId === null || b.dentistId === dentist.id) && (b.locationId === null || b.locationId === locationId),
      );
      const busy = input.busy.filter((b) => b.dentistId === dentist.id);

      for (const [ws, we] of windows) {
        // Primera hora alineada al paso (p. ej. cada 15 min desde medianoche)
        for (let m = Math.ceil(ws / step) * step; m + service.durationMinutes <= we; m += step) {
          const start = zonedToUtc(date, hhmm(m), timezone).getTime();
          const end = start + duration;

          if (start < earliest || start > latest) continue;
          if (blocks.some((b) => overlaps(start, end, b.start.getTime(), b.end.getTime()))) continue;
          if (busy.some((b) => overlaps(start - before, end + after, b.start.getTime(), b.end.getTime()))) continue;

          const set = byStart.get(start) ?? new Set<string>();
          set.add(dentist.id);
          byStart.set(start, set);
        }
      }
    }

    const slots = [...byStart.entries()]
      .sort((a, b) => a[0] - b[0])
      .map(([start, ids]) => ({
        start: new Date(start).toISOString(),
        time: hhmm(toLocal(new Date(start), timezone).minutes),
        dentistIds: [...ids].sort(),
      }));

    days.push({ date, slots });
  }

  return days;
}
