-- Los enlaces que escribe el postulante (página web y video) solo pueden ser http(s) y sin espacios.
-- El formulario ya los normaliza así, pero la base aceptaba cualquier texto: quien llamara a la
-- API a mano podía guardar `javascript:…` o `data:…` y quedaría en la ficha. El panel de
-- administración ya los filtra al pintarlos (safeUrl); esto es la segunda barrera.
-- (fotos_enlace ya tenía su propia restricción desde 20261115120000.)
-- Las 84 postulaciones existentes la cumplen (verificado antes de aplicarla).
alter table public.postulaciones drop constraint if exists postulaciones_urls_http;
alter table public.postulaciones add constraint postulaciones_urls_http check (
  (pagina_web is null or pagina_web = '' or pagina_web ~* '^https?://[^[:space:]]+$')
  and (video_url is null or video_url = '' or video_url ~* '^https?://[^[:space:]]+$')
);
