import { Breadcrumbs } from "@/components/page/breadcrumbs";
import { Prose } from "@/components/page/prose";
import type { LegalPage } from "@/lib/content/page-types";
import type { SiteSettings } from "@/lib/content/types";

/** Página legal: título, fecha de actualización y texto con formato. */
export function LegalPageView({ page, href, settings }: { page: LegalPage; href: string; settings: SiteSettings }) {
  return (
    <article className="page-gutter pt-6 pb-(--section) md:pt-10">
      <div className="page-container">
        <Breadcrumbs
          label={settings.labels.breadcrumbLabel}
          items={[
            { label: settings.labels.home, href: "/" },
            { label: page.title, href },
          ]}
        />
        <div className="mt-8 grid gap-10 md:mt-12 lg:grid-cols-12 lg:gap-8">
          <header className="lg:col-span-4">
            <h1 className="text-[clamp(2.5rem,1.6rem+3vw,4rem)] leading-[1.04] tracking-[-0.015em]">{page.title}</h1>
            <p className="mt-4 text-small text-ink-soft">{page.updated}</p>
          </header>
          <div className="lg:col-span-7 lg:col-start-6">
            <Prose>{page.body}</Prose>
          </div>
        </div>
      </div>
    </article>
  );
}
