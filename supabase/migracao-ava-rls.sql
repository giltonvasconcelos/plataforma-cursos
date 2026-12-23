-- ============================================================
-- AVA — Fechamento de RLS (preparado em 22/12/2026)
-- RODAR GUIADO no SQL Editor do Supabase (produção), com Gilton.
-- Antes: rode o PASSO 0 e confira as políticas atuais.
-- ============================================================

-- PASSO 0 (diagnóstico, só leitura): políticas atuais das tabelas sensíveis
select tablename, policyname, cmd, qual, with_check
from pg_policies
where schemaname = 'public'
  and tablename in ('profiles','lessons','quiz_questions','quiz_attempts',
                    'lesson_progress','certificates','enrollments')
order by tablename, policyname;

-- ------------------------------------------------------------
-- 1) profiles: hoje qualquer um lê todos (inclusive document/CNPJ).
--    Novo: só o próprio, admin, ou perfil de professor com curso publicado
--    (nome/escola aparecem no catálogo).
-- ------------------------------------------------------------
drop policy if exists "profiles_select" on public.profiles;
create policy "profiles_select" on public.profiles for select
  using (
    id = auth.uid()
    or public.is_admin()
    or exists (select 1 from public.courses c
               where c.owner_id = profiles.id and c.status = 'publicado')
  );

-- ------------------------------------------------------------
-- 2) lessons: conteúdo só matriculado/dono/admin ou prévia de curso publicado.
--    (Remove qualquer política permissiva extra que exista ao vivo.)
-- ------------------------------------------------------------
drop policy if exists "lessons_select" on public.lessons;
create policy "lessons_select" on public.lessons for select
  using (
    exists (
      select 1 from public.modules m
      join public.courses c on c.id = m.course_id
      where m.id = module_id
        and (c.owner_id = auth.uid() or public.is_admin()
             or public.is_enrolled(c.id)
             or (c.status = 'publicado' and is_preview))
    )
  );

-- ------------------------------------------------------------
-- 3) public_lessons (vitrine): NÃO expor external_url de apostila
--    para visitante. Só títulos/tipo/prévia.
-- ------------------------------------------------------------
create or replace view public.public_lessons as
  select l.id, l.module_id, l.title, l.kind, l.is_preview, l.position,
         case when l.is_preview then l.external_url else '' end as external_url
  from public.lessons l
  join public.modules m on m.id = l.module_id
  join public.courses c on c.id = m.course_id
  where c.status = 'publicado';
grant select on public.public_lessons to anon, authenticated;

-- ------------------------------------------------------------
-- 4) quiz_questions: só matriculado/dono/admin (gabarito incluso).
-- ------------------------------------------------------------
drop policy if exists "quiz_select" on public.quiz_questions;
create policy "quiz_select" on public.quiz_questions for select
  using (exists (select 1 from public.lessons l
                 join public.modules m on m.id = l.module_id
                 where l.id = lesson_id
                   and (public.course_owner(m.course_id) = auth.uid()
                        or public.is_admin()
                        or public.is_enrolled(m.course_id))));

-- ------------------------------------------------------------
-- 5) lesson_progress / quiz_attempts: só grava quem está matriculado
--    no curso da aula (impede progresso/nota forjados sem matrícula).
-- ------------------------------------------------------------
drop policy if exists "progress_write" on public.lesson_progress;
create policy "progress_write" on public.lesson_progress for all
  using (user_id = auth.uid())
  with check (user_id = auth.uid()
    and exists (select 1 from public.lessons l
                join public.modules m on m.id = l.module_id
                where l.id = lesson_id and public.is_enrolled(m.course_id)));

drop policy if exists "attempts_insert" on public.quiz_attempts;
create policy "attempts_insert" on public.quiz_attempts for insert
  with check (user_id = auth.uid()
    and exists (select 1 from public.lessons l
                join public.modules m on m.id = l.module_id
                where l.id = lesson_id and public.is_enrolled(m.course_id)));

-- ------------------------------------------------------------
-- 6) certificates: só emite quem concluiu 100% das aulas do curso
--    (questionário só conclui com nota >= 6,0 pela aplicação).
-- ------------------------------------------------------------
drop policy if exists "cert_insert" on public.certificates;
create policy "cert_insert" on public.certificates for insert
  with check (
    user_id = auth.uid()
    and public.is_enrolled(course_id)
    and not exists (
      select 1 from public.lessons l
      join public.modules m on m.id = l.module_id
      where m.course_id = certificates.course_id
        and not exists (select 1 from public.lesson_progress p
                        where p.lesson_id = l.id and p.user_id = auth.uid())
    )
  );

-- ------------------------------------------------------------
-- 7) enrollments: aluno só cria matrícula própria; curso pago nasce
--    'pendente' (nunca 'ativa' direto pelo cliente).
-- ------------------------------------------------------------
drop policy if exists "enroll_insert" on public.enrollments;
create policy "enroll_insert" on public.enrollments for insert
  with check (
    user_id = auth.uid()
    and exists (select 1 from public.courses c
                where c.id = course_id and c.status = 'publicado'
                  and ((c.price_cents = 0 and status = 'ativa')
                       or (c.price_cents > 0 and status = 'pendente')))
  );

-- Conferência final
select tablename, policyname, cmd from pg_policies
where schemaname = 'public'
  and tablename in ('profiles','lessons','quiz_questions','quiz_attempts',
                    'lesson_progress','certificates','enrollments')
order by tablename, policyname;
