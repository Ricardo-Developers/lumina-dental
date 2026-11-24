import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { PanelHeader } from "@/components/panel/ui";
import { CAN, requireStaff } from "@/lib/auth/staff";
import { P } from "@/lib/panel/strings";
import { createSessionClient } from "@/lib/supabase/server";

export const metadata: Metadata = { title: P.clinic.dentists.title };

/** Datos privados y siempre frescos: la página espera sus datos (no se valida como instantánea). */
export const instant = false;

export default async function DentistsPage() {
  const staff = await requireStaff();
  if (!CAN.manageClinic(staff.role)) return <p>{P.common.forbidden}</p>;
  const db = await createSessionClient();
  const { data } = await db.from("dentists").select("id, name, title, specialty, photo_path, active, accepts_online_booking").order("sort_order");
  return (
    <div className="space-y-6">
      <PanelHeader
        title={P.clinic.dentists.title}
        lead={P.clinic.dentists.lead}
        actions={
          <Button asChild className="gap-2 px-5">
            <Link href="/panel/especialistas/nuevo">
              <Plus aria-hidden className="size-4" />
              {P.clinic.dentists.new}
            </Link>
          </Button>
        }
      />
      <ul className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
        {(data ?? []).map((d) => (
          <li key={d.id}>
            <Link href={`/panel/especialistas/${d.id}`} className="flex items-center gap-4 rounded-[1.25rem] bg-paper-2 p-4 hover:bg-paper-3">
              <span className="relative block size-16 shrink-0 overflow-hidden rounded-full bg-(--tint-1)">
                {d.photo_path ? <Image src={d.photo_path} alt="" fill sizes="64px" className="object-cover object-[50%_15%] mix-blend-multiply" /> : null}
              </span>
              <span className="min-w-0">
                <span className="block truncate font-display text-[1.25rem] leading-tight">
                  {d.title} {d.name}
                </span>
                <span className="block truncate text-small text-ink-soft">{d.specialty}</span>
                <span className="mt-1 block text-[0.8125rem] text-ink-soft">{d.active ? P.common.active : P.common.inactive}</span>
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}
