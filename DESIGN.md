# Sistema de diseño · Lumina Dental

Fuente de verdad visual del proyecto. Los valores de color y tipografía de abajo son los **valores por defecto**: en producción salen de la base de datos (`site_settings.theme`) y se editan desde el panel. Este archivo explica por qué son así.

## 1. La idea

> En esta página, **la luz de la ventana del consultorio de Lumina, en una ciudad con cielo gris ocho meses al año**, se convierte en **el recorrido de la portada: entras a la sala y caminas hacia la luz**.

- El nombre significa luz. Lima vive bajo la "panza de burro" (cielo cubierto de mayo a noviembre). La clínica promete lo contrario: claridad, precisión y calma.
- El video real del cliente ya hace ese recorrido: un travelling desde la puerta hasta el sillón junto a la ventana.
- **Lo vivo (una sola cosa):** "Próxima hora libre": la portada y cada sede muestran en tiempo real si están abiertas ahora y cuál es la primera franja libre ("Hoy, 16:30 · Miraflores"). Sale del motor de reservas, cambia en cada visita y lleva directo al asistente con esa hora elegida. Sin JavaScript se ve el horario de la sede.

### Inventario del sujeto (lo que solo tiene esta clínica)
1. El nombre: *Lumina*, luz. 2. El eslogan: "Odontología precisa, trato humano". 3. Su video: el consultorio blanco con ventana grande y luz de invierno. 4. La radiografía panorámica en la pantalla del consultorio. 5. Lima: cielo gris, garúa, malecón. 6. La zona horaria (UTC−5) y el estado "abierto ahora" por sede. 7. Sus dentistas, con nombre y especialidad. 8. Los precios orientativos en USD. 9. La disponibilidad real: la agenda es lo que el paciente viene a buscar. 10. El código de cita: el "boleto" impreso de su mundo.

### El argumento de Inicio (una afirmación por sección)
| Sección | Afirmación | Prueba |
|---|---|---|
| Portada | Odontología precisa, trato humano, en Lima | El consultorio real en video + próxima hora libre |
| Intro | Aquí se viene a recuperar calma, no a sufrir | Párrafo breve + foto del sillón junto a la ventana |
| Servicios | Sabemos lo que hacemos y lo decimos claro | Tabla de servicios con duración y desde cuánto cuesta |
| Tecnología | La precisión es literal | Primer plano (escáner 3D / radiografía) con ficha |
| Equipo | Las personas que te van a atender | Retratos reales y especialidades |
| Cómo reservar | Reservar toma tres minutos | Tres fotos en diagonal: elegir, confirmar, llegar |
| Testimonio | Otros pacientes volvieron | Retrato + cita (contenido de ejemplo, editable) |
| Precios | Sin sorpresas | Lista como una carta, en USD |
| Sedes | Estamos cerca y abiertos | Foto de la sede con tarjeta de visita y estado en vivo |
| Preguntas | Respuestas antes de llamar | Acordeón junto a una foto alta |
| Cierre | Agenda hoy | Última foto + botón |
| Pie | La tarjeta de la clínica | El nombre a todo lo ancho, contactos y legales |

## 2. Dirección (design-taste-frontend)
- **Dirección:** *The place carries it* · semilla `1547439139` (ver `.taste-skill/direction.json`, reimprimir con `node ~/.claude/skills/design-taste-frontend/scripts/draw.mjs --show`).
- **Portada:** "Small name, open sky": el lugar a pantalla completa, nombre pequeño arriba a la izquierda, el nombre grande abajo a la izquierda, frase y botón abajo a la derecha. La mitad superior de la imagen queda libre.
- **Secciones:** cada una con composición distinta (ver la hoja de dirección). Nunca dos vecinas con el mismo esquema y ninguna rejilla de tarjetas.
- **Movimiento firma:** la portada avanza con el scroll (secuencia de fotogramas en `<canvas>`). Fuera de la portada: crossfade lento entre fotos de la misma toma.

### Ajustes a la hoja (y por qué)
- **Paleta:** la hoja daba toda la página en verde botella con letras doradas. Se mantienen ese verde (marca) y ese dorado (acento), pero el **fondo es claro** ("esmalte"), porque la marca es *luz* y el video es luminoso. El verde aparece en **campos completos** (sección de preguntas, cierre, pie), no como un fondo permanente.
- **Navegación:** la hoja pedía 2–4 palabras. El brief exige menú de servicios, "Reservar cita" siempre visible, aviso superior y barra inferior en móvil: manda el brief.
- **Tipografía:** la hoja usaba una sola familia. Se añade Satoshi para texto largo, formularios y panel (mejor legibilidad a 13–16 px y cifras tabulares). Siguen siendo dos familias, el máximo permitido.
- **ui-ux-pro-max** sugirió azul cielo y letras redondeadas (Varela Round / Nunito Sans): descartado por ir contra el brief ("nada de azul hospital"). Se adoptan sus reglas de accesibilidad, tacto y formularios (sección 7).

## 3. Color

Un color de marca, un acento, neutros tintados de verde. Contraste medido (ver `DECISIONES.md`).

| Token CSS | Claro | Oscuro (panel) | Uso |
|---|---|---|---|
| `--paper` | `#F3F4EF` | `#0D1712` | Fondo general ("esmalte") |
| `--paper-2` | `#E7EAE2` | `#16241C` | Un paso de tono: paneles, menú de servicios |
| `--paper-3` | `#DCE0D6` | `#1E2F25` | Segundo paso (hover de filas, chips) |
| `--ink` | `#10231A` | `#E8ECE4` | Todo el texto corrido (14.9:1) |
| `--ink-soft` | `#4A5A51` | `#A2B0A6` | Notas secundarias (6.6:1) |
| `--brand` | `#133621` | `#8FC2A0` | Verde botella: campos, botón principal, foco |
| `--brand-ink` | `#F3F4EF` | `#0D1712` | Texto sobre `--brand` (12:1) |
| `--brand-muted` | `#B9C7BC` | n/a | Texto secundario sobre campo verde (7.6:1) |
| `--gold` | `#E9C85A` | `#E9C85A` | Dorado: botón sobre campos verdes, punto "abierto", foco sobre verde, selección |
| `--gold-ink` | `#10231A` | `#10231A` | Texto sobre dorado (10:1) |
| `--line` | `#7D8A81` | `#4C5D53` | Solo bordes de campos de formulario y tablas (3.3:1) |
| `--danger` | `#A3271B` | `#F0857A` | Errores (siempre con texto, nunca solo color) |

Los roles de shadcn/ui (`--background`, `--primary`, `--muted`…) apuntan a estos tokens en `src/app/globals.css`. En Tailwind se usan como `bg-paper`, `text-ink`, `bg-brand`, `text-gold-ink`, etc.

Reglas: el dorado nunca es texto sobre fondo claro. Las superficies se separan por un paso de tono, nunca por líneas ni sombras. Sombra solo en lo que flota (menús, diálogos). Sin degradados (excepto el velo neutro bajo texto sobre foto).

## 4. Tipografía

| Rol | Familia | Peso | Notas |
|---|---|---|---|
| Display (titulares, nombre) | **Newsreader** (serifa) | 400 | tracking −0.015em, interlineado 1.05 |
| Texto, interfaz, panel | **Satoshi** | 400 / 500 / 700 | interlineado 1.5, cifras tabulares en precios y horas |

Ambas de Fontshare (ITF Free Font License, uso comercial gratuito), alojadas en el proyecto con `next/font/local` (`src/fonts/`).

Escala (seis escalones, utilidades de Tailwind `text-<nombre>`):
- `display` (portada): 34–88 px, solo el titular de la portada
- `head`: 36–68 px, títulos de sección
- `lead`: 22–34 px, párrafos destacados y citas (máx. ~30 palabras, ≤36 px)
- `sub`: 28 px, títulos de tarjetas, grupos de precios, nombres
- `body`: 17–19 px (formularios: 16 px mínimo para que iPhone no haga zoom)
- `small`: 13–14 px, notas (nunca menos de 13 px)
- El nombre del pie es la única excepción (llena el ancho).

Titulares de dos líneas como máximo en cualquier ancho. Alineación a la izquierda; centrado como mucho una vez por página. Sin mayúsculas pequeñas espaciadas, sin etiquetas sobre los titulares, sin numeraciones 01/02/03, sin monoespaciada, sin rayas largas (—).

## 5. Espacio y forma
- Rejilla de 12 columnas, márgenes laterales `clamp(16px, 5vw, 72px)`.
- Separación entre secciones: 120–200 px en escritorio, 80–112 px en teléfono. Siempre mayor que cualquier separación interna.
- **Fotos:** esquinas rectas. **Paneles y tarjetas de visita:** 6 px. **Botones:** píldora (totalmente redondeados), 48 px de alto (52–56 px en móvil para la acción principal).
- Iconos: `lucide-react`, solo junto a texto y nunca dentro de cuadritos.

## 5b. Estructura global
- **Barra (versión del cliente):** símbolo del logo (sol naciendo sobre una sonrisa, `LogoMark`) + nombre en serifa a la izquierda; enlaces centrados a 16 px en tinta suave (Servicios con desplegable, Equipo, Sedes, Precios, Nosotros, Blog); teléfono con icono (desde 1280 px) y "Reservar cita" en píldora con flecha en círculo.
- **Cabecera:** aviso superior en campo verde (editable, se puede apagar) · barra fija en `--paper` con nombre, navegación y "Reservar cita". Servicios abre un panel a todo el ancho en `--paper-2`, una columna por categoría.
- **Teléfono:** menú lateral (Radix Dialog: foco atrapado, Escape, bloqueo de scroll) + barra inferior fija con Llamar, WhatsApp y Reservar (56 px de alto, área segura del iPhone).
- **Pie:** "el reverso de la tarjeta": panel claro con festón superior sobre el campo verde, sedes con "Abierto ahora" en vivo, servicios, legales y el nombre corto a todo lo ancho (tamaño calculado por número de letras).

## 5c. Inicio (rediseño tras revisión del cliente)
El cliente vio la página en una pantalla de ~2000 px y la percibió desordenada: secciones sin título y composiciones asimétricas que en pantallas anchas dejaban huecos. Se corrigió así:
- **Ancho máximo** `.page-container` de 90 rem: todo el contenido (salvo fotos a sangre) queda centrado.
- **Toda sección tiene título visible.**
- **Portada (versión final del cliente):** video a pantalla completa controlado por scroll (3 pantallas) con tres capítulos de texto que cambian con el avance: "Odontología precisa, trato humano." (botón "Agenda tu evaluación") → "Luz natural y tecnología al día." → "Tu próxima cita, en dos minutos." (próxima hora libre + "Reservar mi cita"). Titular en serifa Newsreader; velo claro solo del lado del texto. Capítulos editables en `pages.inicio.hero.chapters`.
- Intro: título + párrafo en dos columnas y una foto panorámica debajo.
- Servicios: título a todo lo ancho; columna izquierda fija (texto, enlace, foto) mientras se recorre la lista con precio "desde" y duración.
- Tecnología: primer plano con ficha verde. Equipo: clip en bucle + campo verde con especialistas + datos.
- Cómo reservar: tres columnas iguales (foto vertical + verbo + texto).
- Testimonios: sobre `--paper-2`, una cita grande y dos pequeñas, sin fotos.
- Precios sale de Inicio (los servicios ya muestran el precio "desde"); vive en `/precios`.
- Sedes: título visible y tarjetas de visita sobre la foto. Preguntas en campo verde. Cierre con foto y texto a la derecha.

## 6. Movimiento
- Duraciones: 160 ms (respuesta a un toque), 240 ms (aparecer), 600 ms (entrada de sección), 1600 ms (crossfade).
- Curva: `cubic-bezier(0.22, 1, 0.36, 1)` (desacelera al llegar, sin rebote). Salidas al 65 % de la duración de entrada.
- Solo `transform` y `opacity`. Entradas escalonadas de 60–90 ms (titular → texto → foto), subiendo 16–24 px.
- `prefers-reduced-motion`: sin desplazamientos; la portada queda como imagen fija y el scroll es normal.

### Capa de movimiento (implementada)
- Entradas al hacer scroll: `[data-reveal]` (títulos, textos, tarjetas) suben 20 px con opacidad en 600 ms; `[data-reveal="image"]` se descubre como cortina (`clip-path`, 900 ms, `--ease-in-out`) con un leve acercamiento de 1,06 a 1. Escalonado de 70 ms por sección (máx. 5 pasos). Una sola vez.
- `<RevealController>` (en el layout del sitio) activa `html[data-motion="on"]` solo tras la hidratación y sin movimiento reducido; revela lo que está en pantalla y lo que ya quedó arriba (saltos con Fin o enlaces internos nunca dejan contenido invisible). Sin JavaScript todo se ve.
- Portada: `.hero-rise` (CSS puro, 700 ms) en el titular y la columna derecha (+200 ms).
- Fotos con respuesta al cursor `.photo-hover` (escala 1.03, solo con ratón).
- Movimiento firma: video controlado por scroll. Imagen en movimiento: clip del equipo.

## 7. Reglas de uso (ui-ux-pro-max)
- Contraste AA (4.5:1 en texto, 3:1 en elementos no textuales y foco).
- Foco visible de 2 px con 2 px de separación: verde sobre claro, dorado sobre verde.
- Objetivos táctiles de 44×44 px mínimo, con 8 px entre ellos.
- Formularios: etiqueta visible siempre, error debajo del campo con `aria-describedby`, resumen de errores con foco tras enviar, `autocomplete` y tipos (`tel`, `email`), validación al salir del campo.
- Asistente de reservas: indicador de paso, volver atrás sin perder datos, botón con estado de carga, confirmación clara, nunca borrar lo escrito ante un conflicto.
- Imágenes WebP/AVIF con ancho y alto declarados; carga diferida fuera de la primera pantalla.
- Barra inferior móvil con espacio reservado debajo del contenido y respeto del área segura del iPhone.
- Nunca solo color para comunicar estado ("Abierto ahora" lleva texto, no solo un punto).
