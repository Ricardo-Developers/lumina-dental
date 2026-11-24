import type { NextRequest } from "next/server";
import { getStaff } from "@/lib/auth/staff";
import { getSiteShell } from "@/lib/content/site";
import { listAppointments, type ApptFilters } from "@/lib/panel/appointments";
import { P } from "@/lib/panel/strings";
import { toLocal } from "@/lib/time/opening";

const isDate = (v: string | null): v is string => !!v && /^\d{4}-\d{2}-\d{2}$/.test(v);
/** Celda CSV segura (comillas) y sin fórmulas: Excel ejecutaría "=…" como fórmula. */
const cell = (v: string) => `"${(/^[=+\-@]/.test(v) ? `'${v}` : v).replace(/"/g, '""')}"`;

/** Citas filtradas en CSV (se abre en Excel o Google Sheets). Solo para el equipo. */
export async function GET(request: NextRequest) {
  const staff = await getStaff();
  if (!staff) return new Response("No autorizado", { status: 401 });
  const sp = request.nextUrl.searchParams;
  const { settings } = await getSiteShell();
  const from = isDate(sp.get("desde")) ? sp.get("desde")! : toLocal(new Date(), settings.timezone).date;
  const to = isDate(sp.get("hasta")) ? sp.get("hasta")! : from;
  const filters: ApptFilters = {
    from,
    to,
    location: sp.get("sede") || undefined,
    dentist: staff.role === "dentist" ? (staff.dentistId ?? undefined) : sp.get("especialista") || undefined,
    status: (sp.get("estado") || undefined) as ApptFilters["status"],
    q: sp.get("q") || undefined,
  };
  const rows = await listAppointments(filters, settings.timezone);
  const header = ["Fecha", "Hora", "Código", "Paciente", "Teléfono", "Tratamiento", "Especialista", "Sede", "Estado", "Origen"];
  const lines = rows.map((r) => {
    const local = toLocal(new Date(r.startsAt), settings.timezone);
    const hh = `${String(Math.floor(local.minutes / 60)).padStart(2, "0")}:${String(local.minutes % 60).padStart(2, "0")}`;
    return [local.date, hh, r.code, r.patient, r.phone, r.service, r.dentist, r.location, P.status[r.status], P.source[r.source as keyof typeof P.source] ?? r.source].map(cell).join(",");
  });
  // BOM inicial: Excel reconoce las tildes (UTF-8)
  const csv = `﻿${[header.map(cell).join(","), ...lines].join("\r\n")}`;
  return new Response(csv, {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="citas-${from}-a-${to}.csv"`,
      "Cache-Control": "private, no-store",
    },
  });
}
