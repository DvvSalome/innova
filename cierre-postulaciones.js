/* Innova Social 5.0 — interruptor de postulaciones y aviso de cierre.
 *
 * UN SOLO INTERRUPTOR para todo el sitio: `abiertas`.
 *   false → el formulario (postular.html) queda cerrado y cualquier botón o enlace a
 *           postular.html muestra un aviso animado («cerramos las postulaciones, te
 *           esperamos en la próxima edición») en lugar de llevar al formulario.
 *   true  → todo vuelve a funcionar como antes y los textos marcados con
 *           data-abierto recuperan su versión de «convocatoria abierta».
 *
 * Se carga SIN defer en el <head> de cada página con enlaces a postular.html, para que
 * postular.html lea el interruptor antes de correr su propio script.
 *
 * Esto cierra la parte VISIBLE. El cierre de verdad está en la base: la política de insert
 * de `postulaciones` y la de subida de documentos exigen public.postulaciones_abiertas()
 * (tabla convocatoria_ajustes, migración 20261219120000). Para REABRIR hay que cambiar los
 * dos: este archivo (abiertas = true) y, en el SQL Editor,
 *   update public.convocatoria_ajustes set postulaciones_abiertas = true, actualizado = now() where id = 1;
 */
(function () {
  'use strict';

  var CONF = (window.INNOVA_POSTULACIONES = window.INNOVA_POSTULACIONES || {});
  CONF.abiertas = false; // ← INTERRUPTOR: pon true el día que se reabran las postulaciones

  var ENLACE_POSTULAR = /(^|\/)postular\.html(?:[?#].*)?$/i;
  var TITULO = 'Cerramos las postulaciones';
  var TEXTO = 'Gracias por querer ser parte de Innova Social 5.0. Esta convocatoria ya cerró, pero seguimos sembrando: te esperamos en la próxima edición.';
  var NOTA = '¿Ya te postulaste? No tienes que hacer nada más: te escribiremos con los resultados.';

  /* ───────── Estilos (inyectados, para no tocar el CSS de cada página) ───────── */
  var CSS = [
    '.isc-art{width:132px;height:132px;margin:0 auto 14px;display:block}',
    '.isc-art .halo{transform-origin:60px 60px;animation:isc-halo 3.2s ease-out .9s infinite}',
    '.isc-art .suelo{stroke-dasharray:64;stroke-dashoffset:64;animation:isc-draw .5s ease-out .15s forwards}',
    '.isc-art .tallo{stroke-dasharray:50;stroke-dashoffset:50;animation:isc-draw .7s ease-out .5s forwards}',
    '.isc-art .hoja{transform:scale(0);animation:isc-brota .55s cubic-bezier(.3,1.5,.5,1) forwards}',
    '.isc-art .h1{transform-origin:60px 62px;animation-delay:1.05s}',
    '.isc-art .h2{transform-origin:60px 54px;animation-delay:1.3s}',
    '.isc-art .yema{transform-origin:60px 42px;animation-delay:1.55s}',
    '.isc-art .chispa{opacity:0;animation:isc-chispa 2.4s ease-in-out infinite}',
    '.isc-art .c1{animation-delay:1.8s}.isc-art .c2{animation-delay:2.3s}.isc-art .c3{animation-delay:2.8s}',
    '@keyframes isc-draw{to{stroke-dashoffset:0}}',
    '@keyframes isc-brota{to{transform:scale(1)}}',
    '@keyframes isc-halo{0%{transform:scale(.78);opacity:.55}100%{transform:scale(1.12);opacity:0}}',
    '@keyframes isc-chispa{0%,100%{opacity:0;transform:scale(.4)}50%{opacity:1;transform:scale(1)}}',
    '@keyframes isc-pop{from{opacity:0;transform:translateY(18px) scale(.94)}to{opacity:1;transform:none}}',
    '@keyframes isc-fade{from{opacity:0}to{opacity:1}}',
    '.isc-cuerpo .isc-tag{margin:0 0 6px;max-width:none;font-size:12px;font-weight:800;letter-spacing:.14em;text-transform:uppercase;color:var(--blue-deep,#2279BA)}',
    '.isc-cuerpo h2{margin:0 0 10px;font-size:25px;line-height:1.2;font-weight:800;color:var(--blue-dark,#154B73);letter-spacing:-.01em}',
    '.isc-cuerpo p{margin:0 auto 12px;max-width:36ch;font-size:15.5px;line-height:1.55;color:var(--muted,#4F697A)}',
    '.isc-cuerpo .isc-nota{font-size:13.5px;padding:10px 14px;border-radius:12px;background:var(--paper2,#F2F8FB);color:var(--ink,#132330);max-width:38ch}',
    '.isc-acc{display:flex;flex-direction:column;align-items:center;gap:12px;margin-top:18px}',
    '.isc-ok{appearance:none;border:0;cursor:pointer;font:inherit;font-weight:800;font-size:15.5px;color:#fff;background:var(--blue-deep,#2279BA);padding:13px 30px;border-radius:999px;transition:transform .2s,box-shadow .2s}',
    '.isc-ok:hover{transform:translateY(-2px);box-shadow:0 14px 26px -14px rgba(0,131,175,.65)}',
    '.isc-ok:focus-visible,.isc-x:focus-visible,.isc-mas:focus-visible{outline:3px solid var(--blue,#62ABE2);outline-offset:3px}',
    '.isc-mas{font-weight:700;font-size:14.5px;color:var(--blue-deep,#2279BA);text-decoration:underline;text-underline-offset:3px}',
    'dialog.isc-dlg{border:0;padding:0;background:transparent;max-width:none;max-height:none;overflow:visible;color:var(--ink,#132330);font-family:"Nunito",-apple-system,"Segoe UI",sans-serif}',
    'dialog.isc-dlg[open]{animation:isc-pop .5s cubic-bezier(.2,.9,.3,1.15)}',
    'dialog.isc-dlg::backdrop{background:rgba(7,34,46,.64);backdrop-filter:blur(3px);animation:isc-fade .35s ease-out}',
    '.isc-card{position:relative;box-sizing:border-box;width:min(440px,calc(100vw - 32px));margin:0 auto;padding:34px 28px 28px;text-align:center;background:#fff;border-radius:24px;box-shadow:0 30px 70px -24px rgba(7,34,46,.55)}',
    '.isc-x{position:absolute;top:10px;right:10px;width:40px;height:40px;border:0;border-radius:50%;background:transparent;color:var(--muted,#4F697A);font-size:26px;line-height:1;cursor:pointer}',
    '.isc-x:hover{background:var(--paper2,#F2F8FB)}',
    '.isc-tarjeta{max-width:480px;margin:0 auto;padding:30px 24px 26px;text-align:center;background:#fff;border:1px solid var(--line,#E2ECF1);border-radius:24px;box-shadow:var(--shadow,0 16px 34px -18px rgba(19,35,48,.3))}',
    '@media (prefers-reduced-motion:reduce){',
    '  .isc-art *{animation:none!important;stroke-dashoffset:0!important;transform:none!important}',
    '  .isc-art .halo,.isc-art .chispa{opacity:.45!important}',
    '  dialog.isc-dlg[open],dialog.isc-dlg::backdrop{animation:none}',
    '}'
  ].join('\n');

  function inyectarCSS() {
    if (document.getElementById('isc-css')) return;
    var st = document.createElement('style');
    st.id = 'isc-css';
    st.textContent = CSS;
    (document.head || document.documentElement).appendChild(st);
  }

  /* ───────── Ilustración: una planta que brota ───────── */
  var ARTE =
    '<svg class="isc-art" viewBox="0 0 120 120" role="img" aria-label="Una planta que brota" focusable="false">' +
      '<circle cx="60" cy="60" r="56" fill="#EAF6EE"/>' +
      '<circle class="halo" cx="60" cy="60" r="54" fill="none" stroke="#82CA76" stroke-width="2"/>' +
      '<path class="suelo" d="M28 90 Q60 80 92 90" fill="none" stroke="#62ABE2" stroke-width="4" stroke-linecap="round"/>' +
      '<path class="tallo" d="M60 86 C60 72 60 58 60 44" fill="none" stroke="#3FA66A" stroke-width="4" stroke-linecap="round"/>' +
      '<path class="hoja h1" d="M60 64 C47 64 39 56 37 45 C50 45 58 51 60 64Z" fill="#82CA76"/>' +
      '<path class="hoja h2" d="M60 56 C73 56 81 48 83 37 C70 37 62 43 60 56Z" fill="#4EAF9D"/>' +
      '<circle class="hoja yema" cx="60" cy="41" r="4.5" fill="#A8BF3F"/>' +
      '<g fill="#F6C945">' +
        '<circle class="chispa c1" cx="30" cy="40" r="2.6" style="transform-origin:30px 40px"/>' +
        '<circle class="chispa c2" cx="91" cy="30" r="2.2" style="transform-origin:91px 30px"/>' +
        '<circle class="chispa c3" cx="95" cy="66" r="2.6" style="transform-origin:95px 66px"/>' +
      '</g>' +
    '</svg>';

  function cuerpo(idTitulo, idTexto) {
    return '<div class="isc-cuerpo">' + ARTE +
      '<p class="isc-tag">Edición 5.0</p>' +
      '<h2 id="' + idTitulo + '">' + TITULO + '</h2>' +
      '<p id="' + idTexto + '">' + TEXTO + '</p>' +
      '<p class="isc-nota">' + NOTA + '</p>';
  }

  /* ───────── Aviso (diálogo) al tocar «Postúlate» ───────── */
  var dlg = null, vino = null;

  function crearDialogo() {
    inyectarCSS();
    var d = document.createElement('dialog');
    d.className = 'isc-dlg';
    d.setAttribute('aria-labelledby', 'isc-t');
    d.setAttribute('aria-describedby', 'isc-d');
    d.innerHTML =
      '<div class="isc-card">' +
        '<button type="button" class="isc-x" aria-label="Cerrar">&times;</button>' +
        cuerpo('isc-t', 'isc-d') +
        '<div class="isc-acc">' +
          '<button type="button" class="isc-ok">Entendido</button>' +
          '<a class="isc-mas" href="casos.html">Conoce los casos de la edición anterior</a>' +
        '</div></div></div>';
    d.querySelector('.isc-x').addEventListener('click', function () { d.close(); });
    d.querySelector('.isc-ok').addEventListener('click', function () { d.close(); });
    // clic fuera de la tarjeta (sobre el fondo) cierra
    d.addEventListener('click', function (e) { if (e.target === d) d.close(); });
    d.addEventListener('close', function () {
      document.documentElement.style.overflow = '';
      if (vino && vino.focus) { try { vino.focus({ preventScroll: true }); } catch (e) {} }
    });
    document.body.appendChild(d);
    return d;
  }

  function mostrarAviso(origen, href) {
    if (!dlg) dlg = crearDialogo();
    if (typeof dlg.showModal !== 'function') { window.location.href = href; return; } // navegador viejo: postular.html ya muestra el cierre
    vino = origen;
    document.documentElement.style.overflow = 'hidden';
    if (!dlg.open) dlg.showModal();
    var ok = dlg.querySelector('.isc-ok');
    if (ok) ok.focus({ preventScroll: true });
  }

  /* ───────── Tarjeta fija (para postular.html cuando se llega directo) ───────── */
  CONF.rellenarTarjeta = function (el) {
    if (!el) return;
    inyectarCSS();
    el.innerHTML = '<div class="isc-tarjeta">' + cuerpo('isc-tt', 'isc-td') +
      '<div class="isc-acc">' +
        '<a class="isc-ok" href="index.html" style="text-decoration:none;display:inline-block">Volver al inicio</a>' +
        '<a class="isc-mas" href="casos.html">Conoce los casos de la edición anterior</a>' +
      '</div></div></div>';
    var tag = el.querySelector('.isc-tag'); if (tag) tag.remove(); // la página ya trae su propia ceja «Edición 5.0»
  };

  /* ───────── Cableado ───────── */
  function alTocar(e) {
    if (CONF.abiertas) return;
    if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    var a = e.target && e.target.closest ? e.target.closest('a[href]') : null;
    if (!a) return;
    var href = a.getAttribute('href') || '';
    if (!ENLACE_POSTULAR.test(href)) return;
    e.preventDefault();
    mostrarAviso(a, href);
  }

  function alCargar() {
    // Textos de «convocatoria abierta»: en el HTML ya van en su versión cerrada;
    // cada uno guarda la versión abierta en data-abierto y vuelve a ella si se reabre.
    if (CONF.abiertas) {
      var marcados = document.querySelectorAll('[data-abierto]');
      for (var i = 0; i < marcados.length; i++) marcados[i].textContent = marcados[i].getAttribute('data-abierto');
    }
  }

  if (!CONF.abiertas) {
    document.documentElement.classList.add('postulaciones-cerradas');
    document.addEventListener('click', alTocar, true);
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', alCargar);
  else alCargar();
})();
