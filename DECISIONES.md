# Decisiones

Una línea por decisión: qué se decidió y por qué.

- 2026-11-23 · Construir desde cero en esta carpeta y usar `../clinica-dental` solo como fuente de fotos y fotogramas: así se aprende el proceso completo y el original queda intacto.
- 2026-11-23 · Clínica en Lima, zona horaria `America/Lima` (UTC−5, sin horario de verano): todas las horas del calendario se calculan ahí.
- 2026-11-23 · No reinstalar las skills de diseño: el paquete de la comunidad ya está en `~/.claude/skills` y Claude lo carga en todos los proyectos.
- 2026-11-23 · Next.js 16.4.6 (última estable) con App Router, `src/` y Turbopack: es lo que pide Vercel por defecto y la versión con soporte actual.
- 2026-11-23 · El proyecto se generó con nombre `lumina-dental` y luego se copió aquí, porque npm no acepta espacios ni mayúsculas en el nombre ("Clinica Dental").
- 2026-11-23 · TypeScript con `noUncheckedIndexedAccess`: obliga a revisar si un dato de una lista existe, lo que evita errores silenciosos en el motor de reservas.
- 2026-11-23 · Puerto 3700 para desarrollo: el proyecto de referencia usa el 3800 y así pueden abrirse los dos a la vez.
- 2026-11-23 · `.env.local` con casillas vacías y `.env.example` como plantilla sin valores: el primero nunca se sube; el segundo documenta qué claves hacen falta.
- 2026-11-23 · Los fotogramas de portada ya vienen extraídos del video original (134 para computadora y 90 para teléfono). Se usarán como fuente y el script de extracción quedará listo por si se cambia el video.
- 2026-11-23 · Supabase en `us-east-1` (Virginia): es la región por defecto de las funciones de Vercel, así servidor y base de datos quedan cerca.
- 2026-11-23 · Claves nuevas de Supabase (`sb_publishable_…` y `sb_secret_…`) en vez de `anon`/`service_role`: Supabase las recomienda y se pueden rotar por separado. Variables: `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` y `SUPABASE_SECRET_KEY`.
