# Cómo reutilizar este proyecto para otro negocio

Lumina Dental es un **modelo de prueba**: un sitio completo (web, reservas, panel y asistente) para usar como base en sitios de otros negocios. Esta guía dice qué copiar, qué cambiar y en qué orden.

> **La forma más fácil:** abre una sesión nueva de Claude Code en la carpeta copiada y escribe:
> *"Quiero crear el sitio de [negocio] usando este proyecto como base. Sigue REUTILIZAR.md."*
> Claude hace la parte técnica; tú solo creas cuentas, pegas claves y apruebas el diseño.

---

## 1. Para qué negocios sirve

Sirve tal cual para cualquier negocio que **atiende con cita**:

| Rubro | Ejemplos |
|---|---|
| Salud | consultorios, fisioterapia, psicología, nutrición, veterinarias, ópticas |
| Belleza y bienestar | peluquerías, barberías, spas, estética, uñas, masajes |
| Servicios | estudios de abogados o contadores, asesorías, clases particulares, talleres |

Para negocios **sin citas** (una tienda, un restaurante, una empresa que solo muestra información) también sirve, pero conviene apagar la reserva en línea y dejar solo la web, el panel y el asistente.

### Lo que se reutiliza sin tocar

- **Motor de reservas:** varias sedes y profesionales, horarios, vacaciones y feriados, sin dobles reservas, enlace para cambiar o cancelar, archivo para el calendario.
- **Panel:** citas (día, semana, mes, lista, arrastrar), clientes, profesionales, servicios, sedes, textos de cada página, colores, logo, blog, imágenes, mensajes, usuarios con roles y registro de actividad.
- **Asistente:** reglas con los datos del negocio, IA gratuita de OpenRouter con respaldo y revisión de lo que escribe.
- **Calidad:** seguridad (permisos por rol, límites de intentos), velocidad, accesibilidad, buen comportamiento en teléfono, buscadores (SEO).

---

## 2. Lo que necesitas pedirle al cliente

Antes de empezar, junta esto. Lo que falte se completa con contenido de ejemplo y se anota para reemplazarlo.

- [ ] Nombre del negocio, eslogan y una descripción de 2 líneas
- [ ] Logo (ideal en SVG o PNG con fondo transparente) y colores de marca, si los tiene
- [ ] Servicios: nombre, descripción corta, duración y precio "desde" (o "a evaluar")
- [ ] Profesionales: nombre, especialidad, foto y una presentación breve
- [ ] Sedes: dirección, referencia, teléfono, horario por día y ubicación en el mapa
- [ ] Contacto: teléfono, WhatsApp, correo y redes sociales
- [ ] Fotos del local y del equipo (y un video corto, si quiere la portada en movimiento)
- [ ] Historia del negocio, preguntas frecuentes, formas de pago y convenios
- [ ] País, ciudad, moneda y zona horaria
- [ ] Textos legales (privacidad y términos), revisados por un abogado de su país

---

## 3. Paso a paso

### Paso 1 · Copiar el proyecto

Una carpeta nueva por cliente, **siempre en `~/Developer`** (no en el Escritorio ni en Documentos, porque iCloud vacía los archivos).

```bash
rsync -a --exclude node_modules --exclude .next --exclude .git --exclude .env.local --exclude assets-source ~/Developer/lumina-dental/ ~/Developer/nombre-del-cliente/
```

Luego, dentro de la carpeta nueva:

1. `git init` para empezar un historial limpio, y `npm install` para descargar las piezas del proyecto.
2. Cambiar el nombre en `package.json` (`"name"`).
3. En `.claude/launch.json`, cambiar el nombre, la carpeta y el **puerto** (por ejemplo 3710), así puedes tener dos sitios abiertos a la vez.
4. Rehacer `CLAUDE.md` (nombre, descripción y datos fijos del negocio), `PLAN.md` y `DECISIONES.md` (en blanco), y `DESIGN.md` (lo define el paso 3).

### Paso 2 · Base de datos nueva

Cada cliente tiene **su propio proyecto de Supabase**. Nunca compartas la base entre negocios.

1. **El cliente** (o tú, con una cuenta a nombre del cliente) crea una cuenta gratuita en supabase.com y un proyecto nuevo. Región sugerida: `us-east-1`, la misma de Vercel.
2. Copiar `.env.example` como `.env.local` y pegar ahí las claves de Supabase (Project Settings > API Keys). Nunca en el chat.
3. Crear las tablas: pegar todo `supabase/setup.sql` en Supabase > SQL Editor > New query > Run. También lo puede hacer Claude con el conector de Supabase.
4. Completar `ADMIN_NAME`, `ADMIN_EMAIL` y `ADMIN_PASSWORD` en `.env.local` y ejecutar `npm run seed:admin` para crear la cuenta del dueño en el panel.
5. Si quiere asistente con IA: el cliente crea su cuenta en openrouter.ai y pega su clave en `OPENROUTER_API_KEY`.

> **Límite del plan gratis de Supabase:** pocos proyectos activos por cuenta (unos 2) y pausa los que no se usan por una semana. Por eso conviene que cada cliente tenga **su propia cuenta**. Confirma los límites vigentes en supabase.com/pricing.

### Paso 3 · Identidad visual

El diseño de Lumina (verde botella, dorado, serifa editorial) es **solo de Lumina**. Cada marca necesita su propia dirección, para que no todos los sitios se vean iguales.

1. **Dirección:** usar las skills `design-taste-frontend` y `ui-ux-pro-max`, con la marca del cliente mandando sobre las skills. El resultado se escribe en un `DESIGN.md` nuevo.
2. **Colores:** tokens en `src/app/globals.css` (sección `:root`) y valores por defecto en `src/lib/content/theme.ts`. El color de marca y el acento después se ajustan desde el panel (Datos y apariencia), con revisión de contraste.
3. **Tipografías:** archivos en `src/fonts/` y familias en `src/config/fonts.ts`. Máximo dos familias. Usar solo letras con licencia comercial gratuita (Fontshare o Google Fonts).
4. **Logo:** subirlo desde el panel. Para el símbolo dibujado, reemplazar `src/components/site/logo-mark.tsx` (hoy es el sol y la sonrisa de Lumina) y después ejecutar `npm run build:favicon` para el ícono de la pestaña.
5. **Imagen al compartir en redes:** reemplazar `src/assets/og-photo.jpg`.
6. **Composición de Inicio:** las secciones viven en `src/components/home/`. Ajustarlas a lo que el negocio necesita demostrar (cada sección, una idea).

### Paso 4 · Contenido

Hay dos caminos. Conviene el primero, porque deja el proyecto listo para la próxima copia:

- **Antes de crear la base:** escribir el contenido del cliente en la semilla (`src/seed/`) y ejecutar `npm run db:build`. Así `setup.sql` ya sale con sus datos.

| Archivo | Contiene |
|---|---|
| `site.ts` | nombre, contacto, menú, pie, sedes, categorías y servicios |
| `team.ts` | profesionales, sus servicios y horarios |
| `pages.ts` | textos de Inicio |
| `site-pages.ts` | textos de todas las demás páginas, de la reserva y del asistente |
| `service-details.ts` | detalle de cada servicio (para quién es, qué incluye, pasos) |
| `content.ts` | preguntas frecuentes y testimonios |
| `posts.ts` | artículos del blog |

- **Después de crear la base:** cargar todo desde el panel. Lo que se guarda en el panel manda sobre la semilla.

Fotos y video:

- **Fotos:** ponerlas en `assets-source/` y ejecutar `npm run build:images`. Las optimiza hacia `public/media/`. También se pueden subir desde el panel (Sitio web > Imágenes).
- **Portada en video:** el video en `assets-source/video/` y `npm run build:hero`, que lo convierte en fotogramas. Sin video, la portada puede ser una foto fija.
- **Testimonios:** solo reales y con permiso. Nunca inventar reseñas, cifras ni casos "antes y después".

### Paso 5 · Adaptar al rubro

Esto es lo que hoy es propio de una clínica dental en Perú y hay que revisar en cada negocio nuevo:

| Qué | Dónde | Qué hacer |
|---|---|---|
| Palabras del panel ("Pacientes", "Especialistas", "Tratamientos", "Clínica") | `src/lib/panel/strings.ts` | Cambiarlas por las del rubro: "Clientes", "Estilistas", "Servicios", "Local" |
| Instrucciones de la IA ("clínica dental en Lima") | `src/lib/assistant/prompt.ts` | Rubro, ciudad y temas de los que puede hablar |
| Reglas del asistente: urgencias dentales, palabras como "conducto" o "brackets" | `src/lib/assistant/rules.ts` (`SYNONYMS`, `GENERIC` y las expresiones de urgencia) | Sinónimos del rubro; quitar urgencias si no es de salud |
| Pruebas del asistente | `tests/unit/assistant.test.ts` | Preguntas reales del rubro nuevo |
| Página de Urgencias y número de emergencias (106, SAMU Perú) | `src/app/(site)/urgencias/` y la semilla del asistente | Quitarla o adaptarla (en salud, poner el número de emergencias del país) |
| Aviso médico | página legal `aviso-medico` | Solo para rubros de salud |
| Textos legales (Ley 29733, Perú) | páginas `privacidad` y `terminos` | La ley del país del cliente, revisada por un abogado |
| Teléfonos (Perú, +51) | `src/lib/booking/phone.ts` y la función `normalize_phone` de la base | La regla del país del cliente |
| Idioma y país (`es-PE`) | `src/app/layout.tsx`, `src/app/global-error.tsx` y `config-ui.tsx` | Por ejemplo `es-MX` o `es-CO` |
| Zona horaria y moneda | Datos y apariencia y reglas de reserva (panel); `src/lib/booking/next-slot.ts` usa Lima solo como rango amplio | Ajustar en el panel; revisar ese archivo si el país está lejos de Perú |
| Código de cita `LUM-XXXXXX` | `src/lib/booking/appointment.ts` y `supabase/migrations/0002_booking.sql` | Prefijo del cliente (3 letras), en ambos archivos a la vez |

**Lo que puede quedarse igual:** los nombres internos del código, como la tabla `dentists` o los errores `LUMINA:`. El visitante y el dueño nunca los ven, y cambiarlos implica rehacer migraciones sin ningún beneficio visible.

### Paso 6 · Verificar

1. `npm run typecheck`, `npm run lint`, `npm run build` y `npm test` terminan sin errores. Las pruebas de la base usan los servicios y sedes de ejemplo: si cambian, ajustar `tests/db/` y `tests/unit/`.
2. Recorrer el sitio en teléfono, tablet y computadora (desde el celular: `http://<dirección de la Mac>:<puerto>`).
3. Probar de punta a punta: reservar, ver la cita en el panel, cambiar un texto desde el panel y verlo en la web, preguntar al asistente.
4. Medir con Lighthouse: velocidad 85 o más; accesibilidad, buenas prácticas y SEO 90 o más.

### Paso 7 · Publicar (solo cuando el cliente lo apruebe)

Pendiente de documentar en `DEPLOY.md` (fase 9 de Lumina, en pausa): GitHub, Vercel con las claves del cliente, la dirección del sitio en Supabase (Auth > URL Configuration) para los correos de contraseña e invitaciones, y su propio dominio.

---

## 4. Qué hace más rápida la próxima copia

Ideas para convertir este modelo en una plantilla de verdad, cuando lo necesites:

- **Un solo archivo de "rubro"** con el vocabulario del panel, el país, el prefijo de las citas y los sinónimos del asistente. Así cambiar de negocio es editar un archivo, no seis.
- **Semilla neutra:** contenido de ejemplo genérico ("Servicio de ejemplo") en lugar de dental, para no arrastrar textos de Lumina por error.
- **Interruptores en el panel** para apagar la reserva en línea o la página de urgencias en negocios que no las usan.
