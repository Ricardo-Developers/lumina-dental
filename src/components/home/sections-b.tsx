import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { MediaImage } from "@/components/site/media-image";
import { VideoLoop } from "@/components/site/video-loop";
import type { DentistCard, Testimonial } from "@/lib/content/home";
import type { HomeContent } from "@/lib/content/types";

/**
 * Equipo: "Wide photo, colour tile, facts". Foto ancha con un bloque de
 * papel en la esquina; a su lado, un campo verde con los especialistas;
 * debajo, cuatro datos en pares etiqueta-valor.
 */
export function TeamSection({ content, dentists }: { content: HomeContent["team"]; dentists: DentistCard[] }) {
  return (
    <section aria-labelledby="inicio-equipo" className="page-gutter py-(--section)">
      <div className="page-container">
      <h2 id="inicio-equipo" data-reveal className="text-head leading-[1.05]">
        {content.heading}
      </h2>
      <p data-reveal className="mt-6 max-w-[48ch] text-lead leading-snug">{content.lead}</p>

      <div className="mt-14 grid grid-cols-12 gap-4 md:mt-18">
        <div data-reveal="image" className="relative col-span-12 overflow-hidden lg:col-span-8">
          {content.video ? (
            <VideoLoop
              mp4={content.video.mp4}
              webm={content.video.webm}
              poster={content.video.poster}
              label={content.video.label}
              className="block w-full"
              style={{ aspectRatio: "16/10" }}
            />
          ) : (
            <MediaImage image={content.image} ratio="16/10" sizes="(min-width: 1024px) 66vw, 100vw" />
          )}
          <p className="bg-paper p-5 md:absolute md:top-0 md:right-0 md:w-80">{content.overlay}</p>
        </div>

        <div className="col-span-12 flex flex-col gap-4 lg:col-span-4">
          <div data-field="brand" data-reveal className="flex flex-1 flex-col justify-between gap-8 bg-brand p-6 text-brand-ink md:p-8">
            <ul className="space-y-5">
              {dentists.map((d) => (
                <li key={d.slug}>
                  <Link href={`/equipo/${d.slug}`} className="group block min-h-11">
                    <span className="block font-display text-sub leading-tight tracking-[-0.01em] group-hover:underline group-hover:underline-offset-4">
                      {d.title} {d.name}
                    </span>
                    <span className="block text-small text-brand-muted">{d.specialty}</span>
                  </Link>
                </li>
              ))}
            </ul>
            <Link href="/equipo" className="inline-flex min-h-11 items-center gap-2 font-medium underline-offset-4 hover:underline">
              {content.linkLabel} <ArrowRight aria-hidden className="size-4" />
            </Link>
          </div>
          <dl data-reveal className="grid grid-cols-2 gap-x-4 gap-y-5 pt-2">
            {content.facts.map((f) => (
              <div key={f.label}>
                <dt className="text-small text-ink-soft">{f.label}</dt>
                <dd className="mt-1 leading-snug">{f.value}</dd>
              </div>
            ))}
          </dl>
        </div>
      </div>
      </div>
    </section>
  );
}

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
