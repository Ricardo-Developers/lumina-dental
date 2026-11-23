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
- 2026-11-23 · Proyecto movido a `~/Developer/lumina-dental`: el Escritorio y Documentos se sincronizan con iCloud y, con el disco al 99 %, iCloud vaciaba `node_modules` y las herramientas se colgaban. El respaldo será git/GitHub.
- 2026-11-23 · Dirección visual "The place carries it" (design-taste-frontend, semilla 1547439139): el video del consultorio es el argumento; detalle en `DESIGN.md`.
- 2026-11-23 · Paleta verde botella `#133621` + dorado `#E9C85A` sobre fondo claro "esmalte" `#F3F4EF` (no toda la página en verde): la marca es luz y el video es luminoso. 22 pares de color medidos, todos AA.
- 2026-11-23 · Se descarta la paleta azul y las fuentes redondeadas que propuso ui-ux-pro-max: contradicen el brief ("nada de azul hospital"); se adoptan sus reglas de accesibilidad.
- 2026-11-23 · Clash Grotesk (titulares) + Satoshi (texto y panel), alojadas en el proyecto con `next/font/local`: sin peticiones externas, sin saltos de diseño; Satoshi da mejor lectura a tamaños pequeños.
- 2026-11-23 · shadcn/ui sobre Radix (preset Nova, iconos Lucide): la base más probada en accesibilidad de teclado y lectores de pantalla, clave para el calendario de reservas.
- 2026-11-23 · Botones en forma de píldora, 48 px de alto (mínimo 44 px táctil); fotos con esquinas rectas; paneles con 6 px de radio.
- 2026-11-23 · Muestrario interno en `/sistema` (solo en desarrollo, 404 en producción) para revisar tokens y componentes en el navegador.
- 2026-11-23 · Las imágenes "antes y después" de `media/cases` no se usan: son retoques de una sola foto, no casos reales; mostrarlas sería publicidad engañosa. Los casos reales se subirán desde el panel con consentimiento.
- 2026-11-23 · Fotos optimizadas con `scripts/build-images.mjs` (sharp, WebP q78, lado mayor 2400/1600 px, sin metadatos) + `src/config/media-manifest.json` con medidas y miniatura borrosa para reservar espacio y evitar saltos.
- 2026-11-23 · Contenido por una sola puerta: `getSiteShell()` con `"use cache"` + `cacheTag("site")`. Hoy lee la semilla; en la fase 2 leerá Supabase sin cambiar los componentes. El panel invalidará la etiqueta al guardar para ver el cambio en segundos.
- 2026-11-23 · Hasta los textos de botones y avisos de accesibilidad son contenido (`settings.labels`), editables desde el panel.
- 2026-11-23 · "Abierto ahora" se calcula en el navegador del visitante (con la zona horaria de la clínica), no en el servidor: así la página puede servirse pre-generada desde caché sin mostrar un estado viejo.
- 2026-11-23 · Rangos escritos con "a" ("lun a vie", "09:00 a 13:00") en lugar de guiones: el guion de rango se ve como raya larga en estas fuentes.
- 2026-11-23 · El nombre del pie se dimensiona por número de letras (`--chars`), para que cualquier nombre editado llene el ancho sin desbordar.
- 2026-11-23 · Panel lateral sin desenfoque de fondo (regla "sin vidrio"); sombra solo en lo que flota (menú desplegable, panel lateral, barra móvil).
- 2026-11-23 · Motor de disponibilidad en TypeScript (función pura y probada) + garantía en Postgres (restricción de exclusión y validación en `book_appointment`): lo fácil de probar en código, lo imposible de romper en la base.
- 2026-11-23 · La web pública nunca toca citas ni pacientes: sin permisos de tabla para `anon` y funciones de reserva solo para el servidor. Las horas ocupadas salen de `get_busy_intervals`, sin datos de pacientes.
- 2026-11-23 · Enlace de gestión: el paciente recibe un token aleatorio; la base guarda solo su hash SHA-256.
- 2026-11-23 · "Hasta N días de anticipación" = hasta el final del día N en hora local (motor y base con la misma regla, `booking_horizon`).
- 2026-11-23 · Reservar desde la web nunca sobrescribe datos de un paciente existente (se reutiliza por teléfono): nadie puede renombrar a otro sabiendo su número.
- 2026-11-23 · Ayudantes de RLS movidos al esquema `private` (aviso del asesor de seguridad de Supabase).
- 2026-11-23 · Semilla con una sola fuente (`src/seed/*.ts`): genera `seed.sql`/`setup.sql` y también se carga por API (`npm run db:seed`). Solo actúa con la base vacía.
- 2026-11-23 · En .env.local los valores con # o & van entre comillas dobles: sin comillas, # se interpreta como comentario y corta el valor (pasó con ADMIN_PASSWORD).
