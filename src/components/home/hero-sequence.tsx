"use client";

import { useEffect, useRef } from "react";

type FrameSet = { count: number; width: number; height: number; path: string };

type Props = {
  desktop: FrameSet;
  mobile: FrameSet;
  /** Cantidad de capítulos de texto que se alternan con el avance del video. */
  chapters?: number;
  /** Altura total de la portada mientras el video avanza (en alturas de pantalla). */
  lengthDesktop?: number;
  /**
   * Pantallas extra al final en las que la sección siguiente sube encima
   * de la portada (como una hoja). Solo con JavaScript: sin él no se solapa.
   */
  overlap?: number;
  lengthMobile?: number;
};

const PORTRAIT_QUERY = "(max-aspect-ratio: 4/5)";
const frameUrl = (set: FrameSet, i: number) => `${set.path}/${String(i + 1).padStart(4, "0")}.webp`;

/** Orden de carga progresivo: primero 1 de cada 16, luego 1 de cada 8, 4, 2 y todos. */
function loadOrder(count: number): number[] {
  const seen = new Set<number>();
  const order: number[] = [];
  for (const step of [16, 8, 4, 2, 1]) {
    for (let i = 0; i < count; i += step) {
      if (!seen.has(i)) {
        seen.add(i);
        order.push(i);
      }
    }
  }
  if (!seen.has(count - 1)) order.push(count - 1);
  return order;
}

/**
 * Video de portada controlado por el scroll, dibujado en <canvas> con una
 * secuencia de fotogramas WebP (no video.currentTime, que da tirones en iPhone).
 *
 * Mejora progresiva: el HTML del servidor ya trae la primera imagen fija y el
 * scroll normal. Este componente solo actúa si hay JavaScript, el usuario no
 * pidió movimiento reducido ni ahorro de datos, y los fotogramas cargan bien.
 */
export function HeroSequence({ desktop, mobile, chapters = 1, lengthDesktop = 2.6, lengthMobile = 2.2, overlap = 0 }: Props) {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    const section = canvas?.closest<HTMLElement>("[data-hero]");
    const ctx = canvas?.getContext("2d");
    if (!canvas || !section || !ctx) return;

    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const conn = (navigator as Navigator & { connection?: { saveData?: boolean; effectiveType?: string } }).connection;
    if (reduced || conn?.saveData || conn?.effectiveType === "2g" || conn?.effectiveType === "slow-2g") return;

    const portraitMq = window.matchMedia(PORTRAIT_QUERY);
    let set = portraitMq.matches ? mobile : desktop;
    let frames: (HTMLImageElement | null)[] = new Array(set.count).fill(null);
    let generation = 0;
    let current = -1;
    let activeChapter = 0;
    const chapterEls = [...section.querySelectorAll<HTMLElement>("[data-chapter]")];

    // Capítulo visible según el avance: cada uno ocupa un tramo igual del recorrido
    function setChapter(progress: number) {
      if (chapters < 2 || chapterEls.length < 2) return;
      const next = Math.min(chapters - 1, Math.floor(progress * chapters * 0.9999));
      if (next === activeChapter) return;
      activeChapter = next;
      chapterEls.forEach((el, i) => {
        const on = i === next;
        el.toggleAttribute("data-active", on);
        el.toggleAttribute("inert", !on);
        el.setAttribute("aria-hidden", String(!on));
      });
    }
    let raf = 0;
    let failures = 0;
    let disposed = false;

    const length = () => (portraitMq.matches ? lengthMobile : lengthDesktop);
    const applyHeight = () => {
      section.style.height = `${(length() + overlap) * 100}svh`;
      section.style.marginBottom = overlap ? `-${overlap * 100}svh` : "";
    };
    applyHeight();
    section.dataset.enhanced = "true";

    function resize() {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const w = Math.round(canvas!.clientWidth * dpr);
      const h = Math.round(canvas!.clientHeight * dpr);
      if (canvas!.width !== w || canvas!.height !== h) {
        canvas!.width = w;
        canvas!.height = h;
        current = -1;
      }
    }

    function nearestLoaded(target: number) {
      for (let d = 0; d < set.count; d++) {
        if (frames[target - d]) return target - d;
        if (frames[target + d]) return target + d;
      }
      return -1;
    }

    function draw() {
      raf = 0;
      if (disposed) return;
      const rect = section!.getBoundingClientRect();
      // El video termina justo cuando empieza a subir la sección siguiente
      const total = section!.offsetHeight - window.innerHeight * (1 + overlap);
      const progress = total > 0 ? Math.min(1, Math.max(0, -rect.top / total)) : 0;
      setChapter(progress);
      const target = Math.round(progress * (set.count - 1));
      const index = nearestLoaded(target);
      if (index < 0 || index === current) return;
      const img = frames[index]!;
      // Equivalente a object-fit: cover
      const scale = Math.max(canvas!.width / img.naturalWidth, canvas!.height / img.naturalHeight);
      const dw = img.naturalWidth * scale;
      const dh = img.naturalHeight * scale;
      ctx!.drawImage(img, (canvas!.width - dw) / 2, (canvas!.height - dh) / 2, dw, dh);
      current = index;
      if (canvas!.dataset.ready !== "true") canvas!.dataset.ready = "true";
    }

    const schedule = () => {
      if (!raf) raf = requestAnimationFrame(draw);
    };

    async function loadAll(gen: number) {
      const order = loadOrder(set.count);
      const queue = [...order];
      const worker = async () => {
        while (queue.length && gen === generation && !disposed) {
          const i = queue.shift()!;
          const img = new Image();
          img.decoding = "async";
          img.src = frameUrl(set, i);
          try {
            await img.decode();
            if (gen !== generation) return;
            frames[i] = img;
            schedule();
          } catch {
            failures++;
            // Si fallan muchos de los primeros, volver a la imagen fija
            if (failures > 6 && frames.filter(Boolean).length < 4) {
              abandon();
              return;
            }
          }
        }
      };
      await Promise.all(Array.from({ length: 6 }, worker));
    }

    function abandon() {
      disposed = true;
      canvas!.dataset.ready = "false";
      // Solo se recoge la altura si el visitante aún no entró en la portada (sin saltos)
      if (window.scrollY < 10) {
        section!.style.height = "";
        section!.style.marginBottom = "";
        delete section!.dataset.enhanced;
      }
    }

    function start() {
      generation++;
      frames = new Array(set.count).fill(null);
      current = -1;
      void loadAll(generation);
    }

    const onResize = () => {
      resize();
      schedule();
    };
    const onOrientation = () => {
      set = portraitMq.matches ? mobile : desktop;
      applyHeight();
      canvas.dataset.ready = "false";
      start();
    };

    resize();
    window.addEventListener("scroll", schedule, { passive: true });
    window.addEventListener("resize", onResize);
    portraitMq.addEventListener("change", onOrientation);

    // Empezar a cargar cuando el navegador esté libre: la primera imagen manda.
    const idle = window.requestIdleCallback ?? ((cb: () => void) => window.setTimeout(cb, 250));
    const idleId = idle(start);

    return () => {
      disposed = true;
      generation++;
      if (raf) cancelAnimationFrame(raf);
      window.cancelIdleCallback?.(idleId as number);
      window.removeEventListener("scroll", schedule);
      window.removeEventListener("resize", onResize);
      portraitMq.removeEventListener("change", onOrientation);
      section.style.height = "";
      section.style.marginBottom = "";
      delete section.dataset.enhanced;
      // Al desmontar, volver al primer capítulo (estado sin JavaScript)
      chapterEls.forEach((el, i) => {
        el.toggleAttribute("data-active", i === 0);
        el.toggleAttribute("inert", i !== 0);
        el.setAttribute("aria-hidden", String(i !== 0));
      });
    };
  }, [desktop, mobile, chapters, lengthDesktop, lengthMobile, overlap]);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden
      className="pointer-events-none absolute inset-0 size-full opacity-0 transition-opacity duration-(--dur-in) data-[ready=true]:opacity-100"
    />
  );
}
