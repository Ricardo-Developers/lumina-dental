import type { AppointmentStatus } from "@/lib/booking/appointment";
import { P } from "@/lib/panel/strings";

/** Título de una página del panel, con su entrada y acciones a la derecha. */
export function PanelHeader({ title, lead, actions }: { title: string; lead?: string; actions?: React.ReactNode }) {
  return (
    <header className="flex flex-wrap items-end justify-between gap-4">
      <div className="min-w-0">
        <h1 className="text-[clamp(1.875rem,1.4rem+1.6vw,2.75rem)] leading-tight">{title}</h1>
        {lead ? <p className="mt-2 max-w-[60ch] text-ink-soft first-letter:uppercase">{lead}</p> : null}
      </div>
      {actions ? <div className="flex flex-wrap gap-2">{actions}</div> : null}
    </header>
  );
}

/** Bloque de tono (tarjeta del panel). */
export function Panel({ title, children, className = "", action }: { title?: string; children: React.ReactNode; className?: string; action?: React.ReactNode }) {
  return (
    <section className={`rounded-[1.25rem] bg-paper-2 p-5 sm:p-6 ${className}`}>
      {title || action ? (
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          {title ? <h2 className="text-[1.375rem] leading-tight">{title}</h2> : <span />}
          {action}
        </div>
      ) : null}
      {children}
    </section>
  );
}

const STATUS_TONE: Record<AppointmentStatus, string> = {
  pending: "bg-[color-mix(in_oklab,var(--gold),var(--paper)_55%)] text-ink",
  confirmed: "bg-(--tint-1) text-brand",
  completed: "bg-paper-3 text-ink",
  cancelled: "bg-[color-mix(in_oklab,var(--danger),var(--paper)_86%)] text-danger",
  no_show: "bg-paper-3 text-ink-soft",
};

/** Estado de una cita con su color (y siempre con texto, no solo color). */
export function StatusPill({ status }: { status: AppointmentStatus }) {
  return <span className={`inline-flex min-h-7 items-center rounded-full px-3 text-[0.8125rem] font-medium whitespace-nowrap ${STATUS_TONE[status]}`}>{P.status[status]}</span>;
}
