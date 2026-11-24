/**
 * Nombres en español de los campos del contenido (para el editor automático
 * de páginas y ajustes). Si una clave no está aquí, se muestra separada en
 * palabras. Las páginas también tienen nombre propio.
 */
export const FIELD_LABELS: Record<string, string> = {
  // Generales
  title: "Título",
  heading: "Título",
  subtitle: "Subtítulo",
  lead: "Entrada",
  text: "Texto",
  body: "Texto",
  description: "Descripción",
  summary: "Resumen",
  label: "Texto del botón o enlace",
  href: "Dirección del enlace",
  link: "Enlace",
  links: "Enlaces",
  linkLabel: "Texto del enlace",
  items: "Elementos",
  image: "Imagen",
  images: "Imágenes",
  src: "Archivo",
  alt: "Descripción de la imagen (para lectores de pantalla)",
  video: "Video",
  poster: "Imagen de portada del video",
  mp4: "Video (MP4)",
  webm: "Video (WebM)",
  seo: "Buscadores (Google)",
  intro: "Cabecera",
  cta: "Llamado a la acción",
  primary: "Botón principal",
  secondary: "Botón secundario",
  question: "Pregunta",
  answer: "Respuesta",
  steps: "Pasos",
  notes: "Notas",
  enabled: "Activo",
  limit: "Cantidad a mostrar",
  updated: "Fecha de actualización",
  paragraphs: "Párrafos",
  // Inicio
  hero: "Portada",
  chapters: "Capítulos de la portada",
  statement: "Frase principal",
  values: "Valores",
  services: "Tratamientos",
  featured: "Destacados",
  variant: "Estilo",
  slug: "Identificador",
  stats: "Cifras",
  foundedYear: "Año de fundación",
  unit: "Unidad",
  kind: "Tipo",
  team: "Equipo",
  firstVisit: "Tu primera visita",
  testimonial: "Testimonios",
  payments: "Formas de pago",
  groups: "Grupos",
  initials: "Iniciales",
  locations: "Sedes",
  faq: "Preguntas frecuentes",
  durationUnit: "Unidad de minutos",
  hoursUnit: "Unidad de horas",
  fromLabel: "Texto antes del precio",
  prevLabel: "Texto del botón anterior",
  nextLabel: "Texto del botón siguiente",
  counter: "Contador",
  nextSlotService: "Tratamiento para «próxima hora libre»",
  headingStart: "Título (primera parte)",
  headingEnd: "Título (segunda parte)",
  whatsappLabel: "Texto del botón de WhatsApp",
  // Ajustes del sitio
  name: "Nombre",
  shortName: "Nombre corto",
  tagline: "Lema",
  locale: "Idioma y país",
  currency: "Moneda",
  contact: "Contacto",
  phone: "Teléfono (enlace)",
  phoneDisplay: "Teléfono (como se muestra)",
  whatsapp: "WhatsApp (solo números, con código de país)",
  whatsappDisplay: "WhatsApp (como se muestra)",
  whatsappMessage: "Mensaje inicial de WhatsApp",
  email: "Correo",
  announcement: "Aviso superior",
  nav: "Menú",
  menu: "Tipo de menú",
  social: "Redes sociales",
  network: "Red",
  url: "Dirección",
  footer: "Pie de página",
  signoff: "Despedida",
  message: "Mensaje",
  contactLabels: "Nombres de los canales",
  legalLinks: "Enlaces legales",
  imprint: "Línea final",
  servicesHelp: "Ayuda del menú de servicios",
  labels: "Textos de botones y avisos",
  // Páginas interiores
  detail: "Página de detalle",
  notes_: "Notas",
  story: "Historia",
  principles: "Principios",
  technology: "Tecnología",
  warning: "Advertencia",
  cases: "Casos",
  form: "Formulario",
  errors: "Mensajes de error",
  categories: "Categorías",
  calendar: "Calendario",
  summary_: "Resumen",
  status: "Estados",
  help: "Ayuda",
  notFound: "Página no encontrada",
  error: "Error",
  // Asistente
  launcher: "Botón flotante",
  open: "Texto para abrir",
  close: "Texto para cerrar",
  greeting: "Saludo",
  disclaimer: "Aviso (información general)",
  quickReplies: "Botones rápidos",
  placeholder: "Texto de ayuda del campo",
  send: "Botón enviar",
  typing: "Mientras escribe",
  newReply: "Aviso de nueva respuesta (lectores de pantalla)",
  basicMode: "Mensaje del modo básico (sin IA)",
  rate: "Demasiados intentos",
  generic: "Error general",
  tooLong: "Mensaje muy largo",
  offline: "Sin conexión",
  retry: "Botón para reintentar",
  answers: "Respuestas automáticas",
  thanks: "Agradecimiento",
  hours: "Horarios",
  hoursClosed: "Aviso de cierre ({location}, {dates}, {reason})",
  priceFrom: "Precio desde ({service}, {price})",
  priceOnEvaluation: "Precio a evaluar ({service})",
  priceAsk: "Preguntar por cuál tratamiento",
  priceQuestion: "Pregunta de los botones de precio ({service})",
  priceNote: "Nota de precios",
  booking: "Reservar",
  bookingService: "Reservar un tratamiento ({service})",
  emergency: "Urgencia",
  emergencySevere: "Urgencia grave (hospital)",
  medical: "Pedido de diagnóstico o receta",
  outOfScope: "Pregunta fuera de tema",
  fallback: "Sin respuesta segura",
  actions: "Botones de las respuestas",
  prices: "Precios",
  human: "Hablar con una persona",
  consent: "Autorización de datos",
  consentLink: "Texto del enlace de privacidad",
  submit: "Botón de enviar",
  submitting: "Mientras envía",
  success: "Mensaje de envío correcto",
  back: "Volver",
  transcript: "Encabezado de la conversación",
  optional: "Marca de opcional",
  book: "Reservar",
  service: "Tratamiento ({service})",
};

export const PAGE_NAMES: Record<string, string> = {
  inicio: "Inicio",
  servicios: "Tratamientos",
  equipo: "Equipo",
  sedes: "Sedes",
  precios: "Precios",
  nosotros: "Nosotros",
  blog: "Blog",
  "preguntas-frecuentes": "Preguntas frecuentes",
  urgencias: "Urgencias",
  contacto: "Contacto",
  reservar: "Reservar (asistente)",
  cita: "Página de la cita",
  privacidad: "Privacidad",
  terminos: "Términos",
  "aviso-medico": "Aviso médico",
  errores: "Errores (404 y fallos)",
  asistente: "Asistente del sitio",
};

/** "nextSlotService" → "Next slot service" (si no hay nombre en español). */
export function labelFor(key: string): string {
  if (FIELD_LABELS[key]) return FIELD_LABELS[key];
  if (/^\d+$/.test(key)) return `#${Number(key) + 1}`;
  const words = key.replace(/([a-z])([A-Z])/g, "$1 $2").replace(/[_-]/g, " ").toLowerCase();
  return words.charAt(0).toUpperCase() + words.slice(1);
}

/** Campos de texto largo (se editan en un recuadro más alto). */
export const LONG_KEYS = new Set(["text", "lead", "body", "answer", "description", "message", "bio", "quote", "excerpt", "statement", "paragraphs", "signoff", "notesHint", "phoneHint"]);

/**
 * Ordena las claves como en la semilla (el orden de la página). La base no
 * conserva el orden de un JSON. "seo" va al final: es de buscadores, no se ve.
 */
export function orderLike<T extends Record<string, unknown>>(seed: Record<string, unknown>, value: T, top = true): T {
  const isObj = (v: unknown): v is Record<string, unknown> => !!v && typeof v === "object" && !Array.isArray(v);
  const keys = [...Object.keys(seed), ...Object.keys(value).filter((k) => !(k in seed))];
  const ordered = top ? [...keys.filter((k) => k !== "seo"), ...keys.filter((k) => k === "seo")] : keys;
  return Object.fromEntries(
    ordered
      .filter((k) => k in value)
      .map((k) => {
        const s = seed[k];
        const v = value[k];
        if (isObj(s) && isObj(v)) return [k, orderLike(s, v, false)];
        if (Array.isArray(s) && Array.isArray(v) && isObj(s[0])) return [k, v.map((item) => (isObj(item) ? orderLike(s[0] as Record<string, unknown>, item, false) : item))];
        return [k, v];
      }),
  ) as T;
}
