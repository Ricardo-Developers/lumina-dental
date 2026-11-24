import Image from "next/image";
import { LogoMark } from "./logo-mark";

/** Logo de la clínica: la imagen subida en el panel o, si no hay, el símbolo dibujado. */
export function BrandMark({ logoPath, className }: { logoPath: string | null; className?: string }) {
  if (!logoPath) return <LogoMark className={className} />;
  return (
    <span className={`relative block ${className ?? ""}`}>
      <Image src={logoPath} alt="" fill sizes="48px" className="object-contain" />
    </span>
  );
}
