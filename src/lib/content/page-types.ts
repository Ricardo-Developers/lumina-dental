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
  privacidad: LegalPage;
  terminos: LegalPage;
  avisoMedico: LegalPage;
  errores: {
    notFound: { title: string; text: string; homeLabel: string; servicesLabel: string };
    error: { title: string; text: string; retryLabel: string; homeLabel: string };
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
  privacidad: "privacidad",
  terminos: "terminos",
  avisoMedico: "aviso-medico",
  errores: "errores",
};
