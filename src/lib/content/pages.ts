import "server-only";
import { cacheLife, cacheTag } from "next/cache";
import { createPublicClient } from "@/lib/supabase/public";
import { seedSitePages } from "@/seed/site-pages";
import { withDefaults } from "./defaults";
import { getPageSections } from "./home";
import { PAGE_SLUGS, type ServiceDetails, type SitePages } from "./page-types";
import { SITE_TAG } from "./site";
import type { Weekday } from "./types";

function fail(what: string, message: string): never {
  throw new Error(`No se pudo leer ${what}: ${message}`);
}

/** Textos de una página interior, completados con la semilla donde falte algo. */
export async function getSitePage<K extends keyof SitePages>(key: K): Promise<SitePages[K]> {
  return withDefaults(seedSitePages[key], await getPageSections<unknown>(PAGE_SLUGS[key]));
}

const emptyDetails: ServiceDetails = { forWho: [], includes: [], steps: [], faqs: [] };

export type PersonRef = { slug: string; name: string; title: string; specialty: string; photoPath: string | null };

export type ServiceDetail = {
  slug: string;
  name: string;
  summary: string;
  description: string;
  details: ServiceDetails;
  durationMinutes: number;
  priceFrom: number | null;
  priceNote: string;
  imagePath: string | null;
  bookable: boolean;
  categorySlug: string;
  categoryName: string;
  dentists: PersonRef[];
  updatedAt: string;
};

/** Un tratamiento con su detalle y quién lo realiza. null si no existe o está inactivo. */
export async function getServiceDetail(slug: string): Promise<ServiceDetail | null> {
  "use cache";
  cacheLife("hours");
  cacheTag(SITE_TAG, "services", `service:${slug}`);
  const { data, error } = await createPublicClient()
    .from("services")
    .select(
      "slug, name, summary, description, details, duration_minutes, price_from, price_note, image_path, bookable, updated_at, service_categories(slug, name), dentist_services(dentists(slug, name, title, specialty, photo_path, active, sort_order))",
    )
    .eq("slug", slug)
    .eq("active", true)
    .maybeSingle();
  if (error) fail(`el tratamiento "${slug}"`, error.message);
  if (!data) return null;
  const category = data.service_categories as unknown as { slug: string; name: string } | null;
  const people = ((data.dentist_services ?? []) as unknown as { dentists: (PersonRef & { photo_path: string | null; active: boolean; sort_order: number }) | null }[])
    .map((r) => r.dentists)
    .filter((d): d is NonNullable<typeof d> => !!d && d.active)
    .sort((a, b) => a.sort_order - b.sort_order)
    .map((d) => ({ slug: d.slug, name: d.name, title: d.title, specialty: d.specialty, photoPath: d.photo_path }));
  return {
    slug: data.slug,
    name: data.name,
    summary: data.summary,
    description: data.description,
    details: withDefaults(emptyDetails, data.details),
    durationMinutes: data.duration_minutes,
    priceFrom: data.price_from === null ? null : Number(data.price_from),
    priceNote: data.price_note,
    imagePath: data.image_path,
    bookable: data.bookable,
    categorySlug: category?.slug ?? "",
    categoryName: category?.name ?? "",
    dentists: people,
    updatedAt: data.updated_at,
  };
}

/** Fotos de cada tratamiento (para el índice), por slug. */
export async function getServiceImages(): Promise<Record<string, string | null>> {
  "use cache";
  cacheLife("hours");
  cacheTag(SITE_TAG, "services");
  const { data, error } = await createPublicClient().from("services").select("slug, image_path").eq("active", true);
  if (error) fail("las fotos de los tratamientos", error.message);
  return Object.fromEntries(data.map((s) => [s.slug, s.image_path]));
}

export type ScheduleBlock = { locationSlug: string; weekday: Weekday; start: string; end: string };

export type DentistDetail = PersonRef & {
  bio: string;
  license: string;
  languages: string[];
  acceptsOnlineBooking: boolean;
  services: { slug: string; name: string }[];
  schedule: ScheduleBlock[];
  updatedAt: string;
};

/** Un especialista con sus tratamientos y su horario por sede. */
export async function getDentistDetail(slug: string): Promise<DentistDetail | null> {
  "use cache";
  cacheLife("hours");
  cacheTag(SITE_TAG, "dentists", `dentist:${slug}`);
  const { data, error } = await createPublicClient()
    .from("dentists")
    .select(
      "slug, name, title, specialty, bio, license, languages, photo_path, accepts_online_booking, updated_at, dentist_services(services(slug, name, active, sort_order)), dentist_schedules(weekday, start_time, end_time, locations(slug))",
    )
    .eq("slug", slug)
    .eq("active", true)
    .maybeSingle();
  if (error) fail(`el especialista "${slug}"`, error.message);
  if (!data) return null;
  const services = ((data.dentist_services ?? []) as unknown as { services: { slug: string; name: string; active: boolean; sort_order: number } | null }[])
    .map((r) => r.services)
    .filter((s): s is NonNullable<typeof s> => !!s && s.active)
    .sort((a, b) => a.sort_order - b.sort_order)
    .map((s) => ({ slug: s.slug, name: s.name }));
  const schedule = ((data.dentist_schedules ?? []) as unknown as { weekday: number; start_time: string; end_time: string; locations: { slug: string } | null }[])
    .filter((b) => b.locations)
    .map((b) => ({
      locationSlug: b.locations!.slug,
      weekday: b.weekday as Weekday,
      start: String(b.start_time).slice(0, 5),
      end: String(b.end_time).slice(0, 5),
    }));
  return {
    slug: data.slug,
    name: data.name,
    title: data.title,
    specialty: data.specialty,
    photoPath: data.photo_path,
    bio: data.bio,
    license: data.license,
    languages: data.languages ?? [],
    acceptsOnlineBooking: data.accepts_online_booking,
    services,
    schedule,
    updatedAt: data.updated_at,
  };
}

/** Quién atiende en cada sede (por los horarios del equipo). */
export async function getTeamByLocation(): Promise<Record<string, PersonRef[]>> {
  "use cache";
  cacheLife("hours");
  cacheTag(SITE_TAG, "dentists");
  const { data, error } = await createPublicClient()
    .from("dentist_schedules")
    .select("locations(slug), dentists(slug, name, title, specialty, photo_path, active, sort_order)");
  if (error) fail("los horarios del equipo", error.message);
  const out: Record<string, (PersonRef & { order: number })[]> = {};
  for (const row of data as unknown as {
    locations: { slug: string } | null;
    dentists: { slug: string; name: string; title: string; specialty: string; photo_path: string | null; active: boolean; sort_order: number } | null;
  }[]) {
    if (!row.locations || !row.dentists?.active) continue;
    const list = (out[row.locations.slug] ??= []);
    if (list.some((p) => p.slug === row.dentists!.slug)) continue;
    const d = row.dentists;
    list.push({ slug: d.slug, name: d.name, title: d.title, specialty: d.specialty, photoPath: d.photo_path, order: d.sort_order });
  }
  return Object.fromEntries(
    Object.entries(out).map(([k, v]) => [k, v.sort((a, b) => a.order - b.order).map(({ order, ...p }) => (void order, p))]),
  );
}

export type PostSummary = {
  slug: string;
  title: string;
  excerpt: string;
  coverPath: string | null;
  publishedAt: string;
  updatedAt: string;
  readingMinutes: number;
  author: PersonRef | null;
};

export type Post = PostSummary & { body: string; seo: { title?: string; description?: string } };

const minutes = (body: string) => Math.max(1, Math.round(body.split(/\s+/).filter(Boolean).length / 200));

type PostRow = {
  slug: string;
  title: string;
  excerpt: string;
  body: string;
  cover_path: string | null;
  published_at: string;
  updated_at: string;
  seo: { title?: string; description?: string } | null;
  dentists: { slug: string; name: string; title: string; specialty: string; photo_path: string | null } | null;
};

const toPost = (p: PostRow): Post => ({
  slug: p.slug,
  title: p.title,
  excerpt: p.excerpt,
  body: p.body,
  coverPath: p.cover_path,
  publishedAt: p.published_at,
  updatedAt: p.updated_at,
  readingMinutes: minutes(p.body),
  seo: p.seo ?? {},
  author: p.dentists
    ? { slug: p.dentists.slug, name: p.dentists.name, title: p.dentists.title, specialty: p.dentists.specialty, photoPath: p.dentists.photo_path }
    : null,
});

const POST_COLUMNS =
  "slug, title, excerpt, body, cover_path, published_at, updated_at, seo, dentists(slug, name, title, specialty, photo_path)";

/** Artículos publicados, del más nuevo al más antiguo (la base ya filtra borradores). */
export async function getPosts(): Promise<PostSummary[]> {
  "use cache";
  cacheLife("hours");
  cacheTag(SITE_TAG, "posts");
  const { data, error } = await createPublicClient()
    .from("posts")
    .select(POST_COLUMNS)
    .eq("status", "published")
    .order("published_at", { ascending: false });
  if (error) fail("los artículos", error.message);
  return (data as unknown as PostRow[]).map((p) => {
    const { body, seo, ...summary } = toPost(p);
    void body;
    void seo;
    return summary;
  });
}

export async function getPost(slug: string): Promise<Post | null> {
  "use cache";
  cacheLife("hours");
  cacheTag(SITE_TAG, "posts", `post:${slug}`);
  const { data, error } = await createPublicClient()
    .from("posts")
    .select(POST_COLUMNS)
    .eq("slug", slug)
    .eq("status", "published")
    .maybeSingle();
  if (error) fail(`el artículo "${slug}"`, error.message);
  return data ? toPost(data as unknown as PostRow) : null;
}
