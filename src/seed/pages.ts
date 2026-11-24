/**
 * TEXTOS DE LAS PÁGINAS (contenido de ejemplo, editable desde el panel).
 * Se guardan en la tabla `pages` (columna `sections`).
 */
import { PAGE_SLUGS } from "@/lib/content/page-types";
import { seedSitePages } from "./site-pages";
import type { HomeContent } from "@/lib/content/types";

export const seedHome: HomeContent = {
  hero: {
    chapters: [
      {
        title: "Odontología precisa, trato humano.",
        text: "Clínica dental en Miraflores y San Isidro, con un equipo que te explica cada paso antes de empezar.",
        primary: { label: "Agenda tu evaluación", href: "/reservar?servicio=evaluacion" },
        secondary: { label: "Ver servicios", href: "/servicios" },
      },
      {
        title: "Luz natural y tecnología al día.",
        text: "Consultorios pensados para que estés tranquilo desde que te sientas.",
      },
      {
        title: "Tu próxima cita, en dos minutos.",
        text: "Elige servicio, dentista y hora. Queda confirmada al instante.",
        primary: { label: "Reservar mi cita", href: "/reservar" },
        secondary: { label: "Ver servicios", href: "/servicios" },
        showNextSlot: true,
      },
    ],
    skipLabel: "Saltar la intro",
    nextSlotService: "evaluacion",
    imageAlt: "Consultorio de Lumina Dental: sillón dental junto a una ventana grande con luz de día",
  },
  intro: {
    statement: "Primero te escuchamos. Después te mostramos qué pasa en tu boca y cuánto cuesta arreglarlo. Solo entonces empezamos.",
    text: "Así trabajamos desde la primera cita: sin prisa, con tus radiografías en pantalla y un plan por escrito que entiendes sin ser dentista.",
    link: { label: "Conoce cómo trabajamos", href: "/nosotros" },
    values: [
      { title: "Precios claros", text: "Recibes el presupuesto por escrito antes de cualquier tratamiento." },
      { title: "Citas puntuales", text: "Agendamos con margen para atenderte a la hora que reservaste." },
      { title: "Un solo equipo", text: "Ortodoncia, implantes y estética coordinados en la misma clínica." },
    ],
    image: { src: "/media/stock/operatory-teal-cabinets.webp", alt: "Consultorio dental con pantalla de radiografías" },
  },
  services: {
    heading: "Lo que hacemos, de la limpieza al implante",
    text: "Doce tratamientos con su duración y su precio de referencia. Elige el tuyo y reserva en línea.",
    linkLabel: "Ver todos los servicios",
    durationUnit: "min",
    hoursUnit: "h",
    fromLabel: "Desde",
    featured: [
      { slug: "limpieza-profunda", variant: "tint" },
      { slug: "odontopediatria", variant: "photo", image: { src: "/media/site/kid-thumbs-up.webp", alt: "Niño sonriendo con el pulgar arriba en el consultorio" } },
      { slug: "implantes", variant: "wide", image: { src: "/media/stock/implant-anatomy-model.webp", alt: "Maqueta de un implante dental junto a dientes naturales" } },
    ],
  },
  technology: {
    heading: "Ves lo mismo que tu dentista",
    background: { src: "/media/site/operatory-xray-screen.webp", alt: "Radiografía panorámica en la pantalla del consultorio" },
    card: {
      title: "Diagnóstico digital",
      line: "Radiografía panorámica y escáner intraoral 3D",
      fact: "Tus imágenes en pantalla en segundos, y una copia para ti",
      image: { src: "/media/stock/dental-3d-scan.webp", alt: "Modelo 3D de una dentadura en la pantalla del escáner" },
      actionLabel: "Reservar evaluación",
    },
  },
  stats: {
    foundedYear: 2014,
    items: [
      { kind: "years", unit: "años", label: "de experiencia clínica", text: "Desde que abrimos la primera consulta en Miraflores." },
      { kind: "dentists", unit: "especialistas", label: "en un mismo equipo", text: "Cada caso se revisa entre colegas antes de proponerte un plan." },
      { kind: "services", unit: "tratamientos", label: "con precio de referencia", text: "De la limpieza al implante, todos con duración y precio publicados." },
      { kind: "locations", unit: "sedes", label: "en Lima", text: "Miraflores y San Isidro, de lunes a sábado." },
    ],
  },
  team: {
    heading: "Tres especialistas, un mismo criterio",
    text: "Cada caso se conversa en equipo. Tú eliges con quién atenderte.",
    linkLabel: "Conoce al equipo",
  },
  firstVisit: {
    heading: "Tu primera visita, sin sorpresas",
    text: "Esto es lo que pasa desde que cruzas la puerta.",
    steps: [
      { title: "Llegas y te recibimos", text: "Recepción confirma tus datos en un minuto. Si reservaste en línea, ya tenemos todo." },
      { title: "Conversamos", text: "Antes de mirar, escuchamos: qué te molesta, qué te preocupa y qué esperas del tratamiento." },
      { title: "Revisamos juntos", text: "Examen completo con fotos y radiografía digital. Ves en pantalla lo mismo que tu dentista." },
      { title: "Sales con un plan", text: "Opciones, prioridades y costos por escrito. Tú decides cuándo y por dónde empezar." },
    ],
    cta: { label: "Reservar mi primera visita", href: "/reservar?servicio=evaluacion" },
    video: {
      mp4: "/media/motion/team-at-work.mp4",
      webm: "/media/motion/team-at-work.webm",
      poster: "/media/motion/team-at-work-poster.webp",
      label: "Especialistas de Lumina Dental atendiendo a un paciente",
    },
  },
  testimonial: {
    heading: "Lo que cuentan nuestros pacientes",
    prevLabel: "Testimonio anterior",
    nextLabel: "Testimonio siguiente",
    counter: "{n} de {total}",
  },
  payments: {
    heading: "Pagar no debería ser el problema",
    text: "Aceptamos los medios de pago más usados en Lima y te damos el presupuesto por escrito antes de empezar.",
    groups: [
      {
        title: "Formas de pago",
        items: [
          { initials: "S/", title: "Efectivo", text: "Soles o dólares, al tipo de cambio del día." },
          { initials: "TC", title: "Tarjetas", text: "Débito y crédito, en una sola cuota o en varias." },
          { initials: "Y", title: "Yape", text: "Pago al instante desde tu celular." },
          { initials: "P", title: "Plin", text: "Desde la app de tu banco." },
          { initials: "TR", title: "Transferencia", text: "Bancaria, el mismo día de la cita." },
        ],
      },
      {
        title: "Convenios",
        items: [
          { initials: "SS", title: "Seguros de salud", text: "Te damos factura e informe para pedir el reembolso." },
          { initials: "EM", title: "Empresas", text: "Tarifas especiales para colaboradores de empresas en convenio." },
        ],
      },
      {
        title: "Financiamiento",
        items: [{ initials: "0%", title: "Cuotas sin intereses", text: "Ortodoncia e implantes en pagos mensuales durante el tratamiento." }],
      },
    ],
  },
  pricing: {
    heading: "Precios orientativos",
    note: "Precios desde, en dólares. El presupuesto exacto te lo damos por escrito después de la evaluación, antes de empezar nada.",
    linkLabel: "Ver todos los precios",
    image: { src: "/media/stock/woman-smiling-outdoors.webp", alt: "Mujer sonriendo al aire libre" },
  },
  locations: {
    title: "Dos sedes en Lima",
    text: "Elige la que te quede más cerca. Las dos atienden de lunes a sábado.",
  },
  faq: {
    heading: "Preguntas que nos hacen todos los días",
    linkLabel: "Ver todas las preguntas",
    limit: 6,
  },
  cta: {
    headingStart: "Tu sonrisa merece una",
    headingEnd: "cita sin apuros",
    text: "Reserva en línea en menos de dos minutos, sin llamadas. Recibes tu código de cita al instante.",
    image: { src: "/media/site/team-treatment-close.webp", alt: "Especialistas de Lumina Dental atendiendo a una paciente" },
    primary: { label: "Reservar mi cita", href: "/reservar" },
    whatsappLabel: "Escribir por WhatsApp",
  },
};

export const seedPages: { slug: string; title: string; sections: unknown; seo: { title?: string; description?: string } }[] = [
  { slug: "inicio", title: "Inicio", sections: seedHome, seo: {} },
  ...(Object.keys(seedSitePages) as (keyof typeof seedSitePages)[]).map((key) => {
    const sections = seedSitePages[key] as { seo?: { title: string; description: string }; intro?: { title: string }; title?: string };
    return {
      slug: PAGE_SLUGS[key],
      title: sections.intro?.title ?? sections.title ?? PAGE_SLUGS[key],
      sections: seedSitePages[key],
      seo: sections.seo ?? {},
    };
  }),
];
