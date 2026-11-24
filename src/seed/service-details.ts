/**
 * DETALLE DE CADA TRATAMIENTO (columnas description, details y price_note
 * de services). Texto de ejemplo, revisable por el equipo clínico.
 */
import type { ServiceDetails } from "@/lib/content/page-types";

export type SeedServiceDetail = { description: string; priceNote: string; imagePath: string; details: ServiceDetails };

export const seedServiceDetails: Record<string, SeedServiceDetail> = {
  evaluacion: {
    imagePath: "/media/stock/dentist-reviewing-xrays.webp",
    priceNote: "Incluye radiografías digitales y plan por escrito.",
    description:
      "La primera cita para entender tu boca completa. Revisamos dientes, encías y mordida, tomamos fotos y radiografías digitales y te mostramos en pantalla lo que vemos.\n\nSales con un plan por escrito: qué conviene hacer, en qué orden, cuánto cuesta cada etapa y qué puede esperar.",
    details: {
      forWho: ["Si hace más de un año que no vas al dentista", "Si quieres una segunda opinión", "Si no sabes qué tratamiento necesitas"],
      includes: ["Examen de dientes, encías y articulación", "Fotos intraorales y radiografías digitales", "Plan de tratamiento con costos por escrito"],
      steps: [
        { title: "Conversamos", text: "Nos cuentas qué te molesta y qué esperas." },
        { title: "Revisamos", text: "Examen, fotos y radiografías que ves en la pantalla." },
        { title: "Te explicamos", text: "Opciones, prioridades y costos. Tú decides." },
      ],
      faqs: [
        { question: "¿Me hacen algún tratamiento ese día?", answer: "Solo si es urgente o muy simple y estás de acuerdo. La evaluación está pensada para decidir con calma." },
        { question: "¿Puedo traer radiografías anteriores?", answer: "Sí, nos ayudan a comparar. Si son recientes, quizá no haga falta repetirlas." },
      ],
    },
  },
  "limpieza-profunda": {
    imagePath: "/media/stock/scaling-with-mirror.webp",
    priceNote: "Si hay bolsas en las encías, se planifica aparte.",
    description:
      "Retiramos el sarro de encima y de debajo de la encía con ultrasonido y terminamos con un pulido que deja la superficie lisa, para que la placa se adhiera menos.\n\nEs la base para cualquier otro tratamiento y la mejor forma de prevenir caries y problemas de encías.",
    details: {
      forWho: ["Encías que sangran al cepillarte", "Sarro visible o mal aliento", "Mantenimiento cada seis meses"],
      includes: ["Revisión de encías", "Ultrasonido y raspado manual fino", "Pulido y recomendaciones de cepillado"],
      steps: [
        { title: "Revisamos tus encías", text: "Medimos si hay inflamación o bolsas." },
        { title: "Limpiamos", text: "Ultrasonido y pulido, con anestesia tópica si hay sensibilidad." },
        { title: "Te enseñamos", text: "Técnica de cepillado e hilo para tu caso." },
      ],
      faqs: [
        { question: "¿Duele?", answer: "Lo normal es sentir vibración y algo de sensibilidad. Si tus encías están inflamadas usamos anestesia tópica." },
        { question: "¿Cada cuánto debo hacerla?", answer: "En general cada seis meses. Si tienes enfermedad de encías, puede ser cada tres o cuatro." },
      ],
    },
  },
  odontopediatria: {
    imagePath: "/media/site/kid-thumbs-up.webp",
    priceNote: "La primera visita es corta y sin tratamientos invasivos.",
    description:
      "Atendemos a niñas y niños desde los 2 años. La primera visita es corta y sirve para que conozcan el consultorio, el sillón y al especialista sin presión.\n\nPrevenimos con flúor y sellantes, tratamos caries con técnicas pensadas para su edad y acompañamos el recambio de dientes.",
    details: {
      forWho: ["Primera visita desde los 2 años", "Controles cada seis meses", "Caries o dolor en dientes de leche"],
      includes: ["Revisión y limpieza suave", "Flúor y sellantes cuando corresponde", "Consejos de higiene para casa"],
      steps: [
        { title: "Conocemos el lugar", text: "Les mostramos los instrumentos y el sillón antes de usarlos." },
        { title: "Revisamos jugando", text: "Contamos dientes y explicamos todo con palabras simples." },
        { title: "Hablamos con ustedes", text: "Les contamos qué vimos y cómo cuidar en casa." },
      ],
      faqs: [
        { question: "¿Puedo entrar con mi hijo?", answer: "Sí, mamá o papá pueden acompañar todo el tiempo." },
        { question: "¿Y si llora o no quiere?", answer: "No forzamos. Volvemos a intentarlo en otra cita corta hasta que gane confianza." },
      ],
    },
  },
  blanqueamiento: {
    imagePath: "/media/stock/bright-smile-closeup.webp",
    priceNote: "Requiere limpieza previa reciente.",
    description:
      "Aclaramos el color de tus dientes en el consultorio con gel profesional y control de sensibilidad. Antes medimos el tono inicial para que veas el cambio real.\n\nNo funciona sobre coronas, carillas ni resinas; si las tienes, te explicamos cómo quedaría el conjunto.",
    details: {
      forWho: ["Dientes amarillentos por café, té o tabaco", "Antes de un evento importante", "Dientes sanos, sin caries activas"],
      includes: ["Medición del tono inicial y final", "Protección de encías", "Gel desensibilizante al terminar"],
      steps: [
        { title: "Evaluamos", text: "Confirmamos que tus dientes y encías estén sanos." },
        { title: "Aplicamos", text: "Tres sesiones cortas de gel en una misma cita." },
        { title: "Cuidamos", text: "48 horas de dieta blanca para mantener el resultado." },
      ],
      faqs: [
        { question: "¿Cuánto dura el resultado?", answer: "Entre uno y dos años, según tus hábitos. Un retoque en casa lo prolonga." },
        { question: "¿Da sensibilidad?", answer: "Puede dar sensibilidad leve por uno o dos días. Usamos gel desensibilizante para reducirla." },
      ],
    },
  },
  carillas: {
    imagePath: "/media/stock/woman-laughing.webp",
    priceNote: "Precio por pieza. El diseño digital se entrega antes de empezar.",
    description:
      "Láminas finas de porcelana que cambian forma, color y tamaño de los dientes visibles. Diseñamos tu sonrisa en digital y te la mostramos antes de tocar un diente.\n\nPuedes probar una versión temporal en tu boca y decidir con ella.",
    details: {
      forWho: ["Dientes con manchas que no se blanquean", "Dientes desgastados, separados o con forma irregular", "Quien busca un cambio estético duradero"],
      includes: ["Diseño de sonrisa digital", "Prueba temporal en boca", "Carillas de porcelana a medida"],
      steps: [
        { title: "Diseñamos", text: "Fotos y escaneo para crear tu sonrisa en pantalla." },
        { title: "Pruebas", text: "Una versión temporal para ver cómo te queda." },
        { title: "Colocamos", text: "Carillas definitivas, ajustadas a tu mordida." },
      ],
      faqs: [
        { question: "¿Hay que desgastar los dientes?", answer: "Muy poco y solo en la cara visible. En algunos casos no hace falta." },
        { question: "¿Cuánto duran?", answer: "Con buenos cuidados, más de diez años." },
      ],
    },
  },
  brackets: {
    imagePath: "/media/stock/braces-checkup.webp",
    priceNote: "Tratamiento completo, en cuotas sin intereses.",
    description:
      "Ortodoncia fija con brackets metálicos o estéticos para alinear los dientes y corregir la mordida. Te mostramos el plan y la duración estimada antes de empezar.\n\nLos controles son mensuales y cortos.",
    details: {
      forWho: ["Adolescentes y adultos", "Dientes apiñados o separados", "Mordidas que necesitan corrección"],
      includes: ["Estudio de ortodoncia con radiografías", "Brackets metálicos o estéticos", "Controles mensuales y retenedores"],
      steps: [
        { title: "Estudiamos", text: "Radiografías, fotos y escaneo de tu mordida." },
        { title: "Colocamos", text: "Instalación en una cita de una hora." },
        { title: "Acompañamos", text: "Controles mensuales hasta el resultado." },
      ],
      faqs: [
        { question: "¿Cuánto dura el tratamiento?", answer: "Entre 12 y 24 meses en la mayoría de los casos. Te damos una estimación en el estudio." },
        { question: "¿Duele?", answer: "Los primeros días después de cada ajuste puedes sentir presión. Se pasa en dos o tres días." },
      ],
    },
  },
  alineadores: {
    imagePath: "/media/stock/aligner-being-placed.webp",
    priceNote: "Incluye planificación 3D y retenedores.",
    description:
      "Férulas transparentes que se cambian cada dos semanas y mueven los dientes poco a poco. Antes de empezar ves en 3D cómo va a quedar tu sonrisa.\n\nSe retiran para comer y cepillarte; casi nadie nota que las usas.",
    details: {
      forWho: ["Adultos que prefieren algo discreto", "Apiñamiento leve o moderado", "Recaídas después de ortodoncia"],
      includes: ["Escaneo 3D y simulación del resultado", "Juego completo de alineadores", "Controles y retenedores finales"],
      steps: [
        { title: "Escaneamos", text: "Sin pastas: tu boca en 3D en minutos." },
        { title: "Ves el plan", text: "La simulación de cada etapa antes de decidir." },
        { title: "Empiezas", text: "Un alineador nuevo cada dos semanas." },
      ],
      faqs: [
        { question: "¿Cuántas horas al día se usan?", answer: "Entre 20 y 22 horas. Solo te los quitas para comer y cepillarte." },
        { question: "¿Sirven para cualquier caso?", answer: "Para la mayoría. En el escaneo te decimos si son la mejor opción o conviene otra." },
      ],
    },
  },
  implantes: {
    imagePath: "/media/stock/implant-with-crown.webp",
    priceNote: "Por implante, con corona de zirconio incluida.",
    description:
      "Reemplazamos un diente perdido con un implante de titanio y una corona a medida. Planificamos con tomografía para colocarlo con precisión y menos molestias.\n\nTe entregamos el plan y el presupuesto completo por escrito.",
    details: {
      forWho: ["Una o varias piezas perdidas", "Prótesis removibles que molestan", "Hueso suficiente o posibilidad de injerto"],
      includes: ["Tomografía y planificación guiada", "Implante de titanio", "Corona de zirconio a medida"],
      steps: [
        { title: "Planificamos", text: "Tomografía y diseño del implante en 3D." },
        { title: "Colocamos", text: "Cirugía con anestesia local, en una cita." },
        { title: "Coronamos", text: "Tras la integración, la corona definitiva." },
      ],
      faqs: [
        { question: "¿Duele la cirugía?", answer: "Se hace con anestesia local. Después hay molestias leves que se controlan con analgésicos comunes." },
        { question: "¿Cuánto tiempo toma todo?", answer: "Entre tres y seis meses desde la cirugía hasta la corona, según tu hueso." },
      ],
    },
  },
  coronas: {
    imagePath: "/media/stock/prosthesis-handcrafted.webp",
    priceNote: "Por pieza, en zirconio.",
    description:
      "Coronas de zirconio fabricadas a medida para proteger dientes muy reconstruidos o después de una endodoncia, y prótesis para devolver la función cuando faltan piezas.",
    details: {
      forWho: ["Dientes con grandes restauraciones", "Después de una endodoncia", "Piezas fracturadas"],
      includes: ["Escaneo digital", "Corona provisional", "Corona definitiva de zirconio"],
      steps: [
        { title: "Preparamos", text: "Tallado del diente y escaneo." },
        { title: "Protegemos", text: "Corona provisional mientras se fabrica la definitiva." },
        { title: "Cementamos", text: "Ajuste fino a tu mordida." },
      ],
      faqs: [{ question: "¿Se nota que es una corona?", answer: "El zirconio imita el color y la translucidez del diente natural." }],
    },
  },
  endodoncia: {
    imagePath: "/media/stock/mirror-and-explorer.webp",
    priceNote: "Varía según el número de conductos del diente.",
    description:
      "Tratamiento de conducto para salvar un diente con el nervio inflamado o infectado. Lo hacemos con anestesia y microscopio para limpiar cada conducto con precisión.",
    details: {
      forWho: ["Dolor intenso o al masticar", "Sensibilidad que no se pasa", "Infección o absceso"],
      includes: ["Radiografías antes, durante y después", "Limpieza y sellado de conductos", "Restauración provisional"],
      steps: [
        { title: "Anestesiamos", text: "El tratamiento no duele." },
        { title: "Limpiamos", text: "Con microscopio, conducto por conducto." },
        { title: "Sellamos", text: "Y protegemos el diente hasta la corona." },
      ],
      faqs: [{ question: "¿Necesito corona después?", answer: "En muelas, casi siempre. Protege el diente de fracturas." }],
    },
  },
  periodoncia: {
    imagePath: "/media/stock/gum-probing.webp",
    priceNote: "Por cuadrante, según la evaluación de encías.",
    description:
      "Tratamos encías que sangran, se inflaman o se retraen. Controlar la enfermedad de encías a tiempo evita que los dientes se aflojen.",
    details: {
      forWho: ["Encías que sangran o se retraen", "Dientes que se mueven", "Mal aliento persistente"],
      includes: ["Medición de bolsas", "Raspado y alisado radicular", "Controles de mantenimiento"],
      steps: [
        { title: "Medimos", text: "La profundidad de las encías, diente por diente." },
        { title: "Tratamos", text: "Limpieza profunda por zonas, con anestesia." },
        { title: "Mantenemos", text: "Controles cada tres o cuatro meses." },
      ],
      faqs: [{ question: "¿Se cura?", answer: "Se controla. Con mantenimiento, las encías se estabilizan y los dientes se conservan." }],
    },
  },
  urgencia: {
    imagePath: "/media/stock/toothache-jaw-pain.webp",
    priceNote: "El tratamiento definitivo, si hace falta, se presupuesta aparte.",
    description:
      "Dolor fuerte, golpe o pieza rota: reservamos espacios cada día para atenderte. Diagnosticamos con radiografía y aliviamos el dolor en la misma cita.",
    details: {
      forWho: ["Dolor que no te deja dormir", "Diente roto o caído", "Hinchazón o pus en la encía"],
      includes: ["Radiografía digital", "Alivio del dolor", "Plan para el tratamiento definitivo"],
      steps: [
        { title: "Llámanos", text: "Te decimos a qué hora venir hoy." },
        { title: "Diagnosticamos", text: "Radiografía y revisión de la zona." },
        { title: "Aliviamos", text: "Tratamiento de urgencia y siguiente paso." },
      ],
      faqs: [
        { question: "¿Atienden sin cita?", answer: "Llámanos antes: así te damos una hora y no esperas." },
        { question: "¿Y si es de noche o domingo?", answer: "Si hay hinchazón, fiebre o dificultad para tragar, acude a una emergencia hospitalaria." },
      ],
    },
  },
};
