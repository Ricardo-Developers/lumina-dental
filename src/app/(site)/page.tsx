import Link from "next/link";
import { Button } from "@/components/ui/button";
import { getSiteShell } from "@/lib/content/site";

/**
 * Inicio provisional (fase 1): muestra el nombre, el eslogan y la acción
 * principal desde el contenido. La portada con video llega en la fase 3.
 */
export default async function HomePage() {
  const { settings } = await getSiteShell();

  return (
    <section className="page-gutter flex min-h-[70svh] flex-col justify-end gap-8 py-20">
      <h1 className="max-w-[16ch] text-display">{settings.tagline}</h1>
      <p className="max-w-[52ch] text-lead text-ink-soft">{settings.description}</p>
      <div>
        <Button asChild size="lg">
          <Link href="/reservar">{settings.labels.book}</Link>
        </Button>
      </div>
    </section>
  );
}
