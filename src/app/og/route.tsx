import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { ImageResponse } from "next/og";
import { getSiteShell } from "@/lib/content/site";

/**
 * Imagen al compartir un enlace (WhatsApp, Facebook, LinkedIn): foto real de
 * la clínica a la izquierda y, sobre verde, el símbolo, el nombre y el lema.
 * Los textos salen de la base. Letra: Geist (incluida en Next.js).
 */
export async function GET() {
  const [{ settings }, photo, geist] = await Promise.all([
    getSiteShell(),
    readFile(join(process.cwd(), "src/assets/og-photo.jpg")),
    readFile(join(process.cwd(), "node_modules/next/dist/compiled/@vercel/og/Geist-Regular.ttf")),
  ]);
  const photoSrc = `data:image/jpeg;base64,${photo.toString("base64")}`;

  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", background: "#133621" }}>
        {/* eslint-disable-next-line @next/next/no-img-element -- ImageResponse solo acepta <img> */}
        <img src={photoSrc} alt="" width={560} height={630} style={{ objectFit: "cover" }} />
        <div style={{ flex: 1, display: "flex", flexDirection: "column", justifyContent: "space-between", padding: "64px 64px 56px" }}>
          <svg width="96" height="96" viewBox="0 0 40 40">
            <circle cx="20" cy="20" r="20" fill="#f3f4ef" />
            <path d="M8.5 22.5a11.5 11.5 0 0 1 23 0z" fill="#e9c85a" />
            <path d="M10 27.5c5.6 4.2 14.4 4.2 20 0" fill="none" stroke="#133621" strokeWidth="2.4" strokeLinecap="round" />
          </svg>
          <div style={{ display: "flex", flexDirection: "column" }}>
            <div style={{ fontSize: 76, lineHeight: 1.02, letterSpacing: -2, color: "#f3f4ef" }}>{settings.name}</div>
            <div style={{ marginTop: 20, fontSize: 34, lineHeight: 1.25, color: "#b9c7bc" }}>{settings.tagline}</div>
          </div>
        </div>
      </div>
    ),
    { width: 1200, height: 630, fonts: [{ name: "Geist", data: geist, style: "normal", weight: 400 }] },
  );
}
