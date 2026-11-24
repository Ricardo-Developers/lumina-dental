# Lumina Dental

Sitio web premium de una clínica dental en Lima (marca de ejemplo), con reservas en línea, panel administrativo y asistente de IA.
El avance está en `PLAN.md`, las decisiones en `DECISIONES.md` y el diseño en `DESIGN.md`. Léelos al empezar una sesión nueva.
Es un **modelo de prueba** (la clínica no existe y no se publica): para crear el sitio de otro negocio a partir de este, seguir `REUTILIZAR.md`. Lo que falta para ofrecerlo a un cliente real está en `OFRECER.md`.

**Ubicación:** `~/Developer/lumina-dental`. No mover a Escritorio ni Documentos: se sincronizan con iCloud y el disco está casi lleno, lo que vacía `node_modules` y cuelga las herramientas.

@AGENTS.md

## Quién es el dueño del proyecto
- Es principiante y no programa. Háblale en español, con palabras simples. Explica cada término técnico en una línea.
- Un paso a la vez: di qué vas a hacer, hazlo y confirma que salió bien.
- Haz todo lo técnico. Pídele solo lo que únicamente esa persona puede hacer (crear cuentas, iniciar sesión, pegar claves), con la dirección exacta, el botón y dónde pegar.
- No pidas permiso para avanzar entre fases. Sí pregunta antes de borrar algo o de publicar en internet (GitHub, Vercel).

## Stack
- **Next.js 16.4.6** (App Router, `src/`), React 19, TypeScript estricto.
  Esta versión cambia cosas: antes de usar una API, lee la guía en `node_modules/next/dist/docs/`.
  `cacheComponents` está activado en `next.config.ts`.
- **Tailwind CSS 4** + **shadcn/ui**, restilizado con tokens propios (variables CSS).
- **Supabase** (plan gratis): Postgres, Auth, Storage y Realtime. RLS en todas las tablas.
- **Zod** para validar todos los datos que llegan al servidor.
- **OpenRouter** solo con modelos gratuitos, llamados desde el servidor.
- Se publica en **Vercel**. Nada de servicios de pago ni que pidan tarjeta.

## Datos fijos
- Zona horaria de la clínica: `America/Lima` (se guarda en la base y se edita en el panel).
- Moneda USD. Idioma español latinoamericano, tono cálido y confiable.

## Comandos
| Comando | Para qué |
|---|---|
| `npm run dev` | Abre el sitio en http://localhost:3700 (y desde el celular en el mismo wifi: http://<dirección de la Mac>:3700) |
| `npm run build` | Compila para producción |
| `npm run start` | Sirve la versión compilada en el puerto 3700 |
| `npm run lint` | Revisa el estilo del código |
| `npm run typecheck` | Revisa los tipos de TypeScript |
| `npm test` | Pruebas: motor de reservas + base de datos real (usa `.env.local`) |
| `npm run db:build` | Regenera `supabase/seed.sql` y `supabase/setup.sql` desde migraciones y `src/seed/` |
| `npm run db:seed` | Carga los datos de ejemplo en Supabase (solo si la base está vacía) |
| `npm run seed:admin` | Crea el primer usuario del panel (dueño) desde ADMIN_EMAIL/ADMIN_PASSWORD |
| `npm run build:hero` | Prepara los fotogramas de la portada (desde `assets-source/video` con ffmpeg o desde `assets-source/hero-frames`) |
| `npm run build:images` | Optimiza las fotos de `assets-source/` hacia `public/media/` |
| `npm run build:favicon` | Regenera `src/app/favicon.ico` (16, 32 y 48 px) con el símbolo de la marca |
| `npm run ai:models` | Actualiza la lista de modelos gratuitos de OpenRouter en `src/config/ai-models.ts` (no necesita clave) |
| http://localhost:3700/sistema | Muestrario del sistema de diseño (solo en desarrollo) |


## Carpetas
- `src/fonts/` fuentes alojadas · `src/config/fonts.ts` familias disponibles
- `src/app/` páginas y rutas · `src/components/` componentes · `src/lib/` lógica (reservas, supabase, contenido)
- `supabase/` migraciones y `setup.sql` · `scripts/` utilidades · `tests/` pruebas
- `assets-source/` materiales originales del cliente. **No va al repositorio.** Los optimizados van a `public/`.
- Páginas interiores: textos en `pages` (tipos en `src/lib/content/page-types.ts`, semilla en `src/seed/site-pages.ts`), lectura con `getSitePage(clave)` en `src/lib/content/pages.ts`. Piezas comunes en `src/components/page/` (cabecera, ruta, texto Markdown, preguntas, persona, JSON-LD).
- Reservas: asistente en `src/components/booking/`, acciones en `src/app/(reserva)/reservar/actions.ts` y `cita/actions.ts`, catálogo en `src/lib/booking/catalog.ts`, horas libres con `getAvailability` (`next-slot.ts`). Pruebas a mano con teléfonos `+51 900 000 101…104` (`npm test` los borra).
- Asistente: lógica en `src/lib/assistant/` (reglas, revisión de la IA, conexión con OpenRouter, `respond`), ruta `src/app/api/chat/route.ts`, burbuja en `src/components/assistant/`, configuración en `assistant_settings` y textos en la página "asistente". Sin clave de OpenRouter responde solo con reglas.
- Metadatos: `pageMetadata` / `openGraphFor` en `src/lib/seo.ts` (cada página arma su tarjeta completa). Imagen al compartir: `src/app/og/route.tsx`.

## Reglas de oro
- **Ningún texto, precio, horario, contacto, color ni nombre va escrito en los componentes.** Todo sale de la base de datos y se edita en el panel. Un cambio guardado se ve en la web en segundos.
- Fechas en UTC en la base; calendario calculado en la zona horaria de la clínica, nunca la del servidor.
- Sin dobles reservas: restricción de exclusión en Postgres + función transaccional.
- La web pública nunca lee `appointments` ni `patients`. La disponibilidad solo devuelve franjas libres.
- Cada acción del servidor valida sesión, rol y datos con Zod. La clave de servicio nunca llega al navegador.
- Límite de intentos por IP en reservas, contacto y chat. Cabeceras de seguridad.
- Claves solo en `.env.local` (está en `.gitignore`). Nunca en el chat ni en el código.
- Prohibido: lorem ipsum, TODO, botones que no hacen nada, pantallas sin estados de carga, vacío o error.
- Interfaz en español; código en inglés.

## Diseño
- Skills (instaladas en `~/.claude/skills`): impeccable, ui-ux-pro-max, design-taste-frontend, high-end-visual-design, emil-design-eng, animate, review-animations, break-ui, mobile-native.
- Orden: dirección (design-taste-frontend + ui-ux-pro-max) → construir (impeccable) → revisar (impeccable critique/audit/polish) → animar (animate + review-animations) → antes de entregar (break-ui, mobile-native).
- Premium, cálida y tecnológica, editorial, con aire y fotografía grande. Un color de marca, un acento, neutros tintados, contraste AA.
- Evitar: azul de hospital, degradados morado-azul, la misma tarjeta repetida, iconos en cuadritos, emojis como iconos, sombras pesadas, Inter/Roboto protagonistas, frases vacías.
- Movimiento corto, sin rebotes, respetando `prefers-reduced-motion`.
- Sin rayas largas (—) en los textos.

## Base de datos
- Proyecto Supabase `lumina-dental` (ref `njmolsoodlhiuacuegjo`, us-east-1). Cambios de esquema: nueva migración numerada en `supabase/migrations/`, aplicarla (MCP de Supabase) y `npm run db:build`.
- Clientes: `src/lib/supabase/public.ts` (clave pública, sin sesión, cacheable) y `admin.ts` (clave secreta, solo servidor).
- Funciones de reserva (solo servidor): `book_appointment`, `get_busy_intervals`, `get_appointment_by_token`, `cancel_appointment_by_token`, `reschedule_appointment_by_token`, `hit_rate_limit`. Errores como `LUMINA:<código>`.
- Ayudantes de RLS en el esquema `private` (no expuesto por la API).
- El proyecto es nuevo y no concede permisos por defecto: cada tabla nueva necesita su `grant` explícito (ver `0004_grants.sql`).

## Trucos del entorno
- Si un cambio en `globals.css` no aparece en el navegador, reinicia el servidor de desarrollo: el compilador de Tailwind a veces se queda con una copia vieja.
- La vista previa del navegador integrado usa `.claude/launch.json` con `--prefix ~/Developer/lumina-dental`.
- Un texto de la semilla cambiado DESPUÉS de cargar la base no aparece solo: la base manda. Actualízalo también en la base (SQL) o desde el panel.
- El contenido de las páginas pasa por `withDefaults` (semilla como respaldo): un dato ausente o de una versión anterior nunca rompe la página.
- Contenido en caché (`use cache` + `cacheTag`): un cambio hecho directo en la base no aparece hasta revalidar la etiqueta o reiniciar el servidor. El panel invalidará `site` / `page:<slug>` / `availability` al guardar.
- Contenido: los componentes reciben todo por props desde `getSiteShell()` (`src/lib/content/site.ts`). Para un texto nuevo, agrégalo a los tipos y a la semilla, nunca al JSX.

## Verificar de verdad
Compilar no es verificar. Abre el sitio, recorre los flujos y míralo en teléfono, tablet y computadora antes de dar algo por terminado.

## Commits
Antes de cada commit: `npm run typecheck`, `npm run lint` y `npm run build` deben terminar con código 0 (revisar el código de salida, no solo la salida filtrada).
Uno al cerrar cada fase. No subir a GitHub ni publicar sin preguntar.
