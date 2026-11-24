import Image, { type ImageProps } from "next/image";
import manifest from "@/config/media-manifest.json";
import type { ImageRef } from "@/lib/content/types";

type Entry = { width: number; height: number; blurDataURL: string };
const MEDIA = manifest as Record<string, Entry>;

type Props = Omit<ImageProps, "src" | "alt" | "width" | "height" | "placeholder" | "blurDataURL"> & {
  image: ImageRef;
  /** Proporción a recortar ("4/5", "16/10"…). Sin ella se usa la de la foto. */
  ratio?: string;
};

/**
 * Foto del sitio. Toma ancho, alto y miniatura borrosa de
 * src/config/media-manifest.json, así reserva su espacio (sin saltos) y
 * muestra la miniatura mientras carga. Con `fill` llena su contenedor.
 * Esquinas rectas, como manda DESIGN.md.
 */
export function MediaImage({ image, ratio, className, style, sizes = "100vw", fill, ...rest }: Props) {
  const meta = MEDIA[image.src];
  // La miniatura va directa como fondo (el navegador la estira y se ve borrosa). Con placeholder="blur"
  // Next la envuelve en un SVG con filtro de desenfoque, que cuesta ~40 ms por foto en un teléfono.
  const blur = meta ? { placeholder: meta.blurDataURL as `data:image/${string}` } : {};

  if (fill) {
    return (
      <Image src={image.src} alt={image.alt} fill sizes={sizes} className={className} style={{ objectFit: "cover", ...style }} {...blur} {...rest} />
    );
  }

  const width = meta?.width ?? 1600;
  const height = meta?.height ?? 1000;
  return (
    <Image
      src={image.src}
      alt={image.alt}
      width={width}
      height={height}
      sizes={sizes}
      className={className}
      style={{ objectFit: "cover", aspectRatio: ratio ?? `${width}/${height}`, width: "100%", height: "auto", ...style }}
      {...blur}
      {...rest}
    />
  );
}
