-- ============================================================================
-- Sección «Esto no es una promesa. Ya pasó.» del inicio, editable desde el panel
-- (Ajustes → «Casos reales del inicio», solo administradores).
--
-- Guarda el texto y las 4 cifras en public.configuracion con la clave 'sitio_casos'.
-- El sitio las lee con la clave pública; por eso se abre la lectura anónima SOLO
-- para claves que empiecen por 'sitio_' (el resto, como 'pesos', sigue privado).
-- Si la base no responde, el inicio se queda con el texto que trae el HTML.
--
-- Pegar COMPLETO en Supabase → SQL Editor y ejecutar. Se puede repetir sin daño.
-- NO usar `supabase db push`.
-- ============================================================================
begin;

grant select on public.configuracion to anon;

drop policy if exists "Public can read sitio config" on public.configuracion;
create policy "Public can read sitio config"
  on public.configuracion for select to anon
  using (clave like 'sitio\_%' escape '\');

insert into public.configuracion (clave, valor) values
  ('sitio_casos', $json${"eyebrow": "Casos reales · Edición 4.0", "titulo": "Esto no es una promesa. Ya pasó.", "texto": "Diez emprendimientos del Atlántico ya recibieron capital, mentoría y nueve meses de acompañamiento — y hoy tienen ventas, clientes y empleos nuevos que lo demuestran.", "stats": [{"valor": 99888140, "formato": "dinero", "etiqueta": "Capital de inversión entregado"}, {"valor": 10, "formato": "numero", "etiqueta": "Emprendimientos ganadores incubados"}, {"valor": 87, "formato": "porcentaje", "etiqueta": "Crecimiento en ventas del portafolio"}, {"valor": 72, "formato": "numero", "etiqueta": "Postulaciones válidas (120% de la meta)"}]}$json$::jsonb)
on conflict (clave) do nothing;

select clave from public.configuracion order by clave;
commit;
