-- Migração: Professor PJ + Instituições com assentos (20/12/2026)
-- Execute no SQL Editor do Supabase. Idempotente onde possível.

-- ============ Campos PJ no perfil ============
alter table public.profiles add column if not exists account_type text not null default 'pf' check (account_type in ('pf','pj'));
alter table public.profiles add column if not exists document text default '';

-- ============ Organizações ============
create table if not exists public.organizations (
  id bigint generated always as identity primary key,
  kind text not null check (kind in ('empresa_professor','instituicao')),
  name text not null,
  trade_name text default '',
  cnpj text default '',
  owner_id uuid not null references public.profiles (id) on delete cascade,
  created_at timestamptz not null default now()
);

create table if not exists public.org_members (
  org_id bigint not null references public.organizations (id) on delete cascade,
  user_id uuid not null references public.profiles (id) on delete cascade,
  role text not null default 'profissional' check (role in ('admin','instrutor','profissional')),
  created_at timestamptz not null default now(),
  primary key (org_id, user_id)
);

create table if not exists public.org_seats (
  id bigint generated always as identity primary key,
  org_id bigint not null references public.organizations (id) on delete cascade,
  course_id bigint not null references public.courses (id) on delete cascade,
  total int not null default 0 check (total >= 0),
  created_at timestamptz not null default now(),
  unique (org_id, course_id)
);

create table if not exists public.org_invites (
  id bigint generated always as identity primary key,
  org_id bigint not null references public.organizations (id) on delete cascade,
  course_id bigint references public.courses (id) on delete cascade,
  email text not null,
  member_role text not null default 'profissional' check (member_role in ('admin','instrutor','profissional')),
  status text not null default 'pendente' check (status in ('pendente','aceito','revogado')),
  created_by uuid references public.profiles (id) on delete set null,
  created_at timestamptz not null default now()
);

create table if not exists public.org_access_codes (
  id bigint generated always as identity primary key,
  org_id bigint not null references public.organizations (id) on delete cascade,
  course_id bigint not null references public.courses (id) on delete cascade,
  code text unique not null,
  max_uses int not null default 1 check (max_uses >= 1),
  uses int not null default 0,
  active boolean not null default true,
  expires_at timestamptz,
  created_at timestamptz not null default now()
);

create table if not exists public.seat_orders (
  id bigint generated always as identity primary key,
  org_id bigint not null references public.organizations (id) on delete cascade,
  course_id bigint not null references public.courses (id) on delete cascade,
  quantity int not null check (quantity >= 1),
  status text not null default 'pendente' check (status in ('pendente','confirmado','recusado')),
  created_at timestamptz not null default now(),
  confirmed_at timestamptz
);

alter table public.enrollments add column if not exists org_id bigint references public.organizations (id) on delete set null;
alter table public.courses add column if not exists org_id bigint references public.organizations (id) on delete set null;

-- ============ Funções auxiliares ============
create or replace function public.is_org_member(p_org bigint)
returns boolean language sql stable security definer set search_path = public
as $$ select exists (select 1 from public.org_members where org_id = p_org and user_id = auth.uid()) $$;

create or replace function public.is_org_admin(p_org bigint)
returns boolean language sql stable security definer set search_path = public
as $$ select exists (select 1 from public.org_members where org_id = p_org and user_id = auth.uid() and role = 'admin') or public.is_admin() $$;

create or replace function public.seats_used(p_org bigint, p_course bigint)
returns int language sql stable security definer set search_path = public
as $$ select count(*)::int from public.enrollments where org_id = p_org and course_id = p_course and status = 'ativa' $$;

create or replace function public.seats_available(p_org bigint, p_course bigint)
returns int language sql stable security definer set search_path = public
as $$ select coalesce((select total from public.org_seats where org_id = p_org and course_id = p_course), 0) - public.seats_used(p_org, p_course) $$;

-- Cria organização e torna o criador admin (usado no cadastro PJ e na área da instituição)
create or replace function public.create_organization(p_kind text, p_name text, p_trade_name text, p_cnpj text)
returns bigint language plpgsql security definer set search_path = public
as $$
declare v_id bigint;
begin
  if auth.uid() is null then raise exception 'Faça login para criar a organização.'; end if;
  if p_kind not in ('empresa_professor','instituicao') then raise exception 'Tipo de organização inválido.'; end if;
  insert into public.organizations (kind, name, trade_name, cnpj, owner_id)
  values (p_kind, p_name, coalesce(p_trade_name,''), coalesce(p_cnpj,''), auth.uid())
  returning id into v_id;
  insert into public.org_members (org_id, user_id, role) values (v_id, auth.uid(), 'admin');
  update public.profiles set account_type = 'pj', document = coalesce(nullif(p_cnpj,''), document) where id = auth.uid();
  return v_id;
end $$;

-- Aceita convites pendentes para o e-mail do usuário logado (chamada após login)
create or replace function public.accept_my_invites()
returns int language plpgsql security definer set search_path = public
as $$
declare v_email text; v_count int := 0; r record;
begin
  select email into v_email from auth.users where id = auth.uid();
  if v_email is null then return 0; end if;
  for r in select * from public.org_invites where lower(email) = lower(v_email) and status = 'pendente' loop
    insert into public.org_members (org_id, user_id, role) values (r.org_id, auth.uid(), r.member_role)
    on conflict (org_id, user_id) do nothing;
    if r.course_id is not null and public.seats_available(r.org_id, r.course_id) > 0 then
      insert into public.enrollments (course_id, user_id, status, payment_status, org_id)
      values (r.course_id, auth.uid(), 'ativa', 'confirmado', r.org_id)
      on conflict (course_id, user_id) do update set org_id = excluded.org_id, status = 'ativa';
    end if;
    update public.org_invites set status = 'aceito' where id = r.id;
    v_count := v_count + 1;
  end loop;
  return v_count;
end $$;

-- Matrícula usando assento da instituição (valida vínculo e vaga)
create or replace function public.enroll_with_seat(p_course bigint)
returns text language plpgsql security definer set search_path = public
as $$
declare v_org bigint;
begin
  select m.org_id into v_org
  from public.org_members m
  join public.organizations o on o.id = m.org_id and o.kind = 'instituicao'
  where m.user_id = auth.uid() and public.seats_available(m.org_id, p_course) > 0
  limit 1;
  if v_org is null then return 'sem_assento'; end if;
  insert into public.enrollments (course_id, user_id, status, payment_status, org_id)
  values (p_course, auth.uid(), 'ativa', 'confirmado', v_org)
  on conflict (course_id, user_id) do update set org_id = excluded.org_id, status = 'ativa', payment_status = 'confirmado';
  return 'ok';
end $$;

-- Resgate de código de acesso em lote
create or replace function public.redeem_access_code(p_code text)
returns text language plpgsql security definer set search_path = public
as $$
declare r record;
begin
  select * into r from public.org_access_codes where upper(code) = upper(trim(p_code)) and active;
  if r is null then return 'invalido'; end if;
  if r.expires_at is not null and r.expires_at < now() then return 'expirado'; end if;
  if r.uses >= r.max_uses then return 'esgotado'; end if;
  if public.seats_available(r.org_id, r.course_id) <= 0 then return 'sem_assento'; end if;
  insert into public.org_members (org_id, user_id, role) values (r.org_id, auth.uid(), 'profissional')
  on conflict (org_id, user_id) do nothing;
  insert into public.enrollments (course_id, user_id, status, payment_status, org_id)
  values (r.course_id, auth.uid(), 'ativa', 'confirmado', r.org_id)
  on conflict (course_id, user_id) do update set org_id = excluded.org_id, status = 'ativa', payment_status = 'confirmado';
  update public.org_access_codes set uses = uses + 1 where id = r.id;
  return 'ok';
end $$;

-- Confirma pedido de assentos (admin da plataforma) e credita as vagas
create or replace function public.confirm_seat_order(p_order bigint)
returns text language plpgsql security definer set search_path = public
as $$
declare r record;
begin
  if not public.is_admin() then return 'sem_permissao'; end if;
  select * into r from public.seat_orders where id = p_order and status = 'pendente';
  if r is null then return 'nao_encontrado'; end if;
  insert into public.org_seats (org_id, course_id, total) values (r.org_id, r.course_id, r.quantity)
  on conflict (org_id, course_id) do update set total = public.org_seats.total + excluded.total;
  update public.seat_orders set status = 'confirmado', confirmed_at = now() where id = r.id;
  return 'ok';
end $$;

-- ============ RLS ============
alter table public.organizations enable row level security;
alter table public.org_members enable row level security;
alter table public.org_seats enable row level security;
alter table public.org_invites enable row level security;
alter table public.org_access_codes enable row level security;
alter table public.seat_orders enable row level security;

drop policy if exists "orgs_select" on public.organizations;
create policy "orgs_select" on public.organizations for select using (public.is_org_member(id) or public.is_admin());
drop policy if exists "orgs_insert" on public.organizations;
create policy "orgs_insert" on public.organizations for insert with check (owner_id = auth.uid());
drop policy if exists "orgs_update" on public.organizations;
create policy "orgs_update" on public.organizations for update using (public.is_org_admin(id)) with check (public.is_org_admin(id));

drop policy if exists "org_members_select" on public.org_members;
create policy "org_members_select" on public.org_members for select using (public.is_org_member(org_id) or public.is_admin());
drop policy if exists "org_members_write" on public.org_members;
create policy "org_members_write" on public.org_members for all using (public.is_org_admin(org_id)) with check (public.is_org_admin(org_id));

drop policy if exists "org_seats_select" on public.org_seats;
create policy "org_seats_select" on public.org_seats for select using (public.is_org_member(org_id) or public.is_admin());
drop policy if exists "org_seats_admin" on public.org_seats;
create policy "org_seats_admin" on public.org_seats for all using (public.is_admin()) with check (public.is_admin());

drop policy if exists "org_invites_select" on public.org_invites;
create policy "org_invites_select" on public.org_invites for select
  using (public.is_org_admin(org_id) or public.is_admin() or lower(email) = lower(coalesce((select email from auth.users where id = auth.uid()), '')));
drop policy if exists "org_invites_write" on public.org_invites;
create policy "org_invites_write" on public.org_invites for all using (public.is_org_admin(org_id)) with check (public.is_org_admin(org_id));

drop policy if exists "org_codes_select" on public.org_access_codes;
create policy "org_codes_select" on public.org_access_codes for select using (public.is_org_admin(org_id) or public.is_admin());
drop policy if exists "org_codes_write" on public.org_access_codes;
create policy "org_codes_write" on public.org_access_codes for all using (public.is_org_admin(org_id)) with check (public.is_org_admin(org_id));

drop policy if exists "seat_orders_select" on public.seat_orders;
create policy "seat_orders_select" on public.seat_orders for select using (public.is_org_admin(org_id) or public.is_admin());
drop policy if exists "seat_orders_insert" on public.seat_orders;
create policy "seat_orders_insert" on public.seat_orders for insert with check (public.is_org_admin(org_id));
drop policy if exists "seat_orders_admin" on public.seat_orders;
create policy "seat_orders_admin" on public.seat_orders for all using (public.is_admin()) with check (public.is_admin());

-- Painel da instituição: admin da org enxerga matrículas/progresso/certificados dos membros
drop policy if exists "enroll_org_admin_select" on public.enrollments;
create policy "enroll_org_admin_select" on public.enrollments for select
  using (org_id is not null and public.is_org_admin(org_id));
drop policy if exists "progress_org_admin_select" on public.lesson_progress;
create policy "progress_org_admin_select" on public.lesson_progress for select
  using (exists (select 1 from public.enrollments e where e.user_id = lesson_progress.user_id and e.org_id is not null and public.is_org_admin(e.org_id)));
drop policy if exists "cert_org_admin_select" on public.certificates;
create policy "cert_org_admin_select" on public.certificates for select
  using (exists (select 1 from public.enrollments e where e.user_id = certificates.user_id and e.org_id is not null and public.is_org_admin(e.org_id)));
