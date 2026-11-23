/**
 * Símbolo de Lumina: un sol que nace (luz) sobre una curva que sugiere una
 * sonrisa, dentro de un círculo verde botella. Usa los tokens de color, así
 * que cambia con los colores editados en el panel. Decorativo: el nombre de
 * la clínica va siempre al lado como texto.
 */
export function LogoMark({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 40 40" aria-hidden focusable="false" className={className}>
      <circle cx="20" cy="20" r="20" fill="var(--brand)" />
      <path d="M8.5 22.5a11.5 11.5 0 0 1 23 0z" fill="var(--gold)" />
      <path d="M10 27.5c5.6 4.2 14.4 4.2 20 0" fill="none" stroke="var(--brand-ink)" strokeWidth="2.4" strokeLinecap="round" />
    </svg>
  );
}
