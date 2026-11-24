"use client";

import { ArrowDown, ArrowUp, ChevronDown, Plus, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { ImageSelect, ListEditor, NumberInput, TextArea, TextInput, Toggle } from "@/components/panel/forms";
import { LONG_KEYS, labelFor } from "@/lib/panel/field-labels";
import { P } from "@/lib/panel/strings";

type Json = string | number | boolean | null | Json[] | { [k: string]: Json };
type Img = { path: string; alt: string };

const isImageRef = (v: Json): v is { src: string; alt: string } =>
  !!v && typeof v === "object" && !Array.isArray(v) && typeof (v as Record<string, Json>).src === "string" && typeof (v as Record<string, Json>).alt === "string" && Object.keys(v).length <= 3;

/** Copia vacía de un elemento (para "Agregar"): textos vacíos, números en 0, listas vacías. */
function blank(v: Json): Json {
  if (typeof v === "string") return "";
  if (typeof v === "number") return 0;
  if (typeof v === "boolean") return false;
  if (Array.isArray(v)) return [];
  if (v && typeof v === "object") return Object.fromEntries(Object.entries(v).map(([k, x]) => [k, blank(x)]));
  return null;
}

/** Texto corto que resume un elemento de una lista (para su encabezado). */
function preview(v: Json): string {
  if (typeof v === "string") return v;
  if (v && typeof v === "object" && !Array.isArray(v)) {
    for (const k of ["title", "heading", "name", "label", "question", "author", "slug"]) {
      const x = (v as Record<string, Json>)[k];
      if (typeof x === "string" && x) return x;
    }
    const first = Object.values(v).find((x) => typeof x === "string" && x);
    return typeof first === "string" ? first : "";
  }
  return "";
}

/**
 * Editor automático: dibuja el formulario según la forma del contenido.
 * Textos, números, sí/no, listas, imágenes y grupos (plegables) se editan
 * sin que haga falta programar un formulario para cada página.
 */
export function ContentNode({ name, value, onChange, images, depth = 0 }: { name: string; value: Json; onChange: (v: Json) => void; images: Img[]; depth?: number }) {
  const label = labelFor(name);

  if (typeof value === "string") {
    const long = LONG_KEYS.has(name) || value.length > 80 || value.includes("\n");
    if (name === "src" && /\.(webp|jpe?g|png|avif)$/i.test(value)) return <ImageSelect label={label} value={value || null} onChange={(v) => onChange(v ?? "")} images={images} />;
    return long ? <TextArea label={label} value={value} onChange={onChange} rows={value.length > 300 ? 8 : 3} /> : <TextInput label={label} value={value} onChange={onChange} />;
  }
  if (typeof value === "number") return <NumberInput label={label} value={value} onChange={(n) => onChange(n ?? 0)} />;
  if (typeof value === "boolean") return <Toggle label={label} checked={value} onChange={onChange} />;
  if (value === null) return null;

  if (isImageRef(value)) {
    return (
      <fieldset className="space-y-3 rounded-[1rem] bg-paper p-4">
        <legend className="sr-only">{label}</legend>
        <ImageSelect label={label} value={value.src || null} onChange={(src) => onChange({ ...value, src: src ?? "" })} images={images} />
        <TextInput label={labelFor("alt")} value={value.alt} onChange={(alt) => onChange({ ...value, alt })} />
      </fieldset>
    );
  }

  if (Array.isArray(value)) {
    if (value.every((x) => typeof x === "string")) return <ListEditor label={label} items={value as string[]} onChange={onChange as (v: string[]) => void} />;
    const template = value[0] ?? "";
    const move = (from: number, to: number) => {
      if (to < 0 || to >= value.length) return;
      const copy = [...value];
      const [it] = copy.splice(from, 1);
      copy.splice(to, 0, it!);
      onChange(copy);
    };
    return (
      <fieldset>
        <legend className="block text-small font-medium">{label}</legend>
        <ol className="mt-2 space-y-2">
          {value.map((item, i) => (
            <li key={i}>
              <details className="group rounded-[1rem] bg-paper">
                <summary className="flex min-h-12 cursor-pointer list-none items-center gap-2 px-4 [&::-webkit-details-marker]:hidden">
                  <span className="tabular w-6 text-small text-ink-soft">{i + 1}</span>
                  <span className="min-w-0 flex-1 truncate font-medium">{preview(item) || label}</span>
                  <ChevronDown aria-hidden className="size-4 text-ink-soft transition-transform duration-(--dur-tap) group-open:rotate-180" />
                </summary>
                <div className="min-w-0 space-y-4 px-3 pb-4 sm:px-4">
                  <ContentNode name={name} value={item} onChange={(v) => onChange(value.map((x, j) => (j === i ? v : x)))} images={images} depth={depth + 1} />
                  <div className="flex flex-wrap gap-1">
                    <Button type="button" variant="ghost" size="sm" disabled={i === 0} onClick={() => move(i, i - 1)} className="gap-1">
                      <ArrowUp aria-hidden className="size-4" />
                      {P.common.moveUp}
                    </Button>
                    <Button type="button" variant="ghost" size="sm" disabled={i === value.length - 1} onClick={() => move(i, i + 1)} className="gap-1">
                      <ArrowDown aria-hidden className="size-4" />
                      {P.common.moveDown}
                    </Button>
                    <Button type="button" variant="ghost" size="sm" onClick={() => onChange(value.filter((_, j) => j !== i))} className="gap-1 text-danger hover:text-danger">
                      <X aria-hidden className="size-4" />
                      {P.common.remove}
                    </Button>
                  </div>
                </div>
              </details>
            </li>
          ))}
        </ol>
        <Button type="button" variant="ghost" onClick={() => onChange([...value, blank(template)])} className="mt-2 gap-1.5 px-3">
          <Plus aria-hidden className="size-4" />
          {P.common.add}
        </Button>
      </fieldset>
    );
  }

  // Objeto: grupo de campos (los anidados se pliegan para no abrumar)
  const entries = Object.entries(value);
  const fields = entries.map(([k, v]) => <ContentNode key={k} name={k} value={v} onChange={(nv) => onChange({ ...value, [k]: nv })} images={images} depth={depth + 1} />);
  if (depth === 0) return <div className="space-y-4">{fields}</div>;
  if (/^\d+$/.test(name) || depth > 3) return <div className="space-y-4">{fields}</div>;
  return (
    <details className="group rounded-[1rem] bg-paper p-1">
      <summary className="flex min-h-11 cursor-pointer list-none items-center justify-between px-3 font-medium [&::-webkit-details-marker]:hidden">
        {label}
        <ChevronDown aria-hidden className="size-4 text-ink-soft transition-transform duration-(--dur-tap) group-open:rotate-180" />
      </summary>
      <div className="min-w-0 space-y-4 px-2 pt-1 pb-3 sm:px-3">{fields}</div>
    </details>
  );
}

export type { Json };
