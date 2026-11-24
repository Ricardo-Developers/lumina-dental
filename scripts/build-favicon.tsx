/**
 * Genera src/app/favicon.ico con el símbolo de Lumina (16, 32 y 48 px).
 *
 *   npm run build:favicon
 *
 * Dibuja el mismo símbolo que src/app/icon.svg con next/og y empaqueta las
 * tres imágenes PNG en un archivo .ico (formato que aceptan todos los
 * navegadores, incluidos los antiguos).
 */
import { writeFileSync } from "node:fs";
import path from "node:path";
import { ImageResponse } from "next/og";

const SIZES = [16, 32, 48];

async function png(size: number): Promise<Buffer> {
  const res = new ImageResponse(
    (
      <svg width={size} height={size} viewBox="0 0 40 40">
        <circle cx="20" cy="20" r="20" fill="#133621" />
        <path d="M8.5 22.5a11.5 11.5 0 0 1 23 0z" fill="#e9c85a" />
        <path d="M10 27.5c5.6 4.2 14.4 4.2 20 0" fill="none" stroke="#f3f4ef" strokeWidth="2.4" strokeLinecap="round" />
      </svg>
    ),
    { width: size, height: size },
  );
  return Buffer.from(await res.arrayBuffer());
}

/** Archivo .ico con imágenes PNG dentro (permitido desde Windows Vista). */
function ico(images: { size: number; data: Buffer }[]): Buffer {
  const header = Buffer.alloc(6);
  header.writeUInt16LE(0, 0); // reservado
  header.writeUInt16LE(1, 2); // tipo: ícono
  header.writeUInt16LE(images.length, 4);
  const entries: Buffer[] = [];
  let offset = 6 + 16 * images.length;
  for (const { size, data } of images) {
    const e = Buffer.alloc(16);
    e.writeUInt8(size >= 256 ? 0 : size, 0);
    e.writeUInt8(size >= 256 ? 0 : size, 1);
    e.writeUInt8(0, 2); // sin paleta
    e.writeUInt8(0, 3);
    e.writeUInt16LE(1, 4); // planos
    e.writeUInt16LE(32, 6); // bits por píxel
    e.writeUInt32LE(data.length, 8);
    e.writeUInt32LE(offset, 12);
    offset += data.length;
    entries.push(e);
  }
  return Buffer.concat([header, ...entries, ...images.map((i) => i.data)]);
}

async function main() {
  const images = await Promise.all(SIZES.map(async (size) => ({ size, data: await png(size) })));
  const out = path.resolve(import.meta.dirname, "..", "src", "app", "favicon.ico");
  writeFileSync(out, ico(images));
  console.log(`✓ favicon.ico generado (${SIZES.join(", ")} px).`);
}

main().catch((err) => {
  console.error("No se pudo generar el favicon:", err.message);
  process.exit(1);
});
