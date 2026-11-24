import type { Metadata } from "next";
import { BookingSettingsForm } from "@/components/panel/config-ui";
import { PanelHeader } from "@/components/panel/ui";
import { CAN, requireStaff } from "@/lib/auth/staff";
import { P } from "@/lib/panel/strings";
import { createSessionClient } from "@/lib/supabase/server";

export const metadata: Metadata = { title: P.booking.title };

/** Datos privados y siempre frescos: la página espera sus datos (no se valida como instantánea). */
export const instant = false;

export default async function BookingSettingsPage() {
  const staff = await requireStaff();
  if (!CAN.manageClinic(staff.role)) return <p>{P.common.forbidden}</p>;
  const db = await createSessionClient();
  const { data } = await db.from("booking_settings").select("timezone, slot_step_minutes, min_notice_minutes, max_advance_days, max_future_per_phone, cancel_window_hours, auto_confirm").eq("id", 1).single();
  if (!data) return <p>{P.common.error}</p>;
  return (
    <div className="space-y-6">
      <PanelHeader title={P.booking.title} lead={P.booking.lead} />
      <BookingSettingsForm initial={data} />
    </div>
  );
}
