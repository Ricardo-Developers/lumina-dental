import Link from "next/link";
import { LogoMark } from "@/components/site/logo-mark";

/** Tarjeta centrada para entrar y recuperar la contraseña. */
export function AuthCard({ title, lead, children }: { title: string; lead: string; children: React.ReactNode }) {
  return (
    <main id="contenido" className="grid min-h-dvh place-items-center bg-paper-2 px-4 py-10">
      <div className="w-full max-w-[26rem] rounded-[1.75rem] bg-paper p-7 sm:p-10">
        <Link href="/" className="inline-flex items-center gap-3" aria-label="Lumina Dental">
          <LogoMark className="size-10" />
        </Link>
        <h1 className="mt-8 text-[2rem] leading-tight">{title}</h1>
        <p className="mt-2 text-ink-soft">{lead}</p>
        <div className="mt-8">{children}</div>
      </div>
    </main>
  );
}

export const fieldClass =
  "mt-2 h-13 w-full rounded-[0.875rem] bg-paper-2 px-4 text-[1rem] outline-none transition-shadow duration-(--dur-tap) focus-visible:ring-2 focus-visible:ring-brand";
