"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { ImageSelect, inputClass, ListEditor, NumberInput, Repeater, SaveBar, SelectInput, TextArea, TextInput, Toggle, WeeklyHoursEditor, type HoursRange } from "@/components/panel/forms";
import { P } from "@/lib/panel/strings";
import { addBlock, removeBlock, saveDentist, saveLocation, saveService } from "@/app/(panel)/panel/(app)/clinica-actions";

type Msg = { tone: "ok" | "error"; text: string } | null;
type Img = { path: string; alt: string };
const F = P.clinic.fields;

function errorText(e: string) {
  return e === "slug_taken" ? `${F.slug}: ya existe.` : e === "forbidden" ? P.common.forbidden : e === "invalid" ? P.common.invalid : P.common.error;
}

/** Estado de un editor: valores, si hay cambios y cómo guardar. */
function useEditor<T extends { id: string | null }>(initial: T, save: (v: T) => Promise<{ ok: boolean; id?: string; error?: string }>, basePath: string, isNew: boolean) {
  const router = useRouter();
  const [v, setV] = useState(initial);
  const [saved, setSaved] = useState(initial);
  const [msg, setMsg] = useState<Msg>(null);
  const [pending, start] = useTransition();
  return {
    v,
    set: (patch: Partial<T>) => {
      setMsg(null);
      setV((x) => ({ ...x, ...patch }));
    },
    bar: (
      <SaveBar
        dirty={!v.id || JSON.stringify(v) !== JSON.stringify(saved)}
        pending={pending}
        message={msg}
        onSave={() =>
          start(async () => {
            const r = await save(v);
            if (r.ok) {
              // El registro creado ya tiene número: el siguiente "Guardar" actualiza, no duplica
              const next = r.id && !v.id ? { ...v, id: r.id } : v;
              setV(next);
              setSaved(next);
              setMsg({ tone: "ok", text: isNew ? P.clinic.created : P.common.saved });
              if (isNew && r.id) router.replace(`${basePath}/${r.id}`);
              else router.refresh();
            } else setMsg({ tone: "error", text: errorText(r.error ?? "") });
          })
        }
      />
    ),
  };
}

const card = "space-y-4 rounded-[1.25rem] bg-paper-2 p-5";

/* ---------------- Especialista ---------------- */

export type DentistForm = {
  id: string | null;
  name: string;
  slug: string;
  title: string;
  specialty: string;
  license: string;
  bio: string;
  photo_path: string | null;
  languages: string[];
  active: boolean;
  accepts_online_booking: boolean;
  sort_order: number;
  services: string[];
  schedules: (HoursRange & { location_id: string })[];
};

export function DentistEditor({ initial, services, locations, images, weekdays }: { initial: DentistForm; services: { id: string; name: string }[]; locations: { id: string; name: string }[]; images: Img[]; weekdays: readonly string[] }) {
  const { v, set, bar } = useEditor(initial, saveDentist, "/panel/especialistas", !initial.id);
  return (
    <div className="grid gap-6 xl:grid-cols-2 xl:items-start">
      <section className={card}>
        <div className="grid gap-4 sm:grid-cols-[8rem_1fr]">
          <TextInput label={F.title} value={v.title} onChange={(title) => set({ title })} />
          <TextInput label={F.name} value={v.name} onChange={(name) => set({ name })} />
        </div>
        <TextInput label={F.specialty} value={v.specialty} onChange={(specialty) => set({ specialty })} />
        <TextInput label={F.license} value={v.license} onChange={(license) => set({ license })} optional />
        <TextArea label={F.bio} value={v.bio} onChange={(bio) => set({ bio })} rows={5} maxLength={2000} />
        <ImageSelect label={F.photo} value={v.photo_path} onChange={(photo_path) => set({ photo_path })} images={images} optional />
        <ListEditor label={F.languages} items={v.languages} onChange={(languages) => set({ languages })} />
        <TextInput label={F.slug} hint={F.slugHint} value={v.slug} onChange={(slug) => set({ slug })} />
        <NumberInput label={F.order} value={v.sort_order} onChange={(n) => set({ sort_order: n ?? 0 })} min={0} />
        <Toggle label={F.active} hint={F.activeHint} checked={v.active} onChange={(active) => set({ active })} />
        <Toggle label={F.onlineBooking} checked={v.accepts_online_booking} onChange={(accepts_online_booking) => set({ accepts_online_booking })} />
      </section>
      <div className="space-y-6">
        <section className={card}>
          <fieldset>
            <legend className="block text-small font-medium">{F.services}</legend>
            <div className="mt-2 grid gap-1.5 sm:grid-cols-2">
              {services.map((s) => (
                <label key={s.id} className="flex min-h-11 cursor-pointer items-center gap-3 rounded-[0.75rem] bg-paper px-3">
                  <input type="checkbox" checked={v.services.includes(s.id)} onChange={(e) => set({ services: e.target.checked ? [...v.services, s.id] : v.services.filter((x) => x !== s.id) })} className="size-4.5 accent-(--brand)" />
                  {s.name}
                </label>
              ))}
            </div>
          </fieldset>
        </section>
        {locations.map((loc) => (
          <section key={loc.id} className={card}>
            <WeeklyHoursEditor
              label={`${F.schedule}: ${loc.name}`}
              value={v.schedules.filter((s) => s.location_id === loc.id)}
              onChange={(ranges) => set({ schedules: [...v.schedules.filter((s) => s.location_id !== loc.id), ...ranges.map((r) => ({ ...r, location_id: loc.id }))] })}
              weekdays={weekdays}
              closedLabel={F.closed}
              addLabel={F.addRange}
            />
          </section>
        ))}
      </div>
      <div className="xl:col-span-2">{bar}</div>
    </div>
  );
}

/* ---------------- Tratamiento ---------------- */

export type ServiceForm = {
  id: string | null;
  name: string;
  slug: string;
  category_id: string;
  summary: string;
  description: string;
  details: { forWho: string[]; includes: string[]; steps: { title: string; text: string }[]; faqs: { question: string; answer: string }[] };
  duration_minutes: number;
  buffer_before_minutes: number;
  buffer_after_minutes: number;
  price_from: number | null;
  price_note: string;
  image_path: string | null;
  bookable: boolean;
  active: boolean;
  sort_order: number;
};

export function ServiceEditor({ initial, categories, images, currency }: { initial: ServiceForm; categories: { id: string; name: string }[]; images: Img[]; currency: string }) {
  const { v, set, bar } = useEditor(initial, saveService, "/panel/tratamientos", !initial.id);
  const d = v.details;
  return (
    <div className="grid gap-6 xl:grid-cols-2 xl:items-start">
      <section className={card}>
        <TextInput label={F.name} value={v.name} onChange={(name) => set({ name })} />
        <SelectInput label={F.category} value={v.category_id} onChange={(category_id) => set({ category_id })} options={categories.map((c) => ({ value: c.id, label: c.name }))} />
        <TextInput label={F.summary} value={v.summary} onChange={(summary) => set({ summary })} maxLength={160} />
        <TextArea label={F.description} hint={F.descriptionHint} value={v.description} onChange={(description) => set({ description })} rows={8} />
        <ImageSelect label={F.image} value={v.image_path} onChange={(image_path) => set({ image_path })} images={images} optional />
        <div className="grid gap-4 sm:grid-cols-3">
          <NumberInput label={F.duration} value={v.duration_minutes} onChange={(n) => set({ duration_minutes: n ?? 30 })} min={5} max={480} step={5} suffix={F.minutes} />
          <NumberInput label={F.bufferBefore} value={v.buffer_before_minutes} onChange={(n) => set({ buffer_before_minutes: n ?? 0 })} min={0} max={120} step={5} suffix={F.minutes} />
          <NumberInput label={F.bufferAfter} value={v.buffer_after_minutes} onChange={(n) => set({ buffer_after_minutes: n ?? 0 })} min={0} max={120} step={5} suffix={F.minutes} />
        </div>
        <p className="-mt-2 text-[0.8125rem] text-ink-soft">{F.bufferHint}</p>
        <div className="grid gap-4 sm:grid-cols-2">
          <NumberInput label={F.price} hint={F.priceHint} value={v.price_from} onChange={(price_from) => set({ price_from })} min={0} suffix={currency} />
          <TextInput label={F.priceNote} value={v.price_note} onChange={(price_note) => set({ price_note })} optional />
        </div>
        <TextInput label={F.slug} hint={F.slugHint} value={v.slug} onChange={(slug) => set({ slug })} />
        <NumberInput label={F.order} value={v.sort_order} onChange={(n) => set({ sort_order: n ?? 0 })} min={0} />
        <Toggle label={F.active} hint={F.activeHint} checked={v.active} onChange={(active) => set({ active })} />
        <Toggle label={F.bookable} checked={v.bookable} onChange={(bookable) => set({ bookable })} />
      </section>
      <section className={card}>
        <ListEditor label={F.forWho} items={d.forWho} onChange={(forWho) => set({ details: { ...d, forWho } })} />
        <ListEditor label={F.includes} items={d.includes} onChange={(includes) => set({ details: { ...d, includes } })} />
        <Repeater label={F.steps} items={d.steps} onChange={(steps) => set({ details: { ...d, steps } })} fields={[{ key: "title", label: F.stepTitle }, { key: "text", label: F.stepText, multiline: true }]} empty={{ title: "", text: "" }} />
        <Repeater label={F.faqs} items={d.faqs} onChange={(faqs) => set({ details: { ...d, faqs } })} fields={[{ key: "question", label: F.question }, { key: "answer", label: F.answer, multiline: true }]} empty={{ question: "", answer: "" }} />
      </section>
      <div className="xl:col-span-2">{bar}</div>
    </div>
  );
}

/* ---------------- Sede ---------------- */

export type LocationForm = {
  id: string | null;
  name: string;
  slug: string;
  district: string;
  address: string;
  reference: string;
  phone: string;
  phone_display: string;
  lat: number;
  lng: number;
  image_path: string | null;
  active: boolean;
  sort_order: number;
  hours: HoursRange[];
};

export function LocationEditor({ initial, images, weekdays }: { initial: LocationForm; images: Img[]; weekdays: readonly string[] }) {
  const { v, set, bar } = useEditor(initial, saveLocation, "/panel/sedes", !initial.id);
  return (
    <div className="grid gap-6 xl:grid-cols-2 xl:items-start">
      <section className={card}>
        <TextInput label={F.name} value={v.name} onChange={(name) => set({ name })} />
        <TextInput label={F.district} value={v.district} onChange={(district) => set({ district })} />
        <TextInput label={F.address} value={v.address} onChange={(address) => set({ address })} />
        <TextInput label={F.reference} value={v.reference} onChange={(reference) => set({ reference })} optional />
        <div className="grid gap-4 sm:grid-cols-2">
          <TextInput label={F.phone} hint={F.phoneHint} type="tel" value={v.phone} onChange={(phone) => set({ phone })} />
          <TextInput label={F.phoneDisplay} value={v.phone_display} onChange={(phone_display) => set({ phone_display })} />
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <NumberInput label={F.lat} value={v.lat} onChange={(n) => set({ lat: n ?? 0 })} step={0.0001} />
          <NumberInput label={F.lng} value={v.lng} onChange={(n) => set({ lng: n ?? 0 })} step={0.0001} />
        </div>
        <p className="-mt-2 text-[0.8125rem] text-ink-soft">{F.coordsHint}</p>
        <ImageSelect label={F.image} value={v.image_path} onChange={(image_path) => set({ image_path })} images={images} optional />
        <TextInput label={F.slug} hint={F.slugHint} value={v.slug} onChange={(slug) => set({ slug })} />
        <NumberInput label={F.order} value={v.sort_order} onChange={(n) => set({ sort_order: n ?? 0 })} min={0} />
        <Toggle label={F.active} hint={F.activeHint} checked={v.active} onChange={(active) => set({ active })} />
      </section>
      <section className={card}>
        <WeeklyHoursEditor label={F.hours} value={v.hours} onChange={(hours) => set({ hours })} weekdays={weekdays} closedLabel={F.closed} addLabel={F.addRange} />
      </section>
      <div className="xl:col-span-2">{bar}</div>
    </div>
  );
}

/* ---------------- Vacaciones, cierres y feriados ---------------- */

export type BlockRow = { id: string; from: string; to: string; reason: string; kind: "vacation" | "block" | "closure" | "holiday" };

/** Lista de días sin atención con un formulario corto para agregar. Se guarda al instante. */
export function BlocksManager({
  title,
  rows,
  kind,
  dentistId = null,
  locationId = null,
  timezone,
  locale,
}: {
  title: string;
  rows: BlockRow[];
  kind: BlockRow["kind"];
  dentistId?: string | null;
  locationId?: string | null;
  timezone: string;
  locale: string;
}) {
  const router = useRouter();
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const [reason, setReason] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();
  const B = P.clinic.blocks;
  const fmt = (d: string) => new Intl.DateTimeFormat(locale, { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" }).format(new Date(`${d}T12:00:00Z`));

  return (
    <section className={card}>
      <h2 className="text-[1.25rem]">{title}</h2>
      {rows.length === 0 ? (
        <p className="text-small text-ink-soft">{B.empty}</p>
      ) : (
        <ul className="space-y-1.5">
          {rows.map((r) => (
            <li key={r.id} className="flex items-center justify-between gap-3 rounded-[0.75rem] bg-paper px-3 py-2">
              <span className="min-w-0">
                <span className="block font-medium">{r.from === r.to ? fmt(r.from) : `${fmt(r.from)} ${P.common.rangeSep} ${fmt(r.to)}`}</span>
                <span className="block text-small text-ink-soft">{r.reason || B.kinds[r.kind]}</span>
              </span>
              <button
                type="button"
                disabled={pending}
                aria-label={`${B.remove} ${fmt(r.from)}`}
                onClick={() => start(async () => ((await removeBlock({ id: r.id })).ok ? router.refresh() : setError(P.common.error)))}
                className="grid size-11 shrink-0 place-items-center rounded-full text-ink-soft hover:bg-paper-3 hover:text-danger"
              >
                <Trash2 aria-hidden className="size-4" />
              </button>
            </li>
          ))}
        </ul>
      )}
      <div className="grid gap-2 sm:grid-cols-[1fr_1fr_1.5fr_auto] sm:items-end">
        <label className="text-small font-medium">
          {B.from}
          <input type="date" value={from} onChange={(e) => (setFrom(e.target.value), !to && setTo(e.target.value))} className={inputClass} />
        </label>
        <label className="text-small font-medium">
          {B.to}
          <input type="date" value={to} min={from} onChange={(e) => setTo(e.target.value)} className={inputClass} />
        </label>
        <label className="text-small font-medium">
          {B.reason}
          <input value={reason} onChange={(e) => setReason(e.target.value)} maxLength={200} className={inputClass} />
        </label>
        <Button
          type="button"
          disabled={pending || !from || !to}
          onClick={() =>
            start(async () => {
              const r = await addBlock({ kind, dentist_id: dentistId, location_id: locationId, from, to, reason, timezone });
              if (r.ok) {
                setFrom("");
                setTo("");
                setReason("");
                setError(null);
                router.refresh();
              } else setError(r.error === "forbidden" ? P.common.forbidden : P.common.error);
            })
          }
          className="h-11 px-5"
        >
          {B.add}
        </Button>
      </div>
      {error ? (
        <p role="alert" className="text-small text-danger">
          {error}
        </p>
      ) : null}
    </section>
  );
}
