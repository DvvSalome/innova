-- ============================================================================
-- Preseleccionados con acceso a cursos + audiencia por curso
--
-- Flujo: postulado → preseleccionado (correo con acceso, cursos de preseleccionados)
--        → participante (bootcamp) → ganador (correo de bienvenida, cursos de ganadores).
--
--  1. Nuevo rol de cuenta «preseleccionado» (ve solo los cursos de su audiencia).
--  2. correos_enviados admite el tipo «bienvenida_preseleccionado».
--  3. cursos.audiencia: 'ganador' (por defecto: no cambia lo que ya hay publicado),
--     'preseleccionado' o 'ambos'. Se suma a la visibilidad existente (todos / cohorte /
--     emprendimiento): hay que cumplir las dos.
--  4. Los recursos sueltos (sin curso) siguen siendo solo para ganadores; los de un
--     curso se ven si el curso es visible para quien consulta.
--
-- Pegar COMPLETO en Supabase → SQL Editor y ejecutar. Va en una transacción. Se puede
-- repetir sin daño. NO usar `supabase db push`.
-- Después hay que DESPLEGAR la función de correos (supabase functions deploy correos):
-- sin eso el botón «Autorizar preseleccionado» responde «Acción desconocida».
-- ============================================================================
begin;

-- 1. Rol
alter table public.profiles drop constraint if exists profiles_role_check;
alter table public.profiles add constraint profiles_role_check
  check (role in ('admin', 'editor', 'evaluador', 'beneficiario', 'preseleccionado', 'pendiente'));

-- 2. Tipo de correo (se reemplaza cualquier check que mire la columna tipo)
do $$
declare c record;
begin
  for c in
    select conname from pg_constraint
    where conrelid = 'public.correos_enviados'::regclass and contype = 'c'
      and pg_get_constraintdef(oid) ilike '%tipo%'
  loop
    execute format('alter table public.correos_enviados drop constraint %I', c.conname);
  end loop;
end $$;
alter table public.correos_enviados add constraint correos_enviados_tipo_check
  check (tipo in ('nueva_postulacion', 'confirmacion_postulante', 'bienvenida_preseleccionado', 'bienvenida_ganador', 'invitacion_equipo'));

-- 3. Audiencia del curso
alter table public.cursos
  add column if not exists audiencia text not null default 'ganador'
  check (audiencia in ('ganador', 'preseleccionado', 'ambos'));
comment on column public.cursos.audiencia is 'Quién lo ve: ganador (rol beneficiario), preseleccionado o ambos. Se combina con visibilidad.';

drop policy if exists "Beneficiarios can view active cursos" on public.cursos;
create policy "Beneficiarios can view active cursos"
  on public.cursos for select to authenticated
  using (
    activo and (
      public.is_staff()
      or (
        (
          not solo_beneficiarios
          or (audiencia in ('ganador', 'ambos') and public.user_role() = 'beneficiario')
          or (audiencia in ('preseleccionado', 'ambos') and public.user_role() = 'preseleccionado')
        )
        and (
          visibilidad = 'todos'
          or (visibilidad = 'cohorte' and cohorte is not null
              and cohorte = (select pr.cohorte from public.profiles pr where pr.id = auth.uid()))
          or (visibilidad = 'emprendimiento' and exists (
              select 1 from public.postulaciones po where po.id = cursos.postulacion_id and po.user_id = auth.uid()))
        )
      )
    )
  );

-- 4. Recursos
drop policy if exists "Beneficiarios can view recursos of visible cursos" on public.recursos;
create policy "Beneficiarios can view recursos of visible cursos"
  on public.recursos for select to authenticated
  using (
    activo
    and (
      public.is_staff()
      or (curso_id is null and (not solo_beneficiarios or public.user_role() = 'beneficiario'))
      or (curso_id is not null and exists (select 1 from public.cursos c where c.id = recursos.curso_id))
    )
  );

select role, count(*) from public.profiles group by role order by role;
commit;
