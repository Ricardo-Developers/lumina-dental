import "server-only";
import { cacheLife, cacheTag } from "next/cache";
import { createPublicClient } from "@/lib/supabase/public";
import { seedHome } from "@/seed/pages";
import { SITE_TAG } from "./site";
import type { HomeContent } from "./types";

export type DentistCard = {
  slug: string;
  name: string;
  title: string;
  specialty: string;
  bio: string;
  photoPath: string | null;
};

export type Faq = { id: string; question: string; answer: string; category: string };

export type Testimonial = { id: string; author: string; context: string; quote: string; isSample: boolean };

function fail(what: string, message: string): never {
  throw new Error(`No se pudo leer ${what}: ${message}`);
}

/** Textos de una página (tabla pages). */
export async function getPageSections<T>(slug: string): Promise<T> {
  "use cache";
  cacheLife("hours");
  cacheTag(SITE_TAG, `page:${slug}`);
  const { data, error } = await createPublicClient().from("pages").select("sections").eq("slug", slug).single();
  if (error) fail(`la página "${slug}"`, error.message);
  return data.sections as T;
}

/**
 * Completa con los valores de la semilla las claves que falten (sin pisar
 * lo que exista). Protege la página si el contenido guardado es de una
 * versión anterior o quedó incompleto: nunca se rompe por un dato ausente.
 */
export function withDefaults<T>(defaults: T, value: unknown): T {
  if (Array.isArray(defaults)) return (Array.isArray(value) && value.length > 0 ? value : defaults) as T;
  if (typeof defaults !== "object" || defaults === null) return (value === undefined || value === null ? defaults : value) as T;
  const v = typeof value === "object" && value !== null && !Array.isArray(value) ? (value as Record<string, unknown>) : {};
  const out: Record<string, unknown> = { ...v };
  for (const [k, d] of Object.entries(defaults)) out[k] = withDefaults(d, v[k]);
  return out as T;
}

export async function getHomeContent(): Promise<HomeContent> {
  return withDefaults(seedHome, await getPageSections<unknown>("inicio"));
}

export async function getDentistCards(): Promise<DentistCard[]> {
  "use cache";
  cacheLife("hours");
  cacheTag(SITE_TAG, "dentists");
  const { data, error } = await createPublicClient()
    .from("dentists")
    .select("slug, name, title, specialty, bio, photo_path")
    .eq("active", true)
    .order("sort_order");
  if (error) fail("el equipo", error.message);
  return data.map((d) => ({ slug: d.slug, name: d.name, title: d.title, specialty: d.specialty, bio: d.bio, photoPath: d.photo_path }));
}

export async function getFaqs(): Promise<Faq[]> {
  "use cache";
  cacheLife("hours");
  cacheTag(SITE_TAG, "faqs");
  const { data, error } = await createPublicClient()
    .from("faqs")
    .select("id, question, answer, category")
    .eq("active", true)
    .order("sort_order");
  if (error) fail("las preguntas frecuentes", error.message);
  return data;
}

export async function getTestimonials(): Promise<Testimonial[]> {
  "use cache";
  cacheLife("hours");
  cacheTag(SITE_TAG, "testimonials");
  const { data, error } = await createPublicClient()
    .from("testimonials")
    .select("id, author, context, quote, is_sample")
    .eq("active", true)
    .order("sort_order");
  if (error) fail("los testimonios", error.message);
  return data.map((t) => ({ id: t.id, author: t.author, context: t.context, quote: t.quote, isSample: t.is_sample }));
}
