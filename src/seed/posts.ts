/**
 * ARTÍCULOS DE EJEMPLO DEL BLOG. Escritos como muestra: el equipo clínico
 * debe revisarlos o reemplazarlos antes de publicar (ENTREGA.md).
 */

export type SeedPost = {
  slug: string;
  title: string;
  excerpt: string;
  body: string;
  coverPath: string;
  author: string; // slug del dentista
  publishedAt: string;
};

export const seedPosts: SeedPost[] = [
  {
    slug: "alineadores-o-brackets",
    title: "Alineadores o brackets: cómo elegir",
    excerpt: "Los dos alinean los dientes. La diferencia está en tu caso, tus hábitos y cuánto quieres que se note.",
    coverPath: "/media/stock/aligners-vs-braces-models.webp",
    author: "valentina-rojas",
    publishedAt: "2026-10-28T14:00:00Z",
    body: `Es la pregunta que más escuchamos en la consulta de ortodoncia. La respuesta corta: **los dos funcionan**, pero no para las mismas personas.

## Cuándo convienen los alineadores

Los alineadores son férulas transparentes que cambias cada dos semanas. Funcionan muy bien en apiñamientos leves y moderados, en espacios entre dientes y en recaídas después de una ortodoncia anterior.

- Casi no se notan.
- Te los quitas para comer y cepillarte.
- Exigen disciplina: hay que usarlos entre 20 y 22 horas al día.

## Cuándo convienen los brackets

Los brackets van fijos, así que trabajan las 24 horas sin depender de ti. Son la opción más predecible en mordidas complejas, rotaciones grandes o cuando hay que mover raíces.

- No hay riesgo de olvidarlos.
- Los estéticos, de cerámica, se notan bastante menos que los metálicos.
- Piden más cuidado al cepillarte.

## Cómo lo decidimos juntos

En el estudio de ortodoncia escaneamos tu boca y vemos la simulación. Si los alineadores pueden lograr el resultado, te lo mostramos etapa por etapa; si no, te explicamos por qué conviene otra opción. La decisión final es tuya, con toda la información en la mano.`,
  },
  {
    slug: "encias-que-sangran",
    title: "Si tus encías sangran al cepillarte, no es normal",
    excerpt: "Es la señal más temprana de inflamación. Detectarla a tiempo evita problemas mucho más grandes.",
    coverPath: "/media/stock/gum-probing.webp",
    author: "andres-salazar",
    publishedAt: "2026-10-10T14:00:00Z",
    body: `Muchas personas creen que un poco de sangre al cepillarse es normal. No lo es: es la forma en que la encía avisa que está inflamada.

## Por qué pasa

La placa bacteriana que queda en el borde de la encía la irrita. Si no se retira, se endurece y forma sarro, que el cepillo ya no puede quitar. La encía responde inflamándose y sangrando.

## Qué hacer

1. **No dejes de cepillarte esa zona.** Al contrario: cepíllala con suavidad y usa hilo dental todos los días.
2. **Agenda una limpieza profunda.** Retiramos el sarro de encima y de debajo de la encía.
3. **Vuelve a control.** Si el sangrado sigue después de la limpieza, medimos las encías para descartar enfermedad periodontal.

## Por qué no conviene esperar

La inflamación que no se trata puede avanzar hacia el hueso que sostiene los dientes. En esa etapa los dientes se aflojan y el tratamiento es más largo. Atendida a tiempo, en cambio, se resuelve con limpieza y buenos hábitos.`,
  },
  {
    slug: "primera-visita-de-los-ninos",
    title: "La primera visita de los niños al dentista",
    excerpt: "Cuándo llevarlos, cómo prepararlos y qué pasa en esa primera cita corta.",
    coverPath: "/media/site/kid-thumbs-up.webp",
    author: "camila-figueroa",
    publishedAt: "2026-09-22T14:00:00Z",
    body: `La primera visita marca cómo tu hijo se va a sentir con el dentista por años. Por eso la hacemos corta, tranquila y sin tratamientos invasivos.

## Cuándo llevarlos

Recomendamos la primera visita alrededor de los 2 años, o antes si notas manchas o algo que te preocupe. Llegar antes de que haya dolor es la mejor forma de que la experiencia sea buena.

## Cómo prepararlos

- Habla del dentista con naturalidad. Evita frases como "no te va a doler".
- Elige una hora en la que no tenga sueño ni hambre.
- Si tiene un juguete favorito, puede traerlo.

## Qué pasa en la cita

Le mostramos el sillón, la luz y los instrumentos antes de usarlos. Contamos sus dientes, revisamos jugando y, si está cómodo, hacemos una limpieza suave. Al final te contamos qué vimos y cómo cuidar sus dientes en casa.

Si ese día no quiere, no pasa nada: volvemos a intentarlo en otra cita corta.`,
  },
];
