import type { Metadata } from "next";
import { pageMetadata } from "@/lib/seo";
import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import { ContactForm } from "@/components/contact/contact-form";
import { PageIntro } from "@/components/page/page-intro";
import { OpenStatus } from "@/components/site/open-status";
import { telHref, whatsappHref } from "@/lib/content/format";
import { getSitePage } from "@/lib/content/pages";
import { getSiteShell } from "@/lib/content/site";

export async function generateMetadata(): Promise<Metadata> {
  const [page, { settings }] = await Promise.all([getSitePage("contacto"), getSiteShell()]);
  return pageMetadata(settings, { title: page.seo.title, description: page.seo.description, path: "/contacto" });
}

/** Contacto: canales directos a la izquierda y formulario a la derecha. */
export default async function ContactPage() {
  const [page, shell] = await Promise.all([getSitePage("contacto"), getSiteShell()]);
  const { settings, locations } = shell;
  const { contact, footer } = settings;
  const rows = [
    { label: footer.contactLabels.phone, value: contact.phoneDisplay, href: telHref(contact.phone) },
    { label: footer.contactLabels.whatsapp, value: contact.whatsappDisplay, href: whatsappHref(contact.whatsapp, contact.whatsappMessage) },
    { label: footer.contactLabels.email, value: contact.email, href: `mailto:${contact.email}` },
  ];

  return (
    <>
      <PageIntro
        intro={page.intro}
        crumbLabel={settings.labels.breadcrumbLabel}
        crumbs={[
          { label: settings.labels.home, href: "/" },
          { label: page.intro.title, href: "/contacto" },
        ]}
      />
      <section className="page-gutter pb-(--section)">
        <div className="page-container grid gap-12 lg:grid-cols-12 lg:gap-8">
          <div className="lg:col-span-5">
            <h2 data-reveal className="text-[1.75rem] leading-tight">
              {page.channelsHeading}
            </h2>
            <ul data-reveal className="mt-4">
              {rows.map((row) => (
                <li key={row.label}>
                  <a
                    href={row.href}
                    className="group -mx-4 flex items-center justify-between gap-6 rounded-[1.25rem] px-4 py-4 transition-colors duration-(--dur-tap) hover:bg-paper-2"
                  >
                    <span className="min-w-0">
                      <span className="block text-small text-ink-soft">{row.label}</span>
                      <span className="mt-0.5 block font-display text-[clamp(1.375rem,1.1rem+1vw,1.875rem)] leading-tight [overflow-wrap:anywhere]">
                        {row.value}
                      </span>
                    </span>
                    <span
                      aria-hidden
                      className="grid size-11 shrink-0 place-items-center rounded-full bg-paper-3 transition-colors duration-(--dur-tap) group-hover:bg-brand group-hover:text-brand-ink"
                    >
                      <ArrowUpRight className="size-4" />
                    </span>
                  </a>
                </li>
              ))}
            </ul>
            <ul data-reveal className="mt-8 space-y-3">
              {locations.map((loc) => (
                <li key={loc.slug} className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1 rounded-[1.25rem] bg-paper-2 px-5 py-4">
                  <Link href={`/sedes/${loc.slug}`} className="font-display text-[1.375rem] underline-offset-4 hover:underline">
                    {loc.name}
                  </Link>
                  <OpenStatus hours={loc.hours} closures={loc.closures} timeZone={settings.timezone} labels={settings.labels} className="text-small" />
                </li>
              ))}
            </ul>
          </div>
          <div data-reveal className="rounded-[2rem] bg-paper-2 p-6 sm:p-10 lg:col-span-6 lg:col-start-7">
            <h2 className="text-[1.75rem] leading-tight">{page.formHeading}</h2>
            <div className="mt-6">
              <ContactForm labels={page.form} privacyHref="/privacidad" />
            </div>
          </div>
        </div>
      </section>
    </>
  );
}
