"use server";

import { redirect } from "next/navigation";
import { z } from "zod";
import { hitRateLimit } from "@/lib/security/rate-limit";
import { createSessionClient } from "@/lib/supabase/server";
import { siteUrl } from "@/lib/seo";

export type AuthState = { error?: "invalid" | "notStaff" | "rate" | "generic" | "short" | "mismatch" | "expired"; sent?: boolean };

/** Solo se vuelve a rutas internas del panel (evita redirecciones a otros sitios). */
function safeNext(value: FormDataEntryValue | null): string {
  const v = typeof value === "string" ? value : "";
  return v.startsWith("/panel") && !v.startsWith("//") && !v.includes("\\") ? v : "/panel";
}

const loginSchema = z.object({ email: z.email().max(200), password: z.string().min(1).max(200) });

export async function signIn(_prev: AuthState, formData: FormData): Promise<AuthState> {
  const parsed = loginSchema.safeParse({ email: String(formData.get("email") ?? "").trim().toLowerCase(), password: formData.get("password") });
  if (!parsed.success) return { error: "invalid" };
  const limit = await hitRateLimit("login", 8, 900);
  if (limit === "limited") return { error: "rate" };

  const supabase = await createSessionClient();
  const { data, error } = await supabase.auth.signInWithPassword(parsed.data);
  if (error || !data.user) return { error: "invalid" };

  // Tener cuenta no basta: debe ser del equipo y estar activo
  const { data: staff } = await supabase.from("staff").select("active").eq("user_id", data.user.id).maybeSingle();
  if (!staff?.active) {
    await supabase.auth.signOut();
    return { error: "notStaff" };
  }
  redirect(safeNext(formData.get("volver")));
}

export async function signOut() {
  const supabase = await createSessionClient();
  await supabase.auth.signOut();
  redirect("/panel/entrar");
}

export async function requestReset(_prev: AuthState, formData: FormData): Promise<AuthState> {
  const email = z.email().max(200).safeParse(String(formData.get("email") ?? "").trim().toLowerCase());
  if (!email.success) return { sent: true }; // misma respuesta siempre: no revela qué correos existen
  if ((await hitRateLimit("reset", 3, 3600)) === "limited") return { error: "rate" };
  const supabase = await createSessionClient();
  await supabase.auth.resetPasswordForEmail(email.data, {
    redirectTo: `${siteUrl()}/panel/auth/confirmar?siguiente=/panel/auth/nueva-clave`,
  });
  return { sent: true };
}

export async function setNewPassword(_prev: AuthState, formData: FormData): Promise<AuthState> {
  const password = String(formData.get("password") ?? "");
  if (password.length < 12) return { error: "short" };
  if (password !== String(formData.get("confirm") ?? "")) return { error: "mismatch" };
  const supabase = await createSessionClient();
  const { data } = await supabase.auth.getClaims();
  if (!data?.claims) return { error: "expired" };
  const { error } = await supabase.auth.updateUser({ password });
  if (error) return { error: "generic" };
  redirect("/panel");
}
