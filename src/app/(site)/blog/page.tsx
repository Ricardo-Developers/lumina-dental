import type { Metadata } from "next";
import { pageMetadata } from "@/lib/seo";
import { PostCard } from "@/components/blog/post-card";
import { PageIntro } from "@/components/page/page-intro";
import { CtaSection } from "@/components/home/sections-c";
import { getHomeContent } from "@/lib/content/home";
import { getPosts, getSitePage } from "@/lib/content/pages";
import { getSiteShell } from "@/lib/content/site";

export async function generateMetadata(): Promise<Metadata> {
  const [page, { settings }] = await Promise.all([getSitePage("blog"), getSiteShell()]);
  return pageMetadata(settings, { title: page.seo.title, description: page.seo.description, path: "/blog" });
}

/** Blog: el artículo más reciente destacado y el resto en rejilla. */
export default async function BlogPage() {
  const [page, shell, home, posts] = await Promise.all([getSitePage("blog"), getSiteShell(), getHomeContent(), getPosts()]);
  const { settings } = shell;
  const [first, ...rest] = posts;

  return (
    <>
      <PageIntro
        intro={page.intro}
        crumbLabel={settings.labels.breadcrumbLabel}
        crumbs={[
          { label: settings.labels.home, href: "/" },
          { label: page.intro.title, href: "/blog" },
        ]}
      />
      <section className="page-gutter pb-(--section)">
        <div className="page-container">
          {first ? (
            <>
              <div data-reveal>
                <PostCard post={first} settings={settings} readingTime={page.readingTime} byLabel={page.byLabel} featured />
              </div>
              {rest.length > 0 ? (
                <ul className={`mt-16 grid gap-x-8 gap-y-14 sm:grid-cols-2 md:mt-24 ${rest.length > 2 ? "lg:grid-cols-3" : ""}`}>
                  {rest.map((p) => (
                    <li key={p.slug} data-reveal>
                      <PostCard post={p} settings={settings} readingTime={page.readingTime} byLabel={page.byLabel} />
                    </li>
                  ))}
                </ul>
              ) : null}
            </>
          ) : (
            <p className="rounded-[1.25rem] bg-paper-2 p-8 text-[1.125rem] text-ink-soft">{page.empty}</p>
          )}
        </div>
      </section>
      <CtaSection content={home.cta} settings={settings} />
    </>
  );
}
