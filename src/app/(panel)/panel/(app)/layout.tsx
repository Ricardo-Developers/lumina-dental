import { cookies } from "next/headers";
import { Suspense } from "react";
import { PanelNav } from "@/components/panel/panel-nav";
import { requireStaff } from "@/lib/auth/staff";
import { navFor } from "@/lib/panel/nav";
import { P } from "@/lib/panel/strings";
import { createSessionClient } from "@/lib/supabase/server";

/** El panel siempre espera al servidor: es privado y depende de la sesión. */
export const instant = false;

function PanelSkeleton() {
  return (
    <div className="flex min-h-dvh bg-paper" aria-busy="true">
      <div className="hidden w-64 shrink-0 bg-paper-2 lg:block" />
      <div className="flex-1 p-6 motion-safe:animate-pulse lg:p-10">
        <div className="h-10 w-64 rounded-[0.875rem] bg-paper-2" />
        <div className="mt-8 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {Array.from({ length: 4 }, (_, i) => (
            <div key={i} className="h-28 rounded-[1.25rem] bg-paper-2" />
          ))}
        </div>
      </div>
    </div>
  );
}

async function Frame({ children }: { children: React.ReactNode }) {
  const staff = await requireStaff();
  const [store, supabase] = await Promise.all([cookies(), createSessionClient()]);
  const dark = store.get("panel-theme")?.value === "dark";
  const { count } = await supabase.from("messages").select("id", { count: "exact", head: true }).eq("status", "new");

  return (
    <div data-panel-root className={`${dark ? "dark " : ""}flex min-h-dvh flex-col bg-paper text-ink lg:flex-row`}>
      <a
        href="#panel-contenido"
        className="sr-only z-60 rounded-full bg-gold px-5 py-3 font-medium text-gold-ink focus:not-sr-only focus:fixed focus:top-3 focus:left-3"
      >
        {P.skip}
      </a>
      <PanelNav groups={navFor(staff.role)} name={staff.fullName} roleLabel={P.roles[staff.role]} badges={{ messages: count ?? 0 }} dark={dark} />
      <main id="panel-contenido" tabIndex={-1} className="min-w-0 flex-1 px-4 py-6 outline-none sm:px-6 lg:px-10 lg:py-10">
        {children}
      </main>
    </div>
  );
}

export default function PanelLayout({ children }: LayoutProps<"/panel">) {
  return (
    <Suspense fallback={<PanelSkeleton />}>
      <Frame>{children}</Frame>
    </Suspense>
  );
}
