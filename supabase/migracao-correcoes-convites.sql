-- Correções (20/12/2026): convites — política sem acesso a auth.users e aceite só com matrícula

drop policy if exists "org_invites_select" on public.org_invites;
create policy "org_invites_select" on public.org_invites for select
  using (public.is_org_admin(org_id) or public.is_admin() or lower(email) = lower(coalesce(auth.jwt() ->> 'email', '')));

create or replace function public.accept_my_invites()
returns int language plpgsql security definer set search_path = public
as $fn$
declare v_email text; v_count int := 0; r record; v_enrolled boolean;
begin
  select email into v_email from auth.users where id = auth.uid();
  if v_email is null then return 0; end if;
  for r in select * from public.org_invites where lower(email) = lower(v_email) and status = 'pendente' loop
    insert into public.org_members (org_id, user_id, role) values (r.org_id, auth.uid(), r.member_role)
    on conflict (org_id, user_id) do nothing;
    v_enrolled := false;
    if r.track_id is not null then
      if public.track_seats_available(r.org_id, r.track_id) > 0 then
        perform public.enroll_user_in_track(auth.uid(), r.track_id, r.org_id, 'confirmado');
        v_enrolled := true;
      end if;
    elsif r.course_id is not null then
      if public.seats_available(r.org_id, r.course_id) > 0 then
        insert into public.enrollments (course_id, user_id, status, payment_status, org_id)
        values (r.course_id, auth.uid(), 'ativa', 'confirmado', r.org_id)
        on conflict (course_id, user_id) do update set org_id = excluded.org_id, status = 'ativa';
        v_enrolled := true;
      end if;
    else
      v_enrolled := true;
    end if;
    if v_enrolled then
      update public.org_invites set status = 'aceito' where id = r.id;
      v_count := v_count + 1;
    end if;
  end loop;
  return v_count;
end $fn$;
