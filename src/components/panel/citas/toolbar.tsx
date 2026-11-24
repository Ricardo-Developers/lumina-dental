"use client";

import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useEffect, useState } from "react";
import { ChevronLeft, ChevronRight, Search } from "lucide-react";
import { P } from "@/lib/panel/strings";

type Option = { id: string; name: string };

/** Vista, fechas, filtros y búsqueda. Todo vive en la dirección: se puede compartir o recargar. */
export function CitasToolbar({
  view,
  label,
  prev,
  next,
  today,
  locations,
  dentists,
  showDentistFilter,
}: {
  view: "lista" | "dia" | "semana" | "mes";
  label: string;
  prev: string;
  next: string;
  today: string;
  locations: Option[];
  dentists: Option[];
  showDentistFilter: boolean;
}) {
  const router = useRouter();
  const path = usePathname();
  const params = useSearchParams();
  const [q, setQ] = useState(params.get("q") ?? "");

  const href = (patch: Record<string, string | null>) => {
    const sp = new URLSearchParams(params);
    for (const [k, v] of Object.entries(patch)) {
      if (v) sp.set(k, v);
      else sp.delete(k);
    }
    return `${path}?${sp}`;
  };

  // Búsqueda: espera a que dejes de escribir
  useEffect(() => {
    if ((params.get("q") ?? "") === q) return;
    const t = window.setTimeout(() => router.replace(href({ q: q || null }), { scroll: false }), 350);
    return () => window.clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- solo cuando cambia lo escrito
  }, [q]);

  const select = "h-11 rounded-full bg-paper-2 px-4 text-small outline-none focus-visible:ring-2 focus-visible:ring-brand";
  const views = ["dia", "semana", "mes", "lista"] as const;

  return (
    <div className="space-y-3 print:hidden">
      <div className="flex flex-wrap items-center gap-2">
        <div role="tablist" aria-label="Vista" className="inline-flex rounded-full bg-paper-2 p-1">
          {views.map((v) => (
            <Link
              key={v}
              role="tab"
              aria-selected={view === v}
              href={href({ vista: v })}
              scroll={false}
              className={`inline-flex min-h-9 items-center rounded-full px-4 text-small font-medium transition-colors duration-(--dur-tap) ${view === v ? "bg-paper text-ink shadow-[0_1px_2px_rgb(0_0_0/0.08)]" : "text-ink-soft hover:text-ink"}`}
            >
              {P.appts.views[v]}
            </Link>
          ))}
        </div>
        <div className="inline-flex items-center gap-1">
          <Link href={href({ fecha: prev })} scroll={false} aria-label={P.appts.prev} className="grid size-11 place-items-center rounded-full hover:bg-paper-2">
            <ChevronLeft aria-hidden className="size-5" />
          </Link>
          <Link href={href({ fecha: today })} scroll={false} className="inline-flex min-h-11 items-center rounded-full px-4 text-small font-medium hover:bg-paper-2">
            {P.appts.today}
          </Link>
          <Link href={href({ fecha: next })} scroll={false} aria-label={P.appts.next} className="grid size-11 place-items-center rounded-full hover:bg-paper-2">
            <ChevronRight aria-hidden className="size-5" />
          </Link>
        </div>
        <p className="ml-1 font-display text-[1.375rem] leading-tight first-letter:uppercase">{label}</p>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <label className="relative min-w-[16rem] flex-1">
          <span className="sr-only">{P.appts.filters.search}</span>
          <Search aria-hidden className="pointer-events-none absolute top-1/2 left-4 size-4 -translate-y-1/2 text-ink-soft" />
          <input
            type="search"
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder={P.appts.filters.search}
            className="h-11 w-full rounded-full bg-paper-2 pr-4 pl-11 text-small outline-none focus-visible:ring-2 focus-visible:ring-brand"
          />
        </label>
        <label>
          <span className="sr-only">{P.appts.filters.location}</span>
          <select className={select} value={params.get("sede") ?? ""} onChange={(e) => router.replace(href({ sede: e.target.value || null }), { scroll: false })}>
            <option value="">{P.appts.filters.allLocations}</option>
            {locations.map((l) => (
              <option key={l.id} value={l.id}>
                {l.name}
              </option>
            ))}
          </select>
        </label>
        {showDentistFilter ? (
          <label>
            <span className="sr-only">{P.appts.filters.dentist}</span>
            <select className={select} value={params.get("especialista") ?? ""} onChange={(e) => router.replace(href({ especialista: e.target.value || null }), { scroll: false })}>
              <option value="">{P.appts.filters.allDentists}</option>
              {dentists.map((d) => (
                <option key={d.id} value={d.id}>
                  {d.name}
                </option>
              ))}
            </select>
          </label>
        ) : null}
        <label>
          <span className="sr-only">{P.appts.filters.status}</span>
          <select className={select} value={params.get("estado") ?? ""} onChange={(e) => router.replace(href({ estado: e.target.value || null }), { scroll: false })}>
            <option value="">{P.appts.filters.allStatus}</option>
            <option value="active">{P.appts.filters.active}</option>
            {(Object.keys(P.status) as (keyof typeof P.status)[]).map((s) => (
              <option key={s} value={s}>
                {P.status[s]}
              </option>
            ))}
          </select>
        </label>
      </div>
    </div>
  );
}
