import { createClient } from "https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2/+esm";
import { SUPABASE_URL, SUPABASE_ANON_KEY, PLATFORM_NAME, PLATFORM_TAGLINE } from "./config.js";

const app = document.getElementById("app");
const topnav = document.getElementById("topnav");
const configured = Boolean(SUPABASE_URL && SUPABASE_ANON_KEY);
const supabase = configured ? createClient(SUPABASE_URL, SUPABASE_ANON_KEY) : null;

let session = null;
let profile = null;

document.getElementById("platform-name").textContent = PLATFORM_NAME;
document.getElementById("platform-tagline").textContent = PLATFORM_TAGLINE;
document.getElementById("footer-name").textContent = PLATFORM_NAME;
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
      <a href="#/">Cursos</a>
      <a href="#/planos">Para professores</a>
      <a href="#/entrar">Entrar</a>
      <a class="btn" href="#/cadastro">Criar conta</a>`;
    return;
  }
  const role = profile?.role || "aluno";
  topnav.innerHTML = `
    <a href="#/">Cursos</a>
    <a href="#/minha-area">Minha área</a>
    ${role === "professor" || role === "admin" ? '<a href="#/professor">Professor</a>' : ""}
    ${role === "admin" ? '<a href="#/admin">Admin</a>' : ""}
    <a href="#" id="nav-logout">Sair</a>`;
  document.getElementById("nav-logout").addEventListener("click", async (e) => {
    e.preventDefault();
    await supabase.auth.signOut();
    location.hash = "#/";
  });
}

async function loadProfile() {
  profile = null;
  if (!session) return;
  const { data } = await supabase.from("profiles").select("*").eq("id", session.user.id).single();
  profile = data;
}

// ---------- Catálogo ----------
async function viewCatalog() {
  app.innerHTML = `
    <section class="hero">
      <h1>Cursos e capacitações</h1>
      <p>Aprenda com cursos on-line, aulas em vídeo, apostilas, questionários e certificado de conclusão.</p>
    </section>
    <div id="catalog"><p class="muted">Carregando cursos…</p></div>`;

  if (!configured) {
    document.getElementById("catalog").innerHTML = `
      <div class="notice"><strong>Configuração pendente.</strong>
      O site já está publicado, mas ainda falta conectar o Supabase em <code>assets/config.js</code> (veja <code>docs/SETUP.md</code>).</div>`;
    return;
  }

  const { data: courses, error } = await supabase
    .from("courses")
    .select("id, slug, title, subtitle, category, price_cents, featured, owner:profiles!courses_owner_id_fkey(full_name, school)")
    .eq("status", "publicado")
    .order("featured", { ascending: false })
    .order("created_at", { ascending: false });

  const box = document.getElementById("catalog");
  if (error) {
    box.innerHTML = `<p class="error">Não foi possível carregar os cursos: ${esc(error.message)}</p>`;
    return;
  }
  if (!courses.length) {
    box.innerHTML = `<p class="muted">Nenhum curso publicado ainda. Volte em breve.</p>`;
    return;
  }
  box.innerHTML = `<div class="grid">${courses
    .map(
      (c) => `
      <article class="card">
        <span class="badge">${esc(c.category || "Curso")}</span>
        <h3>${esc(c.title)}</h3>
        <p class="meta">${esc(c.subtitle || "")}</p>
        <p class="meta">com ${esc(c.owner?.school || c.owner?.full_name || "professor")}</p>
        <div class="spacer"></div>
        <p class="price">${money(c.price_cents)}</p>
        <a class="btn" href="#/curso/${esc(c.slug)}">Ver curso</a>
      </article>`
    )
    .join("")}</div>`;
}

// ---------- Página do curso ----------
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

  const cta = !session
    ? `<a class="btn" href="#/cadastro">Criar conta para se matricular</a>`
    : enrollment?.status === "ativa"
      ? `<span class="badge ok">Você está matriculado</span>`
      : enrollment?.status === "pendente"
        ? `<span class="badge warn">Matrícula aguardando confirmação do pagamento</span>`
        : `<button class="btn" id="btn-enroll">${course.price_cents === 0 ? "Matricular-se gratuitamente" : "Matricular-se"}</button>`;

  app.innerHTML = `
    <p><a href="#/">← Catálogo</a></p>
    <h1>${esc(course.title)}</h1>
    <p class="muted">${esc(course.subtitle || "")}</p>
    <p><span class="badge">${esc(course.category || "Curso")}</span>
       <span class="badge">${money(course.price_cents)}</span></p>
    <p>${esc(course.description || "")}</p>
    <p class="muted">Professor: ${esc(course.owner?.school || course.owner?.full_name || "")}</p>
    <div style="margin:18px 0">${cta}</div>
    <h2>Conteúdo do curso</h2>
    ${(modules || [])
      .map(
        (m) => `
      <div class="module">
        <h4>${esc(m.title)}</h4>
        ${(lessonsByModule.get(m.id) || [])
          .map(
            (l) => `<div class="lesson-row"><span>${esc(l.title)}</span>${
              l.is_preview ? '<span class="badge ok">Prévia</span>' : `<span class="badge">${esc(l.kind)}</span>`
            }</div>`
          )
          .join("") || '<p class="muted">Aulas em preparação.</p>'}
      </div>`
      )
      .join("") || '<p class="muted">Conteúdo em preparação.</p>'}
    <h2>Tem interesse?</h2>
    <form id="lead-form" class="panel" style="margin:12px 0">
      <label for="lead-name">Nome</label><input id="lead-name" required />
      <label for="lead-email">E-mail</label><input id="lead-email" type="email" required />
      <label for="lead-phone">WhatsApp (opcional)</label><input id="lead-phone" />
      <label for="lead-msg">Mensagem (opcional)</label><textarea id="lead-msg" rows="3"></textarea>
      <button class="btn" type="submit">Quero ser avisado</button>
    </form>`;

  document.getElementById("btn-enroll")?.addEventListener("click", async (e) => {
    e.target.disabled = true;
    const free = course.price_cents === 0;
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
  });

  document.getElementById("lead-form").addEventListener("submit", async (e) => {
    e.preventDefault();
    const { error: err } = await supabase.from("leads").insert({
      course_id: course.id,
      name: document.getElementById("lead-name").value.trim(),
      email: document.getElementById("lead-email").value.trim(),
      phone: document.getElementById("lead-phone").value.trim(),
      message: document.getElementById("lead-msg").value.trim(),
    });
    toast(err ? `Erro: ${err.message}` : "Interesse registrado. Avisaremos você!");
    if (!err) e.target.reset();
  });
}

// ---------- Autenticação ----------
function viewLogin() {
  app.innerHTML = `
    <form class="panel" id="login-form">
      <h2>Entrar</h2>
      <label for="email">E-mail</label><input id="email" type="email" required autocomplete="email" />
      <label for="password">Senha</label><input id="password" type="password" required autocomplete="current-password" />
      <button class="btn" type="submit">Entrar</button>
      <p class="muted">Ainda não tem conta? <a href="#/cadastro">Criar conta</a></p>
      <p><a href="#" id="forgot">Esqueci minha senha</a></p>
      <p id="form-msg"></p>
    </form>`;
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

function viewSignup() {
  app.innerHTML = `
    <form class="panel" id="signup-form">
      <h2>Criar conta</h2>
      <label for="name">Nome completo</label><input id="name" required autocomplete="name" />
      <label for="email">E-mail</label><input id="email" type="email" required autocomplete="email" />
      <label for="password">Senha (mínimo 8 caracteres)</label>
      <input id="password" type="password" required minlength="8" autocomplete="new-password" />
      <label for="role">Quero entrar como</label>
      <select id="role">
        <option value="aluno">Aluno — quero fazer cursos</option>
        <option value="professor">Professor — quero criar e vender cursos</option>
      </select>
      <button class="btn" type="submit">Criar conta</button>
      <p class="muted">Ao criar a conta, você concorda com o uso dos seus dados para operar a plataforma (LGPD). Você pode pedir a exclusão da conta a qualquer momento.</p>
      <p id="form-msg"></p>
    </form>`;
  document.getElementById("signup-form").addEventListener("submit", async (e) => {
    e.preventDefault();
    const { error } = await supabase.auth.signUp({
      email: document.getElementById("email").value.trim(),
      password: document.getElementById("password").value,
      options: {
        data: {
          full_name: document.getElementById("name").value.trim(),
          role: document.getElementById("role").value,
        },
      },
    });
    document.getElementById("form-msg").innerHTML = error
      ? `<span class="error">${esc(error.message)}</span>`
      : `<span class="success">Conta criada! Se pedirmos confirmação, verifique seu e-mail e depois entre.</span>`;
  });
}

// ---------- Planos ----------
async function viewPlans() {
  app.innerHTML = `<section class="hero"><h1>Planos para professores</h1>
    <p>Crie sua escola on-line, publique cursos e acompanhe seus alunos. Comece grátis.</p></section>
    <div id="plans"><p class="muted">Carregando planos…</p></div>`;
  const { data: plans, error } = await supabase.from("plans").select("*").eq("active", true).order("sort");
  const box = document.getElementById("plans");
  if (error) return (box.innerHTML = `<p class="error">${esc(error.message)}</p>`);
  box.innerHTML = `<div class="grid">${(plans || [])
    .map(
      (p) => `
      <article class="card">
        ${p.highlight ? '<span class="badge ok">Mais escolhido</span>' : ""}
        <h3>${esc(p.name)}</h3>
        <p class="price">${p.price_cents === 0 && p.audience === "b2b" ? "Sob consulta" : money(p.price_cents) + esc(p.period_label)}</p>
        <ul>${(p.features || []).map((f) => `<li>${esc(f)}</li>`).join("")}</ul>
        <div class="spacer"></div>
        <a class="btn ${p.highlight ? "" : "secondary"}" href="#/cadastro">Começar</a>
      </article>`
    )
    .join("")}</div>`;
}

// ---------- Minha área (aluno) ----------
async function viewMyArea() {
  if (!session) return (location.hash = "#/entrar");
  app.innerHTML = `<h1>Minha área</h1><p class="muted">Olá, ${esc(profile?.full_name || "")}.</p><div id="my"><p class="muted">Carregando…</p></div>`;
  const [{ data: enrollments }, { data: certs }] = await Promise.all([
    supabase.from("enrollments").select("*, course:courses(title, slug)").eq("user_id", session.user.id).order("created_at", { ascending: false }),
    supabase.from("certificates").select("*, course:courses(title)").eq("user_id", session.user.id),
  ]);
  const box = document.getElementById("my");
  box.innerHTML = `
    <h2>Meus cursos</h2>
    ${enrollments?.length
      ? enrollments.map((e) => `<div class="lesson-row"><span>${esc(e.course?.title || "Curso")}</span><span class="badge ${e.status === "ativa" ? "ok" : "warn"}">${esc(e.status)}</span></div>`).join("")
      : '<p class="muted">Você ainda não está matriculado em nenhum curso. <a href="#/">Ver catálogo</a></p>'}
    <h2>Meus certificados</h2>
    ${certs?.length
      ? certs.map((c) => `<div class="lesson-row"><span>${esc(c.course?.title || "")}</span><span class="badge">Código ${esc(c.code)}</span></div>`).join("")
      : '<p class="muted">Nenhum certificado ainda. Conclua um curso para emitir o seu.</p>'}
    <p class="muted">A sala de aula completa (vídeos, questionários e progresso) chega na etapa 2.1.</p>`;
}

// ---------- Professor ----------
async function viewTeacher() {
  if (!session) return (location.hash = "#/entrar");
  if (!["professor", "admin"].includes(profile?.role)) {
    app.innerHTML = `<div class="panel"><h2>Área do professor</h2><p>Sua conta é de aluno. Para criar cursos, fale com a administração para ativar o perfil de professor.</p></div>`;
    return;
  }
  app.innerHTML = `<h1>Área do professor</h1><div id="t"><p class="muted">Carregando…</p></div>`;
  const [{ data: courses }, { data: subs }] = await Promise.all([
    supabase.from("courses").select("*").eq("owner_id", session.user.id).order("created_at", { ascending: false }),
    supabase.from("subscriptions").select("*, plan:plans(name)").eq("user_id", session.user.id).order("created_at", { ascending: false }),
  ]);
  const box = document.getElementById("t");
  box.innerHTML = `
    <p><span class="badge">Plano: ${esc(subs?.[0]?.plan?.name || "Professor Gratuito")}</span>
       <span class="badge">${esc(subs?.[0]?.status || "gratuito")}</span></p>
    <h2>Meus cursos</h2>
    ${courses?.length
      ? courses.map((c) => `<div class="lesson-row"><span>${esc(c.title)}</span><span class="badge ${c.status === "publicado" ? "ok" : "warn"}">${esc(c.status)}</span></div>`).join("")
      : '<p class="muted">Nenhum curso ainda.</p>'}
    <p class="muted">O editor completo de cursos, módulos, aulas e questionários chega na etapa 2.1. Por enquanto, os cursos são criados pela administração.</p>`;
}

// ---------- Admin ----------
async function viewAdmin() {
  if (!session) return (location.hash = "#/entrar");
  if (profile?.role !== "admin") {
    app.innerHTML = `<div class="panel"><h2>Administração</h2><p>Acesso restrito ao administrador da plataforma.</p></div>`;
    return;
  }
  app.innerHTML = `<h1>Administração</h1><div id="a"><p class="muted">Carregando…</p></div>`;
  const counts = {};
  for (const table of ["profiles", "courses", "enrollments", "leads", "payments"]) {
    const { count } = await supabase.from(table).select("*", { count: "exact", head: true });
    counts[table] = count ?? 0;
  }
  const { data: pending } = await supabase
    .from("enrollments")
    .select("id, created_at, course:courses(title), student:profiles!enrollments_user_id_fkey(full_name)")
    .eq("status", "pendente")
    .order("created_at");
  const box = document.getElementById("a");
  box.innerHTML = `
    <div class="grid">
      <article class="card"><h3>${counts.profiles}</h3><p class="meta">usuários</p></article>
      <article class="card"><h3>${counts.courses}</h3><p class="meta">cursos</p></article>
      <article class="card"><h3>${counts.enrollments}</h3><p class="meta">matrículas</p></article>
      <article class="card"><h3>${counts.leads}</h3><p class="meta">interessados (leads)</p></article>
      <article class="card"><h3>${counts.payments}</h3><p class="meta">pagamentos</p></article>
    </div>
    <h2>Matrículas aguardando confirmação</h2>
    ${pending?.length
      ? `<table><tr><th>Aluno</th><th>Curso</th><th>Data</th><th></th></tr>${pending
          .map(
            (p) => `<tr><td>${esc(p.student?.full_name || "")}</td><td>${esc(p.course?.title || "")}</td><td>${new Date(p.created_at).toLocaleDateString("pt-BR")}</td>
            <td><button class="btn" data-confirm="${p.id}">Confirmar pagamento</button></td></tr>`
          )
          .join("")}</table>`
      : '<p class="muted">Nenhuma matrícula pendente.</p>'}
    <p class="muted">Gestão completa (planos, professores, relatórios) chega na etapa 2.2.</p>`;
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
}

// ---------- Verificar certificado ----------
function viewVerify() {
  app.innerHTML = `
    <form class="panel" id="verify-form">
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
    msg.innerHTML = data?.length
      ? `<span class="success">Certificado válido:</span> ${esc(data[0].student_name)} concluiu “${esc(data[0].course_title)}” em ${new Date(data[0].issued_at).toLocaleDateString("pt-BR")}.`
      : `<span class="error">Código não encontrado.</span>`;
  });
}

// ---------- Roteador ----------
function route() {
  const hash = location.hash || "#/";
  const [, page, param] = hash.split("/");
  window.scrollTo(0, 0);
  if (!configured && page !== undefined && !["", "entrar", "cadastro"].includes(page || "")) {
    // Sem Supabase configurado, o catálogo mostra o aviso de configuração.
  }
  switch (page) {
    case "curso": return viewCourse(param);
    case "entrar": return configured ? viewLogin() : viewCatalog();
    case "cadastro": return configured ? viewSignup() : viewCatalog();
    case "planos": return configured ? viewPlans() : viewCatalog();
    case "minha-area": return viewMyArea();
    case "professor": return viewTeacher();
    case "admin": return viewAdmin();
    case "verificar": return configured ? viewVerify() : viewCatalog();
    default: return viewCatalog();
  }
}

async function init() {
  if (configured) {
    const { data } = await supabase.auth.getSession();
    session = data.session;
    await loadProfile();
    supabase.auth.onAuthStateChange(async (_event, newSession) => {
      session = newSession;
      await loadProfile();
      renderNav();
      route();
    });
  }
  renderNav();
  route();
}

window.addEventListener("hashchange", route);
init();
