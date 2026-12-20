-- Migração: Trilhas de aprendizagem + Apostilas no Drive (20/12/2026)

create table if not exists public.tracks (
  id bigint generated always as identity primary key,
  owner_id uuid not null references public.profiles (id) on delete cascade,
  slug text unique not null,
  title text not null,
  subtitle text default '',
  description text default '',
  category text default '',
  cover_url text default '',
  status text not null default 'rascunho' check (status in ('rascunho','publicado','arquivado')),
  featured boolean not null default false,
  created_at timestamptz not null default now()
);

create table if not exists public.track_courses (
  track_id bigint not null references public.tracks (id) on delete cascade,
  course_id bigint not null references public.courses (id) on delete cascade,
  position int not null default 0,
  required boolean not null default true,
  primary key (track_id, course_id)
);

create table if not exists public.track_certificates (
  id bigint generated always as identity primary key,
  track_id bigint not null references public.tracks (id) on delete cascade,
  user_id uuid not null references public.profiles (id) on delete cascade,
  code text unique not null default ('TRILHA-' || encode(gen_random_bytes(5), 'hex')),
  issued_at timestamptz not null default now(),
  unique (track_id, user_id)
);

alter table public.tracks enable row level security;
alter table public.track_courses enable row level security;
alter table public.track_certificates enable row level security;

drop policy if exists "tracks_select" on public.tracks;
create policy "tracks_select" on public.tracks for select using (status = 'publicado' or owner_id = auth.uid() or public.is_admin());
drop policy if exists "tracks_write" on public.tracks;
create policy "tracks_write" on public.tracks for all
  using (public.is_admin() or (owner_id = auth.uid() and public.my_role() = 'professor'))
  with check (public.is_admin() or (owner_id = auth.uid() and public.my_role() = 'professor'));

drop policy if exists "track_courses_select" on public.track_courses;
create policy "track_courses_select" on public.track_courses for select
  using (exists (select 1 from public.tracks t where t.id = track_id and (t.status = 'publicado' or t.owner_id = auth.uid() or public.is_admin())));
drop policy if exists "track_courses_write" on public.track_courses;
create policy "track_courses_write" on public.track_courses for all
  using (public.is_admin() or exists (select 1 from public.tracks t where t.id = track_id and t.owner_id = auth.uid()))
  with check (public.is_admin() or exists (select 1 from public.tracks t where t.id = track_id and t.owner_id = auth.uid()));

drop policy if exists "track_certs_select" on public.track_certificates;
create policy "track_certs_select" on public.track_certificates for select using (user_id = auth.uid() or public.is_admin());
drop policy if exists "track_certs_insert" on public.track_certificates;
create policy "track_certs_insert" on public.track_certificates for insert with check (user_id = auth.uid());

create or replace function public.issue_track_certificate(p_track bigint)
returns text language plpgsql security definer set search_path = public
as $fn$
declare v_missing int; v_code text;
begin
  select count(*) into v_missing
  from public.track_courses tc
  where tc.track_id = p_track and tc.required
    and not exists (select 1 from public.certificates c where c.course_id = tc.course_id and c.user_id = auth.uid());
  if v_missing > 0 then return 'incompleto:' || v_missing; end if;
  insert into public.track_certificates (track_id, user_id) values (p_track, auth.uid())
  on conflict (track_id, user_id) do nothing;
  select code into v_code from public.track_certificates where track_id = p_track and user_id = auth.uid();
  return 'ok:' || v_code;
end $fn$;

create or replace function public.verify_track_certificate(p_code text)
returns table (student_name text, track_title text, issued_at timestamptz)
language sql stable security definer set search_path = public
as $$ select p.full_name, t.title, tc.issued_at
      from public.track_certificates tc
      join public.profiles p on p.id = tc.user_id
      join public.tracks t on t.id = tc.track_id
      where tc.code = p_code $$;

-- Trilha inicial: Servidor Digital
insert into public.tracks (owner_id, slug, title, subtitle, description, category, status, featured)
select id, 'servidor-digital', 'Servidor Digital',
  'Trilha de competências digitais para quem trabalha no serviço público',
  'Uma trilha de aprendizagem no estilo dos programas de capacitação continuada: cursos em sequência, do uso seguro do digital à proteção de dados e à transparência, com certificado ao concluir cada curso e certificado da trilha ao final.',
  'Serviço Público', 'publicado', true
from public.profiles where role = 'admin'
on conflict (slug) do nothing;

insert into public.track_courses (track_id, course_id, position, required)
select t.id, c.id, 1, true
from public.tracks t, public.courses c
where t.slug = 'servidor-digital' and c.slug = 'competencias-digitais-servico-publico'
on conflict (track_id, course_id) do nothing;

-- Apostilas no Drive: uma aula de apostila ao fim de cada módulo (posições 1 a 5)
delete from public.lessons l using public.modules m, public.courses c
where l.module_id = m.id and m.course_id = c.id
  and c.slug = 'competencias-digitais-servico-publico' and l.kind = 'apostila';

insert into public.lessons (module_id, title, kind, external_url, position)
select m.id, 'Apostila do Módulo ' || m.position || ' (PDF)', 'apostila',
  case m.position
    when 1 then 'https://drive.google.com/file/d/1rGu-O7ikTFkm2xt8abCZCELUPL8NZKLW/view?usp=drivesdk'
    when 2 then 'https://drive.google.com/file/d/1ihZOO8zfevHMXLWqT6W8mdzB0ssd-QTx/view?usp=drivesdk'
    when 3 then 'https://drive.google.com/file/d/1cYiDL7xEyprHN9uzVAFB-YCZFlWPPvv_/view?usp=drivesdk'
    when 4 then 'https://drive.google.com/file/d/1CUTYrS8f-3sLhXv4y3oeRK-xO5dBbMeQ/view?usp=drivesdk'
    when 5 then 'https://drive.google.com/file/d/1g7c1-GGXFdW4F2dlhyhUGGqo_zc-XAQS/view?usp=drivesdk'
  end, 90 + m.position
from public.modules m join public.courses c on c.id = m.course_id
where c.slug = 'competencias-digitais-servico-publico' and m.position between 1 and 5;

-- Visão pública das aulas passa a expor o link das apostilas
create or replace view public.public_lessons as
select l.id, l.module_id, l.title, l.kind, l.is_preview, l.position,
  case when l.kind = 'apostila' then l.external_url else '' end as external_url
from public.lessons l
join public.modules m on m.id = l.module_id
join public.courses c on c.id = m.course_id
where c.status = 'publicado';
