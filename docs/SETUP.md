# Como colocar a Fase 2 no ar (passo a passo)

## 1. Criar o projeto no Supabase (2 minutos)

1. Acesse https://supabase.com e entre com a conta GitHub `giltonvasconcelos`.
2. Clique em **New project**, nome `plataforma-cursos`.
3. Região: **South America (São Paulo)** — `sa-east-1`.
4. Defina uma senha forte para o banco e guarde-a no seu cofre de senhas (não a envie por chat nem a coloque no GitHub).
5. Aguarde o projeto ficar pronto.

## 2. Criar o banco

1. No painel do Supabase, abra **SQL Editor**.
2. Cole todo o conteúdo de `supabase/schema.sql` e clique em **Run**.
3. Depois cole `supabase/seed.sql` e clique em **Run** (configurações + planos). O curso completo entra no passo 5, com `supabase/seed-curso.sql`.
4. Em **Storage**, confirme os buckets criados pelo SQL: `capas` (público), `apostilas` e `certificados` (privados).

## 3. Conectar o site

1. No Supabase, abra **Project Settings → API** e copie a **Project URL** e a chave **anon public**.
2. Cole os dois valores em `assets/config.js` (são valores públicos por desenho; a proteção real é o RLS).
3. Publique a alteração (commit) — o GitHub Actions atualiza o site sozinho.

## 4. Ativar o GitHub Pages

1. No repositório, **Settings → Pages → Build and deployment → Source: GitHub Actions**.
2. O site entra no ar em `https://giltonvasconcelos.github.io/plataforma-cursos/`.

## 5. Virar administrador

1. Abra o site, crie sua conta normalmente (perfil Professor).
2. No SQL Editor do Supabase, rode (trocando o e-mail pelo seu):

```sql
update public.profiles
set role = 'admin'
where id = (select id from auth.users where email = 'SEU-EMAIL');
```

3. Carregue o curso: cole `supabase/seed-curso.sql` no SQL Editor (trocando `SEU-EMAIL` pelo seu e-mail) e clique em **Run**. O curso “Competências Digitais para o Serviço Público” entra como rascunho, com os 5 módulos, aulas e questionários. Revise na área do professor e publique quando aprovar.

## 6. Rotinas automáticas (já incluídas)

- **Anti-pausa:** o workflow `keepalive` consulta o banco a cada 3 dias para o projeto gratuito não pausar por inatividade. Ele lê as variáveis `SUPABASE_URL` e `SUPABASE_ANON_KEY` em **Settings → Secrets and variables → Actions → Variables** — cadastre as duas.
- **Backup semanal:** o workflow `backup` exporta o banco toda segunda-feira. Ele usa o segredo `SUPABASE_DB_URL` (a connection string do Supabase, em **Project Settings → Database**). Cadastre em **Actions → Secrets**. O arquivo fica como artefato do workflow por 90 dias — baixe e guarde uma cópia mensal fora do GitHub.

## 7. E-mail de cadastro (recomendado)

O e-mail padrão do Supabase no plano gratuito é muito limitado. Em **Authentication → SMTP Settings**, conecte um SMTP gratuito (ex.: Resend) para confirmação de cadastro e recuperação de senha funcionarem para todos.
