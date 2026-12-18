-- Plataforma de Cursos — Fase 2 · Dados iniciais
-- Execute depois de schema.sql. Idempotente: pode rodar de novo sem duplicar.

insert into public.settings (key, value) values
  ('platform_name', 'Plataforma de Cursos'),
  ('tagline', 'Cursos, treinamentos e capacitações com certificado'),
  ('pix_key', ''),
  ('plan_checkout_url', ''),
  ('support_email', '')
on conflict (key) do nothing;

insert into public.plans (slug, name, audience, price_cents, period_label, max_courses, max_students, features, highlight, sort) values
  ('gratuito', 'Professor Gratuito', 'professor', 0, '/mês', 1, 25,
   '["1 curso publicado", "Até 25 alunos", "Aulas em vídeo (YouTube) e links externos", "Apostilas em PDF", "Página pública do curso", "Marca da plataforma visível"]', false, 1),
  ('essencial', 'Professor Essencial', 'professor', 2900, '/mês', 5, 500,
   '["Até 5 cursos", "Até 500 alunos", "Questionários de avaliação", "Certificados de conclusão", "Turmas e grupos de alunos", "Relatórios de progresso", "0% de comissão nas suas vendas"]', true, 2),
  ('pro', 'Professor Pro', 'professor', 7900, '/mês', -1, -1,
   '["Cursos e alunos ilimitados", "Tudo do Essencial", "Página da sua escola com sua marca", "Cupons e promoções com prazo", "Tutor de IA por curso", "Prioridade no catálogo", "0% de comissão nas suas vendas"]', false, 3),
  ('b2b', 'Instituições (B2B)', 'b2b', 0, ' sob consulta', -1, -1,
   '["Turmas fechadas para equipes", "Capacitação de servidores e funcionários", "Relatório de conclusão para o gestor", "Trilhas por competência", "Acompanhamento dedicado"]', false, 4)
on conflict (slug) do nothing;

-- O curso "Competências Digitais para o Serviço Público" é carregado por
-- supabase/seed-curso.sql (módulos, aulas e questionários completos),
-- depois que a conta do administrador existir (docs/SETUP.md, passos 2 e 5).
