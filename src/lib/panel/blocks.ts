import "server-only";
import type { BlockRow } from "@/components/panel/clinic-editors";
import { toLocal } from "@/lib/time/opening";

/** Bloqueos de la base (UTC) → días locales "desde/hasta" (ambos incluidos). */
export function toBlockRows(rows: { id: string; starts_at: string; ends_at: string; reason: string; kind: BlockRow["kind"] }[], timezone: string): BlockRow[] {
  return rows
    .map((r) => ({
      id: r.id,
      from: toLocal(new Date(r.starts_at), timezone).date,
      to: toLocal(new Date(new Date(r.ends_at).getTime() - 1), timezone).date,
      reason: r.reason,
      kind: r.kind,
    }))
    .sort((a, b) => a.from.localeCompare(b.from));
}
