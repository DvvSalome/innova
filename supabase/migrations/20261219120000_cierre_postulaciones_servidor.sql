-- ============================================================================
-- Innova Social 5.0 — cierre real de las postulaciones (en el servidor)
--
-- Hasta hoy el formulario solo se cerraba en la página: el navegador inserta directo en
-- `postulaciones` y sube archivos al bucket `postulaciones`, y la base aceptaba ambas cosas
-- siempre. Quien llamara a la API a mano podía postularse después del cierre (el 19 dic
-- llegaron 2 postulaciones así).
--
-- Esto agrega un ajuste `convocatoria_ajustes.postulaciones_abiertas` y hace que las dos
-- políticas públicas de escritura lo exijan:
--   · insert en public.postulaciones
--   · subida de documentos al bucket `postulaciones` (conserva el formato exacto de ruta
--     <uuid>/<cedula|rut|recibo_triple_a|soporte_ventas_1..4>.<pdf|jpg|jpeg|png>, que ya
--     estaba en producción pero no en las migraciones)
-- Falla CERRADO: si la fila del ajuste no existe, las postulaciones están cerradas.
--
-- Nace CERRADO. Para reabrir (como administrador, en el SQL Editor):
--   update public.convocatoria_ajustes set postulaciones_abiertas = true, actualizado = now() where id = 1;
-- y volver a ponerlo en false para cerrar. También hay que cambiar el interruptor de la
-- página (cierre-postulaciones.js → abiertas = true).
--
-- Va en una transacción; se puede volver a ejecutar sin reabrir ni cerrar nada por sorpresa.
-- ============================================================================

begin;

create table if not exists public.convocatoria_ajustes (
  id integer primary key default 1 check (id = 1),
  postulaciones_abiertas boolean not null default false,
  actualizado timestamptz not null default now()
);
comment on table public.convocatoria_ajustes is 'Una sola fila (id = 1). postulaciones_abiertas manda sobre el formulario público y la subida de documentos.';

insert into public.convocatoria_ajustes (id, postulaciones_abiertas) values (1, false)
on conflict (id) do nothing;

alter table public.convocatoria_ajustes enable row level security;
revoke all on public.convocatoria_ajustes from anon, authenticated;
grant select on public.convocatoria_ajustes to anon, authenticated;
grant update (postulaciones_abiertas, actualizado) on public.convocatoria_ajustes to authenticated;

drop policy if exists "Todos ven si las postulaciones están abiertas" on public.convocatoria_ajustes;
create policy "Todos ven si las postulaciones están abiertas"
  on public.convocatoria_ajustes for select to anon, authenticated using (true);

drop policy if exists "Solo admins cambian el estado de la convocatoria" on public.convocatoria_ajustes;
create policy "Solo admins cambian el estado de la convocatoria"
  on public.convocatoria_ajustes for update to authenticated
  using (public.is_admin()) with check (public.is_admin());

create or replace function public.postulaciones_abiertas()
returns boolean
language sql stable
set search_path = public
as $$
  select coalesce((select postulaciones_abiertas from public.convocatoria_ajustes where id = 1), false);
$$;
revoke all on function public.postulaciones_abiertas() from public;
grant execute on function public.postulaciones_abiertas() to anon, authenticated;

-- 1. Insertar la postulación.
drop policy if exists "Anyone can submit a postulación" on public.postulaciones;
create policy "Anyone can submit a postulación"
  on public.postulaciones for insert
  to anon, authenticated
  with check (
    estado = 'postulado'
    and user_id is null
    and orden_desempate is null
    and nota_desempate is null
    and public.postulaciones_abiertas()
  );

-- 2. Subir los documentos.
drop policy if exists "Anyone can upload postulación documents" on storage.objects;
create policy "Anyone can upload postulación documents"
  on storage.objects for insert
  to anon, authenticated
  with check (
    bucket_id = 'postulaciones'
    and public.postulaciones_abiertas()
    and name ~ '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/(cedula|rut|recibo_triple_a|soporte_ventas_[1-4])\.(pdf|jpg|jpeg|png)$'
  );

commit;
