/**
 * Mapa sin clave: OpenStreetMap ofrece un mapa para incrustar gratis, sin
 * cuenta ni tarjeta. Se centra en la sede con un marcador.
 */
export function osmEmbedUrl(lat: number, lng: number, span = 0.006): string {
  const bbox = [lng - span, lat - span * 0.6, lng + span, lat + span * 0.6].map((n) => n.toFixed(5)).join(",");
  return `https://www.openstreetmap.org/export/embed.html?bbox=${bbox}&layer=mapnik&marker=${lat}%2C${lng}`;
}

/** Enlace al mapa completo de OpenStreetMap. */
export function osmPageUrl(lat: number, lng: number): string {
  return `https://www.openstreetmap.org/?mlat=${lat}&mlon=${lng}#map=17/${lat}/${lng}`;
}
