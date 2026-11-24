import Link from "next/link";
import Markdown from "react-markdown";

/**
 * Texto largo con formato (Markdown) escrito desde el panel: títulos,
 * párrafos, listas, negritas y enlaces. No acepta HTML incrustado.
 */
export function Prose({ children, className = "" }: { children: string; className?: string }) {
  return (
    <div className={`max-w-[68ch] text-[1.0625rem] leading-[1.75] ${className}`}>
      <Markdown
        components={{
          h2: ({ children }) => <h2 className="mt-12 mb-4 text-[clamp(1.625rem,1.3rem+1vw,2.125rem)] leading-tight first:mt-0">{children}</h2>,
          h3: ({ children }) => <h3 className="mt-8 mb-3 text-[1.375rem] leading-snug">{children}</h3>,
          p: ({ children }) => <p className="mt-5 first:mt-0">{children}</p>,
          ul: ({ children }) => <ul className="mt-5 list-disc space-y-2 pl-6 marker:text-brand">{children}</ul>,
          ol: ({ children }) => <ol className="mt-5 list-decimal space-y-2 pl-6 marker:text-brand">{children}</ol>,
          strong: ({ children }) => <strong className="font-medium text-ink">{children}</strong>,
          a: ({ href = "", children }) =>
            href.startsWith("/") ? (
              <Link href={href} className="text-brand underline decoration-1 underline-offset-4 hover:decoration-2">
                {children}
              </Link>
            ) : (
              <a href={href} target="_blank" rel="noopener noreferrer" className="text-brand underline decoration-1 underline-offset-4 hover:decoration-2">
                {children}
              </a>
            ),
        }}
      >
        {children}
      </Markdown>
    </div>
  );
}
