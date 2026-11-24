import { NextResponse, type NextRequest } from "next/server";
import { createSessionClient } from "@/lib/supabase/server";

/** Enlace del correo de recuperación: cambia el código por una sesión y sigue a "Nueva contraseña". */
export async function GET(request: NextRequest) {
  const code = request.nextUrl.searchParams.get("code");
  const next = request.nextUrl.searchParams.get("siguiente") ?? "/panel";
  const safe = next.startsWith("/panel") && !next.startsWith("//") ? next : "/panel";
  if (code) {
    const supabase = await createSessionClient();
    const { error } = await supabase.auth.exchangeCodeForSession(code);
    if (!error) return NextResponse.redirect(new URL(safe, request.url));
  }
  return NextResponse.redirect(new URL("/panel/recuperar?vencido=1", request.url));
}
