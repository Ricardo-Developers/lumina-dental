import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { ServiceEditor, type ServiceForm } from "@/components/panel/clinic-editors";
import { PanelHeader } from "@/components/panel/ui";
import { CAN, requireStaff } from "@/lib/auth/staff";
import { getSiteShell } from "@/lib/content/site";
import { getImageOptions } from "@/lib/panel/media";
import { P } from "@/lib/panel/strings";
import { createSessionClient } from "@/lib/supabase/server";

export const metadata: Metadata = { title: P.clinic.services.title };

/** Datos privados y siempre frescos: la página espera sus datos (no se valida como instantánea). */
export const instant = false;

export default async function ServiceEditPage({ params }: PageProps<"/panel/tratamientos/[id]">) {
  const staff = await requireStaff();
  if (!CAN.manageClinic(staff.role)) return <p>{P.common.forbidden}</p>;
  const { id } = await params;
  const isNew = id === "nuevo";
  if (!isNew && !/^[0-9a-f-]{36}$/.test(id)) notFound();
  const [db, { settings }, images] = await Promise.all([createSessionClient(), getSiteShell(), getImageOptions()]);
  const [cats, service] = await Promise.all([
    db.from("service_categories").select("id, name").order("sort_order"),
    isNew ? Promise.resolve({ data: null }) : db.from("services").select("*").eq("id", id).maybeSingle(),
  ]);
  if (!isNew && !service.data) notFound();
  const s = service.data as Record<string, unknown> | null;
  const details = (s?.details ?? {}) as Partial<ServiceForm["details"]>;
  const initial: ServiceForm = s
    ? {
        id: s.id as string,
        name: s.name as string,
        slug: s.slug as string,
        category_id: s.category_id as string,
        summary: s.summary as string,
        description: s.description as string,
        details: { forWho: details.forWho ?? [], includes: details.includes ?? [], steps: details.steps ?? [], faqs: details.faqs ?? [] },
        duration_minutes: s.duration_minutes as number,
        buffer_before_minutes: s.buffer_before_minutes as number,
        buffer_after_minutes: s.buffer_after_minutes as number,
        price_from: s.price_from === null ? null : Number(s.price_from),
        price_note: s.price_note as string,
        image_path: (s.image_path as string | null) ?? null,
        bookable: s.bookable as boolean,
        active: s.active as boolean,
        sort_order: s.sort_order as number,
      }
    : {
        id: null,
        name: "",
        slug: "",
        category_id: cats.data?.[0]?.id ?? "",
        summary: "",
        description: "",
        details: { forWho: [], includes: [], steps: [], faqs: [] },
        duration_minutes: 45,
        buffer_before_minutes: 0,
        buffer_after_minutes: 10,
        price_from: null,
        price_note: "",
        image_path: null,
        bookable: true,
        active: false,
        sort_order: 99,
      };

  return (
    <div className="space-y-6">
      <Link href="/panel/tratamientos" className="inline-flex min-h-11 items-center gap-2 text-small font-medium text-ink-soft hover:text-ink">
        <ArrowLeft aria-hidden className="size-4" />
        {P.clinic.services.title}
      </Link>
      <PanelHeader title={isNew ? P.clinic.services.new : initial.name} />
      <ServiceEditor key={initial.id ?? "nuevo"} initial={initial} categories={cats.data ?? []} images={images} currency={settings.currency} />
    </div>
  );
}
