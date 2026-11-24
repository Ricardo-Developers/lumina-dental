import { jsonLdString } from "@/lib/seo";

/** Datos estructurados para buscadores (schema.org), dentro de la página. */
export function JsonLd({ data }: { data: unknown }) {
  return <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLdString(data) }} />;
}
