/**
 * PREGUNTAS FRECUENTES Y TESTIMONIOS DE EJEMPLO.
 * Los testimonios están marcados como muestra (is_sample) y deben
 * reemplazarse por opiniones reales con autorización (ENTREGA.md).
 */

export const seedFaqs: { question: string; answer: string; category: string }[] = [
  { category: "reservas", question: "¿Cómo reservo una cita?", answer: "Desde el botón Reservar cita: eliges el servicio, el dentista (o cualquiera disponible), la sede, el día y la hora. Recibes un código de cita y un enlace para verla, cambiarla o cancelarla." },
  { category: "reservas", question: "¿Puedo cambiar o cancelar mi cita?", answer: "Sí, con el enlace que recibes al reservar. Puedes hacerlo hasta 24 horas antes. Si falta menos, llámanos o escríbenos por WhatsApp y lo resolvemos contigo." },
  { category: "reservas", question: "¿Qué pasa si llego tarde?", answer: "Te esperamos hasta 15 minutos. Si llegas después, intentaremos atenderte ese día o te ofreceremos la siguiente hora libre, sin costo adicional." },
  { category: "precios", question: "¿Los precios de la web son definitivos?", answer: "Son precios orientativos desde los que parte cada tratamiento. El presupuesto exacto te lo damos por escrito después de la evaluación, antes de empezar nada." },
  { category: "precios", question: "¿Qué medios de pago aceptan?", answer: "Efectivo, tarjetas de débito y crédito, Yape y Plin. En tratamientos largos, como ortodoncia o implantes, puedes pagar en cuotas sin intereses." },
  { category: "precios", question: "¿Trabajan con seguros?", answer: "Emitimos boleta o factura y el informe que pida tu aseguradora para que solicites el reembolso. Consúltanos por tu plan antes de la cita." },
  { category: "tratamientos", question: "¿Duele la limpieza dental?", answer: "Lo normal es una sensación de vibración y algo de sensibilidad. Si tus encías están inflamadas, usamos anestesia tópica para que estés cómodo." },
  { category: "tratamientos", question: "¿Desde qué edad atienden a niños?", answer: "Desde los 2 años. La primera visita es corta y sirve para que el niño conozca el consultorio sin presión." },
  { category: "urgencias", question: "Tengo dolor fuerte, ¿qué hago?", answer: "Llámanos o escríbenos por WhatsApp: reservamos espacios cada día para urgencias. Si hay hinchazón en la cara, fiebre o dificultad para tragar o respirar, acude a una emergencia hospitalaria de inmediato." },
  { category: "sedes", question: "¿Tienen estacionamiento?", answer: "En Miraflores hay estacionamientos públicos a una cuadra. En San Isidro el edificio tiene estacionamiento para visitas: avísanos tu placa al reservar." },
];

export const seedTestimonials: { author: string; context: string; quote: string }[] = [
  { author: "Lucía M.", context: "Alineadores invisibles", quote: "Vi en la pantalla cómo iban a quedar mis dientes antes de decidir. Un año después, quedaron así. Nunca me apuraron." },
  { author: "Jorge P.", context: "Implante dental", quote: "Tenía miedo a la cirugía. El doctor me explicó cada paso y fue más tranquilo que una extracción." },
  { author: "Mariana T.", context: "Mamá de un paciente de 6 años", quote: "Mi hijo salió contento y quiere volver. Para nosotros eso vale más que cualquier otra cosa." },
  { author: "Carlos R.", context: "Limpieza dental profunda", quote: "Me explicaron qué estaban haciendo en cada momento. Por primera vez no salí con miedo de volver." },
  { author: "Sofía L.", context: "Blanqueamiento", quote: "Me dieron el precio por escrito antes de empezar y fue exactamente lo que pagué." },
  { author: "Diego A.", context: "Urgencia dental", quote: "Escribí un sábado con dolor y me atendieron esa misma mañana en San Isidro." },
];
