import "server-only";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import { cache } from "react";
import { createSessionClient } from "@/lib/supabase/server";

export type StaffRole = "owner" | "admin" | "reception" | "dentist";

export type Staff = {
  userId: string;
  email: string;
  fullName: string;
  role: StaffRole;
  dentistId: string | null;
};

/** Quién usa el panel (una sola lectura por petición). null si no hay sesión o no es del equipo. */
export const getStaff = cache(async (): Promise<Staff | null> => {
  // El panel siempre se arma al momento (sesión, hora actual): nunca de antemano
  await connection();
  const supabase = await createSessionClient();
  const { data: auth } = await supabase.auth.getClaims();
  const uid = auth?.claims?.sub;
  if (!uid) return null;
  const { data } = await supabase.from("staff").select("user_id, full_name, email, role, dentist_id, active").eq("user_id", uid).maybeSingle();
  if (!data || !data.active) return null;
  return { userId: data.user_id, email: data.email, fullName: data.full_name, role: data.role, dentistId: data.dentist_id };
});

/** Exige sesión del equipo y, si se indica, uno de los roles. Si no, lleva a "Entrar" o al inicio del panel. */
export async function requireStaff(roles?: StaffRole[]): Promise<Staff> {
  const staff = await getStaff();
  if (!staff) redirect("/panel/entrar");
  if (roles && !roles.includes(staff.role)) redirect("/panel");
  return staff;
}

/** Permisos del panel por rol (las reglas de la base los vuelven a aplicar). */
export const CAN = {
  manageAppointments: (r: StaffRole) => r !== "dentist",
  managePatients: (r: StaffRole) => r !== "dentist",
  manageClinic: (r: StaffRole) => r === "owner" || r === "admin",
  manageSite: (r: StaffRole) => r === "owner" || r === "admin",
  manageUsers: (r: StaffRole) => r === "owner",
  viewActivity: (r: StaffRole) => r === "owner" || r === "admin",
  readMessages: (r: StaffRole) => r !== "dentist",
};
