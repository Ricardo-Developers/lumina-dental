import { Plus } from "lucide-react";

export type FaqItem = { id?: string; question: string; answer: string };

/**
 * Preguntas en acordeón nativo (<details>: abre y cierra sin JavaScript y con
 * teclado). El "+" gira a "×" al abrir. Se separan por espacio, sin líneas.
 */
export function FaqList({ items, className = "" }: { items: FaqItem[]; className?: string }) {
  return (
    <div className={className}>
      {items.map((f) => (
        <details key={f.id ?? f.question} className="group">
          <summary className="flex min-h-11 cursor-pointer list-none items-center justify-between gap-6 py-4 font-display text-[1.25rem] leading-snug transition-colors duration-(--dur-tap) hover:text-brand md:text-[1.375rem] [&::-webkit-details-marker]:hidden">
            {f.question}
            <span
              aria-hidden
              className="grid size-10 shrink-0 place-items-center rounded-full bg-paper-3 text-ink transition-[background-color,color,transform] duration-(--dur-in) ease-(--ease-out) group-open:rotate-45 group-open:bg-brand group-open:text-brand-ink"
            >
              <Plus className="size-4" />
            </span>
          </summary>
          <p className="max-w-[60ch] pr-16 pb-5 text-ink-soft">{f.answer}</p>
        </details>
      ))}
    </div>
  );
}
