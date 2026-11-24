"use client";

import { Printer } from "lucide-react";
import { Button } from "@/components/ui/button";

export function PrintButton({ label }: { label: string }) {
  return (
    <Button type="button" variant="ghost" onClick={() => window.print()} className="gap-2 px-4 print:hidden">
      <Printer aria-hidden className="size-4" />
      {label}
    </Button>
  );
}
