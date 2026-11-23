/**
 * Crea el PRIMER usuario del panel (rol dueño). No hay registro público:
 * este script es la única puerta de entrada inicial.
 *
 *   1. En .env.local completa ADMIN_EMAIL y ADMIN_PASSWORD (mín. 12 caracteres)
 *   2. npm run seed:admin
 *   3. Borra ADMIN_PASSWORD de .env.local (ya no hace falta)
 *
 * Si el usuario ya existe, solo se asegura de que tenga el rol de dueño.
 * Nunca imprime la contraseña.
 */
import { createClient } from "@supabase/supabase-js";
import { loadEnv } from "./env";

loadEnv();
const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const secret = process.env.SUPABASE_SECRET_KEY;
const email = process.env.ADMIN_EMAIL?.trim().toLowerCase();
const password = process.env.ADMIN_PASSWORD;
const fullName = process.env.ADMIN_NAME?.trim() || "Dueño de la clínica";

function fail(msg: string): never {
  console.error(`✗ ${msg}`);
  process.exit(1);
}

if (!url || !secret) fail("Faltan NEXT_PUBLIC_SUPABASE_URL o SUPABASE_SECRET_KEY en .env.local.");
if (!email || !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) fail("Escribe un correo válido en ADMIN_EMAIL dentro de .env.local.");

const db = createClient(url, secret, { auth: { persistSession: false, autoRefreshToken: false } });

async function findUserByEmail(target: string) {
  for (let page = 1; page < 50; page++) {
    const { data, error } = await db.auth.admin.listUsers({ page, perPage: 200 });
    if (error) fail(`No se pudo consultar usuarios: ${error.message}`);
    const found = data.users.find((u) => u.email?.toLowerCase() === target);
    if (found) return found;
    if (data.users.length < 200) return null;
  }
  return null;
}

async function main() {
  let user = await findUserByEmail(email!);

  if (!user) {
    if (!password || password.length < 12) {
      fail("Escribe en ADMIN_PASSWORD una contraseña de al menos 12 caracteres dentro de .env.local.");
    }
    const { data, error } = await db.auth.admin.createUser({
      email: email!,
      password,
      email_confirm: true, // sin correo de confirmación: lo crea la propia clínica
      user_metadata: { full_name: fullName },
    });
    if (error || !data.user) fail(`No se pudo crear el usuario: ${error?.message ?? "error desconocido"}`);
    user = data.user;
    console.log(`✓ Usuario creado: ${email}`);
  } else {
    console.log(`• El usuario ${email} ya existía.`);
  }

  const { error: staffError } = await db
    .from("staff")
    .upsert({ user_id: user.id, full_name: fullName, email: email!, role: "owner", active: true }, { onConflict: "user_id" });
  if (staffError) fail(`No se pudo asignar el rol: ${staffError.message}`);

  console.log("✓ Rol: dueño (acceso completo al panel).");
  console.log("→ Ya puedes borrar ADMIN_PASSWORD de .env.local.");
}

main().catch((err) => fail(err.message));
