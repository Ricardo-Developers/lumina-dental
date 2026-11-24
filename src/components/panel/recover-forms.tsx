"use client";

import Link from "next/link";
import { useActionState } from "react";
import { Button } from "@/components/ui/button";
import { requestReset, setNewPassword, type AuthState } from "@/app/(panel)/panel/auth-actions";
import { P } from "@/lib/panel/strings";
import { fieldClass } from "./auth-card";

export function RequestResetForm({ expired }: { expired: boolean }) {
  const [state, action, pending] = useActionState<AuthState, FormData>(requestReset, {});
  if (state.sent) {
    return (
      <div role="status">
        <p>{P.recover.sent}</p>
        <Link href="/panel/entrar" className="mt-6 inline-flex min-h-11 items-center font-medium text-brand underline underline-offset-4">
          {P.recover.back}
        </Link>
      </div>
    );
  }
  return (
    <form action={action} className="space-y-5">
      {expired ? <p className="rounded-[0.875rem] bg-paper-2 px-4 py-3 text-small">{P.recover.errors.expired}</p> : null}
      <div>
        <label htmlFor="email" className="block font-medium">
          {P.login.email}
        </label>
        <input id="email" name="email" type="email" autoComplete="username" required className={fieldClass} />
      </div>
      {state.error === "rate" ? (
        <p role="alert" className="text-small text-danger">
          {P.login.errors.rate}
        </p>
      ) : null}
      <Button type="submit" size="lg" disabled={pending} className="w-full">
        {P.recover.submit}
      </Button>
      <Link href="/panel/entrar" className="inline-flex min-h-11 items-center text-small text-ink-soft underline-offset-4 hover:underline">
        {P.recover.back}
      </Link>
    </form>
  );
}

export function NewPasswordForm() {
  const [state, action, pending] = useActionState<AuthState, FormData>(setNewPassword, {});
  const error = state.error && state.error in P.recover.errors ? P.recover.errors[state.error as keyof typeof P.recover.errors] : null;
  return (
    <form action={action} className="space-y-5">
      <div>
        <label htmlFor="password" className="block font-medium">
          {P.recover.newPassword}
        </label>
        <input id="password" name="password" type="password" autoComplete="new-password" minLength={12} required className={fieldClass} />
      </div>
      <div>
        <label htmlFor="confirm" className="block font-medium">
          {P.recover.confirm}
        </label>
        <input id="confirm" name="confirm" type="password" autoComplete="new-password" minLength={12} required className={fieldClass} />
      </div>
      {error ? (
        <p role="alert" className="text-small text-danger">
          {error}
        </p>
      ) : null}
      <Button type="submit" size="lg" disabled={pending} className="w-full">
        {pending ? P.common.saving : P.recover.save}
      </Button>
    </form>
  );
}
