import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { SearchBox } from "@/components/panel/search-box";
import { PanelHeader } from "@/components/panel/ui";
import { CAN, requireStaff } from "@/lib/auth/staff";
import { fill } from "@/lib/content/format";
import { getSiteShell } from "@/lib/content/site";
import { P } from "@/lib/panel/strings";
import { createSessionClient } from "@/lib/supabase/server";

export const metadata: Metadata = { title: P.patients.title };

/** Datos privados y siempre frescos: la página espera sus datos (no se valida como instantánea). */
export const instant = false;

/** Pacientes: búsqueda por nombre o teléfono, con cantidad de citas y la última. */
export default async function PatientsPage({ searchParams }: PageProps<"/panel/pacientes">) {
  const staff = await requireStaff();
  if (!CAN.managePatients(staff.role)) return <p>{P.common.forbidden}</p>;
  const [sp, { settings }, db] = await Promise.all([searchParams, getSiteShell(), createSessionClient()]);
  const q = typeof sp.q === "string" ? sp.q.trim().slice(0, 60) : "";
  let query = db.from("patients").select("id, full_name, phone, email, appointments(starts_at, status)").order("full_name").limit(100);
  if (q) {
    const digits = q.replace(/\D/g, "");
    query = digits.length >= 4 ? query.ilike("phone_normalized", `%${digits}%`) : query.ilike("full_name", `%${q.replace(/[%,()]/g, " ")}%`);
  }
  const { data } = await query;
  const rows = (data ?? []).map((p) => {
    const appts = (p.appointments ?? []) as { starts_at: string; status: string }[];
    const last = appts.filter((a) => a.status !== "cancelled").map((a) => a.starts_at).sort().at(-1);
    return { id: p.id, name: p.full_name, phone: p.phone, email: p.email, visits: appts.filter((a) => a.status !== "cancelled").length, last };
  });
  const date = (iso: string) => new Intl.DateTimeFormat(settings.locale, { dateStyle: "medium", timeZone: settings.timezone }).format(new Date(iso));

  return (
    <div className="space-y-6">
      <PanelHeader title={P.patients.title} lead={P.patients.lead} />
      <Suspense>
        <SearchBox placeholder={P.patients.search} />
      </Suspense>
      {rows.length === 0 ? (
        <p className="rounded-[1.25rem] bg-paper-2 p-6 text-ink-soft">{P.patients.empty}</p>
      ) : (
        <div className="overflow-x-auto rounded-[1.25rem] bg-paper-2">
          <table className="w-full min-w-[40rem] text-left text-small">
            <caption className="sr-only">{fill(P.patients.showing, { n: rows.length })}</caption>
            <thead className="text-ink-soft">
              <tr>
                {(["name", "phone", "email", "visits", "last"] as const).map((k) => (
                  <th key={k} scope="col" className="px-4 pt-3 pb-2 font-normal">
                    {P.patients.columns[k]}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {rows.map((r) => (
                <tr key={r.id} className="border-t border-paper hover:bg-paper-3">
                  <td className="px-4 py-3">
                    <Link href={`/panel/pacientes/${r.id}`} className="font-medium underline-offset-4 hover:underline">
                      {r.name}
                    </Link>
                  </td>
                  <td className="tabular px-4 py-3">{r.phone}</td>
                  <td className="px-4 py-3 break-all text-ink-soft">{r.email ?? ""}</td>
                  <td className="tabular px-4 py-3">{r.visits}</td>
                  <td className="px-4 py-3 text-ink-soft">{r.last ? date(r.last) : ""}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
