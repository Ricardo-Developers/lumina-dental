import Link from "next/link";
import { MediaImage } from "@/components/site/media-image";
import type { PersonRef } from "@/lib/content/pages";

const TINTS = ["var(--tint-1)", "var(--tint-2)", "var(--tint-3)"];

/**
 * Especialista en tarjeta: retrato sobre un tono suave (la foto tiene fondo
 * blanco y `mix-blend-multiply` lo funde), nombre y especialidad.
 */
export function PersonCard({ person, index = 0, compact = false }: { person: PersonRef; index?: number; compact?: boolean }) {
  return (
    <Link href={`/equipo/${person.slug}`} className="group block">
      <div className="photo-hover overflow-hidden rounded-[1.25rem]" style={{ backgroundColor: TINTS[index % TINTS.length] }}>
        {person.photoPath ? (
          <MediaImage
            image={{ src: person.photoPath, alt: `${person.title} ${person.name}` }}
            ratio={compact ? "1/1" : "4/5"}
            sizes="(min-width: 1024px) 25vw, 50vw"
            className="mix-blend-multiply"
          />
        ) : (
          <div className={compact ? "aspect-square" : "aspect-[4/5]"} />
        )}
      </div>
      <h3 className={`mt-4 leading-tight group-hover:underline group-hover:underline-offset-4 ${compact ? "text-[1.25rem]" : "text-[1.625rem]"}`}>
        {person.title} {person.name}
      </h3>
      <p className="mt-1 text-small font-medium text-brand">{person.specialty}</p>
    </Link>
  );
}
