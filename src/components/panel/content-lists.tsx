"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { ArrowDown, ArrowUp, Plus, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { SaveBar, SelectInput, TextArea, TextInput, Toggle } from "@/components/panel/forms";
import { P } from "@/lib/panel/strings";
import { saveFaqs, saveTestimonials } from "@/app/(panel)/panel/(app)/contenido-actions";

type Field = { key: string; label: string; type: "text" | "textarea" | "select" | "toggle"; options?: { value: string; label: string }[]; hint?: string };

/** Lista editable de filas con los mismos campos; se guarda completa. */
function RowsEditor<T extends { id: string | null }>({ initial, fields, empty, addLabel, save }: { initial: T[]; fields: Field[]; empty: T; addLabel: string; save: (rows: T[]) => Promise<{ ok: boolean; error?: string }> }) {
  const router = useRouter();
  const [rows, setRows] = useState(initial);
  const [saved, setSaved] = useState(initial);
  const [msg, setMsg] = useState<{ tone: "ok" | "error"; text: string } | null>(null);
  const [pending, start] = useTransition();
  const update = (i: number, patch: Partial<T>) => {
    setMsg(null);
    setRows((list) => list.map((r, j) => (j === i ? { ...r, ...patch } : r)));
  };
  const move = (i: number, to: number) => {
    if (to < 0 || to >= rows.length) return;
    const copy = [...rows];
    const [it] = copy.splice(i, 1);
    copy.splice(to, 0, it!);
    setRows(copy);
  };
  const iconBtn = "grid size-11 place-items-center rounded-full text-ink-soft hover:bg-paper-3 hover:text-ink disabled:opacity-30";

  return (
    <div>
      <ol className="space-y-3">
        {rows.map((row, i) => (
          <li key={row.id ?? `nuevo-${i}`} className="rounded-[1.25rem] bg-paper-2 p-4 sm:p-5">
            <div className="flex items-start gap-3">
              <span className="tabular mt-2 w-6 shrink-0 text-center text-small text-ink-soft">{i + 1}</span>
              <div className="grid flex-1 gap-3 sm:grid-cols-2">
                {fields.map((f) => {
                  const value = (row as Record<string, unknown>)[f.key];
                  const set = (v: unknown) => update(i, { [f.key]: v } as Partial<T>);
                  if (f.type === "textarea") return <div key={f.key} className="sm:col-span-2"><TextArea label={f.label} value={String(value ?? "")} onChange={set} rows={3} /></div>;
                  if (f.type === "select") return <SelectInput key={f.key} label={f.label} value={String(value ?? "")} onChange={set} options={f.options ?? []} />;
                  if (f.type === "toggle") return <Toggle key={f.key} label={f.label} hint={f.hint} checked={Boolean(value)} onChange={set} />;
                  return <TextInput key={f.key} label={f.label} value={String(value ?? "")} onChange={set} />;
                })}
              </div>
              <div className="flex flex-col">
                <button type="button" className={iconBtn} disabled={i === 0} onClick={() => move(i, i - 1)} aria-label={P.common.moveUp}>
                  <ArrowUp aria-hidden className="size-4" />
                </button>
                <button type="button" className={iconBtn} disabled={i === rows.length - 1} onClick={() => move(i, i + 1)} aria-label={P.common.moveDown}>
                  <ArrowDown aria-hidden className="size-4" />
                </button>
                <button type="button" className={`${iconBtn} hover:text-danger`} onClick={() => setRows(rows.filter((_, j) => j !== i))} aria-label={P.common.delete}>
                  <Trash2 aria-hidden className="size-4" />
                </button>
              </div>
            </div>
          </li>
        ))}
      </ol>
      <Button type="button" variant="light" onClick={() => setRows([...rows, { ...empty }])} className="mt-3 gap-1.5 px-5">
        <Plus aria-hidden className="size-4" />
        {addLabel}
      </Button>
      <SaveBar
        dirty={JSON.stringify(rows) !== JSON.stringify(saved)}
        pending={pending}
        message={msg}
        onSave={() =>
          start(async () => {
            const r = await save(rows);
            if (r.ok) {
              setSaved(rows);
              setMsg({ tone: "ok", text: P.common.saved });
              router.refresh();
            } else setMsg({ tone: "error", text: r.error === "invalid" ? P.common.invalidRows : r.error === "forbidden" ? P.common.forbidden : P.common.error });
          })
        }
      />
    </div>
  );
}

type Faq = { id: string | null; question: string; answer: string; category: string; active: boolean };
export function FaqsEditor({ initial, categories }: { initial: Faq[]; categories: { value: string; label: string }[] }) {
  const C = P.content.faqs;
  return (
    <RowsEditor
      initial={initial}
      fields={[
        { key: "question", label: C.question, type: "text" },
        { key: "category", label: C.category, type: "select", options: categories },
        { key: "answer", label: C.answer, type: "textarea" },
        { key: "active", label: C.visible, type: "toggle" },
      ]}
      empty={{ id: null, question: "", answer: "", category: categories[0]?.value ?? "general", active: true }}
      addLabel={C.new}
      save={saveFaqs}
    />
  );
}

type Testimonial = { id: string | null; author: string; context: string; quote: string; is_sample: boolean; active: boolean };
export function TestimonialsEditor({ initial }: { initial: Testimonial[] }) {
  const C = P.content.testimonials;
  return (
    <RowsEditor
      initial={initial}
      fields={[
        { key: "author", label: C.author, type: "text" },
        { key: "context", label: C.context, type: "text" },
        { key: "quote", label: C.quote, type: "textarea" },
        { key: "active", label: C.visible, type: "toggle" },
        { key: "is_sample", label: C.sample, type: "toggle", hint: C.sampleHint },
      ]}
      empty={{ id: null, author: "", context: "", quote: "", is_sample: false, active: true }}
      addLabel={C.new}
      save={saveTestimonials}
    />
  );
}
