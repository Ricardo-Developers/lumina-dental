import type { Metadata } from "next";
import { FONT_OPTIONS } from "@/config/font-options";
import type { Json } from "@/components/panel/content-editor";
import { SettingsEditor, ThemeEditor } from "@/components/panel/site-editors";
import { PanelHeader } from "@/components/panel/ui";
import { CAN, requireStaff } from "@/lib/auth/staff";
import { withDefaults } from "@/lib/content/defaults";
import { readTheme } from "@/lib/content/theme";
import { orderLike } from "@/lib/panel/field-labels";
import { getImageOptions } from "@/lib/panel/media";
import { P } from "@/lib/panel/strings";
import { createSessionClient } from "@/lib/supabase/server";
import { seedSettings } from "@/seed/site";

export const metadata: Metadata = { title: P.site.general.title };

/** Datos privados y siempre frescos: la página espera sus datos (no se valida como instantánea). */
export const instant = false;

export default async function GeneralSettings() {
  const staff = await requireStaff();
  if (!CAN.manageSite(staff.role)) return <p>{P.common.forbidden}</p>;
  const [db, images] = await Promise.all([createSessionClient(), getImageOptions()]);
  const { data } = await db.from("site_settings").select("data, theme").eq("id", 1).single();
  const { timezone, ...seed } = seedSettings;
  void timezone;
  const initial = orderLike(seed as Record<string, unknown>, withDefaults(seed, data?.data ?? {}) as unknown as Record<string, Json>);
  return (
    <div className="space-y-8">
      <PanelHeader title={P.site.general.title} lead={P.site.general.lead} />
      <ThemeEditor initial={readTheme(data?.theme)} fonts={Object.entries(FONT_OPTIONS).map(([value, f]) => ({ value, label: f.label }))} images={images} />
      <SettingsEditor initial={initial} images={images} />
    </div>
  );
}
