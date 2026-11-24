"use client";

import { useEffect, useRef } from "react";

type Props = {
  mp4: string;
  webm?: string;
  poster: string;
  label: string;
  className?: string;
  style?: React.CSSProperties;
};

/**
 * Clip corto en bucle, sin sonido. Se reproduce solo mientras está en
 * pantalla; con "movimiento reducido" se queda en la imagen fija (poster)
 * y no descarga el video.
 */
export function VideoLoop({ mp4, webm, poster, label, className, style }: Props) {
  const ref = useRef<HTMLVideoElement>(null);

  useEffect(() => {
    const video = ref.current;
    if (!video) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    const io = new IntersectionObserver(
      ([entry]) => {
        if (!entry) return;
        if (entry.isIntersecting) {
          if (video.preload === "none") {
            video.preload = "auto";
            video.load();
          }
          void video.play().catch(() => {});
        } else {
          video.pause();
        }
      },
      { threshold: 0.25 },
    );
    io.observe(video);
    return () => io.disconnect();
  }, []);

  // El póster es una imagen con carga diferida bajo el video: el atributo `poster` se descarga
  // siempre, aunque el clip esté muy abajo. Sin JavaScript o con movimiento reducido se ve la imagen.
  return (
    <div className="relative">
      {/* eslint-disable-next-line @next/next/no-img-element -- póster ya optimizado; next/image no aporta aquí */}
      <img src={poster} alt="" aria-hidden loading="lazy" decoding="async" className={className} style={{ objectFit: "cover", ...style }} />
      <video ref={ref} muted loop playsInline preload="none" aria-label={label} className="absolute inset-0 size-full object-cover">
        {webm ? <source src={webm} type="video/webm" /> : null}
        <source src={mp4} type="video/mp4" />
      </video>
    </div>
  );
}
