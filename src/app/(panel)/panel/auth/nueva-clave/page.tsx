import type { Metadata } from "next";
import { AuthCard } from "@/components/panel/auth-card";
import { NewPasswordForm } from "@/components/panel/recover-forms";
import { P } from "@/lib/panel/strings";

export const metadata: Metadata = { title: P.recover.newTitle };

export default function NewPasswordPage() {
  return (
    <AuthCard title={P.recover.newTitle} lead={P.recover.newLead}>
      <NewPasswordForm />
    </AuthCard>
  );
}
