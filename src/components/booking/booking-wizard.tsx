"use client";

import { useSearchParams } from "next/navigation";
import { useCallback, useEffect, useMemo, useRef, useState, useTransition } from "react";
import { ArrowLeft, ArrowRight, TriangleAlert } from "lucide-react";
import { Button } from "@/components/ui/button";
import { fill } from "@/lib/content/format";
import { addDays, toLocal } from "@/lib/time/opening";
import { bookAppointment, loadSlots, type BookingErrorCode } from "@/app/(reserva)/reservar/actions";
import { StepDetails, validateDetails, type DetailsErrors, type DetailsValues } from "./step-details";
import { StepTime, type SlotsState } from "./step-time";
import { StepDentist, StepLocation, StepService } from "./steps";
import { Summary } from "./summary";
import { STEP_KEYS, type PickedSlot, type StepKey, type WizardData } from "./types";

const CHUNK_DAYS = 14;
/** Errores que se resuelven eligiendo otra hora: se vuelve al calendario. */
const BACK_TO_TIME: BookingErrorCode[] = ["slot_unavailable", "dentist_unavailable", "location_unavailable", "too_soon", "too_far"];

/**
 * Asistente de reserva en 5 pasos. Lo elegido viaja en la dirección de la
 * página (?servicio=&sede=&dentista=&hora=), así que recargar o compartir el
 * enlace no pierde nada. El servidor recalcula y la base valida al reservar.
 */
export function BookingWizard({ data }: { data: WizardData }) {
  const params = useSearchParams();
  const { content } = data;

  // Estado inicial desde la dirección (enlaces del sitio: ?servicio=, ?sede=, ?dentista=, ?hora=)
  const [initial] = useState(() => {
    const service = data.services.some((s) => s.slug === params.get("servicio")) ? params.get("servicio") : null;
    const location = data.locations.some((l) => l.slug === params.get("sede")) ? params.get("sede") : null;
    const dentistParam = params.get("dentista");
    const dentistOk = data.dentists.some(
      (d) => d.slug === dentistParam && (!service || d.services.includes(service)) && (!location || d.locations.includes(location)),
    );
    const hora = params.get("hora");
    const step = !service ? 0 : !location ? 1 : !dentistOk && !hora && !dentistParam ? 2 : 3;
    return { service, location, dentist: dentistOk ? dentistParam! : "any", hora, step };
  });

  const [step, setStep] = useState(initial.step);
  const [serviceSlug, setServiceSlug] = useState<string | null>(initial.service);
  const [locationSlug, setLocationSlug] = useState<string | null>(initial.location);
  const [dentistSel, setDentistSel] = useState<string>(initial.dentist);
  const [pendingHora, setPendingHora] = useState<string | null>(initial.hora);
  // "Hoy" en la zona de la clínica (el asistente se dibuja en el navegador: no hay desfase con el servidor)
  const [today] = useState<string | null>(() => (typeof window === "undefined" ? null : toLocal(new Date(), data.settings.timezone).date));
  const [slotsData, setSlotsData] = useState<{ key: string; state: SlotsState } | null>(null);
  const [day, setDay] = useState<string | null>(null);
  const [slot, setSlot] = useState<PickedSlot | null>(null);
  const [reloadKey, setReloadKey] = useState(0);
  const [details, setDetails] = useState<DetailsValues>({ name: "", phone: "", email: "", notes: "", consent: false });
  const [errors, setErrors] = useState<DetailsErrors>({});
  const [notice, setNotice] = useState<BookingErrorCode | null>(null);
  const [submitting, startSubmit] = useTransition();

  const headingRef = useRef<HTMLHeadingElement>(null);
  const topRef = useRef<HTMLDivElement>(null);
  const firstRender = useRef(true);

  const service = data.services.find((s) => s.slug === serviceSlug) ?? null;
  const location = data.locations.find((l) => l.slug === locationSlug) ?? null;
  const dentistOptions = useMemo(
    () => data.dentists.filter((d) => serviceSlug && locationSlug && d.services.includes(serviceSlug) && d.locations.includes(locationSlug)),
    [data.dentists, serviceSlug, locationSlug],
  );
  const dentist = dentistSel === "any" ? "any" : (dentistOptions.find((d) => d.slug === dentistSel) ?? "any");
  const dentistSlug = dentist === "any" ? null : dentist.slug;

  const maxDate = today ? addDays(today, data.maxAdvanceDays) : null;

  // Cargar horas libres al llegar al paso 4 o cuando cambia lo elegido
  const slotsKey = `${serviceSlug}|${locationSlug}|${dentistSlug ?? "any"}|${reloadKey}`;
  // Mientras no lleguen las horas de lo elegido ahora, se muestra "cargando"
  const slots: SlotsState = slotsData?.key === slotsKey ? slotsData.state : { status: "loading" };
  const setSlots = (state: SlotsState | ((prev: SlotsState) => SlotsState)) =>
    setSlotsData((prev) => {
      const current: SlotsState = prev?.key === slotsKey ? prev.state : { status: "loading" };
      return { key: slotsKey, state: typeof state === "function" ? state(current) : state };
    });
  useEffect(() => {
    if (step < 3 || !today || !serviceSlug || !locationSlug) return;
    let cancelled = false;
    loadSlots({ service: serviceSlug, location: locationSlug, dentist: dentistSlug, from: today, days: CHUNK_DAYS })
      .then((r) => {
        if (cancelled) return;
        if (!r.ok) {
          setSlots({ status: "error" });
          if (r.error === "rate") setNotice("rate");
          return;
        }
        const last = r.days.at(-1)?.date ?? today;
        setSlots({ status: "ready", days: r.days, canLoadMore: !!maxDate && last < maxDate, loadingMore: false });
        // Hora que venía en el enlace (p. ej. "próxima hora libre" de la portada)
        const fromLink = pendingHora ? r.days.flatMap((d) => d.slots.map((s) => ({ ...s, date: d.date }))).find((s) => s.start === pendingHora) : null;
        if (fromLink) {
          setDay(fromLink.date);
          setSlot(fromLink);
        } else {
          setDay((current) => (current && r.days.some((d) => d.date === current && d.slots.length) ? current : (r.days.find((d) => d.slots.length)?.date ?? null)));
        }
        setPendingHora(null);
      })
      .catch(() => !cancelled && setSlots({ status: "error" }));
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps -- se recarga solo cuando cambia la clave de lo elegido
  }, [slotsKey, step >= 3, today]);

  const loadMore = () => {
    if (slots.status !== "ready" || !serviceSlug || !locationSlug || !today) return;
    const from = addDays(slots.days.at(-1)!.date, 1);
    setSlots({ ...slots, loadingMore: true });
    loadSlots({ service: serviceSlug, location: locationSlug, dentist: dentistSlug, from, days: CHUNK_DAYS }).then((r) => {
      setSlots((prev) => {
        if (prev.status !== "ready") return prev;
        if (!r.ok) return { ...prev, loadingMore: false };
        const days = [...prev.days, ...r.days];
        return { status: "ready", days, canLoadMore: !!maxDate && days.at(-1)!.date < maxDate, loadingMore: false };
      });
    });
  };

  // Lo elegido viaja en la dirección: recargar o compartir no pierde nada
  useEffect(() => {
    const q = new URLSearchParams();
    if (serviceSlug) q.set("servicio", serviceSlug);
    if (locationSlug) q.set("sede", locationSlug);
    if (dentistSlug) q.set("dentista", dentistSlug);
    if (slot) q.set("hora", slot.start);
    const url = `${window.location.pathname}${q.size ? `?${q}` : ""}`;
    window.history.replaceState(window.history.state, "", url);
  }, [serviceSlug, locationSlug, dentistSlug, slot]);

  // Al cambiar de paso: el foco va al título del paso (lectores de pantalla) y se sube al asistente
  useEffect(() => {
    if (firstRender.current) {
      firstRender.current = false;
      return;
    }
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const top = topRef.current;
    if (top && top.getBoundingClientRect().top < 0) top.scrollIntoView({ behavior: reduce ? "auto" : "smooth", block: "start" });
    headingRef.current?.focus({ preventScroll: true });
  }, [step]);

  const key: StepKey = STEP_KEYS[step]!;
  const canContinue =
    (key === "service" && !!service) ||
    (key === "location" && !!location) ||
    (key === "dentist" && dentistOptions.length > 0) ||
    (key === "time" && !!slot) ||
    key === "details";

  const goTo = useCallback((k: StepKey) => {
    setNotice(null);
    setStep(STEP_KEYS.indexOf(k));
  }, []);

  const resetTime = () => {
    setSlot(null);
    setDay(null);
  };

  const submit = () => {
    const e = validateDetails(details);
    setErrors(e);
    if (Object.keys(e).length > 0) {
      requestAnimationFrame(() => document.querySelector<HTMLElement>("[aria-invalid='true']")?.focus());
      return;
    }
    if (!service || !location || !slot) return;
    setNotice(null);
    startSubmit(async () => {
      const r = await bookAppointment({
        service: service.slug,
        location: location.slug,
        dentist: dentistSlug,
        start: slot.start,
        name: details.name,
        phone: details.phone,
        email: details.email,
        notes: details.notes,
        consent: details.consent as true,
      });
      // Si salió bien, el servidor ya llevó a la página de la cita
      if (r && !r.ok) {
        setNotice(r.error);
        if (BACK_TO_TIME.includes(r.error)) {
          resetTime();
          setReloadKey((k) => k + 1);
          setStep(3);
        }
      }
    });
  };

  const next = () => {
    if (key === "details") return submit();
    if (canContinue) {
      setNotice(null);
      setStep((s) => Math.min(s + 1, STEP_KEYS.length - 1));
    }
  };
  const back = () => {
    setNotice(null);
    setStep((s) => Math.max(0, s - 1));
  };

  const total = STEP_KEYS.length;

  return (
    <div ref={topRef} className="page-gutter scroll-mt-4 pb-36 md:pb-(--section)">
      <div className="page-container grid gap-10 lg:grid-cols-12 lg:gap-8">
        {/* min-w-0: la tira de días se desplaza por dentro en vez de ensanchar la columna */}
        <div className="min-w-0 lg:col-span-7">
          {/* Progreso */}
          <div>
            <p className="text-small text-ink-soft">
              {fill(content.stepLabel, { n: step + 1, total })} · <span className="text-ink">{content.steps[key]}</span>
            </p>
            <ol className="mt-3 grid grid-cols-5 gap-1.5" aria-label={fill(content.stepLabel, { n: step + 1, total })}>
              {STEP_KEYS.map((k, i) => (
                <li key={k} aria-current={i === step ? "step" : undefined}>
                  <span className="sr-only">{content.steps[k]}</span>
                  <span
                    aria-hidden
                    className={`block h-1.5 rounded-full transition-colors duration-(--dur-in) ${i <= step ? "bg-brand" : "bg-paper-3"}`}
                  />
                </li>
              ))}
            </ol>
          </div>

          {notice ? (
            <div role="alert" className="mt-8 flex gap-3 rounded-[1rem] bg-[color-mix(in_oklab,var(--danger),var(--paper)_88%)] p-4">
              <TriangleAlert aria-hidden className="mt-0.5 size-5 shrink-0 text-danger" />
              <p>{content.errors[notice]}</p>
            </div>
          ) : null}

          <section key={key} aria-labelledby="paso-titulo" className="mt-8 animate-in fade-in-0 slide-in-from-bottom-2 duration-200 ease-(--ease-out) motion-reduce:slide-in-from-bottom-0">
            <h2 id="paso-titulo" ref={headingRef} tabIndex={-1} className="mb-6 text-[clamp(1.75rem,1.3rem+1.4vw,2.5rem)] leading-tight outline-none">
              {content.stepHeadings[key]}
            </h2>

            {key === "service" ? (
              <StepService
                data={data}
                value={serviceSlug}
                onChange={(v) => {
                  setServiceSlug(v);
                  resetTime();
                }}
              />
            ) : null}
            {key === "location" ? (
              <StepLocation
                data={data}
                value={locationSlug}
                onChange={(v) => {
                  setLocationSlug(v);
                  resetTime();
                }}
              />
            ) : null}
            {key === "dentist" ? (
              <StepDentist
                data={data}
                options={dentistOptions}
                value={dentist === "any" ? "any" : dentist.slug}
                onChange={(v) => {
                  setDentistSel(v);
                  resetTime();
                }}
              />
            ) : null}
            {key === "time" ? (
              <StepTime
                calendar={content.calendar}
                stripLabel={content.steps.time}
                locale={data.settings.locale}
                slots={slots}
                day={day}
                onDay={(d) => setDay(d)}
                picked={slot}
                onPick={setSlot}
                onMore={loadMore}
                onRetry={() => setReloadKey((k) => k + 1)}
              />
            ) : null}
            {key === "details" ? (
              <StepDetails
                data={data}
                values={details}
                errors={errors}
                onChange={(v) => {
                  setDetails((d) => ({ ...d, ...v }));
                  setErrors((e) => {
                    const copy = { ...e };
                    for (const k of Object.keys(v)) delete copy[k as keyof DetailsErrors];
                    return copy;
                  });
                }}
              />
            ) : null}
          </section>

          {/* Acciones: fijas abajo en el teléfono, en línea en pantallas grandes */}
          <div className="fixed inset-x-0 bottom-0 z-30 flex gap-3 bg-paper px-(--gutter) pt-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] shadow-[0_-12px_32px_-16px_rgb(8_18_13/0.3)] md:static md:mt-10 md:bg-transparent md:p-0 md:shadow-none" /* taste-skill-ignore: barra fija que flota sobre el contenido en el teléfono */>
            {step > 0 ? (
              <Button type="button" variant="ghost" size="lg" onClick={back} className="gap-2 px-5">
                <ArrowLeft aria-hidden className="size-4" />
                {content.back}
              </Button>
            ) : null}
            <Button
              type="button"
              size="lg"
              onClick={next}
              disabled={!canContinue || submitting}
              className="flex-1 gap-2 md:flex-none md:px-8"
            >
              {key === "details" ? (submitting ? content.form.submitting : content.form.submit) : content.next}
              {key !== "details" ? <ArrowRight aria-hidden className="size-4" /> : null}
            </Button>
          </div>
        </div>

        <aside className="min-w-0 lg:col-span-4 lg:col-start-9">
          <div className="lg:sticky lg:top-8">
            <Summary
              data={data}
              service={service}
              locationName={location?.name ?? null}
              dentist={step >= 2 && serviceSlug && locationSlug ? dentist : null}
              slot={slot}
              step={step}
              onGo={goTo}
            />
          </div>
        </aside>
      </div>
    </div>
  );
}
