/**
 * Cuentas de PRUEBA del panel, una por rol, para revisar permisos.
 *
 *   npx tsx scripts/test-users.ts crear    → crea las 4 cuentas y guarda sus contraseñas en .env.local
 *   npx tsx scripts/test-users.ts borrar   → borra las cuentas y quita sus contraseñas de .env.local
 *
 * Correos en lumina-dental.example (dominio reservado: nunca recibe correo).
 * Las contraseñas nunca se imprimen.
 */
import { randomBytes } from "node:crypto";
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { createClient } from "@supabase/supabase-js";
import { loadEnv } from "./env";

loadEnv();
const db = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.SUPABASE_SECRET_KEY!, { auth: { persistSession: false, autoRefreshToken: false } });
const ENV = path.resolve(import.meta.dirname, "..", ".env.local");

const USERS = [
  { key: "OWNER", email: "prueba-dueno@lumina-dental.example", name: "Prueba Dueño", role: "owner", dentist: null },
  { key: "ADMIN", email: "prueba-admin@lumina-dental.example", name: "Prueba Administración", role: "admin", dentist: null },
  { key: "RECEPTION", email: "prueba-recepcion@lumina-dental.example", name: "Prueba Recepción", role: "reception", dentist: null },
  { key: "DENTIST", email: "prueba-dentista@lumina-dental.example", name: "Prueba Dentista", role: "dentist", dentist: "camila-figueroa" },
] as const;

function setEnv(updates: Record<string, string | null>) {
  const lines = existsSync(ENV) ? readFileSync(ENV, "utf8").split("\n") : [];
  const kept = lines.filter((l) => !Object.keys(updates).some((k) => l.startsWith(`${k}=`)));
  const added = Object.entries(updates).flatMap(([k, v]) => (v === null ? [] : [`${k}="${v}"`]));
  writeFileSync(ENV, [...kept.filter((l, i) => l !== "" || i < kept.length - 1), ...added, ""].join("\n"));
}

async function findUser(email: string) {
  const { data } = await db.auth.admin.listUsers({ page: 1, perPage: 1000 });
  return data?.users.find((u) => u.email === email) ?? null;
}

async function crear() {
  const updates: Record<string, string> = {};
  for (const u of USERS) {
    const password = randomBytes(18).toString("base64url");
    let user = await findUser(u.email);
    if (user) {
      await db.auth.admin.updateUserById(user.id, { password });
    } else {
      const { data, error } = await db.auth.admin.createUser({ email: u.email, password, email_confirm: true, user_metadata: { full_name: u.name } });
      if (error) throw new Error(`${u.email}: ${error.message}`);
      user = data.user;
    }
    const dentistId = u.dentist ? (await db.from("dentists").select("id").eq("slug", u.dentist).single()).data?.id ?? null : null;
    const { error } = await db.from("staff").upsert({ user_id: user!.id, full_name: u.name, email: u.email, role: u.role, dentist_id: dentistId, active: true });
    if (error) throw new Error(`staff ${u.email}: ${error.message}`);
    updates[`TEST_${u.key}_EMAIL`] = u.email;
    updates[`TEST_${u.key}_PASSWORD`] = password;
  }
  setEnv(updates);
  console.log(`✓ ${USERS.length} cuentas de prueba listas. Contraseñas guardadas en .env.local (TEST_*_PASSWORD).`);
}

async function borrar() {
  for (const u of USERS) {
    const user = await findUser(u.email);
    if (user) await db.auth.admin.deleteUser(user.id); // staff se borra en cascada
  }
  setEnv(Object.fromEntries(USERS.flatMap((u) => [[`TEST_${u.key}_EMAIL`, null], [`TEST_${u.key}_PASSWORD`, null]])));
  console.log("✓ Cuentas de prueba borradas y contraseñas quitadas de .env.local.");
}

const cmd = process.argv[2];
(cmd === "crear" ? crear() : cmd === "borrar" ? borrar() : Promise.reject(new Error("Usa: crear | borrar"))).catch((e) => {
  console.error("✗", e.message);
  process.exit(1);
});
