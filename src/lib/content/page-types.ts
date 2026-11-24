/**
 * Contenido editable de las páginas interiores (tabla pages, una fila por
 * página). Cada página trae sus textos de SEO, su cabecera y las etiquetas
 * de su plantilla de detalle. Ningún texto se escribe en los componentes.
 */
import type { CtaLink, ImageRef } from "./types";

export type Seo = { title: string; description: string };

/** Cabecera de una página interior: título, entrada y foto opcional. */
export type Intro = { title: string; lead: string; image?: ImageRef };

/** Detalles de un servicio (columna services.details). */
export type ServiceDetails = {
  forWho: string[];
  includes: string[];
  steps: { title: string; text: string }[];
  faqs: { question: string; answer: string }[];
};

export type LegalPage = { seo: Seo; title: string; updated: string; body: string };

export type SitePages = {
  servicios: {
    seo: Seo;
    intro: Intro;
    detail: {
      forWhoHeading: string;
      includesHeading: string;
      stepsHeading: string;
      faqHeading: string;
      durationLabel: string;
      priceLabel: string;
      priceToEvaluate: string;
      bookLabel: string;
      teamHeading: string;
      relatedHeading: string;
    };
  };
  equipo: {
    seo: Seo;
    intro: Intro;
    detail: {
      licenseLabel: string;
      languagesLabel: string;
      servicesHeading: string;
      scheduleHeading: string;
      bookLabel: string;
      othersHeading: string;
    };
  };
  sedes: {
    seo: Seo;
    intro: Intro;
    detail: {
      hoursHeading: string;
      arriveHeading: string;
      mapTitle: string;
      openMapLabel: string;
      teamHeading: string;
      bookLabel: string;
      phoneLabel: string;
    };
  };
  precios: {
    seo: Seo;
    intro: Intro;
    notes: { title: string; text: string }[];
    columnTreatment: string;
    columnDuration: string;
    columnPrice: string;
    toEvaluate: string;
  };
  nosotros: {
    seo: Seo;
    intro: Intro;
    story: { heading: string; paragraphs: string[]; image: ImageRef };
    principles: { heading: string; items: { title: string; text: string }[] };
    technology: { heading: string; text: string; items: { title: string; text: string }[]; image: ImageRef };
    team: { heading: string; text: string; link: CtaLink };
  };
  blog: {
    seo: Seo;
    intro: Intro;
    readingTime: string;
    byLabel: string;
    empty: string;
    relatedHeading: string;
    allLabel: string;
    disclaimer: string;
  };
  preguntas: {
    seo: Seo;
    intro: Intro;
    searchLabel: string;
    searchPlaceholder: string;
    allLabel: string;
    resultsCount: string;
    noResults: string;
    categories: Record<string, string>;
    contact: { heading: string; text: string; link: CtaLink };
  };
  urgencias: {
    seo: Seo;
    intro: Intro;
    callLabel: string;
    whatsappLabel: string;
    whatsappMessage: string;
    steps: { heading: string; items: { title: string; text: string }[] };
    warning: { heading: string; text: string; items: string[] };
    cases: { heading: string; items: { title: string; text: string }[] };
  };
  contacto: {
    seo: Seo;
    intro: Intro;
    channelsHeading: string;
    formHeading: string;
    form: {
      name: string;
      phone: string;
      email: string;
      subject: string;
      message: string;
      optional: string;
      submit: string;
      sending: string;
      successTitle: string;
      successText: string;
      sendAnother: string;
      privacy: string;
      privacyLink: string;
      errors: {
        name: string;
        contact: string;
        email: string;
        message: string;
        rate: string;
        generic: string;
      };
    };
  };
  reservar: {
    seo: Seo;
    title: string;
    lead: string;
    stepLabel: string;
    steps: { service: string; location: string; dentist: string; time: string; details: string };
    stepHeadings: { service: string; location: string; dentist: string; time: string; details: string };
    back: string;
    next: string;
    change: string;
    anyDentist: { title: string; text: string };
    noDentists: string;
    summary: { heading: string; empty: string; service: string; location: string; dentist: string; time: string; duration: string; price: string };
    calendar: {
      morning: string;
      afternoon: string;
      evening: string;
      loading: string;
      empty: string;
      noSlotsDay: string;
      moreDays: string;
      slotsCount: string;
      error: string;
      retry: string;
      selectedTime: string;
    };
    form: {
      name: string;
      phone: string;
      phoneHint: string;
      email: string;
      emailHint: string;
      notes: string;
      notesHint: string;
      optional: string;
      consent: string;
      consentLink: string;
      submit: string;
      submitting: string;
      errors: { name: string; phone: string; email: string; consent: string };
    };
    errors: Record<
      | "slot_unavailable"
      | "too_soon"
      | "too_far"
      | "too_many_for_phone"
      | "service_unavailable"
      | "dentist_unavailable"
      | "location_unavailable"
      | "invalid_patient"
      | "rate"
      | "generic",
      string
    >;
    help: { heading: string; text: string };
  };
  cita: {
    seo: Seo;
    bookedTitle: string;
    bookedText: string;
    title: string;
    codeLabel: string;
    status: Record<"pending" | "confirmed" | "cancelled" | "completed" | "no_show", string>;
    whenLabel: string;
    serviceLabel: string;
    dentistLabel: string;
    locationLabel: string;
    addToCalendar: string;
    googleCalendar: string;
    downloadIcs: string;
    share: string;
    shareText: string;
    saveLink: string;
    reschedule: string;
    rescheduleHeading: string;
    rescheduleConfirm: string;
    rescheduled: string;
    cancel: string;
    cancelHeading: string;
    cancelText: string;
    cancelReason: string;
    cancelConfirm: string;
    cancelKeep: string;
    cancelled: string;
    tooLate: string;
    notFound: { title: string; text: string };
    calendarTitle: string;
    calendarDescription: string;
  };
  privacidad: LegalPage;
  terminos: LegalPage;
  avisoMedico: LegalPage;
  errores: {
    notFound: { title: string; text: string; homeLabel: string; servicesLabel: string };
    error: { title: string; text: string; retryLabel: string; homeLabel: string };
  };
  asistente: {
    /** Botón flotante y ventana del chat. */
    launcher: { label: string; open: string; close: string };
    title: string;
    subtitle: string;
    greeting: string;
    /** Aviso fijo bajo el título: información general, no diagnósticos. */
    disclaimer: string;
    quickReplies: string[];
    placeholder: string;
    send: string;
    typing: string;
    /** Se anuncia a lectores de pantalla cuando llega una respuesta. */
    newReply: string;
    /** Ninguna IA respondió o está apagada: solo preguntas frecuentes. */
    basicMode: string;
    errors: { rate: string; generic: string; tooLong: string; offline: string };
    retry: string;
    /** Respuestas por reglas. Llaves entre {} se reemplazan con datos de la clínica. */
    answers: {
      greeting: string;
      thanks: string;
      hours: string;
      hoursClosed: string;
      locations: string;
      priceFrom: string;
      priceOnEvaluation: string;
      priceAsk: string;
      priceQuestion: string;
      priceNote: string;
      booking: string;
      bookingService: string;
      emergency: string;
      emergencySevere: string;
      contact: string;
      payments: string;
      medical: string;
      outOfScope: string;
      fallback: string;
    };
    /** Textos de los botones que acompañan las respuestas. */
    actions: { book: string; prices: string; locations: string; emergency: string; service: string; human: string; faq: string };
    human: {
      heading: string;
      text: string;
      name: string;
      phone: string;
      message: string;
      optional: string;
      consent: string;
      consentLink: string;
      submit: string;
      submitting: string;
      success: string;
      back: string;
      /** Asunto del mensaje que llega al panel. */
      subject: string;
      /** Encabezado de la conversación copiada en el mensaje. */
      transcript: string;
      errors: { name: string; phone: string; consent: string; rate: string; generic: string };
    };
  };
};

/** Fila de la tabla pages que guarda cada clave. */
export const PAGE_SLUGS: Record<keyof SitePages, string> = {
  servicios: "servicios",
  equipo: "equipo",
  sedes: "sedes",
  precios: "precios",
  nosotros: "nosotros",
  blog: "blog",
  preguntas: "preguntas-frecuentes",
  urgencias: "urgencias",
  contacto: "contacto",
  reservar: "reservar",
  cita: "cita",
  privacidad: "privacidad",
  terminos: "terminos",
  avisoMedico: "aviso-medico",
  errores: "errores",
  asistente: "asistente",
};
