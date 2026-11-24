/**
 * CONTENIDO INICIAL DE EJEMPLO (inventado).
 *
 * Es la semilla que se carga en la base de datos en la fase 2 y que se
 * reemplaza desde el panel. Teléfonos, direcciones, precios y horarios son
 * de ejemplo: ver ENTREGA.md para la lista de lo que hay que cambiar.
 */
import type { LocationSummary, ServiceCategory, ServiceSummary, SiteSettings, WeeklyHours } from "@/lib/content/types";

export const seedSettings: SiteSettings = {
  name: "Lumina Dental",
  shortName: "Lumina",
  tagline: "Odontología precisa, trato humano.",
  description:
    "Clínica dental en Miraflores y San Isidro. Diagnóstico digital, especialistas en cada área y citas en línea con disponibilidad real.",
  timezone: "America/Lima",
  locale: "es-PE",
  currency: "USD",
  contact: {
    phone: "+5115550100",
    phoneDisplay: "(01) 555 0100",
    whatsapp: "51955500100",
    whatsappDisplay: "+51 955 500 100",
    whatsappMessage: "Hola, Lumina Dental. Quisiera información para agendar una cita.",
    email: "hola@lumina-dental.example",
  },
  announcement: {
    enabled: true,
    text: "Nueva sede en San Isidro: la primera evaluación es sin costo hasta el 31 de enero.",
    href: "/reservar?sede=san-isidro",
    linkLabel: "Reservar",
  },
  nav: [
    { label: "Servicios", href: "/servicios", menu: "services" },
    { label: "Equipo", href: "/equipo" },
    { label: "Sedes", href: "/sedes" },
    { label: "Precios", href: "/precios" },
    { label: "Nosotros", href: "/nosotros" },
    { label: "Blog", href: "/blog" },
  ],
  social: [
    { network: "instagram", label: "Instagram", url: "https://instagram.com/" },
    { network: "facebook", label: "Facebook", url: "https://facebook.com/" },
  ],
  footer: {
    signoff: "Te esperamos.",
    message: "Escríbenos o llámanos: respondemos el mismo día, de lunes a sábado. Si tienes dolor o una urgencia, dilo en tu primer mensaje y te priorizamos.",
    contactLabels: { phone: "Llámanos", whatsapp: "Escríbenos por WhatsApp", email: "Correo" },
    legalLinks: [
      { label: "Privacidad", href: "/privacidad" },
      { label: "Términos", href: "/terminos" },
      { label: "Aviso médico", href: "/aviso-medico" },
    ],
    imprint: "© {year} Lumina Dental · Lima, Perú",
  },
  servicesHelp: {
    title: "¿No sabes qué tratamiento necesitas?",
    text: "Empieza por una evaluación: revisamos tu boca completa y te explicamos opciones y costos por escrito.",
    link: { label: "Reservar evaluación", href: "/reservar?servicio=evaluacion" },
  },
  labels: {
    book: "Reservar cita",
    bookShort: "Reservar",
    call: "Llamar",
    whatsapp: "WhatsApp",
    menu: "Menú",
    closeMenu: "Cerrar menú",
    services: "Servicios",
    allServices: "Ver todos los servicios",
    skipToContent: "Saltar al contenido",
    home: "Inicio",
    breadcrumbLabel: "Estás aquí",
    openNow: "Abierto ahora",
    closedNow: "Cerrado ahora",
    closedToday: "Hoy cerrado",
    closesAt: "cierra a las {time}",
    opensAt: "abre a las {time}",
    opensDayAt: "abre el {day} a las {time}",
    locationsHeading: "Sedes",
    contactHeading: "Contacto",
    servicesHeading: "Servicios",
    legalHeading: "Legal",
    directions: "Cómo llegar",
    primaryNavLabel: "Navegación principal",
    mobileBarLabel: "Acciones rápidas",
    dismissAnnouncement: "Ocultar aviso",
    weekdaysShort: ["dom", "lun", "mar", "mié", "jue", "vie", "sáb"],
    weekdays: ["Domingo", "Lunes", "Martes", "Miércoles", "Jueves", "Viernes", "Sábado"],
    closed: "Cerrado",
    rangeSeparator: "a",
    nextSlot: "Próxima hora libre",
    nextSlotNone: "Ver horas disponibles",
    today: "hoy",
    tomorrow: "mañana",
    weekdaysLong: ["domingo", "lunes", "martes", "miércoles", "jueves", "viernes", "sábado"],
  },
};

export const seedCategories: ServiceCategory[] = [
  { slug: "prevencion", name: "Prevención", order: 1 },
  { slug: "estetica", name: "Estética", order: 2 },
  { slug: "ortodoncia", name: "Ortodoncia", order: 3 },
  { slug: "rehabilitacion", name: "Rehabilitación", order: 4 },
  { slug: "urgencias", name: "Urgencias", order: 5 },
];

export const seedServices: ServiceSummary[] = [
  { slug: "evaluacion", name: "Evaluación y diagnóstico", categorySlug: "prevencion", summary: "Examen completo, fotos intraorales y plan de tratamiento por escrito.", durationMinutes: 45, priceFrom: 35, order: 1 },
  { slug: "limpieza-profunda", name: "Limpieza dental profunda", categorySlug: "prevencion", summary: "Retiro de sarro con ultrasonido y pulido, sin prisas.", durationMinutes: 60, priceFrom: 60, order: 2 },
  { slug: "odontopediatria", name: "Odontopediatría", categorySlug: "prevencion", summary: "Primeras visitas tranquilas para niños desde los 2 años.", durationMinutes: 45, priceFrom: 40, order: 3 },
  { slug: "blanqueamiento", name: "Blanqueamiento", categorySlug: "estetica", summary: "Blanqueamiento en consultorio con control de sensibilidad.", durationMinutes: 90, priceFrom: 220, order: 4 },
  { slug: "carillas", name: "Carillas de porcelana", categorySlug: "estetica", summary: "Diseño de sonrisa digital antes de tocar un diente.", durationMinutes: 90, priceFrom: 380, order: 5 },
  { slug: "brackets", name: "Brackets", categorySlug: "ortodoncia", summary: "Ortodoncia fija metálica o estética, con controles mensuales.", durationMinutes: 60, priceFrom: 1200, order: 6 },
  { slug: "alineadores", name: "Alineadores invisibles", categorySlug: "ortodoncia", summary: "Plan 3D que ves antes de empezar, cambios cada dos semanas.", durationMinutes: 60, priceFrom: 1900, order: 7 },
  { slug: "implantes", name: "Implante dental", categorySlug: "rehabilitacion", summary: "Implante guiado por tomografía, con corona incluida.", durationMinutes: 90, priceFrom: 950, order: 8 },
  { slug: "coronas", name: "Coronas y prótesis", categorySlug: "rehabilitacion", summary: "Coronas de zirconio fabricadas a medida.", durationMinutes: 60, priceFrom: 320, order: 9 },
  { slug: "endodoncia", name: "Endodoncia", categorySlug: "rehabilitacion", summary: "Tratamiento de conducto con anestesia y microscopio.", durationMinutes: 90, priceFrom: 180, order: 10 },
  { slug: "periodoncia", name: "Periodoncia", categorySlug: "rehabilitacion", summary: "Tratamiento de encías que sangran o se retraen.", durationMinutes: 60, priceFrom: 90, order: 11 },
  { slug: "urgencia", name: "Urgencia dental", categorySlug: "urgencias", summary: "Dolor, golpe o pieza rota: te atendemos el mismo día.", durationMinutes: 45, priceFrom: 50, order: 12 },
];

const closed: never[] = [];

const miraflores: WeeklyHours = {
  0: closed,
  1: [{ start: "09:00", end: "13:00" }, { start: "15:00", end: "20:00" }],
  2: [{ start: "09:00", end: "13:00" }, { start: "15:00", end: "20:00" }],
  3: [{ start: "09:00", end: "13:00" }, { start: "15:00", end: "20:00" }],
  4: [{ start: "09:00", end: "13:00" }, { start: "15:00", end: "20:00" }],
  5: [{ start: "09:00", end: "13:00" }, { start: "15:00", end: "20:00" }],
  6: [{ start: "09:00", end: "14:00" }],
};

const sanIsidro: WeeklyHours = {
  0: closed,
  1: [{ start: "08:00", end: "19:00" }],
  2: [{ start: "08:00", end: "19:00" }],
  3: [{ start: "08:00", end: "19:00" }],
  4: [{ start: "08:00", end: "19:00" }],
  5: [{ start: "08:00", end: "19:00" }],
  6: [{ start: "09:00", end: "13:00" }],
};

const holidays = [
  { from: "2026-12-25", to: "2026-12-25", reason: "Navidad" },
  { from: "2027-01-01", to: "2027-01-01", reason: "Año Nuevo" },
];

export const seedLocations: LocationSummary[] = [
  {
    slug: "miraflores",
    name: "Miraflores",
    district: "Miraflores, Lima",
    address: "Av. José Larco 812, piso 3",
    reference: "A dos cuadras del Parque Kennedy",
    phone: "+5115550100",
    phoneDisplay: "(01) 555 0100",
    lat: -12.1226,
    lng: -77.0296,
    imagePath: "/media/site/clinic-operatory-window.webp",
    hours: miraflores,
    closures: holidays,
    order: 1,
  },
  {
    slug: "san-isidro",
    name: "San Isidro",
    district: "San Isidro, Lima",
    address: "Calle Las Begonias 450, oficina 201",
    reference: "A cinco minutos del Parque El Olivar",
    phone: "+5115550200",
    phoneDisplay: "(01) 555 0200",
    lat: -12.0968,
    lng: -77.0352,
    imagePath: "/media/site/clinic-operatory-chair.webp",
    hours: sanIsidro,
    closures: holidays,
    order: 2,
  },
];
