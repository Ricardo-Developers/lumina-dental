"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useActionState } from "react";
import { Button } from "@/components/ui/button";
import { signIn, type AuthState } from "@/app/(panel)/panel/auth-actions";
import { P } from "@/lib/panel/strings";
import { fieldClass } from "./auth-card";

export function LoginForm() {
  const params = useSearchParams();
  const [state, action, pending] = useActionState<AuthState, FormData>(signIn, {});
  const error = state.error && state.error in P.login.errors ? P.login.errors[state.error as keyof typeof P.login.errors] : null;
  return (
    <form action={action} className="space-y-5">
      <input type="hidden" name="volver" value={params.get("volver") ?? ""} />
      <div>
        <label htmlFor="email" className="block font-medium">
          {P.login.email}
        </label>
        <input id="email" name="email" type="email" autoComplete="username" required className={fieldClass} />
      </div>
      <div>
        <label htmlFor="password" className="block font-medium">
          {P.login.password}
        </label>
        <input id="password" name="password" type="password" autoComplete="current-password" required className={fieldClass} />
      </div>
      {error ? (
        <p role="alert" className="rounded-[0.875rem] bg-[color-mix(in_oklab,var(--danger),var(--paper)_88%)] px-4 py-3 text-small">
          {error}
        </p>
      ) : null}
      <Button type="submit" size="lg" disabled={pending} className="w-full">
        {pending ? P.login.submitting : P.login.submit}
      </Button>
      <Link href="/panel/recuperar" className="inline-flex min-h-11 items-center text-small text-ink-soft underline-offset-4 hover:text-ink hover:underline">
        {P.login.forgot}
      </Link>
    </form>
  );
}
