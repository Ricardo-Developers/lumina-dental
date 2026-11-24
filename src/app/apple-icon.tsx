import { ImageResponse } from "next/og";

/** Ícono para la pantalla de inicio del iPhone: el símbolo sobre verde, sin transparencia. */
export const size = { width: 180, height: 180 };
export const contentType = "image/png";

export default function AppleIcon() {
  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", alignItems: "center", justifyContent: "center", background: "#133621" }}>
        <svg width="150" height="150" viewBox="0 0 40 40">
          <path d="M8.5 22.5a11.5 11.5 0 0 1 23 0z" fill="#e9c85a" />
          <path d="M10 27.5c5.6 4.2 14.4 4.2 20 0" fill="none" stroke="#f3f4ef" strokeWidth="2.4" strokeLinecap="round" />
        </svg>
      </div>
    ),
    size,
  );
}
