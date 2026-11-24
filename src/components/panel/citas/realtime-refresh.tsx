"use client";

import { createBrowserClient } from "@supabase/ssr";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";

/**
 * Actualiza la página sola cuando cambia una cita (reserva web, otro miembro
 * del equipo). Supabase Realtime respeta las mismas reglas de acceso.
 */
export function RealtimeRefresh({ table = "appointments", label }: { table?: string; label: string }) {
  const router = useRouter();
  const [live, setLive] = useState(false);

  useEffect(() => {
    const supabase = createBrowserClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!);
    let timer = 0;
    const channel = supabase
      .channel(`panel-${table}`)
      .on("postgres_changes", { event: "*", schema: "public", table }, () => {
        window.clearTimeout(timer);
        timer = window.setTimeout(() => router.refresh(), 600);
      })
      .subscribe((status) => setLive(status === "SUBSCRIBED"));
    return () => {
      window.clearTimeout(timer);
      void supabase.removeChannel(channel);
    };
  }, [router, table]);

  return (
    <span className="inline-flex min-h-9 items-center gap-2 rounded-full bg-paper-2 px-3 text-small text-ink-soft print:hidden" aria-live="polite">
      <span aria-hidden className={`size-2 rounded-full ${live ? "bg-brand motion-safe:animate-pulse" : "bg-paper-3"}`} />
      {live ? label : "…"}
    </span>
  );
}
