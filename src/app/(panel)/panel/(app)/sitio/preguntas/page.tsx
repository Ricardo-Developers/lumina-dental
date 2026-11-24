import type { Metadata } from "next";
import { FaqsEditor } from "@/components/panel/content-lists";
import { PanelHeader } from "@/components/panel/ui";
import { CAN, requireStaff } from "@/lib/auth/staff";
import { getSitePage } from "@/lib/content/pages";
import { P } from "@/lib/panel/strings";
import { createSessionClient } from "@/lib/supabase/server";

export const metadata: Metadata = { title: P.content.faqs.title };

/** Datos privados y siempre frescos: la página espera sus datos (no se valida como instantánea). */
export const instant = false;

export default async function FaqsAdmin() {
  const staff = await requireStaff();
  if (!CAN.manageSite(staff.role)) return <p>{P.common.forbidden}</p>;
  const [db, page] = await Promise.all([createSessionClient(), getSitePage("preguntas")]);
  const { data } = await db.from("faqs").select("id, question, answer, category, active").order("sort_order");
  return (
    <div className="space-y-6">
      <PanelHeader title={P.content.faqs.title} lead={P.content.faqs.lead} />
      <FaqsEditor initial={data ?? []} categories={Object.entries(page.categories).map(([value, label]) => ({ value, label }))} />
    </div>
  );
}
