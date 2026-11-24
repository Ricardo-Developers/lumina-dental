import type { Metadata } from "next";
import { pageMetadata } from "@/lib/seo";
import { LegalPageView } from "@/components/page/legal-page";
import { getSitePage } from "@/lib/content/pages";
import { getSiteShell } from "@/lib/content/site";

export async function generateMetadata(): Promise<Metadata> {
  const [page, { settings }] = await Promise.all([getSitePage("terminos"), getSiteShell()]);
  return pageMetadata(settings, { title: page.seo.title, description: page.seo.description, path: "/terminos" });
}

export default async function TermsPage() {
  const [page, { settings }] = await Promise.all([getSitePage("terminos"), getSiteShell()]);
  return <LegalPageView page={page} href="/terminos" settings={settings} />;
}
