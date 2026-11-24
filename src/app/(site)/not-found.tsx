import { NotFoundView } from "@/components/page/not-found-view";
import { getSitePage } from "@/lib/content/pages";

/** 404 dentro del sitio (un tratamiento, especialista o artículo que no existe). */
export default async function SiteNotFound() {
  const page = await getSitePage("errores");
  return <NotFoundView content={page.notFound} />;
}
