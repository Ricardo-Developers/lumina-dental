import { MediaImage } from "@/components/site/media-image";
import type { Testimonial } from "@/lib/content/home";
import type { HomeContent } from "@/lib/content/types";

/**
 * Cómo reservar: tres columnas iguales, una por paso. Cada una con foto
 * vertical y su texto, que abre con el verbo que da el orden.
 */
export function HowItWorksSection({ content }: { content: HomeContent["howItWorks"] }) {
  return (
    <section aria-labelledby="inicio-como" className="page-gutter py-(--section)">
      <div className="page-container">
        <h2 id="inicio-como" data-reveal className="max-w-[16ch] text-head leading-[1.05]">
          {content.heading}
        </h2>
        <ol className="mt-12 grid gap-10 md:mt-16 md:grid-cols-3 md:gap-6 lg:gap-8">
          {content.steps.map((step) => (
            <li key={step.runIn} data-reveal className="photo-hover">
              <div className="overflow-hidden">
                <MediaImage image={step.image} ratio="4/5" sizes="(min-width: 768px) 33vw, 100vw" />
              </div>
              <p className="mt-5 max-w-[34ch]">
                <strong className="block text-sub font-display font-normal leading-tight tracking-[-0.01em]">{step.runIn}</strong>
                <span className="mt-2 block">{step.text}</span>
              </p>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}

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
