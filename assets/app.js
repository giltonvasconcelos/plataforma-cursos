const { createClient } = window.supabase; // cliente vendorizado (assets/supabase-umd.js), sem dependência de CDN
import { SUPABASE_URL, SUPABASE_ANON_KEY, PLATFORM_NAME, PLATFORM_TAGLINE } from "./config.js";
import { EXTRA_QUESTIONS, FIXACAO } from "./quiz-extra.js?v=20261226-ava52";
import { CURSOS_EM_BREVE } from "./catalogo.js?v=20261226-ava52";
import { MODELO_DETALHE } from "./modelo-detalhe.js?v=20261226-ava52";
import { DIAG_ORDEM, modeloDiagnostico, modeloIntro, modeloIdosos, modeloIA, modeloSocio, modeloErroLeitura, dashboardHtml, ligarBotoesDashboard } from "./dashboards-admin.js?v=20261230-dash2";

const app = document.getElementById("app");
const topnav = document.getElementById("topnav");
const configured = Boolean(SUPABASE_URL && SUPABASE_ANON_KEY);
const supabase = configured ? createClient(SUPABASE_URL, SUPABASE_ANON_KEY) : null;

let session = null;
let profile = null;
let myOrgs = []; // [{ org_id, role, org: {id, kind, name, trade_name, cnpj} }]

document.getElementById("platform-name").textContent = PLATFORM_NAME;
document.getElementById("platform-tagline").textContent = PLATFORM_TAGLINE;
const footerName = document.getElementById("footer-name"); if (footerName) footerName.textContent = PLATFORM_NAME;
document.title = PLATFORM_NAME;

const esc = (s) =>
  String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

const money = (cents) =>
  cents === 0 ? "Gratuito" : (cents / 100).toLocaleString("pt-BR", { style: "currency", currency: "BRL" });

function toast(msg) {
  const t = document.getElementById("toast");
  t.textContent = msg;
  t.hidden = false;
  setTimeout(() => (t.hidden = true), 4200);
}

function renderNav() {
  if (!session) {
    topnav.innerHTML = `
      <a href="#/">Início</a>
      <a href="#/cursos">Cursos</a>
      <a href="#/trilhas">Programas</a>
      <a href="#/planos">Para professores</a>
      <a href="#/entrar">Entrar</a>`;
    return;
  }
  const role = profile?.role || "aluno";
  const isInstAdmin = myOrgs.some((m) => m.org?.kind === "instituicao" && m.role === "admin");
  topnav.innerHTML = `
    <a href="#/cursos">Cursos</a>
    <a href="#/trilhas">Programas</a>
    ${role === "admin" ? '<a href="#/admin">Administração</a>' : ""}
    ${role === "professor" || role === "admin" ? '<a href="#/professor">Professor</a>' : ""}
    ${isInstAdmin || role === "admin" ? '<a href="#/instituicao">Instituição</a>' : ""}
    ${role !== "admin" ? '<a href="#/minha-area">Minha área</a>' : ""}
    <a href="#/suporte">Suporte</a>
    <a href="#" id="nav-logout">Sair</a>`;
  document.getElementById("nav-logout").addEventListener("click", async (e) => {
    e.preventDefault();
    await supabase.auth.signOut();
    location.hash = "#/";
  });
}

async function loadProfile() {
  profile = null;
  myOrgs = [];
  if (!session) return;
  const { data } = await supabase.from("profiles").select("*").eq("id", session.user.id).single();
  profile = data;
  // Nome vazio (contas criadas fora do cadastro): completa a partir dos metadados
  const metaName = session.user.user_metadata?.full_name || session.user.user_metadata?.nome;
  if (profile && !profile.full_name && metaName) {
    const { data: upd } = await supabase.from("profiles").update({ full_name: metaName }).eq("id", session.user.id).select().single();
    if (upd) profile = upd;
  }
  // Aceita convites de instituições/empresas pendentes para este e-mail
  try { await supabase.rpc("accept_my_invites"); } catch (_) {}
  const { data: orgs } = await supabase
    .from("org_members")
    .select("org_id, role, org:organizations(id, kind, name, trade_name, cnpj)")
    .eq("user_id", session.user.id);
  myOrgs = orgs || [];
}

function validCnpj(raw) {
  const c = String(raw || "").replace(/\D/g, "");
  if (c.length !== 14 || /^(\d)\1+$/.test(c)) return false;
  const calc = (len) => {
    let sum = 0, pos = len - 7;
    for (let i = len; i >= 1; i--) { sum += Number(c[len - i]) * pos--; if (pos < 2) pos = 9; }
    const r = sum % 11;
    return r < 2 ? 0 : 11 - r;
  };
  return calc(12) === Number(c[12]) && calc(13) === Number(c[13]);
}

const fmtCnpj = (raw) => {
  const c = String(raw || "").replace(/\D/g, "");
  return c.length === 14 ? `${c.slice(0,2)}.${c.slice(2,5)}.${c.slice(5,8)}/${c.slice(8,12)}-${c.slice(12)}` : raw;
};

// ---------- Página inicial pública + catálogo ----------
const FEATURED_SLUG = "competencias-digitais-servico-publico";
const PLAN_AUDIENCE = {
  gratuito: "Para começar: publique seu primeiro curso e teste a plataforma sem custo.",
  essencial: "Para professores com turmas em andamento que precisam de mais espaço e alunos.",
  pro: "Para quem oferece muitos cursos e não quer limites de cursos nem de alunos.",
  b2b: "Para escolas, empresas e órgãos públicos que capacitam equipes inteiras.",
};

const PLANO_CAPA = {
  gratuito: ["assets/paginas/plano-gratuito.svg", "Professora publicando o primeiro curso on-line para uma turma pequena"],
  essencial: ["assets/paginas/plano-essencial.svg", "Professor acompanhando turmas e progresso dos alunos no notebook"],
  pro: ["assets/paginas/plano-pro.svg", "Professora gravando aula para muitos alunos, com painel de progresso"],
  b2b: ["assets/paginas/plano-b2b.svg", "Equipe de instituição capacitando-se junta, com gestora acompanhando o progresso"],
};
// Copy enxugada (ava57): só recursos que já existem na plataforma.
// A lista vinda do banco anunciava comissão 0%, cupons, tutor de IA,
// página com marca e prioridade no catálogo — nada disso existe ainda.
const PLANO_RECURSOS = {
  gratuito: ["1 curso publicado", "Até 25 alunos", "Aulas em vídeo e texto", "Apostilas em PDF", "Página pública do curso"],
  essencial: ["Até 5 cursos", "Até 500 alunos", "Questionários de avaliação", "Certificados verificáveis", "Turmas e grupos de alunos", "Relatórios de progresso"],
  pro: ["Cursos e alunos ilimitados", "Tudo do Essencial", "Sala de aula e questionários", "Certificados verificáveis", "Turmas e relatórios de progresso"],
  b2b: ["Turmas fechadas para equipes", "Capacitação de servidores e funcionários", "Relatório de conclusão para o gestor", "Programas por competência"],
};
const PLANO_BOTAO = {
  gratuito: "Começar grátis",
  essencial: "Começar grátis e subir depois",
  pro: "Começar grátis e subir depois",
  b2b: "Criar conta da instituição",
};
function planCard(p) {
  const capa = PLANO_CAPA[p.slug] || PLANO_CAPA.gratuito;
  const recursos = PLANO_RECURSOS[p.slug] || (p.features || []);
  return `
    <article class="card produto plan-card">${imagemLink("#/cadastro", `<img class="produto-capa" src="${capa[0]}" alt="${capa[1]}" loading="lazy" />`, `${PLANO_BOTAO[p.slug] || "Começar grátis"} — plano ${p.name}`, "Começar →")}<div class="produto-corpo">
      ${p.highlight ? '<span class="badge ok">Mais escolhido</span>' : ""}
      <h3>${esc(p.name)}</h3>
      <p class="price">${p.price_cents === 0 && p.audience === "b2b" ? "Sob consulta" : money(p.price_cents) + esc(p.period_label)}</p>
      <p class="for">${esc(PLAN_AUDIENCE[p.slug] || "")}</p>
      <ul>${recursos.map((f) => `<li>${esc(f)}</li>`).join("")}</ul>
      <div class="spacer"></div>
      <a class="btn ${p.highlight ? "" : "secondary"}" href="#/cadastro">${esc(PLANO_BOTAO[p.slug] || "Começar grátis")}</a>
    </div></article>`;
}

async function viewCatalog() {
  app.innerHTML = `
    <section class="carrossel" id="carrossel">
      <div class="carrossel-trilha">
        <article class="slide" style="background:linear-gradient(120deg,#16324f,#24507e)">
          <div class="slide-texto">
            <p class="eyebrow">Escola on-line de capacitação</p>
            <h1>Aprenda no seu ritmo, com certificado verificável</h1>
            <p>Cursos e programas para servidores, profissionais e pessoas 60+, pelo celular ou computador.</p>
            <a class="btn light big" href="#/cursos">Ver cursos</a>
          </div>
          ${imagemLink("#/cursos", `<img class="slide-img" src="assets/hero/hero-ritmo-certificado.svg" alt="Servidora, profissional e pessoa 60+ estudando no seu ritmo, uma delas com certificado" fetchpriority="high" />`, "Ver cursos", "Ver cursos →")}
        </article>
        <article class="slide" style="background:linear-gradient(120deg,#16324f,#2e9e63)">
          <div class="slide-texto">
            <p class="eyebrow">Cursos</p>
            <h1>Cursos para cada momento da sua trajetória</h1>
            <p>Do introdutório gratuito aos cursos de aprofundamento, escolha pelo seu momento e pelo seu objetivo.</p>
            <a class="btn light big" href="#/cursos">Ver todos os cursos</a>
          </div>
          ${imagemLink("#/cursos", `<img class="slide-img" src="assets/hero/hero-todos-cursos.svg" alt="Pessoas de diferentes perfis fazendo cursos variados de tecnologia, IA, bem-estar, autonomia 60+ e saúde" loading="lazy" decoding="async" />`, "Ver todos os cursos", "Ver todos os cursos →")}
        </article>
        <article class="slide" style="background:linear-gradient(120deg,#24507e,#7a4a8c)">
          <div class="slide-texto">
            <p class="eyebrow">Programas</p>
            <h1>Programas completos, do introdutório ao aprofundamento</h1>
            <p>Servidor Digital, IA na Prática, Competências Socioemocionais no Trabalho, Autonomia Digital 60+ e Saúde e Cuidado.</p>
            <a class="btn light big" href="#/trilhas">Ver todos os programas</a>
          </div>
          ${imagemLink("#/trilhas", `<img class="slide-img" src="assets/hero/hero-programas.svg" alt="Trilha de aprendizagem com cinco paradas: serviço público, IA, bem-estar, autonomia 60+ e saúde" loading="lazy" decoding="async" />`, "Ver todos os programas", "Ver todos os programas →")}
        </article>
        <article class="slide" style="background:linear-gradient(120deg,#2e9e63,#16324f)">
          <div class="slide-texto">
            <p class="eyebrow">Vantagens do EAD</p>
            <h1>Sem horário fixo, sem mensalidade para ser aluno</h1>
            <p>Progresso salvo, avaliação com gabarito comentado e certificado com código de verificação.</p>
            <a class="btn light big" href="#/cadastro">Criar conta gratuita</a>
          </div>
          ${imagemLink("#/cadastro", `<img class="slide-img" src="assets/hero/hero-vantagens-ead.svg" alt="Aluna estudando em casa à noite, com progresso marcado e certificado ao lado" loading="lazy" decoding="async" />`, "Criar conta gratuita", "Criar conta gratuita →")}
        </article>
        <article class="slide" style="background:linear-gradient(120deg,#7a4a8c,#16324f)">
          <div class="slide-texto">
            <p class="eyebrow">Para professores e instituições</p>
            <h1>Publique seu curso e acompanhe seus alunos</h1>
            <p>Sala de aula pronta, turmas, questionários e certificados — comece grátis.</p>
            <a class="btn light big" href="#/planos">Ver planos</a>
          </div>
          ${imagemLink("#/planos", `<img class="slide-img" src="assets/hero/hero-professores.svg" alt="Professora gravando aula e acompanhando alunos e progresso em painel" loading="lazy" decoding="async" />`, "Ver planos para professores", "Ver planos →")}
        </article>
      </div>
      <button class="carrossel-seta anterior" aria-label="Anterior">‹</button>
      <button class="carrossel-seta proxima" aria-label="Próximo">›</button>
      <div class="carrossel-pontos"></div>
    </section>








    <section class="section">
      <h2>Cursos em destaque</h2>
      <p class="lead">Quatro cursos para começar. Use as setas no computador ou abra o catálogo completo.</p>
      <div id="catalog">${vitrineCursos([INTRO_CARD, ...emBreveCardsLista(true)], "Cursos em destaque")}</div>
    </section>

    <section class="section">
      <h2 id="admin-programas">Programas</h2>
      <p class="lead">Quatro programas para começar. Use as setas no computador, arraste no celular ou abra a página Programas.</p>
      ${vitrineProgramas()}
    </section>
`;


  ativarVitrines();
  // Carrossel da home
  (() => {
    const trilha = document.querySelector(".carrossel-trilha");
    if (!trilha) return;
    const slides = trilha.children.length;
    const pontos = document.querySelector(".carrossel-pontos");
    let atual = 0, timer;
    for (let i = 0; i < slides; i++) {
      const b = document.createElement("button");
      b.setAttribute("aria-label", "Slide " + (i + 1));
      b.addEventListener("click", () => { ir(i); reiniciar(); });
      pontos.appendChild(b);
    }
    function ir(i) {
      atual = (i + slides) % slides;
      trilha.style.transform = `translateX(-${atual * 100}%)`;
      [...pontos.children].forEach((p, j) => p.classList.toggle("ativo", j === atual));
    }
    function reiniciar() { clearInterval(timer); timer = setInterval(() => ir(atual + 1), 6000); }
    document.querySelector(".carrossel-seta.anterior")?.addEventListener("click", () => { ir(atual - 1); reiniciar(); });
    document.querySelector(".carrossel-seta.proxima")?.addEventListener("click", () => { ir(atual + 1); reiniciar(); });
    ir(0); reiniciar();
  })();
  if (!configured) {
    document.getElementById("catalog").innerHTML = `
      <div class="notice"><strong>Configuração pendente.</strong>
      O site já está publicado, mas ainda falta conectar o Supabase em <code>assets/config.js</code> (veja <code>docs/SETUP.md</code>).</div>`;
    return;
  }

  // Catálogo
  const { data: courses, error } = await supabase
    .from("courses")
    .select("id, slug, title, subtitle, category, price_cents, featured, owner:profiles!courses_owner_id_fkey(full_name, school)")
    .eq("status", "publicado")
    .order("featured", { ascending: false })
    .order("created_at", { ascending: false });

  const box = document.getElementById("catalog");
  if (error) {
    box.insertAdjacentHTML("afterbegin", `<p class="error">Não foi possível carregar os cursos publicados agora. Os cursos em destaque seguem abaixo.</p>`);
  } else if (!courses.length) {
    box.insertAdjacentHTML("afterbegin", `<div class="notice"><strong>Inscrições em breve.</strong> Crie sua conta gratuita para ser avisado na abertura dos próximos cursos.</div>`);
  } else {
    box.innerHTML = vitrineCursos([INTRO_CARD, ...courses.map(courseCard), ...emBreveCardsLista(true)], "Cursos em destaque");
    ativarVitrines(box);
  }

  // Trilhas
  const tracksBox = document.getElementById("home-tracks");
  if (!tracksBox) return;
  const { data: tracks, error: tracksError } = await supabase
    .from("tracks")
    .select("*, track_courses(count)")
    .eq("status", "publicado")
    .order("featured", { ascending: false })
    .order("created_at", { ascending: false });
  if (tracksError) {
    tracksBox.innerHTML = `<p class="error">Não foi possível carregar as trilhas: ${esc(tracksError.message)}</p>`;
  } else if (!tracks?.length) {
    tracksBox.innerHTML = `<p class="muted">Nenhuma trilha publicada ainda.</p>`;
  } else {
    tracksBox.innerHTML = `<div class="grid">${tracks.map(trackCard).join("")}</div>`;
  }

  // Planos
  const plansBox = document.getElementById("home-plans");
  if (!plansBox) return;
  const { data: plans, error: plansError } = await supabase.from("plans").select("*").eq("active", true).order("sort");
  if (plansError) {
    plansBox.innerHTML = `<p class="error">Não foi possível carregar os planos: ${esc(plansError.message)}</p>`;
  } else {
    plansBox.innerHTML = `<div class="grid">${(plans || []).map(planCard).join("")}</div>`;
  }
}


// ava48: visual aprovado por Gilton: cor viva por programa + capa como link
const CORES_PROGRAMA = [
  [/^IA/, "prog-ia"], [/Servidor/, "prog-servidor"], [/Socioemocionais/, "prog-socio"],
  [/60\+/, "prog-60"], [/Saúde/, "prog-saude"],
];
function classePrograma(nome) {
  const achou = CORES_PROGRAMA.find(([re]) => re.test(nome || ""));
  return achou ? achou[1] : "prog-servidor";
}
// ava59-local: toda imagem ilustrativa/capa e link para o destino correspondente
function imagemLink(href, img, rotulo, abrir = "Abrir →", extra = "") {
  return `<a class="imagem-link" href="${href}" aria-label="${esc(rotulo)}"${extra}>${img}<span class="imagem-abrir" aria-hidden="true">${esc(abrir)}</span></a>`;
}
function capaLink(href, capa, titulo, selo) {
  return `<a class="capa-link" href="${href}" aria-label="Abrir a página do curso ${esc(titulo)}">
    <img class="produto-capa" src="${capa}" alt="Capa do curso ${esc(titulo)}" loading="lazy" />
    ${selo ? `<span class="capa-selo">${selo}</span>` : ""}
    <span class="capa-abrir" aria-hidden="true">Ver curso →</span>
  </a>`;
}


// ava52-local (aguardando aval): card de curso em tamanho padrao, vitrine de 4
// e catalogo organizado por programa com busca/filtro. Nada publicado ainda.
function textoBusca(t) {
  return String(t || "").toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "");
}
function descCurta(t, max = 60) {
  const limpo = String(t || "").trim().replace(/\s+/g, " ");
  if (limpo.length <= max) return limpo;
  return limpo.slice(0, max - 1).replace(/\s+\S*$/, "") + "…";
}
function nomeProgramaCurto(nome) {
  return String(nome || "").replace(": Inteligência Artificial e Novas Tecnologias", "");
}
function vitrineCursos(cards, rotulo) {
  const total = cards.length;
  return `<div class="cursos-vitrine" data-vitrine data-total="${total}" aria-label="${esc(rotulo)}">
    <div class="vitrine-topo">
      <p class="vitrine-contagem" data-vitrine-contagem>Mostrando ${Math.min(4, total)} de ${total} cursos</p>
      <div class="vitrine-controles">
        <button type="button" class="vitrine-seta" data-vitrine-anterior aria-label="Ver cursos anteriores" disabled>‹</button>
        <button type="button" class="vitrine-seta" data-vitrine-proxima aria-label="Ver mais cursos">›</button>
      </div>
    </div>
    <div class="vitrine-janela"><div class="vitrine-trilha" data-vitrine-trilha>${cards.join("")}</div></div>
    <div class="vitrine-barra" aria-hidden="true"><span data-vitrine-progresso></span></div>
    <p class="vitrine-acoes"><a class="btn secondary vitrine-todos" href="#/cursos"><span class="so-computador">Ver todos os cursos</span><span class="so-celular">Mais cursos</span></a></p>
  </div>`;
}
function ativarVitrines(raiz = document) {
  raiz.querySelectorAll("[data-vitrine]").forEach((box) => {
    if (box.dataset.ativo) return;
    box.dataset.ativo = "1";
    const trilha = box.querySelector("[data-vitrine-trilha]");
    const anterior = box.querySelector("[data-vitrine-anterior]");
    const proxima = box.querySelector("[data-vitrine-proxima]");
    const contagem = box.querySelector("[data-vitrine-contagem]");
    const progresso = box.querySelector("[data-vitrine-progresso]");
    const total = trilha.children.length;
    const tipo = box.dataset.tipo || "cursos";
    const rotuloTipo = tipo === "programas" ? "Programas" : "Cursos";
    const passo = Number(box.dataset.passo || 4);
    const maxPagina = Math.max(0, passo === 1 ? total - 4 : Math.ceil(total / 4) - 1);
    let pagina = 0;
    function atualizar() {
      const computador = window.matchMedia("(min-width: 761px)").matches;
      trilha.style.transform = computador
        ? (passo === 1
          ? `translateX(calc(${-pagina * 25}% - ${pagina * 4}px))`
          : `translateX(calc(${-pagina * 100}% - ${pagina * 16}px))`)
        : "";
      anterior.disabled = pagina === 0;
      proxima.disabled = pagina >= maxPagina;
      const inicio = computador ? pagina * passo + 1 : 1;
      const fim = computador ? Math.min(total, inicio + 3) : Math.min(4, total);
      contagem.textContent = !computador && tipo === "programas"
        ? `${total} programas — arraste para o lado`
        : total <= 4 ? `${total} ${tipo}` : `${rotuloTipo} ${inicio}–${fim} de ${total}`;
      progresso.style.width = !computador && tipo === "programas" ? "20%" : `${((pagina + 1) / (maxPagina + 1)) * 100}%`;
    }
    if (tipo === "programas") {
      const janela = box.querySelector(".vitrine-janela");
      janela.addEventListener("scroll", () => {
        if (window.matchMedia("(min-width: 761px)").matches) return;
        const max = janela.scrollWidth - janela.clientWidth;
        progresso.style.width = `${max > 0 ? 20 + 80 * (janela.scrollLeft / max) : 100}%`;
      }, { passive: true });
    }
    anterior.addEventListener("click", () => { pagina = Math.max(0, pagina - 1); atualizar(); });
    proxima.addEventListener("click", () => { pagina = Math.min(maxPagina, pagina + 1); atualizar(); });
    window.addEventListener("resize", atualizar);
    atualizar();
  });
}

function courseCard(c) {
  const capa = "assets/capas-novas/curso-competencias-digitais.svg";
  const destaque = c.slug === FEATURED_SLUG;
  const programa = destaque ? "Servidor Digital" : (c.category || "Curso publicado");
  const meta = destaque ? "◷ 30h · 5 módulos · certificado" : "◷ Curso on-line · certificado";
  const desc = descCurta(c.subtitle || (destaque ? "Segurança, LGPD, LAI e governo digital, com gabarito." : "Curso on-line com aulas, avaliação e certificado."));
  return `<article class="card produto curso-card ${classePrograma(programa)}" data-programa="${esc(textoBusca(programa))}" data-busca="${esc(textoBusca(`${c.title} ${desc} ${programa}`))}">
    ${capaLink(`#/curso/${esc(c.slug)}`, capa, c.title, "Publicado")}
    <div class="produto-corpo">
      <span class="badge programa-badge">${esc(programa)}</span>
      <h3><a class="titulo-link" href="#/curso/${esc(c.slug)}">${esc(c.title)}</a></h3>
      <p class="produto-meta">${meta}</p>
      <p class="meta card-desc">${esc(desc)}</p>
      <div class="spacer"></div>
      <p class="price">${c.price_cents ? money(c.price_cents) : "Gratuito"}</p>
      <a class="btn" href="#/curso/${esc(c.slug)}">Ver detalhes</a>
      <a class="card-link-discreto" href="${destaque ? "#/programa/servidor-digital" : "#/cursos"}">${destaque ? "Conhecer o programa" : "Ver todos os cursos"}</a>
    </div>
  </article>`;
}


const INTRO_CARD = `<article class="card produto curso-card prog-servidor" data-programa="servidor digital" data-busca="introducao transformacao digital servico publico servidor digital certificado">
  <a class="capa-link" href="intro/" aria-label="Abrir o curso Introdução à Transformação Digital no Serviço Público">
    <img class="produto-capa" src="assets/capas-novas/curso-introducao-transformacao-digital.svg" alt="Servidora apresentando caminho digital a colegas, com cidadã atendida ao fundo" loading="lazy" />
    <span class="capa-selo">Gratuito · comece já</span>
    <span class="capa-abrir" aria-hidden="true">Começar curso →</span>
  </a>
  <div class="produto-corpo">
  <span class="badge programa-badge">Servidor Digital</span>
  <h3><a class="titulo-link" href="intro/">Introdução à Transformação Digital no Serviço Público</a></h3>
  <p class="produto-meta">◷ 10h · 5 módulos · certificado</p>
  <p class="meta card-desc">Transformação digital pelo celular, com certificado.</p>
  <div class="spacer"></div><p class="price">Gratuito</p>
  <a class="btn" href="intro/">Começar agora</a>
  <a class="card-link-discreto" href="diagnostico/">Fazer diagnóstico gratuito</a></div></article>`;
const FEATURED_CARD = `<article class="card produto curso-card prog-servidor" data-programa="servidor digital" data-busca="competencias digitais servico publico seguranca lgpd lai governo digital servidor digital">
  <a class="capa-link" href="#/curso/${FEATURED_SLUG}" aria-label="Abrir o curso Competências Digitais para o Serviço Público">
    <img class="produto-capa" src="assets/capas-novas/curso-competencias-digitais.svg" alt="Servidores colaborando com planilha e documentos digitais" loading="lazy" />
    <span class="capa-selo">Publicado</span><span class="capa-abrir" aria-hidden="true">Ver curso →</span></a>
  <div class="produto-corpo"><span class="badge programa-badge">Servidor Digital</span>
  <h3><a class="titulo-link" href="#/curso/${FEATURED_SLUG}">Competências Digitais para o Serviço Público</a></h3>
  <p class="produto-meta">◷ 30h · 5 módulos · certificado</p>
  <p class="meta card-desc">Segurança, LGPD, LAI e governo digital, com gabarito.</p>
  <div class="spacer"></div><p class="price">Gratuito</p><a class="btn" href="#/curso/${FEATURED_SLUG}">Ver detalhes</a>
  <a class="card-link-discreto" href="#/programa/servidor-digital">Conhecer o programa</a></div></article>`;
function emBreveCardsLista(soIntrodutorios, programa) {
  return CURSOS_EM_BREVE.filter((c) => (!soIntrodutorios || c.introdutorio) && (!programa || c.programa === programa)).map((c) => `<article class="card produto curso-card ${classePrograma(c.programa)}" data-programa="${esc(textoBusca(nomeProgramaCurto(c.programa)))}" data-busca="${esc(textoBusca(`${c.titulo} ${c.desc} ${nomeProgramaCurto(c.programa)}`))}">
    ${capaLink(`#/curso-em-breve/${esc(c.slug)}`, c.capa, c.titulo, "Em breve")}
    <div class="produto-corpo">
      <span class="badge programa-badge">${esc(nomeProgramaCurto(c.programa))}</span>
      <h3><a class="titulo-link" href="#/curso-em-breve/${esc(c.slug)}">${esc(c.titulo)}</a></h3>
      <p class="produto-meta">◷ ${c.horas}h · ${c.modulos.length} módulos · certificado</p>
      <p class="meta card-desc">${esc(descCurta(c.desc))}</p>
      <div class="spacer"></div>
      <p class="price">${c.gratuito ? "Gratuito" : "Preço na abertura"}</p>
      <a class="btn" href="#/curso-em-breve/${esc(c.slug)}">Ver detalhes</a>
      <a class="card-link-discreto" href="#/cadastro">Quero ser avisado</a>
    </div>
  </article>`);
}
function emBreveCards(soIntrodutorios, programa) {
  return emBreveCardsLista(soIntrodutorios, programa).join("");
}

// ---------- Padrao em duas camadas (20h/30h; 6h 60+ e introdutorio 10h adaptados) — ava46 ----------
// Camada 1: pagina publica de apresentacao/divulgacao profissional.
// Camada 2: apos a inscricao, area do aluno (conteudo detalhado, sala de aulas, itens para iniciar).
function diagnosticoBloco(c) {
  if (c.programa.startsWith("IA")) return `<p>Faça o <strong>diagnóstico de IA e novas tecnologias</strong>: 32 questões sobre conhecimento, habilidades, lógica e uso crítico da IA, com nível por dimensão e recomendação de curso. Gratuito e anônimo.</p>
       <p><a class="btn secondary" href="diagnostico-ia/">Fazer o diagnóstico de IA</a></p>`;
  if (c.programa.startsWith("Autonomia")) return `<p>O <strong>diagnóstico Autonomia Digital 60+</strong> está sendo preparado em linguagem simples, com letra grande e sem nota, para identificar necessidades e indicar o primeiro curso. Ele entra após avaliação e teste com pessoas 60+.</p>
       <p><span class="badge warn">Diagnóstico 60+ — em preparação</span></p>`;
  if (c.programa.startsWith("Servidor")) return `<p>Faça o <strong>diagnóstico de competências digitais do servidor</strong>: segurança, LGPD, LAI, governo digital e qualidade da informação, com a indicação do ponto de partida. Gratuito e anônimo.</p>
       <p><a class="btn secondary" href="diagnostico/">Fazer o diagnóstico do servidor</a></p>`;
  return `<p>Este programa não tem diagnóstico clínico — e não deve ter. Use a descrição do curso para escolher; se a dúvida for sobre seu nível digital, faça o diagnóstico gratuito de competências digitais.</p>
       <p><a class="btn secondary" href="diagnostico/">Fazer o diagnóstico de competências digitais</a></p>`;
}
function diagnosticoPrograma(pr) {
  if (pr.nome.startsWith("IA")) return `<p><a href="diagnostico-ia/">Não sabe por onde começar? Faça o diagnóstico de IA e novas tecnologias</a> e receba nível por dimensão e recomendação de curso.</p>`;
  if (pr.nome.startsWith("Autonomia")) return `<p><span class="badge warn">Diagnóstico 60+ — em preparação</span></p><p class="meta">Linguagem simples, letra grande e sem nota, para identificar necessidades e indicar o primeiro curso. Entra após avaliação e teste com pessoas 60+.</p>`;
  if (pr.nome.startsWith("Servidor")) return `<p><a href="diagnostico/">Não sabe por onde começar? Faça o diagnóstico do servidor</a> e receba a indicação do ponto de partida.</p>`;
  return `<p class="meta">Sem diagnóstico clínico: escolha pela descrição dos cursos. Para nível digital, use o <a href="diagnostico/">diagnóstico de competências digitais</a>.</p>`;
}

function viewCursoEmBreve(slug) {
  const c = CURSOS_EM_BREVE.find((x) => x.slug === slug);
  if (!c) { app.innerHTML = `<p class="error">Curso não encontrado.</p><p><a href="#/cursos">Ver cursos</a></p>`; return; }
  const det = MODELO_DETALHE[c.slug];
  const modulos = det ? det.modulos : c.modulos.map((t) => ({ titulo: t, aulas: [] }));
  const totalAulas = modulos.reduce((n, m) => n + m.aulas.length, 0);
  app.innerHTML = `
    <p><a href="#/trilhas">← Programas</a> · <a href="#/programa/${slugPrograma(c.programa)}">${esc(c.programa.replace(": Inteligência Artificial e Novas Tecnologias", ""))}</a> · <a href="#/cursos">Todos os cursos</a></p>
    <section class="curso-hero ${classePrograma(c.programa)}">
      <div class="curso-hero-texto">
        <p><span class="badge warn">Em breve</span> <span class="badge">${esc(c.programa)}</span>${c.introdutorio ? ' <span class="badge ok">Curso introdutório</span>' : ""}</p>
        <h1>${esc(c.titulo)}</h1>
        <p class="curso-promessa">${esc(c.promessa)}</p>
        <div class="hero-selos">
          <span class="hero-selo"><b>◷</b> ${c.horas}h de carga horária</span>
          <span class="hero-selo"><b>▦</b> ${modulos.length} módulos${totalAulas ? ` · ${totalAulas} aulas` : ""}</span>
          <span class="hero-selo"><b>✓</b> certificado verificável</span>
          ${c.gratuito ? '<span class="hero-selo"><b>R$</b> gratuito</span>' : ""}
        </div>
        <p class="curso-hero-cta"><a class="btn light big" href="#/cadastro">Quero ser avisado da abertura</a>
        ${det ? `<a class="btn ghost big" href="#/modelo-aluno/${esc(c.slug)}">Ver como será a área do aluno</a>` : ""}</p>
      </div>
      ${imagemLink("#/cadastro", `<img class="curso-hero-capa" src="${c.capa}" alt="Capa do curso ${esc(c.titulo)}" />`, `Quero ser avisado da abertura do curso ${c.titulo}`, "Quero ser avisado →")}
    </section>
    <div class="curso-layout ${classePrograma(c.programa)}">
      <div class="curso-main">
        <section class="curso-secao secao-quem"><h2><span class="secao-icone" aria-hidden="true">◎</span> Para quem é</h2><p>${esc(c.publico)}</p></section>
        <section class="curso-secao secao-aprender"><h2><span class="secao-icone" aria-hidden="true">▦</span> O que você vai aprender</h2>
          ${modulos.map((m, i) => `<div class="curso-modulo">
            <h3><span class="curso-modulo-num">${i + 1}</span> ${esc(m.titulo)}</h3>
            ${m.aulas.length ? `<ul class="aulas-lista">${m.aulas.map((a) => `<li>${esc(a.titulo)}</li>`).join("")}</ul>` : ""}
          </div>`).join("")}
        </section>
        <section class="curso-secao secao-funciona"><h2><span class="secao-icone" aria-hidden="true">▶</span> Como funciona</h2>
          <p>${esc(c.formato)}.</p>
          ${det ? `<p>${esc(det.cargaDetalhe)}.</p>` : ""}
          <p>Aulas ilustradas pelo celular ou computador, no seu ritmo, com leitura assistida (botão Ouvir, A−/A+), exercício dentro da matéria, fixação comentada ao fim de cada aula e progresso salvo. Depois da inscrição, você entra na <strong>área do aluno</strong>: conteúdo detalhado, sala de aulas e os itens para iniciar o curso.</p>
        </section>
        <section class="curso-secao secao-pre"><h2><span class="secao-icone" aria-hidden="true">✓</span> Pré-requisitos</h2><p>${esc(c.preRequisito)}</p></section>
        <section class="curso-secao curso-nao-promete"><h2><span class="secao-icone" aria-hidden="true">!</span> O que este curso não promete</h2><p>${esc(c.naoPromete)}</p></section>
        <section class="curso-secao secao-diag"><h2><span class="secao-icone" aria-hidden="true">?</span> Não sabe se este curso é para você?</h2>${diagnosticoBloco(c)}</section>
      </div>
      <aside class="curso-card-inscricao">
        ${imagemLink("#/cadastro", `<img class="curso-card-capa" src="${c.capa}" alt="Capa do curso ${esc(c.titulo)}" />`, `Quero ser avisado da abertura do curso ${c.titulo}`, "Quero ser avisado →")}
        <p class="curso-card-status"><span class="badge warn">Em breve</span></p>
        <ul class="curso-card-lista">
          <li><strong>${c.horas}h</strong> de carga horária</li>
          <li><strong>${modulos.length} módulos</strong>${totalAulas ? ` · ${totalAulas} aulas` : ""}</li>
          <li>${esc(det?.avaliacao?.card || "Avaliação por módulo · nota mínima 6,0")}</li>
          <li>Certificado verificável</li>
          <li>Celular ou computador, no seu ritmo</li>
        </ul>
        <div class="notice"><strong>Este curso ainda não abriu.</strong> Crie sua conta gratuita para entrar na lista de interesse e ser avisado na abertura.</div>
        <p><a class="btn big curso-card-btn" href="#/cadastro">Quero ser avisado</a></p>
        ${det ? `<p><a class="btn secondary curso-card-btn" href="#/modelo-aluno/${esc(c.slug)}">Pré-visualizar a área do aluno</a></p>` : ""}
      </aside>
    </div>`;
}

// Camada 2 (simulacao do modelo): area do aluno apos a inscricao.
function viewModeloAluno(slug) {
  const c = CURSOS_EM_BREVE.find((x) => x.slug === slug);
  const det = MODELO_DETALHE[slug];
  if (!c || !det) { app.innerHTML = `<p class="error">Modelo não encontrado.</p><p><a href="#/cursos">Ver cursos</a></p>`; return; }
  const primeira = det.modulos[0].aulas[0];
  app.innerHTML = `
    <p><a href="#/curso-em-breve/${esc(c.slug)}">← Página do curso</a> · <a href="#/minha-area">Minha área</a></p>
    <div class="notice"><strong>Simulação do modelo.</strong> É assim que a área do aluno aparece depois da inscrição. O curso ainda está em breve; nada aqui matricula você.</div>
    <section class="aluno-topo">
      ${imagemLink(`#/curso-em-breve/${esc(c.slug)}`, `<img src="${c.capa}" alt="Capa do curso ${esc(c.titulo)}" />`, `Voltar à página do curso ${c.titulo}`, "Página do curso →")}
      <div>
        <p><span class="badge ok">Você está matriculado</span> <span class="badge">${esc(c.programa)}</span></p>
        <h1>${esc(c.titulo)}</h1>
        <p class="produto-meta">◷ ${c.horas}h · ${det.modulos.length} módulos · certificado verificável</p>
        <div class="ava-progress"><div class="ava-progress-bar" style="width:0%"></div></div>
        <p class="meta">Seu progresso: 0% — comece pela primeira aula.</p>
      </div>
    </section>
    <section class="curso-secao"><h2>Comece aqui</h2>
      <div class="aluno-itens">
        <div class="aluno-item"><strong>1 · Boas-vindas e como estudar</strong><p>Como usar a sala, a leitura assistida e a fixação de cada aula.</p></div>
        <div class="aluno-item"><strong>2 · Material do curso</strong><p>Apostila e modelos citados nas aulas, para baixar e guardar.</p></div>
        <div class="aluno-item"><strong>3 · Avaliação e certificado</strong><p>${esc(det.avaliacao?.item || "Questionário ao fim de cada módulo, nota mínima 6,0, refazer liberado. Certificado verificável ao concluir.")}</p></div>
        <div class="aluno-item"><strong>4 · Ajuda</strong><p>Ajuda guiada da plataforma e canal de dúvidas do curso.</p></div>
      </div>
      <p><a class="btn big" href="#/modelo-aluno/${esc(c.slug)}">Começar a primeira aula →</a></p>
    </section>
    <section class="curso-secao"><h2>Sala de aulas</h2>
      ${det.modulos.map((m, i) => `<div class="curso-modulo">
        <h3><span class="curso-modulo-num">${i + 1}</span> ${esc(m.titulo)}</h3>
        ${m.aulas.map((a, j) => `<div class="lesson-row"><span>${i + 1}.${j + 1} ${esc(a.titulo)}${a.min ? ` <span class="meta">· ${a.min} min</span>` : ""}</span><span class="badge">${i === 0 && j === 0 ? "Começar" : "Aula"}</span></div>`).join("")}
        ${det.avaliacao?.tipo === "final" ? "" : `<div class="lesson-row aluno-avaliacao"><span><strong>${det.avaliacao?.tipo === "sem-nota" ? `Prática do módulo ${i + 1}` : `Avaliação do módulo ${i + 1}`}</strong> · ${esc(det.avaliacao?.linha || "15 questões · nota mínima 6,0")}</span><span class="badge warn">Após as aulas</span></div>`}
      </div>`).join("")}
      ${det.avaliacao?.tipo === "final" ? `<div class="lesson-row aluno-avaliacao"><span><strong>${esc(det.avaliacao.linha)}</strong></span><span class="badge warn">Ao fim do curso</span></div>` : ""}
    </section>
    <section class="curso-secao"><h2>Como é uma aula</h2>
      <div class="aluno-aula">
        <p class="meta">Módulo 1 · Aula 1</p>
        <h3>${esc(primeira.titulo)}</h3>
        <div class="read-tools"><span class="btn secondary btn-sm">🔊 Ouvir a aula</span><span class="btn secondary btn-sm">A−</span><span class="btn secondary btn-sm">A+</span></div>
        <p><strong>Objetivo:</strong> ${esc(primeira.objetivo)}</p>
        <p>Aula ilustrada, explicação completa, exercício dentro da matéria e, ao fim, a <strong>fixação comentada</strong> para conferir o que ficou — antes da avaliação do módulo.</p>
      </div>
    </section>`;
}

function trackCard(t) {
  const n = t.track_courses?.[0]?.count ?? 0;
  return `
    <article class="card">
      <span class="badge ok">Trilha</span>
      <h3>${esc(t.title)}</h3>
      <p class="meta">${esc(t.subtitle || "")}</p>
      <p class="meta">${n} curso(s) em sequência · certificado da trilha ao final</p>
      <p class="price">${money(t.price_cents || 0)}${t.price_cents ? " · pacotes para instituições" : ""}</p>
      <div class="spacer"></div>
      <a class="btn" href="#/trilha/${esc(t.slug)}">Ver trilha</a>
    </article>`;
}

// ---------- Trilhas ----------

async function viewCourses() {
  const opcoesArea = PROGRAMAS.map((pr) => `<option value="${esc(textoBusca(pr.nomeCurto || pr.nome))}">${esc(pr.nomeCurto || pr.nome)}</option>`).join("");
  const secoes = PROGRAMAS.map((pr) => {
    const nome = pr.nomeCurto || pr.nome;
    const iniciais = pr.slug === "servidor-digital" ? [INTRO_CARD, ...emBreveCardsLista(false, pr.nome)] : emBreveCardsLista(false, pr.nome);
    return `<section class="catalogo-programa ${classePrograma(pr.nome)}" data-secao-programa="${esc(textoBusca(nome))}" aria-labelledby="catalogo-${pr.slug}">
      <div class="catalogo-programa-topo">
        <div><p class="catalogo-programa-rotulo">Programa</p><h3 id="catalogo-${pr.slug}">${esc(nome)}</h3>
        <p>${esc(pr.breve)}</p></div>
        <a class="btn secondary" href="#/programa/${pr.slug}">Conhecer o programa</a>
      </div>
      <div class="grid cursos-grid" data-grid-programa="${pr.slug}">${iniciais.join("")}</div>
    </section>`;
  }).join("");
  app.innerHTML = `
    <section class="landing-hero pagina-hero"><div>
      <p class="eyebrow">Catálogo</p>
      <h1>Todos os cursos</h1>
      <p>Organizados por programa, para você achar o curso certo sem se perder numa lista misturada.</p>
      <div class="hero-selos"><span class="hero-selo"><b>+</b> certificado verificável</span><span class="hero-selo"><b>+</b> progresso salvo</span><span class="hero-selo"><b>+</b> conta gratuita</span></div>
      </div>${imagemLink("#/cursos", `<img class="pagina-hero-img" src="assets/paginas/pagina-cursos.svg" alt="Aluna escolhendo cursos de vários programas no catálogo, com cenas de segurança digital, IA, bem-estar, autonomia 60+ e saúde" fetchpriority="high" />`, "Ver os cursos por programa", "Ver cursos ↓", ' data-rolar-para="catalogo-grupos"')}
    </section>
    <section class="section catalogo-completo"><h2>Cursos por programa</h2>
      <p class="lead">Busque pelo título ou filtre pela área. O status de cada curso está no cartão: aberto ou em breve.</p>
      <form class="catalogo-filtros" id="catalogo-filtros" role="search">
        <label class="filtro-campo filtro-busca"><span>Buscar curso</span>
          <input id="filtro-busca" type="search" placeholder="Ex.: LGPD, Pix, estresse…" autocomplete="off" /></label>
        <label class="filtro-campo"><span>Área do curso</span>
          <select id="filtro-area"><option value="">Todas as áreas</option>${opcoesArea}</select></label>
        <button class="btn secondary filtro-limpar" id="filtro-limpar" type="button">Limpar</button>
      </form>
      <p class="catalogo-resultado" id="catalogo-resultado" aria-live="polite"></p>
      <p class="muted" id="catalogo-aviso" hidden></p>
      <div id="catalogo-grupos">${secoes}</div>
      <div class="catalogo-vazio" id="catalogo-vazio" hidden>
        <h3>Nenhum curso encontrado</h3>
        <p>Tente outra palavra ou volte para todas as áreas.</p>
        <button class="btn" id="catalogo-vazio-limpar" type="button">Mostrar todos os cursos</button>
      </div>
    </section>
    <section class="section"><h2>Como funciona</h2>
      <div class="steps">
        <div class="step">${imagemLink("#/cadastro", `<img class="step-img" src="assets/hero/hero-vantagens-ead.svg" alt="Aluna criando a conta e estudando em casa, sem horário fixo" loading="lazy" />`, "Criar sua conta gratuita", "Criar conta →")}<div class="num">1</div><h3>Crie sua conta gratuita</h3><p>Cadastro rápido com nome e e-mail, sem cartão.</p></div>
        <div class="step">${imagemLink("#/cursos", `<img class="step-img" src="assets/hero/hero-todos-cursos.svg" alt="Alunos estudando cursos variados no celular, tablet e computador" loading="lazy" />`, "Ver todos os cursos para se matricular", "Ver cursos →")}<div class="num">2</div><h3>Matricule-se e estude</h3><p>Aulas, apostilas e questionários por módulo, com nota mínima 6,0 e refazer liberado.</p></div>
        <div class="step">${imagemLink("#/verificar", `<img class="step-img" src="assets/hero/hero-ritmo-certificado.svg" alt="Aluna com o certificado de conclusão ao lado do computador" loading="lazy" />`, "Verificar um certificado", "Verificar →")}<div class="num">3</div><h3>Receba o certificado</h3><p>Certificado com código que qualquer pessoa pode verificar na plataforma.</p></div>
      </div>
    </section>
    <section class="cta-band">${imagemLink("diagnostico/", `<img class="cta-img" src="assets/capas-novas/diagnostico-servidor-digital.svg" alt="Servidor respondendo ao diagnóstico de competências digitais" loading="lazy" />`, "Fazer o diagnóstico de competências digitais", "Fazer diagnóstico →")}<h2>Não sabe por onde começar?</h2>
      <p>Faça o diagnóstico gratuito de competências digitais e receba a indicação do ponto de partida.</p>
      <a class="btn light big" href="diagnostico/">Fazer o diagnóstico de competências digitais</a>
    </section>`;
  ativarFiltroCatalogo();
  const { data: courses, error } = await supabase.from("courses")
    .select("id, slug, title, subtitle, category, price_cents, featured, owner:profiles!courses_owner_id_fkey(full_name, school)")
    .eq("status", "publicado").order("featured", { ascending: false }).order("created_at", { ascending: false });
  const aviso = document.getElementById("catalogo-aviso");
  if (error) {
    aviso.hidden = false;
    aviso.textContent = "Não foi possível carregar os cursos publicados agora. Os demais cursos seguem abaixo.";
  } else if (courses.length) {
    const gridServidor = document.querySelector('[data-grid-programa="servidor-digital"]');
    const publicados = courses.map(courseCard).join("");
    if (gridServidor?.firstElementChild) gridServidor.firstElementChild.insertAdjacentHTML("afterend", publicados);
    else if (gridServidor) gridServidor.insertAdjacentHTML("afterbegin", publicados);
    ativarFiltroCatalogo();
  }
}
function ativarFiltroCatalogo() {
  const form = document.getElementById("catalogo-filtros");
  if (!form) return;
  const busca = document.getElementById("filtro-busca");
  const area = document.getElementById("filtro-area");
  const resultado = document.getElementById("catalogo-resultado");
  const vazio = document.getElementById("catalogo-vazio");
  function aplicar() {
    const q = textoBusca(busca.value.trim());
    const termos = q.split(/\s+/).filter(Boolean);
    let visiveis = 0;
    document.querySelectorAll("[data-secao-programa]").forEach((secao) => {
      let naSecao = 0;
      secao.querySelectorAll(".curso-card").forEach((card) => {
        const okArea = !area.value || card.dataset.programa === area.value;
        const okBusca = termos.every((t) => (card.dataset.busca || "").includes(t));
        const mostrar = okArea && okBusca;
        card.hidden = !mostrar;
        if (mostrar) { visiveis++; naSecao++; }
      });
      secao.hidden = naSecao === 0;
    });
    resultado.textContent = visiveis === 1 ? "1 curso encontrado" : `${visiveis} cursos encontrados`;
    vazio.hidden = visiveis !== 0;
  }
  function limpar() { busca.value = ""; area.value = ""; aplicar(); busca.focus(); }
  if (!form.dataset.ativo) {
    form.dataset.ativo = "1";
    form.addEventListener("submit", (e) => e.preventDefault());
    busca.addEventListener("input", aplicar);
    area.addEventListener("change", aplicar);
    document.getElementById("filtro-limpar").addEventListener("click", limpar);
    document.getElementById("catalogo-vazio-limpar").addEventListener("click", limpar);
  }
  aplicar();
}

// ---------- Pagina de apresentacao do programa (delta local, aguardando aval) ----------
// Clicar no programa abre ESTA apresentacao (copy, imagem, cores, percurso);
// os cursos ficam dentro dela, nao substituem a apresentacao.
const PROGRAMAS = [
  {
    slug: "servidor-digital", nome: "Servidor Digital", capa: "assets/capas-novas/programa-servidor-digital.svg",
    meta: "Introdutório gratuito + 5 cursos · 110h", selo: "Diagnóstico gratuito",
    breve: "Segurança digital, LGPD, LAI e governo digital para trabalhar sem medo de errar no sistema.",
    promessa: "Trabalhe no serviço público com segurança digital, transparência e informação que confere — sem juridiquês e sem medo de errar no sistema.",
    quem: "Servidores municipais, estaduais e federais que usam sistemas, e-mail e WhatsApp no trabalho e querem dominar segurança, LGPD, LAI e governo digital na prática do seu setor.",
    conquistas: ["Proteger suas contas e reconhecer golpe antes de clicar", "Tratar dado do cidadão pela LGPD sem travar o atendimento", "Responder pedido da LAI no prazo, com transparência", "Registrar informação de qualidade, que vira relatório confiável"],
    percurso: [
      ["1 · Diagnóstico gratuito", "Descubra seu nível em segurança, LGPD, LAI, governo digital e qualidade da informação — anônimo, sem nota."],
      ["2 · Introdutório gratuito (10h)", "Introdução à Transformação Digital no Serviço Público, já aberto, com certificado."],
      ["3 · Cursos do programa (20h–30h)", "Aprofunde por tema, no seu ritmo, com certificado a cada curso e certificado do programa ao final."],
    ],
    diag: { texto: "Faça o diagnóstico de competências digitais do servidor e receba a indicação do seu ponto de partida. Gratuito e anônimo.", href: "diagnostico/", botao: "Fazer o diagnóstico do servidor" },
    chamada: "Comece pelo diagnóstico ou pelo curso introdutório gratuito. Os demais cursos abrem em breve — crie sua conta para ser avisado.",
  },
  {
    slug: "ia-na-pratica", nome: "IA na Prática: Inteligência Artificial e Novas Tecnologias", nomeCurto: "IA na Prática", capa: "assets/capas-novas/programa-ia-na-pratica.svg",
    meta: "6 cursos · 160h no total · em breve", selo: "Em breve",
    breve: "IA no trabalho e no negócio: pedir bem, conferir a resposta e ganhar tempo, sem programar.",
    promessa: "Use a inteligência artificial no trabalho e no negócio com pé no chão: pedir bem, conferir a resposta e ganhar tempo — sem programar e sem promessa milagrosa.",
    quem: "Servidores, profissionais, MEI, autônomos e pequenos negócios que ouvem falar de IA todo dia e querem usar as ferramentas gratuitas com segurança, ética e resultado prático.",
    conquistas: ["Pedir bem à IA e revisar a resposta antes de usar", "Automatizar tarefa repetitiva sem perder o controle", "Usar IA com dado do cidadão e do cliente dentro da LGPD", "Criar texto, imagem e relatório com responsabilidade"],
    percurso: [
      ["1 · Diagnóstico de IA gratuito", "32 questões de conhecimento, habilidades, lógica e uso crítico, com nível por dimensão e recomendação de curso."],
      ["2 · Introdutório gratuito (10h)", "Introdução à Inteligência Artificial no Dia a Dia — só ferramentas gratuitas, em breve."],
      ["3 · Cursos de 30h por área", "Serviço público, MEI e pequeno negócio, automação, dados ou conteúdo — com projeto aplicado no módulo final."],
    ],
    diag: { texto: "Faça o diagnóstico de IA e novas tecnologias e receba seu nível por dimensão e o curso indicado para você. Gratuito e anônimo.", href: "diagnostico-ia/", botao: "Fazer o diagnóstico de IA" },
    chamada: "Os cursos estão em breve. Faça o diagnóstico agora e crie sua conta gratuita para ser avisado na abertura.",
  },
  {
    slug: "competencias-socioemocionais", nome: "Competências Socioemocionais no Trabalho", capa: "assets/capas-novas/programa-competencias-socioemocionais.svg",
    meta: "4 cursos · 80h no total", selo: "Em breve",
    breve: "Emoção, comunicação, estresse e equipe: cuidado com você na rotina de trabalho.",
    promessa: "Cuide da sua relação com o trabalho: emoção, comunicação, estresse e equipe — com linguagem acolhedora e prática possível na rotina real.",
    quem: "Profissionais de qualquer área, especialmente quem atende público, trabalha em equipe ou lidera pessoas e sente o peso emocional da rotina.",
    conquistas: ["Reconhecer e nomear o que você sente no trabalho", "Conversar e dar retorno sem romper a relação", "Prevenir o esgotamento antes que ele chegue", "Liderar e colaborar com mais clareza e menos desgaste"],
    percurso: [
      ["1 · Comece pelo introdutório", "Inteligência Emocional no Dia a Dia (20h, gratuito na abertura) é a porta de entrada do programa."],
      ["2 · Siga pelo seu momento", "Comunicação, estresse ou liderança — na ordem que fizer sentido para você."],
      ["3 · Certificado por curso", "E certificado do programa ao concluir o percurso."],
    ],
    diag: null,
    chamada: "Os cursos estão em breve. Crie sua conta gratuita para ser avisado na abertura.",
  },
  {
    slug: "autonomia-digital-60", nome: "Autonomia Digital 60+", capa: "assets/capas-novas/programa-autonomia-digital-60.svg",
    meta: "6 cursos · 36h no total", selo: "Em breve",
    breve: "Celular com confiança: WhatsApp, Pix, serviços e fotos, em linguagem simples e letra grande.",
    promessa: "Use o celular com confiança e sem medo: WhatsApp, Pix, serviços públicos e fotos da família — em linguagem simples, letra grande e no seu ritmo.",
    quem: "Pessoas com 60 anos ou mais que querem depender menos dos outros para usar o celular — e familiares que querem ajudar sem fazer tudo pela pessoa.",
    conquistas: ["Mexer no celular sem medo de estragar", "Usar o WhatsApp e reconhecer golpe antes de cair", "Pagar e receber Pix com segurança", "Resolver serviço público pelo celular e guardar suas fotos"],
    percurso: [
      ["1 · Primeiros passos (6h)", "O curso de entrada, gratuito na abertura, para perder o medo do aparelho."],
      ["2 · Um tema por vez", "WhatsApp, golpes, serviços, banco e Pix, foto e memória — cursos curtos de 6h."],
      ["3 · Sem nota e sem pressa", "Prática guiada, leitura assistida (botão Ouvir, A−/A+) e progresso salvo."],
    ],
    diag: { texto: "O diagnóstico Autonomia Digital 60+ está sendo preparado em linguagem simples, com letra grande e sem nota, para identificar necessidades e indicar o primeiro curso. Ele entra após avaliação e teste com pessoas 60+.", href: null, botao: null },
    chamada: "Os cursos estão em breve e serão testados com pessoas 60+ antes da abertura. Crie a conta gratuita para ser avisado.",
  },
  {
    slug: "saude-e-cuidado", nome: "Saúde e Cuidado", capa: "assets/capas-novas/programa-saude-e-cuidado.svg",
    meta: "4 cursos · 80h no total", selo: "Em breve",
    breve: "Saúde mental, atendimento humanizado e atenção psicossocial para quem cuida de pessoas.",
    promessa: "Cuidar de quem cuida: saúde mental no trabalho, atendimento humanizado e atenção psicossocial — formação prática para quem está na linha de frente.",
    quem: "Profissionais e trabalhadores da saúde, da assistência e do atendimento ao público, e gestores que querem equipes mais saudáveis e acolhedoras.",
    conquistas: ["Reconhecer sinais de sofrimento mental no trabalho", "Atender com humanização sem se anular", "Entender a rede de atenção psicossocial e encaminhar bem", "Cuidar de si para continuar cuidando dos outros"],
    percurso: [
      ["1 · Comece pelo introdutório", "Saúde Mental no Trabalho (20h, gratuito na abertura) abre o programa."],
      ["2 · Aprofunde no cuidado", "Humanização, atenção psicossocial e cuidar de quem cuida."],
      ["3 · Certificado por curso", "E certificado do programa ao concluir o percurso."],
    ],
    diag: null,
    chamada: "Os cursos estão em breve. Crie sua conta gratuita para ser avisado na abertura.",
  },
];
function slugPrograma(nome) {
  const pr = PROGRAMAS.find((p) => p.nome === nome);
  return pr ? pr.slug : "servidor-digital";
}
function viewPrograma(slug) {
  const pr = PROGRAMAS.find((p) => p.slug === slug);
  if (!pr) { app.innerHTML = `<p class="error">Programa não encontrado.</p><p><a href="#/trilhas">Ver programas</a></p>`; return; }
  const nomeCurto = pr.nomeCurto || pr.nome;
  const cursos = CURSOS_EM_BREVE.filter((c) => c.programa === pr.nome);
  app.innerHTML = `
    <p><a href="#/trilhas">← Todos os programas</a></p>
    <section class="curso-hero programa-hero ${classePrograma(pr.nome)}">
      <div class="curso-hero-texto">
        <p><span class="badge warn">${esc(pr.selo)}</span> <span class="badge">Programa</span></p>
        <h1>${esc(nomeCurto)}</h1>
        <p class="curso-promessa">${esc(pr.promessa)}</p>
        <div class="hero-selos">
          <span class="hero-selo"><b>▦</b> ${esc(pr.meta)}</span>
          <span class="hero-selo"><b>✓</b> certificado a cada curso</span>
          <span class="hero-selo"><b>◷</b> celular ou computador, no seu ritmo</span>
        </div>
        <p class="curso-hero-cta">${pr.diag?.href ? `<a class="btn light big" href="${pr.diag.href}">${esc(pr.diag.botao)}</a>` : ""}
        <a class="btn ${pr.diag?.href ? "ghost" : "light"} big" href="#/cadastro">Quero ser avisado da abertura</a></p>
      </div>
      ${imagemLink(pr.diag?.href || "#/cadastro", `<img class="curso-hero-capa" src="${pr.capa}" alt="Capa do programa ${esc(nomeCurto)}" />`, pr.diag?.href ? `${pr.diag.botao} — programa ${nomeCurto}` : `Quero ser avisado da abertura do programa ${nomeCurto}`, pr.diag?.href ? "Fazer diagnóstico →" : "Quero ser avisado →")}
    </section>
    <div class="curso-layout programa-layout ${classePrograma(pr.nome)}">
      <div class="curso-main">
        <section class="curso-secao secao-quem"><h2><span class="secao-icone" aria-hidden="true">◎</span> Para quem é este programa</h2><p>${esc(pr.quem)}</p></section>
        <section class="curso-secao secao-aprender"><h2><span class="secao-icone" aria-hidden="true">✓</span> O que você conquista</h2>
          <ul class="programa-conquistas">${pr.conquistas.map((q) => `<li>${esc(q)}</li>`).join("")}</ul></section>
        <section class="curso-secao secao-funciona"><h2><span class="secao-icone" aria-hidden="true">→</span> Percurso sugerido</h2>
          <div class="programa-percurso">${pr.percurso.map(([t, d]) => `<div class="programa-passo"><strong>${esc(t)}</strong><p>${esc(d)}</p></div>`).join("")}</div>
          <p>Depois da inscrição em cada curso, você entra na <strong>área do aluno</strong>: conteúdo detalhado, sala de aulas e os itens para iniciar.</p></section>
        ${pr.diag ? `<section class="curso-secao secao-diag"><h2><span class="secao-icone" aria-hidden="true">?</span> Diagnóstico do programa</h2>
          <p>${esc(pr.diag.texto)}</p>
          ${pr.diag.href ? `<p><a class="btn secondary" href="${pr.diag.href}">${esc(pr.diag.botao)}</a></p>` : `<p><span class="badge warn">Diagnóstico 60+ — em preparação</span></p>`}
        </section>` : `<section class="curso-secao secao-diag"><h2><span class="secao-icone" aria-hidden="true">?</span> Por onde começar?</h2>
          <p>Este programa não tem diagnóstico clínico — e não deve ter. Comece pelo curso introdutório e siga pela descrição de cada curso. Se a dúvida for sobre seu nível digital, faça o diagnóstico gratuito de competências digitais.</p>
          <p><a class="btn secondary" href="diagnostico/">Fazer o diagnóstico de competências digitais</a></p></section>`}
      </div>
      <aside class="curso-card-inscricao">
        ${imagemLink("#/cadastro", `<img class="curso-card-capa" src="${pr.capa}" alt="Capa do programa ${esc(nomeCurto)}" />`, `Quero ser avisado da abertura do programa ${nomeCurto}`, "Quero ser avisado →")}
        <p class="curso-card-status"><span class="badge warn">${esc(pr.selo)}</span></p>
        <ul class="curso-card-lista">
          <li><strong>${esc(pr.meta)}</strong></li>
          <li>Certificado a cada curso e do programa ao final</li>
          <li>Aulas ilustradas, leitura assistida e fixação comentada</li>
          <li>Celular ou computador, no seu ritmo</li>
        </ul>
        <div class="notice">${esc(pr.chamada)}</div>
        <p><a class="btn big curso-card-btn" href="#/cadastro">Quero ser avisado</a></p>
      </aside>
    </div>
    <section class="section programa-cursos ${classePrograma(pr.nome)}">
      <h2>Cursos do programa ${esc(nomeCurto)}</h2>
      <p class="lead">Toque na capa ou no título para conhecer cada curso. Status honesto em cada cartão: o que está aberto e o que está em breve.</p>
      ${(() => { const cards = [...(pr.slug === "servidor-digital" ? [INTRO_CARD, FEATURED_CARD] : []), ...emBreveCardsLista(false, pr.nome)]; return cards.length > 4 ? vitrineCursos(cards, `Cursos do programa ${nomeCurto}`) : `<div class="grid cursos-grid">${cards.join("")}</div>`; })()}
      ${cursos.length === 0 ? `<p class="muted">Cursos em preparação.</p>` : ""}
    </section>`;
  ativarVitrines();
}


// Card de programa no mesmo molde do card de curso (capa-link, selo, meta, breve descricao)
function programaCard(pr) {
  const nome = pr.nomeCurto || pr.nome;
  return `<article class="card produto programa-card ${classePrograma(pr.nome)}">
    <a class="capa-link" href="#/programa/${pr.slug}" aria-label="Conhecer o programa ${esc(nome)}">
      <img class="produto-capa" src="${pr.capa}" alt="Capa do programa ${esc(nome)}" loading="lazy" />
      <span class="capa-selo">${esc(pr.selo)}</span>
      <span class="capa-abrir" aria-hidden="true">Conhecer o programa →</span>
    </a>
    <div class="produto-corpo">
      <span class="badge programa-badge">Programa</span>
      <h3><a class="titulo-link" href="#/programa/${pr.slug}">${esc(nome)}</a></h3>
      <p class="produto-meta">▦ ${esc(pr.meta)}</p>
      <p class="meta card-desc">${esc(pr.breve)}</p>
      <div class="spacer"></div>
      <a class="btn" href="#/programa/${pr.slug}">Conhecer o programa</a>
    </div>
  </article>`;
}
function programaCards() { return PROGRAMAS.map(programaCard).join(""); }
// ava53-local (aguardando aval): mesma vitrine resumida dos cursos aplicada aos
// programas na home — 4 visiveis, setas/barra no computador (passo de 1 card,
// sem buraco com 5 programas), rolagem lateral no celular, botao p/ guia completa.
function vitrineProgramas() {
  const total = PROGRAMAS.length;
  return `<div class="cursos-vitrine programas-vitrine" data-vitrine data-tipo="programas" data-passo="1" data-total="${total}" aria-label="Programas">
    <div class="vitrine-topo">
      <p class="vitrine-contagem" data-vitrine-contagem>Mostrando ${Math.min(4, total)} de ${total} programas</p>
      <div class="vitrine-controles">
        <button type="button" class="vitrine-seta" data-vitrine-anterior aria-label="Ver programas anteriores" disabled>‹</button>
        <button type="button" class="vitrine-seta" data-vitrine-proxima aria-label="Ver mais programas">›</button>
      </div>
    </div>
    <div class="vitrine-janela"><div class="vitrine-trilha" data-vitrine-trilha>${programaCards()}</div></div>
    <div class="vitrine-barra" aria-hidden="true"><span data-vitrine-progresso></span></div>
    <p class="vitrine-acoes"><a class="btn secondary vitrine-todos" href="#/trilhas">Ver todos os programas</a></p>
  </div>`;
}

async function viewTracks() {
  app.innerHTML = `
    <section class="landing-hero pagina-hero"><div>
      <p class="eyebrow">Programas</p>
      <h1>Programas completos, do introdutório ao aprofundamento</h1>
      <p>Toque em um programa para conhecer a proposta, o percurso e os cursos. Certificado a cada curso e certificado do programa ao final.</p>
      </div>${imagemLink("#/trilhas", `<img class="pagina-hero-img" src="assets/paginas/pagina-programas.svg" alt="Aluna subindo a trilha dos cinco programas, do introdutório ao certificado" fetchpriority="high" />`, "Ver os programas", "Ver programas ↓", ' data-rolar-para="grade-programas"')}
    </section>
    <section class="section" id="grade-programas"><div class="grid grid-programas">${programaCards()}</div></section>`;
}

async function viewTrack(slug) {
  app.innerHTML = `<p class="muted">Carregando trilha…</p>`;
  const { data: track, error } = await supabase.from("tracks").select("*").eq("slug", slug).single();
  if (error || !track) {
    app.innerHTML = `<p class="error">Trilha não encontrada.</p><p><a href="#/trilhas">Ver trilhas</a></p>`;
    return;
  }
  const { data: items } = await supabase
    .from("track_courses")
    .select("position, required, course:courses(id, slug, title, subtitle, price_cents, status)")
    .eq("track_id", track.id)
    .order("position");
  const courses = (items || []).filter((i) => i.course);

  let myEnrolls = new Map(), myCerts = new Set(), trackCert = null, pendingOrder = false, hasTrackSeat = false;
  if (session) {
    const [{ data: enr }, { data: certs }, { data: tc }, { data: orders }] = await Promise.all([
      supabase.from("enrollments").select("course_id, status").eq("user_id", session.user.id),
      supabase.from("certificates").select("course_id").eq("user_id", session.user.id),
      supabase.from("track_certificates").select("*").eq("track_id", track.id).eq("user_id", session.user.id).maybeSingle(),
      supabase.from("track_orders").select("id").eq("track_id", track.id).eq("user_id", session.user.id).eq("status", "pendente"),
    ]);
    (enr || []).forEach((e) => myEnrolls.set(e.course_id, e.status));
    (certs || []).forEach((c) => myCerts.add(c.course_id));
    trackCert = tc;
    pendingOrder = Boolean(orders?.length);
    const instOrgs = myOrgs.filter((m) => m.org?.kind === "instituicao");
    for (const m of instOrgs) {
      const { data: avail } = await supabase.rpc("track_seats_available", { p_org: m.org_id, p_track: track.id });
      if (avail > 0) { hasTrackSeat = true; break; }
    }
  }
  const required = courses.filter((i) => i.required);
  const doneReq = required.filter((i) => myCerts.has(i.course.id)).length;
  const pct = required.length ? Math.round((doneReq / required.length) * 100) : 0;

  app.innerHTML = `
    <p><a href="#/trilhas">← Trilhas</a></p>
    ${imagemLink("#/trilhas", `<img class="trilha-img" src="assets/hero/hero-programas.svg" alt="Trilha de aprendizagem com paradas até a conclusão" loading="lazy" />`, "Ver todos os programas e trilhas", "Ver programas →")}
    <span class="badge ok">Trilha de aprendizagem</span>
    <h1>${esc(track.title)}</h1>
    <p class="muted">${esc(track.subtitle || "")}</p>
    <p>${esc(track.description || "")}</p>
    <p><span class="badge">${money(track.price_cents || 0)}${track.price_cents ? " (trilha completa)" : ""}</span>
       <span class="badge">Pacotes para instituições</span></p>
    <div id="track-buy" style="margin:14px 0"></div>
    ${session ? `<div class="panel" style="margin:16px 0">
      <p><strong>Seu progresso:</strong> ${doneReq} de ${required.length} curso(s) obrigatório(s) concluído(s) — ${pct}%</p>
      <div style="background:#e5ebf5;border-radius:8px;height:12px;overflow:hidden"><div style="background:#1d7a3a;height:100%;width:${pct}%"></div></div>
      ${trackCert
        ? `<p style="margin-top:10px"><span class="badge ok">Certificado da trilha emitido</span> Código <strong>${esc(trackCert.code)}</strong></p>`
        : pct === 100
          ? `<button class="btn" id="btn-track-cert" style="margin-top:10px">Emitir certificado da trilha</button><p id="tc-msg"></p>`
          : `<p class="muted" style="margin-top:8px">Conclua os cursos obrigatórios para emitir o certificado da trilha.</p>`}
    </div>` : `<p><a class="btn" href="#/cadastro">Criar conta para começar a trilha</a></p>`}
    <h2>Cursos da trilha</h2>
    ${courses.map((i, idx) => {
      const c = i.course;
      const status = myCerts.has(c.id) ? '<span class="badge ok">Concluído ✓</span>'
        : myEnrolls.get(c.id) === "ativa" ? '<span class="badge warn">Matriculado — em andamento</span>'
        : myEnrolls.get(c.id) === "pendente" ? '<span class="badge warn">Matrícula pendente</span>'
        : '<span class="badge">Não iniciado</span>';
      return `<div class="lesson-row"><span><strong>${idx + 1}. ${esc(c.title)}</strong>${i.required ? "" : ' <span class="badge">opcional</span>'}<br><span class="muted">${esc(c.subtitle || "")}</span></span>
        <span>${status} <a class="btn" href="#/curso/${esc(c.slug)}">Abrir</a></span></div>`;
    }).join("") || '<p class="muted">Cursos em preparação.</p>'}`;
  // Compra individual / vaga da instituição
  const buyBox = document.getElementById("track-buy");
  const allEnrolled = courses.length && courses.every((i) => myEnrolls.get(i.course.id) === "ativa");
  if (!session) {
    buyBox.innerHTML = `<a class="btn" href="#/cadastro">Criar conta para começar</a>`;
  } else if (allEnrolled) {
    buyBox.innerHTML = `<span class="badge ok">Você está matriculado nos cursos da trilha</span>`;
  } else if (pendingOrder) {
    buyBox.innerHTML = `<span class="badge warn">Compra aguardando confirmação do pagamento (Pix)</span>`;
  } else {
    buyBox.innerHTML = `
      ${hasTrackSeat ? `<button class="btn" id="btn-track-seat">Usar vaga da minha instituição</button>` : ""}
      <button class="btn ${hasTrackSeat ? "secondary" : ""}" id="btn-buy-track">${track.price_cents ? `Comprar a trilha — ${money(track.price_cents)}` : "Matricular-se na trilha gratuitamente"}</button>
      <p class="muted">A compra individual matricula você em todos os cursos da trilha. Instituições podem adquirir pacotes de vagas no painel da instituição.</p>
      <p id="buy-msg"></p>`;
    document.getElementById("btn-buy-track").addEventListener("click", async (e) => {
      e.target.disabled = true;
      const { data, error: err } = await supabase.rpc("buy_track", { p_track: track.id });
      if (err) { document.getElementById("buy-msg").innerHTML = `<span class="error">${esc(err.message)}</span>`; e.target.disabled = false; return; }
      toast(data === "ok" ? "Matrícula na trilha confirmada!" : "Compra registrada. A confirmação do pagamento (Pix) libera os cursos.");
      viewTrack(slug);
    });
    document.getElementById("btn-track-seat")?.addEventListener("click", async (e) => {
      e.target.disabled = true;
      const { data, error: err } = await supabase.rpc("enroll_with_track_seat", { p_track: track.id });
      if (err || data !== "ok") { document.getElementById("buy-msg").innerHTML = `<span class="error">${esc(err?.message || "Sem vaga disponível.")}</span>`; e.target.disabled = false; return; }
      toast("Matrícula na trilha confirmada pela sua instituição!"); viewTrack(slug);
    });
  }
  document.getElementById("btn-track-cert")?.addEventListener("click", async (e) => {
    e.target.disabled = true;
    const { data, error: err } = await supabase.rpc("issue_track_certificate", { p_track: track.id });
    const msg = document.getElementById("tc-msg");
    if (err) { msg.innerHTML = `<span class="error">${esc(err.message)}</span>`; e.target.disabled = false; return; }
    if (String(data).startsWith("ok:")) { toast("Certificado da trilha emitido!"); viewTrack(slug); }
    else { msg.innerHTML = `<span class="error">Ainda faltam cursos obrigatórios (${esc(String(data).split(":")[1] || "")}).</span>`; e.target.disabled = false; }
  });
}

// ---------- Página do curso publicado: camada 1 (apresentação) ----------
// Mesmo padrão duas camadas dos cursos em breve: apresentação profissional
// com capa e copy; conteúdo detalhado/aulas só na sala, após a inscrição.
const APRESENTACAO_PUBLICADO = {
  "competencias-digitais-servico-publico": {
    capa: "assets/capas-novas/curso-competencias-digitais.svg",
    capaAlt: "Servidores colaborando com planilha e documentos digitais",
    programa: "Servidor Digital",
    programaSlug: "servidor-digital",
    horas: 30,
    promessa: "Segurança, LGPD, LAI e governo digital para trabalhar com autonomia — sem precisar ser da área de tecnologia.",
    publico: "Servidores e profissionais que usam computador, e-mail e sistemas no trabalho e querem segurança e autonomia no digital, no ritmo de quem tem rotina cheia.",
    formato: "30h em 5 módulos de 6h, pelo celular ou computador, no seu ritmo e com progresso salvo",
    preRequisito: "Saber usar o celular ou o computador no básico (abrir navegador, e-mail e arquivos). Não é preciso conhecimento prévio de tecnologia.",
    naoPromete: "Não é formação em programação nem em suporte técnico, e não substitui as normas internas do seu órgão: é competência digital prática para o serviço público e para a vida.",
  },
};
function apresentacaoPublicado(course) {
  return APRESENTACAO_PUBLICADO[course.slug] || {
    capa: "assets/capas-novas/programa-servidor-digital.svg",
    capaAlt: `Capa do curso ${course.title}`,
    programa: course.category || "Curso publicado",
    programaSlug: null,
    horas: null,
    promessa: course.subtitle || "Curso on-line com aulas, avaliação e certificado verificável.",
    publico: course.description || "Para quem quer aprender no seu ritmo, pelo celular ou computador.",
    formato: "Pelo celular ou computador, no seu ritmo e com progresso salvo",
    preRequisito: "Não é preciso conhecimento prévio além do uso básico do celular ou computador.",
    naoPromete: "Não promete resultado sem estudo: o certificado depende de concluir as aulas e atingir a nota mínima nas avaliações.",
  };
}
async function viewCourse(slug) {
  app.innerHTML = `<p class="muted">Carregando curso…</p>`;
  const { data: course, error } = await supabase
    .from("courses")
    .select("*, owner:profiles!courses_owner_id_fkey(full_name, school, bio)")
    .eq("slug", slug)
    .single();

  if (error || !course) {
    app.innerHTML = `<p class="error">Curso não encontrado.</p><p><a href="#/">Voltar ao catálogo</a></p>`;
    return;
  }

  const [{ data: modules }, { data: pubLessons }] = await Promise.all([
    supabase.from("modules").select("*").eq("course_id", course.id).order("position"),
    supabase.from("public_lessons").select("*").order("position"),
  ]);
  const lessonsByModule = new Map();
  (pubLessons || []).forEach((l) => {
    if (!lessonsByModule.has(l.module_id)) lessonsByModule.set(l.module_id, []);
    lessonsByModule.get(l.module_id).push(l);
  });

  let enrollment = null;
  if (session) {
    const { data } = await supabase
      .from("enrollments")
      .select("*")
      .eq("course_id", course.id)
      .eq("user_id", session.user.id)
      .maybeSingle();
    enrollment = data;
  }

  const ap = apresentacaoPublicado(course);
  const totalAulas = (modules || []).reduce((n, m) => n + (lessonsByModule.get(m.id) || []).length, 0);
  const matriculado = enrollment?.status === "ativa" || profile?.role === "admin" || course.owner_id === session?.user?.id;
  const cta = !session
    ? `<a class="btn light big" href="#/cadastro">Criar conta gratuita e se matricular</a>`
    : matriculado
      ? `<a class="btn light big" href="#/sala/${esc(course.slug)}">Entrar na sala de aula →</a>`
      : enrollment?.status === "pendente"
        ? `<span class="badge warn">Matrícula aguardando confirmação do pagamento</span>`
        : `<button class="btn light big" id="btn-enroll">${course.price_cents === 0 ? "Matricular-se gratuitamente" : "Matricular-se"}</button>`;
  const ctaCard = !session
    ? `<a class="btn big curso-card-btn" href="#/cadastro">Criar conta e se matricular</a><p class="meta">Já tem conta? <a href="#/entrar">Entrar</a></p>`
    : matriculado
      ? `<a class="btn big curso-card-btn" href="#/sala/${esc(course.slug)}">Entrar na sala de aula →</a>`
      : enrollment?.status === "pendente"
        ? `<span class="badge warn">Matrícula aguardando confirmação do pagamento</span>`
        : `<button class="btn big curso-card-btn" id="btn-enroll-card">${course.price_cents === 0 ? "Matricular-se gratuitamente" : "Matricular-se"}</button>`;

  // Camada 1: apresentação. Módulos resumidos (título + nº de aulas);
  // a lista de aulas e o conteúdo detalhado ficam na sala (camada 2).
  app.innerHTML = `
    <p><a href="#/trilhas">← Programas</a>${ap.programaSlug ? ` · <a href="#/programa/${ap.programaSlug}">${esc(ap.programa)}</a>` : ""} · <a href="#/cursos">Todos os cursos</a></p>
    <section class="curso-hero ${classePrograma(ap.programa)}">
      <div class="curso-hero-texto">
        <p><span class="badge ok">Publicado · inscrições abertas</span> <span class="badge">${esc(ap.programa)}</span>${matriculado && session ? ' <span class="badge ok">Você está matriculado</span>' : ""}</p>
        <h1>${esc(course.title)}</h1>
        <p class="curso-promessa">${esc(ap.promessa)}</p>
        <div class="hero-selos">
          ${ap.horas ? `<span class="hero-selo"><b>◷</b> ${ap.horas}h de carga horária</span>` : ""}
          <span class="hero-selo"><b>▦</b> ${(modules || []).length} módulos${totalAulas ? ` · ${totalAulas} aulas` : ""}</span>
          <span class="hero-selo"><b>✓</b> certificado verificável</span>
          ${course.price_cents === 0 ? '<span class="hero-selo"><b>R$</b> gratuito</span>' : `<span class="hero-selo"><b>R$</b> ${money(course.price_cents)}</span>`}
        </div>
        <p class="curso-hero-cta">${cta}</p>
      </div>
      ${imagemLink(matriculado && session ? `#/sala/${esc(course.slug)}` : "#/cadastro", `<img class="curso-hero-capa" src="${ap.capa}" alt="${esc(ap.capaAlt)}" />`, matriculado && session ? `Entrar na sala de aula do curso ${course.title}` : `Criar conta gratuita e se matricular no curso ${course.title}`, matriculado && session ? "Entrar na sala →" : "Matricular-se →")}
    </section>
    <div class="curso-layout ${classePrograma(ap.programa)}">
      <div class="curso-main">
        <section class="curso-secao secao-quem"><h2><span class="secao-icone" aria-hidden="true">◎</span> Para quem é</h2><p>${esc(ap.publico)}</p></section>
        <section class="curso-secao secao-aprender"><h2><span class="secao-icone" aria-hidden="true">▦</span> O que você vai aprender</h2>
          ${(modules || []).map((m, i) => {
            const n = (lessonsByModule.get(m.id) || []).length;
            return `<div class="curso-modulo"><h3><span class="curso-modulo-num">${i + 1}</span> ${esc(m.title)}</h3>
            <p class="meta">${n ? `${n} aulas` : "Aulas em preparação"} · avaliação do módulo com nota mínima 6,0</p></div>`;
          }).join("") || '<p class="muted">Módulos em preparação.</p>'}
          <p>Depois da inscrição, você entra na <strong>área do aluno</strong>: sala de aulas com o conteúdo detalhado, exercícios, fixação comentada e questionários com gabarito.</p>
        </section>
        <section class="curso-secao secao-funciona"><h2><span class="secao-icone" aria-hidden="true">▶</span> Como funciona</h2>
          <p>${esc(ap.formato)}.</p>
          <p>Aulas ilustradas com leitura assistida (botão Ouvir, A−/A+), exercício dentro da matéria, fixação comentada ao fim de cada aula e avaliação por módulo com nota mínima 6,0 e refazer liberado. Certificado verificável ao concluir.</p>
          ${course.owner?.school || course.owner?.full_name ? `<p class="meta">Professor: ${esc(course.owner?.school || course.owner?.full_name)}</p>` : ""}
        </section>
        <section class="curso-secao secao-pre"><h2><span class="secao-icone" aria-hidden="true">✓</span> Pré-requisitos</h2><p>${esc(ap.preRequisito)}</p></section>
        <section class="curso-secao curso-nao-promete"><h2><span class="secao-icone" aria-hidden="true">!</span> O que este curso não promete</h2><p>${esc(ap.naoPromete)}</p></section>
        <section class="curso-secao secao-diag"><h2><span class="secao-icone" aria-hidden="true">?</span> Não sabe se este curso é para você?</h2>${diagnosticoBloco({ programa: ap.programa })}</section>
      </div>
      <aside class="curso-card-inscricao">
        ${imagemLink(matriculado && session ? `#/sala/${esc(course.slug)}` : "#/cadastro", `<img class="curso-card-capa" src="${ap.capa}" alt="${esc(ap.capaAlt)}" />`, matriculado && session ? `Entrar na sala de aula do curso ${course.title}` : `Criar conta e se matricular no curso ${course.title}`, matriculado && session ? "Entrar na sala →" : "Matricular-se →")}
        <p class="curso-card-status"><span class="badge ok">Publicado · inscrições abertas</span></p>
        <ul class="curso-card-lista">
          ${ap.horas ? `<li><strong>${ap.horas}h</strong> de carga horária</li>` : ""}
          <li><strong>${(modules || []).length} módulos</strong>${totalAulas ? ` · ${totalAulas} aulas` : ""}</li>
          <li>Avaliação por módulo · nota mínima 6,0</li>
          <li>Certificado verificável</li>
          <li>Celular ou computador, no seu ritmo</li>
        </ul>
        <p class="price">${course.price_cents === 0 ? "Gratuito" : money(course.price_cents)}</p>
        ${ctaCard}
      </aside>
    </div>`;

  document.querySelectorAll("#btn-enroll, #btn-enroll-card").forEach((b) => b.addEventListener("click", async (e) => {
    e.target.disabled = true;
    const free = course.price_cents === 0;
    // Curso pago: tenta usar vaga (assento) da instituição do aluno
    if (!free) {
      const { data: seatRes } = await supabase.rpc("enroll_with_seat", { p_course: course.id });
      if (seatRes === "ok") {
        toast("Matrícula confirmada pela sua instituição!");
        return viewCourse(slug);
      }
    }
    const { error: err } = await supabase.from("enrollments").insert({
      course_id: course.id,
      user_id: session.user.id,
      status: free ? "ativa" : "pendente",
      payment_status: free ? "gratuito" : "pendente",
    });
    if (err) {
      toast(`Não foi possível matricular: ${err.message}`);
      e.target.disabled = false;
      return;
    }
    toast(free ? "Matrícula confirmada!" : "Matrícula registrada. A confirmação do pagamento (Pix) libera o acesso.");
    viewCourse(slug);
  }));

}

// ---------- Sala de aula (AVA) ----------
const KIND_LABEL = { texto: "Texto", video: "Vídeo", apostila: "Apostila", questionario: "Questionário", link: "Link" };
const KIND_ICON = { texto: "≡", video: "▸", apostila: "⬇", questionario: "?", link: "↗" };
// Ilustrações das apostilas do curso, reaproveitadas na sala de aula (posição do módulo)
const MODULE_ART = {
  1: { src: "assets/img/modulo1-seguranca.webp", alt: "Servidora em frente ao computador, escudo de proteção e anzol de phishing barrado" },
  2: { src: "assets/img/modulo2-lgpd.webp", alt: "Profissional de saúde entregando pasta protegida a um cidadão, com escudo e cadeado" },
  3: { src: "assets/img/modulo3-lai.webp", alt: "Cidadão com lupa examinando gráficos e arquivos em prédio público envidraçado" },
  4: { src: "assets/img/modulo4-tecnologias.webp", alt: "Equipe trabalhando com painel digital, acessibilidade e assistente robô" },
  5: { src: "assets/img/modulo4-tecnologias.webp", alt: "Equipe consolidando informações em painel digital" },
  0: { src: "assets/img/modulo3-lai.webp", alt: "Cidadão examinando informações em prédio público" },
};
const COURSE_HOURS = 30; // teto do curso: 5 módulos de 6h

function readingToolbar() {
  return `<div class="read-tools" role="toolbar" aria-label="Ferramentas de leitura">
    <button class="btn secondary btn-sm" id="btn-ouvir" type="button">🔊 Ouvir a aula</button>
    <button class="btn secondary btn-sm" id="btn-parar-ouvir" type="button" hidden>⏹ Parar</button>
    <span class="read-tools-group" aria-label="Velocidade da leitura">
      <button class="btn secondary btn-sm" id="btn-vel-menos" type="button" aria-label="Diminuir a velocidade da leitura">−</button>
      <span class="read-vel-label" id="vel-label">1,0×</span>
      <button class="btn secondary btn-sm" id="btn-vel-mais" type="button" aria-label="Aumentar a velocidade da leitura">+</button>
    </span>
    <span class="read-tools-group" aria-label="Tamanho da letra">
      <button class="btn secondary btn-sm" id="btn-letra-menos" type="button" aria-label="Diminuir a letra">A−</button>
      <button class="btn secondary btn-sm" id="btn-letra-mais" type="button" aria-label="Aumentar a letra">A+</button>
    </span>
  </div>`;
}

function bindReadingTools() {
  const textEl = document.querySelector(".ava-text");
  if (!textEl) return;
  let scale = Number(localStorage.getItem("ava-letra") || 100);
  const apply = () => { textEl.style.fontSize = `${(1.02 * scale) / 100}rem`; localStorage.setItem("ava-letra", scale); };
  apply();
  document.getElementById("btn-letra-mais")?.addEventListener("click", () => { scale = Math.min(160, scale + 10); apply(); });
  document.getElementById("btn-letra-menos")?.addEventListener("click", () => { scale = Math.max(80, scale - 10); apply(); });
  const btnOuvir = document.getElementById("btn-ouvir");
  const btnParar = document.getElementById("btn-parar-ouvir");
  let velocidade = Number(localStorage.getItem("ava-velocidade") || 1);
  if (!(velocidade >= 0.5 && velocidade <= 2)) velocidade = 1;
  const velLabel = document.getElementById("vel-label");
  const mostraVel = () => { if (velLabel) velLabel.textContent = `${velocidade.toFixed(2).replace(/0$/, "").replace(".", ",")}×`; };
  mostraVel();
  let partesLeitura = [];
  let parteAtual = 0;
  const falarDesde = (inicio) => {
    speechSynthesis.cancel();
    parteAtual = inicio;
    partesLeitura.slice(inicio).forEach((parte, i) => {
      const u = new SpeechSynthesisUtterance(parte.trim());
      u.lang = "pt-BR"; u.rate = velocidade;
      const voz = speechSynthesis.getVoices().find((v) => v.lang?.startsWith("pt"));
      if (voz) u.voice = voz;
      u.onend = () => { parteAtual = inicio + i + 1; };
      speechSynthesis.speak(u);
    });
    btnOuvir.textContent = "⏸ Pausar";
    if (btnParar) btnParar.hidden = false;
  };
  const mudaVel = (delta) => {
    velocidade = Math.min(2, Math.max(0.5, Math.round((velocidade + delta) * 100) / 100));
    localStorage.setItem("ava-velocidade", velocidade);
    mostraVel();
    if ("speechSynthesis" in window && (speechSynthesis.speaking || speechSynthesis.paused) && partesLeitura.length) {
      falarDesde(Math.min(parteAtual, partesLeitura.length - 1));
    }
  };
  document.getElementById("btn-vel-mais")?.addEventListener("click", () => mudaVel(0.25));
  document.getElementById("btn-vel-menos")?.addEventListener("click", () => mudaVel(-0.25));
  btnOuvir?.addEventListener("click", () => {
    if (!("speechSynthesis" in window)) { toast("Este navegador não tem leitura em voz alta."); return; }
    if (speechSynthesis.speaking && !speechSynthesis.paused) { speechSynthesis.pause(); btnOuvir.textContent = "▶ Continuar ouvindo"; return; }
    if (speechSynthesis.paused) { speechSynthesis.resume(); btnOuvir.textContent = "⏸ Pausar"; return; }
    const titulo = document.querySelector(".ava-main h2")?.innerText || "";
    const texto = `${titulo}. ${textEl.innerText}`;
    partesLeitura = texto.match(/[^.!?]+[.!?]+|[^.!?]+$/g) || [texto];
    falarDesde(0);
  });
  btnParar?.addEventListener("click", () => {
    speechSynthesis.cancel();
    parteAtual = 0;
    btnOuvir.textContent = "🔊 Ouvir a aula";
    btnParar.hidden = true;
  });
}

function fixacaoHtml(modulePosition, lessonPosition) {
  const banco = FIXACAO[modulePosition];
  if (!banco?.length) return "";
  const q = banco[Math.abs(lessonPosition) % banco.length];
  return `<section class="fixacao" aria-label="Exercício de fixação">
    <h3>✎ Fixação rápida</h3>
    <p><strong>${esc(q.question)}</strong></p>
    <div class="fixacao-opts">
      ${q.options.map((opt, i) => `<button type="button" class="fixacao-opt" data-i="${i}">${esc(opt)}</button>`).join("")}
    </div>
    <p class="fixacao-feedback" hidden></p>
  </section>`;
}

function bindFixacao(modulePosition, lessonPosition) {
  const banco = FIXACAO[modulePosition];
  if (!banco?.length) return;
  const q = banco[Math.abs(lessonPosition) % banco.length];
  const box = document.querySelector(".fixacao");
  if (!box) return;
  box.querySelectorAll(".fixacao-opt").forEach((btn) => btn.addEventListener("click", () => {
    const i = Number(btn.dataset.i);
    const ok = i === q.correct_index;
    box.querySelectorAll(".fixacao-opt").forEach((b) => {
      b.disabled = true;
      if (Number(b.dataset.i) === q.correct_index) b.classList.add("fixacao-right");
      else if (b === btn) b.classList.add("fixacao-wrong");
    });
    const fb = box.querySelector(".fixacao-feedback");
    fb.hidden = false;
    fb.innerHTML = `${ok ? '<span class="success">✓ Isso mesmo!</span>' : '<span class="error">✗ Não foi desta vez.</span>'} ${esc(q.explain)}`;
  }));
}

// Markdown mínimo e seguro (escapa HTML antes de formatar)
function md(src) {
  const inline = (s) =>
    esc(s)
      .replace(/\[([^\]]+)\]\((https?:[^)\s]+)\)/g, '<a href="$2" target="_blank" rel="noopener">$1</a>')
      .replace(/\*\*([^*]+)\*\*/g, "<strong>$1</strong>")
      .replace(/(^|[^*])\*([^*\n]+)\*/g, "$1<em>$2</em>")
      .replace(/`([^`]+)`/g, "<code>$1</code>");
  const lines = String(src || "").split(/\r?\n/);
  let html = "", list = null, para = [];
  const flushPara = () => { if (para.length) { html += `<p>${inline(para.join(" "))}</p>`; para = []; } };
  const flushList = () => { if (list) { html += `</${list}>`; list = null; } };
  for (const raw of lines) {
    const line = raw.trim();
    if (!line) { flushPara(); flushList(); continue; }
    const h = line.match(/^(#{1,4})\s+(.*)/);
    if (h) { flushPara(); flushList(); const n = Math.min(h[1].length + 1, 5); html += `<h${n}>${inline(h[2])}</h${n}>`; continue; }
    if (/^(-{3,}|\*{3,})$/.test(line)) { flushPara(); flushList(); html += "<hr />"; continue; }
    if (line.startsWith("> ")) { flushPara(); flushList(); html += `<blockquote>${inline(line.slice(2))}</blockquote>`; continue; }
    const ul = line.match(/^[-*]\s+(.*)/);
    const ol = line.match(/^\d+[.)]\s+(.*)/);
    if (ul || ol) {
      flushPara();
      const tag = ul ? "ul" : "ol";
      if (list !== tag) { flushList(); html += `<${tag}>`; list = tag; }
      html += `<li>${inline((ul || ol)[1])}</li>`;
      continue;
    }
    flushList();
    para.push(line);
  }
  flushPara(); flushList();
  return html;
}

let classroomCache = null;
async function loadClassroom(slug) {
  const cacheKey = `${slug}:${session?.user?.id || "visitante"}`;
  if (classroomCache?.key === cacheKey) return classroomCache.ctx;
  const { data: course } = await supabase
    .from("courses")
    .select("*, owner:profiles!courses_owner_id_fkey(full_name, school)")
    .eq("slug", slug)
    .single();
  if (!course) return null;
  const { data: modules } = await supabase.from("modules").select("*").eq("course_id", course.id).order("position");
  const moduleIds = (modules || []).map((m) => m.id);
  let enrollment = null, progress = new Set(), attempts = [], cert = null;
  if (session) {
    const [{ data: enr }, { data: prog }, { data: att }, { data: ct }] = await Promise.all([
      supabase.from("enrollments").select("*").eq("course_id", course.id).eq("user_id", session.user.id).maybeSingle(),
      supabase.from("lesson_progress").select("lesson_id").eq("user_id", session.user.id),
      supabase.from("quiz_attempts").select("*").eq("user_id", session.user.id).order("created_at", { ascending: false }),
      supabase.from("certificates").select("*").eq("course_id", course.id).eq("user_id", session.user.id).maybeSingle(),
    ]);
    enrollment = enr;
    progress = new Set((prog || []).map((p) => p.lesson_id));
    attempts = att || [];
    cert = ct;
  }
  const isOwner = session && (course.owner_id === session.user.id || profile?.role === "admin");
  const enrolled = enrollment?.status === "ativa";
  // Conteúdo completo só vem do banco para matriculado/dono/admin/prévia (RLS).
  // Para os demais, a vitrine pública (public_lessons) lista os títulos.
  let lessons = [];
  if (enrolled || isOwner) {
    const { data } = await supabase.from("lessons").select("*").in("module_id", moduleIds).order("position");
    lessons = data || [];
  } else {
    const { data: pub } = await supabase.from("public_lessons").select("*").in("module_id", moduleIds).order("position");
    lessons = pub || [];
    const previewIds = lessons.filter((l) => l.is_preview).map((l) => l.id);
    if (previewIds.length) {
      const { data: full } = await supabase.from("lessons").select("*").in("id", previewIds);
      const byId = new Map((full || []).map((l) => [l.id, l]));
      lessons = lessons.map((l) => byId.get(l.id) || l);
    }
  }
  const ordered = [];
  (modules || []).forEach((m) => lessons.filter((l) => l.module_id === m.id).forEach((l) => ordered.push(l)));
  const ctx = { course, modules: modules || [], lessons: ordered, enrollment, enrolled, isOwner, progress, attempts, cert };
  classroomCache = { key: cacheKey, ctx };
  return ctx;
}

function classroomProgress(ctx) {
  const total = ctx.lessons.length;
  const done = ctx.lessons.filter((l) => ctx.progress.has(l.id)).length;
  return { total, done, pct: total ? Math.round((done / total) * 100) : 0 };
}

async function markComplete(ctx, lesson) {
  if (!session || ctx.progress.has(lesson.id)) return;
  const { error } = await supabase.from("lesson_progress").insert({ lesson_id: lesson.id, user_id: session.user.id });
  if (!error) ctx.progress.add(lesson.id);
  return error;
}

let classroomSeq = 0;
async function viewClassroom(slug, lessonId) {
  const seq = ++classroomSeq;
  app.innerHTML = `<p class="muted">Carregando sala de aula…</p>`;
  const ctx = await loadClassroom(slug);
  if (seq !== classroomSeq) return; // navegação mais nova venceu
  if (!ctx) { app.innerHTML = `<p class="error">Curso não encontrado.</p><p><a href="#/">Voltar ao catálogo</a></p>`; return; }
  const { course, modules, lessons } = ctx;
  const canAccess = (l) => ctx.enrolled || ctx.isOwner || l.is_preview;
  // Retomar de onde parou: primeira aula acessível ainda não concluída
  let current = lessons.find((l) => String(l.id) === String(lessonId));
  if (!current) current = lessons.find((l) => canAccess(l) && !ctx.progress.has(l.id)) || lessons.find(canAccess) || lessons[0];
  const { total, done, pct } = classroomProgress(ctx);
  const idx = lessons.findIndex((l) => l.id === current?.id);
  const prev = lessons[idx - 1], next = lessons[idx + 1];
  const bestAttempt = (lid) => ctx.attempts.filter((a) => a.lesson_id === lid).sort((a, b) => b.score - a.score)[0];

  const sidebar = modules.map((m) => `
    <div class="ava-module"><h4>${esc(m.title)}</h4>
    ${lessons.filter((l) => l.module_id === m.id).map((l) => `
      <a class="ava-lesson ${current?.id === l.id ? "active" : ""} ${canAccess(l) ? "" : "locked"}" href="#/sala/${esc(slug)}/aula/${l.id}">
        <span class="ava-check">${ctx.progress.has(l.id) ? "✓" : KIND_ICON[l.kind] || "•"}</span>
        <span class="ava-lesson-title">${esc(l.title)}</span>
        ${l.is_preview && !ctx.enrolled ? '<span class="badge ok">Prévia</span>' : canAccess(l) ? "" : '<span class="badge">🔒</span>'}
      </a>`).join("")}
    </div>`).join("");

  let main = "";
  if (!current) {
    main = `<p class="muted">Este curso ainda não tem aulas.</p>`;
  } else if (!canAccess(current)) {
    main = `
      <h2>${esc(current.title)}</h2>
      <div class="notice"><strong>Aula exclusiva para alunos matriculados.</strong>
      ${session
        ? `Você ainda não está matriculado neste curso. <a href="#/curso/${esc(slug)}">Matricule-se na página do curso</a> para liberar todas as aulas, questionários e o certificado.`
        : `Crie sua conta gratuita e matricule-se para liberar todas as aulas, questionários e o certificado. A aula de prévia está aberta para você conhecer o curso.`}
      </div>
      <p>${session ? `<a class="btn" href="#/curso/${esc(slug)}">Ir para a matrícula</a>` : `<a class="btn" href="#/cadastro">Criar conta gratuita</a> <a class="btn secondary" href="#/entrar">Já tenho conta</a>`}</p>`;
  } else {
    const doneBadge = ctx.progress.has(current.id) ? '<span class="badge ok">✓ Concluída</span>' : "";
    let body = "";
    if (current.kind === "video" && current.youtube_id) {
      body = `<div class="ava-video"><iframe src="https://www.youtube-nocookie.com/embed/${esc(current.youtube_id)}" title="${esc(current.title)}" allowfullscreen loading="lazy" referrerpolicy="strict-origin-when-cross-origin"></iframe></div>
        <p class="muted small">Não abriu? <a href="https://www.youtube.com/watch?v=${esc(current.youtube_id)}" target="_blank" rel="noopener">Assistir no YouTube</a></p>
        <div class="ava-text">${md(current.body)}</div>`;
    } else if (current.kind === "apostila") {
      body = `<div class="ava-text">${md(current.body)}</div>
        ${current.external_url ? `<p><a class="btn big" href="${esc(current.external_url)}" target="_blank" rel="noopener">⬇ Abrir / baixar apostila (PDF)</a></p>
        <p class="muted small">A apostila abre em nova aba. Depois de baixar, marque a aula como concluída.</p>` : '<p class="error">Apostila ainda sem arquivo ligado.</p>'}`;
    } else if (current.kind === "questionario") {
      const best = bestAttempt(current.id);
      body = `<div class="ava-text"><p>Questionário de avaliação do módulo: <strong>18 questões</strong>, nota de 0 a 10, <strong>nota mínima 6,0 para aprovação</strong>. Se não atingir, revise o módulo e refaça — todas as tentativas ficam registradas e vale a melhor nota.</p></div>
        ${best ? `<p class="muted">Sua melhor nota até agora: <strong>${(Math.round((best.score / best.total) * 100) / 10).toFixed(1).replace(".", ",")}</strong> (${best.score}/${best.total}) ${best.passed ? '<span class="badge ok">Aprovado</span>' : '<span class="badge warn">Abaixo de 6,0</span>'}</p>` : ""}
        <div id="quiz-box"><p class="muted">Carregando questões…</p></div>`;
    } else if (current.kind === "link" && current.external_url) {
      body = `<div class="ava-text">${md(current.body)}</div><p><a class="btn" href="${esc(current.external_url)}" target="_blank" rel="noopener">Abrir material ↗</a></p>`;
    } else {
      body = `<div class="ava-text">${md(current.body) || '<p class="muted">Conteúdo em preparação.</p>'}</div>`;
    }
    const completeBtn = current.kind === "questionario"
      ? `<p class="muted small">A aula é concluída automaticamente ao atingir a nota mínima 6,0 no questionário do módulo.</p>`
      : ctx.progress.has(current.id)
        ? `<span class="badge ok">✓ Aula concluída</span>`
        : session
          ? `<button class="btn" id="btn-complete">Marcar como concluída</button>`
          : `<p class="muted small">Você está vendo a prévia. <a href="#/cadastro">Crie sua conta</a> e matricule-se para salvar seu progresso.</p>`;
    const mod = modules.find((m) => m.id === current.module_id);
    const art = MODULE_ART[mod?.position ?? 0];
    main = `
      <p class="muted small">${esc(mod?.title || "")} · ${KIND_LABEL[current.kind] || current.kind} ${doneBadge}</p>
      <h2>${esc(current.title)}</h2>
      ${art ? `<figure class="ava-art">${imagemLink(`#/curso/${esc(slug)}`, `<img src="${art.src}" alt="${esc(art.alt)}" loading="lazy" />`, "Ver a página de apresentação do curso", "Página do curso →")}</figure>` : ""}
      ${current.kind === "texto" || current.kind === "video" ? readingToolbar() : ""}
      ${body}
      ${current.kind === "texto" ? fixacaoHtml(mod?.position ?? 0, current.position) : ""}
      <div class="ava-actions">${completeBtn}</div>`;
  }

  const certBox = ctx.cert
    ? `<div class="notice success-box"><strong>🎓 Certificado emitido!</strong> Código <strong>${esc(ctx.cert.code)}</strong> ·
       <a href="#/certificado/${esc(ctx.cert.code)}">Ver / imprimir certificado</a> ·
       <a href="#/verificar">Verificação pública</a></div>`
    : ctx.enrolled && total > 0 && done === total
      ? `<div class="notice success-box"><strong>Você concluiu 100% do curso!</strong>
         Critério: todas as ${total} aulas concluídas e aprovação (nota mínima 6,0) nos questionários dos 5 módulos, dentro da carga de ${COURSE_HOURS}h.
         <p><button class="btn big" id="btn-cert">Emitir meu certificado</button></p></div>`
      : ctx.enrolled
        ? `<p class="muted small">Certificado de ${COURSE_HOURS}h: emitido ao concluir 100% das aulas e aprovar nos questionários dos módulos (nota mínima 6,0). Faltam ${total - done} aula(s).</p>`
        : "";

  app.innerHTML = `
    <p><a href="#/curso/${esc(slug)}">← Página do curso</a> · <a href="#/minha-area">Minha área</a></p>
    <h1>${esc(course.title)}</h1>
    ${ctx.enrolled || ctx.isOwner ? `
    <div class="ava-progress" role="progressbar" aria-valuenow="${pct}" aria-valuemin="0" aria-valuemax="100" aria-label="Progresso no curso">
      <div class="ava-progress-bar" style="width:${pct}%"></div>
    </div>
    <p class="muted small">${done} de ${total} aulas concluídas · ${pct}%</p>` : `<p><span class="badge warn">Você não está matriculado — vendo a prévia aberta</span></p>`}
    ${certBox}
    <div class="ava-layout">
      <aside class="ava-sidebar">${sidebar}</aside>
      <section class="ava-main panel">${main}
        <div class="ava-nav">
          ${prev ? `<a class="btn secondary" href="#/sala/${esc(slug)}/aula/${prev.id}">← Anterior</a>` : "<span></span>"}
          ${next ? `<a class="btn" href="#/sala/${esc(slug)}/aula/${next.id}">Próxima aula →</a>` : "<span></span>"}
        </div>
      </section>
    </div>`;

  bindReadingTools();
  bindFixacao(modules.find((m) => m.id === current?.module_id)?.position ?? 0, current?.position ?? 0);
  document.getElementById("btn-complete")?.addEventListener("click", async (e) => {
    e.target.disabled = true;
    const err = await markComplete(ctx, current);
    if (err) { toast(`Não foi possível salvar: ${err.message}`); e.target.disabled = false; return; }
    toast("Aula concluída! Progresso salvo.");
    if (next) location.hash = `#/sala/${slug}/aula/${next.id}`;
    else viewClassroom(slug, current.id);
  });

  document.getElementById("btn-cert")?.addEventListener("click", async (e) => {
    e.target.disabled = true;
    const { data, error } = await supabase.from("certificates")
      .insert({ course_id: course.id, user_id: session.user.id }).select().single();
    if (error) { toast(`Não foi possível emitir: ${error.message}`); e.target.disabled = false; return; }
    toast("Certificado emitido!");
    location.hash = `#/certificado/${data.code}`;
  });

  if (current?.kind === "questionario" && canAccess(current)) renderQuiz(ctx, current, slug, next);
}

async function renderQuiz(ctx, lesson, slug, next) {
  const box = document.getElementById("quiz-box");
  if (!box) return;
  const { data: dbQuestions, error } = await supabase
    .from("quiz_questions").select("*").eq("lesson_id", lesson.id).order("position");
  if (error || !dbQuestions?.length) { box.innerHTML = `<p class="error">Não foi possível carregar as questões${error ? `: ${esc(error.message)}` : ""}.</p>`; return; }
  // Completa para 15-20 questões com o banco complementar do módulo (18 no total)
  const modPos = ctx.modules.find((m) => m.id === lesson.module_id)?.position ?? 0;
  const extras = (EXTRA_QUESTIONS[modPos] || []).map((q, i) => ({ id: `extra-${modPos}-${i}`, ...q }));
  const questions = [...dbQuestions, ...extras].slice(0, 20);
  const minGrade = 6.0;
  box.innerHTML = `
    <div class="quiz-shell">
      <aside class="quiz-map" aria-label="Mapa de questões">
        <p class="quiz-map-title">Questões</p>
        <div class="quiz-map-grid">
          ${questions.map((q, qi) => `<button type="button" class="quiz-map-btn" data-go="${qi}" aria-label="Ir para a questão ${qi + 1}">${qi + 1}</button>`).join("")}
        </div>
        <p class="quiz-map-count" id="quiz-count">0 de ${questions.length} respondidas</p>
        <div class="quiz-progress" role="progressbar" aria-valuemin="0" aria-valuemax="${questions.length}" aria-valuenow="0" id="quiz-progress"><span style="width:0%"></span></div>
        <p class="quiz-map-legend"><span class="dot done"></span> respondida <span class="dot todo"></span> pendente</p>
      </aside>
      <form id="quiz-form" class="quiz-main">
        ${questions.map((q, qi) => `
          <fieldset class="quiz-q" data-q="${q.id}" data-qi="${qi}" id="quiz-q-${qi}">
            <legend class="quiz-legend"><span class="quiz-num">${qi + 1}</span><span class="quiz-qtext">${esc(q.question)}</span></legend>
            ${(q.options || []).map((opt, oi) => `
              <label class="quiz-opt"><input type="radio" name="q${q.id}" value="${oi}" /> <span class="quiz-letter">${"ABCDE"[oi] || oi + 1}</span><span>${esc(opt)}</span></label>`).join("")}
            <p class="quiz-clear-row"><button type="button" class="quiz-clear" data-clear="${q.id}">Limpar minha escolha</button></p>
            <p class="quiz-feedback" hidden></p>
          </fieldset>`).join("")}
        <button class="btn big quiz-submit" type="submit">Enviar respostas e ver a correção</button>
        <p id="quiz-result"></p>
      </form>
    </div>`;
  const quizForm = document.getElementById("quiz-form");
  const refreshQuizMap = () => {
    let answered = 0;
    questions.forEach((q, qi) => {
      const has = !!quizForm.querySelector(`input[name="q${q.id}"]:checked`);
      if (has) answered++;
      box.querySelector(`.quiz-map-btn[data-go="${qi}"]`)?.classList.toggle("done", has);
      document.getElementById(`quiz-q-${qi}`)?.classList.toggle("answered", has);
    });
    const count = document.getElementById("quiz-count");
    if (count) count.textContent = `${answered} de ${questions.length} respondidas`;
    const bar = document.getElementById("quiz-progress");
    if (bar) { bar.setAttribute("aria-valuenow", answered); bar.querySelector("span").style.width = `${(answered / questions.length) * 100}%`; }
    return answered;
  };
  quizForm.addEventListener("change", refreshQuizMap);
  box.querySelectorAll(".quiz-map-btn").forEach((b) => b.addEventListener("click", () => {
    document.getElementById(`quiz-q-${b.dataset.go}`)?.scrollIntoView({ behavior: "smooth", block: "start" });
  }));
  box.querySelectorAll(".quiz-clear").forEach((b) => b.addEventListener("click", () => {
    quizForm.querySelectorAll(`input[name="q${b.dataset.clear}"]`).forEach((r) => { r.checked = false; });
    refreshQuizMap();
  }));
  document.getElementById("quiz-form").addEventListener("submit", async (e) => {
    e.preventDefault();
    const form = e.target;
    const answeredNow = refreshQuizMap();
    if (answeredNow < questions.length) {
      const firstOpen = questions.findIndex((q) => !form.querySelector(`input[name="q${q.id}"]:checked`));
      const result0 = document.getElementById("quiz-result");
      result0.innerHTML = `<span class="error"><strong>Faltam ${questions.length - answeredNow} questão(ões).</strong></span> Respondidas contam para a nota; as em branco valem zero. Complete e envie de novo.`;
      document.getElementById(`quiz-q-${firstOpen}`)?.scrollIntoView({ behavior: "smooth", block: "center" });
      return;
    }
    let score = 0;
    questions.forEach((q) => {
      const chosen = Number(form.querySelector(`input[name="q${q.id}"]:checked`)?.value);
      const ok = chosen === q.correct_index;
      if (ok) score++;
      const fs = form.querySelector(`fieldset[data-q="${q.id}"]`);
      fs.classList.toggle("quiz-right", ok);
      fs.classList.toggle("quiz-wrong", !ok);
      const fb = fs.querySelector(".quiz-feedback");
      fb.hidden = false;
      fb.innerHTML = ok
        ? `<span class="success">✓ Correto.</span>`
        : `<span class="error">✗ Não foi desta vez.</span> Resposta certa: <strong>${esc((q.options || [])[q.correct_index] || "")}</strong>`;
    });
    const grade = Math.round((score / questions.length) * 100) / 10;
    const passed = grade >= minGrade;
    const result = document.getElementById("quiz-result");
    let saved = "";
    if (session) {
      const { error: attErr } = await supabase.from("quiz_attempts")
        .insert({ lesson_id: lesson.id, user_id: session.user.id, score, total: questions.length, passed });
      if (!attErr && passed) await markComplete(ctx, lesson);
      saved = attErr ? ` (não foi possível salvar a tentativa: ${esc(attErr.message)})` : " Tentativa registrada.";
    }
    result.innerHTML = passed
      ? `<span class="success"><strong>Nota ${grade.toFixed(1).replace(".", ",")} (${score}/${questions.length} acertos) — aprovado!</strong> Aula concluída.${saved}</span>
         ${next ? `<p><a class="btn" href="#/sala/${esc(slug)}/aula/${next.id}">Próxima aula →</a></p>` : `<p><a class="btn" href="#/sala/${esc(slug)}">Voltar à sala de aula</a></p>`}`
      : `<span class="error"><strong>Nota ${grade.toFixed(1).replace(".", ",")} (${score}/${questions.length} acertos) — abaixo da nota mínima 6,0.</strong></span> Revise as aulas do módulo e tente de novo: você pode refazer quantas vezes precisar, e todas as tentativas ficam registradas.${saved}
         <p><button class="btn secondary" type="button" onclick="location.reload()">Refazer o questionário</button></p>`;
    result.scrollIntoView({ behavior: "smooth", block: "center" });
  });
}

async function viewCertificate(code) {
  app.innerHTML = `<p class="muted">Carregando certificado…</p>`;
  const { data, error } = await supabase.rpc("verify_certificate", { p_code: code });
  if (error || !data?.length) {
    app.innerHTML = `<p class="error">Certificado não encontrado para o código ${esc(code)}.</p><p><a href="#/verificar">Verificar outro código</a></p>`;
    return;
  }
  const c = data[0];
  const date = new Date(c.issued_at).toLocaleDateString("pt-BR", { day: "2-digit", month: "long", year: "numeric" });
  app.innerHTML = `
    <div class="certificate" id="certificate">
      <p class="eyebrow">${esc(PLATFORM_NAME)}</p>
      <h1>Certificado de Conclusão</h1>
      <p>Certificamos que</p>
      <p class="cert-name">${esc(c.student_name)}</p>
      <p>concluiu o curso</p>
      <p class="cert-course">${esc(c.course_title)}</p>
      <p>com carga horária de <strong>${COURSE_HOURS} horas</strong>, tendo sido aprovado(a) nos questionários de avaliação dos módulos (nota mínima 6,0).</p>
      <p class="muted">Emitido em ${esc(date)} · Código de verificação: <strong>${esc(code)}</strong></p>
      <p class="muted small">Autenticidade verificável em ${esc(location.origin + location.pathname)}#/verificar informando o código acima.</p>
    </div>
    <p class="no-print" style="text-align:center"><button class="btn" onclick="window.print()">Imprimir / salvar em PDF</button>
    <a class="btn secondary" href="#/minha-area">Minha área</a></p>`;
}

// ---------- Autenticação ----------

// ---------- Painéis por perfil (ava60): cards, perfil editável, suporte ----------
function painelCard(img, alt, titulo, numero, desc, href, rotulo, rolarPara = "", extraBtn = "") {
  const rolar = rolarPara ? ` data-rolar-para="${rolarPara}"` : "";
  // ava64: card inteiro clicável (imagem, título, texto e botão) — no celular
  // o toque natural é no meio do card, não só na imagem/botão.
  return `<article class="card produto painel-card" data-card-clicavel>${imagemLink(href, `<img class="produto-capa" src="${img}" alt="${esc(alt)}" loading="lazy" />`, rotulo, "Abrir →", rolar)}<div class="produto-corpo"><h3><a class="painel-titulo-link" href="${href}"${rolar}${extraBtn}>${esc(titulo)}</a></h3>${numero !== "" ? `<p class="painel-numero">${esc(numero)}</p>` : ""}<p class="card-desc">${esc(desc)}</p><div class="spacer"></div><a class="btn" href="${href}"${rolar}${extraBtn}>${esc(rotulo)}</a></div></article>`;
}
function perfilFormHtml(prefixo) {
  return `<form id="${prefixo}-perfil-form" class="panel painel-form">
    <h3>Meus dados</h3>
    <label for="${prefixo}-nome">Nome completo</label>
    <input id="${prefixo}-nome" value="${esc(profile?.full_name || "")}" autocomplete="name" required />
    <label for="${prefixo}-email">E-mail de acesso (não editável aqui)</label>
    <input id="${prefixo}-email" value="${esc(session?.user?.email || "")}" disabled />
    <label for="${prefixo}-escola">Escola / órgão / local de atuação</label>
    <input id="${prefixo}-escola" value="${esc(profile?.school || "")}" />
    <label for="${prefixo}-bio">Sobre você (aparece para alunos, se você for professor)</label>
    <textarea id="${prefixo}-bio" rows="3">${esc(profile?.bio || "")}</textarea>
    <button class="btn" type="submit">Salvar meus dados</button>
    <p class="muted">Papel da conta: <strong>${esc(profile?.role || "aluno")}</strong>. Troca de papel e de e-mail de acesso só pela administração, a seu pedido.</p>
    <p id="${prefixo}-perfil-msg"></p></form>`;
}
function bindPerfilForm(prefixo) {
  document.getElementById(`${prefixo}-perfil-form`)?.addEventListener("submit", async (e) => {
    e.preventDefault();
    const msg = document.getElementById(`${prefixo}-perfil-msg`);
    const dados = {
      full_name: document.getElementById(`${prefixo}-nome`).value.trim(),
      school: document.getElementById(`${prefixo}-escola`).value.trim(),
      bio: document.getElementById(`${prefixo}-bio`).value.trim(),
    };
    if (!dados.full_name) return (msg.innerHTML = `<span class="error">Informe seu nome.</span>`);
    const { data, error } = await supabase.from("profiles").update(dados).eq("id", session.user.id).select().single();
    if (error) return (msg.innerHTML = `<span class="error">${esc(error.message)}</span>`);
    profile = data; renderNav();
    msg.innerHTML = `<span class="success">Dados salvos.</span>`;
  });
}
// ---------- Suporte ligado ao chat (ava62) ----------
// Banco aplicado em 26/12/2026: support_conversations/support_messages com
// RLS por participante. A tela só pede o que a RLS deixa ver: terceiro não
// enxerga conversa alheia; aluno só abre p/ professor de curso com matrícula
// ativa; instituição pelo org; fechada só admin reabre; mensagem não edita.
const SUPORTE_CANAL = {
  professor_admin: ["Professor → Administração", "assets/paginas/pagina-professores.svg"],
  instituicao_admin: ["Instituição → Administração", "assets/paginas/plano-b2b.svg"],
  aluno_professor: ["Aluno → Professor do curso", "assets/paginas/plano-gratuito.svg"],
  aluno_admin: ["Aluno → Administração", "assets/hero/hero-vantagens-ead.svg"],
};
const SUPORTE_STATUS = { aberta: "Aberta", respondida: "Respondida", fechada: "Fechada" };
const fmtDataHora = (iso) => iso ? new Date(iso).toLocaleString("pt-BR", { day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit" }) : "";

async function carregarConversasSuporte() {
  const { data: convs, error } = await supabase.from("support_conversations")
    .select("*").order("last_message_at", { ascending: false });
  if (error) throw error;
  const lista = convs || [];
  const ids = [...new Set(lista.flatMap((c) => [c.requester_id, c.assignee_id]).filter(Boolean))];
  const cursoIds = [...new Set(lista.map((c) => c.course_id).filter(Boolean))];
  const orgIds = [...new Set(lista.map((c) => c.org_id).filter(Boolean))];
  const [perfis, cursos, orgs, naoLidas, alunos] = await Promise.all([
    ids.length ? supabase.from("profiles").select("id, full_name, role").in("id", ids) : { data: [] },
    cursoIds.length ? supabase.from("courses").select("id, title").in("id", cursoIds) : { data: [] },
    orgIds.length ? supabase.from("organizations").select("id, name, trade_name").in("id", orgIds) : { data: [] },
    supabase.from("support_messages").select("conversation_id")
      .is("read_at", null).neq("sender_id", session.user.id),
    profile?.role === "professor" ? supabase.rpc("my_student_names") : { data: [] },
  ]);
  const nome = Object.fromEntries((perfis.data || []).map((x) => [x.id, x.full_name]));
  (alunos.data || []).forEach((x) => { if (x.full_name) nome[x.user_id] = x.full_name; });
  const curso = Object.fromEntries((cursos.data || []).map((x) => [x.id, x.title]));
  const org = Object.fromEntries((orgs.data || []).map((x) => [x.id, x.trade_name || x.name]));
  const naoLida = {};
  (naoLidas.data || []).forEach((m) => { naoLida[m.conversation_id] = (naoLida[m.conversation_id] || 0) + 1; });
  return lista.map((c) => ({ ...c, naoLidas: naoLida[c.id] || 0,
    solicitante: nome[c.requester_id] || "Participante",
    destinatario: c.assignee_id ? (nome[c.assignee_id] || "Professor do curso") : "Administração",
    cursoTitulo: curso[c.course_id] || "", orgNome: org[c.org_id] || "" }));
}

async function canaisSuporte() {
  const role = profile?.role || "aluno";
  const canais = [];
  if (role === "aluno") {
    const { data } = await supabase.from("enrollments")
      .select("course:courses(id, title, owner_id)")
      .eq("user_id", session.user.id).eq("status", "ativa");
    const cursos = (data || []).map((e) => e.course).filter((c) => c?.owner_id);
    canais.push({ kind: "aluno_professor", titulo: "Professor do curso",
      desc: cursos.length ? "Dúvida sobre a matéria: fale com o professor do curso em que você está matriculado."
        : "Você ainda não tem matrícula ativa: este canal abre quando estiver matriculado num curso.",
      img: "assets/paginas/plano-gratuito.svg",
      contextoLabel: "Curso", contexto: cursos.map((c) => ({ value: c.id, label: c.title, assignee: c.owner_id })) });
    canais.push({ kind: "aluno_admin", titulo: "Administração",
      desc: "Acesso, matrícula ou certificado: fale com a administração.",
      img: "assets/hero/hero-vantagens-ead.svg", contexto: [] });
  }
  if (role === "professor") canais.push({ kind: "professor_admin", titulo: "Administração",
    desc: "Fale com a administração da plataforma. Alunos dos seus cursos aparecem nas conversas abaixo.",
    img: "assets/hero/hero-professores.svg", contexto: [] });
  const orgsAdmin = myOrgs.filter((m) => m.role === "admin" && m.org);
  if (orgsAdmin.length && role !== "admin") canais.push({ kind: "instituicao_admin", titulo: "Administração (instituição)",
    desc: "Fale com a administração em nome da sua instituição.",
    img: "assets/paginas/plano-b2b.svg", contextoLabel: "Instituição",
    contexto: orgsAdmin.map((m) => ({ value: m.org_id, label: m.org.trade_name || m.org.name })) });
  return canais;
}

async function viewSuporte(param, sub) {
  if (!session) return (location.hash = "#/entrar");
  if (param === "conversa" && sub) return viewConversaSuporte(sub);
  const role = profile?.role || "aluno";
  app.innerHTML = `<h1>Suporte</h1><p class="muted">Carregando conversas…</p>`;
  let conversas, canais;
  try {
    [conversas, canais] = await Promise.all([carregarConversasSuporte(), canaisSuporte()]);
  } catch (e) {
    app.innerHTML = `<h1>Suporte</h1><div class="panel"><h2>Não foi possível carregar</h2>
      <p class="error">${esc(e.message || "Erro de rede.")}</p>
      <p>Nada foi enviado. Confira sua conexão e tente de novo.</p>
      <button class="btn" onclick="location.reload()">Tentar de novo</button></div>`;
    return;
  }
  const cardConversa = (c) => {
    const [canalLabel, img] = SUPORTE_CANAL[c.kind] || [c.kind, "assets/hero/hero-vantagens-ead.svg"];
    const quem = c.requester_id === session.user.id ? `Para: ${c.destinatario}` : `De: ${c.solicitante}`;
    const extra = [c.cursoTitulo, c.orgNome].filter(Boolean).join(" · ");
    return painelCard(img, `Ilustração do canal ${canalLabel}`,
      c.subject || "(sem assunto)",
      c.naoLidas ? `${c.naoLidas} não lida${c.naoLidas > 1 ? "s" : ""}` : "",
      `${canalLabel} · ${SUPORTE_STATUS[c.status] || c.status} · ${quem}${extra ? " · " + extra : ""} · última mensagem ${fmtDataHora(c.last_message_at)}`,
      `#/suporte/conversa/${c.id}`, "Abrir conversa");
  };
  const filtrosAdmin = role === "admin" ? `<div class="panel painel-form"><h3>Filtrar conversas</h3>
    <label for="sup-filtro-canal">Canal</label>
    <select id="sup-filtro-canal"><option value="">Todos os canais</option>
      ${Object.entries(SUPORTE_CANAL).map(([k, v]) => `<option value="${k}">${v[0]}</option>`).join("")}</select>
    <label for="sup-filtro-status">Status</label>
    <select id="sup-filtro-status"><option value="">Todos os status</option>
      ${Object.entries(SUPORTE_STATUS).map(([k, v]) => `<option value="${k}">${v}</option>`).join("")}</select></div>` : "";
  const formNova = canais.length ? `<form id="sup-nova-form" class="panel painel-form">
    <h2 id="nova-conversa">Nova conversa</h2>
    <label for="sup-canal">Com quem você quer falar?</label>
    <select id="sup-canal">${canais.map((c, i) => `<option value="${i}">${esc(c.titulo)}</option>`).join("")}</select>
    <div id="sup-contexto-wrap"></div>
    <label for="sup-assunto">Assunto</label>
    <input id="sup-assunto" maxlength="140" required placeholder="Ex.: dúvida sobre o certificado" />
    <label for="sup-mensagem">Mensagem</label>
    <textarea id="sup-mensagem" rows="4" maxlength="4000" required placeholder="Descreva o que você precisa. Nunca envie senha, código ou documento."></textarea>
    <button class="btn" type="submit">Enviar mensagem</button>
    <p id="sup-nova-msg"></p></form>` : "";
  app.innerHTML = `<h1>Suporte</h1>
    <p class="lead">${role === "admin" ? "Todas as conversas de professores, instituições e alunos, num só lugar."
      : "Conversa registrada aqui, sem expor seu e-mail. Resposta aparece nesta mesma tela."}</p>
    <div class="panel painel-form"><h3>Antes de enviar</h3>
    <p><strong>Nunca envie senha, código de verificação nem documento.</strong> A administração nunca pede sua senha: redefinição só pelo link enviado ao seu e-mail, quando você solicitar.</p></div>
    ${canais.length ? `<h2>Canais</h2><div class="grid">${canais.map((c, i) =>
      painelCard(c.img, `Ilustração do canal ${c.titulo}`, c.titulo, "", c.desc, "#/suporte", "Nova conversa")
        .replace('href="#/suporte"', `href="#/suporte" data-sup-canal="${i}"`)
        .replace('href="#/suporte"', `href="#/suporte" data-sup-canal="${i}"`)).join("")}</div>` : ""}
    ${formNova}
    <h2>Conversas</h2>${filtrosAdmin}<div id="sup-lista"></div>`;
  const listaEl = document.getElementById("sup-lista");
  const renderLista = () => {
    const fc = document.getElementById("sup-filtro-canal")?.value || "";
    const fs = document.getElementById("sup-filtro-status")?.value || "";
    const visiveis = conversas.filter((c) => (!fc || c.kind === fc) && (!fs || c.status === fs));
    listaEl.innerHTML = visiveis.length
      ? `<div class="grid">${visiveis.map(cardConversa).join("")}</div>`
      : `<div class="panel"><h3>Nenhuma conversa ${fc || fs ? "neste filtro" : "ainda"}</h3>
         <p>${role === "admin" ? "Quando professores, instituições ou alunos escreverem, as conversas aparecem aqui."
           : "Quando você abrir uma conversa, ela e as respostas ficam guardadas aqui."}</p></div>`;
  };
  renderLista();
  document.getElementById("sup-filtro-canal")?.addEventListener("change", renderLista);
  document.getElementById("sup-filtro-status")?.addEventListener("change", renderLista);
  const canalSel = document.getElementById("sup-canal");
  const renderContexto = () => {
    const wrap = document.getElementById("sup-contexto-wrap");
    if (!wrap || !canalSel) return;
    const canal = canais[Number(canalSel.value)];
    wrap.innerHTML = canal?.contexto?.length
      ? `<label for="sup-contexto">${esc(canal.contextoLabel || "Contexto")}</label>
         <select id="sup-contexto">${canal.contexto.map((o, i) => `<option value="${i}">${esc(o.label)}</option>`).join("")}</select>`
      : canal?.kind === "aluno_professor"
        ? `<p class="muted">Sem matrícula ativa no momento: escolha Administração ou matricule-se num curso para falar com o professor.</p>` : "";
  };
  canalSel?.addEventListener("change", renderContexto);
  renderContexto();
  document.querySelectorAll("[data-sup-canal]").forEach((a) => a.addEventListener("click", (e) => {
    e.preventDefault();
    if (canalSel) { canalSel.value = a.dataset.supCanal; renderContexto(); }
    document.getElementById("nova-conversa")?.scrollIntoView({ behavior: "smooth", block: "start" });
    document.getElementById("sup-assunto")?.focus({ preventScroll: true });
  }));
  document.getElementById("sup-nova-form")?.addEventListener("submit", async (e) => {
    e.preventDefault();
    const msg = document.getElementById("sup-nova-msg");
    const canal = canais[Number(canalSel.value)];
    const assunto = document.getElementById("sup-assunto").value.trim();
    const texto = document.getElementById("sup-mensagem").value.trim();
    if (!assunto || !texto) return (msg.innerHTML = `<span class="error">Informe assunto e mensagem.</span>`);
    const payload = { kind: canal.kind, requester_id: session.user.id, subject: assunto };
    if (canal.contexto?.length) {
      const op = canal.contexto[Number(document.getElementById("sup-contexto").value)];
      if (canal.kind === "aluno_professor") { payload.course_id = op.value; payload.assignee_id = op.assignee; }
      if (canal.kind === "instituicao_admin") payload.org_id = op.value;
    } else if (canal.kind === "aluno_professor") {
      return (msg.innerHTML = `<span class="error">Sem matrícula ativa: este canal está fechado para você agora.</span>`);
    }
    msg.innerHTML = `<span class="muted">Enviando…</span>`;
    const { data: conv, error } = await supabase.from("support_conversations")
      .insert(payload).select().single();
    if (error) return (msg.innerHTML = `<span class="error">Não foi possível abrir a conversa: ${esc(error.message)}</span>`);
    const { error: msgErr } = await supabase.from("support_messages")
      .insert({ conversation_id: conv.id, sender_id: session.user.id, body: texto });
    if (msgErr) {
      msg.innerHTML = `<span class="error">Conversa criada, mas a mensagem não foi enviada: ${esc(msgErr.message)} Abra a conversa e envie de novo.</span>`;
      return;
    }
    location.hash = `#/suporte/conversa/${conv.id}`;
  });
}

async function viewConversaSuporte(id) {
  if (!session) return (location.hash = "#/entrar");
  const role = profile?.role || "aluno";
  app.innerHTML = `<p class="muted">Carregando conversa…</p>`;
  let conv, mensagens;
  try {
    const todas = await carregarConversasSuporte();
    conv = todas.find((c) => String(c.id) === String(id));
    if (!conv) {
      app.innerHTML = `<div class="panel"><h2>Conversa não encontrada</h2>
        <p>Esta conversa não existe ou você não participa dela.</p>
        <a class="btn" href="#/suporte">Voltar ao suporte</a></div>`;
      return;
    }
    const { data, error } = await supabase.from("support_messages")
      .select("*").eq("conversation_id", conv.id).order("created_at", { ascending: true });
    if (error) throw error;
    mensagens = data || [];
    // Marcar lidas: só read_at muda; texto de mensagem não é editável.
    await supabase.from("support_messages").update({ read_at: new Date().toISOString() })
      .eq("conversation_id", conv.id).neq("sender_id", session.user.id).is("read_at", null);
  } catch (e) {
    app.innerHTML = `<div class="panel"><h2>Não foi possível carregar a conversa</h2>
      <p class="error">${esc(e.message || "Erro de rede.")}</p>
      <button class="btn" onclick="location.reload()">Tentar de novo</button>
      <a class="btn secondary" href="#/suporte">Voltar ao suporte</a></div>`;
    return;
  }
  const [canalLabel, img] = SUPORTE_CANAL[conv.kind] || [conv.kind, "assets/hero/hero-vantagens-ead.svg"];
  const fechada = conv.status === "fechada";
  const nomeRemetente = (m) => m.sender_id === session.user.id ? "Você"
    : m.sender_id === conv.requester_id ? conv.solicitante : conv.destinatario;
  app.innerHTML = `
    ${imagemLink("#/suporte", `<img class="panel-img" src="${img}" alt="Ilustração do canal ${esc(canalLabel)}" loading="lazy" />`, "Voltar ao suporte", "Suporte →")}
    <h1>${esc(conv.subject || "(sem assunto)")}</h1>
    <p><span class="badge">${esc(canalLabel)}</span>
       <span class="badge ${fechada ? "warn" : "ok"}">${esc(SUPORTE_STATUS[conv.status] || conv.status)}</span>
       ${conv.cursoTitulo ? `<span class="badge">${esc(conv.cursoTitulo)}</span>` : ""}
       ${conv.orgNome ? `<span class="badge">${esc(conv.orgNome)}</span>` : ""}</p>
    <p class="muted">De ${esc(conv.solicitante)} para ${esc(conv.destinatario)} · aberta em ${fmtDataHora(conv.created_at)}</p>
    <div class="panel painel-form"><p><strong>Nunca envie senha, código de verificação nem documento.</strong></p></div>
    <div class="chat-conversa" aria-live="polite">
      ${mensagens.length ? mensagens.map((m) => `
        <div class="chat-balao ${m.sender_id === session.user.id ? "eu" : ""}">
          <p><strong>${esc(nomeRemetente(m))}</strong> <small>${fmtDataHora(m.created_at)}${m.sender_id === session.user.id ? (m.read_at ? " · lida" : " · enviada") : ""}</small></p>
          <p>${esc(m.body).replace(/\n/g, "<br />")}</p>
        </div>`).join("") : `<p class="muted">Nenhuma mensagem nesta conversa ainda.</p>`}
    </div>
    ${fechada ? `<div class="panel painel-form"><h3>Conversa fechada</h3>
      <p>${role === "admin" ? "Você pode reabrir se o assunto voltar." : "Se precisar de novo, abra uma nova conversa no suporte."}</p>
      ${role === "admin" ? `<button class="btn" id="sup-reabrir" type="button">Reabrir conversa</button>` : ""}
      <p id="sup-conv-msg"></p></div>`
    : `<form id="sup-resposta-form" class="panel painel-form">
        <label for="sup-resposta">Sua mensagem</label>
        <textarea id="sup-resposta" rows="4" maxlength="4000" required placeholder="Escreva aqui. Nunca envie senha, código ou documento."></textarea>
        <button class="btn" type="submit">Enviar</button>
        <button class="btn secondary" id="sup-fechar" type="button">Fechar conversa</button>
        <p id="sup-conv-msg"></p></form>`}
    <p><a href="#/suporte">← Todas as conversas</a></p>`;
  document.getElementById("sup-resposta-form")?.addEventListener("submit", async (e) => {
    e.preventDefault();
    const msg = document.getElementById("sup-conv-msg");
    const texto = document.getElementById("sup-resposta").value.trim();
    if (!texto) return (msg.innerHTML = `<span class="error">Escreva a mensagem antes de enviar.</span>`);
    msg.innerHTML = `<span class="muted">Enviando…</span>`;
    const { error } = await supabase.from("support_messages")
      .insert({ conversation_id: conv.id, sender_id: session.user.id, body: texto });
    if (error) return (msg.innerHTML = `<span class="error">Mensagem não enviada: ${esc(error.message)} Seu texto continua na caixa acima.</span>`);
    viewConversaSuporte(conv.id);
  });
  document.getElementById("sup-fechar")?.addEventListener("click", async () => {
    if (!confirm("Fechar esta conversa? Novas mensagens só numa nova conversa.")) return;
    const msg = document.getElementById("sup-conv-msg");
    const { error } = await supabase.from("support_conversations")
      .update({ status: "fechada" }).eq("id", conv.id);
    if (error) return (msg.innerHTML = `<span class="error">Não foi possível fechar: ${esc(error.message)}</span>`);
    viewConversaSuporte(conv.id);
  });
  document.getElementById("sup-reabrir")?.addEventListener("click", async () => {
    const msg = document.getElementById("sup-conv-msg");
    const { error } = await supabase.from("support_conversations")
      .update({ status: "aberta" }).eq("id", conv.id);
    if (error) return (msg.innerHTML = `<span class="error">Não foi possível reabrir: ${esc(error.message)}</span>`);
    viewConversaSuporte(conv.id);
  });
}

// ava70: Google nas telas Entrar e Criar conta, mesmo retorno limpo do ava69.
async function entrarComGoogle(btn) {
  btn.disabled = true;
  const { error } = await supabase.auth.signInWithOAuth({
    provider: "google",
    options: { redirectTo: location.origin + location.pathname + "?retorno=google" },
  });
  if (error) {
    btn.disabled = false;
    document.getElementById("form-msg").innerHTML = `<span class="error">Não foi possível abrir o Google: ${esc(error.message)} Você ainda pode usar e-mail e senha abaixo.</span>`;
  }
}

function viewLogin() {
  app.innerHTML = `
    <form class="panel" id="login-form">
      ${imagemLink("#/cursos", `<img class="panel-img" src="assets/hero/hero-vantagens-ead.svg" alt="Aluna voltando aos estudos em casa, no seu ritmo" loading="lazy" />`, "Ver todos os cursos", "Ver cursos →")}
      <h2>Entrar</h2>
      <button class="btn btn-google" type="button" id="login-google"><span class="g-mark" aria-hidden="true">G</span> Entrar com Google</button>
      <p class="muted login-note">Use o mesmo e-mail da sua conta para cair no mesmo perfil. Conta nova pelo Google começa como aluno.</p>
      <div class="login-divider" aria-hidden="true"><span>ou com e-mail e senha</span></div>
      <label for="email">E-mail</label><input id="email" type="email" required autocomplete="email" />
      <label for="password">Senha</label><input id="password" type="password" required autocomplete="current-password" />
      <button class="btn" type="submit">Entrar</button>
      <p class="muted">Ainda não tem conta? <a href="#/cadastro">Criar conta</a></p>
      <p><a href="#" id="forgot">Esqueci minha senha</a></p>
      <p id="form-msg"></p>
    </form>`;
  document.getElementById("login-google").addEventListener("click", (e) => entrarComGoogle(e.currentTarget));
  document.getElementById("login-form").addEventListener("submit", async (e) => {
    e.preventDefault();
    const { error } = await supabase.auth.signInWithPassword({
      email: document.getElementById("email").value.trim(),
      password: document.getElementById("password").value,
    });
    document.getElementById("form-msg").innerHTML = error
      ? `<span class="error">${esc(error.message)}</span>`
      : `<span class="success">Bem-vindo!</span>`;
    if (!error) location.hash = "#/minha-area";
  });
  document.getElementById("forgot").addEventListener("click", async (e) => {
    e.preventDefault();
    const email = document.getElementById("email").value.trim();
    if (!email) return toast("Informe seu e-mail primeiro.");
    const { error } = await supabase.auth.resetPasswordForEmail(email, { redirectTo: location.origin + location.pathname });
    toast(error ? `Erro: ${error.message}` : "Enviamos o link de recuperação para o seu e-mail.");
  });
}

function viewNewPassword() {
  app.innerHTML = `
    <form class="panel" id="newpass-form">
      <h2>Definir nova senha</h2>
      <p class="muted">Você chegou pelo link de recuperação. Defina a nova senha da sua conta.</p>
      <label for="newpass">Nova senha (mínimo 8 caracteres)</label><input id="newpass" type="password" required minlength="8" autocomplete="new-password" />
      <label for="newpass2">Repita a nova senha</label><input id="newpass2" type="password" required minlength="8" autocomplete="new-password" />
      <button class="btn" type="submit">Salvar nova senha</button>
      <p id="form-msg"></p>
    </form>`;
  document.getElementById("newpass-form").addEventListener("submit", async (e) => {
    e.preventDefault();
    const p1 = document.getElementById("newpass").value;
    const p2 = document.getElementById("newpass2").value;
    const msg = document.getElementById("form-msg");
    if (p1 !== p2) return (msg.innerHTML = `<span class="error">As senhas não conferem.</span>`);
    const { error } = await supabase.auth.updateUser({ password: p1 });
    if (error) return (msg.innerHTML = `<span class="error">${esc(error.message)}</span>`);
    toast("Senha atualizada. Guarde-a no seu gerenciador de senhas.");
    location.hash = "#/minha-area";
  });
}

function viewSignup() {
  app.innerHTML = `
    <form class="panel" id="signup-form">
      ${imagemLink("#/cursos", `<img class="panel-img" src="assets/hero/hero-todos-cursos.svg" alt="Novos alunos começando cursos variados" loading="lazy" />`, "Ver todos os cursos", "Ver cursos →")}
      <h2>Criar conta</h2>
      <button class="btn btn-google" type="button" id="signup-google"><span class="g-mark" aria-hidden="true">G</span> Criar conta com Google</button>
      <p class="muted login-note">Pelo Google, entrar já cria a conta — sem senha. Conta nova começa como <b>aluno</b>; professor e instituição seguem pelo cadastro com senha abaixo, por enquanto.</p>
      <div class="login-divider" aria-hidden="true"><span>ou cadastre com e-mail e senha</span></div>
      <label for="name">Nome completo</label><input id="name" required autocomplete="name" />
      <label for="email">E-mail</label><input id="email" type="email" required autocomplete="email" />
      <label for="password">Senha (mínimo 8 caracteres)</label>
      <input id="password" type="password" required minlength="8" autocomplete="new-password" />
      <label for="account-kind">Quero entrar como</label>
      <select id="account-kind">
        <option value="aluno">Aluno — quero fazer cursos</option>
        <option value="professor_pf">Professor (pessoa física) — quero criar e vender cursos</option>
        <option value="professor_pj">Professor / escola (pessoa jurídica) — CNPJ, equipe e nota fiscal</option>
        <option value="instituicao">Instituição — quero capacitar minha equipe com vagas (assentos)</option>
      </select>
      <div id="pj-fields" hidden>
        <label for="org-name">Razão social</label><input id="org-name" autocomplete="organization" />
        <label for="org-trade">Nome fantasia (como aparece para os alunos)</label><input id="org-trade" />
        <label for="org-cnpj">CNPJ</label><input id="org-cnpj" inputmode="numeric" placeholder="00.000.000/0000-00" />
        <p class="muted">Com CNPJ você emite nota fiscal, recebe por Pix na conta da empresa e pode convidar instrutores para a sua equipe. Instituições podem comprar vagas e acompanhar o progresso dos profissionais.</p>
      </div>
      <button class="btn" type="submit">Criar conta</button>
      <p class="muted">Ao criar a conta, você concorda com o uso dos seus dados para operar a plataforma (LGPD). Você pode pedir a exclusão da conta a qualquer momento.</p>
      <p id="form-msg"></p>
    </form>`;
  document.getElementById("signup-google").addEventListener("click", (e) => entrarComGoogle(e.currentTarget));
  const kindSel = document.getElementById("account-kind");
  kindSel.addEventListener("change", () => {
    document.getElementById("pj-fields").hidden = !["professor_pj", "instituicao"].includes(kindSel.value);
  });
  document.getElementById("signup-form").addEventListener("submit", async (e) => {
    e.preventDefault();
    const msg = document.getElementById("form-msg");
    const kind = kindSel.value;
    const isPj = ["professor_pj", "instituicao"].includes(kind);
    const orgName = document.getElementById("org-name").value.trim();
    const orgTrade = document.getElementById("org-trade").value.trim();
    const orgCnpj = document.getElementById("org-cnpj").value.trim();
    if (isPj) {
      if (!orgName) return (msg.innerHTML = `<span class="error">Informe a razão social.</span>`);
      if (!validCnpj(orgCnpj)) return (msg.innerHTML = `<span class="error">CNPJ inválido. Confira os números.</span>`);
    }
    const role = kind.startsWith("professor") ? "professor" : "aluno";
    const { data, error } = await supabase.auth.signUp({
      email: document.getElementById("email").value.trim(),
      password: document.getElementById("password").value,
      options: { data: { full_name: document.getElementById("name").value.trim(), role } },
    });
    if (error) return (msg.innerHTML = `<span class="error">${esc(error.message)}</span>`);
    if (isPj && data.session) {
      const { error: orgErr } = await supabase.rpc("create_organization", {
        p_kind: kind === "instituicao" ? "instituicao" : "empresa_professor",
        p_name: orgName, p_trade_name: orgTrade, p_cnpj: orgCnpj.replace(/\D/g, ""),
      });
      if (orgErr) return (msg.innerHTML = `<span class="error">Conta criada, mas a organização falhou: ${esc(orgErr.message)} Entre e crie pela área correspondente.</span>`);
      await loadProfile(); renderNav();
      msg.innerHTML = `<span class="success">Conta ${kind === "instituicao" ? "da instituição" : "da empresa"} criada! Redirecionando…</span>`;
      location.hash = kind === "instituicao" ? "#/instituicao" : "#/professor";
      return;
    }
    msg.innerHTML = `<span class="success">Conta criada! Se pedirmos confirmação, verifique seu e-mail e depois entre.</span>`;
  });
}

// ---------- Planos ----------
async function viewPlans() {
  app.innerHTML = `
    <section class="landing-hero pagina-hero"><div>
      <p class="eyebrow">Para quem ensina</p>
      <h1>Planos para professores e instituições</h1>
      <p>Crie sua escola on-line, publique cursos, matricule turmas, aplique questionários e emita certificados verificáveis — sem montar site nem contratar hospedagem.</p>
      <div class="hero-selos"><span class="hero-selo"><b>+</b> comece grátis</span><span class="hero-selo"><b>+</b> certificado verificável</span><span class="hero-selo"><b>+</b> painel de alunos</span></div>
      <div class="actions"><a class="btn light big" href="#/cadastro">Criar conta de professor</a></div>
      </div>${imagemLink("#/cadastro", `<img class="pagina-hero-img" src="assets/paginas/pagina-professores.svg" alt="Professor gravando aula e acompanhando alunos e progresso na sala virtual" fetchpriority="high" />`, "Criar conta de professor", "Criar conta →")}
    </section>
    <section class="section"><h2>Escolha seu plano</h2>
      <p class="lead">Ser aluno é sempre gratuito. Os planos são para quem oferece cursos — comece pelo Gratuito e suba quando suas turmas crescerem.</p>
      <div id="plans"><p class="muted">Carregando planos…</p></div>
    </section>
    <section class="section"><h2>O que a plataforma faz por você</h2>
      <div class="grid">
        <article class="card produto benefit">${imagemLink("#/cadastro", `<img class="produto-capa" src="assets/paginas/plano-gratuito.svg" alt="Professora dando aula on-line para a turma na sala virtual" loading="lazy" />`, "Criar conta e conhecer a sala de aula", "Começar →")}<div class="produto-corpo"><h3>Sala de aula pronta</h3><p>Aulas em vídeo e texto, apostilas, questionários com nota mínima e progresso por aluno.</p></div></article>
        <article class="card produto benefit">${imagemLink("#/verificar", `<img class="produto-capa" src="assets/hero/hero-ritmo-certificado.svg" alt="Aluna com certificado verificável de conclusão" loading="lazy" />`, "Verificar um certificado", "Verificar →")}<div class="produto-corpo"><h3>Certificados verificáveis</h3><p>Cada certificado tem código público de verificação, com código público de verificação.</p></div></article>
        <article class="card produto benefit">${imagemLink("#/instituicao", `<img class="produto-capa" src="assets/paginas/plano-b2b.svg" alt="Equipe de instituição em capacitação acompanhada pela gestão" loading="lazy" />`, "Área de instituições: turmas e vagas para equipes", "Instituições →")}<div class="produto-corpo"><h3>Turmas e instituições</h3><p>Vagas para equipes inteiras, códigos de acesso em lote e acompanhamento de progresso.</p></div></article>
      </div>
    </section>`;
  const { data: plans, error } = await supabase.from("plans").select("*").eq("active", true).order("sort");
  const box = document.getElementById("plans");
  if (error) return (box.innerHTML = `<p class="error">${esc(error.message)}</p>`);
  box.innerHTML = `<div class="grid">${(plans || []).map(planCard).join("")}</div>
    <p class="muted">Ser aluno é sempre gratuito. Os valores acima são referência dos planos pagos: a assinatura paga ainda não está aberta e ninguém é cobrado agora — comece pelo Gratuito e suba de plano quando a cobrança abrir e suas turmas precisarem. Instituições: valor sob consulta.</p>`;
}

// ---------- Minha área (aluno) ----------
async function viewMyArea() {
  if (!session) return (location.hash = "#/entrar");
  app.innerHTML = `<h1>Minha área</h1><p class="muted">Olá, ${esc(profile?.full_name || "")}.</p><div id="my"><p class="muted">Carregando…</p></div>`;
  const [{ data: enrollments }, { data: certs }] = await Promise.all([
    supabase.from("enrollments").select("*, course:courses(title, slug)").eq("user_id", session.user.id).order("created_at", { ascending: false }),
    supabase.from("certificates").select("*, course:courses(title)").eq("user_id", session.user.id),
  ]);
  // Minhas trilhas: trilhas com algum curso em que estou matriculado/certificado
  const myCourseIds = new Set([...(enrollments || []).map((e) => e.course_id), ...(certs || []).map((c) => c.course_id)]);
  let tracksHtml = "";
  if (myCourseIds.size) {
    const { data: tcItems } = await supabase
      .from("track_courses")
      .select("course_id, required, track:tracks(id, slug, title, status)")
      .in("course_id", [...myCourseIds]);
    const trackIds = [...new Set((tcItems || []).map((i) => i.track?.id).filter(Boolean))];
    if (trackIds.length) {
      const { data: allItems } = await supabase.from("track_courses").select("track_id, course_id, required").in("track_id", trackIds);
      const certSet = new Set((certs || []).map((c) => c.course_id));
      const { data: trackCerts } = await supabase.from("track_certificates").select("track_id, code").eq("user_id", session.user.id);
      const byTrack = new Map();
      (tcItems || []).forEach((i) => { if (i.track) byTrack.set(i.track.id, i.track); });
      tracksHtml = `<h2>Minhas trilhas</h2>` + [...byTrack.values()].map((t) => {
        const req = (allItems || []).filter((i) => i.track_id === t.id && i.required);
        const done = req.filter((i) => certSet.has(i.course_id)).length;
        const pct = req.length ? Math.round((done / req.length) * 100) : 0;
        const tc = (trackCerts || []).find((x) => x.track_id === t.id);
        return `<div class="lesson-row"><span><strong>${esc(t.title)}</strong> — ${done}/${req.length} curso(s) (${pct}%)</span>
          <span>${tc ? `<span class="badge ok">Certificado ${esc(tc.code)}</span>` : ""} <a class="btn" href="#/trilha/${esc(t.slug)}">Continuar</a></span></div>`;
      }).join("");
    }
  }
  const box = document.getElementById("my");
  box.innerHTML = `
    <div class="grid">
      ${painelCard("assets/hero/hero-todos-cursos.svg", "Alunos estudando cursos variados", "Meus cursos", enrollments?.length || 0, "Continue de onde parou, na sala de aula.", "#/minha-area", "Ver meus cursos")}
      ${painelCard("assets/hero/hero-ritmo-certificado.svg", "Aluna com certificado de conclusão", "Meus certificados", certs?.length || 0, "Certificados emitidos, com código de verificação.", "#/minha-area", "Ver certificados")}
      ${painelCard("assets/hero/hero-vantagens-ead.svg", "Aluna estudando em casa e pedindo ajuda", "Suporte", "", "Professor do curso ou administração.", "#/suporte", "Pedir ajuda")}
      ${painelCard("assets/paginas/pagina-cursos.svg", "Aluna escolhendo cursos no catálogo", "Novos cursos", "", "Veja o catálogo completo por programa.", "#/cursos", "Ver catálogo")}
    </div>
    ${tracksHtml}
    <h2 id="meus-cursos">Meus cursos</h2>
    ${enrollments?.length
      ? enrollments.map((e) => `<div class="lesson-row"><span>${esc(e.course?.title || "Curso")}</span><span>${e.status === "ativa" && e.course?.slug ? `<a class="btn" href="#/sala/${esc(e.course.slug)}">Entrar na sala de aula</a> ` : ""}<span class="badge ${e.status === "ativa" ? "ok" : "warn"}">${esc(e.status)}</span></span></div>`).join("")
      : '<p class="muted">Você ainda não está matriculado em nenhum curso. <a href="#/">Ver catálogo</a></p>'}
    <h2 id="meus-certificados">Meus certificados</h2>
    ${certs?.length
      ? certs.map((c) => `<div class="lesson-row"><span>${esc(c.course?.title || "")}</span><span><a class="btn secondary" href="#/certificado/${esc(c.code)}">Ver certificado</a> <span class="badge">Código ${esc(c.code)}</span></span></div>`).join("")
      : '<p class="muted">Nenhum certificado ainda. Conclua um curso para emitir o seu.</p>'}
    <h2>Recebeu um código da sua instituição?</h2>
    <form id="code-form" class="panel" style="margin:12px 0">
      <label for="access-code">Código de acesso</label>
      <input id="access-code" placeholder="Ex.: TURMA2026" autocomplete="off" />
      <button class="btn" type="submit">Usar código e me matricular</button>
      <p id="code-msg"></p>
    </form>
    <h2 id="minha-conta">Minha conta</h2>
    ${perfilFormHtml("aluno")}
    <form id="pass-form" class="panel" style="margin:12px 0">
      <label for="change-pass">Alterar senha (mínimo 8 caracteres)</label>
      <input id="change-pass" type="password" minlength="8" autocomplete="new-password" />
      <button class="btn" type="submit">Alterar senha</button>
      <p id="pass-msg"></p>
    </form>
    `;
  bindPerfilForm("aluno");
  document.getElementById("pass-form").addEventListener("submit", async (e) => {
    e.preventDefault();
    const p = document.getElementById("change-pass").value;
    const msg = document.getElementById("pass-msg");
    if (p.length < 8) return (msg.innerHTML = `<span class="error">A senha precisa de pelo menos 8 caracteres.</span>`);
    const { error } = await supabase.auth.updateUser({ password: p });
    msg.innerHTML = error ? `<span class="error">${esc(error.message)}</span>` : `<span class="success">Senha alterada. Guarde-a no seu gerenciador de senhas.</span>`;
    if (!error) e.target.reset();
  });
  document.getElementById("code-form").addEventListener("submit", async (e) => {
    e.preventDefault();
    const code = document.getElementById("access-code").value.trim();
    const msg = document.getElementById("code-msg");
    if (!code) return;
    const { data, error } = await supabase.rpc("redeem_access_code", { p_code: code });
    if (error) return (msg.innerHTML = `<span class="error">${esc(error.message)}</span>`);
    const texts = {
      ok: "Matrícula confirmada pela sua instituição! O curso já aparece em Meus cursos.",
      invalido: "Código não encontrado. Confira e tente de novo.",
      expirado: "Este código expirou. Peça um novo à sua instituição.",
      esgotado: "Este código já atingiu o limite de usos. Peça um novo à sua instituição.",
      sem_assento: "As vagas da sua instituição para este curso acabaram. Avise o responsável pela capacitação.",
    };
    msg.innerHTML = data === "ok" ? `<span class="success">${texts.ok}</span>` : `<span class="error">${esc(texts[data] || data)}</span>`;
    if (data === "ok") { await loadProfile(); renderNav(); setTimeout(viewMyArea, 1200); }
  });
}

// ---------- Professor ----------
async function viewTeacher() {
  if (!session) return (location.hash = "#/entrar");
  if (!["professor", "admin"].includes(profile?.role)) {
    app.innerHTML = `<div class="panel"><h2>Área do professor</h2><p>Sua conta é de aluno. Para criar cursos, fale com a administração para ativar o perfil de professor.</p></div>`;
    return;
  }
  app.innerHTML = `<h1>Área do professor</h1><div id="t"><p class="muted">Carregando…</p></div>`;
  const ehAdmin = profile?.role === "admin";
  const [{ data: courses, error: coursesErr }, { data: subs, error: subsErr }] = await Promise.all([
    supabase.from("courses").select("*").eq("owner_id", session.user.id).order("created_at", { ascending: false }),
    supabase.from("subscriptions").select("*, plan:plans(slug,name,max_courses,max_students)").eq("user_id", session.user.id).order("created_at", { ascending: false }),
  ]);
  const courseIds = (courses || []).map((c) => c.id);
  const { data: myStudents, error: studentsErr } = courseIds.length
    ? await supabase.from("enrollments").select("id, status, created_at, course:courses(title), student:profiles!enrollments_user_id_fkey(full_name)").in("course_id", courseIds).order("created_at", { ascending: false })
    : { data: [], error: null };
  const subAtiva = (subs || []).find((x) => x.status === "ativa") || null;
  const { count: supNaoLidas } = await supabase.from("support_messages")
    .select("*", { count: "exact", head: true }).is("read_at", null).neq("sender_id", session.user.id);
  const box = document.getElementById("t");
  const company = myOrgs.find((m) => m.org?.kind === "empresa_professor" && m.role === "admin");
  let companyHtml = "";
  if (company) {
    const [{ data: members }, { data: invites }] = await Promise.all([
      supabase.from("org_members").select("role, member:profiles!org_members_user_id_fkey(full_name)").eq("org_id", company.org_id),
      supabase.from("org_invites").select("*").eq("org_id", company.org_id).eq("status", "pendente").order("created_at", { ascending: false }),
    ]);
    companyHtml = `
    <h2 id="prof-empresa">Minha empresa (pessoa jurídica) <a class="admin-voltar" href="#/professor" data-rolar-para="prof-topo">↑ Topo</a></h2>
    <div class="panel" style="margin:12px 0">
      <p><strong>${esc(company.org.trade_name || company.org.name)}</strong></p>
      <p class="muted">${esc(company.org.name)} · CNPJ ${esc(fmtCnpj(company.org.cnpj))}</p>
      <h3>Equipe</h3>
      ${(members || []).map((m) => `<div class="lesson-row"><span>${esc(m.member?.full_name || "")}</span><span class="badge">${esc(m.role)}</span></div>`).join("")}
      ${(invites || []).map((i) => `<div class="lesson-row"><span>${esc(i.email)} (convite pendente)</span><span class="badge warn">${esc(i.member_role)}</span></div>`).join("")}
      <form id="team-invite" style="margin-top:12px">
        <label for="team-email">Convidar instrutor (e-mail)</label>
        <input id="team-email" type="email" required />
        <button class="btn" type="submit">Enviar convite</button>
        <p class="muted">O instrutor cria a conta com este e-mail e entra automaticamente na equipe.</p>
        <p id="team-msg"></p>
      </form>
    </div>`;
  } else if (ehAdmin) {
    companyHtml = `
    <h2 id="prof-empresa">Empresa do professor <a class="admin-voltar" href="#/professor" data-rolar-para="prof-topo">↑ Topo</a></h2>
    <div class="panel" style="margin:12px 0"><p>Como administrador, você não cadastra CNPJ aqui. Gerencie professores e instituições em <a href="#/admin">Pessoas no Admin</a>.</p></div>`;
  } else {
    companyHtml = `
    <h2 id="prof-empresa">Professor pessoa jurídica <a class="admin-voltar" href="#/professor" data-rolar-para="prof-topo">↑ Topo</a></h2>
    <div class="panel" style="margin:12px 0">
      <p>Você ensina como empresa ou escola? Cadastre seu CNPJ para emitir nota fiscal, receber por Pix na conta da empresa, montar equipe de instrutores e vender para instituições.</p>
      <form id="company-form">
        <label for="c-name">Razão social</label><input id="c-name" required />
        <label for="c-trade">Nome fantasia</label><input id="c-trade" />
        <label for="c-cnpj">CNPJ</label><input id="c-cnpj" inputmode="numeric" placeholder="00.000.000/0000-00" required />
        <button class="btn" type="submit">Cadastrar minha empresa</button>
        <p id="c-msg"></p>
      </form>
    </div>`;
  }
  box.innerHTML = `
    ${ehAdmin ? `<div class="panel" style="margin:12px 0"><strong>Visão do administrador.</strong> Esta tela mostra os cursos da <em>sua</em> conta, não os de um professor específico. Para gerenciar professores, use <a href="#/admin">Pessoas no Admin</a>; rascunhos de todos em <a href="#/teste">/teste</a>.</div>` : ""}
    ${(coursesErr || subsErr || studentsErr) ? `<p class="error">Alguns dados não carregaram (${esc((coursesErr || subsErr || studentsErr).message)}). Contadores podem estar incompletos — <a href="#/professor">tentar de novo</a>.</p>` : ""}
    <p id="prof-topo"><span class="badge">Plano: ${esc(subAtiva?.plan?.name || "Professor Gratuito")}</span>
       <span class="badge">${esc(subAtiva?.status || "gratuito")}</span></p>
    <nav class="admin-nav" aria-label="Atalhos da área do professor">${[["prof-cursos","Cursos"],["prof-alunos","Alunos"],["prof-perfil","Perfil"],["prof-empresa","Empresa"]].map(([id,rot]) => `<a href="#/professor" data-rolar-para="${id}">${rot} ↓</a>`).join("")}<a href="#/suporte">Suporte</a><a href="#/teste">Rascunhos</a>${ehAdmin ? '<a href="#/admin">Admin</a>' : ""}</nav>
    <div class="grid">
      ${painelCard("assets/paginas/pagina-professores.svg", "Professor gravando aula", "Meus cursos", courses?.length || 0, "Cursos que você oferece na plataforma.", "#/professor", "Ver meus cursos", "prof-cursos")}
      ${painelCard("assets/paginas/plano-essencial.svg", "Professor acompanhando turmas e progresso", "Meus alunos", myStudents?.length || 0, "Matrículas nos seus cursos.", "#/professor", "Ver alunos", "prof-alunos")}
      ${painelCard("assets/hero/hero-professores.svg", "Professora acompanhando alunos no painel", "Suporte", supNaoLidas > 0 ? supNaoLidas : "", supNaoLidas > 0 ? `${supNaoLidas} mensagem(ns) não lida(s).` : "Alunos dos seus cursos e administração.", "#/suporte", "Abrir suporte")}
      ${painelCard("assets/paginas/plano-pro.svg", "Professora gravando aula para muitos alunos", "Planos", "", "Limites e recursos do seu plano.", "#/planos", "Ver planos")}
    </div>
    <h2 id="prof-cursos">Meus cursos <a class="admin-voltar" href="#/professor" data-rolar-para="prof-topo">↑ Topo</a></h2>
    <div class="actions"><a class="btn big" href="#/editor/novo">+ Criar curso</a><a class="btn secondary big" href="#/teste">Página /teste (rascunhos)</a></div>
    <p class="muted">Limite do plano: ${ehAdmin ? "administração sem limite de cursos" : subAtiva?.plan?.max_courses < 0 ? "cursos ilimitados" : `${courses?.filter(c=>c.status!=="arquivado").length || 0}/${subAtiva?.plan?.max_courses ?? 2} curso(s) ativo(s)`} · ${subAtiva?.plan?.max_students < 0 ? "alunos ilimitados" : `até ${subAtiva?.plan?.max_students ?? 50} alunos por curso`}. Rascunho fica invisível até você publicar.</p>
    ${courses?.length
      ? `<div class="grid">${courses.map((c) => painelCard(c.cover_url || "assets/paginas/pagina-professores.svg", `Capa do curso ${c.title}`, c.title, "", `${statusRotulo(c.status)}${ehCursoTeste(c) ? " · TESTE" : ""} — toque para editar`, `#/editor/${c.id}`, "Editar curso")).join("")}</div>`
      : '<p class="muted">Nenhum curso ainda. Crie o primeiro — ele nasce rascunho invisível.</p>'}
    <h2 id="prof-alunos">Meus alunos <a class="admin-voltar" href="#/professor" data-rolar-para="prof-topo">↑ Topo</a></h2>
    ${myStudents?.length
      ? myStudents.map((e) => `<div class="lesson-row"><span>${esc(e.student?.full_name || "Aluno")} — ${esc(e.course?.title || "")}</span><span class="badge ${e.status === "ativa" ? "ok" : "warn"}">${esc(e.status)}</span></div>`).join("")
      : '<p class="muted">Nenhuma matrícula nos seus cursos ainda.</p>'}
    <h2 id="prof-perfil">Meu perfil de professor <a class="admin-voltar" href="#/professor" data-rolar-para="prof-topo">↑ Topo</a></h2>
    ${perfilFormHtml("prof")}
    ${companyHtml}
`;
  bindPerfilForm("prof");
  document.getElementById("team-invite")?.addEventListener("submit", async (e) => {
    e.preventDefault();
    const email = document.getElementById("team-email").value.trim();
    const { error } = await supabase.from("org_invites").insert({ org_id: company.org_id, email, member_role: "instrutor", created_by: session.user.id });
    document.getElementById("team-msg").innerHTML = error ? `<span class="error">${esc(error.message)}</span>` : `<span class="success">Convite registrado para ${esc(email)}.</span>`;
    if (!error) setTimeout(viewTeacher, 1000);
  });
  document.getElementById("company-form")?.addEventListener("submit", async (e) => {
    e.preventDefault();
    const cnpj = document.getElementById("c-cnpj").value.trim();
    const msg = document.getElementById("c-msg");
    if (!validCnpj(cnpj)) return (msg.innerHTML = `<span class="error">CNPJ inválido. Confira os números.</span>`);
    const { error } = await supabase.rpc("create_organization", {
      p_kind: "empresa_professor",
      p_name: document.getElementById("c-name").value.trim(),
      p_trade_name: document.getElementById("c-trade").value.trim(),
      p_cnpj: cnpj.replace(/\D/g, ""),
    });
    if (error) return (msg.innerHTML = `<span class="error">${esc(error.message)}</span>`);
    await loadProfile(); renderNav(); viewTeacher();
  });
}

// ---------- Instituição (assentos) ----------
async function viewInstitution() {
  if (!session) return (location.hash = "#/entrar");
  const inst = myOrgs.find((m) => m.org?.kind === "instituicao" && m.role === "admin");
  if (!inst) {
    app.innerHTML = `
    <form class="panel" id="inst-form">
      <h2>Cadastrar minha instituição</h2>
      <p class="muted">Capacite sua equipe com vagas por curso: você convida os profissionais, acompanha o progresso e recebe os certificados da turma num painel só.</p>
      <label for="i-name">Razão social / nome do órgão</label><input id="i-name" required />
      <label for="i-trade">Nome de exibição</label><input id="i-trade" />
      <label for="i-cnpj">CNPJ</label><input id="i-cnpj" inputmode="numeric" placeholder="00.000.000/0000-00" required />
      <button class="btn" type="submit">Criar conta da instituição</button>
      <p id="i-msg"></p>
    </form>`;
    document.getElementById("inst-form").addEventListener("submit", async (e) => {
      e.preventDefault();
      const cnpj = document.getElementById("i-cnpj").value.trim();
      const msg = document.getElementById("i-msg");
      if (!validCnpj(cnpj)) return (msg.innerHTML = `<span class="error">CNPJ inválido. Confira os números.</span>`);
      const { error } = await supabase.rpc("create_organization", {
        p_kind: "instituicao",
        p_name: document.getElementById("i-name").value.trim(),
        p_trade_name: document.getElementById("i-trade").value.trim(),
        p_cnpj: cnpj.replace(/\D/g, ""),
      });
      if (error) return (msg.innerHTML = `<span class="error">${esc(error.message)}</span>`);
      await loadProfile(); renderNav(); viewInstitution();
    });
    return;
  }

  const orgId = inst.org_id;
  app.innerHTML = `<h1>${esc(inst.org.trade_name || inst.org.name)}</h1>
    <p class="muted">${esc(inst.org.name)} · CNPJ ${esc(fmtCnpj(inst.org.cnpj))} · Painel da instituição</p>
    <div id="inst"><p class="muted">Carregando…</p></div>`;

  const [{ data: seats }, { data: trackSeats }, { data: orders }, { data: courses }, { data: tracks }, { data: invites }, { data: codes }, { data: enrolls }] = await Promise.all([
    supabase.from("org_seats").select("*, course:courses(title)").eq("org_id", orgId),
    supabase.from("org_track_seats").select("*, track:tracks(title)").eq("org_id", orgId),
    supabase.from("seat_orders").select("*, course:courses(title), track:tracks(title)").eq("org_id", orgId).order("created_at", { ascending: false }),
    supabase.from("courses").select("id, title, price_cents").eq("status", "publicado").order("title"),
    supabase.from("tracks").select("id, title, price_cents").eq("status", "publicado").order("title"),
    supabase.from("org_invites").select("*, course:courses(title), track:tracks(title)").eq("org_id", orgId).order("created_at", { ascending: false }),
    supabase.from("org_access_codes").select("*, course:courses(title), track:tracks(title)").eq("org_id", orgId).order("created_at", { ascending: false }),
    supabase.from("enrollments").select("*, course:courses(title), student:profiles!enrollments_user_id_fkey(full_name)").eq("org_id", orgId).order("created_at", { ascending: false }),
  ]);

  const usedBy = (courseId) => (enrolls || []).filter((e) => e.course_id === courseId && e.status === "ativa").length;
  const trackUsedBy = (trackId) => new Set((enrolls || []).filter((e) => e.track_id === trackId && e.status === "ativa").map((e) => e.user_id)).size;
  const courseOptions = (courses || []).map((c) => `<option value="c:${c.id}">${esc(c.title)} (${money(c.price_cents)})</option>`).join("");
  const trackOptions = (tracks || []).map((t) => `<option value="t:${t.id}">Trilha: ${esc(t.title)} (${money(t.price_cents)})</option>`).join("");
  const allOptions = courseOptions + trackOptions;

  // Progresso por aluno
  let progressHtml = "";
  if (enrolls?.length) {
    const userIds = [...new Set(enrolls.map((e) => e.user_id))];
    const [{ data: progress }, { data: certs }, { data: allLessons }] = await Promise.all([
      supabase.from("lesson_progress").select("lesson_id, user_id").in("user_id", userIds),
      supabase.from("certificates").select("course_id, user_id, code").in("user_id", userIds),
      supabase.from("public_lessons").select("id, module_id"),
    ]);
    const { data: modules } = await supabase.from("modules").select("id, course_id");
    const lessonsOfCourse = (cid) => {
      const mids = new Set((modules || []).filter((m) => m.course_id === cid).map((m) => m.id));
      return (allLessons || []).filter((l) => mids.has(l.module_id)).length;
    };
    progressHtml = enrolls.map((e) => {
      const total = lessonsOfCourse(e.course_id) || 0;
      const idsCurso = new Set((allLessons || []).filter((l) => (modules || []).some((m) => m.id === l.module_id && m.course_id === e.course_id)).map((l) => l.id));
      const done = (progress || []).filter((p) => p.user_id === e.user_id && idsCurso.has(p.lesson_id)).length;
      const pct = total ? Math.min(100, Math.round((done / total) * 100)) : 0;
      const cert = (certs || []).find((c) => c.user_id === e.user_id && c.course_id === e.course_id);
      return `<div class="lesson-row"><span>${esc(e.student?.full_name || "")} — ${esc(e.course?.title || "")}</span>
        <span class="badge ${cert ? "ok" : ""}">${cert ? `Certificado ${esc(cert.code)}` : `${pct}% concluído`}</span></div>`;
    }).join("");
  }

  const box = document.getElementById("inst");
  box.innerHTML = `
    <div class="grid">
      ${painelCard("assets/paginas/plano-b2b.svg", "Equipe em capacitação acompanhada pela gestão", "Vagas", (seats || []).reduce((a, s2) => a + s2.total, 0) + (trackSeats || []).reduce((a, s2) => a + s2.total, 0), "Assentos de cursos e trilhas.", "#/instituicao", "Ver vagas")}
      ${painelCard("assets/hero/hero-todos-cursos.svg", "Profissionais estudando cursos variados", "Profissionais", enrolls?.length || 0, "Matrículas da sua equipe.", "#/instituicao", "Ver progresso")}
      ${painelCard("assets/hero/hero-ritmo-certificado.svg", "Profissional com certificado", "Suporte", "", "Fale com a administração.", "#/suporte", "Abrir suporte")}
    </div>
    <h2 id="inst-vagas">Vagas (assentos) — cursos e trilhas</h2>
    ${seats?.length ? seats.map((s) => `<div class="lesson-row"><span>${esc(s.course?.title || "")}</span><span class="badge ${s.total - usedBy(s.course_id) > 0 ? "ok" : "warn"}">${usedBy(s.course_id)} de ${s.total} vagas usadas</span></div>`).join("") : ""}
    ${trackSeats?.length ? trackSeats.map((s) => `<div class="lesson-row"><span>Trilha: ${esc(s.track?.title || "")}</span><span class="badge ${s.total - trackUsedBy(s.track_id) > 0 ? "ok" : "warn"}">${trackUsedBy(s.track_id)} de ${s.total} vagas usadas</span></div>`).join("") : ""}
    ${!seats?.length && !trackSeats?.length ? '<p class="muted">Nenhuma vaga ainda. Solicite vagas abaixo para começar.</p>' : ""}
    <form id="seat-form" class="panel" style="margin:12px 0">
      <h3>Solicitar vagas (curso ou pacote de trilha)</h3>
      <label for="seat-target">Curso ou trilha</label><select id="seat-target">${allOptions}</select>
      <label for="seat-qty">Quantidade de profissionais</label><input id="seat-qty" type="number" min="1" value="10" required />
      <button class="btn" type="submit">Solicitar vagas</button>
      <p class="muted">O pagamento é por Pix (ou empenho, para órgãos públicos). Após a confirmação, as vagas são liberadas neste painel. Vaga de trilha matricula o profissional em todos os cursos da trilha.</p>
      <p id="seat-msg"></p>
    </form>
    ${orders?.length ? `<h3>Pedidos de vagas</h3>${orders.map((o) => `<div class="lesson-row"><span>${o.track ? `Trilha: ${esc(o.track.title)}` : esc(o.course?.title || "")} — ${o.quantity} vagas</span><span class="badge ${o.status === "confirmado" ? "ok" : "warn"}">${esc(o.status)}</span></div>`).join("")}` : ""}

    <h2>Convidar profissionais</h2>
    <form id="invite-form" class="panel" style="margin:12px 0">
      <label for="inv-email">E-mail do profissional</label><input id="inv-email" type="email" required />
      <label for="inv-target">Curso ou trilha (matrícula automática se houver vaga)</label><select id="inv-target"><option value="">Só entrar na instituição</option>${allOptions}</select>
      <button class="btn" type="submit">Registrar convite</button>
      <p class="muted">O profissional cria a conta com este e-mail e entra automaticamente na instituição (e no curso ou na trilha, se houver vaga).</p>
      <p id="inv-msg"></p>
    </form>
    ${invites?.length ? invites.map((i) => `<div class="lesson-row"><span>${esc(i.email)}${i.track ? ` — Trilha: ${esc(i.track.title)}` : i.course ? ` — ${esc(i.course.title)}` : ""}</span><span class="badge ${i.status === "aceito" ? "ok" : "warn"}">${esc(i.status)}</span></div>`).join("") : ""}

    <h2>Códigos de acesso em lote</h2>
    <p class="muted">Para equipes com dificuldade de cadastro: gere um código, distribua internamente e cada profissional se matricula em Minha área, usando uma vaga.</p>
    <form id="code-gen" class="panel" style="margin:12px 0">
      <label for="cg-target">Curso ou trilha</label><select id="cg-target">${allOptions}</select>
      <label for="cg-uses">Usos permitidos (nº de profissionais)</label><input id="cg-uses" type="number" min="1" value="10" required />
      <button class="btn" type="submit">Gerar código</button>
      <p id="cg-msg"></p>
    </form>
    ${codes?.length ? codes.map((c) => `<div class="lesson-row"><span><strong>${esc(c.code)}</strong> — ${c.track ? `Trilha: ${esc(c.track.title)}` : esc(c.course?.title || "")}</span><span class="badge">${c.uses}/${c.max_uses} usos</span></div>`).join("") : ""}

    <h2>Progresso da equipe</h2>
    ${progressHtml || '<p class="muted">Nenhum profissional matriculado ainda.</p>'}`;

  const parseTarget = (v) => {
    if (!v) return { course_id: null, track_id: null };
    const [kind, id] = v.split(":");
    return kind === "t" ? { course_id: null, track_id: Number(id) } : { course_id: Number(id), track_id: null };
  };
  document.getElementById("seat-form").addEventListener("submit", async (e) => {
    e.preventDefault();
    const { error } = await supabase.from("seat_orders").insert({
      org_id: orgId,
      ...parseTarget(document.getElementById("seat-target").value),
      quantity: Number(document.getElementById("seat-qty").value),
    });
    document.getElementById("seat-msg").innerHTML = error ? `<span class="error">${esc(error.message)}</span>` : `<span class="success">Pedido registrado. Aguarde a confirmação do pagamento para as vagas serem liberadas.</span>`;
    if (!error) setTimeout(viewInstitution, 1200);
  });
  document.getElementById("invite-form").addEventListener("submit", async (e) => {
    e.preventDefault();
    const { error } = await supabase.from("org_invites").insert({
      org_id: orgId,
      ...parseTarget(document.getElementById("inv-target").value),
      email: document.getElementById("inv-email").value.trim(),
      member_role: "profissional",
      created_by: session.user.id,
    });
    document.getElementById("inv-msg").innerHTML = error ? `<span class="error">${esc(error.message)}</span>` : `<span class="success">Convite registrado.</span>`;
    if (!error) setTimeout(viewInstitution, 1000);
  });
  document.getElementById("code-gen").addEventListener("submit", async (e) => {
    e.preventDefault();
    const code = "EQUIPE-" + Math.random().toString(36).slice(2, 8).toUpperCase();
    const { error } = await supabase.from("org_access_codes").insert({
      org_id: orgId,
      ...parseTarget(document.getElementById("cg-target").value),
      code,
      max_uses: Number(document.getElementById("cg-uses").value),
    });
    document.getElementById("cg-msg").innerHTML = error ? `<span class="error">${esc(error.message)}</span>` : `<span class="success">Código gerado: <strong>${code}</strong></span>`;
    if (!error) setTimeout(viewInstitution, 1500);
  });
}

// ---------- Admin ----------
async function viewAdmin() {
  if (!session) return (location.hash = "#/entrar");
  if (profile?.role !== "admin") {
    app.innerHTML = `<div class="panel"><h2>Administração</h2><p>Acesso restrito ao administrador da plataforma.</p></div>`;
    return;
  }
  app.innerHTML = `<h1>Administração</h1><div id="a"><p class="muted">Carregando…</p></div>`;
  // Fila de trabalho (ava63): erro de leitura nunca vira zero/lista vazia
  // silenciosa; cada fonte que falha entra no aviso com tentar de novo.
  const errosLeitura = [];
  const registrarErro = (rotulo, error) => { if (error) errosLeitura.push({ rotulo, msg: error.message || "erro de rede" }); };
  const counts = {};
  for (const table of ["profiles", "courses", "enrollments", "leads", "payments", "organizations"]) {
    const { count, error } = await supabase.from(table).select("*", { count: "exact", head: true });
    registrarErro(`contagem de ${table}`, error);
    counts[table] = count ?? 0;
  }
  const [supNaoLidasRes, supAbertasRes] = await Promise.all([
    supabase.from("support_messages").select("*", { count: "exact", head: true })
      .is("read_at", null).neq("sender_id", session.user.id),
    supabase.from("support_conversations").select("*", { count: "exact", head: true })
      .neq("status", "fechada"),
  ]);
  registrarErro("mensagens de suporte não lidas", supNaoLidasRes.error);
  registrarErro("conversas de suporte abertas", supAbertasRes.error);
  const supNaoLidas = supNaoLidasRes.error ? null : (supNaoLidasRes.count ?? 0);
  const supAbertas = supAbertasRes.error ? null : (supAbertasRes.count ?? 0);
  const { data: seatOrders, error: seatErr } = await supabase
    .from("seat_orders")
    .select("id, quantity, created_at, course:courses(title), track:tracks(title), org:organizations(name, trade_name)")
    .eq("status", "pendente")
    .order("created_at");
  registrarErro("pedidos de vagas", seatErr);
  const { data: trackOrders, error: trackOrderErr } = await supabase
    .from("track_orders")
    .select("id, amount_cents, created_at, track:tracks(title), buyer:profiles!track_orders_user_id_fkey(full_name)")
    .eq("status", "pendente")
    .order("created_at");
  registrarErro("compras de trilhas", trackOrderErr);
  const [{ data: allTracks, error: tracksErr }, { data: allCourses, error: coursesErr }] = await Promise.all([
    supabase.from("tracks").select("*, track_courses(count)").order("created_at", { ascending: false }),
    supabase.from("courses").select("id, title, status").order("title"),
  ]);
  registrarErro("programas/trilhas", tracksErr);
  registrarErro("cursos", coursesErr);
  const { data: pending, error: pendingErr } = await supabase
    .from("enrollments")
    .select("id, created_at, course:courses(title), student:profiles!enrollments_user_id_fkey(full_name)")
    .eq("status", "pendente")
    .order("created_at");
  registrarErro("matrículas pendentes", pendingErr);

// Regra de Gilton (24/12/2026): certificado so apos prazo minimo desde o inicio
// (max. ~10h de estudo/dia): curso de 10h -> minimo 12h; 20h -> 48h.
// Curso introdutorio (sem cadastro): quem emite e o admin, manualmente,
// enviando por WhatsApp/e-mail. Cursos comuns: o aluno emite no tempo devido.
const PRAZO_CERTIFICADO_HORAS = (cargaHoras) => (cargaHoras <= 10 ? 12 : Math.ceil(cargaHoras / 10) * 24);
  // Diagnóstico e curso introdutório (admin)
  const diagRes = await supabase.from("diagnostico_respostas")
    .select("id, conceito, perfil, respostas, autoavaliacoes, pratica, capacitacao, criado_em").order("criado_em", { ascending: false }).limit(1000);
  const introRes = await supabase.from("intro_conclusoes")
    .select("id, nome, email, telefone, cpf, nota, codigo, curso, carga_horas, inicio_em, criado_em, emitido_em").order("criado_em", { ascending: false }).limit(200);
  registrarErro("respostas do diagnóstico", diagRes.error);
  registrarErro("conclusões do introdutório", introRes.error);
  const introProgRes = await supabase.from("intro_progresso")
    .select("aluno_chave, nome, email, telefone, modulo_atual, etapa, respondidas, percentual, nota, inicio_em, ultima_atividade, concluido_em")
    .order("ultima_atividade", { ascending: false }).limit(1000);
  registrarErro("progresso do introdutório", introProgRes.error);
  const idososRes = await supabase.from("pesquisa_idosos_respostas")
    .select("id, criado_em, modo, respostas, scores, versao").order("criado_em", { ascending: false }).limit(1000);
  registrarErro("respostas da pesquisa dos idosos", idososRes.error);
  const iaRes = await supabase.from("diagnostico_ia_respostas")
    .select("id, criado_em, perfil, respostas, autoavaliacoes, pratica, resultado, curso_recomendado, versao").order("criado_em", { ascending: false }).limit(1000);
  registrarErro("respostas do diagnóstico de IA", iaRes.error);
  const socioRes = await supabase.from("diagnostico_socioemocional_respostas")
    .select("id, criado_em, respostas, scores, versao").order("criado_em", { ascending: false }).limit(1000);
  registrarErro("respostas do diagnóstico socioemocional", socioRes.error);
  // Duplicidade do introdutório (ava67): a tela e a fila contam pessoas,
  // não envios. Mesmo código vira uma linha, com selo de envios repetidos;
  // a linha mais antiga é a canônica (a mesma mantida pelo SQL guiado).
  const introAgrupadas = (() => {
    const grupos = new Map();
    for (const r of introRes.data || []) {
      const codigo = String(r.codigo || "").trim();
      const chave = codigo ? `codigo:${codigo}` : `id:${r.id}`;
      const atual = grupos.get(chave);
      if (!atual) {
        grupos.set(chave, { ...r, envios: 1 });
        continue;
      }
      atual.envios += 1;
      if (new Date(r.criado_em) < new Date(atual.criado_em)) {
        const envios = atual.envios;
        const emitido = atual.emitido_em;
        Object.assign(atual, r, { envios, emitido_em: emitido || r.emitido_em || null });
      } else if (!atual.emitido_em && r.emitido_em) {
        atual.emitido_em = r.emitido_em;
      }
      if (!atual.inicio_em && r.inicio_em) atual.inicio_em = r.inicio_em;
    }
    return [...grupos.values()].sort((a, b) => new Date(b.criado_em) - new Date(a.criado_em));
  })();
  const perfilCampo = (perfil, chaves) => {
    if (!perfil || typeof perfil !== "object") return "";
    for (const k of Object.keys(perfil)) {
      const lk = k.toLowerCase();
      if (chaves.some((c) => lk.includes(c))) {
        const v = perfil[k];
        return Array.isArray(v) ? v.join(", ") : String(v ?? "");
      }
    }
    return "";
  };
  let diagnosticoHtml;
  if (diagRes.error) {
    diagnosticoHtml = `<p class="muted">Não foi possível ler as respostas do diagnóstico (${esc(diagRes.error.message)}). Verifique se a tabela diagnostico_respostas existe e se a política de leitura do admin foi criada.</p>`;
  } else if (!diagRes.data?.length) {
    diagnosticoHtml = '<p class="muted">Nenhuma resposta do diagnóstico registrada ainda.</p>';
  } else {

    const porConceito = {};
    diagRes.data.forEach((r) => { const c = r.conceito || "(sem conceito)"; porConceito[c] = (porConceito[c] || 0) + 1; });
    // Ordem canonica das perguntas e gabarito (do diagnostico/index.html);
    // o jsonb do Postgres nao preserva a ordem das chaves.
    const DIAG = DIAG_ORDEM;
    window.__diagDados = { linhas: diagRes.data, ordem: DIAG };
    // Media de acertos por modulo: respostas guarda o TEXTO da alternativa;
    // compara com o texto da alternativa correta. So conta quem respondeu.
    const modulosHtml = DIAG.temas.map((tema, m) => {
      const qs = DIAG.questoes.filter((q) => q.modulo === m);
      let somaAcertos = 0, respondentes = 0, somaAuto = 0, nAuto = 0;
      const secaoAuto = (DIAG.escala.find((e) => e.modulo === m) || {}).secao;
      diagRes.data.forEach((r) => {
        const resp = r.respostas || {};
        let acertos = 0, respondeu = 0;
        qs.forEach((q) => { if (resp[q.titulo] !== undefined) { respondeu++; if (resp[q.titulo] === q.correta) acertos++; } });
        if (respondeu) { somaAcertos += acertos; respondentes++; }
        const auto = Number((r.autoavaliacoes || {})[secaoAuto]);
        if (auto >= 1 && auto <= 5) { somaAuto += auto; nAuto++; }
      });
      const media = respondentes ? (somaAcertos / respondentes) : null;
      const pct = media !== null && qs.length ? Math.round((media / qs.length) * 100) : null;
      const mediaAuto = nAuto ? (somaAuto / nAuto) : null;
      const fmt = (v) => v === null ? "—" : v.toFixed(1).replace(".", ",");
      return `<tr><td>Módulo ${m + 1} — ${esc(tema)}</td>
        <td>${fmt(media)} de ${qs.length}${pct !== null ? ` (${pct}%)` : ""}</td>
        <td>${fmt(mediaAuto)} de 5</td><td>${respondentes}</td></tr>`;
    }).join("");
    diagnosticoHtml = `
      <p><strong>${diagRes.data.length}</strong> resposta(s) no total · ${Object.entries(porConceito).map(([c, n]) => `${esc(c)}: <strong>${n}</strong>`).join(" · ")}</p>
      <p><button class="btn secondary" id="exportar-diagnostico" type="button">Exportar respostas completas (CSV)</button></p>
      <div style="overflow-x:auto"><table>
        <tr><th>Módulo</th><th>Média de acertos</th><th>Média da autoavaliação (1–5)</th><th>Respondentes</th></tr>
        ${modulosHtml}
      </table></div>
      <div style="overflow-x:auto"><table>
        <tr><th>Data</th><th>Conceito</th><th>Secretaria/setor</th><th>Área de atuação</th><th>Vínculo</th></tr>
        ${diagRes.data.map((r) => `<tr><td>${new Date(r.criado_em).toLocaleDateString("pt-BR")}</td>
          <td><span class="badge ok">${esc(r.conceito || "—")}</span></td>
          <td>${esc(perfilCampo(r.perfil, ["secretaria", "setor"]) || "—")}</td>
          <td>${esc(perfilCampo(r.perfil, ["área", "area", "atuação", "atuacao"]) || "—")}</td>
          <td>${esc(perfilCampo(r.perfil, ["vínculo", "vinculo"]) || "—")}</td></tr>`).join("")}
      </table></div>`;
  }
  let introHtml;
  if (introRes.error) {
    introHtml = `<p class="muted">Não foi possível ler as conclusões do curso introdutório (${esc(introRes.error.message)}). Verifique se a tabela intro_conclusoes existe e se a política de leitura do admin foi criada.</p>`;
  } else if (!introAgrupadas.length) {
    introHtml = '<p class="muted">Nenhuma conclusão do curso introdutório registrada ainda.</p>';
  } else {
    const fmtDT = (v) => (v ? new Date(v).toLocaleString("pt-BR") : "—");
    introHtml = `
      <p><strong>${introAgrupadas.length}</strong> pessoa(s) com conclusão registrada${(introRes.data || []).length > introAgrupadas.length ? ` (${introRes.data.length} envios, duplicados agrupados pelo código)` : ""}. Certificado liberado após o prazo mínimo de 12h do início; sem início registrado, o prazo é contado da conclusão.</p>
      <div style="overflow-x:auto"><table>
        <tr><th>Nome</th><th>Contato</th><th>Nota</th><th>Início</th><th>Conclusão</th><th>Tempo decorrido</th><th>Prazo</th><th>Certificado</th></tr>
        ${introAgrupadas.map((r, idx) => {
          const semInicio = !r.inicio_em;
          const inicio = new Date(r.inicio_em || r.criado_em);
          const conclusao = new Date(r.criado_em);
          const horas = Math.max(0, (Date.now() - inicio.getTime()) / 3600000);
          const prazo = PRAZO_CERTIFICADO_HORAS(r.carga_horas || 10);
          const liberado = horas >= prazo;
          const decorrido = horas >= 24 ? `${Math.floor(horas / 24)}d ${Math.floor(horas % 24)}h` : `${horas.toFixed(1).replace(".", ",")}h`;
          return `<tr><td>${esc(r.nome || "")}<br><small>${esc(r.codigo || "")}</small>${r.envios > 1 ? `<br><span class="badge warn">${r.envios} envios</span>` : ""}</td>
          <td>${esc(r.email || "—")}<br>${esc(r.telefone || "—")}</td>
          <td>${r.nota ?? "—"}</td>
          <td>${fmtDT(r.inicio_em)}${semInicio ? "<br><small>início não registrado; prazo contado da conclusão</small>" : ""}</td>
          <td>${fmtDT(r.criado_em)}</td>
          <td>${decorrido} desde ${semInicio ? "a conclusão" : "o início"}</td>
          <td>${r.emitido_em ? '<span class="badge ok">emitido</span>' : liberado ? '<span class="badge ok">liberado</span>' : `<span class="badge warn">libera em ${Math.ceil(prazo - horas)}h</span>`}</td>
          <td>${r.emitido_em
            ? `<button class="btn secondary" type="button" disabled>Emitido em ${fmtDT(r.emitido_em)}</button>`
            : `<button class="btn" data-emitir-intro="${idx}" ${liberado ? "" : "disabled"}>Emitir certificado</button>`}</td></tr>`;
        }).join("")}
      </table></div>`;
    window.__introConclusoes = introAgrupadas;
  }

  // Dashboards analíticos (30/12/2026): análises calculadas das linhas já
  // lidas acima; erro de leitura vira painel orientado, nunca zero silencioso.
  const modeloDiag = diagRes.error
    ? modeloErroLeitura("diagnostico", "Diagnóstico de Competências Digitais", "30 questões, 5 módulos, respostas anônimas",
        "Tabela diagnostico_respostas (Supabase)", diagRes.error.message,
        "Confira se a tabela diagnostico_respostas existe e se a política de leitura do admin (diagnostico_select_admin) foi criada — ver supabase/migracao-diagnostico-respostas.sql.")
    : modeloDiagnostico(diagRes.data || []);
  const modeloIntroDash = introRes.error
    ? modeloErroLeitura("intro", "Curso Introdutório — conclusões", "Notas, prazos e emissões",
        "Tabela intro_conclusoes (Supabase)", introRes.error.message,
        "Confira se a tabela intro_conclusoes existe e se a política de leitura do admin (intro_select_admin) foi criada — ver supabase/migracao-intro-conclusoes.sql.")
    : modeloIntro(introAgrupadas, { totalEnvios: (introRes.data || []).length, prazoHoras: PRAZO_CERTIFICADO_HORAS });
  const modeloIdososDash = idososRes.error
    ? modeloErroLeitura("idosos", "Pesquisa com Idosos de Triunfo", "Autonomia Digital 60+ — 20 perguntas, 4 blocos, anônima",
        "Tabela pesquisa_idosos_respostas (Supabase)", idososRes.error.message,
        "A tabela é insert-only (anon só insere; authenticated sem leitura). Para liberar a leitura só do admin, execute no SQL Editor do Supabase o arquivo supabase/migracao-pesquisa-idosos-leitura-admin.sql e recarregue esta página. Nenhum dado é mostrado antes disso.")
    : modeloIdosos(idososRes.data || []);
  const modeloIADash = iaRes.error
    ? modeloErroLeitura("diagnostico-ia", "Diagnóstico de IA e Novas Tecnologias", "32 questões, 4 dimensões, anônimo",
        "Tabela diagnostico_ia_respostas (Supabase)", iaRes.error.message,
        "Execute no SQL Editor do Supabase o arquivo supabase/migracao-coleta-socioemocional-ia.sql (cria as tabelas de IA e socioemocional, insert anônimo e leitura só do admin) e recarregue esta página. Nenhum dado é mostrado antes disso.")
    : modeloIA(iaRes.data || []);
  const modeloSocioDash = socioRes.error
    ? modeloErroLeitura("socioemocional", "Diagnóstico Socioemocional", "Competências Socioemocionais no Trabalho — 20 questões, 4 temas, anônimo",
        "Tabela diagnostico_socioemocional_respostas (Supabase)", socioRes.error.message,
        "Execute no SQL Editor do Supabase o arquivo supabase/migracao-coleta-socioemocional-ia.sql (cria as tabelas de IA e socioemocional, insert anônimo e leitura só do admin) e recarregue esta página. Nenhum dado é mostrado antes disso.")
    : modeloSocio(socioRes.data || []);
  const modelosDash = [modeloDiag, modeloIntroDash, modeloIdososDash, modeloIADash, modeloSocioDash];
  diagnosticoHtml = dashboardHtml(modeloDiag) + diagnosticoHtml;

  // Iniciantes do introdutório: todos que começaram, concluíram ou não.
  let introProgressoHtml;
  if (introProgRes.error) {
    introProgressoHtml = `<div class="card"><h3>Quem iniciou o curso introdutório</h3>
      <p class="muted">O registro de progresso ainda não está ativo (${esc(introProgRes.error.message)}).</p>
      <p>Execute no SQL Editor do Supabase o arquivo <code>supabase/migracao-intro-progresso.sql</code>. Depois disso, cada início autorizado passa a aparecer aqui com percentual, última atividade e status. Quem começou antes dessa ativação não pode ser recuperado, pois o progresso ficava só no aparelho.</p></div>`;
  } else {
    const linhas = introProgRes.data || [];
    const agora = Date.now();
    const statusDe = (r) => r.percentual >= 100 || r.concluido_em ? "Concluído"
      : agora - new Date(r.ultima_atividade).getTime() >= 7*24*3600000 ? "Parado há 7+ dias"
      : r.percentual > 0 ? "Em andamento" : "Iniciou";
    const concluidos = linhas.filter((r) => statusDe(r) === "Concluído").length;
    const andamento = linhas.filter((r) => statusDe(r) === "Em andamento" || statusDe(r) === "Iniciou").length;
    const parados = linhas.filter((r) => statusDe(r) === "Parado há 7+ dias").length;
    const mediaPct = linhas.length ? Math.round(linhas.reduce((a,r)=>a+(r.percentual||0),0)/linhas.length) : 0;
    introProgressoHtml = `<div class="card"><h3>Quem iniciou o curso introdutório</h3>
      <p><strong>${linhas.length}</strong> iniciante(s) · <strong>${concluidos}</strong> concluído(s) · <strong>${andamento}</strong> em andamento/iniciando · <strong>${parados}</strong> parado(s) há 7+ dias · progresso médio <strong>${mediaPct}%</strong></p>
      ${linhas.length ? `<div style="overflow-x:auto"><table>
        <tr><th>Aluno</th><th>Progresso</th><th>Módulo</th><th>Início</th><th>Última atividade</th><th>Status</th></tr>
        ${linhas.map((r) => `<tr>
          <td><strong>${esc(r.nome || "—")}</strong><br><small>${esc(r.email || "—")} · ${esc(r.telefone || "—")}</small></td>
          <td><strong>${r.percentual || 0}%</strong> <small>(${r.respondidas || 0}/25 questões)</small><div class="barra" style="min-width:130px"><i style="width:${Math.min(100,r.percentual||0)}%"></i></div></td>
          <td>Módulo ${r.modulo_atual || 1} de 5<br><small>${esc(r.etapa || "")}${r.nota !== null && r.nota !== undefined ? ` · nota parcial ${r.nota}` : ""}</small></td>
          <td>${r.inicio_em ? new Date(r.inicio_em).toLocaleString("pt-BR") : "—"}</td>
          <td>${r.ultima_atividade ? new Date(r.ultima_atividade).toLocaleString("pt-BR") : "—"}</td>
          <td><span class="badge ${statusDe(r)==="Concluído"?"ok":statusDe(r).startsWith("Parado")?"warn":""}">${statusDe(r)}</span></td>
        </tr>`).join("")}
      </table></div>` : '<p class="muted">Nenhum início registrado ainda. A lista começa a preencher quando alguém iniciar o curso e autorizar o registro do progresso.</p>'}
      <p class="muted">Registro com consentimento no início do curso, sem CPF. Progresso calculado pelas questões respondidas (25 no total).</p></div>`;
  }
  introHtml = introProgressoHtml + dashboardHtml(modeloIntroDash) + introHtml;
  const idososHtml = dashboardHtml(modeloIdososDash);
  const semColetaHtml = dashboardHtml(modelosDash[3]) + dashboardHtml(modelosDash[4]);

  // Alunos matriculados e progresso (admin)
  const { data: enrollsAll, error: enrollsErr } = await supabase
    .from("enrollments")
    .select("id, user_id, course_id, status, created_at, course:courses(title), student:profiles!enrollments_user_id_fkey(full_name)")
    .order("created_at", { ascending: false });
  registrarErro("matrículas e progresso", enrollsErr);
  let alunosHtml = enrollsErr
    ? `<p class="error">Não foi possível ler as matrículas (${esc(enrollsErr.message)}). A lista abaixo pode estar incompleta.</p>`
    : '<p class="muted">Nenhuma matrícula ainda.</p>';
  if (enrollsAll?.length) {
    const userIds = [...new Set(enrollsAll.map((e) => e.user_id))];
    const [{ data: progress }, { data: certs }, { data: attempts }, { data: allLessons }, { data: modules }] = await Promise.all([
      supabase.from("lesson_progress").select("lesson_id, user_id").in("user_id", userIds),
      supabase.from("certificates").select("course_id, user_id, code").in("user_id", userIds),
      supabase.from("quiz_attempts").select("user_id, score, total, passed").in("user_id", userIds),
      supabase.from("public_lessons").select("id, module_id"),
      supabase.from("modules").select("id, course_id"),
    ]);
    const lessonsOfCourse = (cid) => {
      const mids = new Set((modules || []).filter((m) => m.course_id === cid).map((m) => m.id));
      return new Set((allLessons || []).filter((l) => mids.has(l.module_id)).map((l) => l.id));
    };
    const linhas = enrollsAll.map((e) => {
      const ids = lessonsOfCourse(e.course_id);
      const total = ids.size;
      const done = (progress || []).filter((pr) => pr.user_id === e.user_id && ids.has(pr.lesson_id)).length;
      const pct = total ? Math.min(100, Math.round((done / total) * 100)) : 0;
      const cert = (certs || []).find((c) => c.user_id === e.user_id && c.course_id === e.course_id);
      const tent = (attempts || []).filter((a) => a.user_id === e.user_id);
      const aprov = tent.filter((a) => a.passed).length;
      return { nome: e.student?.full_name || "(sem nome)", curso: e.course?.title || "", status: e.status,
        data: new Date(e.created_at).toLocaleDateString("pt-BR"), done, total, pct,
        cert: cert ? cert.code : "", tent: tent.length, aprov };
    });
    alunosHtml = `
      <div style="display:flex;gap:10px;flex-wrap:wrap;margin:10px 0">
        <input id="busca-aluno" type="search" placeholder="Buscar aluno ou curso…" style="flex:1;min-width:220px" />
        <button class="btn secondary" id="exportar-alunos" type="button">Exportar CSV</button>
      </div>
      <div style="overflow-x:auto"><table id="tabela-alunos">
        <tr><th>Aluno</th><th>Curso</th><th>Matrícula</th><th>Status</th><th>Progresso</th><th>Questionários</th><th>Certificado</th></tr>
        ${linhas.map((l) => `<tr data-busca="${esc((l.nome + " " + l.curso).toLowerCase())}">
          <td>${esc(l.nome)}</td><td>${esc(l.curso)}</td><td>${l.data}</td>
          <td><span class="badge ${l.status === "ativa" ? "ok" : "warn"}">${esc(l.status)}</span></td>
          <td><div style="background:#e3ebf5;border-radius:999px;height:10px;min-width:110px"><div style="background:#2e9e63;height:10px;border-radius:999px;width:${l.pct}%"></div></div>
          <small>${l.done}/${l.total} aulas · ${l.pct}%</small></td>
          <td>${l.tent} tentativa(s) · ${l.aprov} aprovação(ões)</td>
          <td>${l.cert ? `<span class="badge ok">${esc(l.cert)}</span>` : "—"}</td></tr>`).join("")}
      </table></div>`;
    window.__alunosLinhas = linhas;
  }
  // Pessoas e organizações (admin): sem documento/CPF na tela.
  const [{ data: pessoas, error: pessoasErr }, { data: orgs, error: orgsErr }, { data: certCount, error: certErr }] = await Promise.all([
    supabase.from("profiles").select("id, full_name, role, school, bio, account_type, created_at").order("created_at", { ascending: false }),
    supabase.from("organizations").select("id, kind, name, trade_name, owner_id, created_at").order("created_at", { ascending: false }),
    supabase.from("certificates").select("*", { count: "exact", head: true }),
  ]);
  registrarErro("pessoas cadastradas", pessoasErr);
  registrarErro("instituições", orgsErr);
  registrarErro("certificados emitidos", certErr);
  const nProf = (pessoas || []).filter((p) => p.role === "professor").length;
  const nAlunos = (pessoas || []).filter((p) => p.role === "aluno").length;
  // Fila de trabalho: só pendência real vira card; zero some da fila.
  const introLiberados = introRes.error ? null : introAgrupadas.filter((r) => !r.emitido_em &&
    (Date.now() - new Date(r.inicio_em || r.criado_em).getTime()) / 3600000 >= PRAZO_CERTIFICADO_HORAS(r.carga_horas || 10)).length;
  const introAguardando = introRes.error ? null : introAgrupadas.filter((r) => !r.emitido_em &&
    (Date.now() - new Date(r.inicio_em || r.criado_em).getTime()) / 3600000 < PRAZO_CERTIFICADO_HORAS(r.carga_horas || 10)).length;
  const nPedidos = (seatErr || trackOrderErr) ? null : (seatOrders?.length || 0) + (trackOrders?.length || 0);
  const nRascunhos = coursesErr ? null : (allCourses || []).filter((c) => c.status === "rascunho").length;
  const filaItens = [
    supNaoLidas > 0 && { img: "assets/hero/hero-vantagens-ead.svg", alt: "Aluna pedindo ajuda em casa",
      titulo: "Suporte não lido", numero: supNaoLidas,
      desc: `${supNaoLidas} mensagem(ns) sem leitura${supAbertas !== null ? ` · ${supAbertas} conversa(s) aberta(s)` : ""}.`,
      href: "#/suporte", rotulo: "Responder no suporte" },
    nPedidos > 0 && { img: "assets/paginas/plano-b2b.svg", alt: "Equipe de instituição em capacitação",
      titulo: "Pedidos aguardando", numero: nPedidos,
      desc: `${seatOrders?.length || 0} pedido(s) de vagas · ${trackOrders?.length || 0} compra(s) de trilha.`,
      href: "#/admin", rolarPara: seatOrders?.length ? "admin-pedidos-vagas" : "admin-compras-trilhas", rotulo: "Confirmar pedidos" },
    !pendingErr && pending?.length > 0 && { img: "assets/hero/hero-programas.svg", alt: "Trilha de aprendizagem até o certificado",
      titulo: "Matrículas pendentes", numero: pending.length,
      desc: "Aguardando confirmação de pagamento para liberar o acesso.",
      href: "#/admin", rolarPara: "admin-matriculas-pendentes", rotulo: "Confirmar matrículas" },
    introLiberados > 0 && { img: "assets/hero/hero-ritmo-certificado.svg", alt: "Aluna com certificado verificável",
      titulo: "Certificados prontos", numero: introLiberados,
      desc: `${introLiberados} pessoa(s) do introdutório com prazo cumprido, prontas para emitir${introAguardando ? ` · ${introAguardando} aguardando prazo` : ""}.`,
      href: "#/admin", rolarPara: "admin-intro", rotulo: "Emitir certificados" },
    nRascunhos > 0 && { img: "assets/paginas/pagina-cursos.svg", alt: "Aluna escolhendo cursos no catálogo",
      titulo: "Cursos em rascunho", numero: nRascunhos,
      desc: "Fora do catálogo público; conferir na página de teste.",
      href: "#/teste", rotulo: "Conferir rascunhos" },
  ].filter(Boolean);
  const totalFila = filaItens.reduce((soma, i) => soma + i.numero, 0);
  const filaHtml = `
    <section class="fila-admin" aria-labelledby="admin-fila">
      <h2 id="admin-fila">Fila de trabalho${totalFila ? ` <span class="nao-lida">${totalFila}</span>` : ""}</h2>
      ${errosLeitura.length ? `<div class="panel fila-erro" role="alert">
        <p><strong>Parte dos dados não pôde ser lida agora</strong> — os contadores abaixo podem estar incompletos:</p>
        <ul>${errosLeitura.map((e) => `<li>${esc(e.rotulo)}: ${esc(e.msg)}</li>`).join("")}</ul>
        <button class="btn" type="button" onclick="location.reload()">Tentar de novo</button></div>` : ""}
      ${filaItens.length ? `<div class="grid">${filaItens.map((i) =>
        painelCard(i.img, i.alt, i.titulo, i.numero, i.desc, i.href, i.rotulo, i.rolarPara || "")).join("")}</div>`
      : errosLeitura.length ? '<p class="muted">Sem pendências nas fontes que responderam; confira o aviso acima antes de considerar a fila vazia.</p>'
      : `<div class="panel fila-limpa">${imagemLink("#/suporte", `<img class="panel-img" src="assets/hero/hero-ritmo-certificado.svg" alt="Aluna com certificado, tudo concluído" loading="lazy" />`, "Abrir o suporte", "Ver suporte →")}
        <h3>Tudo em dia</h3><p>Nenhuma pendência agora: suporte lido, sem pedidos, matrículas confirmadas e nenhum certificado esperando emissão.</p></div>`}
    </section>`;
  const box = document.getElementById("a");
  box.innerHTML = `
    ${filaHtml}
    <nav class="admin-nav" aria-label="Seções da administração">
      ${[["admin-pessoas","Pessoas"],["admin-instituicoes","Instituições"],["admin-alunos-progresso","Progresso"],["admin-diagnostico","Diagnóstico"],["admin-intro","Introdutório"],["admin-idosos","Idosos"],["admin-outros-questionarios","Outros questionários"],["admin-pedidos-vagas","Pedidos"],["admin-matriculas-pendentes","Matrículas"],["admin-programas-lista","Programas"]].map(([id,rot]) => `<a href="#/admin" data-rolar-para="${id}">${rot} ↓</a>`).join("")}
      <a href="#/suporte">Suporte →</a><a href="#/teste">Rascunhos →</a><a href="#/cursos">Catálogo →</a>
    </nav>
    <div class="grid">
      ${painelCard("assets/paginas/pagina-professores.svg", "Professor gravando aula", "Professores", nProf, "Cadastrados como professor.", "#/admin", "Gerenciar pessoas", "admin-pessoas", ' data-filtro-papel-card="professor"')}
      ${painelCard("assets/paginas/plano-b2b.svg", "Equipe de instituição em capacitação", "Instituições", counts.organizations, "PJ de professores e instituições.", "#/admin", "Ver instituições", "admin-instituicoes")}
      ${painelCard("assets/hero/hero-todos-cursos.svg", "Alunos estudando cursos variados", "Alunos", nAlunos, "Cadastrados como aluno.", "#/admin", "Gerenciar pessoas", "admin-pessoas", ' data-filtro-papel-card="aluno"')}
      ${painelCard("assets/paginas/pagina-cursos.svg", "Aluna escolhendo cursos no catálogo", "Cursos", counts.courses, "Cursos cadastrados na plataforma.", "#/cursos", "Ver catálogo")}
      ${painelCard("assets/hero/hero-programas.svg", "Trilha de aprendizagem até o certificado", "Matrículas", counts.enrollments, "Matrículas em cursos.", "#/admin", "Ver progresso", "admin-alunos-progresso")}
      ${painelCard("assets/hero/hero-ritmo-certificado.svg", "Aluna com certificado verificável", "Certificados", certCount?.count ?? 0, "Certificados emitidos.", "#/verificar", "Verificar certificado")}
      ${painelCard("assets/hero/hero-vantagens-ead.svg", "Aluna pedindo ajuda em casa", "Suporte", supNaoLidas > 0 ? supNaoLidas : "", supNaoLidas > 0 ? `${supNaoLidas} mensagem(ns) não lida(s).` : "Chat com professores, instituições e alunos.", "#/suporte", "Ver suporte")}
    </div>
    <h2 id="admin-pessoas">Pessoas cadastradas <a class="admin-voltar" href="#/admin" data-rolar-para="admin-fila">↑ Fila</a></h2>
    <div style="display:flex;gap:10px;flex-wrap:wrap;margin:10px 0">
      <input id="busca-pessoa" type="search" placeholder="Buscar por nome ou local de atuação…" style="flex:1;min-width:220px" />
      <select id="filtro-papel"><option value="">Todos os papéis</option><option value="professor">Professores</option><option value="aluno">Alunos</option><option value="admin">Administração</option></select>
    </div>
    <div id="lista-pessoas">${(pessoas || []).map((p) => `<div class="lesson-row" data-pessoa="${esc(((p.full_name || "") + " " + (p.school || "")).toLowerCase())}" data-papel="${esc(p.role)}"><span><strong>${esc(p.full_name || "(sem nome)")}</strong>${p.school ? ` — ${esc(p.school)}` : ""}</span><span><span class="badge">${esc(p.role)}</span> <button class="btn secondary" type="button" data-ficha="${esc(p.id)}">Abrir ficha</button></span></div>`).join("") || (pessoasErr ? `<p class="error">Não foi possível ler as pessoas (${esc(pessoasErr.message)}).</p>` : '<p class="muted">Nenhuma pessoa cadastrada.</p>')}</div>
    <div id="ficha-pessoa"></div>
    <h2 id="admin-instituicoes">Instituições e empresas <a class="admin-voltar" href="#/admin" data-rolar-para="admin-fila">↑ Fila</a></h2>
    <div id="lista-orgs">${(orgs || []).map((o) => `<div class="lesson-row"><span><strong>${esc(o.trade_name || o.name)}</strong> — ${esc(o.kind === "instituicao" ? "Instituição" : "Empresa de professor")}</span><span><button class="btn secondary" type="button" data-org="${o.id}">Abrir ficha</button></span></div>`).join("") || (orgsErr ? `<p class="error">Não foi possível ler as instituições (${esc(orgsErr.message)}).</p>` : '<p class="muted">Nenhuma organização cadastrada.</p>')}</div>
    <div id="ficha-org"></div>
    <h2 id="admin-alunos-progresso">Alunos matriculados e progresso <a class="admin-voltar" href="#/admin" data-rolar-para="admin-fila">↑ Fila</a></h2>
    ${alunosHtml}
    <h2 id="admin-diagnostico">Diagnóstico — respostas <a class="admin-voltar" href="#/admin" data-rolar-para="admin-fila">↑ Fila</a></h2>
    ${diagnosticoHtml}
    <h2 id="admin-intro">Curso introdutório — iniciantes, progresso e conclusões <a class="admin-voltar" href="#/admin" data-rolar-para="admin-fila">↑ Fila</a></h2>
    ${introHtml}
    <h2 id="admin-idosos">Pesquisa com Idosos — dashboard <a class="admin-voltar" href="#/admin" data-rolar-para="admin-fila">↑ Fila</a></h2>
    ${idososHtml}
    <h2 id="admin-outros-questionarios">Outros questionários <a class="admin-voltar" href="#/admin" data-rolar-para="admin-fila">↑ Fila</a></h2>
    ${semColetaHtml}
    <h2 id="admin-pedidos-vagas">Pedidos de vagas de instituições <a class="admin-voltar" href="#/admin" data-rolar-para="admin-fila">↑ Fila</a></h2>
    ${seatOrders?.length
      ? `<table><tr><th>Instituição</th><th>Curso/Trilha</th><th>Vagas</th><th>Data</th><th></th></tr>${seatOrders
          .map(
            (o) => `<tr><td>${esc(o.org?.trade_name || o.org?.name || "")}</td><td>${o.track ? `Trilha: ${esc(o.track.title)}` : esc(o.course?.title || "")}</td><td>${o.quantity}</td><td>${new Date(o.created_at).toLocaleDateString("pt-BR")}</td>
            <td><button class="btn" data-seat="${o.id}">Confirmar e liberar vagas</button></td></tr>`
          )
          .join("")}</table>`
      : seatErr ? `<p class="error">Não foi possível ler os pedidos de vagas (${esc(seatErr.message)}).</p>` : '<p class="muted">Nenhum pedido de vagas pendente.</p>'}
    <h2 id="admin-compras-trilhas">Compras individuais de trilhas <a class="admin-voltar" href="#/admin" data-rolar-para="admin-fila">↑ Fila</a></h2>
    ${trackOrders?.length
      ? `<table><tr><th>Aluno</th><th>Trilha</th><th>Valor</th><th>Data</th><th></th></tr>${trackOrders
          .map(
            (o) => `<tr><td>${esc(o.buyer?.full_name || "")}</td><td>${esc(o.track?.title || "")}</td><td>${money(o.amount_cents)}</td><td>${new Date(o.created_at).toLocaleDateString("pt-BR")}</td>
            <td><button class="btn" data-trackorder="${o.id}">Confirmar pagamento</button></td></tr>`
          )
          .join("")}</table>`
      : trackOrderErr ? `<p class="error">Não foi possível ler as compras de trilhas (${esc(trackOrderErr.message)}).</p>` : '<p class="muted">Nenhuma compra de trilha pendente.</p>'}
    <h2 id="admin-matriculas-pendentes">Matrículas aguardando confirmação <a class="admin-voltar" href="#/admin" data-rolar-para="admin-fila">↑ Fila</a></h2>
    ${pending?.length
      ? `<table><tr><th>Aluno</th><th>Curso</th><th>Data</th><th></th></tr>${pending
          .map(
            (p) => `<tr><td>${esc(p.student?.full_name || "")}</td><td>${esc(p.course?.title || "")}</td><td>${new Date(p.created_at).toLocaleDateString("pt-BR")}</td>
            <td><button class="btn" data-confirm="${p.id}">Confirmar pagamento</button></td></tr>`
          )
          .join("")}</table>`
      : pendingErr ? `<p class="error">Não foi possível ler as matrículas pendentes (${esc(pendingErr.message)}).</p>` : '<p class="muted">Nenhuma matrícula pendente.</p>'}
    <h2 id="admin-programas-lista">Programas <a class="admin-voltar" href="#/admin" data-rolar-para="admin-fila">↑ Fila</a></h2>
    ${tracksErr ? `<p class="error">Não foi possível ler os programas (${esc(tracksErr.message)}).</p>` : allTracks?.length ? allTracks.map((t) => `<div class="lesson-row"><span><strong>${esc(t.title)}</strong> (${esc(t.slug)}) — ${t.track_courses?.[0]?.count ?? 0} curso(s) · ${money(t.price_cents || 0)}</span><span class="badge ${t.status === "publicado" ? "ok" : "warn"}">${esc(t.status)}</span></div>`).join("") : '<p class="muted">Nenhuma trilha ainda.</p>'}
    <form id="track-form" class="panel" style="margin:12px 0">
      <h3>Nova trilha</h3>
      <label for="tr-title">Título</label><input id="tr-title" required />
      <label for="tr-subtitle">Subtítulo</label><input id="tr-subtitle" />
      <label for="tr-desc">Descrição</label><textarea id="tr-desc" rows="3"></textarea>
      <label for="tr-price">Preço da trilha completa (R$ — 0 = gratuita)</label><input id="tr-price" type="number" min="0" step="0.01" value="0" />
      <label>Cursos da trilha (na ordem da lista; marque os que entram)</label>
      ${(allCourses || []).map((c) => `<label style="display:block;font-weight:normal"><input type="checkbox" class="tr-course" value="${c.id}" /> ${esc(c.title)} (${esc(c.status)})</label>`).join("")}
      <label for="tr-status">Status</label>
      <select id="tr-status"><option value="publicado">Publicada</option><option value="rascunho">Rascunho</option></select>
      <button class="btn" type="submit">Criar trilha</button>
      <p id="tr-msg"></p>
    </form>
    <p class="muted">Gestão completa (planos, professores, relatórios) chega na etapa 2.2.</p>`;

  // Ficha de pessoa (admin): editar dados e reset só a pedido da pessoa.
  const pessoasPorId = new Map((pessoas || []).map((p) => [p.id, p]));
  const filtrarPessoas = () => {
    const q = (document.getElementById("busca-pessoa")?.value || "").toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "");
    const papel = document.getElementById("filtro-papel")?.value || "";
    document.querySelectorAll("#lista-pessoas [data-pessoa]").forEach((el) => {
      const okQ = el.dataset.pessoa.normalize("NFD").replace(/[\u0300-\u036f]/g, "").includes(q);
      el.style.display = okQ && (!papel || el.dataset.papel === papel) ? "" : "none";
    });
  };
  box.querySelectorAll("[data-filtro-papel-card]").forEach((el) => el.addEventListener("click", () => {
    const sel = document.getElementById("filtro-papel");
    if (sel) { sel.value = el.dataset.filtroPapelCard; filtrarPessoas(); }
  }));
  document.getElementById("busca-pessoa")?.addEventListener("input", filtrarPessoas);
  document.getElementById("filtro-papel")?.addEventListener("change", filtrarPessoas);
  box.querySelectorAll("[data-ficha]").forEach((btn) => btn.addEventListener("click", () => {
    const p = pessoasPorId.get(btn.dataset.ficha); if (!p) return;
    const alvo = document.getElementById("ficha-pessoa");
    alvo.innerHTML = `<form id="ficha-form" class="panel painel-form">
      <h3>Ficha — ${esc(p.full_name || "(sem nome)")}</h3>
      <p class="muted">Cadastro em ${new Date(p.created_at).toLocaleDateString("pt-BR")} · conta ${esc(p.account_type || "pf")}. Senha nunca aparece aqui.</p>
      <label for="f-nome">Nome completo</label><input id="f-nome" value="${esc(p.full_name || "")}" required />
      <label for="f-escola">Escola / órgão / local de atuação</label><input id="f-escola" value="${esc(p.school || "")}" />
      <label for="f-bio">Sobre (bio)</label><textarea id="f-bio" rows="3">${esc(p.bio || "")}</textarea>
      <label for="f-papel">Papel</label>
      <select id="f-papel">${["aluno", "professor", "admin"].map((r) => `<option value="${r}" ${p.role === r ? "selected" : ""}>${r}</option>`).join("")}</select>
      <button class="btn" type="submit">Salvar alterações</button>
      <p id="f-msg"></p>
      <hr />
      <h4>Redefinir senha — só quando a pessoa solicitar</h4>
      <p class="muted">O link vai para o e-mail cadastrado e só a pessoa define a nova senha. Você não vê nem escolhe a senha dela. Confirme o e-mail com a pessoa antes de enviar.</p>
      <label for="f-email-reset">E-mail cadastrado da pessoa</label><input id="f-email-reset" type="email" autocomplete="off" />
      <label style="font-weight:normal"><input type="checkbox" id="f-reset-pedido" /> A pessoa solicitou a redefinição agora</label>
      <button class="btn secondary" type="button" id="f-reset">Enviar link de redefinição</button>
      <p id="f-reset-msg"></p></form>`;
    alvo.scrollIntoView({ behavior: "smooth", block: "start" });
    document.getElementById("ficha-form").addEventListener("submit", async (e) => {
      e.preventDefault();
      const msg = document.getElementById("f-msg");
      const papel = document.getElementById("f-papel").value;
      if (p.id === session.user.id && papel !== "admin") return (msg.innerHTML = `<span class="error">Você não pode retirar o próprio acesso de administração por aqui.</span>`);
      const { error } = await supabase.from("profiles").update({
        full_name: document.getElementById("f-nome").value.trim(),
        school: document.getElementById("f-escola").value.trim(),
        bio: document.getElementById("f-bio").value.trim(),
        role: papel,
      }).eq("id", p.id);
      msg.innerHTML = error ? `<span class="error">${esc(error.message)}</span>` : `<span class="success">Ficha atualizada. Recarregue a página para ver a lista nova.</span>`;
    });
    document.getElementById("f-reset").addEventListener("click", async () => {
      const msg = document.getElementById("f-reset-msg");
      const email = document.getElementById("f-email-reset").value.trim();
      if (!document.getElementById("f-reset-pedido").checked) return (msg.innerHTML = `<span class="error">Marque que a pessoa solicitou. Reset só a pedido dela.</span>`);
      if (!email) return (msg.innerHTML = `<span class="error">Informe o e-mail cadastrado, confirmado com a pessoa.</span>`);
      const { error } = await supabase.auth.resetPasswordForEmail(email, { redirectTo: location.origin + location.pathname });
      msg.innerHTML = error ? `<span class="error">${esc(error.message)}</span>` : `<span class="success">Link enviado para o e-mail cadastrado. Só a pessoa define a nova senha.</span>`;
    });
  }));
  const orgsPorId = new Map((orgs || []).map((o) => [String(o.id), o]));
  box.querySelectorAll("[data-org]").forEach((btn) => btn.addEventListener("click", () => {
    const o = orgsPorId.get(btn.dataset.org); if (!o) return;
    const alvo = document.getElementById("ficha-org");
    alvo.innerHTML = `<form id="org-form" class="panel painel-form">
      <h3>Ficha — ${esc(o.trade_name || o.name)}</h3>
      <p class="muted">${esc(o.kind === "instituicao" ? "Instituição" : "Empresa de professor")} · cadastro em ${new Date(o.created_at).toLocaleDateString("pt-BR")}. CNPJ não é exibido nesta tela.</p>
      <label for="o-nome">Razão social / nome do órgão</label><input id="o-nome" value="${esc(o.name || "")}" required />
      <label for="o-fantasia">Nome de exibição</label><input id="o-fantasia" value="${esc(o.trade_name || "")}" />
      <button class="btn" type="submit">Salvar alterações</button><p id="o-msg"></p></form>`;
    alvo.scrollIntoView({ behavior: "smooth", block: "start" });
    document.getElementById("org-form").addEventListener("submit", async (e) => {
      e.preventDefault();
      const { error } = await supabase.from("organizations").update({
        name: document.getElementById("o-nome").value.trim(),
        trade_name: document.getElementById("o-fantasia").value.trim(),
      }).eq("id", o.id);
      document.getElementById("o-msg").innerHTML = error ? `<span class="error">${esc(error.message)}</span>` : `<span class="success">Ficha atualizada.</span>`;
    });
  }));
  ligarBotoesDashboard(box, modelosDash, {
    url: location.origin + location.pathname + "#/admin",
    geradoPor: profile?.full_name || "",
  });
  const busca = document.getElementById("busca-aluno");
  if (busca) busca.addEventListener("input", () => {
    const q = busca.value.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "");
    document.querySelectorAll("#tabela-alunos tr[data-busca]").forEach((tr) => {
      tr.style.display = tr.dataset.busca.normalize("NFD").replace(/[\u0300-\u036f]/g, "").includes(q) ? "" : "none";
    });
  });
  const exp = document.getElementById("exportar-alunos");
  if (exp) exp.addEventListener("click", () => {
    const linhas = window.__alunosLinhas || [];
    const csv = "Aluno;Curso;Matricula;Status;Aulas concluidas;Total de aulas;Progresso %;Tentativas;Aprovacoes;Certificado\n" +
      linhas.map((l) => [l.nome, l.curso, l.data, l.status, l.done, l.total, l.pct, l.tent, l.aprov, l.cert].join(";")).join("\n");
    const a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob(["\ufeff" + csv], { type: "text/csv;charset=utf-8" }));
    a.download = "alunos-progresso.csv"; a.click(); URL.revokeObjectURL(a.href);
  });

  const expDiag = document.getElementById("exportar-diagnostico");
  if (expDiag) expDiag.addEventListener("click", () => {
    const { linhas, ordem } = window.__diagDados || { linhas: [], ordem: null };
    if (!linhas.length || !ordem) return;
    const valor = (v) => Array.isArray(v) ? v.join(" | ") : (v === undefined || v === null ? "" : String(v));
    // Colunas: data, conceito, perfil, 30 questoes, autoavaliacoes, pratica, capacitacao.
    // Chaves fora da ordem canonica (formulario mudou) entram no fim do grupo,
    // para nenhuma resposta ficar de fora da exportacao.
    const extras = (campo, conhecidas) => {
      const vistas = [];
      linhas.forEach((r) => Object.keys(r[campo] || {}).forEach((k) => {
        if (!conhecidas.includes(k) && !vistas.includes(k)) vistas.push(k);
      }));
      return vistas;
    };
    const titulosQuestoes = ordem.questoes.map((q) => q.titulo);
    const secoesAuto = ordem.escala.map((e) => e.secao);
    const colsPerfil = [...ordem.perfil, ...extras("perfil", ordem.perfil)];
    const colsPratica = [...ordem.pratica, ...extras("pratica", ordem.pratica)];
    const colsCapac = [...ordem.capacitacao, ...extras("capacitacao", ordem.capacitacao)];
    const colsAuto = [...secoesAuto, ...extras("autoavaliacoes", secoesAuto)];
    const conhecidasResp = new Set([...titulosQuestoes, ...ordem.perfil, ...ordem.pratica,
      ...ordem.capacitacao, ...ordem.escala.map((e) => e.titulo)]);
    const colsRespExtras = extras("respostas", [...conhecidasResp])
      .filter((k) => !k.toUpperCase().includes("TERMO DE CONSENTIMENTO"));
    const cabecalho = ["Data", "Conceito",
      ...colsPerfil.map((t) => `Perfil — ${t}`),
      ...titulosQuestoes,
      ...colsAuto.map((s) => `Autoavaliação (1–5) — ${s}`),
      ...colsPratica.map((t) => `Prática — ${t}`),
      ...colsCapac.map((t) => `Capacitação — ${t}`),
      ...colsRespExtras];
    const campo = (v) => {
      const s = valor(v);
      return /[";\n\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
    };
    const corpo = linhas.map((r) => [
      r.criado_em ? new Date(r.criado_em).toLocaleString("pt-BR") : "",
      r.conceito || "",
      ...colsPerfil.map((t) => (r.perfil || {})[t]),
      ...titulosQuestoes.map((t) => (r.respostas || {})[t]),
      ...colsAuto.map((s) => (r.autoavaliacoes || {})[s]),
      ...colsPratica.map((t) => (r.pratica || {})[t]),
      ...colsCapac.map((t) => (r.capacitacao || {})[t]),
      ...colsRespExtras.map((t) => (r.respostas || {})[t]),
    ].map(campo).join(";"));
    const csv = [cabecalho.map(campo).join(";"), ...corpo].join("\r\n");
    const a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob(["\ufeff" + csv], { type: "text/csv;charset=utf-8" }));
    a.download = "diagnostico-respostas-completas.csv"; a.click(); URL.revokeObjectURL(a.href);
  });

  // Emissao manual do certificado do curso introdutorio (admin)
  document.querySelectorAll("[data-emitir-intro]").forEach((btn) => btn.addEventListener("click", async () => {
    const r = (window.__introConclusoes || [])[Number(btn.dataset.emitirIntro)];
    if (!r || r.emitido_em || btn.disabled) return;
    btn.disabled = true;
    const textoBotao = btn.textContent;
    btn.textContent = "Emitindo…";
    const fmt = (v) => (v ? new Date(v).toLocaleString("pt-BR") : "—");
    const cpf = String(r.cpf || "").replace(/\D/g, "");
    const cpfMascarado = cpf.length === 11 ? `***.${cpf.slice(3, 6)}.${cpf.slice(6, 9)}-**` : "—";
    const emissao = new Date().toLocaleString("pt-BR");
    const curso = r.curso || "Introdução à Transformação Digital no Serviço Público";
    const texto = `Olá, ${r.nome}! Seu certificado do curso ${curso} (${r.carga_horas || 10}h) foi emitido. Nota final: ${r.nota ?? "—"}. Código de verificação: ${r.codigo || "—"}. Segue em anexo o certificado. Parabéns pela conclusão!`;
    const tel = String(r.telefone || "").replace(/\D/g, "");
    const wa = tel ? `https://wa.me/${tel.length <= 11 ? "55" + tel : tel}?text=${encodeURIComponent(texto)}` : "#";
    const mail = r.email ? `mailto:${r.email}?subject=${encodeURIComponent("Seu certificado — " + curso)}&body=${encodeURIComponent(texto)}` : "#";
    const w = window.open("", "_blank");
    if (!w) { btn.disabled = false; btn.textContent = textoBotao; return alert("Permita pop-ups para abrir o certificado."); }
    // Marca de emissão (coluna emitido_em criada pelo SQL guiado). Se a
    // política do banco não deixar gravar, avisa sem fingir que saiu da fila.
    let marcaErro = "";
    try {
      const emitidoEm = new Date().toISOString();
      const { data: marcado, error: marcaErr } = await supabase
        .from("intro_conclusoes")
        .update({ emitido_em: emitidoEm })
        .eq("id", r.id)
        .is("emitido_em", null)
        .select("id, emitido_em");
      if (marcaErr) marcaErro = marcaErr.message;
      else if (!marcado?.length) marcaErro = "nenhuma linha foi atualizada";
      else {
        r.emitido_em = marcado[0].emitido_em || emitidoEm;
        btn.textContent = `Emitido em ${new Date(r.emitido_em).toLocaleString("pt-BR")}`;
        btn.classList.add("secondary");
      }
    } catch (e) {
      marcaErro = e?.message || "erro de rede";
    }
    if (marcaErro) {
      btn.disabled = false;
      btn.textContent = textoBotao;
    }
    const fmtData = (v) => (v ? new Date(v).toLocaleDateString("pt-BR") : "—");
    const notaFmt = r.nota != null ? Number(r.nota).toFixed(1).replace(".", ",") : "—";
    w.document.write(`<!DOCTYPE html><html lang="pt-BR"><head><meta charset="utf-8"><title>Certificado — ${esc(r.nome || "")}</title>
    <style>*{margin:0;padding:0;box-sizing:border-box}body{font-family:Georgia,serif;background:#e9eef3}
    .pagina{width:297mm;height:210mm;background:linear-gradient(135deg,#fdfcf8,#eef5fb);color:#16324f;padding:8mm;page-break-after:always;margin:0 auto 12px}
    .borda{border:4px solid #16324f;outline:2px solid #2e9e63;outline-offset:-12px;height:100%;padding:12mm 20mm 20mm;text-align:center;position:relative}
    .selo{position:absolute;top:10mm;right:14mm;width:26mm;height:26mm;border:4px solid #2e9e63;border-radius:50%;background:#fff;color:#2e9e63;display:flex;align-items:center;justify-content:center;font-family:system-ui,sans-serif;font-weight:900;font-size:22px;transform:rotate(-10deg)}
    .marca{font-family:system-ui,sans-serif;font-weight:900;font-size:16px;letter-spacing:.16em;color:#2e9e63}
    h1{font-size:46px;letter-spacing:.08em;margin:12px 0 4px}.sub{font-family:system-ui,sans-serif;font-size:16px;color:#1d4a6b}
    p.texto{font-size:21px;line-height:1.6;margin:26px 10px 0}.nome{display:inline-block;font-size:32px;font-weight:bold;border-bottom:3px solid #2e9e63;padding:0 28px 6px;margin:8px 0}
    .curso{font-size:25px;font-weight:bold;color:#1d4a6b}
    .assinatura{margin:30px auto 0;width:72%;border-top:2px solid #16324f;padding-top:10px;font-family:system-ui,sans-serif;font-size:15px;line-height:1.5}
    .rodape{position:absolute;left:20mm;right:20mm;bottom:9mm;font-family:system-ui,sans-serif;font-size:12px;line-height:1.5;color:#33536e}
    h2{font-size:28px;text-align:left}.verso-sub{font-family:system-ui,sans-serif;font-size:15px;color:#1d4a6b;text-align:left}
    .grid{display:grid;grid-template-columns:1fr 1fr;gap:14px 24px;margin-top:20px;font-family:system-ui,sans-serif;text-align:left}
    .mod{background:#fff;border:2px solid #c9d8e6;border-left:7px solid #2e9e63;border-radius:12px;padding:14px 18px;font-size:15px;line-height:1.5;color:#243f57}
    .registro{margin-top:20px;background:#16324f;color:#fff;border-radius:14px;padding:18px 24px;text-align:left;font-family:system-ui,sans-serif;font-size:15px;line-height:1.65}
    .acoes{margin:18px;text-align:center;font-family:system-ui,sans-serif}.acoes a,.acoes button{display:inline-block;margin:6px;padding:12px 20px;border-radius:999px;background:#2e9e63;color:#fff;text-decoration:none;font-weight:bold;border:0;cursor:pointer}
    @page{size:A4 landscape;margin:0}@media print{body{background:#fff}.pagina{margin:0}.acoes{display:none}}</style></head><body>
    <div class="acoes"><button onclick="window.print()">Imprimir / salvar em PDF (frente e verso)</button>
    <a href="${wa}" target="_blank" rel="noopener">Enviar por WhatsApp</a>
    <a href="${mail}">Enviar por e-mail</a></div>
    <div class="pagina"><div class="borda">
    <div class="selo">${r.carga_horas || 10}h</div>
    <div class="marca">PLATAFORMA DE CURSOS · GILTON VASCONCELOS</div>
    <h1>CERTIFICADO</h1><div class="sub">Curso livre de qualificação profissional</div>
    <p class="texto">Certificamos que<br><span class="nome">${esc(r.nome || "")}</span><br>
    concluiu o curso <span class="curso">${esc(curso)}</span>, com carga horária de <b>${r.carga_horas || 10} (dez) horas</b>,
    ${r.inicio_em ? `realizado de <b>${fmtData(r.inicio_em)}</b> a <b>${fmtData(r.criado_em)}</b>,` : `concluído em <b>${fmtData(r.criado_em)}</b> (início não registrado),`}
    com aproveitamento de <b>${notaFmt}</b> em avaliação de conhecimentos.</p>
    <div class="assinatura"><b>Gilton Bezerra de Vasconcelos</b><br>
    Instrutor responsável · Gestão da Tecnologia da Informação — UNICIVE<br>
    Triunfo/PE, ${new Date().toLocaleDateString("pt-BR")} · <b>Código de verificação:</b> ${esc(r.codigo || "—")}</div>
    <div class="rodape">Curso livre — LDB, Lei nº 9.394/1996, e Decreto nº 5.154/2004; não sujeito a autorização do MEC.<br>
    Autenticidade verificável pelo código em giltonvasconcelos.github.io/plataforma-cursos</div>
    </div></div>
    <div class="pagina"><div class="borda">
    <h2>Conteúdo programático — ${r.carga_horas || 10} horas</h2>
    <div class="verso-sub">${esc(curso)}</div>
    <div class="grid">
    <div class="mod"><b>Módulo 1 · Fundamentos (2h)</b><br>Governo digital, serviços públicos on-line e o papel do servidor na transformação digital.</div>
    <div class="mod"><b>Módulo 2 · Segurança (2h)</b><br>Senhas fortes, autenticação em dois fatores (2FA), golpes e proteção das contas.</div>
    <div class="mod"><b>Módulo 3 · LGPD (2h)</b><br>Dados pessoais e sensíveis, princípios da lei e cuidados no atendimento ao cidadão.</div>
    <div class="mod"><b>Módulo 4 · LAI e Fala.BR (2h)</b><br>Transparência pública, Lei de Acesso à Informação e canais de ouvidoria.</div>
    <div class="mod"><b>Módulo 5 · Informação e IA (2h)</b><br>Qualidade da informação, registros oficiais e uso responsável da inteligência artificial.</div>
    <div class="mod"><b>Avaliação</b><br>25 questões (5 por módulo), nota mínima 6,0, com atividades práticas em cada módulo.</div>
    </div>
    <div class="registro"><b>Registro:</b> ${esc(r.nome || "")} · CPF ${cpfMascarado} · início ${r.inicio_em ? fmtData(r.inicio_em) : "não registrado"} · conclusão ${fmtData(r.criado_em)} · nota ${notaFmt} · código ${esc(r.codigo || "—")}</div>
    </div></div>
    </body></html>`);
    w.document.close();
    if (marcaErro) alert(`O certificado foi aberto, mas a marca de emissão não foi gravada (${marcaErro}). A linha continuará na fila até a permissão de atualização do Admin ser liberada no banco.`);
  }));
  document.getElementById("track-form").addEventListener("submit", async (e) => {
    e.preventDefault();
    const title = document.getElementById("tr-title").value.trim();
    const slug = title.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
    const msg = document.getElementById("tr-msg");
    const chosen = [...document.querySelectorAll(".tr-course:checked")].map((el) => Number(el.value));
    if (!chosen.length) return (msg.innerHTML = `<span class="error">Marque ao menos um curso.</span>`);
    const { data: tr, error } = await supabase.from("tracks").insert({
      owner_id: session.user.id, slug, title,
      subtitle: document.getElementById("tr-subtitle").value.trim(),
      description: document.getElementById("tr-desc").value.trim(),
      price_cents: Math.round(Number(document.getElementById("tr-price").value || 0) * 100),
      status: document.getElementById("tr-status").value,
    }).select("id").single();
    if (error) return (msg.innerHTML = `<span class="error">${esc(error.message)}</span>`);
    const { error: err2 } = await supabase.from("track_courses").insert(chosen.map((cid, i) => ({ track_id: tr.id, course_id: cid, position: i + 1, required: true })));
    if (err2) return (msg.innerHTML = `<span class="error">${esc(err2.message)}</span>`);

    toast("Trilha criada!"); viewAdmin();
  });
  box.querySelectorAll("[data-confirm]").forEach((btn) =>
    btn.addEventListener("click", async () => {
      btn.disabled = true;
      const { error } = await supabase
        .from("enrollments")
        .update({ status: "ativa", payment_status: "confirmado" })
        .eq("id", btn.dataset.confirm);
      toast(error ? `Erro: ${error.message}` : "Matrícula liberada.");
      if (!error) viewAdmin();
    })
  );
  box.querySelectorAll("[data-seat]").forEach((btn) =>
    btn.addEventListener("click", async () => {
      btn.disabled = true;
      const { data, error } = await supabase.rpc("confirm_seat_order", { p_order: Number(btn.dataset.seat) });
      toast(error ? `Erro: ${error.message}` : data === "ok" ? "Vagas liberadas para a instituição." : `Não foi possível: ${data}`);
      if (!error && data === "ok") viewAdmin();
    })
  );
  box.querySelectorAll("[data-trackorder]").forEach((btn) =>
    btn.addEventListener("click", async () => {
      btn.disabled = true;
      const { data, error } = await supabase.rpc("confirm_track_order", { p_order: Number(btn.dataset.trackorder) });
      toast(error ? `Erro: ${error.message}` : data === "ok" ? "Compra confirmada: aluno matriculado nos cursos da trilha." : `Não foi possível: ${data}`);
      if (!error && data === "ok") viewAdmin();
    })
  );
}

// ---------- Verificar certificado ----------
function viewVerify() {
  app.innerHTML = `
    <form class="panel" id="verify-form">
      ${imagemLink("#/cursos", `<img class="panel-img" src="assets/hero/hero-ritmo-certificado.svg" alt="Certificado de conclusão com selo de verificação" loading="lazy" />`, "Ver cursos com certificado verificável", "Ver cursos →")}
      <h2>Verificar certificado</h2>
      <p class="muted">Informe o código impresso no certificado para confirmar a autenticidade.</p>
      <label for="code">Código</label><input id="code" required />
      <button class="btn" type="submit">Verificar</button>
      <p id="verify-msg"></p>
    </form>`;
  document.getElementById("verify-form").addEventListener("submit", async (e) => {
    e.preventDefault();
    const code = document.getElementById("code").value.trim();
    const { data, error } = await supabase.rpc("verify_certificate", { p_code: code });
    const msg = document.getElementById("verify-msg");
    if (error) return (msg.innerHTML = `<span class="error">${esc(error.message)}</span>`);
    if (data?.length) {
      msg.innerHTML = `<span class="success">Certificado válido:</span> ${esc(data[0].student_name)} concluiu “${esc(data[0].course_title)}” em ${new Date(data[0].issued_at).toLocaleDateString("pt-BR")}.`;
      return;
    }
    const { data: tdata } = await supabase.rpc("verify_track_certificate", { p_code: code });
    msg.innerHTML = tdata?.length
      ? `<span class="success">Certificado de trilha válido:</span> ${esc(tdata[0].student_name)} concluiu a trilha “${esc(tdata[0].track_title)}” em ${new Date(tdata[0].issued_at).toLocaleDateString("pt-BR")}.`
      : `<span class="error">Código não encontrado.</span>`;
  });
}


// ---------- Editor do professor + página /teste (ava61-local) ----------
const PROGRAMAS_EDITOR = ["Servidor Digital", "IA na Prática", "Competências Socioemocionais no Trabalho", "Autonomia Digital 60+", "Saúde e Cuidado", "Outro"];
const CAPAS_EDITOR = [
  ["assets/paginas/pagina-professores.svg", "Professor gravando aula (padrão)"],
  ["assets/capas-novas/curso-competencias-digitais.svg", "Competências digitais"],
  ["assets/capas-novas/curso-ia-trabalho.svg", "IA no trabalho"],
  ["assets/capas-novas/curso-lgpd.svg", "LGPD e privacidade"],
  ["assets/capas-novas/curso-inteligencia-emocional.svg", "Inteligência emocional"],
  ["assets/capas-novas/curso-humanizacao-atendimento.svg", "Saúde e cuidado"],
  ["assets/paginas/pagina-cursos.svg", "Catálogo de cursos"],
  ["assets/paginas/plano-gratuito.svg", "Primeiro curso"],
];
const slugify = (s) => String(s || "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 70) || "curso";
const ehCursoTeste = (c) => /^teste\b/i.test(c?.title || "") || /^teste-/.test(c?.slug || "");
const statusRotulo = (s) => ({ rascunho: "Rascunho invisível", publicado: "Publicado", arquivado: "Arquivado" }[s] || s);

async function planoProfessor() {
  const { data: subs } = await supabase.from("subscriptions")
    .select("status, plan:plans(slug,name,max_courses,max_students)")
    .eq("user_id", session.user.id).order("created_at", { ascending: false }).limit(1);
  if (subs?.[0]?.plan) return subs[0].plan;
  const { data } = await supabase.from("plans").select("slug,name,max_courses,max_students").eq("slug", "gratuito").maybeSingle();
  return data || { slug: "gratuito", name: "Professor Gratuito", max_courses: 2, max_students: 50 };
}

async function viewTeste() {
  if (!session) return (location.hash = "#/entrar");
  if (!["professor", "admin"].includes(profile?.role)) {
    app.innerHTML = `<div class="panel"><h2>Página de teste</h2><p>Esta área é só para professor dono do curso e administração.</p></div>`;
    return;
  }
  app.innerHTML = `<div class="teste-banner"><strong>ÁREA DE TESTE</strong><span>Cursos aqui são rascunho ou marcados TESTE. Não aparecem na home, no catálogo nem na busca pública.</span></div><h1>Cursos de teste e rascunhos</h1><div id="teste-box"><p class="muted">Carregando…</p></div>`;
  let q = supabase.from("courses").select("*").order("updated_at", { ascending: false });
  if (profile.role !== "admin") q = q.eq("owner_id", session.user.id);
  const { data: courses, error } = await q;
  const box = document.getElementById("teste-box");
  if (error) { box.innerHTML = `<p class="error">${esc(error.message)}</p>`; return; }
  const lista = (courses || []).filter((c) => c.status !== "publicado" || ehCursoTeste(c));
  box.innerHTML = `
    <div class="actions"><a class="btn big" href="#/editor/novo">+ Criar curso de teste</a><a class="btn secondary big" href="#/professor">Voltar ao professor</a></div>
    ${lista.length ? `<div class="grid section">${lista.map((c) => `
      <article class="card produto">${imagemLink(`#/editor/${c.id}`, `<img class="produto-capa" src="${esc(c.cover_url || "assets/paginas/pagina-professores.svg")}" alt="Capa do curso ${esc(c.title)}" loading="lazy" />`, `Editar ${c.title}`, "Editar →")}
        <div class="produto-corpo"><span class="badge warn">${ehCursoTeste(c) ? "TESTE" : statusRotulo(c.status)}</span>
        <h3>${esc(c.title)}</h3><p class="card-desc">${esc(c.subtitle || c.description || "Sem descrição ainda.")}</p>
        <p class="produto-meta">${esc(c.category || "Sem programa")} · ${money(c.price_cents || 0)}</p>
        <div class="actions"><a class="btn" href="#/editor/${c.id}">Editar</a><a class="btn secondary" href="#/previa/${c.id}">Prévia do aluno</a></div></div></article>`).join("")}</div>`
      : `<div class="panel section"><h2>Nenhum rascunho ainda</h2><p>Crie o curso modelo marcado como TESTE: ele nasce invisível e só aparece aqui e no seu editor.</p></div>`}`;
}

async function carregarCursoEditor(id) {
  const { data: course, error } = await supabase.from("courses").select("*").eq("id", id).single();
  if (error) throw error;
  if (profile.role !== "admin" && course.owner_id !== session.user.id) throw new Error("Este curso é de outro professor.");
  const { data: modules } = await supabase.from("modules").select("*").eq("course_id", id).order("position");
  const mids = (modules || []).map((m) => m.id);
  const { data: lessons } = mids.length ? await supabase.from("lessons").select("*").in("module_id", mids).order("position") : { data: [] };
  const lids = (lessons || []).map((l) => l.id);
  const { data: questions } = lids.length ? await supabase.from("quiz_questions").select("*").in("lesson_id", lids).order("position") : { data: [] };
  return { course, modules: (modules || []).map((m) => ({ ...m, lessons: (lessons || []).filter((l) => l.module_id === m.id).map((l) => ({ ...l, questions: (questions || []).filter((qq) => qq.lesson_id === l.id) })) })) };
}

async function viewEditor(param) {
  if (!session) return (location.hash = "#/entrar");
  if (!["professor", "admin"].includes(profile?.role)) {
    app.innerHTML = `<div class="panel"><h2>Editor de cursos</h2><p>Sua conta é de aluno. Peça à administração para ativar o perfil de professor.</p></div>`;
    return;
  }
  app.innerHTML = `<h1>Editor de curso</h1><p class="muted">Carregando…</p>`;
  const plano = await planoProfessor();
  const { data: meus } = await supabase.from("courses").select("id,status").eq("owner_id", session.user.id);
  const ativos = (meus || []).filter((c) => c.status !== "arquivado").length;
  const publicados = (meus || []).filter((c) => c.status === "publicado").length;
  const limite = profile.role === "admin" ? -1 : (plano.max_courses ?? 2);
  let state;
  if (param && param !== "novo") {
    try {
      const loaded = await carregarCursoEditor(param);
      const carga = Number((loaded.course.description || "").match(/^Carga horária:\s*(\d+(?:[.,]\d+)?)h/m)?.[1]?.replace(",", ".") || 0);
      state = { ...loaded.course, carga, teste: ehCursoTeste(loaded.course), modules: loaded.modules.length ? loaded.modules : [{ title: "Capítulo 1", lessons: [] }] };
      state.description = (state.description || "").replace(/^Carga horária:.*\n?/m, "");
    } catch (e) { app.innerHTML = `<div class="panel"><h2>Não abriu</h2><p class="error">${esc(e.message)}</p><a class="btn" href="#/professor">Voltar</a></div>`; return; }
  } else {
    if (limite >= 0 && ativos >= limite) {
      app.innerHTML = `<div class="panel"><h2>Limite do plano atingido</h2><p>Seu plano ${esc(plano.name)} permite ${limite} curso(s) ativo(s) e você já tem ${ativos}. Arquive um curso ou veja os planos.</p><div class="actions"><a class="btn" href="#/planos">Ver planos</a><a class="btn secondary" href="#/professor">Meus cursos</a></div></div>`;
      return;
    }
    state = { id: null, title: "TESTE — Curso modelo", subtitle: "Curso de teste invisível para validar a plataforma.", description: "Descreva o que o aluno vai aprender, para quem é e o que ele conquista.", category: "Servidor Digital", cover_url: CAPAS_EDITOR[0][0], price_cents: 0, status: "rascunho", carga: 2, teste: true,
      modules: [{ title: "Capítulo 1 — Começando", lessons: [
        { title: "Aula 1 — Boas-vindas", kind: "texto", body: "Texto da aula de teste.", youtube_id: "", external_url: "", is_preview: true, questions: [] },
        { title: "Fixação do capítulo 1", kind: "questionario", body: "", youtube_id: "", external_url: "", is_preview: false, questions: [{ question: "Este curso de teste aparece na página principal?", options: ["Não, fica invisível", "Sim, para todos", "Só no domingo", "Não sei"], correct_index: 0 }] },
      ] }, { title: "Capítulo 2 — Prática", lessons: [{ title: "Aula 2 — Vídeo e material", kind: "video", body: "Resumo da aula.", youtube_id: "", external_url: "", is_preview: false, questions: [] }] }] };
  }
  const inicial = JSON.parse(JSON.stringify(state));

  function coletar() {
    const v = (id) => document.getElementById(id)?.value ?? "";
    state.title = v("ed-title").trim(); state.subtitle = v("ed-subtitle").trim(); state.description = v("ed-description").trim();
    state.category = v("ed-category"); state.cover_url = v("ed-cover-custom").trim() || v("ed-cover");
    state.carga = Number(v("ed-carga") || 0); state.price_cents = Math.round(Number(String(v("ed-price")).replace(",", ".") || 0) * 100);
    state.status = v("ed-status"); state.teste = document.getElementById("ed-teste")?.checked;
    state.modules = [...document.querySelectorAll("[data-modulo]")].map((modEl) => {
      const mi = Number(modEl.dataset.modulo);
      return { id: state.modules[mi]?.id, title: modEl.querySelector("[data-mod-title]").value.trim(),
        lessons: [...modEl.querySelectorAll("[data-aula]")].map((aulaEl) => {
          const li = Number(aulaEl.dataset.aula); const antiga = state.modules[mi]?.lessons[li] || {};
          return { id: antiga.id, title: aulaEl.querySelector("[data-lesson-title]").value.trim(), kind: aulaEl.querySelector("[data-lesson-kind]").value,
            body: aulaEl.querySelector("[data-lesson-body]").value, youtube_id: aulaEl.querySelector("[data-lesson-video]").value.trim(),
            external_url: aulaEl.querySelector("[data-lesson-material]").value.trim(), is_preview: aulaEl.querySelector("[data-lesson-preview]").checked,
            questions: [...aulaEl.querySelectorAll("[data-questao]")].map((qEl, qi) => ({ id: antiga.questions?.[qi]?.id,
              question: qEl.querySelector("[data-q-text]").value.trim(),
              options: [...qEl.querySelectorAll("[data-q-opt]")].map((o) => o.value.trim()),
              correct_index: Number(qEl.querySelector("[data-q-correct]:checked")?.value || 0) })) };
        }) };
    });
    return state;
  }

  function render(preview = false) {
    app.innerHTML = `
    <div class="editor-topo"><div><p class="eyebrow">Editor do professor</p><h1>${state.id ? "Editar curso" : "Novo curso"}</h1>
    <p class="muted">Plano ${esc(plano.name)}: ${limite < 0 ? "cursos ilimitados" : `${ativos}/${limite} curso(s) ativo(s)`} · ${plano.max_students < 0 ? "alunos ilimitados" : `até ${plano.max_students} alunos por curso`}. Rascunho é invisível na home, catálogo e busca.</p></div>
    <div class="actions"><a class="btn secondary" href="#/teste">Página /teste</a><a class="btn secondary" href="#/professor">Meus cursos</a></div></div>
    <form id="editor-form" class="editor-form">
      <section class="panel"><h2>1. Apresentação do curso</h2>
        <label>Título<input id="ed-title" required value="${esc(state.title)}" /></label>
        <label>Chamada curta (copy do card)<input id="ed-subtitle" maxlength="140" value="${esc(state.subtitle || "")}" /></label>
        <label>Descrição completa<textarea id="ed-description" rows="5">${esc(state.description || "")}</textarea></label>
        <div class="editor-grade">
          <label>Programa / área<select id="ed-category">${PROGRAMAS_EDITOR.map((p) => `<option ${p === state.category ? "selected" : ""}>${p}</option>`).join("")}</select></label>
          <label>Carga horária (h)<input id="ed-carga" type="number" min="0" step="0.5" value="${state.carga || ""}" /></label>
          <label>Preço (R$; 0 = gratuito)<input id="ed-price" inputmode="decimal" value="${((state.price_cents || 0) / 100).toFixed(2).replace(".", ",")}" /></label>
          <label>Visibilidade<select id="ed-status">
            <option value="rascunho" ${state.status === "rascunho" ? "selected" : ""}>Rascunho invisível</option>
            <option value="publicado" ${state.status === "publicado" ? "selected" : ""}>Publicado no catálogo</option>
            <option value="arquivado" ${state.status === "arquivado" ? "selected" : ""}>Arquivado</option></select></label>
        </div>
        <label>Capa<select id="ed-cover">${CAPAS_EDITOR.map(([url, nome]) => `<option value="${url}" ${url === state.cover_url ? "selected" : ""}>${nome}</option>`).join("")}</select></label>
        <label>Ou URL própria da capa<input id="ed-cover-custom" placeholder="https://…" value="${CAPAS_EDITOR.some(([u]) => u === state.cover_url) ? "" : esc(state.cover_url || "")}" /></label>
        <img class="editor-capa" src="${esc(state.cover_url || CAPAS_EDITOR[0][0])}" alt="Prévia da capa escolhida" />
        <label class="check-linha"><input id="ed-teste" type="checkbox" ${state.teste ? "checked" : ""} /> Curso de TESTE — nasce invisível, aparece só em /teste e não pode ser publicado enquanto estiver marcado</label>
      </section>
      <section class="panel"><h2>2. Capítulos, aulas e questionários</h2><div id="ed-modulos">
      ${state.modules.map((m, mi) => `<fieldset class="editor-modulo" data-modulo="${mi}"><legend>Capítulo ${mi + 1}</legend>
        <label>Título do capítulo<input data-mod-title value="${esc(m.title)}" /></label>
        ${m.lessons.map((l, li) => `<fieldset class="editor-aula" data-aula="${li}"><legend>Aula ${li + 1}</legend>
          <label>Título da aula<input data-lesson-title value="${esc(l.title)}" /></label>
          <div class="editor-grade"><label>Tipo<select data-lesson-kind>${[["texto", "Texto"], ["video", "Vídeo"], ["link", "Link/material"], ["apostila", "Apostila"], ["questionario", "Questionário/fixação"]].map(([v, n]) => `<option value="${v}" ${v === l.kind ? "selected" : ""}>${n}</option>`).join("")}</select></label>
          <label>Vídeo (ID ou URL do YouTube)<input data-lesson-video value="${esc(l.youtube_id || "")}" /></label>
          <label>Material (URL)<input data-lesson-material value="${esc(l.external_url || "")}" placeholder="https://…" /></label></div>
          <label>Texto da aula<textarea data-lesson-body rows="4">${esc(l.body || "")}</textarea></label>
          <label class="check-linha"><input data-lesson-preview type="checkbox" ${l.is_preview ? "checked" : ""} /> Aula de amostra gratuita</label>
          ${(l.questions || []).map((qq, qi) => `<fieldset class="editor-questao" data-questao="${qi}"><legend>Questão ${qi + 1}</legend>
            <label>Pergunta<input data-q-text value="${esc(qq.question)}" /></label>
            ${(qq.options?.length ? qq.options : ["", "", "", ""]).map((op, oi) => `<label class="editor-opcao"><input type="radio" name="q-${mi}-${li}-${qi}" data-q-correct value="${oi}" ${oi === qq.correct_index ? "checked" : ""} /> <span>${"ABCD"[oi]}</span><input data-q-opt value="${esc(op)}" placeholder="Alternativa ${"ABCD"[oi]}" /></label>`).join("")}
            <button class="btn secondary btn-sm" type="button" data-remove-questao="${mi}:${li}:${qi}">Remover questão</button></fieldset>`).join("")}
          <div class="actions"><button class="btn secondary btn-sm" type="button" data-add-questao="${mi}:${li}">+ Questão</button>
          <button class="btn secondary btn-sm" type="button" data-move-aula="${mi}:${li}:-1">↑ Aula</button><button class="btn secondary btn-sm" type="button" data-move-aula="${mi}:${li}:1">↓ Aula</button>
          <button class="btn secondary btn-sm" type="button" data-remove-aula="${mi}:${li}">Remover aula</button></div></fieldset>`).join("")}
        <div class="actions"><button class="btn secondary" type="button" data-add-aula="${mi}">+ Aula</button>
        <button class="btn secondary" type="button" data-move-modulo="${mi}:-1">↑ Capítulo</button><button class="btn secondary" type="button" data-move-modulo="${mi}:1">↓ Capítulo</button>
        <button class="btn secondary" type="button" data-remove-modulo="${mi}">Remover capítulo</button></div></fieldset>`).join("")}
      </div><button class="btn secondary" type="button" id="ed-add-modulo">+ Capítulo</button></section>
      <section class="panel editor-acoes"><h2>3. Salvar e conferir</h2><p id="ed-msg" role="status"></p>
        <div class="actions"><button class="btn big" type="submit" data-salvar="rascunho">Salvar rascunho invisível</button>
        <button class="btn secondary big" type="button" id="ed-preview">Pré-visualizar como aluno</button>
        <button class="btn big" type="submit" data-salvar="publicado">Salvar e publicar</button></div>
        <p class="muted">Publicar exige título, descrição, pelo menos 1 capítulo e 1 aula. Curso marcado TESTE nunca publica.</p></section>
    </form>
    ${preview ? `<section class="panel section" id="ed-previa"><span class="badge warn">PRÉVIA DO ALUNO — não publica nada</span>
      ${imagemLink("#/teste", `<img class="panel-img" src="${esc(state.cover_url || CAPAS_EDITOR[0][0])}" alt="Capa de ${esc(state.title)}" />`, "Voltar à página de teste", "Área de teste →")}
      <h2>${esc(state.title)}</h2><p><strong>${esc(state.subtitle || "")}</strong></p><p>${esc(state.description || "")}</p>
      <p><span class="badge">${esc(state.category)}</span> <span class="badge">${state.carga || 0}h</span> <span class="badge">${money(state.price_cents || 0)}</span> <span class="badge warn">${statusRotulo(state.status)}</span></p>
      ${state.modules.map((m, mi) => `<h3>${mi + 1}. ${esc(m.title)}</h3>${m.lessons.map((l) => `<div class="lesson-row"><span>${esc(l.title)} <small class="muted">(${esc(l.kind)})</small></span></div>${l.body ? `<p>${esc(l.body)}</p>` : ""}${(l.questions || []).map((qq) => `<fieldset class="quiz-q"><legend>${esc(qq.question)}</legend>${qq.options.map((op, oi) => `<label class="quiz-opt"><span class="quiz-letter">${"ABCD"[oi]}</span>${esc(op)}</label>`).join("")}</fieldset>`).join("")}`).join("")}`).join("")}
    </section>` : ""}`;
    bind();
  }

  function bind() {
    const rerender = () => { coletar(); render(false); };
    document.getElementById("ed-cover")?.addEventListener("change", rerender);
    document.getElementById("ed-add-modulo")?.addEventListener("click", () => { coletar(); state.modules.push({ title: `Capítulo ${state.modules.length + 1}`, lessons: [] }); render(); });
    document.querySelectorAll("[data-add-aula]").forEach((b) => b.onclick = () => { coletar(); state.modules[+b.dataset.addAula].lessons.push({ title: "Nova aula", kind: "texto", body: "", questions: [] }); render(); });
    document.querySelectorAll("[data-remove-aula]").forEach((b) => b.onclick = () => { coletar(); const [m, l] = b.dataset.removeAula.split(":").map(Number); state.modules[m].lessons.splice(l, 1); render(); });
    document.querySelectorAll("[data-remove-modulo]").forEach((b) => b.onclick = () => { coletar(); state.modules.splice(+b.dataset.removeModulo, 1); if (!state.modules.length) state.modules.push({ title: "Capítulo 1", lessons: [] }); render(); });
    document.querySelectorAll("[data-move-modulo]").forEach((b) => b.onclick = () => { coletar(); const [m, d] = b.dataset.moveModulo.split(":").map(Number); const n = m + d; if (n < 0 || n >= state.modules.length) return; [state.modules[m], state.modules[n]] = [state.modules[n], state.modules[m]]; render(); });
    document.querySelectorAll("[data-move-aula]").forEach((b) => b.onclick = () => { coletar(); const [m, l, d] = b.dataset.moveAula.split(":").map(Number); const n = l + d; if (n < 0 || n >= state.modules[m].lessons.length) return; [state.modules[m].lessons[l], state.modules[m].lessons[n]] = [state.modules[m].lessons[n], state.modules[m].lessons[l]]; render(); });
    document.querySelectorAll("[data-add-questao]").forEach((b) => b.onclick = () => { coletar(); const [m, l] = b.dataset.addQuestao.split(":").map(Number); state.modules[m].lessons[l].kind = "questionario"; state.modules[m].lessons[l].questions.push({ question: "", options: ["", "", "", ""], correct_index: 0 }); render(); });
    document.querySelectorAll("[data-remove-questao]").forEach((b) => b.onclick = () => { coletar(); const [m, l, qq] = b.dataset.removeQuestao.split(":").map(Number); state.modules[m].lessons[l].questions.splice(qq, 1); render(); });
    document.getElementById("ed-preview")?.addEventListener("click", () => { coletar(); render(true); document.getElementById("ed-previa")?.scrollIntoView({ behavior: "smooth" }); });
    document.getElementById("editor-form")?.addEventListener("submit", async (e) => {
      e.preventDefault(); coletar();
      const destino = e.submitter?.dataset.salvar || state.status;
      const msg = document.getElementById("ed-msg");
      const erro = validarEditor(state, destino, { limite, publicados, eraPublicado: inicial.status === "publicado" });
      if (erro) { msg.innerHTML = `<span class="error">${esc(erro)}</span>`; return; }
      state.status = destino;
      msg.textContent = "Salvando…";
      try {
        const salvo = await salvarCursoEditor(state, inicial);
        toast(salvo.status === "publicado" ? "Curso publicado." : "Rascunho salvo e invisível.");
        location.hash = salvo.status === "publicado" ? `#/curso/${salvo.slug}` : "#/teste";
      } catch (err) { msg.innerHTML = `<span class="error">Não salvou: ${esc(err.message || err)}</span>`; }
    });
  }
  render(false);
}

function validarEditor(s, destino, planoInfo) {
  if (!s.title) return "Dê um título ao curso.";
  if (!s.modules.length || !s.modules.some((m) => m.lessons.length)) return "Inclua pelo menos 1 capítulo com 1 aula.";
  if (s.modules.some((m) => !m.title || m.lessons.some((l) => !l.title))) return "Todo capítulo e toda aula precisam de título.";
  for (const m of s.modules) for (const l of m.lessons) for (const qq of l.questions || []) {
    if (!qq.question || qq.options.filter(Boolean).length < 2 || !qq.options[qq.correct_index]) return "Cada questão precisa de pergunta, alternativas e gabarito marcado numa alternativa preenchida.";
  }
  if (destino === "publicado") {
    if (s.teste) return "Curso marcado TESTE não publica. Desmarque o teste quando for o curso de verdade.";
    if (!s.description || !s.subtitle) return "Para publicar, complete chamada curta e descrição.";
    if (planoInfo.limite >= 0 && !planoInfo.eraPublicado && planoInfo.publicados >= planoInfo.limite) return "Limite de cursos publicados do seu plano atingido.";
  }
  return "";
}

async function salvarCursoEditor(s, inicial) {
  if (s.teste && !/^teste\b/i.test(s.title)) s.title = `TESTE — ${s.title}`;
  const slugBase = slugify(s.title);
  const payload = { owner_id: session.user.id, title: s.title, subtitle: s.subtitle, category: s.category, cover_url: s.cover_url,
    price_cents: s.price_cents, status: s.teste ? "rascunho" : s.status, updated_at: new Date().toISOString(),
    description: `${s.carga ? `Carga horária: ${s.carga}h\n` : ""}${s.description}` };
  let course;
  if (s.id) {
    const { data, error } = await supabase.from("courses").update(payload).eq("id", s.id).select().single();
    if (error) throw error; course = data;
  } else {
    let slug = slugBase;
    for (let tent = 0; tent < 5; tent++) {
      const { data, error } = await supabase.from("courses").insert({ ...payload, slug }).select().single();
      if (!error) { course = data; break; }
      if (!/duplicate|unique/i.test(error.message)) throw error;
      slug = `${slugBase}-${Math.random().toString(36).slice(2, 6)}`;
    }
    if (!course) throw new Error("Não consegui gerar um endereço único para o curso.");
  }
  const modIdsMantidos = [], lessonIdsMantidos = [], questionIdsMantidos = [];
  for (const [mi, m] of s.modules.entries()) {
    let mod = m.id ? (await supabase.from("modules").update({ title: m.title, position: mi }).eq("id", m.id).select().single()).data
      : (await supabase.from("modules").insert({ course_id: course.id, title: m.title, position: mi }).select().single()).data;
    if (!mod) throw new Error(`Falha ao salvar o capítulo ${mi + 1}.`);
    modIdsMantidos.push(mod.id);
    for (const [li, l] of m.lessons.entries()) {
      const yt = String(l.youtube_id || "").match(/(?:v=|youtu\.be\/|embed\/)([\w-]{6,})/)?.[1] || l.youtube_id || "";
      const lp = { module_id: mod.id, title: l.title, kind: l.kind, body: l.body || "", youtube_id: yt, external_url: l.external_url || "", is_preview: Boolean(l.is_preview), position: li };
      let lesson = l.id ? (await supabase.from("lessons").update(lp).eq("id", l.id).select().single()).data
        : (await supabase.from("lessons").insert(lp).select().single()).data;
      if (!lesson) throw new Error(`Falha ao salvar a aula ${li + 1}.`);
      lessonIdsMantidos.push(lesson.id);
      for (const [qi, qq] of (l.questions || []).entries()) {
        const qp = { lesson_id: lesson.id, question: qq.question, options: qq.options, correct_index: qq.correct_index, position: qi };
        let questao = qq.id ? (await supabase.from("quiz_questions").update(qp).eq("id", qq.id).select().single()).data
          : (await supabase.from("quiz_questions").insert(qp).select().single()).data;
        if (!questao) throw new Error("Falha ao salvar uma questão.");
        questionIdsMantidos.push(questao.id);
      }
    }
  }
  const idsAntigos = (arr, fn) => (arr || []).flatMap(fn).filter(Boolean);
  const qAntigas = idsAntigos(inicial.modules, (m) => (m.lessons || []).flatMap((l) => (l.questions || []).map((qq) => qq.id)));
  const lAntigas = idsAntigos(inicial.modules, (m) => (m.lessons || []).map((l) => l.id));
  const mAntigos = idsAntigos(inicial.modules, (m) => [m.id]);
  const apagar = async (tabela, antigos, mantidos) => { const fora = antigos.filter((id) => !mantidos.includes(id)); if (fora.length) await supabase.from(tabela).delete().in("id", fora); };
  await apagar("quiz_questions", qAntigas, questionIdsMantidos);
  await apagar("lessons", lAntigas, lessonIdsMantidos);
  await apagar("modules", mAntigos, modIdsMantidos);
  return course;
}

async function viewPrevia(id) {
  if (!session) return (location.hash = "#/entrar");
  if (!["professor", "admin"].includes(profile?.role)) { app.innerHTML = `<div class="panel"><h2>Prévia</h2><p>Só o professor dono e a administração veem a prévia de rascunho.</p></div>`; return; }
  try {
    const { course, modules } = await carregarCursoEditor(id);
    app.innerHTML = `<div class="teste-banner"><strong>PRÉVIA DO ALUNO</strong><span>${statusRotulo(course.status)} — isto não publica nem matricula ninguém.</span></div>
    ${imagemLink(`#/editor/${course.id}`, `<img class="panel-img" src="${esc(course.cover_url || "assets/paginas/pagina-professores.svg")}" alt="Capa de ${esc(course.title)}" />`, "Voltar ao editor", "Editar →")}
    <h1>${esc(course.title)}</h1><p><strong>${esc(course.subtitle || "")}</strong></p><p>${esc(course.description || "")}</p>
    <p><span class="badge">${esc(course.category || "")}</span> <span class="badge">${money(course.price_cents || 0)}</span></p>
    ${modules.map((m, mi) => `<h2>${mi + 1}. ${esc(m.title)}</h2>${m.lessons.map((l) => `<div class="lesson-row"><span>${esc(l.title)} <small class="muted">(${esc(l.kind)})</small></span></div>${l.body ? `<p>${esc(l.body)}</p>` : ""}${(l.questions || []).map((qq) => `<fieldset class="quiz-q"><legend>${esc(qq.question)}</legend>${(qq.options || []).map((op, oi) => `<label class="quiz-opt"><span class="quiz-letter">${"ABCD"[oi]}</span>${esc(op)}</label>`).join("")}</fieldset>`).join("")}`).join("")}`).join("")}
    <div class="actions"><a class="btn" href="#/editor/${course.id}">Voltar ao editor</a><a class="btn secondary" href="#/teste">Página /teste</a></div>`;
  } catch (e) { app.innerHTML = `<div class="panel"><h2>Prévia indisponível</h2><p class="error">${esc(e.message)}</p></div>`; }
}


// ---------- Roteador ----------
function route() {
  const hash = location.hash || "#/";
  const [, page, param, sub, subParam] = hash.split("/");
  window.scrollTo(0, 0);
  if (!configured && page !== undefined && !["", "entrar", "cadastro"].includes(page || "")) {
    // Sem Supabase configurado, o catálogo mostra o aviso de configuração.
  }
  switch (page) {
    case "curso": return viewCourse(param);
    case "curso-em-breve": return viewCursoEmBreve(param);
    case "modelo-aluno": return viewModeloAluno(param);
    case "sala": return configured ? viewClassroom(param, sub === "aula" ? subParam : null) : viewCatalog();
    case "certificado": return configured ? viewCertificate(param) : viewCatalog();
    case "cursos": return configured ? viewCourses() : viewCatalog();
    case "trilhas": return configured ? viewTracks() : viewCatalog();
    case "programa": return viewPrograma(param);
    case "trilha": return viewTrack(param);
    case "entrar": return configured ? viewLogin() : viewCatalog();
    case "nova-senha": return configured ? viewNewPassword() : viewCatalog();
    case "cadastro": return configured ? viewSignup() : viewCatalog();
    case "planos": return configured ? viewPlans() : viewCatalog();
    case "minha-area": return viewMyArea();
    case "professor": return viewTeacher();
    case "editor": return viewEditor(param);
    case "teste": return viewTeste();
    case "previa": return viewPrevia(param);
    case "instituicao": return viewInstitution();
    case "admin": return viewAdmin();
    case "suporte": return viewSuporte(param, sub);
    case "verificar": return configured ? viewVerify() : viewCatalog();
    default: return viewCatalog();
  }
}

async function init() {
  // ava69: retorno do Google (?retorno=google + tokens no fragmento).
  // O cliente Supabase lê os tokens sozinho (detectSessionInUrl padrão);
  // aqui só tratamos destino e erro, sem tocar nos tokens.
  const retornoGoogle = new URLSearchParams(location.search).get("retorno") === "google";
  const erroRetorno = new URLSearchParams(location.hash.replace(/^#/, "")).get("error_description");
  if (configured) {
    const { data } = await supabase.auth.getSession();
    session = data.session;
    await loadProfile();
    if (session) document.dispatchEvent(new Event("pwa:logado"));
    supabase.auth.onAuthStateChange(async (_event, newSession) => {
      session = newSession;
      await loadProfile();
      if (session && _event === "SIGNED_IN") document.dispatchEvent(new Event("pwa:logado"));
      renderNav();
      if (_event === "PASSWORD_RECOVERY") { location.hash = "#/nova-senha"; return; }
      if (retornoGoogle && session && _event === "SIGNED_IN") {
        history.replaceState(null, "", location.pathname + "#/minha-area");
      }
      route();
    });
  }
  renderNav();
  if (retornoGoogle && session) {
    history.replaceState(null, "", location.pathname + "#/minha-area");
  }
  route();
  if (retornoGoogle && !session) {
    // Erro ou cancelamento no retorno: mostra na tela de Entrar em vez de
    // voltar em silêncio. Sem sessão após o retorno, rota é Entrar.
    location.hash = "#/entrar";
    setTimeout(() => {
      const msg = document.getElementById("form-msg");
      if (msg) msg.innerHTML = `<span class="error">O Google não concluiu a entrada${erroRetorno ? `: ${esc(erroRetorno)}` : ""}. Tente de novo ou entre com e-mail e senha abaixo.</span>`;
    }, 300);
  }
}

document.addEventListener("click", (e) => {
  // ava64: toque no corpo do card (fora de link/botão) aciona o botão do card.
  const card = e.target.closest?.("[data-card-clicavel]");
  if (card && !e.target.closest("a, button, input, select, textarea, label")) {
    card.querySelector("a.btn")?.click();
    return;
  }
  const a = e.target.closest?.("[data-rolar-para]");
  if (!a) return;
  const alvo = document.getElementById(a.dataset.rolarPara);
  if (!alvo) return;
  // Link para a própria rota (#/admin dentro do Admin) não dispara hashchange:
  // sem este preventDefault + rolagem manual, o toque não faz nada.
  e.preventDefault();
  const y = alvo.getBoundingClientRect().top + window.scrollY - 84;
  window.scrollTo({ top: Math.max(0, y), behavior: "smooth" });
  // Se a rolagem suave for interrompida no aparelho, garante a chegada.
  setTimeout(() => {
    if (Math.abs(window.scrollY - Math.max(0, y)) > 240) window.scrollTo(0, Math.max(0, y));
  }, 650);
});
window.addEventListener("hashchange", route);
init();

/* ---------- PWA: botão de instalação + convite (banner) ---------- */
(function () {
  let deferredPrompt = null;
  const wrap = () => document.getElementById("install-wrap");
  const banner = () => document.getElementById("install-banner");
  const standalone = window.matchMedia("(display-mode: standalone)").matches || window.navigator.standalone === true;
  const isIOS = /iphone|ipad|ipod/i.test(navigator.userAgent);
  const CHAVE_DISPENSA = "pwa-banner-dispensado-em";
  const COOLDOWN_MS = 14 * 24 * 60 * 60 * 1000; // 14 dias
  let bannerMostrado = false;

  function dispensadoRecentemente() {
    try {
      const t = Number(localStorage.getItem(CHAVE_DISPENSA) || 0);
      return t > 0 && (Date.now() - t) < COOLDOWN_MS;
    } catch (e) { return false; }
  }
  function registrarDispensa() {
    try { localStorage.setItem(CHAVE_DISPENSA, String(Date.now())); } catch (e) {}
  }
  function podeMostrar() {
    return !standalone && !bannerMostrado && !dispensadoRecentemente();
  }
  function mostrarBanner() {
    if (!podeMostrar() || !banner()) return;
    if (!deferredPrompt) {
      // Sem prompt nativo (ex.: iPhone ou navegador que ainda não liberou a instalação):
      // o convite vira instrução, sem botão que não funcionaria
      const sub = document.getElementById("install-banner-sub");
      if (sub) sub.textContent = isIOS
        ? "Toque em Compartilhar e depois em Adicionar à Tela de Início."
        : "Toque no menu do navegador (⋮) e escolha Instalar aplicativo.";
      const b = document.getElementById("btn-banner-instalar");
      if (b) b.hidden = true;
    }
    banner().hidden = false;
    bannerMostrado = true;
  }
  function esconderBanner() { if (banner()) banner().hidden = true; }

  window.addEventListener("beforeinstallprompt", (e) => {
    e.preventDefault();
    deferredPrompt = e;
    if (!standalone && wrap()) wrap().hidden = false;
    // Momento oportuno: se a pessoa já está logada, convida logo; senão, aguarda engajamento
    if (window.__pwaLogado) setTimeout(mostrarBanner, 1500);
  });
  document.addEventListener("click", async (e) => {
    if (!e.target) return;
    if ((e.target.id === "btn-instalar" || e.target.id === "btn-banner-instalar") && deferredPrompt) {
      deferredPrompt.prompt();
      const choice = await deferredPrompt.userChoice.catch(() => null);
      if (choice && choice.outcome === "accepted") {
        if (wrap()) wrap().hidden = true;
        esconderBanner();
      } else {
        registrarDispensa();
        esconderBanner();
      }
      deferredPrompt = null;
    }
    if (e.target.id === "btn-banner-depois") {
      registrarDispensa();
      esconderBanner();
    }
  });
  window.addEventListener("appinstalled", () => { if (wrap()) wrap().hidden = true; esconderBanner(); });
  if (isIOS && !standalone) {
    const hint = document.getElementById("ios-hint");
    if (hint) hint.hidden = false;
  }
  // Convite após login (momento de maior engajamento)
  document.addEventListener("pwa:logado", () => {
    window.__pwaLogado = true;
    setTimeout(mostrarBanner, 1500);
  });
  // Sem login: convite após 25s de navegação (evita interromper a chegada)
  setTimeout(mostrarBanner, 25000);
})();

/* ---------- PWA: aviso de conexão ---------- */
(function () {
  function avisar() {
    const t = document.getElementById("toast");
    if (!t) return;
    if (!navigator.onLine) {
      t.textContent = "Você está sem conexão. Alguns conteúdos podem não carregar.";
      t.hidden = false;
    } else {
      t.hidden = true;
    }
  }
  window.addEventListener("offline", avisar);
  window.addEventListener("online", avisar);
  document.addEventListener("DOMContentLoaded", avisar);
})();

document.getElementById("menu-btn")?.addEventListener("click", (e) => {
  const nav = document.getElementById("topnav");
  const aberto = nav.classList.toggle("aberto");
  e.currentTarget.setAttribute("aria-expanded", String(aberto));
});
document.getElementById("topnav")?.addEventListener("click", () => {
  document.getElementById("topnav").classList.remove("aberto");
});

document.getElementById("busca-form")?.addEventListener("submit", (e) => {
  e.preventDefault();
  const q = document.getElementById("busca-input").value.trim();
  location.hash = "#/cursos";
  const aplicar = () => {
    const campo = document.getElementById("filtro-busca");
    if (!campo) return false;
    campo.value = q;
    campo.dispatchEvent(new Event("input", { bubbles: true }));
    return true;
  };
  if (!aplicar()) setTimeout(aplicar, 600);
});

// Ajuda guiada (respostas prontas, custo zero)
(() => {
  const FAQ = [
    { q: "Como me matriculo num curso?", chaves: ["matricula", "matricular", "inscrev", "entrar no curso"], r: "Crie sua conta gratuita, abra o curso em Cursos e toque em matricular. Depois é só entrar na sala de aula." },
    { q: "Como recebo meu certificado?", chaves: ["certificado", "diploma"], r: "Conclua todas as aulas e seja aprovado nos questionários (nota mínima 6,0). O certificado é emitido na sua área, com código de verificação pública." },
    { q: "Esqueci minha senha", chaves: ["senha", "esqueci", "login", "entrar"], r: "Na tela Entrar, use a opção de recuperar senha: enviamos um link para o seu e-mail cadastrado." },
    { q: "Qual a nota mínima?", chaves: ["nota", "aprovado", "questionario", "prova"], r: "A nota mínima é 6,0 em cada questionário de módulo. Você pode refazer quantas vezes precisar; vale a melhor nota." },
    { q: "Os cursos são gratuitos?", chaves: ["preco", "custa", "pagar", "gratuito", "valor"], r: "Criar conta e ser aluno é gratuito. Os cursos introdutórios de cada programa são gratuitos; os demais terão o preço informado antes da matrícula." },
    { q: "Falar no grupo de WhatsApp", chaves: ["whatsapp", "humano", "pessoa", "contato"], r: "Você pode tirar dúvidas no nosso grupo: https://chat.whatsapp.com/ERfHXhXGCxf4CIc0GBK4IN" },
  ];
  const janela = document.getElementById("ajuda-janela");
  const botao = document.getElementById("ajuda-botao");
  const corpo = document.getElementById("ajuda-corpo");
  const opcoes = document.getElementById("ajuda-opcoes");
  if (!janela || !botao) return;
  botao.addEventListener("click", () => { janela.hidden = !janela.hidden; });
  function balao(texto, eu) {
    const p = document.createElement("p");
    p.className = "ajuda-balao" + (eu ? " eu" : "");
    p.textContent = texto;
    corpo.appendChild(p);
    corpo.scrollTop = corpo.scrollHeight;
  }
  FAQ.forEach((item) => {
    const b = document.createElement("button");
    b.type = "button"; b.textContent = item.q;
    b.addEventListener("click", () => { balao(item.q, true); balao(item.r); });
    opcoes.appendChild(b);
  });
  document.getElementById("ajuda-form")?.addEventListener("submit", (e) => {
    e.preventDefault();
    const input = document.getElementById("ajuda-input");
    const texto = input.value.trim();
    if (!texto) return;
    balao(texto, true); input.value = "";
    const norm = texto.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "");
    const achou = FAQ.find((item) => item.chaves.some((c) => norm.includes(c)));
    balao(achou ? achou.r : "Ainda não tenho essa resposta cadastrada. Toque numa opção acima ou fale no grupo de WhatsApp: https://chat.whatsapp.com/ERfHXhXGCxf4CIc0GBK4IN");
  });
})();
