/**
 * EQUIPO Y AGENDA DE EJEMPLO (inventado salvo las fotos, que son del cliente).
 * Nombres, colegiaturas, biografías y horarios deben reemplazarse (ENTREGA.md).
 */

export type SeedSchedule = { location: string; weekdays: number[]; ranges: [string, string][] };

export type SeedDentist = {
  slug: string;
  name: string;
  title: string;
  specialty: string;
  license: string;
  bio: string;
  photoPath: string;
  languages: string[];
  services: string[];
  schedules: SeedSchedule[];
  order: number;
};

export const seedDentists: SeedDentist[] = [
  {
    slug: "valentina-rojas",
    name: "Valentina Rojas",
    title: "Dra.",
    specialty: "Ortodoncia y alineadores",
    license: "COP 31245",
    bio: "Ortodoncista con doce años de práctica. Planifica cada tratamiento en 3D y te muestra el resultado esperado antes de empezar. Atiende a adolescentes y adultos que buscan corregir su mordida sin interrumpir su vida.",
    photoPath: "/media/team/dra-valentina-rojas.webp",
    languages: ["Español", "Inglés"],
    services: ["evaluacion", "limpieza-profunda", "brackets", "alineadores", "carillas", "urgencia"],
    schedules: [
      { location: "miraflores", weekdays: [1, 2, 3], ranges: [["09:00", "13:00"], ["15:00", "20:00"]] },
      { location: "san-isidro", weekdays: [4, 5], ranges: [["08:00", "13:00"], ["14:00", "19:00"]] },
      { location: "miraflores", weekdays: [6], ranges: [["09:00", "14:00"]] },
    ],
    order: 1,
  },
  {
    slug: "andres-salazar",
    name: "Andrés Salazar",
    title: "Dr.",
    specialty: "Implantes y rehabilitación oral",
    license: "COP 28710",
    bio: "Especialista en implantes guiados por tomografía y en devolver la función a bocas que han perdido piezas. Explica cada paso con calma y entrega el plan y el presupuesto por escrito.",
    photoPath: "/media/team/dr-andres-salazar.webp",
    languages: ["Español"],
    services: ["evaluacion", "implantes", "coronas", "endodoncia", "periodoncia", "urgencia"],
    schedules: [
      { location: "san-isidro", weekdays: [1, 2, 3], ranges: [["08:00", "13:00"], ["14:00", "19:00"]] },
      { location: "miraflores", weekdays: [4, 5], ranges: [["09:00", "13:00"], ["15:00", "20:00"]] },
    ],
    order: 2,
  },
  {
    slug: "camila-figueroa",
    name: "Camila Figueroa",
    title: "Dra.",
    specialty: "Odontología general, estética y niños",
    license: "COP 35902",
    bio: "Odontóloga general con formación en estética y odontopediatría. Es quien recibe a la mayoría de pacientes nuevos: escucha primero, revisa después y nunca empieza un tratamiento sin que entiendas por qué.",
    photoPath: "/media/team/dra-camila-figueroa.webp",
    languages: ["Español", "Inglés"],
    services: ["evaluacion", "limpieza-profunda", "odontopediatria", "blanqueamiento", "carillas", "endodoncia", "urgencia"],
    schedules: [
      { location: "san-isidro", weekdays: [1, 2, 3, 4, 5], ranges: [["08:00", "13:00"], ["14:00", "19:00"]] },
      { location: "san-isidro", weekdays: [6], ranges: [["09:00", "13:00"]] },
      { location: "miraflores", weekdays: [1, 3], ranges: [["15:00", "20:00"]] },
    ],
    order: 3,
  },
];

/** Colchones (minutos antes/después) por servicio: preparación y limpieza del box. */
export const seedServiceBuffers: Record<string, { before: number; after: number }> = {
  evaluacion: { before: 0, after: 10 },
  "limpieza-profunda": { before: 0, after: 15 },
  odontopediatria: { before: 0, after: 10 },
  blanqueamiento: { before: 0, after: 15 },
  carillas: { before: 10, after: 15 },
  brackets: { before: 0, after: 15 },
  alineadores: { before: 0, after: 10 },
  implantes: { before: 15, after: 20 },
  coronas: { before: 0, after: 15 },
  endodoncia: { before: 0, after: 15 },
  periodoncia: { before: 0, after: 15 },
  urgencia: { before: 0, after: 10 },
};
