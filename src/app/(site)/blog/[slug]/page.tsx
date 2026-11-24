import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowUpRight } from "lucide-react";
import { PostCard, PostMeta } from "@/components/blog/post-card";
import { Breadcrumbs } from "@/components/page/breadcrumbs";
import { JsonLd } from "@/components/page/json-ld";
import { Prose } from "@/components/page/prose";
import { MediaImage } from "@/components/site/media-image";
import { CtaSection } from "@/components/home/sections-c";
import { getHomeContent } from "@/lib/content/home";
import { getPost, getPosts, getSitePage } from "@/lib/content/pages";
import { getSiteShell } from "@/lib/content/site";
import { absoluteUrl, openGraphFor } from "@/lib/seo";

/**
 * Navegación que espera al servidor: así una dirección inexistente responde
 * con un 404 real. Las páginas conocidas se generan al compilar y cargan igual de rápido.
 */
export const instant = false;

export async function generateStaticParams() {
  const posts = await getPosts();
  // Con cacheComponents debe haber al menos un valor; sin artículos, la ruta responde 404
  return posts.length > 0 ? posts.map((p) => ({ slug: p.slug })) : [{ slug: "sin-articulos" }];
}

export async function generateMetadata({ params }: PageProps<"/blog/[slug]">): Promise<Metadata> {
  const { slug } = await params;
  const [post, { settings }] = await Promise.all([getPost(slug), getSiteShell()]);
  if (!post) return {};
  const title = post.seo.title || post.title;
  const description = post.seo.description || post.excerpt;
  return {
    title,
    description,
    alternates: { canonical: `/blog/${slug}` },
    openGraph: openGraphFor(settings, { title, description, type: "article", publishedTime: post.publishedAt, modifiedTime: post.updatedAt }),
  };
}

/** Un artículo: título, datos, foto, cuerpo, aviso y otros artículos. */
export default async function PostPage({ params }: PageProps<"/blog/[slug]">) {
  const { slug } = await params;
  const [post, page, shell, home, posts] = await Promise.all([getPost(slug), getSitePage("blog"), getSiteShell(), getHomeContent(), getPosts()]);
  if (!post) notFound();
  const { settings } = shell;
  const related = posts.filter((p) => p.slug !== post.slug).slice(0, 2);

  return (
    <>
      <article>
        <header className="page-gutter pt-6 pb-12 md:pt-10 md:pb-16">
          <div className="page-container">
            <Breadcrumbs
              label={settings.labels.breadcrumbLabel}
              items={[
                { label: settings.labels.home, href: "/" },
                { label: page.intro.title, href: "/blog" },
                { label: post.title, href: `/blog/${post.slug}` },
              ]}
            />
            <div className="mt-8 max-w-[52rem] md:mt-12">
              <PostMeta post={post} settings={settings} readingTime={page.readingTime} byLabel={page.byLabel} />
              <h1 data-reveal className="mt-4 text-[clamp(2.5rem,1.4rem+3.8vw,4.5rem)] leading-[1.04] tracking-[-0.015em]">
                {post.title}
              </h1>
              <p data-reveal className="mt-6 max-w-[48ch] text-ink-soft md:text-[1.25rem]">
                {post.excerpt}
              </p>
            </div>
            {post.coverPath ? (
              <div data-reveal="image" className="relative mt-10 aspect-[4/3] overflow-hidden rounded-[2rem] md:mt-14 md:aspect-[21/9]">
                <MediaImage image={{ src: post.coverPath, alt: "" }} fill preload sizes="(min-width: 1440px) 90rem, 100vw" />
              </div>
            ) : null}
          </div>
        </header>

        <div className="page-gutter pb-(--section)">
          <div className="page-container grid gap-12 lg:grid-cols-12 lg:gap-8">
            <div className="lg:col-span-7 lg:col-start-2">
              <Prose>{post.body}</Prose>
              <p className="mt-12 max-w-[68ch] rounded-[1.25rem] bg-paper-2 p-6 text-small text-ink-soft">{page.disclaimer}</p>
            </div>
            {post.author ? (
              <aside className="lg:col-span-3 lg:col-start-10">
                <Link href={`/equipo/${post.author.slug}`} className="group flex items-center gap-4 lg:sticky lg:top-[calc(var(--header-h)+2rem)] lg:flex-col lg:items-start">
                  <span className="block size-16 shrink-0 overflow-hidden rounded-full bg-(--tint-1) lg:size-24">
                    {post.author.photoPath ? (
                      <MediaImage
                        image={{ src: post.author.photoPath, alt: "" }}
                        ratio="1/1"
                        sizes="6rem"
                        className="mix-blend-multiply"
                        style={{ objectPosition: "50% 15%" }}
                      />
                    ) : null}
                  </span>
                  <span>
                    <span className="block font-display text-[1.375rem] leading-tight group-hover:underline group-hover:underline-offset-4">
                      {post.author.title} {post.author.name}
                    </span>
                    <span className="mt-1 block text-small text-brand">{post.author.specialty}</span>
                  </span>
                </Link>
              </aside>
            ) : null}
          </div>
        </div>
      </article>

      {related.length > 0 ? (
        <section aria-labelledby="sigue-leyendo" className="page-gutter bg-paper-2 py-(--section)">
          <div className="page-container">
            <div className="flex flex-wrap items-end justify-between gap-4">
              <h2 id="sigue-leyendo" data-reveal className="text-head leading-[1.05]">
                {page.relatedHeading}
              </h2>
              <Link
                href="/blog"
                className="inline-flex min-h-11 items-center gap-1.5 font-medium text-brand underline decoration-1 underline-offset-[6px] hover:decoration-2"
              >
                {page.allLabel} <ArrowUpRight aria-hidden className="size-4" />
              </Link>
            </div>
            <ul className="mt-12 grid gap-x-8 gap-y-14 sm:grid-cols-2">
              {related.map((p) => (
                <li key={p.slug} data-reveal>
                  <PostCard post={p} settings={settings} readingTime={page.readingTime} byLabel={page.byLabel} />
                </li>
              ))}
            </ul>
          </div>
        </section>
      ) : null}

      <CtaSection content={home.cta} settings={settings} />

      <JsonLd
        data={{
          "@context": "https://schema.org",
          "@type": "BlogPosting",
          headline: post.title,
          description: post.excerpt,
          datePublished: post.publishedAt,
          dateModified: post.updatedAt,
          mainEntityOfPage: absoluteUrl(`/blog/${post.slug}`),
          ...(post.coverPath ? { image: absoluteUrl(post.coverPath) } : {}),
          ...(post.author
            ? { author: { "@type": "Person", name: `${post.author.title} ${post.author.name}`, url: absoluteUrl(`/equipo/${post.author.slug}`) } }
            : {}),
          publisher: { "@type": "Organization", name: settings.name, url: absoluteUrl("/") },
        }}
      />
    </>
  );
}
