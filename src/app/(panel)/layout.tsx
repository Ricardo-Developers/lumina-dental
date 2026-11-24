import type { Metadata } from "next";

/** El panel nunca aparece en buscadores. */
export const metadata: Metadata = {
  title: { default: "Panel", template: "%s · Panel" },
  robots: { index: false, follow: false },
};

export default function PanelRootLayout({ children }: LayoutProps<"/">) {
  return <>{children}</>;
}
