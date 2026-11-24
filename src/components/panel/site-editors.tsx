"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { ChevronDown, ExternalLink } from "lucide-react";
import { Button } from "@/components/ui/button";
import { ContentNode, type Json } from "@/components/panel/content-editor";
import { ImageSelect, SaveBar, SelectInput } from "@/components/panel/forms";
import { themeChecks } from "@/lib/color/contrast";
import { fill } from "@/lib/content/format";
import type { Theme } from "@/lib/content/theme";
import { labelFor } from "@/lib/panel/field-labels";
import { P } from "@/lib/panel/strings";
import { savePageSections, saveSiteSettings, saveTheme } from "@/app/(panel)/panel/(app)/sitio-actions";

type Img = { path: string; alt: string };
type Msg = { tone: "ok" | "error"; text: string } | null;

function errorText(r: { error: string; path?: string }) {
  if (r.error === "shape") return fill(P.site.shapeError, { path: r.path ?? "" });
  if (r.error === "too_big") return P.site.tooBig;
  if (r.error === "contrast") return P.site.theme.contrastError;
  return r.error === "forbidden" ? P.common.forbidden : P.common.error;
}

/** Contenido por secciones plegables (cada clave de primer nivel es una sección). */
function Sections({ value, onChange, images }: { value: Record<string, Json>; onChange: (v: Record<string, Json>) => void; images: Img[] }) {
  return (
    <div className="space-y-3">
      {Object.entries(value).map(([key, section], i) => (
        <details key={key} open={i === 0} className="group rounded-[1.25rem] bg-paper-2">
          <summary className="flex min-h-14 cursor-pointer list-none items-center justify-between px-5 font-display text-[1.25rem] [&::-webkit-details-marker]:hidden">
            {labelFor(key)}
            <ChevronDown aria-hidden className="size-5 text-ink-soft transition-transform duration-(--dur-tap) group-open:rotate-180" />
          </summary>
          <div className="px-5 pb-5">
            <ContentNode name={key} value={section} onChange={(v) => onChange({ ...value, [key]: v })} images={images} depth={typeof section === "object" && section !== null && !Array.isArray(section) ? 0 : 1} />
          </div>
        </details>
      ))}
    </div>
  );
}

function useJsonEditor(initial: Record<string, Json>, save: (v: Record<string, Json>) => Promise<{ ok: true } | { ok: false; error: string; path?: string }>) {
  const router = useRouter();
  const [v, setV] = useState(initial);
  const [saved, setSaved] = useState(initial);
  const [msg, setMsg] = useState<Msg>(null);
  const [pending, start] = useTransition();
  const dirty = JSON.stringify(v) !== JSON.stringify(saved);
  return {
    v,
    setV: (nv: Record<string, Json>) => {
      setMsg(null);
      setV(nv);
    },
    bar: (
      <SaveBar
        dirty={dirty}
        pending={pending}
        message={msg}
        onSave={() =>
          start(async () => {
            const r = await save(v);
            if (r.ok) {
              setSaved(v);
              setMsg({ tone: "ok", text: P.common.saved });
              router.refresh();
            } else setMsg({ tone: "error", text: errorText(r) });
          })
        }
      />
    ),
  };
}

export function PageEditor({ slug, initial, images, publicHref }: { slug: string; initial: Record<string, Json>; images: Img[]; publicHref: string | null }) {
  const { v, setV, bar } = useJsonEditor(initial, (sections) => savePageSections({ slug, sections }));
  return (
    <div>
      {publicHref ? (
        <Button asChild variant="ghost" className="mb-4 gap-2 px-4">
          <a href={publicHref} target="_blank" rel="noopener noreferrer">
            <ExternalLink aria-hidden className="size-4" />
            {P.site.pages.view}
          </a>
        </Button>
      ) : null}
      <Sections value={v} onChange={setV} images={images} />
      {bar}
    </div>
  );
}

export function SettingsEditor({ initial, images }: { initial: Record<string, Json>; images: Img[] }) {
  const { v, setV, bar } = useJsonEditor(initial, (data) => saveSiteSettings({ data }));
  return (
    <div>
      <Sections value={v} onChange={setV} images={images} />
      {bar}
    </div>
  );
}

/** Colores, letras y logo, con vista previa y contraste medido al instante. */
export function ThemeEditor({ initial, fonts, images }: { initial: Theme; fonts: { value: string; label: string }[]; images: Img[] }) {
  const router = useRouter();
  const [t, setT] = useState(initial);
  const [saved, setSaved] = useState(initial);
  const [msg, setMsg] = useState<Msg>(null);
  const [pending, start] = useTransition();
  const checks = themeChecks(t.brand, t.gold);
  const T = P.site.theme;
  const set = (patch: Partial<Theme>) => {
    setMsg(null);
    setT((x) => ({ ...x, ...patch }));
  };

  return (
    <section className="rounded-[1.25rem] bg-paper-2 p-5">
      <h2 className="text-[1.5rem] leading-tight">{T.title}</h2>
      <p className="mt-1 text-small text-ink-soft">{T.lead}</p>
      <div className="mt-5 grid gap-6 lg:grid-cols-2">
        <div className="space-y-4">
          {(["brand", "gold"] as const).map((k) => (
            <label key={k} className="block text-small font-medium">
              {T[k]}
              <span className="mt-1.5 flex items-center gap-3">
                <input type="color" value={t[k]} onChange={(e) => set({ [k]: e.target.value } as Partial<Theme>)} className="h-11 w-16 cursor-pointer rounded-[0.75rem] bg-paper p-1" />
                <input value={t[k]} onChange={(e) => set({ [k]: e.target.value } as Partial<Theme>)} maxLength={7} className="tabular h-11 w-32 rounded-[0.75rem] bg-paper px-3 outline-none focus-visible:ring-2 focus-visible:ring-brand" aria-label={`${T[k]} (hexadecimal)`} />
              </span>
            </label>
          ))}
          <ul className="space-y-1.5">
            {checks.map((c) => (
              <li key={c.key} className={`rounded-[0.75rem] px-3 py-2 text-small ${c.ok ? "bg-paper" : "bg-[color-mix(in_oklab,var(--danger),var(--paper)_86%)]"}`}>
                <span className="font-medium">{T.checks[c.key as keyof typeof T.checks]}</span>
                <span className="block text-ink-soft">{c.ok ? fill(T.pass, { ratio: c.ratio }) : fill(T.fail, { ratio: c.ratio, dir: c.key === "inkOnGold" ? T.lighter : T.darker })}</span>
              </li>
            ))}
          </ul>
          <div className="grid gap-4 sm:grid-cols-2">
            <SelectInput label={T.display} value={t.fonts.display} onChange={(display) => set({ fonts: { ...t.fonts, display: display as Theme["fonts"]["display"] } })} options={fonts} />
            <SelectInput label={T.text} value={t.fonts.text} onChange={(text) => set({ fonts: { ...t.fonts, text: text as Theme["fonts"]["text"] } })} options={fonts} />
          </div>
          <ImageSelect label={T.logo} value={t.logoPath} onChange={(logoPath) => set({ logoPath })} images={images} optional />
          <p className="-mt-2 text-[0.8125rem] text-ink-soft">{T.logoHint}</p>
        </div>
        <div aria-label={T.preview} className="rounded-[1.25rem] bg-[#f3f4ef] p-6 text-[#10231a]">
          <p className="text-small text-[#4a5a51]">{T.preview}</p>
          <p className="mt-3 text-[2rem] leading-tight" style={{ fontFamily: `var(--font-${t.fonts.display === "newsreader" ? "newsreader" : t.fonts.display === "satoshi" ? "satoshi" : "clash-grotesk"})` }}>
            {T.previewTitle}
          </p>
          <p className="mt-2" style={{ color: t.brand, fontFamily: `var(--font-${t.fonts.text === "newsreader" ? "newsreader" : t.fonts.text === "satoshi" ? "satoshi" : "clash-grotesk"})` }}>
            {T.previewText}
          </p>
          <div className="mt-5 flex flex-wrap gap-2">
            <span className="inline-flex h-12 items-center rounded-full px-6 font-medium text-[#f3f4ef]" style={{ background: t.brand }}>
              {T.previewButton}
            </span>
            <span className="inline-flex h-12 items-center rounded-full px-6 font-medium text-[#10231a]" style={{ background: t.gold }}>
              {T.previewAccent}
            </span>
          </div>
        </div>
      </div>
      <SaveBar
        dirty={JSON.stringify(t) !== JSON.stringify(saved)}
        pending={pending}
        message={msg ?? (checks.some((c) => !c.ok) ? { tone: "error", text: T.contrastError } : null)}
        onSave={() =>
          start(async () => {
            if (checks.some((c) => !c.ok)) return setMsg({ tone: "error", text: T.contrastError });
            const r = await saveTheme(t);
            if (r.ok) {
              setSaved(t);
              setMsg({ tone: "ok", text: P.common.saved });
              router.refresh();
            } else setMsg({ tone: "error", text: errorText(r) });
          })
        }
      />
    </section>
  );
}
