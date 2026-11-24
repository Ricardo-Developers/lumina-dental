import type { Viewport } from "next";
import { cacheLife, cacheTag } from "next/cache";
import { Assistant } from "@/components/assistant/assistant";
import { MobileBar } from "@/components/site/mobile-bar";
import { RevealController } from "@/components/site/reveal-controller";
import { SiteFooter } from "@/components/site/site-footer";
import { SiteHeader } from "@/components/site/site-header";
import { getAssistantSettings } from "@/lib/assistant/settings";
import { getSitePage } from "@/lib/content/pages";
import { SITE_TAG, getCurrentYear, getSiteShell } from "@/lib/content/site";

/**
 * Color de la barra del navegador en el teléfono: el de lo primero que se ve.
 * Con el aviso superior encendido es el verde de la marca; si no, el fondo claro.
 */
export async function generateViewport(): Promise<Viewport> {
  "use cache";
  cacheLife("hours");
  cacheTag(SITE_TAG);
  const { settings, theme } = await getSiteShell();
  return { themeColor: settings.announcement.enabled ? theme.brand : "#f3f4ef" };
}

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
