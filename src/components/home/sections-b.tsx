import type { Testimonial } from "@/lib/content/home";
import type { HomeContent } from "@/lib/content/types";

/**
 * Testimonios: sobre un paso de tono, una cita grande a la izquierda y las
 * demás a la derecha. Sin fotos: una cara o un producto ajeno junto a una
 * opinión sería engañoso.
 */
export function TestimonialSection({ content, testimonials }: { content: HomeContent["testimonial"]; testimonials: Testimonial[] }) {
  const [main, ...rest] = testimonials;
  if (!main) return null;
  return (
    <section aria-labelledby="inicio-testimonios" className="page-gutter bg-paper-2 py-(--section)">
      <div className="page-container">
        <h2 id="inicio-testimonios" data-reveal className="max-w-[18ch] text-head leading-[1.05]">
          {content.heading}
        </h2>
        <div className="mt-12 grid gap-12 md:mt-16 md:grid-cols-12 md:gap-8">
          <figure data-reveal className="md:col-span-7">
            <blockquote className="text-lead leading-[1.25] tracking-[-0.015em]">
              <p>{main.quote}</p>
            </blockquote>
            <figcaption className="mt-6">
              <span className="block font-medium">{main.author}</span>
              <span className="block text-ink-soft">{main.context}</span>
            </figcaption>
          </figure>
          {rest.length > 0 ? (
            <div data-reveal className="space-y-10 md:col-span-4 md:col-start-9">
              {rest.slice(0, 2).map((t) => (
                <figure key={t.id}>
                  <blockquote>
                    <p className="leading-relaxed">{t.quote}</p>
                  </blockquote>
                  <figcaption className="mt-3 text-small">
                    <span className="font-medium">{t.author}</span> <span className="text-ink-soft">· {t.context}</span>
                  </figcaption>
                </figure>
              ))}
            </div>
          ) : null}
        </div>
      </div>
    </section>
  );
}
