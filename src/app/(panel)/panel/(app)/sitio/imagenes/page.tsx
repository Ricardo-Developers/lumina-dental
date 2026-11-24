import type { Metadata } from "next";
import { MediaLibrary } from "@/components/panel/media-library";
import { PanelHeader } from "@/components/panel/ui";
import { CAN, requireStaff } from "@/lib/auth/staff";
import { getImageOptions } from "@/lib/panel/media";
import { P } from "@/lib/panel/strings";
import { createSessionClient } from "@/lib/supabase/server";

export const metadata: Metadata = { title: P.content.media.title };

/** Datos privados y siempre frescos: la página espera sus datos (no se valida como instantánea). */
export const instant = false;

export default async function MediaAdmin() {
  const staff = await requireStaff();
  if (!CAN.manageSite(staff.role)) return <p>{P.common.forbidden}</p>;
  const [db, all] = await Promise.all([createSessionClient(), getImageOptions()]);
  const { data } = await db.from("media").select("id, path, alt, width, height").order("created_at", { ascending: false });
  const own = data ?? [];
  const ownPaths = new Set(own.map((o) => o.path));
  return (
    <div className="space-y-6">
      <PanelHeader title={P.content.media.title} lead={P.content.media.lead} />
      <MediaLibrary own={own} bundled={all.filter((i) => !ownPaths.has(i.path))} />
    </div>
  );
}
