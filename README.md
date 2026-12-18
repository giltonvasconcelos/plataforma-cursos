# Plataforma de Cursos — Fase 2

Versão pública da plataforma de cursos de Gilton Vasconcelos: site estático hospedado no **GitHub Pages** e backend no **Supabase** (PostgreSQL + Auth + Storage + Edge Functions), com custo zero nos planos gratuitos.

## Arquitetura

- `index.html` + `assets/` — site (catálogo público, páginas de curso, login/cadastro, áreas do aluno, do professor e do administrador). Sem etapa de build: HTML/CSS/JS modular servido direto pelo Pages.
- `supabase/schema.sql` — tabelas, funções e políticas de segurança (RLS). A segurança dos dados vem do RLS: cada usuário só acessa o que o seu perfil permite.
- `supabase/seed.sql` — planos iniciais e o curso “Competências Digitais para o Serviço Público” em rascunho.
- `.github/workflows/` — publicação automática no Pages, consulta anti-pausa do Supabase e backup semanal do banco.

## Segurança

- A chave pública (`anon key`) fica em `assets/config.js` — ela é pública por desenho; quem protege os dados é o RLS.
- A chave secreta (`service_role`) **nunca** entra neste repositório nem no site. Ela vive só nos segredos das Edge Functions do Supabase.
- Senhas são gerenciadas pelo Supabase Auth (hash), nunca armazenadas aqui.

## Como colocar no ar

Veja `docs/SETUP.md` — são 4 passos: criar o projeto Supabase (região São Paulo), executar o SQL, preencher `assets/config.js` e ativar o Pages.

## Etapas

- **2.0 Fundação** (esta): repositório, banco com RLS, catálogo público e login.
- **2.1 Áreas**: aluno (matrícula, aulas, progresso) e professor (cursos, módulos, questionários).
- **2.2 Administração**: painel do admin, planos, Pix manual, leads, cupons, turmas.
- **2.3 Certificação**: certificado em PDF com verificação pública.
- **2.4 Automação**: Mercado Pago e tutor de IA.
- **2.5 Presença**: domínio próprio e SEO.
