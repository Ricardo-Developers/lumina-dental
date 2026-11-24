import type { Metadata } from "next";
import { Suspense } from "react";
import { AuthCard } from "@/components/panel/auth-card";
import { RequestResetForm } from "@/components/panel/recover-forms";
import { P } from "@/lib/panel/strings";

export const metadata: Metadata = { title: P.recover.title };

async function Form({ searchParams }: { searchParams: PageProps<"/panel/recuperar">["searchParams"] }) {
  const sp = await searchParams;
  return <RequestResetForm expired={sp.vencido === "1"} />;
}

export default function RecoverPage({ searchParams }: PageProps<"/panel/recuperar">) {
  return (
    <AuthCard title={P.recover.title} lead={P.recover.lead}>
      <Suspense>
        <Form searchParams={searchParams} />
      </Suspense>
    </AuthCard>
  );
}
