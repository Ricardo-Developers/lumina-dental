import { groupHours } from "@/lib/content/hours";
import type { SiteSettings, WeeklyHours } from "@/lib/content/types";

/** Horario de una sede por grupos de días, con "Cerrado" en los días libres. */
export function HoursList({ hours, settings, className = "" }: { hours: WeeklyHours; settings: SiteSettings; className?: string }) {
  return (
    <dl className={`space-y-2 ${className}`}>
      {groupHours(hours, settings.labels).map((r) => (
        <div key={r.days} className="flex justify-between gap-6">
          <dt className="text-ink-soft">{r.days}</dt>
          <dd className="tabular text-right">
            {r.closed
              ? settings.labels.closed
              : r.ranges.map((range) => (
                  <span key={range} className="block whitespace-nowrap">
                    {range}
                  </span>
                ))}
          </dd>
        </div>
      ))}
    </dl>
  );
}
