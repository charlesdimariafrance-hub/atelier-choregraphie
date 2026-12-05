-- ===== Paso 8 · Bloque A: tablas del armario de danzas =====
-- Cajones (con subcajones), danzas (públicas o trabajos en curso), músicas en partes, código de equipo.
create extension if not exists pgcrypto with schema extensions;
create table if not exists public.armoire_codigo (
  id int primary key default 1 check (id = 1),
  hash text not null,
  cambiado timestamptz not null default now()
);
create table if not exists public.armoire_cajones (
  id uuid primary key default gen_random_uuid(),
  padre uuid references public.armoire_cajones(id) on delete restrict,
  nombre text not null,
  orden int not null default 0,
  creado timestamptz not null default now()
);
create table if not exists public.armoire_danzas (
  id uuid primary key default gen_random_uuid(),
  cajon uuid references public.armoire_cajones(id) on delete restrict,
  publica boolean not null default false,          -- false = trabajo en curso (solo con el código)
  nombre text not null,
  orden int not null default 0,
  proyecto jsonb not null,                         -- el proyecto del taller, sin la música
  creado timestamptz not null default now(),
  modificado timestamptz not null default now()
);
create table if not exists public.armoire_musicas (
  danza uuid not null references public.armoire_danzas(id) on delete cascade,
  seq int not null, parte int not null,
  nombre text, tipo text, datos text not null,     -- MP3 en base64, partes de ~1 MB
  primary key (danza, seq, parte)
);
create table if not exists public.armoire_intentos (momento timestamptz not null default now());
alter table public.armoire_codigo enable row level security;
alter table public.armoire_cajones enable row level security;
alter table public.armoire_danzas enable row level security;
alter table public.armoire_musicas enable row level security;
alter table public.armoire_intentos enable row level security;
revoke all on public.armoire_codigo, public.armoire_cajones, public.armoire_danzas, public.armoire_musicas, public.armoire_intentos from anon, authenticated;

-- ===== Paso 8 · Bloque B: el código de equipo =====
-- ⚠ Reemplace  PONER-AQUI-EL-CODIGO  por el código del equipo (6 caracteres o más) antes de ejecutar.
-- Se puede volver a ejecutar más tarde para poner otro código.
insert into public.armoire_codigo (id, hash) values (1, extensions.crypt('PONER-AQUI-EL-CODIGO', extensions.gen_salt('bf')))
on conflict (id) do update set hash = excluded.hash, cambiado = now();

-- ===== Paso 8 · Bloque C: verificar el código (con freno contra los intentos repetidos) =====
create or replace function public.armoire_ok(p_codigo text) returns boolean
language plpgsql security definer set search_path = public, extensions as $$
declare h text;
begin
  select hash into h from armoire_codigo where id = 1;
  if h is null or coalesce(p_codigo, '') = '' then return false; end if;
  if crypt('PONER-AQUI-EL-CODIGO', h) = h then raise exception 'Falta poner el código de equipo (paso 8, bloque B).'; end if;
  if (select count(*) from armoire_intentos where momento > now() - interval '10 minutes') >= 20 then
    raise exception 'Demasiados intentos. Espere 10 minutos.';
  end if;
  if crypt(p_codigo, h) = h then return true; end if;
  insert into armoire_intentos default values;
  delete from armoire_intentos where momento < now() - interval '1 hour';
  perform pg_sleep(1);
  return false;
end $$;

create or replace function public.armoire_entrar(p_codigo text) returns boolean
language sql security definer set search_path = public as $$ select armoire_ok(p_codigo) $$;

create or replace function public.armoire_cambiar_codigo(p_actual text, p_nuevo text) returns void
language plpgsql security definer set search_path = public, extensions as $$
begin
  if length(coalesce(p_nuevo, '')) < 6 then raise exception 'El código debe tener al menos 6 caracteres.'; end if;
  if not armoire_ok(p_actual) then raise exception 'Código incorrecto.'; end if;
  update armoire_codigo set hash = crypt(p_nuevo, gen_salt('bf')), cambiado = now() where id = 1;
end $$;

-- ===== Paso 8 · Bloque D: leer (todos ven lo público; con el código, también los trabajos en curso) =====
-- tipo = cheondanse-projet-1 (plano visto desde arriba) o portee-laban-v27 (partitura Laban).
create or replace function public.armoire_lista(p_codigo text default null) returns jsonb
language plpgsql security definer set search_path = public as $$
declare todo boolean := p_codigo is not null and armoire_ok(p_codigo);
begin
  return jsonb_build_object(
    'equipo', todo,
    'cajones', coalesce((select jsonb_agg(jsonb_build_object('id', c.id, 'padre', c.padre, 'nombre', c.nombre, 'orden', c.orden)
                 order by c.orden, c.nombre) from armoire_cajones c), '[]'::jsonb),
    'danzas', coalesce((select jsonb_agg(jsonb_build_object('id', d.id, 'cajon', d.cajon, 'publica', d.publica, 'nombre', d.nombre,
                 'orden', d.orden, 'modificado', d.modificado,
                 'tipo', coalesce(d.proyecto->>'format', ''),
                 'secuencias', coalesce(jsonb_array_length(d.proyecto->'list'), 1),
                 'musica', exists (select 1 from armoire_musicas m where m.danza = d.id))
                 order by d.orden, d.nombre) from armoire_danzas d where d.publica or todo), '[]'::jsonb));
end $$;

create or replace function public.armoire_danza(p_id uuid, p_codigo text default null) returns jsonb
language plpgsql security definer set search_path = public as $$
declare d armoire_danzas;
begin
  select * into d from armoire_danzas where id = p_id;
  if d.id is null or (not d.publica and not armoire_ok(p_codigo)) then raise exception 'Danza no encontrada.'; end if;
  return jsonb_build_object('id', d.id, 'nombre', d.nombre, 'proyecto', d.proyecto,
    'musicas', coalesce((select jsonb_agg(jsonb_build_object('seq', seq, 'partes', n, 'nombre', nombre, 'tipo', tipo))
      from (select seq, count(*) n, min(nombre) nombre, min(tipo) tipo from armoire_musicas where danza = d.id group by seq) x), '[]'::jsonb));
end $$;

create or replace function public.armoire_musica(p_id uuid, p_seq int, p_parte int, p_codigo text default null) returns text
language plpgsql security definer set search_path = public as $$
begin
  if not exists (select 1 from armoire_danzas where id = p_id and (publica or armoire_ok(p_codigo))) then raise exception 'Danza no encontrada.'; end if;
  return (select datos from armoire_musicas where danza = p_id and seq = p_seq and parte = p_parte);
end $$;

-- ===== Paso 8 · Bloque E: guardar el trabajo (con el código) =====
create or replace function public.armoire_guardar(p_codigo text, p_id uuid, p_nombre text, p_proyecto jsonb) returns uuid
language plpgsql security definer set search_path = public as $$
declare nid uuid;
begin
  if not armoire_ok(p_codigo) then raise exception 'Código incorrecto.'; end if;
  if coalesce(trim(p_nombre), '') = '' then raise exception 'Falta el nombre.'; end if;
  if p_id is not null and exists (select 1 from armoire_danzas where id = p_id) then
    update armoire_danzas set nombre = left(trim(p_nombre), 120), proyecto = p_proyecto, modificado = now() where id = p_id;
    delete from armoire_musicas where danza = p_id;     -- la música se vuelve a enviar después
    return p_id;
  end if;
  insert into armoire_danzas (nombre, proyecto) values (left(trim(p_nombre), 120), p_proyecto) returning id into nid;
  return nid;
end $$;

create or replace function public.armoire_poner_musica(p_codigo text, p_id uuid, p_seq int, p_parte int, p_nombre text, p_tipo text, p_datos text) returns void
language plpgsql security definer set search_path = public as $$
begin
  if not armoire_ok(p_codigo) then raise exception 'Código incorrecto.'; end if;
  if length(p_datos) > 1500000 then raise exception 'Parte demasiado grande.'; end if;
  insert into armoire_musicas (danza, seq, parte, nombre, tipo, datos) values (p_id, p_seq, p_parte, left(p_nombre, 200), left(p_tipo, 60), p_datos)
  on conflict (danza, seq, parte) do update set datos = excluded.datos, nombre = excluded.nombre, tipo = excluded.tipo;
end $$;

-- ===== Paso 8 · Bloque F: ordenar el armario (con el código) =====
create or replace function public.armoire_ordenar_danza(p_codigo text, p_id uuid, p_cajon uuid, p_publica boolean, p_nombre text default null) returns void
language plpgsql security definer set search_path = public as $$
begin
  if not armoire_ok(p_codigo) then raise exception 'Código incorrecto.'; end if;
  if p_publica and p_cajon is null then raise exception 'Elija un cajón para mostrar la danza a todos.'; end if;
  update armoire_danzas set cajon = p_cajon, publica = p_publica,
    nombre = coalesce(nullif(left(trim(p_nombre), 120), ''), nombre), modificado = now() where id = p_id;
end $$;

create or replace function public.armoire_borrar_danza(p_codigo text, p_id uuid) returns void
language plpgsql security definer set search_path = public as $$
begin
  if not armoire_ok(p_codigo) then raise exception 'Código incorrecto.'; end if;
  delete from armoire_danzas where id = p_id;
end $$;

create or replace function public.armoire_cajon(p_codigo text, p_id uuid, p_padre uuid, p_nombre text) returns uuid
language plpgsql security definer set search_path = public as $$
declare nid uuid;
begin
  if not armoire_ok(p_codigo) then raise exception 'Código incorrecto.'; end if;
  if coalesce(trim(p_nombre), '') = '' then raise exception 'Falta el nombre.'; end if;
  if p_id is null then
    insert into armoire_cajones (padre, nombre) values (p_padre, left(trim(p_nombre), 80)) returning id into nid; return nid;
  end if;
  update armoire_cajones set nombre = left(trim(p_nombre), 80) where id = p_id; return p_id;
end $$;

-- ===== Paso 8 · Bloque G: borrar un cajón vacío, ordenar, permisos =====
create or replace function public.armoire_borrar_cajon(p_codigo text, p_id uuid) returns void
language plpgsql security definer set search_path = public as $$
begin
  if not armoire_ok(p_codigo) then raise exception 'Código incorrecto.'; end if;
  if exists (select 1 from armoire_cajones where padre = p_id) or exists (select 1 from armoire_danzas where cajon = p_id) then
    raise exception 'El cajón no está vacío: saque primero sus danzas y subcajones.';
  end if;
  delete from armoire_cajones where id = p_id;
end $$;

create or replace function public.armoire_mover(p_codigo text, p_tipo text, p_id uuid, p_orden int) returns void
language plpgsql security definer set search_path = public as $$
begin
  if not armoire_ok(p_codigo) then raise exception 'Código incorrecto.'; end if;
  if p_tipo = 'cajon' then update armoire_cajones set orden = p_orden where id = p_id;
  else update armoire_danzas set orden = p_orden where id = p_id; end if;
end $$;

revoke execute on function public.armoire_ok(text) from public, anon, authenticated;
grant execute on function public.armoire_entrar(text), public.armoire_cambiar_codigo(text, text), public.armoire_lista(text),
  public.armoire_danza(uuid, text), public.armoire_musica(uuid, int, int, text), public.armoire_guardar(text, uuid, text, jsonb),
  public.armoire_poner_musica(text, uuid, int, int, text, text, text), public.armoire_ordenar_danza(text, uuid, uuid, boolean, text),
  public.armoire_borrar_danza(text, uuid), public.armoire_cajon(text, uuid, uuid, text), public.armoire_borrar_cajon(text, uuid),
  public.armoire_mover(text, text, uuid, int) to anon, authenticated;
