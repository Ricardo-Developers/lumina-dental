import { notFound } from "next/navigation";
import { ArrowRight, CalendarCheck, Phone } from "lucide-react";
import { Button } from "@/components/ui/button";

/**
 * Muestrario interno del sistema de diseño (solo en desarrollo).
 * Sirve para revisar tokens, tipografía y componentes en el navegador.
 * No forma parte del sitio público: en producción responde 404.
 */
export const metadata = { title: "Muestrario de diseño", robots: { index: false } };

const swatches = [
  { name: "brand", bg: "bg-brand", fg: "text-brand-ink", note: "Verde botella · marca" },
  { name: "gold", bg: "bg-gold", fg: "text-gold-ink", note: "Dorado · acento" },
  { name: "paper", bg: "bg-paper", fg: "text-ink", note: "Fondo esmalte" },
  { name: "paper-2", bg: "bg-paper-2", fg: "text-ink", note: "Un paso de tono" },
  { name: "paper-3", bg: "bg-paper-3", fg: "text-ink", note: "Dos pasos" },
  { name: "ink", bg: "bg-ink", fg: "text-paper", note: "Texto corrido" },
];

export default function SistemaPage() {
  if (process.env.NODE_ENV === "production") notFound();

  return (
    <main className="page-gutter py-16 space-y-24">
      <section className="space-y-6">
        <p className="text-small text-ink-soft">Muestrario interno · solo desarrollo</p>
        <h1 className="text-display max-w-[14ch]">Odontología precisa, trato humano.</h1>
        <p className="text-lead max-w-[52ch]">
          Párrafo destacado en Satoshi. La luz entra por la ventana del consultorio y el
          cielo de Lima sigue gris: ñ, á, é, í, ó, ú, ü, ¿?, ¡!
        </p>
        <p className="max-w-[65ch]">
          Texto corrido a tamaño body, interlineado 1.55, en la tinta completa. Precio
          orientativo <span className="tabular font-medium">USD 120.00</span>, cita a las{" "}
          <span className="tabular font-medium">16:30</span>.
        </p>
        <p className="text-small text-ink-soft max-w-[60ch]">
          Nota secundaria a tamaño small, nunca menor de 13 px.
        </p>
      </section>

      <section className="space-y-6">
        <h2 className="text-head">Colores</h2>
        <div className="grid grid-cols-2 gap-4 md:grid-cols-3">
          {swatches.map((s) => (
            <div key={s.name} className={`${s.bg} ${s.fg} rounded-md p-5 h-36 flex flex-col justify-between`}>
              <span className="font-display text-2xl">{s.name}</span>
              <span className="text-small">{s.note}</span>
            </div>
          ))}
        </div>
      </section>

      <section className="space-y-6">
        <h2 className="text-head">Botones</h2>
        <div className="flex flex-wrap items-center gap-3">
          <Button>
            <CalendarCheck aria-hidden /> Reservar cita
          </Button>
          <Button variant="outline">Ver servicios</Button>
          <Button variant="ghost">Cancelar</Button>
          <Button variant="link">
            Cómo llegar <ArrowRight aria-hidden />
          </Button>
          <Button size="icon" aria-label="Llamar">
            <Phone aria-hidden />
          </Button>
          <Button disabled>Desactivado</Button>
        </div>
      </section>

      <section data-field="brand" className="bg-brand text-brand-ink -mx-(--gutter) page-gutter py-20 space-y-6">
        <h2 className="text-head max-w-[18ch]">Campo verde con acento dorado</h2>
        <p className="text-brand-muted max-w-[52ch]">Texto secundario sobre verde, contraste 7.6:1.</p>
        <div className="flex flex-wrap gap-3">
          <Button variant="gold">Agendar hoy</Button>
          <Button variant="light">Escribir por WhatsApp</Button>
        </div>
      </section>

      <section className="dark bg-background text-foreground -mx-(--gutter) page-gutter py-20 space-y-6">
        <h2 className="text-head">Modo oscuro del panel</h2>
        <p className="text-muted-foreground max-w-[52ch]">Secundario sobre fondo oscuro, 8.1:1.</p>
        <div className="flex flex-wrap gap-3">
          <Button>Guardar cambios</Button>
          <Button variant="outline">Exportar</Button>
          <Button variant="destructive">Cancelar cita</Button>
        </div>
      </section>
    </main>
  );
}
