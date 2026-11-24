import "server-only";
import { createHash } from "node:crypto";
import { fill, formatPrice } from "@/lib/content/format";
import { getFaqs, getHomeContent } from "@/lib/content/home";
import { groupHours } from "@/lib/content/hours";
import { getSitePage } from "@/lib/content/pages";
import { getSiteShell } from "@/lib/content/site";
import { addDays, toLocal } from "@/lib/time/opening";
import type { AssistantTexts, Knowledge } from "./types";

/** Días hacia adelante en los que se avisa de un cierre (feriado, vacaciones de sede). */
const CLOSURE_NOTICE_DAYS = 30;

/**
 * Lo que el asistente sabe de la clínica, armado con las mismas lecturas en
 * caché que usa el sitio: un cambio guardado en el panel llega también aquí.
 */
export async function getKnowledge(texts: AssistantTexts): Promise<Knowledge> {
  const [shell, faqs, home, urgencias] = await Promise.all([getSiteShell(), getFaqs(), getHomeContent(), getSitePage("urgencias")]);
  const { settings } = shell;
  const categories = new Map(shell.categories.map((c) => [c.slug, c.name]));
  const today = toLocal(new Date(), settings.timezone).date;
  const horizon = addDays(today, CLOSURE_NOTICE_DAYS);
  const day = new Intl.DateTimeFormat(settings.locale, { day: "numeric", month: "long", timeZone: "UTC" });
  const sep = ` ${settings.labels.rangeSeparator} `;
  const dateText = (from: string, to: string) =>
    from === to ? day.format(new Date(`${from}T12:00:00Z`)) : `${day.format(new Date(`${from}T12:00:00Z`))}${sep}${day.format(new Date(`${to}T12:00:00Z`))}`;

  const kb: Omit<Knowledge, "version"> = {
    clinic: { name: settings.name, locale: settings.locale, currency: settings.currency, timezone: settings.timezone },
    contact: settings.contact,
    services: [...shell.services]
      .sort((a, b) => a.order - b.order)
      .map((s) => ({
        slug: s.slug,
        name: s.name,
        summary: s.summary,
        category: categories.get(s.categorySlug) ?? "",
        durationMinutes: s.durationMinutes,
        priceFrom: s.priceFrom,
        priceLabel: s.priceFrom === null ? null : formatPrice(s.priceFrom, settings),
      })),
    locations: [...shell.locations]
      .sort((a, b) => a.order - b.order)
      .map((l) => ({
        slug: l.slug,
        name: l.name,
        district: l.district,
        address: l.address,
        reference: l.reference,
        phoneDisplay: l.phoneDisplay,
        hours: groupHours(l.hours, settings.labels).map((r) => `${r.days}: ${r.closed ? settings.labels.closed : r.ranges.join(", ")}`),
        closures: l.closures
          .filter((c) => c.to >= today && c.from <= horizon)
          .map((c) => fill(texts.answers.hoursClosed, { location: l.name, dates: dateText(c.from, c.to), reason: c.reason })),
      })),
    faqs: faqs.map((f) => ({ question: f.question, answer: f.answer })),
    payments: home.payments.groups.flatMap((g) => g.items.map((i) => ({ title: i.title, text: i.text }))),
    emergency: { steps: urgencias.steps.items, warning: urgencias.warning.items },
  };

  const version = createHash("sha1").update(JSON.stringify(kb)).digest("hex").slice(0, 12);
  return { ...kb, version };
}
