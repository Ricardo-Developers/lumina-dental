import { Assistant } from "@/components/assistant/assistant";
import { MobileBar } from "@/components/site/mobile-bar";
import { RevealController } from "@/components/site/reveal-controller";
import { SiteFooter } from "@/components/site/site-footer";
import { SiteHeader } from "@/components/site/site-header";
import { getAssistantSettings } from "@/lib/assistant/settings";
import { getSitePage } from "@/lib/content/pages";
import { getCurrentYear, getSiteShell } from "@/lib/content/site";

/** Plantilla común de todas las páginas públicas. */
export default async function SiteLayout({ children }: LayoutProps<"/">) {
  const [shell, year, assistant, assistantTexts] = await Promise.all([getSiteShell(), getCurrentYear(), getAssistantSettings(), getSitePage("asistente")]);
  const { labels, contact } = shell.settings;

  return (
    <>
      <SiteHeader shell={shell} />
      <main id="contenido" tabIndex={-1} className="outline-none">
        {children}
      </main>
      <SiteFooter shell={shell} year={year} />
      <MobileBar shell={shell} />
      {assistant.enabled ? <Assistant texts={assistantTexts} contact={contact} labels={{ call: labels.call, whatsapp: labels.whatsapp }} /> : null}
      <RevealController />
    </>
  );
}
