import type { Metadata } from "next";
import { pageMetadata } from "@/lib/seo";
import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import { FaqSearch } from "@/components/faq/faq-search";
import { JsonLd } from "@/components/page/json-ld";
import { PageIntro } from "@/components/page/page-intro";
import { whatsappHref } from "@/lib/content/format";
import { getFaqs } from "@/lib/content/home";
import { getSitePage } from "@/lib/content/pages";
import { getSiteShell } from "@/lib/content/site";

export async function generateMetadata(): Promise<Metadata> {
  const [page, { settings }] = await Promise.all([getSitePage("preguntas"), getSiteShell()]);
  return pageMetadata(settings, { title: page.seo.title, description: page.seo.description, path: "/preguntas-frecuentes" });
}

/** Preguntas frecuentes con buscador y filtro por categoría. */
export default async function FaqPage() {
  const [page, shell, faqs] = await Promise.all([getSitePage("preguntas"), getSiteShell(), getFaqs()]);
  const { settings } = shell;

  return (
    <>
      <PageIntro
        intro={page.intro}
        crumbLabel={settings.labels.breadcrumbLabel}
        crumbs={[
          { label: settings.labels.home, href: "/" },
          { label: page.intro.title, href: "/preguntas-frecuentes" },
        ]}
      />
      <section className="page-gutter pb-(--section)">
        <div className="page-container grid gap-12 lg:grid-cols-12 lg:gap-8">
          <div className="lg:col-span-7">
            <FaqSearch
              faqs={faqs}
              labels={{
                searchLabel: page.searchLabel,
                searchPlaceholder: page.searchPlaceholder,
                allLabel: page.allLabel,
                resultsCount: page.resultsCount,
                noResults: page.noResults,
                categories: page.categories,
              }}
            />
          </div>
          <aside data-reveal className="self-start rounded-[1.25rem] bg-(--tint-3) p-6 md:p-8 lg:sticky lg:top-[calc(var(--header-h)+2rem)] lg:col-span-4 lg:col-start-9">
            <h2 className="text-[1.75rem] leading-tight">{page.contact.heading}</h2>
            <p className="mt-3 text-ink-soft">{page.contact.text}</p>
            <div className="mt-5 flex flex-col items-start">
              <a
                href={whatsappHref(settings.contact.whatsapp, settings.contact.whatsappMessage)}
                className="inline-flex min-h-11 items-center gap-1.5 font-medium text-brand underline decoration-1 underline-offset-[6px] hover:decoration-2"
              >
                {settings.labels.whatsapp} <ArrowUpRight aria-hidden className="size-4" />
              </a>
              <Link href={page.contact.link.href} className="inline-flex min-h-11 items-center gap-1.5 underline-offset-[6px] hover:underline">
                {page.contact.link.label} <ArrowUpRight aria-hidden className="size-4" />
              </Link>
            </div>
          </aside>
        </div>
      </section>
      <JsonLd
        data={{
          "@context": "https://schema.org",
          "@type": "FAQPage",
          mainEntity: faqs.map((f) => ({ "@type": "Question", name: f.question, acceptedAnswer: { "@type": "Answer", text: f.answer } })),
        }}
      />
    </>
  );
}
