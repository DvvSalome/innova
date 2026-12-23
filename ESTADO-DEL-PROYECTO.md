# Estado del proyecto — Innova Social 5.0

Actualizado: 16 nov 2026. Sitio publicado: https://www.innovasocial.co (también `innovasocial.co`, que redirige a www, y `convocatoria.innovasocial.co`; Vercel, se despliega solo al subir a `main`). Proyecto Supabase: `yivyqorgcagwykedngjv`.

Este documento resume qué está hecho y qué falta. El detalle de cada prueba está en [AUDITORIA-BACKEND.md](AUDITORIA-BACKEND.md). Cómo aplicar migraciones y desplegar la función de correos está en [supabase/README.md](supabase/README.md). El recorrido de punta a punta por rol, con capturas, está en `docs/flujo-e2e/informe.html`. La revisión de los ajustes de noviembre, con capturas, está en `docs/revision-ajustes-5.0/informe.html`.

## 0. Novedades (15 nov)

- **Postulaciones cerradas (19 dic):** el interruptor ahora es UNO para todo el sitio: `INNOVA_POSTULACIONES.abiertas` en `cierre-postulaciones.js` (antes `POSTULACIONES_ABIERTAS` en `postular.html`). Con `false`, `postular.html` muestra «Gracias por tu interés / Cerramos las postulaciones» y cualquier botón o enlace a `postular.html` abre un aviso animado en lugar de llevar al formulario; el banner del inicio dice «Postulaciones cerradas». Para reabrir: poner `true` (los textos con `data-abierto` recuperan su versión abierta). **El cierre también está en la base (19 dic):** la migración `20261219120000_cierre_postulaciones_servidor.sql` (aplicada en producción) hace que el insert en `postulaciones` y la subida de documentos al bucket exijan `public.postulaciones_abiertas()` (tabla `convocatoria_ajustes`, falla cerrado). Antes de eso el formulario solo estaba cerrado en la página y llegaron 2 postulaciones después del cierre del 18 dic (19 dic, la última a las 9:10 a. m. de Colombia). **Para reabrir hay que cambiar los dos:** `abiertas = true` en `cierre-postulaciones.js` y `update public.convocatoria_ajustes set postulaciones_abiertas = true, actualizado = now() where id = 1;` en el SQL Editor. Antes de ese cierre había 2 postulaciones reales (16 y 22 oct) con sus documentos y correos enviados.
- **Auditoría OWASP del formulario (19 dic):** informe completo en `docs/auditoria-owasp-formulario.md`. Corregido: cierre real en la base, XSS almacenado en la ficha del panel (`bloque()`), inyección de fórmulas en el CSV, borrador con datos personales sin vencimiento, candado de enlaces `http(s)` en la base (`20261219130000`), encabezados de seguridad (`vercel.json`) y librerías propias en `vendor/` (supabase-js 2.120.0, DOMPurify 3.5.0). **Pendiente (decisión o panel de Supabase):** captcha y límite por día para la próxima edición, protección contra contraseñas filtradas y MFA de administradores, alertas de picos de inserciones, y revisar/borrar el bucket antiguo `postulaciones-docs`.
- **Dominio:** `innovasocial.co` (A → 216.198.79.1) y `www` (CNAME → cname.vercel-dns.com) apuntan a Vercel desde el 10 nov; el DNS sigue en Hostinger.
- **Supabase Auth:** URL permitidas de `acceso.html` en los tres dominios y registro público cerrado. `site_url` ahora es `https://www.innovasocial.co`.
- **Rotos (parcial):** los PDFs de `files_web/` daban 404 desde que el dominio apunta a Vercel; ya están los términos y las preguntas frecuentes (ver más abajo), faltan la política de datos y el resumen PNNV.
- **Publicado el 16 nov (commit `b164bfb`)** y verificado en `www.innovasocial.co`: secciones del formulario reorganizadas («Contexto adicional» desaparece; «¿Estás vendiendo?» decide si se piden ventas y ganancia), documentos soporte de ventas (hasta 4; el primero es obligatorio si vende), fotos con enlace de Drive (obligatorias; para hacerlas opcionales, `FOTOS_OBLIGATORIAS` en `postular.html`), nube de tipología, redes obligatorias, video de 3 minutos, notas de ventas y ganancia, beneficio de $12M y «Ruta del programa» hacia `convocatoria.html#etapas`. El panel y el CSV muestran los campos nuevos.
- **Base de datos:** el 16 nov se aplicó `supabase/APLICAR-EN-SQL-EDITOR.sql` (cédula única, `fotos_enlace` y subida de `soporte_ventas_1` a 4). Permisos: 70 de 70 contra producción.
- **PDFs de `files_web/`:** subidos los términos de referencia y las preguntas frecuentes, **versión oficial 5.0 del 24 nov** (con las fechas nuevas). Siguen en 404 `politica-de-tratamiento-de-datos-innova-social.pdf` y `Resumen_Ejecutivo_PNNV_2022_2030.pdf`. Detalles por unificar en los PDF: el bootcamp arranca el 11 ene en la tabla de cronograma de los términos y el 12 ene en las preguntas frecuentes, y la implementación arranca el 19 ene en los términos y el 20 ene en las preguntas frecuentes.
- **Cronograma (PDF oficiales del 24 nov):** apertura 4 dic de 2026; cierre 18 dic; selección 21 y 22 dic; bootcamp 11 – 15 ene 2027; pitch 12 – 15 ene; premiación 19 ene; implementación del 19 ene al 15 jul de 2027. El HTML y `seed.sql` ya están. **La página y los correos leen la tabla `etapas_convocatoria`; el 25 nov se ejecutó en producción `supabase/migrations/20261123120000_cronograma_convocatoria_5_0.sql` desde el SQL Editor** (sin error; las 6 fechas quedaron como arriba y antes eran 01–22 oct, 23–31 oct, 10–27 nov, 28–29 nov, 5 dic y 6 dic–15 jul). El informe «Así fue la edición 4.0» (`ruta.html`) conserva sus fechas a propósito: es historia de la edición anterior.
- **Autorizar ganador desactivado por el momento** (23 dic): en la ficha del panel, «Autorizar ganador y enviar acceso» sale atenuado y no hace nada. Para reactivarlo: `AUTORIZAR_GANADOR_ACTIVO = true` en `admin.html`. «Autorizar preseleccionado» sigue activo. Prueba: `pruebas/autorizar-ganador.js`.
- **Función `correos` v15 desplegada en Supabase** (hora local del 23-24 dic): correo de preseleccionados con logo 5.0, «en alianza con Inngenios», significado de la preselección, ceremonia del martes 29 de diciembre a las 2:30 p. m. en la Sede Prado Triple A (Cra 58 # 67-09), cupo por emprendimiento y datos de contacto. El nuevo encabezado vale para todos los correos. Para cambiar la hora: `CEREMONIA_HORA` en `supabase/functions/correos/index.ts` y volver a desplegar.
- **Pendientes de la reunión:** enlace al PNNV, texto de política de datos y galería.
- **Ajustes del 24 – 25 nov:** logos de Triple A e Inngenios en el banner del inicio (`assets/logos/`), logo de Triple A del pie de 22 a 42 px, pie con «Programa de [Triple A] en alianza con [Inngenios]» en las 18 páginas con aliados, y **logo de Innova Social 5.0** (`assets/logos/innova-social-5.png`, sacado del vector oficial) en lugar del 4.0 en las 18 páginas que lo usan (antes iba incrustado en base64).

---

## 1. Lo que está hecho

### Sitio público
- Todo lo que habla de la convocatoria actual dice **Innova Social 5.0**. Se mantiene 4.0 solo en hechos de la edición anterior (casos, cifras del informe final, momentos de 2025).
- Ortografía y redacción corregidas (B1–B13 del informe de pruebas), sección «Impacto colectivo» retirada, blog sin velo gris, categorías con ampliación, contadores que llegan al valor real.
- Etapas con los íconos oficiales de marca.
- Contenido editable desde el panel y leído por el sitio (`sitio-datos.js`): fotos del inicio, momentos, etapas y resultados. Si la base no responde, cada página muestra su contenido original.
- Los momentos se filtran antes de mostrarse (no puede colarse código) y las entradas `[PRUEBA]` no aparecen en las listas públicas.
- Analítica propia sin cookies (`api/track.js`).

### Formulario de postulación (`postular.html`)
- Guarda todas las respuestas en Supabase, sube cédula, RUT y recibo de Triple A a un espacio privado y avisa por correo.
- Las 12 mejoras del informe (borrador automático, ventas en COP, contadores, ODS, mayoría de edad, archivos, video, documento según tipo) y redes de 1 a 3 con `@usuario` convertido en enlace.
- Acepta archivos sin tipo declarado o con extensión en mayúsculas (caso típico de Windows): el tipo se toma del archivo y el nombre se normaliza.
- Sin contraseña: las cuentas se crean solo para ganadores autorizados.

### Base de datos y seguridad
Los cambios de todas las migraciones de `supabase/migrations/` están en producción; la batería de pruebas los ejercita. Ojo: el historial remoto no registra con su nombre local `20261001120000`, `20261002130000`, `20261002160000`, `20261005120000` ni `20261009120000` (se aplicaron por otra vía o con otro nombre), así que **nunca uses `supabase db push`**. Las de esta etapa:
- `20260930120000` a `20260930160000`: formulario completo, panel, roles, ranking, endurecimiento, funciones cerradas, cuentas que nacen «pendiente» y límites de tamaño.
- `20261001120000` documentos de la postulación · `20261002130000` estado «participante» · `20261002160000` admins que califican.
- `20261005120000` y `20261006120000`: el ranking ya no se cae con ventas escritas como texto («$1.800.000 / mes»); se cierra la subida anónima al bucket `postulaciones-docs`.
- `20261009120000` **jurados configurables**: los jurados son filas (`jurado_1`, `jurado_2`) con un nombre editable («Inngenios», «Triple A»), y cada calificación guarda el nombre y el correo de quien califica.
- `20261013120000` **cualquier administrador califica como cualquier jurado**, escribiendo el nombre y el correo de quien califica. También queda registrada la cuenta desde la que se guardó.

### Panel de administración (`admin.html`)
- Roles: **administrador** (todo, y califica como cualquier jurado), **editor** (contenido web y cursos) y **evaluador** (solo califica, como su jurado).
- **Participantes y ranking:** puntaje de la plataforma (P, máx. 83 puntos), Jurado 1, Jurado 2 y global (40 / 30 / 30 por defecto, editable). Incluye parcial con lo que falta, empates, aviso si los jurados difieren en más de 25 puntos, posible duplicada, ficha completa, adjuntos con enlace temporal y exportación CSV.
- **Calificar:** rúbrica de cuatro criterios (1 a 5). El administrador abre la postulación, ve «Inngenios (Jurado 1)» y «Triple A (Jurado 2)» y califica con cualquiera; la rúbrica le pide el nombre y el correo de quien califica. El evaluador solo ve y califica su jurado.
- **Autorizar ganador:** crea la cuenta de beneficiario y envía un enlace para crear la contraseña (nunca la contraseña).
- Momentos (editor visual, borrador, fechas en hora de Colombia), cursos por módulos con visibilidad (todos, cohorte o emprendimiento), fotos del inicio, etapas, resultados, analítica, registro de correos con reenvío, equipo y accesos, pesos del puntaje y ayuda.
- El módulo de Seguimiento (maqueta) se retiró del panel.

### Correos y área del beneficiario
- Función `correos` desplegada: aviso al programa, confirmación al postulante, bienvenida al ganador e invitación al equipo. Valida los jurados contra la tabla.
- `SITE_URL` apunta a `https://convocatoria.innovasocial.co` (hasta el 14 oct apuntaba a `innovasociall.co`, un dominio que no existe, y los enlaces de los correos no abrían).
- El 8 oct salió un aviso al programa real desde el formulario publicado.
- `acceso.html` (crear contraseña, entrar, recuperar), `mis-cursos.html` y `curso.html` para beneficiarios.

### Pruebas
- `supabase/tests/permisos.sql`: **70 comprobaciones** de permisos y lógica contra producción, en una transacción que se deshace (visitante, administrador con y sin jurado, editor, evaluadores, evaluador sin jurado, cuenta pendiente, beneficiario, jurados configurables e integridad). Resultado del 13 oct: 70 / 70.
- Recorrido de punta a punta por rol en localhost con el backend simulado (`sw-simulado.js`): postulante, administrador, los dos jurados, editor y beneficiaria. Son 48 capturas en `docs/flujo-e2e/`.
- 8 oct: postulación real en el sitio publicado con archivos sin tipo declarado; quedó guardada con sus documentos y puntaje, y se borró después.

### Datos en producción (14 oct)
0 postulaciones, 0 correos registrados, 1 administrador, 0 evaluadores, 0 beneficiarios, 1 curso y 4 momentos publicados. No quedan datos de prueba.

---

## 2. Lo que falta

### Bloquea el acceso de los ganadores
1. **Supabase → Authentication → URL Configuration:** agregar `https://convocatoria.innovasocial.co/acceso.html` a las direcciones permitidas. Sin esto, el enlace «Crear mi contraseña» de la ganadora y de las invitaciones al equipo no funciona. Solo lo puede hacer el dueño del proyecto.
2. Después: autorizar un ganador de prueba desde el panel, abrir el enlace del correo, crear la contraseña y borrar la prueba.

### Ajustes en el panel de Supabase (dueño del proyecto)
- Desactivar **Allow new users to sign up** (hoy el registro público sigue abierto; las cuentas nuevas nacen sin acceso, pero conviene cerrarlo).
- Activar **Leaked password protection** (puede requerir plan Pro).
- Authentication → SMTP con Resend, para que «¿Olvidaste tu contraseña?» salga del dominio del programa.

### Prueba con sesiones reales
- Invitar a los evaluadores reales desde «Equipo y accesos» (hoy no hay ninguno).
- Que un administrador real haga una calificación de prueba con nombre y correo, y la borre.
- Subir un curso con archivos reales y un momento con imagen.

### Contenido
- **Imágenes del blog:** resuelto el 14 oct. Las portadas de 3 momentos daban 404 en `apischool.innovasocial.co`; ahora están en el bucket `momentos` del proyecto (`portadas/<slug>.jpg`) y tienen texto alternativo. También se pasaron las 2 imágenes de «De camino al Pitch Day» (portada y cuerpo): ningún momento depende ya de ese servidor.
- **URL pública del informe** para el botón «Descargar Informe Innova Social 2025» de `casos.html` (hoy apunta a `#`).
- Logo 5.0 para el encabezado de los correos (hoy la marca va en texto).

### Decisiones del equipo
- **Dominio:** `innovasociall.co` no está registrado. Si se compra, hay que agregarlo en Vercel y actualizar `SITE_URL` y las direcciones permitidas de Supabase.
- **WhatsApp:** la confirmación por WhatsApp necesita una cuenta de WhatsApp Business; hoy solo se confirma por correo.
- **Pesos del puntaje** (40 / 30 / 30 por defecto), si la población priorizada suma puntos y si «Ninguna» formalización suma 0.
- **Contenido por aclarar (C1–C6 del informe):** 6 o 9 meses de acompañamiento; nombre comercial de «Manteca de Cerdo»; «1,6 toneladas» mensual o única; facturas en los requisitos; fecha del momento «De camino al Pitch Day»; crecimiento en ventas que no coincide entre el inicio (87 %) y los casos (66 %). El capital entregado ya coincide: $99.888.140 en el inicio, en los casos y en «Así fue la edición 4.0» (23 nov; es la suma del capital de los 10 casos del Informe Final).

### Mejoras sugeridas (no bloquean)
- Si Resend falla al enviar, no se reintenta solo: hay que reenviar desde «Correos enviados».
- Al borrar una postulación sus adjuntos quedan en el almacenamiento; el panel no ofrece borrar postulaciones.
- Un límite de envíos por visitante en el formulario público (hoy solo hay topes de tamaño).
