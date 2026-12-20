-- Migração: Venda de trilhas — individual e pacotes para instituições (20/12/2026)

alter table public.tracks add column if not exists price_cents int not null default 0;
alter table public.enrollments add column if not exists track_id bigint references public.tracks (id) on delete set null;
alter table public.seat_orders add column if not exists track_id bigint references public.tracks (id) on delete cascade;
alter table public.seat_orders alter column course_id drop not null;
alter table public.org_invites add column if not exists track_id bigint references public.tracks (id) on delete cascade;
alter table public.org_access_codes add column if not exists track_id bigint references public.tracks (id) on delete cascade;
alter table public.org_access_codes alter column course_id drop not null;

create table if not exists public.track_orders (
  id bigint generated always as identity primary key,
  track_id bigint not null references public.tracks (id) on delete cascade,
  user_id uuid not null references public.profiles (id) on delete cascade,
  amount_cents int not null default 0,
  status text not null default 'pendente' check (status in ('pendente','confirmado','recusado')),
  created_at timestamptz not null default now(),
  confirmed_at timestamptz
);

create table if not exists public.org_track_seats (
  id bigint generated always as identity primary key,
  org_id bigint not null references public.organizations (id) on delete cascade,
  track_id bigint not null references public.tracks (id) on delete cascade,
  total int not null default 0 check (total >= 0),
  created_at timestamptz not null default now(),
  unique (org_id, track_id)
);

alter table public.track_orders enable row level security;
alter table public.org_track_seats enable row level security;

drop policy if exists "track_orders_select" on public.track_orders;
create policy "track_orders_select" on public.track_orders for select using (user_id = auth.uid() or public.is_admin());
drop policy if exists "track_orders_insert" on public.track_orders;
create policy "track_orders_insert" on public.track_orders for insert with check (user_id = auth.uid());
drop policy if exists "track_orders_admin" on public.track_orders;
create policy "track_orders_admin" on public.track_orders for all using (public.is_admin()) with check (public.is_admin());

drop policy if exists "org_track_seats_select" on public.org_track_seats;
create policy "org_track_seats_select" on public.org_track_seats for select using (public.is_org_member(org_id) or public.is_admin());
drop policy if exists "org_track_seats_admin" on public.org_track_seats;
create policy "org_track_seats_admin" on public.org_track_seats for all using (public.is_admin()) with check (public.is_admin());

create or replace function public.track_seats_used(p_org bigint, p_track bigint)
returns int language sql stable security definer set search_path = public
as $$ select count(distinct user_id)::int from public.enrollments where org_id = p_org and track_id = p_track and status = 'ativa' $$;

create or replace function public.track_seats_available(p_org bigint, p_track bigint)
returns int language sql stable security definer set search_path = public
as $$ select coalesce((select total from public.org_track_seats where org_id = p_org and track_id = p_track), 0) - public.track_seats_used(p_org, p_track) $$;

create or replace function public.enroll_user_in_track(p_user uuid, p_track bigint, p_org bigint, p_payment text)
returns void language plpgsql security definer set search_path = public
as $fn$
begin
  insert into public.enrollments (course_id, user_id, status, payment_status, org_id, track_id)
  select tc.course_id, p_user, 'ativa', p_payment, p_org, p_track
  from public.track_courses tc where tc.track_id = p_track
  on conflict (course_id, user_id) do update
    set status = 'ativa', payment_status = excluded.payment_status,
        org_id = coalesce(excluded.org_id, public.enrollments.org_id), track_id = excluded.track_id;
end $fn$;

create or replace function public.buy_track(p_track bigint)
returns text language plpgsql security definer set search_path = public
as $fn$
declare v_price int;
begin
  select price_cents into v_price from public.tracks where id = p_track and status = 'publicado';
  if v_price is null then return 'nao_encontrada'; end if;
  if v_price = 0 then
    perform public.enroll_user_in_track(auth.uid(), p_track, null, 'gratuito');
    return 'ok';
  end if;
  insert into public.track_orders (track_id, user_id, amount_cents) values (p_track, auth.uid(), v_price);
  return 'pendente';
end $fn$;

create or replace function public.confirm_track_order(p_order bigint)
returns text language plpgsql security definer set search_path = public
as $fn$
declare r record;
begin
  if not public.is_admin() then return 'sem_permissao'; end if;
  select * into r from public.track_orders where id = p_order and status = 'pendente';
  if r is null then return 'nao_encontrado'; end if;
  perform public.enroll_user_in_track(r.user_id, r.track_id, null, 'confirmado');
  update public.track_orders set status = 'confirmado', confirmed_at = now() where id = r.id;
  return 'ok';
end $fn$;

create or replace function public.enroll_with_track_seat(p_track bigint)
returns text language plpgsql security definer set search_path = public
as $fn$
declare v_org bigint;
begin
  select m.org_id into v_org
  from public.org_members m
  join public.organizations o on o.id = m.org_id and o.kind = 'instituicao'
  where m.user_id = auth.uid() and public.track_seats_available(m.org_id, p_track) > 0
  limit 1;
  if v_org is null then return 'sem_assento'; end if;
  perform public.enroll_user_in_track(auth.uid(), p_track, v_org, 'confirmado');
  return 'ok';
end $fn$;

-- Pedidos de vagas passam a aceitar trilha
create or replace function public.confirm_seat_order(p_order bigint)
returns text language plpgsql security definer set search_path = public
as $fn$
declare r record;
begin
  if not public.is_admin() then return 'sem_permissao'; end if;
  select * into r from public.seat_orders where id = p_order and status = 'pendente';
  if r is null then return 'nao_encontrado'; end if;
  if r.track_id is not null then
    insert into public.org_track_seats (org_id, track_id, total) values (r.org_id, r.track_id, r.quantity)
    on conflict (org_id, track_id) do update set total = public.org_track_seats.total + excluded.total;
  else
    insert into public.org_seats (org_id, course_id, total) values (r.org_id, r.course_id, r.quantity)
    on conflict (org_id, course_id) do update set total = public.org_seats.total + excluded.total;
  end if;
  update public.seat_orders set status = 'confirmado', confirmed_at = now() where id = r.id;
  return 'ok';
end $fn$;

-- Convites passam a aceitar trilha
create or replace function public.accept_my_invites()
returns int language plpgsql security definer set search_path = public
as $fn$
declare v_email text; v_count int := 0; r record;
begin
  select email into v_email from auth.users where id = auth.uid();
  if v_email is null then return 0; end if;
  for r in select * from public.org_invites where lower(email) = lower(v_email) and status = 'pendente' loop
    insert into public.org_members (org_id, user_id, role) values (r.org_id, auth.uid(), r.member_role)
    on conflict (org_id, user_id) do nothing;
    if r.track_id is not null and public.track_seats_available(r.org_id, r.track_id) > 0 then
      perform public.enroll_user_in_track(auth.uid(), r.track_id, r.org_id, 'confirmado');
    elsif r.course_id is not null and public.seats_available(r.org_id, r.course_id) > 0 then
      insert into public.enrollments (course_id, user_id, status, payment_status, org_id)
      values (r.course_id, auth.uid(), 'ativa', 'confirmado', r.org_id)
      on conflict (course_id, user_id) do update set org_id = excluded.org_id, status = 'ativa';
    end if;
    update public.org_invites set status = 'aceito' where id = r.id;
    v_count := v_count + 1;
  end loop;
  return v_count;
end $fn$;

-- Códigos passam a aceitar trilha
create or replace function public.redeem_access_code(p_code text)
returns text language plpgsql security definer set search_path = public
as $fn$
declare r record;
begin
  select * into r from public.org_access_codes where upper(code) = upper(trim(p_code)) and active;
  if r is null then return 'invalido'; end if;
  if r.expires_at is not null and r.expires_at < now() then return 'expirado'; end if;
  if r.uses >= r.max_uses then return 'esgotado'; end if;
  if r.track_id is not null then
    if public.track_seats_available(r.org_id, r.track_id) <= 0 then return 'sem_assento'; end if;
    insert into public.org_members (org_id, user_id, role) values (r.org_id, auth.uid(), 'profissional')
    on conflict (org_id, user_id) do nothing;
    perform public.enroll_user_in_track(auth.uid(), r.track_id, r.org_id, 'confirmado');
  else
    if public.seats_available(r.org_id, r.course_id) <= 0 then return 'sem_assento'; end if;
    insert into public.org_members (org_id, user_id, role) values (r.org_id, auth.uid(), 'profissional')
    on conflict (org_id, user_id) do nothing;
    insert into public.enrollments (course_id, user_id, status, payment_status, org_id)
    values (r.course_id, auth.uid(), 'ativa', 'confirmado', r.org_id)
    on conflict (course_id, user_id) do update set org_id = excluded.org_id, status = 'ativa', payment_status = 'confirmado';
  end if;
  update public.org_access_codes set uses = uses + 1 where id = r.id;
  return 'ok';
end $fn$;
