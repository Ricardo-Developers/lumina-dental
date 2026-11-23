"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/utils";

/** Enlace de navegación que marca la página actual (aria-current + subrayado). */
export function NavLink({
  href,
  children,
  className,
  onNavigate,
}: {
  href: string;
  children: React.ReactNode;
  className?: string;
  onNavigate?: () => void;
}) {
  const pathname = usePathname();
  const active = pathname === href || (href !== "/" && pathname.startsWith(`${href}/`));

  return (
    <Link
      href={href}
      aria-current={active ? "page" : undefined}
      onClick={onNavigate}
      className={cn(
        "relative inline-flex min-h-11 items-center underline-offset-[6px] decoration-2 transition-colors duration-(--dur-tap) hover:text-ink hover:underline aria-[current=page]:text-ink aria-[current=page]:underline",
        className,
      )}
    >
      {children}
    </Link>
  );
}
