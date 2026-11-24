import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";

/** Páginas del panel que se abren sin sesión. */
const PUBLIC_PANEL = ["/panel/entrar", "/panel/recuperar", "/panel/auth"];

/**
 * Antes de cada página del panel: renueva la sesión (cookies) y, si no hay
 * sesión, lleva a "Entrar". El rol se comprueba después, en el servidor.
 */
export async function proxy(request: NextRequest) {
  let response = NextResponse.next({ request });
  const supabase = createServerClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!, {
    cookies: {
      getAll: () => request.cookies.getAll(),
      setAll: (list) => {
        for (const { name, value } of list) request.cookies.set(name, value);
        response = NextResponse.next({ request });
        for (const { name, value, options } of list) response.cookies.set(name, value, options);
      },
    },
  });

  const { data } = await supabase.auth.getClaims();
  const path = request.nextUrl.pathname;
  if (!data?.claims && !PUBLIC_PANEL.some((p) => path.startsWith(p))) {
    const login = new URL("/panel/entrar", request.url);
    if (path !== "/panel") login.searchParams.set("volver", path);
    return NextResponse.redirect(login);
  }
  // El panel nunca se guarda en cachés intermedias
  response.headers.set("Cache-Control", "private, no-store");
  return response;
}

export const config = { matcher: ["/panel", "/panel/:path*"] };
