import type { HomeContent } from "@/lib/content/types";

/**
 * Formas de pago: título y texto a la izquierda; a la derecha, grupos
 * (formas de pago, convenios, financiamiento) con las iniciales de cada
 * medio en un círculo de tono suave.
 */
export function PaymentsSection({ content }: { content: HomeContent["payments"] }) {
  return (
    <section aria-labelledby="inicio-pagos" className="page-gutter py-(--section)">
      <div className="page-container grid gap-12 lg:grid-cols-12 lg:gap-8">
        <div className="lg:col-span-5">
          <h2 id="inicio-pagos" data-reveal className="max-w-[18ch] text-head leading-[1.05]">
            {content.heading}
          </h2>
          <p data-reveal className="mt-6 max-w-[40ch] text-ink-soft">
            {content.text}
          </p>
        </div>
        <div className="space-y-12 lg:col-span-7 lg:col-start-6">
          {content.groups.map((group) => (
            <div key={group.title} data-reveal>
              <h3 className="font-sans text-small font-medium tracking-normal text-ink-soft">{group.title}</h3>
              <ul className="mt-5 grid gap-x-10 gap-y-6 sm:grid-cols-2">
                {group.items.map((item) => (
                  <li key={item.title} className="flex gap-4">
                    <span
                      aria-hidden
                      className="grid size-11 shrink-0 place-items-center rounded-full bg-(--tint-1) font-display text-[1rem] text-brand"
                    >
                      {item.initials}
                    </span>
                    <span>
                      <span className="block font-medium">{item.title}</span>
                      <span className="mt-0.5 block text-small leading-relaxed text-ink-soft">{item.text}</span>
                    </span>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
