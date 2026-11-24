import "server-only";
import manifest from "@/config/media-manifest.json";
import { createSessionClient } from "@/lib/supabase/server";

/** Imágenes disponibles para elegir en el panel: las del sitio y las subidas desde el panel. */
export async function getImageOptions(): Promise<{ path: string; alt: string }[]> {
  const db = await createSessionClient();
  const { data } = await db.from("media").select("path, alt").order("created_at", { ascending: false });
  const uploaded = (data ?? []).map((m) => ({ path: m.path as string, alt: (m.alt as string) || "" }));
  const bundled = Object.keys(manifest as Record<string, unknown>)
    .filter((p) => !p.includes("/hero/"))
    .map((path) => ({ path, alt: path.split("/").pop()!.replace(/\.\w+$/, "").replace(/-/g, " ") }));
  const seen = new Set(uploaded.map((u) => u.path));
  return [...uploaded, ...bundled.filter((b) => !seen.has(b.path))];
}

/** "Implante dental guiado" → "implante-dental-guiado" */
export function slugify(text: string): string {
  return text
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 70);
}
