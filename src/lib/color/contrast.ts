/**
 * Contraste entre dos colores según WCAG (1 a 21). AA pide 4.5 para texto
 * normal. Sirve en el panel (aviso al instante) y en el servidor (bloqueo).
 */
function luminance(hex: string): number {
  const n = hex.replace("#", "");
  const full = n.length === 3 ? n.split("").map((c) => c + c).join("") : n;
  const [r, g, b] = [0, 2, 4].map((i) => parseInt(full.slice(i, i + 2), 16) / 255).map((c) => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4)) as [number, number, number];
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

export function contrastRatio(a: string, b: string): number {
  const [l1, l2] = [luminance(a), luminance(b)].sort((x, y) => y - x) as [number, number];
  return Math.round(((l1 + 0.05) / (l2 + 0.05)) * 100) / 100;
}

export const isHex = (v: string) => /^#[0-9a-f]{6}$/i.test(v);

/** Colores fijos del sitio contra los que se miden la marca y el acento. */
export const NEUTRALS = { paper: "#f3f4ef", ink: "#10231a" };

/** Las tres combinaciones que deben cumplir AA (4.5:1). */
export function themeChecks(brand: string, gold: string) {
  return [
    { key: "brandOnPaper", ratio: contrastRatio(brand, NEUTRALS.paper) },
    { key: "paperOnBrand", ratio: contrastRatio(NEUTRALS.paper, brand) },
    { key: "inkOnGold", ratio: contrastRatio(NEUTRALS.ink, gold) },
  ].map((c) => ({ ...c, ok: c.ratio >= 4.5 }));
}
