-- ============================================================================
-- Innova Social 5.0 — cronograma ajustado (1 dic 2026)
--
--   1  Lanzamiento y convocatoria      4 – 18 dic (cierra 18 dic, 12:00 m)
--   2  Entrevistas a preseleccionados  21 – 22 dic
--   3  Comité de elección              23 dic
--   4  Reconocimiento a seleccionados  29 dic (pasan al Bootcamp)
--   5  Bootcamps y encuentros          11 – 15 ene 2027
--   6  Presentación Pitch              12 – 15 ene 2027
--   7  Ceremonia de ganadores          19 ene 2027
--   8  Incubación y plan de inversión  19 ene – 15 jul 2027
--
-- Pegar COMPLETO en Supabase → SQL Editor y ejecutar (transacción: todo o nada).
-- Reemplaza las filas de etapas_convocatoria; la página las lee de esta tabla.
-- NO usar `supabase db push`.
-- ============================================================================
begin;

select orden, nombre, fechas_texto from public.etapas_convocatoria order by orden, created_at;

delete from public.etapas_convocatoria;

insert into public.etapas_convocatoria (nombre, fechas_texto, orden, icono, descripcion) values
  ('Lanzamiento y convocatoria',       '4 – 18 dic',            1, 'lanzamiento', 'Abre el viernes 4 de diciembre y cierra el 18 de diciembre a las 12:00 m.'),
  ('Entrevistas a preseleccionados',   '21 – 22 dic',           2, 'preseleccion', null),
  ('Comité de elección',               '23 dic',                3, 'preseleccion', null),
  ('Reconocimiento a seleccionados',   '29 dic',                4, 'ceremonia',   'Reconocimiento a los seleccionados que pasan al Bootcamp.'),
  ('Bootcamps y encuentros híbridos',  '11 – 15 ene 2027',      5, 'bootcamp',    null),
  ('Presentación Pitch',               '12 – 15 ene 2027',      6, 'pitch',       null),
  ('Ceremonia de ganadores',           '19 ene 2027',           7, 'ceremonia',   null),
  ('Incubación y plan de inversión',   '19 ene – 15 jul 2027',  8, 'incubacion',  null);

select orden, nombre, fechas_texto from public.etapas_convocatoria order by orden;
commit;
