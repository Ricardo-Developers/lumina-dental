import type { NextRequest } from "next/server";
import { getAppointment } from "@/lib/booking/appointment";
import { fill } from "@/lib/content/format";
import { getSitePage } from "@/lib/content/pages";
import { getSiteShell } from "@/lib/content/site";
import { absoluteUrl } from "@/lib/seo";

const icsDate = (iso: string) => iso.replace(/[-:]/g, "").replace(/\.\d{3}/, "");
/** Texto seguro dentro de un archivo .ics (comas, punto y coma y saltos escapados). */
const esc = (s: string) => s.replace(/\\/g, "\\\\").replace(/;/g, "\;").replace(/,/g, "\\,").replace(/\n/g, "\\n");

/** Archivo de calendario (.ics) de la cita, para Apple, Outlook y otros. */
export async function GET(request: NextRequest, { params }: RouteContext<"/reservar/cita/[code]/calendario">) {
  const { code } = await params;
  const token = request.nextUrl.searchParams.get("t");
  const [appt, page, { settings }] = await Promise.all([getAppointment(code, token), getSitePage("cita"), getSiteShell()]);
  if (!appt) return new Response("No encontrado", { status: 404 });

  const link = absoluteUrl(`/reservar/cita/${appt.code}?t=${token}`);
  const ics = [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    `PRODID:-//${settings.name}//Reservas//ES`,
    "CALSCALE:GREGORIAN",
    "METHOD:PUBLISH",
    "BEGIN:VEVENT",
    `UID:${appt.code}@${new URL(absoluteUrl("/")).host}`,
    `DTSTAMP:${icsDate(new Date().toISOString())}`,
    `DTSTART:${icsDate(appt.startsAt)}`,
    `DTEND:${icsDate(appt.endsAt)}`,
    `SUMMARY:${esc(fill(page.calendarTitle, { service: appt.serviceName, clinic: settings.name }))}`,
    `LOCATION:${esc(`${settings.name} ${appt.locationName}, ${appt.locationAddress}`)}`,
    `DESCRIPTION:${esc(fill(page.calendarDescription, { code: appt.code, link }))}`,
    `GEO:${appt.lat};${appt.lng}`,
    "BEGIN:VALARM",
    "TRIGGER:-PT2H",
    "ACTION:DISPLAY",
    `DESCRIPTION:${esc(appt.serviceName)}`,
    "END:VALARM",
    "END:VEVENT",
    "END:VCALENDAR",
  ].join("\r\n");

  return new Response(ics, {
    headers: {
      "Content-Type": "text/calendar; charset=utf-8",
      "Content-Disposition": `attachment; filename="cita-${appt.code}.ics"`,
      "Cache-Control": "private, no-store",
    },
  });
}
