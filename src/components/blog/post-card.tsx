import Link from "next/link";
import { MediaImage } from "@/components/site/media-image";
import { fill, formatDate } from "@/lib/content/format";
import type { PostSummary } from "@/lib/content/pages";
import type { SiteSettings } from "@/lib/content/types";

/** Fecha, tiempo de lectura y autor de un artículo. */
export function PostMeta({ post, settings, readingTime, byLabel }: { post: PostSummary; settings: SiteSettings; readingTime: string; byLabel: string }) {
  return (
    <p className="flex flex-wrap items-center gap-x-3 gap-y-1 text-small text-ink-soft">
      <time dateTime={post.publishedAt}>{formatDate(post.publishedAt, settings)}</time>
      <span aria-hidden>·</span>
      <span>{fill(readingTime, { n: post.readingMinutes })}</span>
      {post.author ? (
        <>
          <span aria-hidden>·</span>
          <span>{fill(byLabel, { name: `${post.author.title} ${post.author.name}` })}</span>
        </>
      ) : null}
    </p>
  );
}

/** Tarjeta de artículo: foto, fecha, título y entrada. `featured` la hace grande y horizontal. */
export function PostCard({
  post,
  settings,
  readingTime,
  byLabel,
  featured = false,
}: {
  post: PostSummary;
  settings: SiteSettings;
  readingTime: string;
  byLabel: string;
  featured?: boolean;
}) {
  return (
    <Link href={`/blog/${post.slug}`} className={`group grid gap-6 ${featured ? "lg:grid-cols-12 lg:items-center lg:gap-8" : ""}`}>
      <div className={`photo-hover overflow-hidden rounded-[1.25rem] bg-paper-2 ${featured ? "lg:col-span-7" : ""}`}>
        {post.coverPath ? (
          <MediaImage
            image={{ src: post.coverPath, alt: "" }}
            ratio={featured ? "16/10" : "4/3"}
            sizes={featured ? "(min-width: 1024px) 55vw, 100vw" : "(min-width: 1024px) 30vw, (min-width: 640px) 50vw, 100vw"}
          />
        ) : (
          <div className={featured ? "aspect-[16/10]" : "aspect-[4/3]"} />
        )}
      </div>
      <div className={featured ? "lg:col-span-5" : ""}>
        <PostMeta post={post} settings={settings} readingTime={readingTime} byLabel={byLabel} />
        <h2
          className={`mt-3 leading-tight group-hover:underline group-hover:underline-offset-4 ${
            featured ? "text-[clamp(2rem,1.4rem+2vw,3rem)]" : "text-[1.625rem]"
          }`}
        >
          {post.title}
        </h2>
        <p className={`mt-3 text-ink-soft ${featured ? "max-w-[44ch] md:text-[1.125rem]" : "max-w-[48ch]"}`}>{post.excerpt}</p>
      </div>
    </Link>
  );
}
