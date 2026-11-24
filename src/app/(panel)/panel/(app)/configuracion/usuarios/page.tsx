import type { Metadata } from "next";
import { InviteForm, StaffRow } from "@/components/panel/config-ui";
import { PanelHeader } from "@/components/panel/ui";
import { CAN, requireStaff } from "@/lib/auth/staff";
import { P } from "@/lib/panel/strings";
import { createSessionClient } from "@/lib/supabase/server";

export const metadata: Metadata = { title: P.users.title };

/** Datos privados y siempre frescos: la página espera sus datos (no se valida como instantánea). */
export const instant = false;

export default async function UsersPage() {
  const staff = await requireStaff();
  if (!CAN.manageUsers(staff.role)) return <p>{P.common.forbidden}</p>;
  const db = await createSessionClient();
  const [users, dentists] = await Promise.all([
    db.from("staff").select("user_id, full_name, email, role, dentist_id, active").order("created_at"),
    db.from("dentists").select("id, title, name").order("sort_order"),
  ]);
  const dentistOptions = (dentists.data ?? []).map((d) => ({ id: d.id, name: `${d.title} ${d.name}` }));
  return (
    <div className="space-y-6">
      <PanelHeader title={P.users.title} lead={P.users.lead} />
      <InviteForm dentists={dentistOptions} />
      <ul className="space-y-3">
        {(users.data ?? []).map((u) => (
          <StaffRow
            key={u.user_id}
            isSelf={u.user_id === staff.userId}
            dentists={dentistOptions}
            user={{ userId: u.user_id, name: u.full_name, email: u.email, role: u.role, dentistId: u.dentist_id, active: u.active }}
          />
        ))}
      </ul>
    </div>
  );
}
