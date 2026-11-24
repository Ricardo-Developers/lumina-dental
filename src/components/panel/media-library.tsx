"use client";

import Image from "next/image";
import { useRouter } from "next/navigation";
import { useRef, useState, useTransition } from "react";
import { Check, Copy, Trash2, Upload } from "lucide-react";
import { Button } from "@/components/ui/button";
import { inputClass } from "@/components/panel/forms";
import { P } from "@/lib/panel/strings";
import { deleteImage, updateImageAlt, uploadImage } from "@/app/(panel)/panel/(app)/contenido-actions";

type Own = { id: string; path: string; alt: string; width: number | null; height: number | null };
const MAX_INPUT = 10 * 1024 * 1024;

/**
 * Achica la foto en el navegador antes de enviarla (máx. 2400 px): así una
 * foto de celular de 8 MB llega liviana. El servidor la convierte a WebP igual.
 */
async function shrink(file: File): Promise<Blob> {
  const bitmap = await createImageBitmap(file, { imageOrientation: "from-image" });
  const scale = Math.min(1, 2400 / Math.max(bitmap.width, bitmap.height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(bitmap.width * scale);
  canvas.height = Math.round(bitmap.height * scale);
  canvas.getContext("2d")!.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  const encode = (type: string, q: number) => new Promise<Blob | null>((res) => canvas.toBlob(res, type, q));
  let blob = await encode("image/webp", 0.86);
  if (!blob || blob.type !== "image/webp") blob = await encode("image/jpeg", 0.88); // Safari sin WebP
  return blob ?? file;
}

export function MediaLibrary({ own, bundled }: { own: Own[]; bundled: { path: string; alt: string }[] }) {
  const router = useRouter();
  const M = P.content.media;
  const fileRef = useRef<HTMLInputElement>(null);
  const [alt, setAlt] = useState("");
  const [msg, setMsg] = useState<{ tone: "ok" | "error"; text: string } | null>(null);
  const [pending, start] = useTransition();
  const [copied, setCopied] = useState<string | null>(null);
  const [alts, setAlts] = useState<Record<string, string>>(Object.fromEntries(own.map((o) => [o.id, o.alt])));

  const upload = () => {
    const file = fileRef.current?.files?.[0];
    if (!file) return setMsg({ tone: "error", text: M.errors.type });
    if (!file.type.startsWith("image/")) return setMsg({ tone: "error", text: M.errors.type });
    if (file.size > MAX_INPUT) return setMsg({ tone: "error", text: M.errors.size });
    if (!alt.trim()) return setMsg({ tone: "error", text: M.errors.alt });
    start(async () => {
      try {
        const blob = await shrink(file);
        const fd = new FormData();
        fd.set("file", new File([blob], file.name, { type: blob.type }));
        fd.set("alt", alt);
        const r = await uploadImage(fd);
        if (r.ok) {
          setAlt("");
          if (fileRef.current) fileRef.current.value = "";
          setMsg({ tone: "ok", text: M.uploaded });
          router.refresh();
        } else setMsg({ tone: "error", text: M.errors[r.error as keyof typeof M.errors] ?? M.errors.generic });
      } catch {
        setMsg({ tone: "error", text: M.errors.type });
      }
    });
  };

  const copy = async (path: string) => {
    await navigator.clipboard.writeText(path);
    setCopied(path);
    window.setTimeout(() => setCopied(null), 1500);
  };

  return (
    <div className="space-y-8">
      <section className="rounded-[1.25rem] bg-paper-2 p-5">
        <h2 className="text-[1.25rem]">{M.upload}</h2>
        <div className="mt-4 grid gap-3 md:grid-cols-[1fr_1.5fr_auto] md:items-end">
          <label className="text-small font-medium">
            {M.file}
            <input ref={fileRef} type="file" accept="image/jpeg,image/png,image/webp,image/avif" className={`${inputClass} pt-2.5 file:mr-3 file:rounded-full file:border-0 file:bg-paper-3 file:px-3 file:py-1`} />
          </label>
          <label className="text-small font-medium">
            {M.alt}
            <input value={alt} onChange={(e) => setAlt(e.target.value)} maxLength={200} className={inputClass} />
          </label>
          <Button type="button" disabled={pending} onClick={upload} className="h-11 gap-2 px-5">
            <Upload aria-hidden className="size-4" />
            {pending ? M.uploading : M.upload}
          </Button>
        </div>
        <p className="mt-2 text-[0.8125rem] text-ink-soft">{M.altHint}</p>
        {msg ? (
          <p role={msg.tone === "error" ? "alert" : "status"} className={`mt-3 text-small ${msg.tone === "error" ? "text-danger" : ""}`}>
            {msg.text}
          </p>
        ) : null}
      </section>

      <section>
        <h2 className="mb-3 text-[1.25rem]">{M.own}</h2>
        {own.length === 0 ? (
          <p className="rounded-[1.25rem] bg-paper-2 p-5 text-ink-soft">{M.none}</p>
        ) : (
          <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {own.map((o) => (
              <li key={o.id} className="rounded-[1.25rem] bg-paper-2 p-3">
                <span className="relative block aspect-[4/3] overflow-hidden rounded-[0.875rem] bg-paper-3">
                  <Image src={o.path} alt={o.alt} fill sizes="(min-width: 1280px) 20vw, 45vw" className="object-cover" />
                </span>
                <input value={alts[o.id] ?? ""} onChange={(e) => setAlts({ ...alts, [o.id]: e.target.value })} aria-label={M.alt} className={inputClass} />
                <div className="mt-2 flex flex-wrap gap-1">
                  {alts[o.id] !== o.alt ? (
                    <Button type="button" size="sm" disabled={pending} onClick={() => start(async () => ((await updateImageAlt({ id: o.id, alt: alts[o.id] ?? "" })).ok ? router.refresh() : setMsg({ tone: "error", text: P.common.error })))}>
                      {M.saveAlt}
                    </Button>
                  ) : null}
                  <Button type="button" size="sm" variant="ghost" onClick={() => copy(o.path)} className="gap-1">
                    {copied === o.path ? <Check aria-hidden className="size-4" /> : <Copy aria-hidden className="size-4" />}
                    {copied === o.path ? M.copied : M.copy}
                  </Button>
                  <Button
                    type="button"
                    size="sm"
                    variant="ghost"
                    disabled={pending}
                    onClick={() => window.confirm(M.deleteConfirm) && start(async () => ((await deleteImage({ id: o.id })).ok ? router.refresh() : setMsg({ tone: "error", text: P.common.error })))}
                    className="gap-1 text-danger hover:text-danger"
                  >
                    <Trash2 aria-hidden className="size-4" />
                    {M.delete}
                  </Button>
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section>
        <h2 className="mb-3 text-[1.25rem]">{M.bundled}</h2>
        <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5 xl:grid-cols-6">
          {bundled.map((b) => (
            <li key={b.path}>
              <button type="button" onClick={() => copy(b.path)} className="group block w-full text-left" aria-label={`${M.copy}: ${b.alt}`}>
                <span className="relative block aspect-square overflow-hidden rounded-[0.875rem] bg-paper-3">
                  <Image src={b.path} alt="" fill sizes="16vw" className="object-cover transition-opacity group-hover:opacity-85" />
                </span>
                <span className="mt-1 block truncate text-[0.75rem] text-ink-soft">{copied === b.path ? M.copied : b.alt}</span>
              </button>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}
