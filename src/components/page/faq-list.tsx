import { Plus } from "lucide-react";

export type FaqItem = { id?: string; question: string; answer: string };

const summaryClass =
  "flex min-h-11 cursor-pointer list-none items-center justify-between gap-6 py-4 font-display text-[1.25rem] leading-snug transition-colors duration-(--dur-tap) hover:text-brand md:text-[1.375rem] [&::-webkit-details-marker]:hidden";
const answerClass = "max-w-[60ch] pr-16 pb-5 text-ink-soft";

/**
 * Preguntas en acordeón nativo (<details>: abre y cierra sin JavaScript y con
 * teclado). El "+" gira a "×" al abrir. Se separan por espacio, sin líneas.
 *
 * Con `group` (Inicio, Preguntas frecuentes y el detalle de cada tratamiento), solo una pregunta queda abierta a la vez y la lista reserva el
 * alto de la respuesta más larga: abrir una pregunta no empuja lo que viene
 * debajo. La reserva es una copia invisible de la lista (preguntas + todas las
 * respuestas apiladas en una misma celda), así que se ajusta sola al ancho de
 * pantalla y a cualquier texto editado en el panel, sin medir con JavaScript.
 */
export function FaqList({ items, className = "", group }: { items: FaqItem[]; className?: string; group?: string }) {
  const list = (
    <div className={group ? "col-start-1 row-start-1" : undefined}>
      {items.map((f) => (
        <details key={f.id ?? f.question} name={group} className="group">
          <summary className={summaryClass}>
            {f.question}
            <span
              aria-hidden
              className="grid size-10 shrink-0 place-items-center rounded-full bg-paper-3 text-ink transition-[background-color,color,transform] duration-(--dur-in) ease-(--ease-out) group-open:rotate-45 group-open:bg-brand group-open:text-brand-ink"
            >
              <Plus className="size-4" />
            </span>
          </summary>
          <p className={answerClass}>{f.answer}</p>
        </details>
      ))}
    </div>
  );

  if (!group) return <div className={className}>{list}</div>;

  return (
    <div className={`grid ${className}`}>
      {list}
      {/* Reserva: mismo alto que la lista con su respuesta más larga abierta. Invisible y fuera del lector de pantalla. */}
      <div aria-hidden inert className="invisible col-start-1 row-start-1 select-none">
        {items.map((f) => (
          <div key={f.id ?? f.question} className={summaryClass}>
            {f.question}
            <span className="size-10 shrink-0" />
          </div>
        ))}
        <div className="grid">
          {items.map((f) => (
            <p key={f.id ?? f.question} className={`col-start-1 row-start-1 ${answerClass}`}>
              {f.answer}
            </p>
          ))}
        </div>
      </div>
    </div>
  );
}
