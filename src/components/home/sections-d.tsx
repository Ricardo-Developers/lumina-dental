import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import { MediaImage } from "@/components/site/media-image";
import type { DentistCard } from "@/lib/content/home";
import type { HomeContent } from "@/lib/content/types";

/**
 * Cifras: números grandes en serifa con su unidad, una etiqueta y una nota.
 * Solo los años vienen del contenido (año de fundación); especialistas,
 * tratamientos y sedes se cuentan desde la base: nada inventado.
 */
export function StatsSection({
  content,
  year,
  counts,
}: {
  content: HomeContent["stats"];
  year: number;
  counts: { dentists: number; services: number; locations: number };
}) {
  const value = (kind: HomeContent["stats"]["items"][number]["kind"]) =>
    kind === "years" ? Math.max(1, year - content.foundedYear) : counts[kind];

  return (
    <section aria-label={content.items.map((i) => `${value(i.kind)} ${i.unit}`).join(", ")} className="page-gutter py-(--section)">
      <dl className="page-container grid gap-10 sm:grid-cols-2 lg:grid-cols-4 lg:gap-0">
        {content.items.map((item, i) => (
          <div key={item.kind} data-reveal className={`lg:px-8 ${i === 0 ? "lg:pl-0" : "lg:border-l lg:border-paper-3"}`}>
            <dt className="sr-only">{item.label}</dt>
            <dd>
              <p className="flex items-baseline gap-2 font-display text-brand">
                <span className="tabular text-[clamp(3.25rem,2rem+3.4vw,4.75rem)] leading-none tracking-[-0.02em]">{value(item.kind)}</span>
                <span className="text-[1.5rem]">{item.unit}</span>
              </p>
              <p className="mt-4 font-medium">{item.label}</p>
              <p className="mt-1 max-w-[30ch] text-small leading-relaxed text-ink-soft">{item.text}</p>
            </dd>
          </div>
        ))}
      </dl>
    </section>
  );
}

const TINTS = ["var(--tint-1)", "var(--tint-2)", "var(--tint-3)"];

/**
 * Equipo: retratos sobre fondos de tonos suaves (la del centro más abajo),
 * con nombre, especialidad y una línea de presentación. Las fotos tienen
 * fondo blanco: `mix-blend-multiply` lo funde con el tono de la tarjeta.
 */
export function TeamSection({ content, dentists }: { content: HomeContent["team"]; dentists: DentistCard[] }) {
  return (
    <section aria-labelledby="inicio-equipo" className="page-gutter pb-(--section)">
      <div className="page-container">
        <div className="flex flex-wrap items-end justify-between gap-x-10 gap-y-5">
          <div>
            <h2 id="inicio-equipo" data-reveal className="max-w-[18ch] text-head leading-[1.05]">
              {content.heading}
            </h2>
            <p data-reveal className="mt-5 max-w-[48ch] text-ink-soft">
              {content.text}
            </p>
          </div>
          <Link
            href="/equipo"
            className="inline-flex min-h-11 items-center gap-2 font-medium text-brand underline decoration-1 underline-offset-[6px] hover:decoration-2"
          >
            {content.linkLabel} <ArrowUpRight aria-hidden className="size-4" />
          </Link>
        </div>

        <ul className="mt-12 grid gap-6 sm:grid-cols-2 md:mt-16 lg:grid-cols-3 lg:gap-8">
          {dentists.map((d, i) => (
            <li key={d.slug} data-reveal className={i % 3 === 1 ? "lg:mt-16" : ""}>
              <Link href={`/equipo/${d.slug}`} className="group block">
                <div
                  className="photo-hover overflow-hidden rounded-[1.25rem]"
                  style={{ backgroundColor: TINTS[i % TINTS.length] }}
                >
                  {d.photoPath ? (
                    <MediaImage
                      image={{ src: d.photoPath, alt: `${d.title} ${d.name}` }}
                      ratio="4/5"
                      sizes="(min-width: 1024px) 30vw, (min-width: 640px) 50vw, 100vw"
                      className="mix-blend-multiply"
                    />
                  ) : (
                    <div className="aspect-[4/5]" />
                  )}
                </div>
                <h3 className="mt-5 text-[1.625rem] leading-tight group-hover:underline group-hover:underline-offset-4">
                  {d.title} {d.name}
                </h3>
                <p className="mt-1 font-medium text-brand">{d.specialty}</p>
                <p className="mt-2 line-clamp-3 max-w-[40ch] text-small leading-relaxed text-ink-soft">{d.bio}</p>
              </Link>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
