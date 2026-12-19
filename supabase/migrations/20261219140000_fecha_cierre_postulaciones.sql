-- Fecha y hora exacta en que cerró la convocatoria. El panel marca como «Tardía» toda
-- postulación creada después (el 19 dic llegaron 2 después del cierre del 18 dic).
-- Medianoche de Colombia (UTC-5) entre el 18 y el 19 dic = 2026-12-19 05:00 UTC.
-- Para la próxima edición, basta con actualizar este valor.
alter table public.convocatoria_ajustes add column if not exists cierre_postulaciones timestamptz;
comment on column public.convocatoria_ajustes.cierre_postulaciones is 'Momento en que cierra la convocatoria. El panel marca como «Tardía» toda postulación creada después.';
update public.convocatoria_ajustes set cierre_postulaciones = '2026-12-19 05:00:00+00' where id = 1 and cierre_postulaciones is null;
