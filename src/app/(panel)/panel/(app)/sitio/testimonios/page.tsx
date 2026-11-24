import type { Metadata } from "next";
import { TestimonialsEditor } from "@/components/panel/content-lists";
import { PanelHeader } from "@/components/panel/ui";
import { CAN, requireStaff } from "@/lib/auth/staff";
import { P } from "@/lib/panel/strings";
import { createSessionClient } from "@/lib/supabase/server";

export const metadata: Metadata = { title: P.content.testimonials.title };

/** Datos privados y siempre frescos: la página espera sus datos (no se valida como instantánea). */
export const instant = false;

export default async function TestimonialsAdmin() {
  const staff = await requireStaff();
  if (!CAN.manageSite(staff.role)) return <p>{P.common.forbidden}</p>;
  const db = await createSessionClient();
  const { data } = await db.from("testimonials").select("id, author, context, quote, is_sample, active").order("sort_order");
  return (
    <div className="space-y-6">
      <PanelHeader title={P.content.testimonials.title} lead={P.content.testimonials.lead} />
      <TestimonialsEditor initial={data ?? []} />
    </div>
  );
}
