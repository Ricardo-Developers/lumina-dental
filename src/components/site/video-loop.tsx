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

  return (
    <video
      ref={ref}
      muted
      loop
      playsInline
      preload="none"
      poster={poster}
      aria-label={label}
      className={className}
      style={{ objectFit: "cover", ...style }}
    >
      {webm ? <source src={webm} type="video/webm" /> : null}
      <source src={mp4} type="video/mp4" />
    </video>
  );
}
