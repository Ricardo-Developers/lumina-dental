/**
 * Pruebas del motor de disponibilidad con casos reales de una clínica.
 * Fecha base: lunes 7 de diciembre de 2026 (Lima, UTC−5, sin horario de verano).
 */
import { afterEach, describe, expect, it } from "vitest";
import { computeAvailability, type AvailabilityInput } from "@/lib/booking/availability";
import { zonedToUtc } from "@/lib/booking/zoned-time";
import { getOpeningStatus } from "@/lib/time/opening";

const LIMA = "America/Lima";
const MIRAFLORES = "loc-miraflores";
const ANA = "dentist-ana";
const LUIS = "dentist-luis";

const weekdays = [1, 2, 3, 4, 5];
const split = (locationId: string) =>
  weekdays.flatMap((weekday) => [
    { locationId, weekday, start: "09:00", end: "13:00" },
    { locationId, weekday, start: "15:00", end: "20:00" },
  ]);
const fullDay = (locationId: string) => weekdays.map((weekday) => ({ locationId, weekday, start: "08:00", end: "19:00" }));

function base(overrides: Partial<AvailabilityInput> = {}): AvailabilityInput {
  return {
    timezone: LIMA,
    now: new Date("2026-12-01T12:00:00Z"), // martes 1 dic, 07:00 en Lima
    rules: { slotStepMinutes: 15, minNoticeMinutes: 120, maxAdvanceDays: 60 },
    service: { durationMinutes: 60, bufferBeforeMinutes: 0, bufferAfterMinutes: 0 },
    locationId: MIRAFLORES,
    locationHours: Object.fromEntries(weekdays.map((d) => [d, [{ start: "08:00", end: "20:00" }]])),
    dentists: [{ id: ANA, schedules: split(MIRAFLORES) }],
    blocks: [],
    busy: [],
    from: "2026-12-07",
    to: "2026-12-07",
    ...overrides,
  };
}

const times = (input: AvailabilityInput, date = "2026-12-07") =>
  computeAvailability(input).find((d) => d.date === date)?.slots.map((s) => s.time) ?? [];

describe("turno partido", () => {
  it("no ofrece horas en la pausa de mediodía y respeta la duración completa", () => {
    const t = times(base());
    expect(t[0]).toBe("09:00");
    expect(t).toContain("12:00"); // 12:00–13:00 cabe justo
    expect(t).not.toContain("12:15"); // terminaría 13:15, en la pausa
    expect(t).not.toContain("13:00");
    expect(t).not.toContain("14:45");
    expect(t).toContain("15:00");
    expect(t.at(-1)).toBe("19:00"); // 19:00–20:00 es la última
    expect(t).toHaveLength(13 + 17); // mañana 09:00..12:00 y tarde 15:00..19:00 cada 15 min
  });

  it("un servicio de 90 minutos no se ofrece si no cabe antes de la pausa", () => {
    const t = times(base({ service: { durationMinutes: 90, bufferBeforeMinutes: 0, bufferAfterMinutes: 0 } }));
    expect(t).toContain("11:30");
    expect(t).not.toContain("11:45");
    expect(t.at(-1)).toBe("18:30");
  });
});

describe("horario de la sede", () => {
  it("si la sede abre más tarde que el dentista, manda la sede", () => {
    const t = times(base({ locationHours: { 1: [{ start: "10:00", end: "18:00" }] } }));
    expect(t[0]).toBe("10:00");
    expect(t.at(-1)).toBe("17:00");
  });

  it("un día sin horario de sede no tiene franjas", () => {
    const sunday = computeAvailability(base({ from: "2026-12-06", to: "2026-12-06" }));
    expect(sunday[0]?.slots).toEqual([]);
  });
});

describe("vacaciones, cierres y feriados", () => {
  it("las vacaciones de un dentista quitan solo sus horas", () => {
    const input = base({
      dentists: [
        { id: ANA, schedules: split(MIRAFLORES) },
        { id: LUIS, schedules: fullDay(MIRAFLORES) },
      ],
      blocks: [
        { dentistId: ANA, locationId: null, start: new Date("2026-12-07T05:00:00Z"), end: new Date("2026-12-12T05:00:00Z") },
      ],
    });
    const slots = computeAvailability(input)[0]!.slots;
    expect(slots.length).toBeGreaterThan(0);
    expect(slots.every((s) => s.dentistIds.length === 1 && s.dentistIds[0] === LUIS)).toBe(true);
  });

  it("un feriado de toda la clínica deja el día vacío", () => {
    const input = base({
      blocks: [{ dentistId: null, locationId: null, start: zonedToUtc("2026-12-08", "00:00", LIMA), end: zonedToUtc("2026-12-09", "00:00", LIMA) }],
      from: "2026-12-07",
      to: "2026-12-09",
    });
    const days = computeAvailability(input);
    expect(days.find((d) => d.date === "2026-12-07")!.slots.length).toBeGreaterThan(0);
    expect(days.find((d) => d.date === "2026-12-08")!.slots).toEqual([]);
    expect(days.find((d) => d.date === "2026-12-09")!.slots.length).toBeGreaterThan(0);
  });

  it("un cierre de otra sede no afecta a esta", () => {
    const input = base({
      blocks: [{ dentistId: null, locationId: "otra-sede", start: zonedToUtc("2026-12-07", "00:00", LIMA), end: zonedToUtc("2026-12-08", "00:00", LIMA) }],
    });
    expect(times(input).length).toBe(30);
  });

  it("un bloqueo de dos horas solo quita las horas que se cruzan", () => {
    const input = base({
      blocks: [{ dentistId: ANA, locationId: MIRAFLORES, start: zonedToUtc("2026-12-07", "10:00", LIMA), end: zonedToUtc("2026-12-07", "11:00", LIMA) }],
    });
    const t = times(input);
    expect(t).toContain("09:00"); // 09:00–10:00 termina justo cuando empieza el bloqueo
    expect(t).not.toContain("09:15");
    expect(t).not.toContain("10:30");
    expect(t).toContain("11:00");
  });
});

describe("citas existentes y colchones", () => {
  const busyAt = (from: string, to: string) => [
    { dentistId: ANA, start: zonedToUtc("2026-12-07", from, LIMA), end: zonedToUtc("2026-12-07", to, LIMA) },
  ];

  it("una cita ocupa su rango y deja libres los bordes exactos", () => {
    const t = times(base({ busy: busyAt("10:00", "11:00") }));
    expect(t).toContain("09:00");
    expect(t).not.toContain("09:15");
    expect(t).not.toContain("10:00");
    expect(t).toContain("11:00");
  });

  it("el colchón posterior del servicio nuevo evita pegar citas", () => {
    const service = { durationMinutes: 60, bufferBeforeMinutes: 0, bufferAfterMinutes: 15 };
    const t = times(base({ service, busy: busyAt("10:00", "11:00") }));
    expect(t).not.toContain("09:00"); // 09:00–10:00 + 15 min de limpieza se cruza con la cita de las 10:00
    expect(t).toContain("11:00"); // empieza justo cuando termina la otra cita
  });

  it("el colchón previo también cuenta", () => {
    const service = { durationMinutes: 30, bufferBeforeMinutes: 10, bufferAfterMinutes: 0 };
    const t = times(base({ service, busy: busyAt("10:00", "11:00") }));
    expect(t).not.toContain("11:00"); // necesita 10:50–11:00 libre
    expect(t).toContain("11:15");
  });

  it("'cualquiera disponible' junta a los dentistas libres en cada hora", () => {
    const input = base({
      dentists: [
        { id: ANA, schedules: split(MIRAFLORES) },
        { id: LUIS, schedules: fullDay(MIRAFLORES) },
      ],
      busy: busyAt("10:00", "11:00"),
    });
    const slots = computeAvailability(input)[0]!.slots;
    expect(slots.find((s) => s.time === "10:00")!.dentistIds).toEqual([LUIS]);
    expect(slots.find((s) => s.time === "09:00")!.dentistIds).toEqual([ANA, LUIS]);
    expect(slots.find((s) => s.time === "08:00")!.dentistIds).toEqual([LUIS]);
  });
});

describe("reglas de reserva", () => {
  it("respeta el aviso mínimo", () => {
    // Lunes 7 dic, 10:05 en Lima; aviso mínimo 2 h -> nada antes de 12:05.
    // Con Luis (jornada continua) la primera hora es 12:15.
    const t = times(base({ now: zonedToUtc("2026-12-07", "10:05", LIMA), dentists: [{ id: LUIS, schedules: fullDay(MIRAFLORES) }] }));
    expect(t[0]).toBe("12:15");
  });

  it("aviso mínimo + turno partido: la primera hora puede saltar a la tarde", () => {
    // A las 12:15 una cita de 60 min terminaría en la pausa de Ana (13:00–15:00)
    const t = times(base({ now: zonedToUtc("2026-12-07", "10:05", LIMA) }));
    expect(t[0]).toBe("15:00");
  });

  it("no ofrece fechas más allá de la anticipación máxima", () => {
    const input = base({ rules: { slotStepMinutes: 15, minNoticeMinutes: 0, maxAdvanceDays: 3 }, from: "2026-12-01", to: "2026-12-10" });
    const days = computeAvailability(input).filter((d) => d.slots.length > 0).map((d) => d.date);
    expect(days).toEqual(["2026-12-01", "2026-12-02", "2026-12-03", "2026-12-04"]);
  });

  it("no ofrece días pasados", () => {
    const days = computeAvailability(base({ from: "2026-11-20", to: "2026-12-01" }));
    expect(days[0]!.date).toBe("2026-12-01");
  });

  it("el paso de las franjas es configurable", () => {
    const t = times(base({ rules: { slotStepMinutes: 30, minNoticeMinutes: 0, maxAdvanceDays: 60 } }));
    expect(t.slice(0, 3)).toEqual(["09:00", "09:30", "10:00"]);
  });
});

describe("zonas horarias", () => {
  const originalTz = process.env.TZ;
  afterEach(() => {
    process.env.TZ = originalTz;
  });

  it("las 09:00 de Lima son las 14:00 UTC", () => {
    const slots = computeAvailability(base())[0]!.slots;
    expect(slots[0]!.start).toBe("2026-12-07T14:00:00.000Z");
  });

  it("el resultado no cambia aunque el servidor esté en otra zona horaria", () => {
    const lima = JSON.stringify(computeAvailability(base()));
    for (const tz of ["Asia/Tokyo", "Europe/Madrid", "America/Los_Angeles", "UTC"]) {
      process.env.TZ = tz;
      expect(JSON.stringify(computeAvailability(base()))).toBe(lima);
    }
  });

  it("maneja zonas con cambio de horario (Santiago de Chile)", () => {
    // 6 sep 2026: Chile adelanta el reloj; 09:00 local ya es UTC−3
    expect(zonedToUtc("2026-09-07", "09:00", "America/Santiago").toISOString()).toBe("2026-09-07T12:00:00.000Z");
    expect(zonedToUtc("2026-07-07", "09:00", "America/Santiago").toISOString()).toBe("2026-07-07T13:00:00.000Z");
  });

  it("una cita a las 23:30 UTC del domingo cae el domingo en Lima, no el lunes", () => {
    const status = getOpeningStatus(
      { 0: [], 1: [{ start: "09:00", end: "18:00" }], 2: [], 3: [], 4: [], 5: [], 6: [] },
      [],
      LIMA,
      new Date("2026-12-07T03:30:00Z"), // domingo 6 dic, 22:30 en Lima
    );
    expect(status).toEqual({ state: "closed", opensAt: "09:00", opensWeekday: 1, opensToday: false });
  });
});

import { normalizePhone } from "@/lib/booking/phone";

describe("normalizePhone (igual que la base)", () => {
  it("agrega 51 a celulares y fijos de Lima", () => {
    expect(normalizePhone("999 888 777")).toBe("51999888777");
    expect(normalizePhone("(01) 555 0100".replace("(01) ", "1"))).toBe("5115550100");
    expect(normalizePhone("+51 900 000 101")).toBe("51900000101");
    expect(normalizePhone("+1 (415) 555-0100")).toBe("14155550100");
  });
});
