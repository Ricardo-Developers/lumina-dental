# Qué falta para ofrecerlo a un cliente real

Lumina Dental es un modelo de prueba: la clínica no existe. El sistema ya está a nivel profesional; lo que falta para venderlo es sobre todo **contenido real, temas legales, cuentas y costos**, más algunas funciones que un negocio real va a pedir.

> Los precios y las normas de esta lista cambian. Antes de presupuestar o firmar, confírmalos en la página oficial de cada servicio y con un abogado del país del cliente.

## Resumen

| Tema | Estado |
|---|---|
| Diseño, web, reservas, panel, asistente, seguridad, velocidad, accesibilidad | ✅ Listo |
| Fotos y video con derechos claros para un cliente | ⚠️ Revisar (ver punto 2) |
| Textos legales, protección de datos, Libro de Reclamaciones | ❌ Falta (abogado) |
| Cuentas a nombre del cliente y planes de pago adecuados | ❌ Falta |
| Correo de confirmación y recordatorios automáticos | ❌ Falta (desarrollo) |
| Publicación (DEPLOY.md, dominio, PageSpeed real) | ❌ Falta (fase 9 en pausa) |

---

## 1. Para mostrarlo como demostración (portafolio)

Sirve hoy mismo para enseñar a un posible cliente cómo quedaría su sitio, con estos cuidados:

- [ ] Mostrarlo desde tu computadora o celular, o grabar un video del recorrido (reserva, panel y asistente). Así no necesitas publicarlo.
- [ ] Si algún día lo publicas como demo, agregar un aviso visible de **"Sitio de demostración: la clínica no existe"**, para que nadie intente reservar de verdad.
- [ ] No presentar a las personas de las fotos como un equipo real. Son fotos de ejemplo.
- [ ] Los teléfonos, direcciones, precios, testimonios y cifras son inventados: decirlo si el cliente pregunta.

## 2. Derechos de fotos y video

- [ ] **Fotos de Unsplash** (`public/media/stock/`): su licencia permite uso comercial gratuito. Se pueden usar en el sitio de un cliente; lo que no permite es venderlas sueltas. Los créditos están en `assets-source/CREDITS-origen.md`.
- [ ] **Video de portada, fotos del local y fotos de los dentistas** (material del curso): no hay una licencia escrita para usarlos con clientes. **No reutilizarlos en un sitio real** salvo que confirmes que lo permite el curso.
- [ ] Lo ideal para cada cliente: **sus propias fotos y video**, con autorización escrita de las personas que aparecen (equipo y pacientes).
- [ ] Tipografías (Satoshi, Clash Grotesk de Fontshare; Newsreader de Google Fonts): uso comercial gratuito. Si usas otras, revisar su licencia.

## 3. Temas legales (Perú; en otro país, sus normas equivalentes)

Para revisar con un abogado antes de publicar:

- [ ] **Protección de datos personales (Ley 29733):** el sitio guarda nombres, teléfonos y, en salud, datos sensibles. Por lo general la empresa debe inscribir su banco de datos ante la Autoridad Nacional de Protección de Datos Personales y tener una política de privacidad que diga qué datos guarda, para qué y por cuánto tiempo.
- [ ] **Política de privacidad, términos de uso y aviso médico:** los textos actuales son de ejemplo. Los debe redactar o aprobar un abogado.
- [ ] **Libro de Reclamaciones:** los negocios que atienden al público en Perú deben tenerlo, y con un sitio web suele exigirse la versión virtual (INDECOPI). El sitio aún no lo tiene (ver punto 5).
- [ ] **Contrato con tu cliente:** qué incluye el servicio, plazos, pagos, quién es dueño de las cuentas y del código, soporte, y que tú actúas como "encargado" de sus datos (no puedes usarlos para nada más).
- [ ] **Consentimiento:** la reserva y "Contactar a un asesor(a)" ya piden autorización con casilla. Revisar que el texto cumpla lo que diga el abogado.

## 4. Cuentas y costos

Todas las cuentas **a nombre del cliente**, con su correo. Tú recibes acceso como colaborador. Así, si deja de trabajar contigo, no pierde su sitio ni sus datos.

| Servicio | Para qué | Plan gratis | Para un negocio real (aprox.) |
|---|---|---|---|
| Vercel | Hospedar el sitio | Solo uso personal, **no comercial** | Plan Pro, unos USD 20 al mes (u otro servicio que permita uso comercial gratis) |
| Supabase | Base de datos, usuarios y fotos | Sin copias de seguridad automáticas; se pausa tras una semana sin uso | Plan Pro, unos USD 25 al mes, con copias diarias |
| Dominio | La dirección (`clinica.pe`, `clinica.com`) | No existe gratis | `.com` unos USD 10 a 15 al año; `.pe` algo más |
| OpenRouter | IA del asistente | Unas 50 respuestas al día | Con unos USD 10 de crédito, el cupo diario sube mucho |
| GitHub | Guardar el código | Gratis (repositorio privado) | Gratis |

Con esto, el costo fijo del cliente ronda **USD 45 a 50 al mes más el dominio**, sin contar tu trabajo. Inclúyelo en la propuesta para que no haya sorpresas.

## 5. Funciones que un cliente real va a pedir (desarrollo)

Esto lo hago yo cuando lo decidas. Ordenado por importancia:

- [ ] **Libro de Reclamaciones virtual:** formulario con los campos que pide la norma, número de reclamo, copia por correo y bandeja en el panel.
- [ ] **Correo de confirmación al reservar**, con el código y el enlace para cambiar o cancelar. Necesita un servicio de envío de correos (hay algunos con plan gratis pequeño).
- [ ] **Recordatorio automático** un día antes de la cita: por correo es posible con un plan gratis; **por WhatsApp automático es de pago** (WhatsApp Business API). Hoy recepción lo envía a mano desde el panel.
- [ ] **Estadísticas de visitas**, respetando la privacidad (sin banners de cookies invasivos).
- [ ] **Manual corto del panel** para el personal: entrar, ver la agenda, crear una cita, cambiar un texto o una foto.
- [ ] **Pendientes de Lumina:** `DEPLOY.md`, confirmar la velocidad con PageSpeed ya publicado (en local quedó en 83 a 84 de 100) y los ajustes con la letra del celular al 150 %.

## 6. Qué poner en tu propuesta al cliente

- [ ] **Alcance:** páginas, reservas en línea, panel, asistente, número de sedes y profesionales, idiomas.
- [ ] **Qué entrega el cliente:** contenido de `REUTILIZAR.md`, punto 2 (textos, fotos, precios, horarios, logo).
- [ ] **Precio de implementación** (una vez) y **mensualidad** (hospedaje, base de datos, dominio, mantenimiento y soporte). Separar los costos de servicios externos de tu trabajo.
- [ ] **Plazos** por etapa: diseño, contenido, pruebas y publicación.
- [ ] **Capacitación** del personal en el panel (una sesión) y canal de soporte.
- [ ] **Propiedad:** el sitio, el código, el dominio y los datos son del cliente.

## 7. Preguntas para la primera reunión

- ¿Qué servicios ofrece y cuáles quiere que se reserven en línea?
- ¿Cuántas sedes y profesionales tiene? ¿Cada profesional atiende en todas las sedes?
- ¿Con cuánta anticipación se puede reservar y hasta cuándo se puede cancelar?
- ¿Quién confirmará las citas y quién usará el panel?
- ¿Tiene logo, colores y fotos propias? ¿Puede hacer una sesión de fotos o grabar un video corto del local?
- ¿Tiene dominio? ¿Correo con su dominio?
- ¿Cobra por adelantado o en el local? ¿Acepta seguros o convenios?
- ¿Cómo se comunica hoy con sus clientes (WhatsApp, teléfono, correo)?
