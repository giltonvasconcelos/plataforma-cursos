// Configuração pública da plataforma.
// A URL e a chave "anon" do Supabase são públicas por desenho:
// quem protege os dados é o RLS (veja supabase/schema.sql).
// A chave secreta (service_role) NUNCA deve entrar aqui nem no GitHub.
//
// Preencha após criar o projeto no Supabase (docs/SETUP.md, passo 3).
export const SUPABASE_URL = "";       // ex.: "https://abcdefgh.supabase.co"
export const SUPABASE_ANON_KEY = "";  // chave "anon public" do projeto

export const PLATFORM_NAME = "Plataforma de Cursos";
export const PLATFORM_TAGLINE = "Cursos, treinamentos e capacitações com certificado";
