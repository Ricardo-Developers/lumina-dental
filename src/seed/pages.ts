/**
 * TEXTOS DE LAS PÁGINAS (contenido de ejemplo, editable desde el panel).
 * Se guardan en la tabla `pages` (columna `sections`).
 */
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
  team: {
    heading: "Quién te atiende",
    lead: "Tres especialistas que comparten historias clínicas y se consultan entre sí. Si tu caso necesita a otro de ellos, lo sabrás en la primera cita, no en la quinta.",
    image: { src: "/media/site/team-treatment-wide.webp", alt: "Dos especialistas de Lumina Dental atendiendo a un paciente" },
    video: {
      mp4: "/media/motion/team-at-work.mp4",
      webm: "/media/motion/team-at-work.webm",
      poster: "/media/motion/team-at-work-poster.webp",
      label: "Especialistas de Lumina Dental atendiendo a un paciente",
    },
    overlay: "Cada plan de tratamiento lo revisan al menos dos especialistas antes de dártelo.",
    facts: [
      { label: "Especialidades", value: "Ortodoncia, implantes, estética y niños" },
      { label: "Idiomas", value: "Español e inglés" },
      { label: "Sedes", value: "Miraflores y San Isidro" },
      { label: "Horario", value: "Lunes a sábado" },
    ],
    linkLabel: "Conocer al equipo",
  },
  howItWorks: {
    heading: "Reservar toma tres minutos",
    steps: [
      {
        runIn: "Eliges",
        text: "el tratamiento, el dentista o cualquiera disponible, la sede y la hora. Solo ves horas realmente libres.",
        image: { src: "/media/site/patient-smile-exam.webp", alt: "Paciente sonriendo durante una revisión" },
      },
      {
        runIn: "Confirmas",
        text: "con tu nombre y tu teléfono. Recibes un código de cita y un enlace para verla, cambiarla o cancelarla.",
        image: { src: "/media/site/smile-mirror-closeup.webp", alt: "Primer plano de una sonrisa frente a un espejo dental" },
      },
      {
        runIn: "Llegas",
        text: "y te atendemos a tu hora. Si algo cambia, reprogramas tú mismo hasta 24 horas antes, sin llamadas.",
        image: { src: "/media/site/clinic-operatory-chair.webp", alt: "Consultorio listo para recibir al paciente" },
      },
    ],
  },
  testimonial: {
    heading: "Lo que cuentan nuestros pacientes",
  },
  pricing: {
    heading: "Precios orientativos",
    note: "Precios desde, en dólares. El presupuesto exacto te lo damos por escrito después de la evaluación, antes de empezar nada.",
    linkLabel: "Ver todos los precios",
    image: { src: "/media/stock/woman-smiling-outdoors.webp", alt: "Mujer sonriendo al aire libre" },
  },
  locations: {
    image: { src: "/media/stock/reception-desk.webp", alt: "Recepción luminosa de una clínica" },
    title: "Dos sedes en Lima",
    hoursLabel: "Horario",
  },
  faq: {
    heading: "Antes de llamar",
    facts: [
      "Puedes cambiar o cancelar tu cita hasta 24 horas antes.",
      "Aceptamos tarjetas, Yape y Plin. Cuotas sin intereses en tratamientos largos.",
      "Urgencias el mismo día: llámanos o escríbenos por WhatsApp.",
    ],
    linkLabel: "Ver todas las preguntas",
    tallImage: { src: "/media/stock/patient-relaxed-exam.webp", alt: "Paciente tranquila durante una revisión" },
    squareImage: { src: "/media/stock/bamboo-toothbrushes.webp", alt: "Cepillos de dientes de bambú" },
    limit: 5,
  },
  cta: {
    heading: "Tu próxima hora libre te espera",
    text: "Elige el día y la hora en línea. Si prefieres hablar con alguien antes, escríbenos por WhatsApp: respondemos el mismo día.",
    image: { src: "/media/site/clinic-operatory-wide.webp", alt: "Consultorio amplio de Lumina Dental con luz natural" },
  },
};

export const seedPages: { slug: string; title: string; sections: unknown; seo: { title?: string; description?: string } }[] = [
  { slug: "inicio", title: "Inicio", sections: seedHome, seo: {} },
];
