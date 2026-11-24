/**
 * TEXTOS DE LAS PÁGINAS INTERIORES (semilla y respaldo).
 * Todo es editable desde el panel. Los textos legales son una base de
 * ejemplo: deben revisarse con un abogado antes de publicar (ENTREGA.md).
 */
import type { SitePages } from "@/lib/content/page-types";

export const seedSitePages: SitePages = {
  servicios: {
    seo: {
      title: "Tratamientos dentales en Lima",
      description:
        "Doce tratamientos con su duración y precio de referencia: limpieza, ortodoncia, alineadores, implantes, estética y urgencias en Miraflores y San Isidro.",
    },
    intro: {
      title: "Tratamientos",
      lead: "Cada tratamiento con lo que incluye, cuánto dura y desde cuánto cuesta. Si no sabes cuál necesitas, empieza por una evaluación.",
      image: { src: "/media/stock/dentist-at-work.webp", alt: "Dentista revisando a un paciente con luz natural" },
    },
    detail: {
      forWhoHeading: "Para quién es",
      includesHeading: "Qué incluye",
      stepsHeading: "Cómo es el proceso",
      faqHeading: "Preguntas frecuentes",
      durationLabel: "Duración de la cita",
      priceLabel: "Precio de referencia",
      priceToEvaluate: "Se define en la evaluación",
      bookLabel: "Reservar este tratamiento",
      teamHeading: "Quién lo realiza",
      relatedHeading: "Otros tratamientos",
    },
  },
  equipo: {
    seo: {
      title: "Nuestro equipo de especialistas",
      description: "Conoce a las y los especialistas de Lumina Dental: ortodoncia, implantes, odontología general, estética y niños.",
    },
    intro: {
      title: "El equipo",
      lead: "Especialistas que conversan cada caso entre sí antes de proponerte un plan. Tú eliges con quién atenderte.",
    },
    detail: {
      licenseLabel: "Colegiatura",
      languagesLabel: "Idiomas",
      servicesHeading: "Tratamientos que realiza",
      scheduleHeading: "Dónde y cuándo atiende",
      bookLabel: "Reservar con {name}",
      othersHeading: "Resto del equipo",
    },
  },
  sedes: {
    seo: {
      title: "Sedes en Miraflores y San Isidro",
      description: "Dos sedes en Lima con horario de lunes a sábado. Dirección, cómo llegar, horario y estado en vivo de cada una.",
    },
    intro: {
      title: "Sedes",
      lead: "Dos consultorios con el mismo equipo y la misma forma de trabajar. Elige el que te quede más cerca.",
    },
    detail: {
      hoursHeading: "Horario",
      arriveHeading: "Cómo llegar",
      mapTitle: "Mapa de la sede {name}",
      openMapLabel: "Abrir el mapa completo",
      teamHeading: "Quién atiende aquí",
      bookLabel: "Reservar en {name}",
      phoneLabel: "Teléfono",
    },
  },
  precios: {
    seo: {
      title: "Precios de referencia",
      description: "Precios orientativos de cada tratamiento en Lumina Dental. El presupuesto exacto te lo damos por escrito después de la evaluación.",
    },
    intro: {
      title: "Precios de referencia",
      lead: "Lo que cuesta cada tratamiento desde su forma más simple. El presupuesto exacto te lo damos por escrito antes de empezar nada.",
    },
    notes: [
      { title: "Por escrito y antes", text: "Después de la evaluación recibes el plan con cada etapa y su costo. No empezamos sin tu visto bueno." },
      { title: "Sin cobros sorpresa", text: "Si durante el tratamiento algo cambia, te lo explicamos y lo apruebas antes de seguir." },
      { title: "En cuotas", text: "Ortodoncia, alineadores e implantes se pueden pagar en cuotas sin intereses durante el tratamiento." },
    ],
    columnTreatment: "Tratamiento",
    columnDuration: "Duración",
    columnPrice: "Desde",
    toEvaluate: "A evaluar",
  },
  nosotros: {
    seo: {
      title: "Quiénes somos",
      description: "Lumina Dental nació en Miraflores para hacer odontología precisa con trato humano: explicar antes de tratar y entregar todo por escrito.",
    },
    intro: {
      title: "Odontología precisa, trato humano",
      lead: "Abrimos la primera consulta en Miraflores con una idea simple: nadie debería salir del dentista sin entender qué le hicieron y por qué.",
      image: { src: "/media/site/clinic-operatory-wide.webp", alt: "Consultorio de Lumina Dental con luz natural" },
    },
    story: {
      heading: "Cómo empezamos",
      paragraphs: [
        "Lumina Dental empezó como un consultorio pequeño en Miraflores. Las primeras pacientes llegaron por recomendación y volvieron por una razón que repetían: les explicamos todo con calma, con fotos de su propia boca en la pantalla.",
        "Con los años sumamos especialistas, equipos de diagnóstico digital y una segunda sede en San Isidro. La forma de trabajar no cambió: primero escuchamos, después mostramos lo que vemos y recién entonces proponemos un plan.",
      ],
      image: { src: "/media/site/team-treatment-wide.webp", alt: "Especialistas de Lumina Dental trabajando juntos" },
    },
    principles: {
      heading: "Lo que no negociamos",
      items: [
        { title: "Explicar antes de tratar", text: "Ves en la pantalla lo mismo que tu dentista y entiendes cada opción antes de decidir." },
        { title: "Todo por escrito", text: "Plan, etapas y costos en un documento que te llevas. Sin cambios sin tu aprobación." },
        { title: "Sin prisas", text: "Las citas tienen el tiempo que el tratamiento necesita. No atendemos a dos personas a la vez." },
        { title: "Esterilización visible", text: "El instrumental se abre frente a ti, en bolsas selladas, cada vez." },
      ],
    },
    technology: {
      heading: "Tecnología al servicio de la explicación",
      text: "Usamos el diagnóstico digital para ver mejor y, sobre todo, para que tú también veas.",
      items: [
        { title: "Escáner intraoral 3D", text: "Reemplaza las impresiones con pasta. En minutos tienes tu boca en la pantalla." },
        { title: "Radiografía digital", text: "Menos radiación que la radiografía tradicional y la imagen al instante." },
        { title: "Planificación guiada", text: "Implantes y alineadores se planifican en 3D antes de empezar." },
      ],
      image: { src: "/media/stock/dental-3d-scan.webp", alt: "Escaneo dental en 3D en una pantalla" },
    },
    team: {
      heading: "Las personas detrás",
      text: "Especialistas en ortodoncia, implantes, estética y niños que revisan juntos los casos complejos.",
      link: { label: "Conoce al equipo", href: "/equipo" },
    },
  },
  blog: {
    seo: {
      title: "Blog de salud dental",
      description: "Artículos claros sobre limpieza, ortodoncia, implantes y cuidado diario, escritos por el equipo de Lumina Dental.",
    },
    intro: {
      title: "Blog",
      lead: "Respuestas claras a lo que nos preguntan en el consultorio, escritas por el equipo.",
    },
    readingTime: "{n} min de lectura",
    byLabel: "Por {name}",
    empty: "Todavía no hay artículos publicados. Vuelve pronto.",
    relatedHeading: "Sigue leyendo",
    allLabel: "Todos los artículos",
    disclaimer: "Este artículo es informativo y no reemplaza una consulta. Cada boca es distinta: si tienes dudas, agenda una evaluación.",
  },
  preguntas: {
    seo: {
      title: "Preguntas frecuentes",
      description: "Respuestas sobre reservas, precios, medios de pago, tratamientos, urgencias y sedes de Lumina Dental.",
    },
    intro: {
      title: "Preguntas frecuentes",
      lead: "Lo que más nos preguntan antes de la primera cita. Si no encuentras tu respuesta, escríbenos.",
    },
    searchLabel: "Buscar una pregunta",
    searchPlaceholder: "Por ejemplo: cuotas, niños, dolor",
    allLabel: "Todas",
    resultsCount: "{n} preguntas",
    noResults: "No encontramos preguntas con “{q}”. Prueba con otra palabra o escríbenos.",
    categories: {
      reservas: "Reservas",
      precios: "Precios y pagos",
      tratamientos: "Tratamientos",
      urgencias: "Urgencias",
      sedes: "Sedes",
      general: "General",
    },
    contact: {
      heading: "¿No está tu pregunta?",
      text: "Escríbenos por WhatsApp o por el formulario. Respondemos el mismo día, de lunes a sábado.",
      link: { label: "Ir a contacto", href: "/contacto" },
    },
  },
  urgencias: {
    seo: {
      title: "Urgencias dentales el mismo día",
      description: "Dolor fuerte, golpe o pieza rota: reservamos espacios cada día para urgencias en Miraflores y San Isidro. Llámanos o escríbenos.",
    },
    intro: {
      title: "¿Tienes una urgencia?",
      lead: "Reservamos espacios cada día para dolor fuerte, golpes y piezas rotas. Llámanos o escríbenos y te decimos a qué hora venir.",
    },
    callLabel: "Llamar ahora",
    whatsappLabel: "Escribir por WhatsApp",
    whatsappMessage: "Hola, tengo una urgencia dental. ¿Me pueden atender hoy?",
    steps: {
      heading: "Mientras llegas",
      items: [
        { title: "Si se rompió o salió un diente", text: "Guarda el pedazo o el diente en leche o en tu propia saliva. No lo frotes ni lo laves con agua de caño." },
        { title: "Si hay dolor", text: "Enjuágate con agua tibia y sal. Un analgésico de venta libre puede ayudar; evita aspirina si hay sangrado." },
        { title: "Si hay hinchazón", text: "Aplica frío por fuera de la cara, 15 minutos sí y 15 no. No pongas calor." },
      ],
    },
    warning: {
      heading: "Ve a una emergencia hospitalaria si",
      text: "Estos signos necesitan atención médica inmediata, no solo dental:",
      items: [
        "Hinchazón que cierra el ojo o baja hacia el cuello",
        "Dificultad para tragar o para respirar",
        "Fiebre alta junto con dolor dental",
        "Un golpe fuerte en la cara o la cabeza",
      ],
    },
    cases: {
      heading: "Lo que atendemos el mismo día",
      items: [
        { title: "Dolor fuerte", text: "Diagnóstico con radiografía y alivio en la misma cita." },
        { title: "Pieza rota o caída", text: "Reconstrucción temporal o reimplante si llegas a tiempo." },
        { title: "Brackets o prótesis sueltas", text: "Ajuste para que puedas comer y hablar con normalidad." },
        { title: "Encía inflamada o con pus", text: "Limpieza de la zona y tratamiento para controlar la infección." },
      ],
    },
  },
  contacto: {
    seo: {
      title: "Contacto",
      description: "Llámanos, escríbenos por WhatsApp o déjanos un mensaje. Respondemos el mismo día, de lunes a sábado.",
    },
    intro: {
      title: "Hablemos",
      lead: "Respondemos el mismo día, de lunes a sábado. Si es una urgencia, mejor llámanos o escríbenos por WhatsApp.",
    },
    channelsHeading: "Escríbenos o llámanos",
    formHeading: "Déjanos un mensaje",
    form: {
      name: "Nombre",
      phone: "Teléfono",
      email: "Correo",
      subject: "Asunto",
      message: "Mensaje",
      optional: "opcional",
      submit: "Enviar mensaje",
      sending: "Enviando…",
      successTitle: "Mensaje recibido",
      successText: "Gracias, {name}. Te respondemos hoy mismo si escribiste en horario de atención, o el siguiente día hábil.",
      sendAnother: "Enviar otro mensaje",
      privacy: "Usamos tus datos solo para responderte.",
      privacyLink: "Política de privacidad",
      errors: {
        name: "Escribe tu nombre.",
        contact: "Déjanos un teléfono o un correo para responderte.",
        email: "Revisa el correo: parece incompleto.",
        message: "Cuéntanos en qué te ayudamos (al menos 10 caracteres).",
        rate: "Recibimos varios mensajes seguidos desde tu conexión. Espera unos minutos o escríbenos por WhatsApp.",
        generic: "No pudimos enviar tu mensaje. Inténtalo otra vez o escríbenos por WhatsApp.",
      },
    },
  },
  privacidad: {
    seo: { title: "Política de privacidad", description: "Cómo Lumina Dental trata tus datos personales y de salud, conforme a la Ley N.° 29733." },
    title: "Política de privacidad",
    updated: "Actualizada el 24 de noviembre de 2026",
    body: `Esta política explica qué datos recogemos, para qué los usamos y cómo puedes ejercer tus derechos, conforme a la Ley N.° 29733, Ley de Protección de Datos Personales, y su reglamento.

## Qué datos recogemos

- **Al reservar:** nombre, teléfono y, si lo das, correo y comentarios sobre tu consulta.
- **Al escribirnos:** los datos y el mensaje que envías por el formulario, WhatsApp o correo.
- **En la consulta:** tu historia clínica, que se rige además por la normativa de salud.

No usamos cookies de publicidad ni vendemos tus datos.

## Para qué los usamos

- Gestionar tus citas y recordarte la fecha.
- Responder tus mensajes.
- Llevar tu historia clínica y darte el tratamiento acordado.

## Cuánto tiempo los guardamos

Los datos de reservas y mensajes se conservan mientras seas paciente o hasta que pidas su eliminación. La historia clínica se conserva el tiempo que exige la normativa de salud.

## Tus derechos

Puedes pedir acceso, rectificación, cancelación u oposición al tratamiento de tus datos escribiendo a nuestro correo de contacto. Respondemos en los plazos que establece la ley. Si no estás conforme, puedes acudir a la Autoridad Nacional de Protección de Datos Personales.`,
  },
  terminos: {
    seo: { title: "Términos de uso", description: "Condiciones de uso del sitio web y de las reservas en línea de Lumina Dental." },
    title: "Términos de uso",
    updated: "Actualizados el 24 de noviembre de 2026",
    body: `Al usar este sitio y reservar en línea aceptas estas condiciones.

## Reservas

- La reserva en línea separa un horario con el especialista elegido. Recibes un código y un enlace para verla, cambiarla o cancelarla.
- Puedes cambiar o cancelar hasta 24 horas antes. Con menos anticipación, llámanos o escríbenos.
- Si llegas más de 15 minutos tarde, intentaremos atenderte ese día o te ofreceremos otra hora.

## Precios

Los precios publicados son de referencia y parten de la forma más simple de cada tratamiento. El presupuesto definitivo se entrega por escrito después de la evaluación.

## Contenido del sitio

Los textos del sitio y del blog son informativos y no reemplazan una consulta profesional.`,
  },
  avisoMedico: {
    seo: { title: "Aviso médico", description: "La información de este sitio es orientativa y no reemplaza la evaluación de un profesional de la salud." },
    title: "Aviso médico",
    updated: "Actualizado el 24 de noviembre de 2026",
    body: `La información de este sitio, incluido el blog y el asistente, es orientativa. No es un diagnóstico ni reemplaza la evaluación de un odontólogo.

Cada tratamiento se indica después de examinarte. Los resultados dependen de cada persona y de seguir las indicaciones del especialista.

**Si tienes hinchazón en la cara, fiebre o dificultad para tragar o respirar, acude de inmediato a una emergencia hospitalaria.**`,
  },
  errores: {
    notFound: {
      title: "No encontramos esta página",
      text: "Puede que el enlace haya cambiado. Desde aquí puedes volver al inicio o ver los tratamientos.",
      homeLabel: "Volver al inicio",
      servicesLabel: "Ver tratamientos",
    },
    error: {
      title: "Algo no cargó bien",
      text: "Fue un problema de nuestra parte. Vuelve a intentarlo; si sigue pasando, llámanos o escríbenos por WhatsApp.",
      retryLabel: "Intentar de nuevo",
      homeLabel: "Volver al inicio",
    },
  },
};
