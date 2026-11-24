import type { Metadata } from "next";
import { Suspense } from "react";
import { AuthCard } from "@/components/panel/auth-card";
import { LoginForm } from "@/components/panel/login-form";
import { P } from "@/lib/panel/strings";

export const metadata: Metadata = { title: P.login.title };

export default function LoginPage() {
  return (
    <AuthCard title={P.login.title} lead={P.login.lead}>
      <Suspense>
        <LoginForm />
      </Suspense>
    </AuthCard>
  );
}
