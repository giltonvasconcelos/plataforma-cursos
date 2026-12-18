-- Usuários de teste da plataforma (professor1 e aluno1)
-- Executar DEPOIS de schema.sql, seed.sql e seed-curso.sql,
-- e depois de criar as contas no Auth (script criar-usuarios-teste.py
-- ou Dashboard > Authentication > Users > Add user).
-- Idempotente: pode rodar mais de uma vez sem duplicar.

-- 1) Confirma os e-mails de teste (contas criadas via API ficam pendentes)
update auth.users
set email_confirmed_at = coalesce(email_confirmed_at, now())
where email in ('professor1@plataforma.test', 'aluno1@plataforma.test');

-- 2) Garante os perfis com os papéis corretos
insert into public.profiles (id, full_name, role)
select id, 'Professor de Teste', 'professor'
from auth.users where email = 'professor1@plataforma.test'
on conflict (id) do update set role = 'professor', full_name = 'Professor de Teste';

insert into public.profiles (id, full_name, role)
select id, 'Aluno de Teste', 'aluno'
from auth.users where email = 'aluno1@plataforma.test'
on conflict (id) do update set role = 'aluno', full_name = 'Aluno de Teste';

-- 3) Matricula o aluno1 no curso de teste (se a carga do curso já rodou)
insert into public.enrollments (course_id, user_id, status, payment_status)
select c.id, u.id, 'ativa', 'gratuito'
from public.courses c
cross join auth.users u
where c.slug = 'competencias-digitais-servico-publico'
  and u.email = 'aluno1@plataforma.test'
on conflict (course_id, user_id) do nothing;

-- Conferência
select u.email, p.full_name, p.role
from auth.users u
join public.profiles p on p.id = u.id
where u.email in ('professor1@plataforma.test', 'aluno1@plataforma.test');
