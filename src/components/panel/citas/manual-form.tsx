"use client";

import Link from "next/link";
import { useEffect, useState, useTransition } from "react";
import { MessageCircle, Search } from "lucide-react";
import { Button } from "@/components/ui/button";
import { zonedToUtc } from "@/lib/booking/zoned-time";
import { fill, whatsappHref } from "@/lib/content/format";
import { P } from "@/lib/panel/strings";
import { createManualAppointment, freeTimes, searchPatients } from "@/app/(panel)/panel/(app)/citas/actions";

type Opt = { id: string; slug: string; name: string };
type Patient = { id: string; name: string; phone: string; email: string | null };

const field = "mt-1.5 h-11 w-full rounded-[0.75rem] bg-paper px-3 outline-none focus-visible:ring-2 focus-visible:ring-brand";
const label = "block text-small font-medium";

/** Cita creada por el equipo. Muestra las horas libres del día y permite escribir otra a mano. */
export function ManualAppointmentForm(p: {
  services: Opt[];
  locations: Opt[];
  dentists: Opt[];
  today: string;
  timezone: string;
  clinic: string;
  siteUrl: string;
  bookingErrors: Record<string, string>;
}) {
  const [q, setQ] = useState("");
  const [results, setResults] = useState<Patient[]>([]);
  const [patient, setPatient] = useState<Patient | null>(null);
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");
  const [service, setService] = useState(p.services[0]?.id ?? "");
  const [location, setLocation] = useState(p.locations[0]?.id ?? "");
  const [dentist, setDentist] = useState("");
  const [date, setDate] = useState(p.today);
  const [times, setTimes] = useState<{ start: string; time: string }[] | null>(null);
  const [time, setTime] = useState("");
  const [source, setSource] = useState<"phone" | "admin">("phone");
  const [notes, setNotes] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState<{ id: string; code: string; link: string; first: string; phone: string } | null>(null);
  const [pending, start] = useTransition();

  // Buscar pacientes mientras se escribe (espera a que dejes de escribir)
  useEffect(() => {
    if (q.trim().length < 2) return;
    const t = window.setTimeout(() => searchPatients(q).then(setResults), 300);
    return () => window.clearTimeout(t);
  }, [q]);

  // Horas libres del día elegido
  const slugOf = (list: Opt[], id: string) => list.find((x) => x.id === id)?.slug ?? null;
  useEffect(() => {
    const s = slugOf(p.services, service);
    const l = slugOf(p.locations, location);
    if (!s || !l || !date) return;
    let cancelled = false;
    freeTimes({ service: s, location: l, dentist: dentist ? slugOf(p.dentists, dentist) : null, date }).then((r) => !cancelled && setTimes(r));
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps -- las listas no cambian
  }, [service, location, dentist, date]);

  const submit = () => {
    setError(null);
    const pName = patient?.name ?? name;
    const pPhone = patient?.phone ?? phone;
    if (pName.trim().length < 3 || pPhone.replace(/\D/g, "").length < 7) return setError(P.appts.form.errors.patient);
    if (!/^\d{2}:\d{2}$/.test(time)) return setError(P.appts.form.errors.time);
    start(async () => {
      const r = await createManualAppointment({
        patientId: patient?.id ?? null,
        name: pName,
        phone: pPhone,
        email: patient?.email ?? email,
        service,
        location,
        dentist: dentist || null,
        start: zonedToUtc(date, time, p.timezone).toISOString(),
        source,
        notes,
      });
      if (r.ok) setDone({ id: r.id, code: r.code, link: `${p.siteUrl}/reservar/cita/${r.code}?t=${r.token}`, first: pName.split(" ")[0] ?? pName, phone: pPhone });
      else setError(p.bookingErrors[r.error] ?? P.common.error);
    });
  };

  if (done) {
    return (
      <div role="status" className="rounded-[1.25rem] bg-paper-2 p-6">
        <p className="font-display text-[1.75rem] leading-tight">{fill(P.appts.form.created, { code: done.code })}</p>
        <div className="mt-5 flex flex-wrap gap-2">
          <Button asChild className="gap-2 px-5">
            <a href={whatsappHref(done.phone, fill(P.appts.detail.linkMessage, { name: done.first, clinic: p.clinic, code: done.code, link: done.link }))} target="_blank" rel="noopener noreferrer">
              <MessageCircle aria-hidden className="size-4" />
              {P.appts.detail.sendWhatsapp}
            </a>
          </Button>
          <Button asChild variant="light" className="px-5">
            <Link href={`/panel/citas/${done.id}`}>{P.common.edit}</Link>
          </Button>
          <Button asChild variant="ghost" className="px-5">
            <Link href="/panel/citas">{P.appts.detail.back}</Link>
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div className="grid gap-6 xl:grid-cols-2 xl:items-start">
      <section className="space-y-4 rounded-[1.25rem] bg-paper-2 p-5">
        <h2 className="text-[1.25rem]">{P.appts.form.patient}</h2>
        {patient ? (
          <div className="flex items-center justify-between gap-3 rounded-[0.875rem] bg-paper p-4">
            <div>
              <p className="font-medium">{patient.name}</p>
              <p className="tabular text-small text-ink-soft">{patient.phone}</p>
            </div>
            <Button type="button" variant="ghost" onClick={() => setPatient(null)} className="px-4">
              {P.common.remove}
            </Button>
          </div>
        ) : (
          <>
            <label className="relative block">
              <span className="sr-only">{P.appts.form.findPatient}</span>
              <Search aria-hidden className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-ink-soft" />
              <input type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder={P.appts.form.findPatient} className={`${field} mt-0 pl-9`} />
            </label>
            {q.trim().length >= 2 && results.length > 0 ? (
              <ul className="space-y-1">
                {results.map((r) => (
                  <li key={r.id}>
                    <button type="button" onClick={() => setPatient(r)} className="flex min-h-11 w-full items-center justify-between rounded-[0.75rem] bg-paper px-3 text-left hover:bg-paper-3">
                      <span className="font-medium">{r.name}</span>
                      <span className="tabular text-small text-ink-soft">{r.phone}</span>
                    </button>
                  </li>
                ))}
              </ul>
            ) : null}
            <p className="pt-2 text-small font-medium text-ink-soft">{P.appts.form.newPatient}</p>
            <label className={label}>
              {P.appts.form.name}
              <input value={name} onChange={(e) => setName(e.target.value)} autoComplete="off" className={field} />
            </label>
            <div className="grid gap-3 sm:grid-cols-2">
              <label className={label}>
                {P.appts.form.phone}
                <input type="tel" inputMode="tel" value={phone} onChange={(e) => setPhone(e.target.value)} autoComplete="off" className={field} />
              </label>
              <label className={label}>
                {P.appts.form.email} <span className="font-normal text-ink-soft">({P.common.optional})</span>
                <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="off" className={field} />
              </label>
            </div>
          </>
        )}
      </section>

      <section className="space-y-4 rounded-[1.25rem] bg-paper-2 p-5">
        <div className="grid gap-3 sm:grid-cols-3">
          <label className={label}>
            {P.appts.form.service}
            <select value={service} onChange={(e) => (setService(e.target.value), setTime(""))} className={field}>
              {p.services.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name}
                </option>
              ))}
            </select>
          </label>
          <label className={label}>
            {P.appts.form.location}
            <select value={location} onChange={(e) => (setLocation(e.target.value), setTime(""))} className={field}>
              {p.locations.map((l) => (
                <option key={l.id} value={l.id}>
                  {l.name}
                </option>
              ))}
            </select>
          </label>
          <label className={label}>
            {P.appts.form.dentist}
            <select value={dentist} onChange={(e) => (setDentist(e.target.value), setTime(""))} className={field}>
              <option value="">{P.appts.form.anyDentist}</option>
              {p.dentists.map((d) => (
                <option key={d.id} value={d.id}>
                  {d.name}
                </option>
              ))}
            </select>
          </label>
        </div>
        <label className={label}>
          {P.appts.form.date}
          <input type="date" value={date} onChange={(e) => (setDate(e.target.value), setTime(""))} className={`${field} sm:max-w-xs`} />
        </label>
        <fieldset>
          <legend className={label}>{P.appts.form.freeTimes}</legend>
          {times === null ? (
            <p className="mt-2 text-small text-ink-soft">{P.common.loading}</p>
          ) : times.length === 0 ? (
            <p className="mt-2 text-small text-ink-soft">{P.appts.form.noFree}</p>
          ) : (
            <div className="mt-2 flex flex-wrap gap-1.5">
              {times.map((t) => (
                <button key={t.start} type="button" aria-pressed={time === t.time} onClick={() => setTime(t.time)} className={`tabular h-10 rounded-full px-3.5 text-small transition-colors duration-(--dur-tap) ${time === t.time ? "bg-brand text-brand-ink" : "bg-paper hover:bg-paper-3"}`}>
                  {t.time}
                </button>
              ))}
            </div>
          )}
        </fieldset>
        <label className={label}>
          {P.appts.form.manualTime}
          <input type="time" step={900} value={time} onChange={(e) => setTime(e.target.value)} className={`${field} sm:max-w-[10rem]`} />
        </label>
        <fieldset>
          <legend className={label}>{P.appts.form.source}</legend>
          <div className="mt-2 flex gap-2">
            {(["phone", "admin"] as const).map((s) => (
              <label key={s} className={`inline-flex min-h-10 cursor-pointer items-center rounded-full px-4 text-small has-focus-visible:ring-2 has-focus-visible:ring-brand ${source === s ? "bg-brand text-brand-ink" : "bg-paper"}`}>
                <input type="radio" name="origen" checked={source === s} onChange={() => setSource(s)} className="sr-only" />
                {P.source[s]}
              </label>
            ))}
          </div>
        </fieldset>
        <label className={label}>
          {P.appts.form.notes} <span className="font-normal text-ink-soft">({P.common.optional})</span>
          <textarea value={notes} onChange={(e) => setNotes(e.target.value)} rows={2} className="mt-1.5 w-full rounded-[0.75rem] bg-paper px-3 py-2 outline-none focus-visible:ring-2 focus-visible:ring-brand" />
        </label>
        {error ? (
          <p role="alert" className="rounded-[0.75rem] bg-[color-mix(in_oklab,var(--danger),var(--paper)_86%)] px-3 py-2 text-small">
            {error}
          </p>
        ) : null}
        <Button type="button" size="lg" disabled={pending} onClick={submit} className="w-full sm:w-auto sm:px-8">
          {pending ? P.common.saving : P.appts.form.submit}
        </Button>
      </section>
    </div>
  );
}
