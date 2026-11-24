import type { Metadata } from "next";
import { pageMetadata } from "@/lib/seo";
import { LegalPageView } from "@/components/page/legal-page";
import { getSitePage } from "@/lib/content/pages";
import { getSiteShell } from "@/lib/content/site";

export async function generateMetadata(): Promise<Metadata> {
  const [page, { settings }] = await Promise.all([getSitePage("avisoMedico"), getSiteShell()]);
  return pageMetadata(settings, { title: page.seo.title, description: page.seo.description, path: "/aviso-medico" });
}

export default async function MedicalNoticePage() {
  const [page, { settings }] = await Promise.all([getSitePage("avisoMedico"), getSiteShell()]);
  return <LegalPageView page={page} href="/aviso-medico" settings={settings} />;
}
