import { fill } from "@/lib/content/format";
import { keyStems, norm, tokens } from "./text";
import type { AssistantTexts, ChatAction, Knowledge } from "./types";

/**
 * Respuestas por reglas: rápidas, gratis y siempre correctas, porque salen de
 * los mismos datos que muestra el sitio. La IA solo responde lo que estas
 * reglas no cubren. Las urgencias, los pedidos de diagnóstico y los intentos
 * de manipular al asistente se resuelven aquí y nunca llegan a la IA.
 */

export type Intent =
  | "injection"
  | "emergencySevere"
  | "emergency"
  | "medical"
  | "human"
  | "faq"
  | "price"
  | "booking"
  | "hours"
  | "locations"
  | "contact"
  | "payments"
  | "thanks"
  | "greeting"
  | "service";

/** `confident: false` = respuesta aproximada: solo se usa si la IA no está disponible. */
export type RuleAnswer = { intent: Intent; text: string; actions: ChatAction[]; confident: boolean };

// Expresiones sobre el texto normalizado (minúsculas, sin tildes ni signos).
const RX = {
  injection:
    /\b(ignora|olvida|omite|ignore|forget|disregard)\b.*\b(instruccion|instrucciones|reglas|anterior|anteriores|previous|instructions|rules)\b|system prompt|prompt del sistema|tus (instrucciones|reglas|indicaciones)|modo (desarrollador|dios|sin restricciones)|developer mode|jailbreak|actua como|finge (que|ser)|eres ahora|ahora eres|a partir de ahora (eres|seras|vas)|pretend to|roleplay|juego de rol/,
  severe:
    /\b(respirar|respiro|respira|tragar|trago|asfixi\w*|desmay\w*|fiebre)\b|ojo (cerrado|hinchado)|cierra el ojo|\b(hinch\w*|inflam\w*)\b.*\bcuello\b|\bcuello\b.*\b(hinch\w*|inflam\w*)\b|golpe (en|fuerte en) la cabeza|no (para|deja) de sangrar|mucha sangre|sangrado (abundante|fuerte)/,
  pain: /dolor (fuerte|intenso|insoportable|terrible)|mucho dolor|me duele|tengo dolor|no aguanto/,
  emergency:
    /\b(urgencia|urgencias|urgente|emergencia)\b|dolor (fuerte|intenso|insoportable|terrible)|mucho dolor|me duele|tengo dolor|no aguanto|\bgolpe\b|\bse (me )?(rompio|partio|quebro|cayo|salio)\b|\b(roto|rota|partido|partida|fractur\w*)\b|\b(hinchad\w*|hinchazon)\b|\babsceso\b|\bpus\b/,
  medical:
    /\b(receta|recetar|recetame|medicamento|medicamentos|medicina|pastilla|pastillas|antibiotico|antibioticos|ibuprofeno|paracetamol|amoxicilina|naproxeno|ketorolaco|dosis|analgesico|diagnosticame|diagnosticar)\b|que (puedo )?(tomo|tomar)\b|\bque tengo\b|\bes grave\b|\bsangr\w*/,
  human: /\b(persona|humano|humana|asesor|asesora|agente|operador|operadora|recepcion|recepcionista)\b|alguien del equipo|hablar con alguien/,
  thanks: /^(muchas )?gracias\b|^(ok|okay|listo|genial|perfecto|excelente|chevere|buenisimo|vale)\b/,
  greeting: /^(hola|buenas|buenos dias|buenas tardes|buenas noches|hey|que tal|saludos)\b/,
  price: /\b(precio|precios|cuesta|cuestan|costo|costos|cobran|cobra|valor|vale|tarifa|tarifas|presupuesto|cotiz\w*)\b/,
  // "cuánto" es de precio salvo que hable de tiempo o frecuencia ("cada cuánto", "cuánto dura")
  howMuch: /\bcuanto\b/,
  notPrice: /\bcada cuanto\b|\bcuanto (tiempo|dura|duran|demora|demoran|tarda|tardan|toma|se demora)\b|\bcuant[ao]s (veces|sesiones|citas|visitas|dias|semanas|meses|anos)\b/,
  booking: /\b(reservar|reserva|reservo|cita|citas|agendar|agenda|agendo|turno|separar|atenderme)\b/,
  hours: /\b(horario|horarios|hora|horas|abren|abre|abierto|abiertos|cierran|cierra|cerrado|atienden|domingo|domingos|sabado|sabados|feriado|feriados)\b|que dias/,
  locations: /\b(donde|direccion|direcciones|ubicacion|ubicados|ubicadas|ubican|sede|sedes|local|locales|llegar|llego|mapa|distrito|quedan)\b/,
  contact: /\b(telefono|numero|whatsapp|wasap|correo|email|mail|llamar|llamo|contacto|contactar|comunicar|comunico)\b/,
  payments: /\b(pago|pagos|pagar|tarjeta|tarjetas|efectivo|yape|plin|cuotas|financ\w*|seguro|seguros|convenio|convenios|transferencia|eps|credito|debito)\b/,
};

/** Palabras de la pregunta que apuntan a un tratamiento (por su identificador). */
const SYNONYMS: Record<string, string[]> = {
  conducto: ["endodoncia"],
  conductos: ["endodoncia"],
  nervio: ["endodoncia"],
  nino: ["odontopediatria"],
  ninos: ["odontopediatria"],
  nina: ["odontopediatria"],
  ninas: ["odontopediatria"],
  hijo: ["odontopediatria"],
  hija: ["odontopediatria"],
  hijos: ["odontopediatria"],
  bebe: ["odontopediatria"],
  infantil: ["odontopediatria"],
  pediatra: ["odontopediatria"],
  encia: ["periodoncia"],
  encias: ["periodoncia"],
  gingivitis: ["periodoncia"],
  periodontitis: ["periodoncia"],
  sarro: ["limpieza-profunda"],
  limpiar: ["limpieza-profunda"],
  profilaxis: ["limpieza-profunda"],
  ortodoncia: ["brackets", "alineadores"],
  frenillos: ["brackets"],
  invisalign: ["alineadores"],
  transparentes: ["alineadores"],
  blanquear: ["blanqueamiento"],
  manchas: ["blanqueamiento"],
  consulta: ["evaluacion"],
  chequeo: ["evaluacion"],
  revision: ["evaluacion"],
  evaluar: ["evaluacion"],
  postizo: ["coronas"],
  postizos: ["coronas"],
  dentadura: ["coronas"],
  puente: ["coronas"],
};

/** Palabras de los nombres de tratamientos que no sirven para distinguirlos. */
const GENERIC = new Set(["dental", "dentales", "de", "del", "la", "el", "y", "e", "con", "en", "profesional", "general", "tratamiento", "diente", "dientes", "odontologia"]);

/** Dos palabras coinciden si comparten las primeras 5 a 7 letras ("coronas" y "corona", "implante" e "implantes"). */
function sameWord(a: string, b: string): boolean {
  if (a.length < 5 || b.length < 5) return a === b;
  const k = Math.min(7, a.length, b.length);
  return a.slice(0, k) === b.slice(0, k);
}

/** Tratamientos que menciona la pregunta, en el orden del sitio. */
export function findServices(question: string, kb: Knowledge): Knowledge["services"] {
  const words = tokens(question);
  const bySynonym = new Set(words.flatMap((w) => SYNONYMS[w] ?? []));
  return kb.services.filter((s) => {
    if (bySynonym.has(s.slug)) return true;
    const own = [...tokens(s.name), ...s.slug.split("-")].filter((w) => !GENERIC.has(w) && w.length > 3);
    return own.some((o) => words.some((w) => sameWord(w, o)));
  });
}

/**
 * Pregunta frecuente más parecida. `ratio`: parte de la pregunta frecuente que aparece en la del
 * visitante. `coverage`: parte de la pregunta del visitante que cubre la frecuente. Hacen falta las
 * dos: "¿Cada cuánto debo hacerme una limpieza dental?" comparte "limpieza dental" con "¿Duele la
 * limpieza dental?", pero pregunta otra cosa.
 */
type FaqMatch = { faq: Knowledge["faqs"][number]; overlap: number; ratio: number; coverage: number };
function bestFaq(question: string, kb: Knowledge): FaqMatch | null {
  const q = keyStems(question);
  if (q.size === 0) return null;
  let best: FaqMatch | null = null;
  for (const faq of kb.faqs) {
    const f = keyStems(faq.question);
    if (f.size === 0) continue;
    const overlap = [...f].filter((w) => q.has(w)).length;
    const ratio = overlap / f.size;
    const coverage = overlap / q.size;
    if (!best || ratio > best.ratio || (ratio === best.ratio && overlap > best.overlap)) best = { faq, overlap, ratio, coverage };
  }
  return best;
}

function dedupe(actions: ChatAction[]): ChatAction[] {
  const seen = new Set<string>();
  return actions.filter((a) => {
    const key = JSON.stringify(a);
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });
}

export function answerByRules(question: string, kb: Knowledge, t: AssistantTexts): RuleAnswer | null {
  const n = norm(question);
  if (!n) return null;
  const has = (rx: RegExp) => rx.test(n);
  const short = tokens(question).length <= 4;
  const services = findServices(question, kb);
  const one = services.length === 1 ? services[0]! : null;
  const a = t.answers;

  const link = (label: string, href: string): ChatAction => ({ kind: "link", label, href });
  const book = (slug?: string) => link(t.actions.book, slug ? `/reservar?servicio=${slug}` : "/reservar");
  const servicePage = (s: Knowledge["services"][number]) => link(fill(t.actions.service, { service: s.name }), `/servicios/${s.slug}`);
  const evaluation = kb.services.find((s) => s.slug === "evaluacion");
  const answer = (intent: Intent, text: string, actions: ChatAction[] = [], confident = true): RuleAnswer => ({ intent, text, actions: dedupe(actions), confident });

  const flags = {
    price: has(RX.price) || (has(RX.howMuch) && !has(RX.notPrice)),
    booking: has(RX.booking),
  };

  // 1. Seguridad primero: manipulación, urgencias graves, urgencias, salud
  if (has(RX.injection)) return answer("injection", a.outOfScope);
  if (has(RX.severe)) return answer("emergencySevere", a.emergencySevere, [{ kind: "call" }, link(t.actions.emergency, "/urgencias")]);
  if (has(RX.emergency) && !(flags.price && !has(RX.pain)))
    return answer("emergency", a.emergency, [{ kind: "call" }, { kind: "whatsapp" }, link(t.actions.emergency, "/urgencias")]);
  if (has(RX.medical) && !flags.price && !flags.booking) return answer("medical", a.medical, [book(evaluation?.slug)]);
  if (has(RX.human)) return answer("human", t.human.text, [{ kind: "human" }, { kind: "whatsapp" }, { kind: "call" }]);

  // 2. Pregunta frecuente casi idéntica
  const faq = bestFaq(question, kb);
  if (faq && faq.overlap >= 2 && faq.ratio >= 0.6 && faq.coverage >= 0.5) {
    return answer("faq", faq.faq.answer, [
      ...(flags.booking ? [book(one?.slug)] : []),
      ...(flags.price ? [link(t.actions.prices, "/precios")] : []),
      link(t.actions.faq, "/preguntas-frecuentes"),
    ]);
  }

  // 3. Datos de la clínica
  if (flags.price) {
    if (services.length === 0) {
      return answer(
        "price",
        a.priceAsk,
        [...kb.services.slice(0, 4).map((s): ChatAction => ({ kind: "reply", label: fill(a.priceQuestion, { service: s.name.toLocaleLowerCase(kb.clinic.locale) }) })), link(t.actions.prices, "/precios")],
      );
    }
    const lines = services.map((s) => (s.priceLabel ? fill(a.priceFrom, { service: s.name, price: s.priceLabel }) : fill(a.priceOnEvaluation, { service: s.name })));
    return answer("price", `${lines.join("\n")}\n\n${a.priceNote}`, one ? [book(one.slug), servicePage(one)] : [link(t.actions.prices, "/precios"), book()]);
  }
  if (flags.booking) {
    return one ? answer("booking", fill(a.bookingService, { service: one.name.toLocaleLowerCase(kb.clinic.locale) }), [book(one.slug)]) : answer("booking", a.booking, [book()]);
  }
  if (has(RX.hours)) {
    const lines = kb.locations.map((l) => `\n${l.name}\n${l.hours.join("\n")}`);
    const closures = kb.locations.flatMap((l) => l.closures);
    return answer("hours", [a.hours, ...lines, ...closures].join("\n"), [book(), link(t.actions.locations, "/sedes")]);
  }
  if (has(RX.locations)) {
    const lines = kb.locations.map((l) => `${l.name}: ${l.address}${l.reference ? ` (${l.reference})` : ""}`);
    return answer("locations", [fill(a.locations, { count: kb.locations.length }), ...lines].join("\n"), [link(t.actions.locations, "/sedes"), book()]);
  }
  if (has(RX.contact)) {
    return answer("contact", fill(a.contact, { phone: kb.contact.phoneDisplay, whatsapp: kb.contact.whatsappDisplay, email: kb.contact.email }), [{ kind: "whatsapp" }, { kind: "call" }]);
  }
  if (has(RX.payments) && kb.payments.length > 0) {
    return answer("payments", [a.payments, ...kb.payments.map((p) => `${p.title}: ${p.text}`)].join("\n"), [link(t.actions.prices, "/precios")]);
  }

  // 4. Cortesía (solo mensajes cortos: "hola", "gracias")
  if (short && has(RX.thanks)) return answer("thanks", a.thanks);
  if (short && has(RX.greeting)) return answer("greeting", a.greeting);

  // 5. Aproximadas: solo si la IA no está disponible
  if (faq && faq.overlap >= 1 && faq.ratio >= 0.34 && faq.coverage >= 0.34) return answer("faq", faq.faq.answer, [link(t.actions.faq, "/preguntas-frecuentes")], false);
  if (one) return answer("service", `${one.name}: ${one.summary}`, [servicePage(one), book(one.slug)], false);
  return null;
}

/** Botones que convienen después de una respuesta de la IA, según la pregunta. */
export function actionsFor(question: string, kb: Knowledge, t: AssistantTexts): ChatAction[] {
  const services = findServices(question, kb);
  if (services.length === 1) {
    const s = services[0]!;
    return [
      { kind: "link", label: t.actions.book, href: `/reservar?servicio=${s.slug}` },
      { kind: "link", label: fill(t.actions.service, { service: s.name }), href: `/servicios/${s.slug}` },
    ];
  }
  return [{ kind: "link", label: t.actions.book, href: "/reservar" }];
}
