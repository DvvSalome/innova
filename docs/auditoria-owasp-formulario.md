# Auditoría OWASP Top 10 del formulario de postulación

Fecha: 19 dic 2026. Alcance: todo lo que toca el formulario (`postular.html`), lo que guarda (tabla `postulaciones`, bucket `postulaciones`), la función de correos, y cómo se muestran esos datos en el panel (`admin.html`). Se comparó el repo **con producción** (políticas, restricciones, bucket y funciones leídas en vivo en Supabase). El login del equipo (`acceso.html`) se tocó solo en lo que afecta a este flujo.

Estado: ✅ corregido · 🟢 estaba bien · ⏳ pendiente (hace falta una decisión o un ajuste en el panel de Supabase).

| # | Categoría | Hallazgo | Estado |
|---|---|---|---|
| A01 | Control de acceso roto | El formulario solo se cerraba en la página: la base aceptaba postulaciones y documentos siempre (el 19 dic llegaron 2 después del cierre). | ✅ `20261219120000_cierre_postulaciones_servidor.sql`: insert y subida exigen `public.postulaciones_abiertas()`, falla cerrado, solo un admin cambia el ajuste. Verificado en producción como anónimo. |
| A01 | Control de acceso roto | La ruta de subida de documentos solo se restringía en producción, no en las migraciones. | ✅ Sincronizada (`<uuid>/<cedula\|rut\|recibo_triple_a\|soporte_ventas_1..4>.<pdf\|jpg\|jpeg\|png>`). |
| A01 | | El anónimo no puede leer ni listar el bucket ni la tabla; puede insertar solo con `estado='postulado'`, sin `user_id` ni notas de desempate. | 🟢 |
| A02 | Fallas criptográficas | HTTPS con HSTS; bucket privado; documentos solo por enlace firmado de 10 min para el equipo. | 🟢 |
| A02 | | El borrador del formulario guardaba cédula, correo y WhatsApp en el navegador sin vencimiento. | ✅ Vence a los 7 días y se borra cuando el formulario está cerrado. |
| A02 | | No hay llaves secretas en el repo (solo la llave pública `anon`); `.env*.local` ignorado. | 🟢 |
| A03 | Inyección | **XSS almacenado en el panel**: `bloque()` dejaba pasar sin escapar cualquier campo del postulante que empezara por `<` (nombre, municipio, nombre del emprendimiento…). Quien enviara `<img onerror=…>` ejecutaba código en el navegador del administrador o evaluador. Prueba: 17 scripts ejecutados con el código original, 0 con el corregido. | ✅ `admin.html`: siempre escapado. No había ninguna postulación con `<`/`>` en la base. |
| A03 | | **Inyección de fórmulas en el CSV** exportado (`=`, `+`, `-`, `@` al inicio se ejecutan en Excel/Sheets). | ✅ Se antepone `'`; no se toca a teléfonos ni números. |
| A03 | | Enlaces `javascript:`/`data:` en web, video o redes. El panel ya los filtraba (`safeUrl`). | ✅ Segunda barrera en la base: `postulaciones_urls_http` (`20261219130000_postulaciones_enlaces_http.sql`). `fotos_enlace` ya la tenía. |
| A03 | | SQL: el cliente usa consultas parametrizadas; sin SQL armado a mano. Correos: todo pasa por `esc()`. | 🟢 |
| A04 | Diseño inseguro | No hay límite de envíos por IP, captcha ni verificación del correo: se puede postular con el correo de otra persona (le llega una confirmación) o llenar el bucket con archivos de 10 MB. | ⏳ Para la próxima edición: captcha (Turnstile/hCaptcha) + límite por día. |
| A04 | | Un mismo documento no puede postularse dos veces (índice único por cédula). | 🟢 |
| A05 | Configuración insegura | El sitio no enviaba CSP, `X-Frame-Options`, `nosniff`, `Referrer-Policy` ni `Permissions-Policy`. | ✅ `vercel.json` (anti-clickjacking, nosniff, referrer, permisos, `base-uri`, `form-action`, `object-src`). No se activó una CSP de scripts: las páginas usan scripts en línea. |
| A05 | | Supabase avisa de 6 funciones `SECURITY DEFINER` ejecutables sin sesión (`is_admin`, `is_staff`, …). Son los ayudantes de las políticas RLS: revocarlas rompería las consultas anónimas. `sellar_evaluador` es una función de disparador. | 🟢 por diseño |
| A05 | | Bucket antiguo `postulaciones-docs` con políticas propias. | ⏳ Revisar si está vacío y borrarlo. |
| A06 | Componentes vulnerables | `supabase-js@2` se cargaba de un CDN sin versión fija; DOMPurify 3.1.7 (2024) tiene correcciones posteriores. | ✅ Ambos servidos desde `vendor/`: supabase-js 2.120.0 y DOMPurify 3.5.0. |
| A07 | Fallas de autenticación | Protección contra contraseñas filtradas desactivada (aviso de Supabase). Registro público ya cerrado (ver ESTADO). | ⏳ Activarla en Supabase → Authentication (puede requerir plan Pro); y MFA para los administradores. |
| A08 | Integridad de software y datos | Scripts de terceros sin integridad ni versión fija. | ✅ Quedaron en el propio sitio. La función `correos` exige JWT; las acciones de equipo exigen administrador. |
| A09 | Registro y monitoreo | Los rechazos quedan en los registros de API de Supabase y los correos en `correos_enviados`, pero no hay alertas: las 2 postulaciones tardías se descubrieron consultando la base. | ⏳ Alerta (correo/Slack) ante un pico de inserciones o de rechazos. |
| A10 | SSRF | Ninguna función del servidor consulta direcciones que escribe el usuario (solo llama a la API de Resend). | 🟢 |

## Reabrir las postulaciones (próxima edición)

Hay que cambiar **dos** cosas:
1. `cierre-postulaciones.js` → `abiertas = true`.
2. En el SQL Editor: `update public.convocatoria_ajustes set postulaciones_abiertas = true, actualizado = now() where id = 1;`

Y activar antes captcha y límite por día (A04).
