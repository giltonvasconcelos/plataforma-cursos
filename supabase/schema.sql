-- Plataforma de Cursos — Fase 2 · Schema + RLS
-- Execute no SQL Editor do Supabase (projeto na região sa-east-1 / São Paulo).
-- Segurança: Row Level Security em todas as tabelas. A chave pública (anon)
-- só enxerga o que as políticas abaixo permitem.

create extension if not exists pgcrypto;

-- ============ Perfis e planos ============

create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  full_name text not null default '',
  role text not null default 'aluno' check (role in ('admin', 'professor', 'aluno')),
  school text default '',
  bio text default '',
  created_at timestamptz not null default now()
);

create table public.plans (
  id bigint generated always as identity primary key,
  slug text unique not null,
  name text not null,
  audience text not null default 'professor' check (audience in ('professor', 'b2b')),
  price_cents int not null default 0,
  period_label text not null default '/mês',
  max_courses int not null default 1,      -- -1 = ilimitado
  max_students int not null default 25,    -- -1 = ilimitado
  features jsonb not null default '[]',
  highlight boolean not null default false,
  active boolean not null default true,
  sort int not null default 0
);

create table public.subscriptions (
  id bigint generated always as identity primary key,
  user_id uuid not null references public.profiles (id) on delete cascade,
  plan_id bigint not null references public.plans (id),
  status text not null default 'pendente' check (status in ('pendente', 'ativa', 'cancelada', 'expirada')),
  started_at timestamptz,
  expires_at timestamptz,
  created_at timestamptz not null default now()
);

-- ============ Cursos ============

create table public.courses (
  id bigint generated always as identity primary key,
  owner_id uuid not null references public.profiles (id) on delete cascade,
  slug text unique not null,
  title text not null,
  subtitle text default '',
  description text default '',
  category text default '',
  cover_url text default '',
  price_cents int not null default 0,
  status text not null default 'rascunho' check (status in ('rascunho', 'publicado', 'arquivado')),
  featured boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.modules (
  id bigint generated always as identity primary key,
  course_id bigint not null references public.courses (id) on delete cascade,
  title text not null,
  position int not null default 0
);

create table public.lessons (
  id bigint generated always as identity primary key,
  module_id bigint not null references public.modules (id) on delete cascade,
  title text not null,
  kind text not null default 'video' check (kind in ('video', 'texto', 'link', 'apostila', 'questionario')),
  youtube_id text default '',
  body text default '',
  external_url text default '',
  file_path text default '',          -- caminho no bucket privado "apostilas"
  is_preview boolean not null default false,
  position int not null default 0
);

create table public.quiz_questions (
  id bigint generated always as identity primary key,
  lesson_id bigint not null references public.lessons (id) on delete cascade,
  question text not null,
  options jsonb not null default '[]',   -- ["A", "B", "C", "D"]
  correct_index int not null default 0,
  position int not null default 0
);

create table public.quiz_attempts (
  id bigint generated always as identity primary key,
  lesson_id bigint not null references public.lessons (id) on delete cascade,
  user_id uuid not null references public.profiles (id) on delete cascade,
  score int not null default 0,
  total int not null default 0,
  passed boolean not null default false,
  created_at timestamptz not null default now()
);

-- ============ Alunos ============

create table public.enrollments (
  id bigint generated always as identity primary key,
  course_id bigint not null references public.courses (id) on delete cascade,
  user_id uuid not null references public.profiles (id) on delete cascade,
  status text not null default 'ativa' check (status in ('pendente', 'ativa', 'cancelada')),
  payment_status text not null default 'gratuito' check (payment_status in ('gratuito', 'pendente', 'confirmado')),
  created_at timestamptz not null default now(),
  unique (course_id, user_id)
);

create table public.lesson_progress (
  lesson_id bigint not null references public.lessons (id) on delete cascade,
  user_id uuid not null references public.profiles (id) on delete cascade,
  completed_at timestamptz not null default now(),
  primary key (lesson_id, user_id)
);

create table public.certificates (
  id bigint generated always as identity primary key,
  course_id bigint not null references public.courses (id) on delete cascade,
  user_id uuid not null references public.profiles (id) on delete cascade,
  code text unique not null default encode(gen_random_bytes(6), 'hex'),
  issued_at timestamptz not null default now(),
  unique (course_id, user_id)
);

create table public.turmas (
  id bigint generated always as identity primary key,
  course_id bigint not null references public.courses (id) on delete cascade,
  name text not null,
  created_at timestamptz not null default now()
);

create table public.turma_members (
  turma_id bigint not null references public.turmas (id) on delete cascade,
  user_id uuid not null references public.profiles (id) on delete cascade,
  primary key (turma_id, user_id)
);

-- ============ Comercial ============

create table public.coupons (
  id bigint generated always as identity primary key,
  owner_id uuid not null references public.profiles (id) on delete cascade,
  course_id bigint references public.courses (id) on delete cascade,  -- null = todos os cursos do professor
  code text not null,
  percent_off int not null check (percent_off between 1 and 100),
  active boolean not null default true,
  expires_at timestamptz,
  unique (owner_id, code)
);

create table public.leads (
  id bigint generated always as identity primary key,
  course_id bigint references public.courses (id) on delete set null,
  name text not null,
  email text not null,
  phone text default '',
  message text default '',
  status text not null default 'novo' check (status in ('novo', 'contatado', 'convertido')),
  created_at timestamptz not null default now()
);

create table public.payments (
  id bigint generated always as identity primary key,
  user_id uuid references public.profiles (id) on delete set null,
  course_id bigint references public.courses (id) on delete set null,
  subscription_id bigint references public.subscriptions (id) on delete set null,
  amount_cents int not null,
  method text not null default 'pix_manual',
  status text not null default 'pendente' check (status in ('pendente', 'confirmado', 'recusado')),
  provider_ref text default '',
  created_at timestamptz not null default now(),
  confirmed_at timestamptz
);

create table public.notifications (
  id bigint generated always as identity primary key,
  user_id uuid references public.profiles (id) on delete cascade,  -- null = administração
  title text not null,
  body text default '',
  read_at timestamptz,
  created_at timestamptz not null default now()
);

create table public.settings (
  key text primary key,
  value text not null default ''
);

-- ============ Funções auxiliares ============

create or replace function public.is_admin()
returns boolean
language sql stable security definer set search_path = public
as $$ select exists (select 1 from public.profiles where id = auth.uid() and role = 'admin') $$;

create or replace function public.my_role()
returns text
language sql stable security definer set search_path = public
as $$ select role from public.profiles where id = auth.uid() $$;

create or replace function public.course_owner(cid bigint)
returns uuid
language sql stable security definer set search_path = public
as $$ select owner_id from public.courses where id = cid $$;

create or replace function public.is_enrolled(cid bigint)
returns boolean
language sql stable security definer set search_path = public
as $$
  select exists (
    select 1 from public.enrollments
    where course_id = cid and user_id = auth.uid() and status = 'ativa'
  )
$$;

-- Cria o perfil automaticamente no cadastro (papel vem dos metadados; admin nunca por cadastro)
create or replace function public.handle_new_user()
returns trigger
language plpgsql security definer set search_path = public
as $$
begin
  insert into public.profiles (id, full_name, role)
  values (
    new.id,
    coalesce(new.raw_user_meta_data ->> 'full_name', ''),
    case when new.raw_user_meta_data ->> 'role' = 'professor' then 'professor' else 'aluno' end
  );
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- Visão pública das aulas (só títulos; conteúdo fica protegido na tabela lessons)
create or replace view public.public_lessons as
select l.id, l.module_id, l.title, l.kind, l.is_preview, l.position
from public.lessons l
join public.modules m on m.id = l.module_id
join public.courses c on c.id = m.course_id
where c.status = 'publicado';

-- ============ RLS ============

alter table public.profiles enable row level security;
alter table public.plans enable row level security;
alter table public.subscriptions enable row level security;
alter table public.courses enable row level security;
alter table public.modules enable row level security;
alter table public.lessons enable row level security;
alter table public.quiz_questions enable row level security;
alter table public.quiz_attempts enable row level security;
alter table public.enrollments enable row level security;
alter table public.lesson_progress enable row level security;
alter table public.certificates enable row level security;
alter table public.turmas enable row level security;
alter table public.turma_members enable row level security;
alter table public.coupons enable row level security;
alter table public.leads enable row level security;
alter table public.payments enable row level security;
alter table public.notifications enable row level security;
alter table public.settings enable row level security;

-- profiles: leitura pública básica (nome do professor), escrita só do dono; admin tudo
create policy "profiles_select" on public.profiles for select using (true);
create policy "profiles_update_own" on public.profiles for update using (id = auth.uid()) with check (id = auth.uid());
create policy "profiles_admin_all" on public.profiles for all using (public.is_admin()) with check (public.is_admin());

-- plans/settings: leitura pública, escrita do admin
create policy "plans_select" on public.plans for select using (active or public.is_admin());
create policy "plans_admin" on public.plans for all using (public.is_admin()) with check (public.is_admin());
create policy "settings_select" on public.settings for select using (true);
create policy "settings_admin" on public.settings for all using (public.is_admin()) with check (public.is_admin());

-- subscriptions: dono lê e cria; admin decide
create policy "subs_select" on public.subscriptions for select using (user_id = auth.uid() or public.is_admin());
create policy "subs_insert" on public.subscriptions for insert with check (user_id = auth.uid());
create policy "subs_admin" on public.subscriptions for all using (public.is_admin()) with check (public.is_admin());

-- courses: publicado é público; dono e admin gerenciam
create policy "courses_select" on public.courses for select
  using (status = 'publicado' or owner_id = auth.uid() or public.is_admin());
create policy "courses_insert" on public.courses for insert
  with check (owner_id = auth.uid() and public.my_role() in ('professor', 'admin'));
create policy "courses_update" on public.courses for update
  using (owner_id = auth.uid() or public.is_admin())
  with check (owner_id = auth.uid() or public.is_admin());
create policy "courses_delete" on public.courses for delete
  using (owner_id = auth.uid() or public.is_admin());

-- modules: títulos acompanham a visibilidade do curso
create policy "modules_select" on public.modules for select
  using (exists (select 1 from public.courses c where c.id = course_id and (c.status = 'publicado' or c.owner_id = auth.uid() or public.is_admin())));
create policy "modules_write" on public.modules for all
  using (public.course_owner(course_id) = auth.uid() or public.is_admin())
  with check (public.course_owner(course_id) = auth.uid() or public.is_admin());

-- lessons (conteúdo): só matriculado, dono, admin ou aula de prévia
create policy "lessons_select" on public.lessons for select
  using (
    exists (
      select 1 from public.modules m
      join public.courses c on c.id = m.course_id
      where m.id = module_id
        and (c.owner_id = auth.uid() or public.is_admin() or public.is_enrolled(c.id) or (c.status = 'publicado' and is_preview))
    )
  );
create policy "lessons_write" on public.lessons for all
  using (exists (select 1 from public.modules m where m.id = module_id and (public.course_owner(m.course_id) = auth.uid() or public.is_admin())))
  with check (exists (select 1 from public.modules m where m.id = module_id and (public.course_owner(m.course_id) = auth.uid() or public.is_admin())));

-- quiz: questões sem gabarito para o aluno é tratado na aplicação (2.1 usa função);
-- leitura das questões: matriculado/dono/admin. Escrita: dono/admin.
create policy "quiz_select" on public.quiz_questions for select
  using (exists (select 1 from public.lessons l join public.modules m on m.id = l.module_id
                 where l.id = lesson_id and (public.course_owner(m.course_id) = auth.uid() or public.is_admin() or public.is_enrolled(m.course_id))));
create policy "quiz_write" on public.quiz_questions for all
  using (exists (select 1 from public.lessons l join public.modules m on m.id = l.module_id
                 where l.id = lesson_id and (public.course_owner(m.course_id) = auth.uid() or public.is_admin())))
  with check (exists (select 1 from public.lessons l join public.modules m on m.id = l.module_id
                 where l.id = lesson_id and (public.course_owner(m.course_id) = auth.uid() or public.is_admin())));

create policy "attempts_select" on public.quiz_attempts for select
  using (user_id = auth.uid() or public.is_admin()
         or exists (select 1 from public.lessons l join public.modules m on m.id = l.module_id
                    where l.id = lesson_id and public.course_owner(m.course_id) = auth.uid()));
create policy "attempts_insert" on public.quiz_attempts for insert with check (user_id = auth.uid());

-- enrollments: aluno cria a sua; professor do curso e admin veem/confirmam
create policy "enroll_select" on public.enrollments for select
  using (user_id = auth.uid() or public.course_owner(course_id) = auth.uid() or public.is_admin());
create policy "enroll_insert" on public.enrollments for insert with check (user_id = auth.uid());
create policy "enroll_update" on public.enrollments for update
  using (public.course_owner(course_id) = auth.uid() or public.is_admin())
  with check (public.course_owner(course_id) = auth.uid() or public.is_admin());

create policy "progress_select" on public.lesson_progress for select
  using (user_id = auth.uid() or public.is_admin()
         or exists (select 1 from public.lessons l join public.modules m on m.id = l.module_id
                    where l.id = lesson_id and public.course_owner(m.course_id) = auth.uid()));
create policy "progress_write" on public.lesson_progress for all
  using (user_id = auth.uid()) with check (user_id = auth.uid());

-- certificates: dono lê; verificação pública por código usa a função abaixo
create policy "cert_select" on public.certificates for select
  using (user_id = auth.uid() or public.course_owner(course_id) = auth.uid() or public.is_admin());
create policy "cert_insert" on public.certificates for insert with check (user_id = auth.uid());

create or replace function public.verify_certificate(p_code text)
returns table (student_name text, course_title text, issued_at timestamptz)
language sql stable security definer set search_path = public
as $$
  select p.full_name, c.title, ct.issued_at
  from public.certificates ct
  join public.profiles p on p.id = ct.user_id
  join public.courses c on c.id = ct.course_id
  where ct.code = p_code
$$;

-- turmas: dono do curso gerencia; membro lê a sua
create policy "turmas_select" on public.turmas for select
  using (public.course_owner(course_id) = auth.uid() or public.is_admin()
         or exists (select 1 from public.turma_members tm where tm.turma_id = id and tm.user_id = auth.uid()));
create policy "turmas_write" on public.turmas for all
  using (public.course_owner(course_id) = auth.uid() or public.is_admin())
  with check (public.course_owner(course_id) = auth.uid() or public.is_admin());
create policy "turma_members_select" on public.turma_members for select
  using (user_id = auth.uid() or public.is_admin()
         or exists (select 1 from public.turmas t where t.id = turma_id and public.course_owner(t.course_id) = auth.uid()));
create policy "turma_members_write" on public.turma_members for all
  using (public.is_admin() or exists (select 1 from public.turmas t where t.id = turma_id and public.course_owner(t.course_id) = auth.uid()))
  with check (public.is_admin() or exists (select 1 from public.turmas t where t.id = turma_id and public.course_owner(t.course_id) = auth.uid()));

-- coupons: dono gerencia; aluno valida código na matrícula (leitura de ativos)
create policy "coupons_select" on public.coupons for select using (active or owner_id = auth.uid() or public.is_admin());
create policy "coupons_write" on public.coupons for all
  using (owner_id = auth.uid() or public.is_admin())
  with check (owner_id = auth.uid() or public.is_admin());

-- leads: qualquer visitante pode deixar contato; leitura do dono do curso/admin
create policy "leads_insert" on public.leads for insert with check (true);
create policy "leads_select" on public.leads for select
  using (public.is_admin() or (course_id is not null and public.course_owner(course_id) = auth.uid()));
create policy "leads_update" on public.leads for update
  using (public.is_admin() or (course_id is not null and public.course_owner(course_id) = auth.uid()))
  with check (public.is_admin() or (course_id is not null and public.course_owner(course_id) = auth.uid()));

-- payments: dono lê/cria; admin confirma
create policy "payments_select" on public.payments for select using (user_id = auth.uid() or public.is_admin());
create policy "payments_insert" on public.payments for insert with check (user_id = auth.uid());
create policy "payments_admin" on public.payments for all using (public.is_admin()) with check (public.is_admin());

-- notifications: dono lê e marca; admin vê as da administração (user_id null)
create policy "notif_select" on public.notifications for select
  using (user_id = auth.uid() or (user_id is null and public.is_admin()));
create policy "notif_update" on public.notifications for update
  using (user_id = auth.uid() or (user_id is null and public.is_admin()))
  with check (user_id = auth.uid() or (user_id is null and public.is_admin()));
create policy "notif_insert" on public.notifications for insert with check (public.is_admin());

-- ============ Storage ============

insert into storage.buckets (id, name, public) values
  ('capas', 'capas', true),
  ('apostilas', 'apostilas', false),
  ('certificados', 'certificados', false)
on conflict (id) do nothing;

-- capas: leitura pública; escrita de professor/admin na própria pasta (primeiro segmento = uid)
create policy "capas_read" on storage.objects for select using (bucket_id = 'capas');
create policy "capas_write" on storage.objects for insert
  with check (bucket_id = 'capas' and (storage.foldername(name))[1] = auth.uid()::text);
create policy "capas_update" on storage.objects for update
  using (bucket_id = 'capas' and (storage.foldername(name))[1] = auth.uid()::text);
create policy "capas_delete" on storage.objects for delete
  using (bucket_id = 'capas' and (storage.foldername(name))[1] = auth.uid()::text);

-- apostilas/certificados: privados; dono da pasta gerencia; aluno acessa por URL assinada gerada após checagem de matrícula (2.1)
create policy "privados_write" on storage.objects for insert
  with check (bucket_id in ('apostilas', 'certificados') and (storage.foldername(name))[1] = auth.uid()::text);
create policy "privados_read_own" on storage.objects for select
  using (bucket_id in ('apostilas', 'certificados') and ((storage.foldername(name))[1] = auth.uid()::text or public.is_admin()));
create policy "privados_delete" on storage.objects for delete
  using (bucket_id in ('apostilas', 'certificados') and (storage.foldername(name))[1] = auth.uid()::text);
