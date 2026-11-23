#!/usr/bin/env node
/**
 * Optimiza las fotos del cliente para la web.
 *
 *   npm run build:images
 *
 * Lee assets-source/media/<carpeta>/*  (originales, fuera del repositorio)
 * Escribe public/media/<carpeta>/*.webp (optimizadas, sí van al repositorio)
 * y src/config/media-manifest.json con ancho, alto y una miniatura borrosa
 * (blurDataURL) de cada foto, para reservar su espacio y evitar saltos.
 *
 * Los videos (mp4/webm) se copian tal cual. Es idempotente: se puede correr
 * las veces que haga falta.
 */
import { mkdir, readdir, copyFile, writeFile, stat } from "node:fs/promises";
import path from "node:path";
import sharp from "sharp";

const ROOT = path.resolve(import.meta.dirname, "..");
const SRC = path.join(ROOT, "assets-source", "media");
const OUT = path.join(ROOT, "public", "media");
const MANIFEST = path.join(ROOT, "src", "config", "media-manifest.json");

// Carpetas que NO se publican: "cases" son antes/después ilustrativos, no
// casos reales (ver CREDITS.md). Los casos reales se suben desde el panel.
const SKIP_FOLDERS = new Set(["cases"]);

const IMAGE_EXT = new Set([".jpg", ".jpeg", ".png", ".webp", ".avif", ".heic", ".tif", ".tiff"]);
const VIDEO_EXT = new Set([".mp4", ".webm", ".mov"]);

// Lado mayor máximo: suficiente para pantallas retina a ancho completo.
const MAX_LANDSCAPE = 2400;
const MAX_PORTRAIT = 1600;
const QUALITY = 78;

async function exists(p) {
  try {
    await stat(p);
    return true;
  } catch {
    return false;
  }
}

async function processImage(input, output) {
  const img = sharp(input, { failOn: "none" }).rotate(); // respeta la orientación de la cámara
  const meta = await img.metadata();
  const portrait = (meta.height ?? 0) > (meta.width ?? 0);
  const max = portrait ? MAX_PORTRAIT : MAX_LANDSCAPE;

  const info = await img
    .resize({ width: max, height: max, fit: "inside", withoutEnlargement: true })
    .webp({ quality: QUALITY, effort: 5 })
    .toFile(output); // sharp no copia metadatos (GPS, cámara) salvo que se pida

  const blur = await sharp(output).resize(16, 16, { fit: "inside" }).webp({ quality: 40 }).toBuffer();

  return {
    width: info.width,
    height: info.height,
    bytes: info.size,
    blurDataURL: `data:image/webp;base64,${blur.toString("base64")}`,
  };
}

async function main() {
  if (!(await exists(SRC))) {
    console.error(`No existe ${path.relative(ROOT, SRC)}. Copia ahí los materiales del cliente.`);
    process.exit(1);
  }

  const manifest = {};
  let total = 0;
  const folders = (await readdir(SRC, { withFileTypes: true })).filter(
    (d) => d.isDirectory() && !SKIP_FOLDERS.has(d.name),
  );

  for (const folder of folders) {
    const inDir = path.join(SRC, folder.name);
    const outDir = path.join(OUT, folder.name);
    await mkdir(outDir, { recursive: true });

    for (const file of (await readdir(inDir)).sort()) {
      const ext = path.extname(file).toLowerCase();
      const base = path.basename(file, path.extname(file));
      const input = path.join(inDir, file);

      if (IMAGE_EXT.has(ext)) {
        const outName = `${base}.webp`;
        const data = await processImage(input, path.join(outDir, outName));
        manifest[`/media/${folder.name}/${outName}`] = data;
        total += data.bytes;
        console.log(`✓ ${folder.name}/${outName}  ${data.width}×${data.height}  ${(data.bytes / 1024).toFixed(0)} KB`);
      } else if (VIDEO_EXT.has(ext)) {
        await copyFile(input, path.join(outDir, file));
        const { size } = await stat(input);
        total += size;
        console.log(`✓ ${folder.name}/${file}  (video, copiado)`);
      }
    }
  }

  await writeFile(MANIFEST, JSON.stringify(manifest, null, 2) + "\n");
  console.log(`\n${Object.keys(manifest).length} imágenes · ${(total / 1024 / 1024).toFixed(1)} MB en public/media`);
  console.log(`Manifiesto: ${path.relative(ROOT, MANIFEST)}`);
}

main().catch((err) => {
  console.error("No se pudieron optimizar las imágenes:", err.message);
  process.exit(1);
});
