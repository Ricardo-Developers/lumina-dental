"use client";

import { useDeferredValue, useId, useMemo, useState } from "react";
import { Search } from "lucide-react";
import { FaqList, type FaqItem } from "@/components/page/faq-list";
import { fill } from "@/lib/content/format";

type Labels = {
  searchLabel: string;
  searchPlaceholder: string;
  allLabel: string;
  resultsCount: string;
  noResults: string;
  categories: Record<string, string>;
};

/** Quita tildes y mayúsculas: "Niños" encuentra "ninos". */
const norm = (s: string) => s.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();

/**
 * Buscador de preguntas: filtra mientras escribes (sin tildes ni mayúsculas)
 * y por categoría. El número de resultados se anuncia a lectores de pantalla.
 */
export function FaqSearch({ faqs, labels }: { faqs: (FaqItem & { category: string })[]; labels: Labels }) {
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState<string | null>(null);
  const deferred = useDeferredValue(query);
  const inputId = useId();

  const categories = useMemo(() => [...new Set(faqs.map((f) => f.category))], [faqs]);
  const results = useMemo(() => {
    const words = norm(deferred).split(/\s+/).filter(Boolean);
    return faqs.filter(
      (f) => (!category || f.category === category) && words.every((w) => norm(`${f.question} ${f.answer}`).includes(w)),
    );
  }, [faqs, deferred, category]);

  const chip = (active: boolean) =>
    `inline-flex min-h-11 items-center rounded-full px-5 transition-colors duration-(--dur-tap) ${
      active ? "bg-brand text-brand-ink" : "bg-paper-2 hover:bg-paper-3"
    }`;

  return (
    <div>
      <label htmlFor={inputId} className="block text-small text-ink-soft">
        {labels.searchLabel}
      </label>
      <div className="relative mt-2">
        <Search aria-hidden className="pointer-events-none absolute top-1/2 left-5 size-5 -translate-y-1/2 text-ink-soft" />
        <input
          id={inputId}
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder={labels.searchPlaceholder}
          autoComplete="off"
          className="h-14 w-full rounded-full bg-paper-2 pr-5 pl-14 text-[1rem] outline-none placeholder:text-ink-soft/70 focus-visible:ring-2 focus-visible:ring-brand"
        />
      </div>

      <div role="group" aria-label={labels.searchLabel} className="mt-5 flex flex-wrap gap-2">
        <button type="button" aria-pressed={category === null} onClick={() => setCategory(null)} className={chip(category === null)}>
          {labels.allLabel}
        </button>
        {categories.map((c) => (
          <button key={c} type="button" aria-pressed={category === c} onClick={() => setCategory(category === c ? null : c)} className={chip(category === c)}>
            {labels.categories[c] ?? c}
          </button>
        ))}
      </div>

      <p aria-live="polite" className="mt-8 text-small text-ink-soft">
        {results.length > 0 ? fill(labels.resultsCount, { n: results.length }) : fill(labels.noResults, { q: query.trim() })}
      </p>
      <FaqList items={results} className="mt-2" group="preguntas-faq" />
    </div>
  );
}
