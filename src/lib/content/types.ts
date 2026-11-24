/**
 * Forma del contenido editable del sitio.
 * Todo lo que ve el visitante (textos, contactos, horarios, menús) tiene un
 * tipo aquí. En la fase 2 estas formas se guardan en Supabase y se editan
 * desde el panel; los componentes solo reciben estos objetos por props.
 */

/** Día de la semana: 0 = domingo … 6 = sábado (igual que Date.getDay). */
export type Weekday = 0 | 1 | 2 | 3 | 4 | 5 | 6;

/** Una franja de atención en hora local de la clínica, "HH:MM" 24 h. */
export type TimeRange = { start: string; end: string };

/** Horario semanal: cada día puede tener varias franjas (turno partido) o ninguna. */
export type WeeklyHours = Record<Weekday, TimeRange[]>;

/** Cierre puntual (feriado, vacaciones de sede). Fechas locales "YYYY-MM-DD", ambas incluidas. */
export type Closure = { from: string; to: string; reason: string };

export type NavLink = {
  label: string;
  href: string;
  /** "services" despliega el menú de servicios en este enlace. */
  menu?: "services";
};

export type Announcement = {
  enabled: boolean;
  text: string;
  href?: string;
  linkLabel?: string;
};

export type ContactInfo = {
  /** Número en formato internacional para enlaces tel: (+51…). */
  phone: string;
  /** Cómo se muestra el número. */
  phoneDisplay: string;
  /** Número de WhatsApp solo con dígitos, con código de país (51…). */
  whatsapp: string;
  /** Cómo se muestra el número de WhatsApp. */
  whatsappDisplay: string;
  /** Mensaje inicial que se precarga al abrir WhatsApp. */
  whatsappMessage: string;
  email: string;
};

export type SocialLink = { network: "instagram" | "facebook" | "tiktok" | "youtube" | "linkedin"; label: string; url: string };

/**
 * Textos cortos de la interfaz (botones, etiquetas, avisos de accesibilidad).
 * También son contenido: se editan desde el panel.
 * Las llaves {time} y {year} se reemplazan al mostrar.
 */
export type UiLabels = {
  book: string;
  bookShort: string;
  call: string;
  whatsapp: string;
  menu: string;
  closeMenu: string;
  services: string;
  allServices: string;
  skipToContent: string;
  /** Primer paso de la ruta de navegación ("Inicio") y su nombre accesible. */
  home: string;
  breadcrumbLabel: string;
  openNow: string;
  closedNow: string;
  closedToday: string;
  closesAt: string;
  opensAt: string;
  opensDayAt: string;
  locationsHeading: string;
  contactHeading: string;
  servicesHeading: string;
  legalHeading: string;
  directions: string;
  primaryNavLabel: string;
  mobileBarLabel: string;
  dismissAnnouncement: string;
  weekdaysShort: [string, string, string, string, string, string, string];
  /** Nombres completos, de domingo a sábado: "Lunes a viernes". */
  weekdays: [string, string, string, string, string, string, string];
  /** Día sin atención en la tabla de horarios. */
  closed: string;
  /** Palabra que une rangos: "lun a vie", "09:00 a 13:00". */
  rangeSeparator: string;
  nextSlot: string;
  nextSlotNone: string;
  today: string;
  tomorrow: string;
  weekdaysLong: [string, string, string, string, string, string, string];
};

export type FooterContent = {
  signoff: string;
  message: string;
  /** Etiquetas de las filas de contacto del pie. */
  contactLabels: { phone: string; whatsapp: string; email: string };
  legalLinks: NavLink[];
  /** Línea final tipo imprenta. Admite {year}. */
  imprint: string;
};

export type SiteSettings = {
  name: string;
  shortName: string;
  tagline: string;
  description: string;
  timezone: string;
  locale: string;
  currency: string;
  contact: ContactInfo;
  announcement: Announcement;
  nav: NavLink[];
  social: SocialLink[];
  footer: FooterContent;
  /** Tarjeta del menú de servicios para quien no sabe qué necesita. */
  servicesHelp: { title: string; text: string; link: CtaLink };
  labels: UiLabels;
};

export type ServiceCategory = { slug: string; name: string; order: number };

export type ServiceSummary = {
  slug: string;
  name: string;
  categorySlug: string;
  /** Frase corta para menús y listas (máx. ~90 caracteres). */
  summary: string;
  durationMinutes: number;
  /** Precio orientativo "desde", en la moneda del sitio. null = a evaluar. */
  priceFrom: number | null;
  order: number;
};

export type LocationSummary = {
  slug: string;
  name: string;
  district: string;
  address: string;
  reference: string;
  phone: string;
  phoneDisplay: string;
  lat: number;
  lng: number;
  /** Foto de la sede (ruta en /public o Storage); null si aún no hay. */
  imagePath: string | null;
  hours: WeeklyHours;
  closures: Closure[];
  order: number;
};

/** Todo lo que necesitan la cabecera, el pie y la barra móvil. */
export type SiteShell = {
  /** Colores, letras y logo (site_settings.theme). */
  theme: import("./theme").Theme;
  settings: SiteSettings;
  categories: ServiceCategory[];
  services: ServiceSummary[];
  locations: LocationSummary[];
};

/* ---------------------------------------------------------------------------
 * Página de Inicio (tabla pages, slug "inicio", columna sections)
 * ------------------------------------------------------------------------- */

export type ImageRef = { src: string; alt: string };

export type CtaLink = { label: string; href: string };

export type HeroChapter = {
  title: string;
  text: string;
  primary?: CtaLink;
  secondary?: CtaLink;
  /** Muestra la próxima hora libre en este capítulo. */
  showNextSlot?: boolean;
};

export type HomeContent = {
  hero: {
    /** Capítulos que cambian mientras el video avanza con el scroll. */
    chapters: HeroChapter[];
    skipLabel: string;
    /** Servicio con el que se calcula la "próxima hora libre". */
    nextSlotService: string;
    imageAlt: string;
  };
  /** Declaración que sube sobre la portada. */
  intro: {
    statement: string;
    text: string;
    link: CtaLink;
    values: { title: string; text: string }[];
    image: ImageRef;
  };
  services: {
    heading: string;
    text: string;
    linkLabel: string;
    durationUnit: string;
    hoursUnit: string;
    fromLabel: string;
    /** Servicios destacados en mosaico: "tint" (color), "photo" (foto de fondo), "wide" (foto + texto). */
    featured: { slug: string; variant: "tint" | "photo" | "wide"; image?: ImageRef }[];
  };
  technology: {
    heading: string;
    background: ImageRef;
    card: { title: string; line: string; fact: string; image: ImageRef; actionLabel: string };
  };
  /** Cifras: los años salen del año de fundación; el resto se cuenta desde la base. */
  stats: {
    foundedYear: number;
    items: { kind: "years" | "dentists" | "services" | "locations"; unit: string; label: string; text: string }[];
  };
  team: {
    heading: string;
    text: string;
    linkLabel: string;
  };
  /** Tu primera visita: pasos numerados y un clip del equipo. */
  firstVisit: {
    heading: string;
    text: string;
    steps: { title: string; text: string }[];
    cta: CtaLink;
    video: { mp4: string; webm?: string; poster: string; label: string };
  };
  testimonial: { heading: string; prevLabel: string; nextLabel: string; counter: string };
  /** Formas de pago, convenios y financiamiento. */
  payments: {
    heading: string;
    text: string;
    groups: { title: string; items: { initials: string; title: string; text: string }[] }[];
  };
  pricing: { heading: string; note: string; linkLabel: string; image: ImageRef };
  /** Sedes: título, una línea y una tarjeta con foto por sede. */
  locations: { title: string; text: string };
  /** Preguntas frecuentes: las primeras `limit`, en acordeón. */
  faq: { heading: string; linkLabel: string; limit: number };
  /** Cierre: titular en dos partes con una foto pequeña entre ellas. */
  cta: { headingStart: string; headingEnd: string; text: string; image: ImageRef; primary: CtaLink; whatsappLabel: string };
};
