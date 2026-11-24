/** Fechas locales "YYYY-MM-DD" para mostrar: se formatean en UTC para no correrse de día. */
const at = (date: string) => new Date(`${date}T12:00:00Z`);

export function dayParts(date: string, locale: string) {
  const d = at(date);
  return {
    weekday: new Intl.DateTimeFormat(locale, { weekday: "short", timeZone: "UTC" }).format(d).replace(".", ""),
    day: new Intl.DateTimeFormat(locale, { day: "numeric", timeZone: "UTC" }).format(d),
    month: new Intl.DateTimeFormat(locale, { month: "short", timeZone: "UTC" }).format(d).replace(".", ""),
  };
}

/** "martes 25 de noviembre" */
export function longDay(date: string, locale: string): string {
  return new Intl.DateTimeFormat(locale, { weekday: "long", day: "numeric", month: "long", timeZone: "UTC" }).format(at(date));
}

/** Franja del día por la hora local: mañana (<12), tarde (<18), noche. */
export function partOfDay(time: string): "morning" | "afternoon" | "evening" {
  const h = Number(time.slice(0, 2));
  return h < 12 ? "morning" : h < 18 ? "afternoon" : "evening";
}
