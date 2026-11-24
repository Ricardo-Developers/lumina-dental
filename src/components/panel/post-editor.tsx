"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import Markdown from "react-markdown";
import { Button } from "@/components/ui/button";
import { ImageSelect, SaveBar, SelectInput, TextArea, TextInput } from "@/components/panel/forms";
import { zonedToUtc } from "@/lib/booking/zoned-time";
import { P } from "@/lib/panel/strings";
import { deletePost, savePost } from "@/app/(panel)/panel/(app)/contenido-actions";

export type PostForm = {
  id: string | null;
  title: string;
  slug: string;
  excerpt: string;
  body: string;
  cover_path: string | null;
  author_dentist_id: string | null;
  status: "draft" | "published";
  /** Fecha y hora local "YYYY-MM-DDTHH:MM" (vacía = al publicar) */
  publishedLocal: string;
  seo: { title?: string; description?: string };
};

export function PostEditor({ initial, authors, images, timezone }: { initial: PostForm; authors: { id: string; name: string }[]; images: { path: string; alt: string }[]; timezone: string }) {
  const router = useRouter();
  const [v, setV] = useState(initial);
  const [saved, setSaved] = useState(initial);
  const [preview, setPreview] = useState(false);
  const [msg, setMsg] = useState<{ tone: "ok" | "error"; text: string } | null>(null);
  const [pending, start] = useTransition();
  const F = P.content.posts.fields;
  const set = (patch: Partial<PostForm>) => {
    setMsg(null);
    setV((x) => ({ ...x, ...patch }));
  };
  const isNew = !initial.id;

  return (
    <div className="grid gap-6 xl:grid-cols-12 xl:items-start">
      <section className="space-y-4 rounded-[1.25rem] bg-paper-2 p-5 xl:col-span-8">
        <TextInput label={F.title} value={v.title} onChange={(title) => set({ title })} maxLength={160} />
        <TextArea label={F.excerpt} value={v.excerpt} onChange={(excerpt) => set({ excerpt })} rows={2} maxLength={300} />
        <div className="flex items-center justify-between">
          <span className="text-small font-medium">{F.body}</span>
          <Button type="button" variant="ghost" size="sm" onClick={() => setPreview((x) => !x)} aria-pressed={preview}>
            {preview ? P.content.posts.edit : P.content.posts.preview}
          </Button>
        </div>
        {preview ? (
          <div className="max-w-[68ch] space-y-4 rounded-[0.875rem] bg-paper p-5 leading-relaxed [&_h2]:mt-8 [&_h2]:font-display [&_h2]:text-[1.5rem] [&_li]:ml-5 [&_li]:list-disc [&_strong]:font-medium">
            <Markdown>{v.body}</Markdown>
          </div>
        ) : (
          <TextArea label={F.body} hint={F.bodyHint} value={v.body} onChange={(body) => set({ body })} rows={20} />
        )}
      </section>
      <aside className="space-y-4 rounded-[1.25rem] bg-paper-2 p-5 xl:col-span-4">
        <SelectInput label={F.status} value={v.status} onChange={(status) => set({ status: status as PostForm["status"] })} options={[{ value: "draft", label: P.content.posts.draft }, { value: "published", label: P.content.posts.published }]} />
        <TextInput label={F.publishedAt} type="datetime-local" value={v.publishedLocal} onChange={(publishedLocal) => set({ publishedLocal })} optional />
        <SelectInput label={F.author} value={v.author_dentist_id ?? ""} onChange={(a) => set({ author_dentist_id: a || null })} options={[{ value: "", label: F.noAuthor }, ...authors.map((a) => ({ value: a.id, label: a.name }))]} />
        <ImageSelect label={F.cover} value={v.cover_path} onChange={(cover_path) => set({ cover_path })} images={images} optional />
        <TextInput label={F.slug} value={v.slug} onChange={(slug) => set({ slug })} />
        <TextInput label={F.seoTitle} value={v.seo.title ?? ""} onChange={(title) => set({ seo: { ...v.seo, title } })} maxLength={70} />
        <TextArea label={F.seoDescription} value={v.seo.description ?? ""} onChange={(description) => set({ seo: { ...v.seo, description } })} rows={2} maxLength={170} />
        {v.id ? (
          <Button
            type="button"
            variant="ghost"
            disabled={pending}
            onClick={() => {
              if (!window.confirm(P.content.posts.deleteConfirm)) return;
              start(async () => {
                const r = await deletePost({ id: (v.id ?? initial.id)! });
                if (r.ok) router.replace("/panel/sitio/blog");
                else setMsg({ tone: "error", text: P.common.error });
              });
            }}
            className="w-full text-danger hover:text-danger"
          >
            {P.content.posts.delete}
          </Button>
        ) : null}
      </aside>
      <div className="xl:col-span-12">
        <SaveBar
          dirty={!v.id || JSON.stringify(v) !== JSON.stringify(saved)}
          pending={pending}
          message={msg}
          onSave={() =>
            start(async () => {
              const [d, t] = v.publishedLocal.split("T");
              const r = await savePost({
                id: v.id,
                title: v.title,
                slug: v.slug,
                excerpt: v.excerpt,
                body: v.body,
                cover_path: v.cover_path,
                author_dentist_id: v.author_dentist_id,
                status: v.status,
                published_at: d && t ? zonedToUtc(d, t, timezone).toISOString() : null,
                seo: { title: v.seo.title || undefined, description: v.seo.description || undefined },
              });
              if (r.ok) {
                // El número del artículo creado se guarda ya: un segundo "Guardar" actualiza, no duplica
                const next = r.id ? { ...v, id: r.id } : v;
                setV(next);
                setSaved(next);
                setMsg({ tone: "ok", text: P.common.saved });
                if (isNew && r.id) router.replace(`/panel/sitio/blog/${r.id}`);
                else router.refresh();
              } else setMsg({ tone: "error", text: r.error === "slug_taken" ? `${F.slug}: ya existe.` : r.error === "invalid" ? P.common.invalid : P.common.error });
            })
          }
        />
      </div>
    </div>
  );
}
