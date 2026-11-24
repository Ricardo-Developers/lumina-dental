"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import {
  Activity,
  MessageCircleQuestion,
  CalendarDays,
  ExternalLink,
  FileText,
  HelpCircle,
  Home,
  Image as ImageIcon,
  Inbox,
  List,
  LogOut,
  Map,
  Menu,
  Moon,
  Palette,
  PenLine,
  Quote,
  Settings,
  Shield,
  Stethoscope,
  Sun,
  Users,
} from "lucide-react";
import { LogoMark } from "@/components/site/logo-mark";
import { Sheet, SheetContent, SheetDescription, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import { signOut } from "@/app/(panel)/panel/auth-actions";
import type { NavGroup } from "@/lib/panel/nav";
import { P } from "@/lib/panel/strings";

const ICONS = {
  home: Home,
  calendar: CalendarDays,
  users: Users,
  inbox: Inbox,
  stethoscope: Stethoscope,
  list: List,
  map: Map,
  file: FileText,
  palette: Palette,
  help: HelpCircle,
  quote: Quote,
  pen: PenLine,
  image: ImageIcon,
  settings: Settings,
  shield: Shield,
  activity: Activity,
  assistant: MessageCircleQuestion,
} as const;

type Props = { groups: NavGroup[]; name: string; roleLabel: string; badges: { messages: number }; dark: boolean };

/** Activo si es la página o una de sus subpáginas ("/panel" solo exacto). */
const isActive = (path: string, href: string) => (href === "/panel" ? path === "/panel" : path === href || path.startsWith(`${href}/`));

function NavBody({ groups, name, roleLabel, badges, dark, onNavigate }: Props & { onNavigate?: () => void }) {
  const path = usePathname();
  const [isDark, setDark] = useState(dark);

  // Cambia el modo al instante y lo recuerda un año (cookie leída por el servidor)
  const toggleTheme = () => {
    const next = !isDark;
    setDark(next);
    document.querySelector("[data-panel-root]")?.classList.toggle("dark", next);
    document.cookie = `panel-theme=${next ? "dark" : "light"}; path=/panel; max-age=31536000; samesite=lax`;
  };

  const row =
    "flex min-h-11 items-center gap-3 rounded-[0.75rem] px-3 text-[0.9375rem] transition-[background-color,color] duration-(--dur-tap)";

  return (
    <div className="flex h-full flex-col">
      <Link href="/panel" onClick={onNavigate} className="flex items-center gap-3 px-3">
        <LogoMark className="size-9" />
        <span className="font-display text-[1.375rem] leading-none">{P.appName}</span>
      </Link>
      <p className="mt-5 px-3 text-small leading-snug">
        <span className="block font-medium">{name}</span>
        <span className="text-ink-soft">{roleLabel}</span>
      </p>

      <nav aria-label={P.nav.menu} className="mt-6 flex-1 space-y-6 overflow-y-auto">
        {groups.map((g, gi) => (
          <div key={g.label ?? gi}>
            {g.label ? <p className="mb-1 px-3 text-[0.75rem] font-medium tracking-wide text-ink-soft uppercase">{g.label}</p> : null}
            <ul className="space-y-0.5">
              {g.items.map((item) => {
                const Icon = ICONS[item.icon as keyof typeof ICONS] ?? Home;
                const active = isActive(path, item.href);
                const badge = item.badge ? badges[item.badge] : 0;
                return (
                  <li key={item.href}>
                    <Link
                      href={item.href}
                      onClick={onNavigate}
                      aria-current={active ? "page" : undefined}
                      className={`${row} ${active ? "bg-brand text-brand-ink" : "text-ink hover:bg-paper-3"}`}
                    >
                      <Icon aria-hidden className="size-4.5 shrink-0" />
                      <span className="flex-1">{item.label}</span>
                      {badge > 0 ? (
                        <span className={`tabular grid min-w-6 place-items-center rounded-full px-1.5 text-[0.75rem] font-medium ${active ? "bg-brand-ink/20" : "bg-brand text-brand-ink"}`}>
                          {badge}
                        </span>
                      ) : null}
                    </Link>
                  </li>
                );
              })}
            </ul>
          </div>
        ))}
      </nav>

      <div className="mt-6 space-y-0.5 pt-4">
        <a href="/" target="_blank" rel="noopener noreferrer" className={`${row} text-ink hover:bg-paper-3`}>
          <ExternalLink aria-hidden className="size-4.5" />
          {P.nav.viewSite}
        </a>
        <button type="button" onClick={toggleTheme} className={`${row} w-full text-left text-ink hover:bg-paper-3`}>
          {isDark ? <Sun aria-hidden className="size-4.5" /> : <Moon aria-hidden className="size-4.5" />}
          {isDark ? P.nav.theme.light : P.nav.theme.dark}
        </button>
        <form action={signOut}>
          <button type="submit" className={`${row} w-full text-left text-ink hover:bg-paper-3`}>
            <LogOut aria-hidden className="size-4.5" />
            {P.nav.signOut}
          </button>
        </form>
      </div>
    </div>
  );
}

/** Menú lateral en computadora; barra superior con menú deslizable en teléfono. */
export function PanelNav(props: Props) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <aside className="sticky top-0 hidden h-dvh w-64 shrink-0 bg-paper-2 px-3 py-6 lg:block">
        <NavBody {...props} />
      </aside>
      <div className="sticky top-0 z-30 flex h-16 items-center justify-between bg-paper-2 px-4 lg:hidden">
        <Link href="/panel" className="flex items-center gap-2.5">
          <LogoMark className="size-8" />
          <span className="font-display text-[1.25rem] leading-none">{P.appName}</span>
        </Link>
        <Sheet open={open} onOpenChange={setOpen}>
          <SheetTrigger className="inline-flex min-h-11 items-center gap-2 rounded-full px-4 font-medium hover:bg-paper-3">
            <Menu aria-hidden className="size-5" />
            {P.nav.menu}
            {props.badges.messages > 0 ? <span className="size-2 rounded-full bg-brand" aria-hidden /> : null}
          </SheetTrigger>
          <SheetContent side="left" className="w-72 bg-paper-2 px-3 py-6">
            <SheetTitle className="sr-only">{P.nav.menu}</SheetTitle>
            <SheetDescription className="sr-only">{props.name}</SheetDescription>
            <NavBody {...props} onNavigate={() => setOpen(false)} />
          </SheetContent>
        </Sheet>
      </div>
    </>
  );
}
