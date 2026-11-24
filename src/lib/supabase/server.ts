import "server-only";
import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";

/**
 * Cliente con la SESIÓN de quien usa el panel (cookies). Respeta las reglas
 * de la base (RLS): cada rol solo ve y cambia lo que le corresponde.
 */
export async function createSessionClient() {
  const store = await cookies();
  return createServerClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!, {
    cookies: {
      getAll: () => store.getAll(),
      setAll: (list) => {
        try {
          for (const { name, value, options } of list) store.set(name, value, options);
        } catch {
          // Desde un componente de servidor no se pueden escribir cookies: lo hace el proxy
        }
      },
    },
  });
}
