import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import type { Json } from "@/components/panel/content-editor";
import { PageEditor } from "@/components/panel/site-editors";
import { PanelHeader } from "@/components/panel/ui";
import { CAN, requireStaff } from "@/lib/auth/staff";
import { withDefaults } from "@/lib/content/defaults";
import { PAGE_SLUGS } from "@/lib/content/page-types";
import { PAGE_NAMES, orderLike } from "@/lib/panel/field-labels";
import { getImageOptions } from "@/lib/panel/media";
import { P } from "@/lib/panel/strings";
import { createSessionClient } from "@/lib/supabase/server";
import { seedHome } from "@/seed/pages";
import { seedSitePages } from "@/seed/site-pages";

export const metadata: Metadata = { title: P.site.pages.title };

/** Dirección pública de cada página (las que no son una página, como "errores", no tienen). */
const PUBLIC: Record<string, string | null> = { inicio: "/", reservar: "/reservar", cita: null, errores: null, asistente: "/" };

/** Datos privados y siempre frescos: la página espera sus datos (no se valida como instantánea). */
export const instant = false;

export default async function PageEdit({ params }: PageProps<"/panel/sitio/paginas/[slug]">) {
  const staff = await requireStaff();
  if (!CAN.manageSite(staff.role)) return <p>{P.common.forbidden}</p>;
  const { slug } = await params;
  if (!(slug in PAGE_NAMES)) notFound();
  const key = (Object.keys(PAGE_SLUGS) as (keyof typeof PAGE_SLUGS)[]).find((k) => PAGE_SLUGS[k] === slug);
  const seed = slug === "inicio" ? seedHome : key ? seedSitePages[key] : null;
  if (!seed) notFound();
  const [db, images] = await Promise.all([createSessionClient(), getImageOptions()]);
  const { data } = await db.from("pages").select("sections").eq("slug", slug).maybeSingle();
  // La semilla completa lo que falte: el editor siempre muestra todos los campos
  const initial = orderLike(seed as Record<string, unknown>, withDefaults(seed, data?.sections ?? {}) as unknown as Record<string, Json>);
  const publicHref = slug in PUBLIC ? PUBLIC[slug]! : `/${slug}`;

  return (
    <div className="space-y-6">
      <Link href="/panel/sitio/paginas" className="inline-flex min-h-11 items-center gap-2 text-small font-medium text-ink-soft hover:text-ink">
        <ArrowLeft aria-hidden className="size-4" />
        {P.site.pages.title}
      </Link>
      <PanelHeader title={PAGE_NAMES[slug]!} />
      <PageEditor slug={slug} initial={initial} images={images} publicHref={publicHref} />
    </div>
  );
}
