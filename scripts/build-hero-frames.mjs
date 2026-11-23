#!/usr/bin/env node
/**
 * Prepara la secuencia de fotogramas de la portada (video controlado por scroll).
 *
 *   npm run build:hero
 *
 * Origen, en este orden:
 *  1. assets-source/video/*.mp4|mov|webm  -> extrae fotogramas con ffmpeg
 *     (instálalo con `brew install ffmpeg` si cambias el video)
 *  2. assets-source/hero-frames/{desktop,mobile}/*.webp -> los copia tal cual
 *
 * Salida:
 *  public/hero/<versión>/desktop/0001.webp…   (horizontal, 1600×900)
 *  public/hero/<versión>/mobile/0001.webp…    (vertical, 720×1260)
 *  src/config/hero-manifest.json              (cantidad, tamaño, ruta, primer fotograma)
 *
 * La versión cambia en cada ejecución con video nuevo, para que el navegador
 * no use fotogramas viejos de su caché.
 */
import { execFileSync } from "node:child_process";
import { copyFile, mkdir, readdir, rm, stat, writeFile } from "node:fs/promises";
import path from "node:path";
import sharp from "sharp";

const ROOT = path.resolve(import.meta.dirname, "..");
const SRC_VIDEO = path.join(ROOT, "assets-source", "video");
const SRC_FRAMES = path.join(ROOT, "assets-source", "hero-frames");
const MANIFEST = path.join(ROOT, "src", "config", "hero-manifest.json");

const TARGETS = {
  desktop: { width: 1600, height: 900, maxFrames: 140, quality: 70 },
  mobile: { width: 720, height: 1260, maxFrames: 90, quality: 68 },
};

const exists = async (p) => stat(p).then(() => true, () => false);

function hasFfmpeg() {
  try {
    execFileSync("ffmpeg", ["-version"], { stdio: "ignore" });
    return true;
  } catch {
    return false;
  }
}

function videoDuration(file) {
  const out = execFileSync("ffprobe", ["-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", file]).toString();
  return Number.parseFloat(out);
}

async function fromVideo(video, version) {
  const duration = videoDuration(video);
  const result = {};
  for (const [name, t] of Object.entries(TARGETS)) {
    const outDir = path.join(ROOT, "public", "hero", version, name);
    await rm(outDir, { recursive: true, force: true });
    await mkdir(outDir, { recursive: true });
    const fps = Math.min(30, t.maxFrames / duration);
    const tmp = path.join(outDir, "_%04d.png");
    execFileSync(
      "ffmpeg",
      ["-loglevel", "error", "-i", video, "-vf", `fps=${fps},scale=${t.width}:${t.height}:force_original_aspect_ratio=increase,crop=${t.width}:${t.height}`, tmp],
      { stdio: "inherit" },
    );
    const pngs = (await readdir(outDir)).filter((f) => f.startsWith("_")).sort();
    let bytes = 0;
    for (const [i, png] of pngs.entries()) {
      const out = path.join(outDir, `${String(i + 1).padStart(4, "0")}.webp`);
      const info = await sharp(path.join(outDir, png)).webp({ quality: t.quality, effort: 5 }).toFile(out);
      bytes += info.size;
      await rm(path.join(outDir, png));
    }
    result[name] = { count: pngs.length, width: t.width, height: t.height, fps: Number(fps.toFixed(3)), bytes, path: `/hero/${version}/${name}` };
    console.log(`✓ ${name}: ${pngs.length} fotogramas · ${(bytes / 1024 / 1024).toFixed(1)} MB`);
  }
  return { duration, ...result };
}

async function fromFrames(version) {
  const result = {};
  for (const [name, t] of Object.entries(TARGETS)) {
    const inDir = path.join(SRC_FRAMES, name);
    const outDir = path.join(ROOT, "public", "hero", version, name);
    await rm(outDir, { recursive: true, force: true });
    await mkdir(outDir, { recursive: true });
    const files = (await readdir(inDir)).filter((f) => f.endsWith(".webp")).sort();
    let bytes = 0;
    for (const [i, f] of files.entries()) {
      const out = path.join(outDir, `${String(i + 1).padStart(4, "0")}.webp`);
      await copyFile(path.join(inDir, f), out);
      bytes += (await stat(out)).size;
    }
    const meta = await sharp(path.join(outDir, "0001.webp")).metadata();
    result[name] = { count: files.length, width: meta.width ?? t.width, height: meta.height ?? t.height, bytes, path: `/hero/${version}/${name}` };
    console.log(`✓ ${name}: ${files.length} fotogramas copiados · ${(bytes / 1024 / 1024).toFixed(1)} MB`);
  }
  return result;
}

async function main() {
  const videos = (await exists(SRC_VIDEO)) ? (await readdir(SRC_VIDEO)).filter((f) => /\.(mp4|mov|webm)$/i.test(f)) : [];
  let manifest;

  if (videos.length > 0) {
    if (!hasFfmpeg()) {
      console.error("Hay un video en assets-source/video pero falta ffmpeg. Instálalo con: brew install ffmpeg");
      process.exit(1);
    }
    const version = `v${Date.now().toString(36)}`;
    console.log(`Extrayendo fotogramas de ${videos[0]}…`);
    manifest = { version, source: videos[0], ...(await fromVideo(path.join(SRC_VIDEO, videos[0]), version)) };
  } else if (await exists(SRC_FRAMES)) {
    const version = "v1";
    console.log("Sin video nuevo: uso los fotogramas existentes de assets-source/hero-frames.");
    manifest = { version, source: "hero-frames", ...(await fromFrames(version)) };
  } else {
    console.error("No hay video en assets-source/video ni fotogramas en assets-source/hero-frames.");
    process.exit(1);
  }

  // Miniatura borrosa del primer fotograma (se ve mientras llega la imagen)
  for (const name of Object.keys(TARGETS)) {
    const first = path.join(ROOT, "public", manifest[name].path, "0001.webp");
    const blur = await sharp(first).resize(24, null).webp({ quality: 40 }).toBuffer();
    manifest[name].blurDataURL = `data:image/webp;base64,${blur.toString("base64")}`;
  }

  await writeFile(MANIFEST, JSON.stringify(manifest, null, 2) + "\n");
  console.log(`✓ Manifiesto: ${path.relative(ROOT, MANIFEST)}`);
}

main().catch((err) => {
  console.error("No se pudieron preparar los fotogramas:", err.message);
  process.exit(1);
});
