import { CAN, type StaffRole } from "@/lib/auth/staff";
import { P } from "./strings";

export type NavItem = { href: string; label: string; icon: string; badge?: "messages" };
export type NavGroup = { label?: string; items: NavItem[] };

/**
 * Menú del panel según el rol. Solo incluye páginas que existen (READY):
 * así nunca hay un enlace que no lleva a ningún lado.
 */
export const READY = new Set<string>(["/panel", "/panel/citas", "/panel/citas/nueva", "/panel/pacientes", "/panel/especialistas", "/panel/tratamientos", "/panel/sedes", "/panel/sitio/paginas", "/panel/sitio/general", "/panel/sitio/preguntas", "/panel/sitio/testimonios", "/panel/sitio/blog", "/panel/sitio/imagenes", "/panel/mensajes", "/panel/configuracion/reservas", "/panel/configuracion/asistente", "/panel/configuracion/usuarios", "/panel/configuracion/actividad"]);

export function navFor(role: StaffRole): NavGroup[] {
  const groups: NavGroup[] = [
    {
      items: [
        { href: "/panel", label: P.nav.home, icon: "home" },
        { href: "/panel/citas", label: P.nav.appointments, icon: "calendar" },
        ...(CAN.managePatients(role) ? [{ href: "/panel/pacientes", label: P.nav.patients, icon: "users" }] : []),
        ...(CAN.readMessages(role) ? [{ href: "/panel/mensajes", label: P.nav.messages, icon: "inbox", badge: "messages" as const }] : []),
      ],
    },
    ...(CAN.manageClinic(role)
      ? [
          {
            label: P.nav.clinic,
            items: [
              { href: "/panel/especialistas", label: P.nav.dentists, icon: "stethoscope" },
              { href: "/panel/tratamientos", label: P.nav.services, icon: "list" },
              { href: "/panel/sedes", label: P.nav.locations, icon: "map" },
            ],
          },
        ]
      : []),
    ...(CAN.manageSite(role)
      ? [
          {
            label: P.nav.site,
            items: [
              { href: "/panel/sitio/paginas", label: P.nav.pages, icon: "file" },
              { href: "/panel/sitio/general", label: P.nav.general, icon: "palette" },
              { href: "/panel/sitio/preguntas", label: P.nav.faqs, icon: "help" },
              { href: "/panel/sitio/testimonios", label: P.nav.testimonials, icon: "quote" },
              { href: "/panel/sitio/blog", label: P.nav.posts, icon: "pen" },
              { href: "/panel/sitio/imagenes", label: P.nav.media, icon: "image" },
            ],
          },
        ]
      : []),
    ...(CAN.manageClinic(role)
      ? [
          {
            label: P.nav.settings,
            items: [
              { href: "/panel/configuracion/reservas", label: P.nav.booking, icon: "settings" },
              { href: "/panel/configuracion/asistente", label: P.nav.assistant, icon: "assistant" },
              ...(CAN.manageUsers(role) ? [{ href: "/panel/configuracion/usuarios", label: P.nav.users, icon: "shield" }] : []),
              ...(CAN.viewActivity(role) ? [{ href: "/panel/configuracion/actividad", label: P.nav.activity, icon: "activity" }] : []),
            ],
          },
        ]
      : []),
  ];
  return groups.map((g) => ({ ...g, items: g.items.filter((i) => READY.has(i.href)) })).filter((g) => g.items.length > 0);
}
