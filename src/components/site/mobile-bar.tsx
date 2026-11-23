import Link from "next/link";
import { CalendarCheck, MessageCircle, Phone } from "lucide-react";
import { telHref, whatsappHref } from "@/lib/content/format";
import type { SiteShell } from "@/lib/content/types";

/**
 * Barra inferior en teléfono: Llamar, WhatsApp y Reservar.
 * Respeta el área segura del iPhone; el contenido reserva su espacio
 * (ver --mobile-bar) para que la barra nunca tape nada.
 */
export function MobileBar({ shell }: { shell: SiteShell }) {
  const { labels, contact } = shell.settings;
  const item =
    "flex min-h-14 flex-1 flex-col items-center justify-center gap-0.5 rounded-full text-[0.8125rem] font-medium transition-transform duration-(--dur-tap) active:scale-[0.96]";

  return (
    <nav
      aria-label={labels.mobileBarLabel}
      className="fixed inset-x-0 bottom-0 z-40 bg-paper px-3 pt-2 pb-[max(0.5rem,env(safe-area-inset-bottom))] shadow-[0_-12px_32px_-16px_rgb(8_18_13/0.3)] md:hidden" /* taste-skill-ignore: barra fija que flota sobre el contenido */
    >
      <ul className="flex gap-2">
        <li className="flex flex-1">
          <a href={telHref(contact.phone)} className={`${item} text-ink`}>
            <Phone aria-hidden className="size-5" />
            {labels.call}
          </a>
        </li>
        <li className="flex flex-1">
          <a href={whatsappHref(contact.whatsapp, contact.whatsappMessage)} className={`${item} text-ink`}>
            <MessageCircle aria-hidden className="size-5" />
            {labels.whatsapp}
          </a>
        </li>
        <li className="flex flex-[1.4]">
          <Link href="/reservar" className={`${item} bg-brand text-brand-ink`}>
            <CalendarCheck aria-hidden className="size-5" />
            {labels.bookShort}
          </Link>
        </li>
      </ul>
    </nav>
  );
}
