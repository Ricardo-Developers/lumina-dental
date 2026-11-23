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
      <h2 id="inicio-equipo" className="text-head leading-none">
        {content.heading}
      </h2>
      <p className="mt-6 max-w-[48ch] text-lead leading-snug">{content.lead}</p>

      <div className="mt-14 grid grid-cols-12 gap-4 md:mt-18">
        <div className="relative col-span-12 lg:col-span-8">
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
          <div data-field="brand" className="flex flex-1 flex-col justify-between gap-8 bg-brand p-6 text-brand-ink md:p-8">
            <ul className="space-y-5">
              {dentists.map((d) => (
                <li key={d.slug}>
                  <Link href={`/equipo/${d.slug}`} className="group block min-h-11">
                    <span className="block font-display text-sub leading-tight tracking-[-0.02em] group-hover:underline group-hover:underline-offset-4">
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
          <dl className="grid grid-cols-2 gap-x-4 gap-y-5 pt-2">
            {content.facts.map((f) => (
              <div key={f.label}>
                <dt className="text-small text-ink-soft">{f.label}</dt>
                <dd className="mt-1 leading-snug">{f.value}</dd>
              </div>
            ))}
          </dl>
        </div>
      </div>
    </section>
  );
}

type StepContent = HomeContent["howItWorks"]["steps"][number];

function Step({ step, className }: { step: StepContent; className?: string }) {
  return (
    <p className={className}>
      <strong className="font-medium">{step.runIn}</strong> {step.text}
    </p>
  );
}

/**
 * Cómo reservar: "Photographs down a diagonal". Tres fotos de tamaños
 * distintos que bajan en diagonal; cada texto abre con una frase que da
 * el orden (sin numeraciones).
 */
export function HowItWorksSection({ content }: { content: HomeContent["howItWorks"] }) {
  const [a, b, c] = content.steps;
  if (!a || !b || !c) return null;

  return (
    <section aria-labelledby="inicio-como" className="page-gutter py-(--section)">
      <div className="grid grid-cols-12 gap-x-4 gap-y-6">
        {/* Primera etapa + titular */}
        <div className="col-span-12 md:col-span-4">
          <MediaImage image={a.image} ratio="3/4" sizes="(min-width: 768px) 33vw, 100vw" />
        </div>
        <div className="col-span-12 md:col-span-6 md:col-start-6 md:flex md:flex-col md:justify-between lg:col-span-5 lg:col-start-7">
          <h2 id="inicio-como" className="order-first text-head leading-none max-md:-mt-2 md:mb-10">
            {content.heading}
          </h2>
          <Step step={a} className="max-w-[36ch] md:mb-auto" />
        </div>

        {/* Segunda etapa: cuadrada, más abajo y más a la derecha */}
        <div className="col-span-8 col-start-5 mt-10 md:col-span-3 md:col-start-6 md:mt-[140px]">
          <MediaImage image={b.image} ratio="1/1" sizes="(min-width: 768px) 25vw, 66vw" />
        </div>
        <Step step={b} className="col-span-12 max-w-[36ch] md:col-span-3 md:col-start-9 md:mt-[140px]" />

        {/* Tercera etapa: horizontal, al final de la diagonal; el texto a su izquierda */}
        <Step step={c} className="col-span-12 max-w-[36ch] md:col-span-3 md:col-start-5 md:row-start-4 md:mt-[100px] md:self-start md:text-right" />
        <div className="col-span-10 mt-10 md:col-span-5 md:col-start-8 md:row-start-4 md:mt-[100px]">
          <MediaImage image={c.image} ratio="16/10" sizes="(min-width: 768px) 42vw, 80vw" />
        </div>
      </div>
    </section>
  );
}

/**
 * Testimonio: "Portrait and offset quotation". Una foto vertical del
 * tratamiento (nunca la cara de un desconocido presentada como el paciente)
 * y la cita, desplazada hacia abajo; una foto pequeña de detalle debajo.
 */
export function TestimonialSection({ content, testimonial }: { content: HomeContent["testimonial"]; testimonial: Testimonial | undefined }) {
  if (!testimonial) return null;
  return (
    <section className="page-gutter py-(--section)">
      <div className="grid grid-cols-12 gap-x-4 gap-y-8">
        <div className="col-span-9 md:col-span-4 md:col-start-2">
          <MediaImage image={content.image} ratio="3/4" sizes="(min-width: 768px) 33vw, 75vw" />
        </div>
        <figure className="col-span-12 md:col-span-6 md:col-start-7 md:mt-[120px]">
          <blockquote className="max-w-[26ch] text-lead leading-[1.2] tracking-[-0.015em]">
            <p>{testimonial.quote}</p>
          </blockquote>
          <figcaption className="mt-8">
            <span className="block font-medium">{testimonial.author}</span>
            <span className="block text-ink-soft">{testimonial.context}</span>
          </figcaption>
          <div className="mt-12 ml-auto w-[44%] md:mt-24 md:ml-[50%] md:w-1/3">
            <MediaImage image={content.detailImage} ratio="1/1" sizes="(min-width: 768px) 16vw, 44vw" />
          </div>
        </figure>
      </div>
    </section>
  );
}
