"use client";

import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useEffect, useState } from "react";
import { Search } from "lucide-react";

/** Búsqueda que actualiza la dirección (?q=) al dejar de escribir. */
export function SearchBox({ placeholder }: { placeholder: string }) {
  const router = useRouter();
  const path = usePathname();
  const params = useSearchParams();
  const [q, setQ] = useState(params.get("q") ?? "");
  useEffect(() => {
    if ((params.get("q") ?? "") === q) return;
    const t = window.setTimeout(() => router.replace(q ? `${path}?q=${encodeURIComponent(q)}` : path, { scroll: false }), 300);
    return () => window.clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- solo cuando cambia lo escrito
  }, [q]);
  return (
    <label className="relative block max-w-xl">
      <span className="sr-only">{placeholder}</span>
      <Search aria-hidden className="pointer-events-none absolute top-1/2 left-4 size-4 -translate-y-1/2 text-ink-soft" />
      <input type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder={placeholder} className="h-11 w-full rounded-full bg-paper-2 pr-4 pl-11 text-small outline-none focus-visible:ring-2 focus-visible:ring-brand" />
    </label>
  );
}
