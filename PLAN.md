# Plan de Lumina Dental

Sitio web premium para una clínica dental en Lima, con reservas en línea, panel administrativo y asistente de IA.
Marca las casillas al terminar cada tarea. Al cerrar una fase se hace un commit.

**Carpeta del proyecto:** `~/Developer/lumina-dental` (fuera de iCloud).

**Datos fijos:** Lumina Dental · "Odontología precisa, trato humano." · Lima, Perú · zona horaria `America/Lima` · moneda USD · español latinoamericano, tono cálido.

---

## Fase 0. Preparación
- [x] Revisar el equipo: Node 26, npm 11, Python 3.15, git y Homebrew
- [x] Confirmar ciudad (Lima) y materiales (video de portada, fotos del lugar y del equipo)
- [x] Confirmar skills de diseño (ya instaladas en `~/.claude/skills`, paquete de la comunidad)
- [x] Crear proyecto Next.js 16.4.6 + TypeScript estricto + Tailwind 4
- [x] Copiar materiales a `assets-source/` (fuera del repositorio)
- [x] `PLAN.md`, `CLAUDE.md`, `DECISIONES.md`
- [x] `.env.local` con casillas vacías y `.env.example`; ambos cubiertos por `.gitignore` (salvo el ejemplo)
- [x] Verificar que el proyecto abre en el navegador
- [x] Commit "fase 0"

## Fase 1. Diseño
- [x] Dirección visual con design-taste-frontend + ui-ux-pro-max (`DESIGN.md`)
- [x] Tokens en variables CSS: un color de marca, un acento, neutros tintados, contraste AA
- [x] Tipografía con carácter: Clash Grotesk + Satoshi en `src/fonts`
- [x] shadcn/ui (Radix) instalado; botón, menú de navegación y panel lateral restilizados (el resto se agrega al usarlo)
- [x] Muestrario `/sistema` revisado en teléfono, tablet y computadora
- [x] Capa de contenido: tipos (`src/lib/content/types.ts`), semilla (`src/seed/site.ts`), `getSiteShell()` con caché etiquetada `site`
- [x] "Abierto ahora" por sede en la zona horaria de la clínica (`src/lib/time/opening.ts`), probado con turno partido y feriados
- [x] Estructura global: cabecera, menú de servicios, aviso superior, menú móvil, pie y barra inferior móvil
- [x] Optimizar fotos de `assets-source/` hacia `public/` (`npm run build:images`) y `CREDITS.md`
- [x] Revisión con impeccable (detector limpio; arreglos de foco tapado y superficies del navegador) · commit
- Pendiente para fase 3: cabecera transparente sobre la portada y separación al hacer scroll; eslogan en 2 líneas en teléfono

## Fase 2. Datos
- [x] Proyecto gratis de Supabase `lumina-dental` creado (ref `njmolsoodlhiuacuegjo`, us-east-1, Postgres 17)
- [x] URL y clave pública en `.env.local`
- [x] Clave secreta (`SUPABASE_SECRET_KEY`) en `.env.local`, verificada contra Supabase
- [x] Migraciones (`supabase/migrations/0001…0005`): sedes, dentistas, servicios, horarios, bloqueos, feriados, pacientes, citas, contenido, equipo y roles, mensajes, actividad, límites de intentos
- [x] RLS en todas las tablas + permisos explícitos por rol; verificado: el visitante no lee citas, pacientes, equipo ni mensajes
- [x] Restricción de exclusión `appointments_no_overlap` + `book_appointment` transaccional (prueba con el siguiente dentista si hay choque)
- [x] `supabase/setup.sql` para pegar de una vez (`npm run db:build`)
- [x] Motor de disponibilidad (`src/lib/booking/availability.ts`) + carga de datos (`data.ts`)
- [x] Pruebas: 21 del motor (turnos partidos, vacaciones, feriados, colchones, reglas, 4 zonas horarias) + 5 contra la base real (reservas simultáneas, cualquier dentista, fuera de horario, enlace secreto, acceso anónimo)
- [x] Datos de ejemplo cargados (`npm run db:seed`) y la web ya lee de Supabase
- [x] Script del primer usuario (`npm run seed:admin`)
- [x] Registro público desactivado en Supabase (verificado: "Signups not allowed")
- [x] Usuario dueño creado y verificado (inicia sesión, rol owner, ve citas) · commit

## Fase 3. Portada e Inicio
- [x] Script de fotogramas (`npm run build:hero`): extrae de un video con ffmpeg o reutiliza `assets-source/hero-frames`
- [x] Portada con `<canvas>` y scroll: primer fotograma prioritario, carga progresiva por detrás, enlace para saltar la intro
- [x] Respaldo: movimiento reducido, ahorro de datos, sin JavaScript o error de carga → imagen fija y scroll normal
- [x] Cabecera transparente sobre la portada; sólida con sombra suave al bajar
- [x] "Próxima hora libre" en vivo (motor de reservas, caché de 1 minuto)
- [x] Secciones de Inicio, cada una con composición distinta, todo desde la base (`pages.inicio`)
- [x] Clip del equipo en bucle (pausa fuera de pantalla y con movimiento reducido)
- [x] Revisión en teléfono, tablet y computadora · impeccable (detector limpio) · design-taste (lint 0 fallos; inspector: solo excepciones defendidas)
- [x] Commit
- [x] Capa de animación de Inicio (skill animate): entradas escalonadas, cortina en fotos, subida del titular, respuesta al cursor
- [x] Rediseño tras revisión del cliente (títulos visibles, ancho máximo, portada luminosa con franja)
- Rediseño de Inicio según el video de referencia del cliente (6 partes):
  - [x] 1 La declaración sube como hoja sobre la portada
  - [x] 2 Servicios en mosaico
  - [x] 3 Cifras reales y equipo
  - [x] 4 Tu primera visita (pasos en acordeón y clip)
  - [x] 5 Testimonios en carrusel y formas de pago
  - [x] 6 Preguntas frecuentes, sedes, cierre y tarjeta de ayuda en el menú de servicios
- Para ENTREGA: año de fundación (2014), testimonios, convenios, teléfonos, direcciones, precios y la foto asignada a cada sede son de ejemplo; también los 3 artículos del blog, el detalle de los 12 tratamientos, la historia de Nosotros y los textos legales (revisar con abogado)
- Pendiente: que el cliente ejecute /review-animations (solo puede iniciarlo el usuario)
- [x] Prueba intermitente de reservas simultáneas: era un bloqueo mutuo real en la base; corregido con la migración 0006

## Fase 4. Resto del sitio y SEO
- [x] Servicios y detalle · Equipo y detalle · Sedes y detalle con mapa sin clave (OpenStreetMap)
- [x] Precios orientativos · Nosotros · Blog · FAQ con buscador · Urgencias · Contacto (formulario con Zod, límite de envíos y campo trampa)
- [x] Privacidad · Términos · Aviso médico (base de ejemplo: revisar con abogado)
- [x] Estado "Abierto ahora" por sede (sedes, contacto, urgencias y pie)
- [x] 404 (con 404 real), error, sitemap, robots, manifest, ícono SVG y para iPhone, imagen para compartir · cabeceras de seguridad
- [x] `favicon.ico` de la marca (16, 32 y 48 px), generado con `npm run build:favicon`
- [x] Metadatos (canónica y tarjeta por página) y datos estructurados · commit

## Fase 5. Reservas
- [x] Asistente de 5 pasos pensado para teléfono (`/reservar`, plantilla propia sin menú ni pie)
- [x] Disponibilidad por acción del servidor: solo horas libres, caché de segundos, invalidada al reservar
- [x] Conflicto: aviso, recarga de franjas y conservar lo escrito (probado con dos navegadores)
- [x] Confirmación con código, añadir al calendario (Google y .ics), compartir por WhatsApp
- [x] Gestión de cita: ver, cancelar y reprogramar con código + token (`/reservar/cita/CÓDIGO?t=…`)
- [x] Reglas: aviso mínimo, anticipación máxima, límite por teléfono, ventana de cancelación, confirmación automática (en la base)
- [x] Límite de intentos por IP · teclado y accesibilidad · commit
- Enlace de la cita: el equipo puede generar uno nuevo y enviarlo por WhatsApp desde la ficha (sin servicios de pago). Envío automático por correo: pendiente de elegir un proveedor gratuito

## Fase 6. Panel administrativo
- [x] Acceso con correo y contraseña, roles (dueño, administrador, recepción, dentista), sin registro público · recuperar contraseña por correo · límite de intentos
- [x] Inicio: hoy, 7 días, cancelaciones, ocupación, gráficas, alertas, puesta en marcha
- [x] Citas: lista, calendario día/semana/mes, arrastrar para reprogramar, filtros, búsqueda, exportar, imprimir, cita manual, tiempo real · ficha con estado, notas, enlace para el paciente por WhatsApp e historial
- [x] Pacientes, Dentistas, Servicios, Sedes (horarios, vacaciones, cierres, feriados) · cada cambio se ve en el sitio en segundos
- [x] Sitio web: datos generales, logo, colores con revisión de contraste, tipografías, secciones (editor automático), FAQs, testimonios, blog con vista previa, imágenes (subida a Supabase Storage)
- [x] Mensajes, Configuración de reservas, Usuarios (invitar, rol, activar), Registro de actividad · la configuración del Asistente IA llega con la fase 7
- [x] Modo claro y oscuro, usable en teléfono, tablet y computadora · commit

## Fase 7. Asistente de IA
- [x] Lista vigente de modelos gratis de OpenRouter en `src/config/ai-models.ts` + script para refrescarla (`npm run ai:models`)
- [x] Respuestas por reglas primero; IA solo para preguntas abiertas; caché
- [x] Respaldo entre modelos y modo básico sin IA · configuración en el panel (Configuración > Asistente) y textos editables (Páginas > Asistente del sitio)
- [x] Burbuja con streaming, botones rápidos y "Hablar con una persona" (llega a Mensajes)
- [x] Seguridad: no diagnostica, no receta, no inventa precios, resiste manipulación · commit
- [x] Probar la IA real con la clave de OpenRouter (preguntas abiertas, respaldo entre modelos, trampas de precio y de tema)

## Fase 8. Pulido y calidad
- [x] impeccable audit (asistente) · revisión de animaciones · break-ui · mobile-native
- [x] Lighthouse móvil (Inicio, Servicios, Reservar): Accesibilidad, Buenas prácticas y SEO 100 en las tres; Rendimiento 83 · 84 · 100 en local (era 49 · 54 · 100). Confirmar ≥ 85 con PageSpeed Insights ya publicado (fase 9)
- [x] Pruebas de punta a punta: reservar, dos reservas a la vez, ver la cita en el panel, editar un texto que cambia en la web
- [x] Revisión visual en teléfono, tablet y computadora · commit
- [ ] Pendiente: con letra del teléfono al 150 % algunas filas (botones largos, tabla de precios, titular de la portada) siguen más anchas que la pantalla

## Fase 9. Entrega (en pausa)
> 2026-11-24 · El dueño decidió no publicar: Lumina Dental es un modelo de prueba para reutilizar en sitios de otros negocios.
> 2026-11-24 · Publicada como **demostración** en https://lumina-dental-sooty.vercel.app (Vercel del dueño, DEMO_MODE=1: fuera de Google). Lighthouse móvil publicado: Inicio 89, Servicios 91, Reservar 100; accesibilidad y buenas prácticas 100.
- [ ] Cambiar las claves que se vieron en capturas (secreta de Supabase y OpenRouter), volver a publicar y borrar las viejas
- [ ] Opcional: en Supabase > Auth > URL Configuration, poner la dirección de la demo para los correos de contraseña
- [ ] `DEPLOY.md` paso a paso
- [ ] `ENTREGA.md`: qué se construyó y qué contenido es inventado
- [ ] Resumen final · commit
