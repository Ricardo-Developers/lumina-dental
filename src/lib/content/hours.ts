import { toMinutes } from "@/lib/time/opening";
import type { UiLabels, Weekday, WeeklyHours } from "./types";

export type HoursRow = { days: string; ranges: string[]; closed: boolean };

const WEEK: Weekday[] = [1, 2, 3, 4, 5, 6, 0];

/**
 * Horario agrupado por días seguidos con las mismas franjas:
 * "Lunes a viernes · 09:00 a 13:00, 15:00 a 20:00". Con `includeClosed`, los
 * días sin atención aparecen como "Cerrado"; sin él, se omiten.
 */
export function groupHours(
  hours: WeeklyHours,
  labels: Pick<UiLabels, "weekdays" | "weekdaysShort" | "rangeSeparator">,
  { short = false, includeClosed = true }: { short?: boolean; includeClosed?: boolean } = {},
): HoursRow[] {
  const names = short ? labels.weekdaysShort : labels.weekdays;
  const sep = ` ${labels.rangeSeparator} `;
  const ranges = (d: Weekday) =>
    [...hours[d]].sort((a, b) => toMinutes(a.start) - toMinutes(b.start)).map((r) => `${r.start}${sep}${r.end}`);
  const rows: HoursRow[] = [];
  for (let i = 0; i < WEEK.length; ) {
    const start = WEEK[i]!;
    const value = ranges(start);
    let j = i;
    while (j + 1 < WEEK.length && ranges(WEEK[j + 1]!).join() === value.join()) j++;
    const end = WEEK[j]!;
    if (value.length > 0 || includeClosed) {
      rows.push({
        days: start === end ? names[start] : `${names[start]}${sep}${short ? names[end] : names[end].toLocaleLowerCase("es")}`,
        ranges: value,
        closed: value.length === 0,
      });
    }
    i = j + 1;
  }
  return rows;
}

/** Convierte bloques sueltos (horario de un dentista en una sede) en semana. */
export function toWeeklyHours(blocks: { weekday: Weekday; start: string; end: string }[]): WeeklyHours {
  const week: WeeklyHours = { 0: [], 1: [], 2: [], 3: [], 4: [], 5: [], 6: [] };
  for (const b of blocks) week[b.weekday].push({ start: b.start, end: b.end });
  return week;
}
