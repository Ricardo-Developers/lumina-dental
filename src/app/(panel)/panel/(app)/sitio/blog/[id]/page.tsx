import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { PostEditor, type PostForm } from "@/components/panel/post-editor";
import { PanelHeader } from "@/components/panel/ui";
import { CAN, requireStaff } from "@/lib/auth/staff";
import { getSiteShell } from "@/lib/content/site";
import { getImageOptions } from "@/lib/panel/media";
import { P } from "@/lib/panel/strings";
import { createSessionClient } from "@/lib/supabase/server";
import { toLocal } from "@/lib/time/opening";

export const metadata: Metadata = { title: P.content.posts.title };

/** Datos privados y siempre frescos: la página espera sus datos (no se valida como instantánea). */
export const instant = false;

export default async function PostEdit({ params }: PageProps<"/panel/sitio/blog/[id]">) {
  const staff = await requireStaff();
  if (!CAN.manageSite(staff.role)) return <p>{P.common.forbidden}</p>;
  const { id } = await params;
  const isNew = id === "nuevo";
  if (!isNew && !/^[0-9a-f-]{36}$/.test(id)) notFound();
  const [db, { settings }, images] = await Promise.all([createSessionClient(), getSiteShell(), getImageOptions()]);
  const [authors, post] = await Promise.all([
    db.from("dentists").select("id, title, name").order("sort_order"),
    isNew ? Promise.resolve({ data: null }) : db.from("posts").select("*").eq("id", id).maybeSingle(),
  ]);
  if (!isNew && !post.data) notFound();
  const p = post.data as Record<string, unknown> | null;
  const localStamp = (iso: string | null) => {
    if (!iso) return "";
    const l = toLocal(new Date(iso), settings.timezone);
    return `${l.date}T${String(Math.floor(l.minutes / 60)).padStart(2, "0")}:${String(l.minutes % 60).padStart(2, "0")}`;
  };
  const initial: PostForm = p
    ? {
        id: p.id as string,
        title: p.title as string,
        slug: p.slug as string,
        excerpt: p.excerpt as string,
        body: p.body as string,
        cover_path: (p.cover_path as string | null) ?? null,
        author_dentist_id: (p.author_dentist_id as string | null) ?? null,
        status: p.status as PostForm["status"],
        publishedLocal: localStamp(p.published_at as string | null),
        seo: (p.seo as PostForm["seo"]) ?? {},
      }
    : { id: null, title: "", slug: "", excerpt: "", body: "", cover_path: null, author_dentist_id: null, status: "draft", publishedLocal: "", seo: {} };

  return (
    <div className="space-y-6">
      <Link href="/panel/sitio/blog" className="inline-flex min-h-11 items-center gap-2 text-small font-medium text-ink-soft hover:text-ink">
        <ArrowLeft aria-hidden className="size-4" />
        {P.content.posts.title}
      </Link>
      <PanelHeader title={isNew ? P.content.posts.new : initial.title} />
      <PostEditor key={initial.id ?? "nuevo"} initial={initial} authors={(authors.data ?? []).map((a) => ({ id: a.id, name: `${a.title} ${a.name}` }))} images={images} timezone={settings.timezone} />
    </div>
  );
}
