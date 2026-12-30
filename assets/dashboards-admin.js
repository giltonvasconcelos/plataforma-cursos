// Dashboards analíticos da Administração (30/12/2026) — módulo reutilizável.
// Só leitura: recebe linhas já buscadas pelo app.js (admin) ou dados de
// simulação claramente rotulados. Não busca rede, não grava nada.
// Privacidade: CPF nunca entra nos modelos; e-mail/telefone só mascarados.

export const esc = (s) =>
  String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

const num = (v) => (v === null || v === undefined || v === "" || Number.isNaN(Number(v)) ? null : Number(v));
const fmt1 = (v) => (v === null || v === undefined ? "—" : Number(v).toFixed(1).replace(".", ","));
const fmtPct = (v) => (v === null || v === undefined ? "—" : `${Math.round(v)}%`);
const media = (xs) => (xs.length ? xs.reduce((a, b) => a + b, 0) / xs.length : null);
const mediana = (xs) => {
  if (!xs.length) return null;
  const s = [...xs].sort((a, b) => a - b);
  const m = Math.floor(s.length / 2);
  return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2;
};
export const fmtData = (v) => (v ? new Date(v).toLocaleDateString("pt-BR") : "—");
export const fmtDataHora = (v) => (v ? new Date(v).toLocaleString("pt-BR") : "—");
const periodo = (linhas, campo = "criado_em") => {
  const ds = linhas.map((r) => r[campo]).filter(Boolean).sort();
  return ds.length ? `${fmtData(ds[0])} a ${fmtData(ds[ds.length - 1])}` : "—";
};
const contar = (valores) => {
  const m = new Map();
  for (const v of valores) {
    const k = String(v ?? "").trim();
    if (!k) continue;
    m.set(k, (m.get(k) || 0) + 1);
  }
  return [...m.entries()].sort((a, b) => b[1] - a[1]);
};
const listaValores = (v) => (Array.isArray(v) ? v : v === null || v === undefined || v === "" ? [] : [v]);
const textoValor = (v) => listaValores(v).map((x) => String(x)).join(", ") || "—";

// Contato mascarado: admin já vê o contato na fila do introdutório;
// no dashboard e no relatório ele vai mascarado por padrão.
export function mascararEmail(email) {
  const s = String(email || "").trim();
  const [user, dom] = s.split("@");
  if (!user || !dom) return s ? "***" : "—";
  return `${user.slice(0, 2)}***@${dom}`;
}
export function mascararTelefone(tel) {
  const d = String(tel || "").replace(/\D/g, "");
  if (d.length < 4) return d ? "***" : "—";
  return `(**) *****-${d.slice(-4)}`;
}

// Ordem canônica do Diagnóstico de Competências Digitais (gabarito incluído),
// extraída do bloco que já existia em viewAdmin — fonte única a partir daqui.
export const DIAG_ORDEM = {
 "perfil": [
  "Seu local de atuação?",
  "Há quanto tempo você trabalha no serviço público?",
  "Sua secretaria ou setor de atuação",
  "Sua escolaridade/formação",
  "Sua área de atuação principal",
  "Tipo de Vínculo:"
 ],
 "questoes": [
  {
   "titulo": "1. Confidencialidade: dados acessíveis só a pessoas autorizadas.",
   "modulo": 0,
   "correta": "Certo"
  },
  {
   "titulo": "2. Usar a mesma senha forte em todos os sistemas e no e-mail pessoal é:",
   "modulo": 0,
   "correta": "Arriscada: um vazamento expõe todos"
  },
  {
   "titulo": "3. E-mail de conhecido pedindo senhas: o servidor deve enviar para não prejudicar o serviço.",
   "modulo": 0,
   "correta": "Errado"
  },
  {
   "titulo": "4. Acessar o sistema da prefeitura pelo Wi-Fi público de um hotel. Conduta mais segura:",
   "modulo": 0,
   "correta": "Usar VPN corporativa ou rede móvel própria"
  },
  {
   "titulo": "5. Menor privilégio: cada usuário só com as permissões necessárias ao seu trabalho.",
   "modulo": 0,
   "correta": "Certo"
  },
  {
   "titulo": "6. Manter o antivírus atualizado protege o computador.",
   "modulo": 0,
   "correta": "Certo"
  },
  {
   "titulo": "7. LAI: prazo de resposta de 20 dias, prorrogável por mais 10.",
   "modulo": 1,
   "correta": "Certo"
  },
  {
   "titulo": "8. Transparência ativa: o órgão divulga informações por conta própria, sem pedido.",
   "modulo": 1,
   "correta": "Certo"
  },
  {
   "titulo": "9. Compartilhar planilha com dados de saúde de cidadãos com outra secretaria. Pela LGPD:",
   "modulo": 1,
   "correta": "Dado sensível: só o necessário, com finalidade e proteção"
  },
  {
   "titulo": "10. Pela LAI, dados de intimidade, vida privada, honra e imagem têm acesso restrito e só são divulgados com consentimento do titular.",
   "modulo": 1,
   "correta": "Certo"
  },
  {
   "titulo": "11. Cidadão pede gastos de um programa sem explicar o motivo. Pela LAI, o órgão deve:",
   "modulo": 1,
   "correta": "Atender: a LAI não exige justificativa"
  },
  {
   "titulo": "12. LGPD permite usar dados pessoais sem consentimento para cumprir obrigação legal.",
   "modulo": 1,
   "correta": "Certo"
  },
  {
   "titulo": "13. Computação em nuvem reduz custos de TI e amplia os serviços.",
   "modulo": 2,
   "correta": "Certo"
  },
  {
   "titulo": "14. IA para triar mensagens de cidadãos e sugerir respostas. Uso adequado:",
   "modulo": 2,
   "correta": "IA sugere; servidor revisa e decide"
  },
  {
   "titulo": "15. IA na análise de dados públicos ajuda a achar fraudes e melhorar serviços.",
   "modulo": 2,
   "correta": "Certo"
  },
  {
   "titulo": "16. Processo eletrônico na administração pública:",
   "modulo": 2,
   "correta": "Validade jurídica se assinado e tramitado conforme a lei"
  },
  {
   "titulo": "17. Sistemas do governo conversando entre si (interoperabilidade) é essencial ao governo digital.",
   "modulo": 2,
   "correta": "Certo"
  },
  {
   "titulo": "18. Governo digital é só colocar serviços em sites e aplicativos.",
   "modulo": 2,
   "correta": "Errado"
  },
  {
   "titulo": "19. Chatbot no atendimento ao cidadão é uso de IA no setor público.",
   "modulo": 3,
   "correta": "Certo"
  },
  {
   "titulo": "20. Princípio 'once-only': cidadão já deu seus dados a um órgão. E depois?",
   "modulo": 3,
   "correta": "Órgãos reaproveitam os dados já fornecidos"
  },
  {
   "titulo": "21. A Estratégia de Governo Digital busca serviços digitais simples e integrados.",
   "modulo": 3,
   "correta": "Certo"
  },
  {
   "titulo": "22. Serviço digital automatizado, mas confuso: cidadãos desistem de usar. O problema é:",
   "modulo": 3,
   "correta": "Ignorou o usuário: serviço que ninguém usa não cumpre o objetivo"
  },
  {
   "titulo": "23. Assinatura eletrônica avançada/qualificada (ex.: ICP-Brasil) dá validade jurídica ao documento.",
   "modulo": 3,
   "correta": "Certo"
  },
  {
   "titulo": "24. O Gov.br serve só para notícias, sem serviços ao cidadão.",
   "modulo": 3,
   "correta": "Errado"
  },
  {
   "titulo": "25. Registro incompleto pode gerar relatórios errados e decisões equivocadas.",
   "modulo": 4,
   "correta": "Certo"
  },
  {
   "titulo": "26. Quem tem experiência pode dispensar conferir os dados antes de salvar.",
   "modulo": 4,
   "correta": "Errado"
  },
  {
   "titulo": "27. Qualidade da informação inclui dados completos, consistentes e atualizados.",
   "modulo": 4,
   "correta": "Certo"
  },
  {
   "titulo": "28. Dois sistemas com números diferentes: qualquer um serve, sem conferir.",
   "modulo": 4,
   "correta": "Errado"
  },
  {
   "titulo": "29. Saber para que serve o dado ajuda a registrar com precisão.",
   "modulo": 4,
   "correta": "Certo"
  },
  {
   "titulo": "30. Corrigir dado já consolidado é sempre simples, sem retrabalho.",
   "modulo": 4,
   "correta": "Errado"
  }
 ],
 "escala": [
  {
   "secao": "Módulo 1 – Segurança da Informação",
   "titulo": "Como você avalia o seu conhecimento em Segurança da Informação?",
   "modulo": 0
  },
  {
   "secao": "Módulo 2",
   "titulo": "Como você avalia o seu conhecimento em LGPD, LAI e Transparência?",
   "modulo": 1
  },
  {
   "secao": "Módulo 3 - Novas Tecnologias no Setor Público (IA)",
   "titulo": "Como você avalia o seu conhecimento em Novas Tecnologias no Setor Público (IA)?",
   "modulo": 2
  },
  {
   "secao": "Módulo 4 - Governo Digital e transformação no Serviço Público",
   "titulo": "Como você avalia o seu conhecimento em Governo Digital e Transformação no Serviço Público?",
   "modulo": 3
  },
  {
   "secao": "Módulo 5 – Qualidade e Consolidação da Informação",
   "titulo": "Como você avalia o seu conhecimento em Qualidade e Consolidação da Informação?",
   "modulo": 4
  }
 ],
 "pratica": [
  "Sistemas que você usa no trabalho:",
  "Com que frequência você alimenta sistemas com informações?",
  "Suas maiores dificuldades ao registrar informações:"
 ],
 "capacitacao": [
  "Você tem interesse em participar da capacitação on-line do projeto?",
  "Temas que você quer estudar:",
  "Qual o melhor formato para você?"
 ],
 "temas": [
  "Segurança da Informação",
  "LGPD, LAI e Transparência",
  "Novas Tecnologias e IA",
  "Governo Digital",
  "Qualidade e Consolidação da Informação"
 ]
};

// Blocos da Pesquisa com Idosos (mesmos títulos/opções da página da pesquisa).
// necessidade: 0 = bem, 1 = algum apoio, 2 = bastante apoio.
export const IDOSOS_BLOCOS = [
  { titulo: "Sua vida digital hoje", perguntas: [
    ["Você tem celular próprio?", [["Sim, uso todos os dias", 0], ["Sim, mas uso pouco", 1, "Prática guiada com o próprio celular"], ["Não tenho, uso o de outra pessoa", 2, "Acesso assistido a aparelho e prática acompanhada"]]],
    ["Você usa o WhatsApp sozinho(a)?", [["Sim, sem ajuda", 0], ["Uso com ajuda de alguém", 1, "Prática de WhatsApp com acompanhamento"], ["Não uso", 2, "Primeiros passos no WhatsApp, com apoio"]]],
    ["Você usa serviços pelo celular, como Gov.br, banco ou agendamento?", [["Sim, consigo sozinho(a)", 0], ["Só com ajuda", 1, "Apoio para serviços digitais (Gov.br, banco, agendamentos)"], ["Não uso, tenho medo ou não sei", 2, "Treinamento de serviços digitais com segurança"]]],
    ["Você tem medo de golpe pelo celular?", [["Não, sei me proteger", 0], ["Às vezes fico em dúvida", 1, "Orientação prática contra golpes"], ["Sim, tenho muito medo", 2, "Treinamento de segurança e golpes, com exemplos reais"]]],
    ["Quando trava no celular, quem ajuda você?", [["Resolvo sozinho(a)", 0], ["Família ou vizinho ajuda", 1, "Ponto de apoio regular para dúvidas"], ["Ninguém, fico sem resolver", 2, "Rede de apoio contínuo para dúvidas do dia a dia"]]],
  ]},
  { titulo: "Treinamentos e oficinas que você já tem", perguntas: [
    ["Você participa de algum grupo, oficina ou curso?", [["Sim, regularmente", 0], ["Às vezes, quando dá", 1, "Regularidade e lembretes dos encontros"], ["Não participo", 2, "Convite e inclusão em grupo/oficina"]]],
    ["Chegar ao local é fácil para você?", [["Sim, é perto ou tenho transporte", 0], ["É difícil, mas vou", 1, "Transporte ou local mais perto"], ["Não consigo ir por distância/custo", 2, "Transporte, custo ou encontro no bairro"]]],
    ["O que você aprende nesses encontros ajuda no dia a dia?", [["Ajuda muito", 0], ["Ajuda um pouco", 1, "Conteúdo mais ligado ao dia a dia"], ["Ajuda pouco ou nada", 2, "Rever conteúdo e jeito de ensinar"]]],
    ["Você consegue acompanhar o ritmo de quem ensina?", [["Sim, acompanho bem", 0], ["Às vezes fico para trás", 1, "Ritmo mais lento e repetição"], ["Não acompanho, é rápido demais", 2, "Turma menor, ritmo próprio e prática assistida"]]],
    ["O que mais falta nos treinamentos de hoje?", [["Nada, está bom", 0], ["Mais prática e repetição", 1, "Mais prática repetida, não só explicação"], ["Mais atenção para mim / turma menor", 2, "Atenção individual e turma menor"]]],
  ]},
  { titulo: "Memória, atenção e prática", perguntas: [
    ["Você esquece rápido o que aprende?", [["Não, lembro bem", 0], ["Às vezes esqueço", 1, "Revisão e repetição espaçada do aprendido"], ["Esqueço quase tudo logo", 2, "Treinamento contínuo com manutenção frequente"]]],
    ["Prestar atenção por muito tempo é difícil?", [["Não, consigo bem", 0], ["Canso depois de um tempo", 1, "Encontros curtos com pausas"], ["É muito difícil", 2, "Encontros curtos, uma coisa por vez"]]],
    ["Mexer no celular com os dedos é fácil?", [["Sim, sem dificuldade", 0], ["Às vezes erro o toque", 1, "Prática de toque, letra grande e paciência"], ["É difícil, erro muito", 2, "Ajustes de acessibilidade e prática motora guiada"]]],
    ["Você precisa repetir várias vezes para aprender?", [["Não, aprendo rápido", 0], ["Preciso repetir algumas vezes", 1, "Repetição planejada em cada encontro"], ["Preciso repetir muitas vezes, com ajuda", 2, "Manutenção contínua com acompanhamento"]]],
    ["Praticar junto com outras pessoas ajuda você?", [["Prefiro sozinho(a)", 0], ["Ajuda um pouco", 1, "Prática em dupla ou grupo pequeno"], ["Ajuda muito", 2, "Prática em grupo como parte fixa do treinamento"]]],
  ]},
  { titulo: "Convivência e vontade de aprender", perguntas: [
    ["Você se sente sozinho(a) no dia a dia?", [["Não, tenho companhia", 0], ["Às vezes", 1, "Convivência regular em grupo"], ["Sim, quase sempre", 2, "Grupo de convivência e vínculo contínuo"]]],
    ["Você tem vergonha de perguntar quando não sabe?", [["Não, pergunto sem problema", 0], ["Um pouco", 1, "Ambiente seguro para perguntar"], ["Muita vergonha", 2, "Acolhimento e turma sem constrangimento"]]],
    ["Você se sente capaz de aprender coisas novas?", [["Sim, confio em mim", 0], ["Mais ou menos", 1, "Vitórias pequenas para ganhar confiança"], ["Não me sinto capaz", 2, "Começo bem simples, com sucesso garantido"]]],
    ["Você quer aprender mais sobre celular e internet?", [["Quero muito", 0], ["Quero, se for devagar", 1, "Aprendizado no ritmo próprio"], ["Não quero / tenho medo", 2, "Aproximação suave, sem pressão"]]],
    ["Um encontro toda semana para praticar ajudaria você?", [["Ajudaria muito", 0], ["Ajudaria um pouco", 1, "Encontros regulares de prática"], ["Não poderia ir toda semana", 2, "Formato flexível: presencial + apoio à distância"]]],
  ]},
];

// ---------- modelos de análise ----------
// modelo = { id, titulo, subtitulo, fonte, prefixo, estado, kpis:[{rotulo,valor,detalhe}],
//            secoes:[{titulo, nota, barras:[{rotulo, valor, pct, cor}]}],
//            insights:[texto], brutos:[{titulo, linhas:[[campo, valor]]}], brutoNota }

const barrasContagem = (pares, total, cor) =>
  pares.map(([rotulo, n]) => ({ rotulo, valor: `${n} (${fmtPct(total ? (n / total) * 100 : null)})`, pct: total ? (n / total) * 100 : 0, cor }));

export function modeloDiagnostico(linhas, ordem = DIAG_ORDEM) {
  const rows = linhas || [];
  const modulos = ordem.temas.map((tema, m) => {
    const qs = ordem.questoes.filter((q) => q.modulo === m);
    const secaoAuto = (ordem.escala.find((e) => e.modulo === m) || {}).secao;
    const pcts = [], autos = [];
    rows.forEach((r) => {
      const resp = r.respostas || {};
      let acertos = 0, respondeu = 0;
      qs.forEach((q) => { if (resp[q.titulo] !== undefined) { respondeu++; if (resp[q.titulo] === q.correta) acertos++; } });
      if (respondeu) pcts.push((acertos / qs.length) * 100);
      const auto = num((r.autoavaliacoes || {})[secaoAuto]);
      if (auto >= 1 && auto <= 5) autos.push(auto);
    });
    return { tema, m, acertosPct: media(pcts), auto: media(autos), respondentes: pcts.length };
  });
  const acertosPorPessoa = rows.map((r) => {
    const resp = r.respostas || {};
    const respondidas = ordem.questoes.filter((q) => resp[q.titulo] !== undefined);
    if (!respondidas.length) return null;
    return (respondidas.filter((q) => resp[q.titulo] === q.correta).length / ordem.questoes.length) * 100;
  }).filter((v) => v !== null);
  const conceitos = contar(rows.map((r) => r.conceito || "(sem conceito)"));
  const interesseChave = ordem.capacitacao[0];
  const interesses = contar(rows.map((r) => textoValor((r.capacitacao || {})[interesseChave])));
  const nSim = (interesses.find(([k]) => /^sim$/i.test(k)) || [null, 0])[1];
  const nTalvez = (interesses.find(([k]) => /talvez/i.test(k)) || [null, 0])[1];
  const dificuldades = contar(rows.flatMap((r) => listaValores((r.pratica || {})[ordem.pratica[2]])));
  const temasInteresse = contar(rows.flatMap((r) => listaValores((r.capacitacao || {})[ordem.capacitacao[1]])));
  const formatos = contar(rows.map((r) => textoValor((r.capacitacao || {})[ordem.capacitacao[2]])));
  const secretarias = contar(rows.map((r) => textoValor((r.perfil || {})[ordem.perfil[2]])));
  const vinculos = contar(rows.map((r) => textoValor((r.perfil || {})[ordem.perfil[5]])));

  const comDados = modulos.filter((x) => x.acertosPct !== null);
  const fraco = comDados.length ? [...comDados].sort((a, b) => a.acertosPct - b.acertosPct)[0] : null;
  const forte = comDados.length ? [...comDados].sort((a, b) => b.acertosPct - a.acertosPct)[0] : null;
  const gaps = modulos.filter((x) => x.acertosPct !== null && x.auto !== null)
    .map((x) => ({ ...x, gap: (x.auto / 5) * 100 - x.acertosPct })).sort((a, b) => b.gap - a.gap);
  const insights = [];
  if (rows.length && rows.length < 5) insights.push(`Amostra pequena (${rows.length} resposta(s)): trate os percentuais como sinal inicial, não como retrato da rede.`);
  if (fraco && forte && fraco.m !== forte.m)
    insights.push(`Módulo mais fraco: Módulo ${fraco.m + 1} — ${fraco.tema} (${fmtPct(fraco.acertosPct)} de acertos médios). Módulo mais forte: Módulo ${forte.m + 1} — ${forte.tema} (${fmtPct(forte.acertosPct)}). Prioridade de capacitação: começar pelo módulo mais fraco.`);
  if (gaps.length) {
    const g = gaps[0];
    insights.push(g.gap >= 10
      ? `Autoavaliação acima do desempenho em ${g.tema}: as pessoas se avaliam em ${fmt1(g.auto)}/5 (${fmtPct((g.auto / 5) * 100)}), mas acertam ${fmtPct(g.acertosPct)} — diferença de ${Math.round(g.gap)} pontos. Vale mostrar exemplos práticos antes de aprofundar a teoria.`
      : `Autoavaliação e acertos estão próximos (maior diferença: ${Math.round(g.gap)} pontos em ${g.tema}) — a percepção do grupo acompanha o desempenho medido.`);
  }
  if (dificuldades.length) insights.push(`Dificuldade mais citada ao registrar informações: “${dificuldades[0][0]}” (${dificuldades[0][1]} menção(ões)).`);
  if (rows.length) insights.push(`Interesse na capacitação on-line: ${nSim} “Sim” (${fmtPct((nSim / rows.length) * 100)}) e ${nTalvez} “Talvez” (${fmtPct((nTalvez / rows.length) * 100)}) de ${rows.length} resposta(s)${temasInteresse.length ? `; tema mais pedido: “${temasInteresse[0][0]}” (${temasInteresse[0][1]} menção(ões))` : ""}${formatos.length ? `; formato preferido: “${formatos[0][0]}”` : ""}.`);
  if (secretarias.length) insights.push(`Secretaria/setor com mais respostas: ${secretarias[0][0]} (${secretarias[0][1]}).`);

  return {
    id: "diagnostico", prefixo: "DIAG",
    titulo: "Diagnóstico de Competências Digitais",
    subtitulo: "Transformação Digital no Serviço Público — 30 questões, 5 módulos, respostas anônimas",
    fonte: "Tabela diagnostico_respostas (Supabase) · até 1.000 envios mais recentes · leitura só do admin",
    estado: rows.length ? "ok" : "vazio",
    kpis: [
      { rotulo: "Respostas", valor: String(rows.length), detalhe: periodo(rows) },
      { rotulo: "Acertos médios", valor: fmtPct(media(acertosPorPessoa)), detalhe: "das 30 questões, por pessoa" },
      { rotulo: "Conceito predominante", valor: conceitos.length ? conceitos[0][0] : "—", detalhe: conceitos.length ? `${conceitos[0][1]} de ${rows.length}` : "" },
      { rotulo: "Interesse na capacitação", valor: rows.length ? fmtPct((nSim / rows.length) * 100) : "—", detalhe: `${nSim} “Sim” · ${nTalvez} “Talvez”` },
      { rotulo: "Módulo mais fraco", valor: fraco ? `Módulo ${fraco.m + 1}` : "—", detalhe: fraco ? `${fraco.tema} · ${fmtPct(fraco.acertosPct)}` : "" },
    ],
    secoes: [
      { titulo: "Acertos médios por módulo", nota: "Percentual médio de acertos das 6 questões de cada módulo, entre quem respondeu.", barras: modulos.map((x) => ({ rotulo: `Módulo ${x.m + 1} — ${x.tema}`, valor: fmtPct(x.acertosPct), pct: x.acertosPct || 0, cor: fraco && x.m === fraco.m ? "alerta" : "ok" })) },
      { titulo: "Autoavaliação média por módulo (1–5)", nota: "Como as pessoas avaliam o próprio conhecimento, antes de ver o resultado.", barras: modulos.map((x) => ({ rotulo: `Módulo ${x.m + 1} — ${x.tema}`, valor: x.auto === null ? "—" : `${fmt1(x.auto)}/5`, pct: x.auto === null ? 0 : (x.auto / 5) * 100, cor: "azul" })) },
      { titulo: "Conceitos", barras: barrasContagem(conceitos, rows.length, "azul") },
      { titulo: "Maiores dificuldades ao registrar informações", nota: "Pergunta de múltipla escolha; a soma pode passar do número de respostas.", barras: barrasContagem(dificuldades, rows.length, "alerta") },
      { titulo: "Interesse na capacitação on-line", barras: barrasContagem(interesses, rows.length, "ok") },
      { titulo: "Temas que querem estudar", nota: "Múltipla escolha.", barras: barrasContagem(temasInteresse, rows.length, "azul") },
      { titulo: "Formato preferido", barras: barrasContagem(formatos, rows.length, "azul") },
      { titulo: "Respostas por secretaria/setor", barras: barrasContagem(secretarias, rows.length, "azul") },
      { titulo: "Respostas por vínculo", barras: barrasContagem(vinculos, rows.length, "azul") },
    ],
    insights,
    brutos: rows.map((r, i) => {
      const resp = r.respostas || {};
      const acertos = ordem.questoes.filter((q) => resp[q.titulo] === q.correta).length;
      return {
        titulo: `Envio ${rows.length - i} · ${fmtDataHora(r.criado_em)} · conceito ${r.conceito || "—"} · acertos ${acertos}/30`,
        linhas: [
          ...ordem.perfil.map((t) => [`Perfil — ${t}`, textoValor((r.perfil || {})[t])]),
          ...ordem.escala.map((e) => [`Autoavaliação — ${e.secao}`, textoValor((r.autoavaliacoes || {})[e.secao]) + " /5"]),
          ...ordem.pratica.map((t) => [`Prática — ${t}`, textoValor((r.pratica || {})[t])]),
          ...ordem.capacitacao.map((t) => [`Capacitação — ${t}`, textoValor((r.capacitacao || {})[t])]),
          ...ordem.questoes.map((q) => [q.titulo, resp[q.titulo] === undefined ? "(sem resposta)" : `${resp[q.titulo]} ${resp[q.titulo] === q.correta ? "✓" : "✗ (correta: " + q.correta + ")"}`]),
        ],
      };
    }),
    brutoNota: "Respostas anônimas, sem nome nem contato. ✓ = acertou; ✗ = errou, com a alternativa correta ao lado.",
  };
}

export function modeloIntro(agrupadas, { totalEnvios = null, prazoHoras = () => 12, agora = Date.now() } = {}) {
  const rows = agrupadas || [];
  const notas = rows.map((r) => num(r.nota)).filter((v) => v !== null);
  const estadoCert = (r) => {
    if (r.emitido_em) return "emitido";
    const horas = (agora - new Date(r.inicio_em || r.criado_em).getTime()) / 3600000;
    return horas >= prazoHoras(r.carga_horas || 10) ? "liberado" : "aguardando";
  };
  const emitidos = rows.filter((r) => estadoCert(r) === "emitido");
  const liberados = rows.filter((r) => estadoCert(r) === "liberado");
  const aguardando = rows.filter((r) => estadoCert(r) === "aguardando");
  const faixas = [["Abaixo de 6,0", 0, 5.99], ["6,0 a 7,9", 6, 7.99], ["8,0 a 8,9", 8, 8.99], ["9,0 a 10", 9, 10.01]]
    .map(([rotulo, a, b]) => [rotulo, notas.filter((n) => n >= a && n <= b).length]);
  const comInicio = rows.filter((r) => r.inicio_em && r.criado_em);
  const temposH = comInicio.map((r) => Math.max(0, (new Date(r.criado_em) - new Date(r.inicio_em)) / 3600000));
  const faixasTempo = [["Até 12h", 0, 12], ["12h a 24h", 12, 24], ["1 a 3 dias", 24, 72], ["Mais de 3 dias", 72, Infinity]]
    .map(([rotulo, a, b]) => [rotulo, temposH.filter((h) => h > a && h <= b).length + (a === 0 ? temposH.filter((h) => h === 0).length : 0)]);
  const porMes = contar(rows.map((r) => {
    const d = new Date(r.criado_em);
    return Number.isNaN(d.getTime()) ? "" : `${String(d.getMonth() + 1).padStart(2, "0")}/${d.getFullYear()}`;
  })).sort((a, b) => {
    const [ma, ya] = a[0].split("/").map(Number), [mb, yb] = b[0].split("/").map(Number);
    return ya - yb || ma - mb;
  }).slice(-6);
  const duplicados = totalEnvios !== null ? Math.max(0, totalEnvios - rows.length) : rows.reduce((s, r) => s + Math.max(0, (r.envios || 1) - 1), 0);
  const semInicio = rows.filter((r) => !r.inicio_em).length;
  const proximo = aguardando.length
    ? Math.min(...aguardando.map((r) => prazoHoras(r.carga_horas || 10) - (agora - new Date(r.inicio_em || r.criado_em).getTime()) / 3600000))
    : null;
  const insights = [];
  if (notas.length) insights.push(`Nota média ${fmt1(media(notas))} e mediana ${fmt1(mediana(notas))} (escala 0–10); ${fmtPct((notas.filter((n) => n >= 8).length / notas.length) * 100)} das pessoas tiraram 8,0 ou mais.`);
  if (liberados.length) insights.push(`Ação pendente: ${liberados.length} certificado(s) com prazo cumprido aguardando emissão manual na fila abaixo.`);
  if (aguardando.length) insights.push(`${aguardando.length} pessoa(s) aguardando o prazo mínimo de 12h do início${proximo !== null ? `; a próxima libera em cerca de ${Math.ceil(proximo)}h` : ""}.`);
  if (rows.length) insights.push(`Emissões: ${emitidos.length} de ${rows.length} (${fmtPct((emitidos.length / rows.length) * 100)}) já emitidos.`);
  if (duplicados) insights.push(`${duplicados} envio(s) duplicado(s) agrupado(s) pelo código — a contagem é de pessoas, não de envios.`);
  if (semInicio) insights.push(`${semInicio} conclusão(ões) sem início registrado: o prazo do certificado é contado da conclusão nesses casos.`);
  if (temposH.length) insights.push(`Tempo médio do início à conclusão: ${fmt1(media(temposH))}h (só ${temposH.length} pessoa(s) com início registrado).`);

  return {
    id: "intro", prefixo: "INTRO",
    titulo: "Curso Introdutório — conclusões",
    subtitulo: "Introdução à Transformação Digital no Serviço Público (10h) — notas, prazos e emissões",
    fonte: "Tabela intro_conclusoes (Supabase) · até 200 envios mais recentes, agrupados por código · leitura só do admin",
    estado: rows.length ? "ok" : "vazio",
    kpis: [
      { rotulo: "Pessoas concluíram", valor: String(rows.length), detalhe: periodo(rows) },
      { rotulo: "Nota média", valor: fmt1(media(notas)), detalhe: `mediana ${fmt1(mediana(notas))}` },
      { rotulo: "Certificados emitidos", valor: String(emitidos.length), detalhe: rows.length ? fmtPct((emitidos.length / rows.length) * 100) + " das pessoas" : "" },
      { rotulo: "Liberados p/ emitir", valor: String(liberados.length), detalhe: "prazo cumprido, sem emissão" },
      { rotulo: "Aguardando prazo", valor: String(aguardando.length), detalhe: proximo !== null ? `próximo em ~${Math.ceil(proximo)}h` : "" },
    ],
    secoes: [
      { titulo: "Distribuição das notas", barras: barrasContagem(faixas, notas.length, "ok") },
      { titulo: "Situação dos certificados", barras: barrasContagem([["Emitidos", emitidos.length], ["Liberados, aguardando emissão", liberados.length], ["Aguardando prazo de 12h", aguardando.length]], rows.length, "azul") },
      { titulo: "Conclusões por mês", nota: "Últimos 6 meses com conclusão registrada.", barras: barrasContagem(porMes, rows.length, "azul") },
      { titulo: "Tempo do início à conclusão", nota: comInicio.length ? `Só quem tem início registrado (${comInicio.length} de ${rows.length}).` : "Nenhuma conclusão com início registrado ainda.", barras: barrasContagem(faixasTempo, temposH.length, "azul") },
    ],
    insights,
    brutos: rows.map((r) => ({
      titulo: `${r.nome || "(sem nome)"} · nota ${r.nota ?? "—"} · ${fmtData(r.criado_em)} · ${estadoCert(r)}`,
      linhas: [
        ["Nome", r.nome || "—"],
        ["E-mail (mascarado)", mascararEmail(r.email)],
        ["Telefone (mascarado)", mascararTelefone(r.telefone)],
        ["Nota", r.nota ?? "—"],
        ["Código de verificação", r.codigo || "—"],
        ["Curso", r.curso || "—"],
        ["Carga horária", `${r.carga_horas || 10}h`],
        ["Início", r.inicio_em ? fmtDataHora(r.inicio_em) : "não registrado"],
        ["Conclusão", fmtDataHora(r.criado_em)],
        ["Certificado emitido em", r.emitido_em ? fmtDataHora(r.emitido_em) : "não emitido"],
        ["Envios agrupados", String(r.envios || 1)],
      ],
    })),
    brutoNota: "Sem CPF. Contato mascarado aqui e no relatório; o contato completo continua só na fila de emissão abaixo, para o envio do certificado.",
  };
}

export function modeloIdosos(linhas) {
  const rows = linhas || [];
  const modos = contar(rows.map((r) => (r.modo === "assistido" ? "Assistido (com ajuda)" : r.modo === "sozinho" ? "Sozinho(a)" : r.modo || "(sem modo)")));
  const scoreBloco = (r, b) => {
    const s = Array.isArray(r.scores) ? r.scores[b] : null;
    return s && num(s.p) !== null ? num(s.p) : null;
  };
  const blocos = IDOSOS_BLOCOS.map((bloco, b) => ({
    titulo: bloco.titulo,
    media: media(rows.map((r) => scoreBloco(r, b)).filter((v) => v !== null)),
  }));
  const geralPorPessoa = rows.map((r) => media(IDOSOS_BLOCOS.map((_, b) => scoreBloco(r, b)).filter((v) => v !== null))).filter((v) => v !== null);
  const necessidades = contar(rows.flatMap((r) => {
    const resp = r.respostas || {};
    const out = [];
    IDOSOS_BLOCOS.forEach((bloco, b) => bloco.perguntas.forEach(([, opts], j) => {
      const v = num(resp[`${b}-${j}`]);
      const opt = opts.find((o) => o[0] === resp[`${b}-${j}-txt`]) || opts.find((o) => o[1] === v);
      if (v >= 1 && opt && opt[2]) out.push(opt[2]);
    }));
    return out;
  }));
  const niveis = [["Precisa de bastante apoio (60%+)", geralPorPessoa.filter((p) => p >= 60).length],
    ["Precisa de algum apoio (30–59%)", geralPorPessoa.filter((p) => p >= 30 && p < 60).length],
    ["Está bem nos pontos pesquisados (<30%)", geralPorPessoa.filter((p) => p < 30).length]];
  const comDados = blocos.filter((b) => b.media !== null);
  const prioritario = comDados.length ? [...comDados].sort((a, b) => b.media - a.media)[0] : null;
  const insights = [];
  if (rows.length && rows.length < 5) insights.push(`Amostra pequena (${rows.length} resposta(s)): sinal inicial para o desenho do treinamento, não retrato dos idosos de Triunfo.`);
  if (prioritario) insights.push(`Bloco de maior necessidade média: “${prioritario.titulo}” (${fmtPct(prioritario.media)}). É onde o treinamento contínuo deve concentrar o apoio primeiro.`);
  if (necessidades.length) insights.push(`Necessidade mais frequente: “${necessidades[0][0]}” (${necessidades[0][1]} pessoa(s)).`);
  if (modos.length) insights.push(`Modo de resposta predominante: ${modos[0][0]} (${modos[0][1]} de ${rows.length}). ${/assistido/i.test(modos[0][0]) ? "A aplicação assistida está alcançando quem mais precisa de apoio." : "Quem responde sozinho tende a ser quem já usa o celular; o presencial assistido alcança o restante."}`);
  if (geralPorPessoa.length) insights.push(`${fmtPct((geralPorPessoa.filter((p) => p >= 60).length / geralPorPessoa.length) * 100)} das pessoas estão na faixa de bastante apoio (necessidade média de 60% ou mais).`);

  return {
    id: "idosos", prefixo: "IDOSOS",
    titulo: "Pesquisa com Idosos de Triunfo",
    subtitulo: "Autonomia Digital 60+ — 20 perguntas, 4 blocos, anônima; necessidade alta = mais apoio indicado",
    fonte: "Tabela pesquisa_idosos_respostas (Supabase) · até 1.000 envios mais recentes · leitura só do admin",
    estado: rows.length ? "ok" : "vazio",
    kpis: [
      { rotulo: "Respostas", valor: String(rows.length), detalhe: periodo(rows) },
      { rotulo: "Necessidade média", valor: fmtPct(media(geralPorPessoa)), detalhe: "média dos 4 blocos, por pessoa" },
      { rotulo: "Assistidas", valor: String((modos.find(([k]) => /assistido/i.test(k)) || [null, 0])[1]), detalhe: "com ajuda de uma pessoa" },
      { rotulo: "Sozinhas", valor: String((modos.find(([k]) => /sozinho/i.test(k)) || [null, 0])[1]), detalhe: "no próprio celular" },
      { rotulo: "Bloco prioritário", valor: prioritario ? fmtPct(prioritario.media) : "—", detalhe: prioritario ? prioritario.titulo : "" },
    ],
    secoes: [
      { titulo: "Necessidade média por bloco", nota: "0% = está bem neste ponto; 100% = precisa de bastante apoio em tudo do bloco. Não é exame de saúde.", barras: blocos.map((b) => ({ rotulo: b.titulo, valor: fmtPct(b.media), pct: b.media || 0, cor: prioritario && b.titulo === prioritario.titulo ? "alerta" : "ok" })) },
      { titulo: "Modo de resposta", barras: barrasContagem(modos, rows.length, "azul") },
      { titulo: "Nível de apoio por pessoa", barras: barrasContagem(niveis, geralPorPessoa.length, "alerta") },
      { titulo: "Necessidades mais frequentes", nota: "Contadas das respostas com necessidade 1 ou 2; uma pessoa pode gerar várias.", barras: barrasContagem(necessidades.slice(0, 8), rows.length, "alerta") },
    ],
    insights,
    brutos: rows.map((r, i) => {
      const resp = r.respostas || {};
      const linhas = [
        ["Modo", r.modo === "assistido" ? "Assistido (com ajuda)" : "Sozinho(a)"],
        ["Versão do instrumento", r.versao || "—"],
        ...IDOSOS_BLOCOS.map((bloco, b) => [`Necessidade — ${bloco.titulo}`, fmtPct(scoreBloco(r, b))]),
      ];
      IDOSOS_BLOCOS.forEach((bloco, b) => bloco.perguntas.forEach(([q], j) => {
        linhas.push([`${b * 5 + j + 1}. ${q}`, resp[`${b}-${j}-txt`] || (resp[`${b}-${j}`] !== undefined ? `necessidade ${resp[`${b}-${j}`]}` : "(sem resposta)")]);
      }));
      return { titulo: `Envio ${rows.length - i} · ${fmtDataHora(r.criado_em)} · ${r.modo === "assistido" ? "assistido" : "sozinho(a)"} · necessidade média ${fmtPct(media(IDOSOS_BLOCOS.map((_, b) => scoreBloco(r, b)).filter((v) => v !== null)))}`, linhas };
    }),
    brutoNota: "Pesquisa anônima: sem nome, documento ou telefone — só modo, respostas e scores.",
  };
}


const IA_DIMS = [["conhecimento","Conhecimento de IA"],["habilidades","Habilidades práticas"],["logica","Lógica e raciocínio"],["uso_critico","Uso real e crítico"]];
export function modeloIA(linhas) {
  const rows = linhas || [];
  const dims = IA_DIMS.map(([id, nome]) => ({
    nome,
    pct: media(rows.map((r) => num(((r.resultado || {}).dimensoes || {})[id]?.pct)).filter((v) => v !== null)),
    auto: media(rows.map((r) => num((r.autoavaliacoes || {})[id])).filter((v) => v !== null)),
  }));
  const geral = media(rows.map((r) => num((r.resultado || {}).pctGeral)).filter((v) => v !== null));
  const niveis = contar(rows.map((r) => (r.resultado || {}).nivelGeral || "(sem nível)"));
  const cursos = contar(rows.map((r) => r.curso_recomendado || "(sem recomendação)"));
  const comDados = dims.filter((d) => d.pct !== null);
  const fraca = comDados.length ? [...comDados].sort((a, b) => a.pct - b.pct)[0] : null;
  const forte = comDados.length ? [...comDados].sort((a, b) => b.pct - a.pct)[0] : null;
  const insights = [];
  if (rows.length && rows.length < 5) insights.push(`Amostra pequena (${rows.length} resposta(s)): sinal inicial, não retrato do grupo.`);
  if (fraca && forte && fraca.nome !== forte.nome) insights.push(`Dimensão mais fraca: ${fraca.nome} (${fmtPct(fraca.pct)}). Mais forte: ${forte.nome} (${fmtPct(forte.pct)}). Começar a capacitação pela mais fraca.`);
  if (cursos.length) insights.push(`Curso mais recomendado pelo diagnóstico: “${cursos[0][0]}” (${cursos[0][1]} de ${rows.length}).`);
  return {
    id: "diagnostico-ia", prefixo: "IA",
    titulo: "Diagnóstico de IA e Novas Tecnologias",
    subtitulo: "32 questões, 4 dimensões, anônimo — coleta ativada em 30/12/2026",
    fonte: "Tabela diagnostico_ia_respostas (Supabase) · até 1.000 envios mais recentes · leitura só do admin",
    estado: rows.length ? "ok" : "vazio",
    kpis: [
      { rotulo: "Respostas", valor: String(rows.length), detalhe: periodo(rows) },
      { rotulo: "Acertos médios", valor: fmtPct(geral), detalhe: "das 32 questões, por pessoa" },
      { rotulo: "Nível predominante", valor: niveis.length ? niveis[0][0] : "—", detalhe: niveis.length ? `${niveis[0][1]} de ${rows.length}` : "" },
      { rotulo: "Dimensão mais fraca", valor: fraca ? fmtPct(fraca.pct) : "—", detalhe: fraca ? fraca.nome : "" },
    ],
    secoes: [
      { titulo: "Acertos médios por dimensão", barras: dims.map((d) => ({ rotulo: d.nome, valor: fmtPct(d.pct), pct: d.pct || 0, cor: fraca && d.nome === fraca.nome ? "alerta" : "ok" })) },
      { titulo: "Autoavaliação média por dimensão (1–5)", barras: dims.map((d) => ({ rotulo: d.nome, valor: d.auto === null ? "—" : `${fmt1(d.auto)}/5`, pct: d.auto === null ? 0 : (d.auto / 5) * 100, cor: "azul" })) },
      { titulo: "Nível geral", barras: barrasContagem(niveis, rows.length, "azul") },
      { titulo: "Curso recomendado", barras: barrasContagem(cursos, rows.length, "ok") },
    ],
    insights,
    brutos: rows.map((r, i) => ({
      titulo: `Envio ${rows.length - i} · ${fmtDataHora(r.criado_em)} · ${(r.resultado || {}).nivelGeral || "—"} · ${fmtPct(num((r.resultado || {}).pctGeral))}`,
      linhas: [
        ...Object.entries(r.perfil || {}).map(([k, v]) => [`Perfil — ${k}`, textoValor(v)]),
        ...IA_DIMS.map(([id, nome]) => [nome, `${fmtPct(num(((r.resultado || {}).dimensoes || {})[id]?.pct))} · autoavaliação ${textoValor((r.autoavaliacoes || {})[id])}/5`]),
        ["Curso recomendado", r.curso_recomendado || "—"],
        ...Object.entries(r.pratica || {}).map(([k, v]) => [`Prática — ${k}`, textoValor(v)]),
      ],
    })),
    brutoNota: "Respostas anônimas, sem nome nem contato — só perfil, respostas, autoavaliações e resultado.",
  };
}

export function modeloSocio(linhas) {
  const rows = linhas || [];
  const nomes = ["Inteligência emocional", "Comunicação e relacionamento", "Estresse e esgotamento", "Liderança e equipe"];
  const score = (r, b) => { const s = Array.isArray(r.scores) ? r.scores[b] : null; return s ? num(s.p) : null; };
  const dims = nomes.map((nome, b) => ({ nome, media: media(rows.map((r) => score(r, b)).filter((v) => v !== null)) }));
  const geral = media(rows.map((r) => media(nomes.map((_, b) => score(r, b)).filter((v) => v !== null))).filter((v) => v !== null));
  const comDados = dims.filter((d) => d.media !== null);
  const fraca = comDados.length ? [...comDados].sort((a, b) => a.media - b.media)[0] : null;
  const forte = comDados.length ? [...comDados].sort((a, b) => b.media - a.media)[0] : null;
  const insights = [];
  if (rows.length && rows.length < 5) insights.push(`Amostra pequena (${rows.length} resposta(s)): sinal inicial, não retrato do grupo. Não é avaliação clínica.`);
  if (fraca && forte && fraca.nome !== forte.nome) insights.push(`Tema que mais merece atenção: ${fraca.nome} (${fmtPct(fraca.media)}). Força do grupo: ${forte.nome} (${fmtPct(forte.media)}). O curso do tema mais fraco é a porta de entrada sugerida.`);
  return {
    id: "socioemocional", prefixo: "SOCIO",
    titulo: "Diagnóstico Socioemocional",
    subtitulo: "Competências Socioemocionais no Trabalho — 20 questões, 4 temas, anônimo, sem nota",
    fonte: "Tabela diagnostico_socioemocional_respostas (Supabase) · até 1.000 envios mais recentes · leitura só do admin",
    estado: rows.length ? "ok" : "vazio",
    kpis: [
      { rotulo: "Respostas", valor: String(rows.length), detalhe: periodo(rows) },
      { rotulo: "Média geral", valor: fmtPct(geral), detalhe: "dos 4 temas, por pessoa" },
      { rotulo: "Tema p/ atenção", valor: fraca ? fmtPct(fraca.media) : "—", detalhe: fraca ? fraca.nome : "" },
      { rotulo: "Força do grupo", valor: forte ? fmtPct(forte.media) : "—", detalhe: forte ? forte.nome : "" },
    ],
    secoes: [
      { titulo: "Média por tema", nota: "100% = “quase sempre” em tudo do tema. Não é nota nem avaliação clínica.", barras: dims.map((d) => ({ rotulo: d.nome, valor: fmtPct(d.media), pct: d.media || 0, cor: fraca && d.nome === fraca.nome ? "alerta" : "ok" })) },
    ],
    insights,
    brutos: rows.map((r, i) => ({
      titulo: `Envio ${rows.length - i} · ${fmtDataHora(r.criado_em)} · média ${fmtPct(media(nomes.map((_, b) => score(r, b)).filter((v) => v !== null)))}`,
      linhas: [
        ...nomes.map((nome, b) => [nome, fmtPct(score(r, b))]),
        ["Versão do instrumento", r.versao || "—"],
      ],
    })),
    brutoNota: "Respostas anônimas, sem nome nem contato — só respostas e resultados por tema.",
  };
}

export function modeloSemColeta(id, titulo, subtitulo, explicacao) {
  return {
    id, prefixo: id.toUpperCase().replace(/[^A-Z0-9]/g, ""),
    titulo, subtitulo,
    fonte: "Sem coleta remota ativa — nenhum dado lido do banco",
    estado: "sem-coleta",
    kpis: [{ rotulo: "Dados coletados", valor: "—", detalhe: "coleta remota não ativada" }],
    secoes: [],
    insights: [explicacao],
    brutos: [],
    brutoNota: "Nada a mostrar: sem coleta, nenhum número é estimado ou inventado aqui.",
  };
}

export function modeloErroLeitura(id, titulo, subtitulo, fonte, erroMsg, orientacao) {
  return {
    id, prefixo: id.toUpperCase().replace(/[^A-Z0-9]/g, ""),
    titulo, subtitulo, fonte, estado: "erro", erroMsg, orientacao,
    kpis: [], secoes: [], insights: [], brutos: [], brutoNota: "",
  };
}

// ---------- renderização (tela do admin e simulação) ----------

const barraHtml = (b) => `<div class="dash-barra-linha">
  <span class="dash-barra-rotulo">${esc(b.rotulo)}</span>
  <span class="dash-barra-trilho"><span class="dash-barra dash-barra-${esc(b.cor || "azul")}" style="width:${Math.max(0, Math.min(100, b.pct || 0))}%"></span></span>
  <span class="dash-barra-valor">${esc(b.valor)}</span></div>`;

export function dashboardHtml(modelo, { simulacao = false } = {}) {
  const botoes = `<div class="dash-acoes">
    <button class="btn" type="button" data-dash-relatorio="${esc(modelo.id)}">Gerar relatório</button>
    <button class="btn secondary" type="button" data-dash-pdf="${esc(modelo.id)}">Emitir PDF</button></div>`;
  let corpo = "";
  if (modelo.estado === "erro") {
    corpo = `<div class="panel fila-erro" role="alert">
      <p><strong>Sem permissão de leitura ainda</strong> — ${esc(modelo.erroMsg || "a leitura foi recusada pelo banco")}.</p>
      <p>${esc(modelo.orientacao || "")}</p></div>`;
  } else if (modelo.estado === "sem-coleta") {
    corpo = `<p><span class="badge warn">Sem dados coletados</span></p>
      ${modelo.insights.map((t) => `<p class="muted">${esc(t)}</p>`).join("")}`;
  } else if (modelo.estado === "vazio") {
    corpo = `<p class="muted">Nenhum envio registrado ainda nesta fonte. Quando houver respostas, os indicadores aparecem aqui — nada é estimado.</p>`;
  } else {
    corpo = `
    <div class="dash-kpis">${modelo.kpis.map((k) => `<div class="dash-kpi"><span class="dash-kpi-valor">${esc(k.valor)}</span><span class="dash-kpi-rotulo">${esc(k.rotulo)}</span>${k.detalhe ? `<span class="dash-kpi-detalhe">${esc(k.detalhe)}</span>` : ""}</div>`).join("")}</div>
    ${modelo.insights.length ? `<div class="dash-insights"><h4>Observações dos dados</h4><ul>${modelo.insights.map((t) => `<li>${esc(t)}</li>`).join("")}</ul></div>` : ""}
    ${modelo.secoes.filter((s) => s.barras.length).map((s) => `<div class="dash-secao"><h4>${esc(s.titulo)}</h4>${s.nota ? `<p class="muted dash-nota">${esc(s.nota)}</p>` : ""}${s.barras.map(barraHtml).join("")}</div>`).join("")}
    <div class="dash-brutos"><h4>Resultado bruto de cada envio (${modelo.brutos.length})</h4>
      ${modelo.brutoNota ? `<p class="muted dash-nota">${esc(modelo.brutoNota)}</p>` : ""}
      ${modelo.brutos.map((b) => `<details class="dash-bruto"><summary>${esc(b.titulo)}</summary>
        <table>${b.linhas.map(([c, v]) => `<tr><th>${esc(c)}</th><td>${esc(v)}</td></tr>`).join("")}</table></details>`).join("")}
    </div>`;
  }
  return `<section class="dash" id="dash-${esc(modelo.id)}" aria-label="${esc(modelo.titulo)}">
    ${simulacao ? `<p class="dash-simulacao">SIMULAÇÃO — dados de exemplo, não são respostas reais</p>` : ""}
    <div class="dash-topo"><div><h3>${esc(modelo.titulo)}</h3><p class="muted">${esc(modelo.subtitulo)}</p>
    <p class="muted dash-fonte">Fonte: ${esc(modelo.fonte)}</p></div>${botoes}</div>
    ${corpo}</section>`;
}

// ---------- relatório imprimível / PDF ----------

function codigoRelatorio(modelo, geradoEm) {
  const d = geradoEm;
  const base = `${modelo.id}|${modelo.brutos.length}|${modelo.kpis.map((k) => k.valor).join("|")}`;
  let h = 0;
  for (let i = 0; i < base.length; i++) h = ((h << 5) - h + base.charCodeAt(i)) | 0;
  const carimbo = `${d.getFullYear()}${String(d.getMonth() + 1).padStart(2, "0")}${String(d.getDate()).padStart(2, "0")}-${String(d.getHours()).padStart(2, "0")}${String(d.getMinutes()).padStart(2, "0")}${String(d.getSeconds()).padStart(2, "0")}`;
  return `REL-${modelo.prefixo}-${carimbo}-${(h >>> 0).toString(36).toUpperCase().slice(-5).padStart(5, "0")}`;
}

export function relatorioDocumento(modelo, meta = {}) {
  const geradoEm = meta.geradoEm instanceof Date ? meta.geradoEm : new Date();
  const codigo = meta.codigo || codigoRelatorio(modelo, geradoEm);
  const url = meta.url || "";
  const limiteBrutos = 200;
  const brutosRel = modelo.brutos.slice(0, limiteBrutos);
  const corpo = modelo.estado === "erro"
    ? `<div class="aviso"><p><strong>Sem permissão de leitura ainda</strong> — ${esc(modelo.erroMsg || "")}</p><p>${esc(modelo.orientacao || "")}</p></div>`
    : modelo.estado === "sem-coleta"
      ? `<p><span class="selo">Sem dados coletados</span></p>${modelo.insights.map((t) => `<p>${esc(t)}</p>`).join("")}`
      : modelo.estado === "vazio"
        ? `<p>Nenhum envio registrado ainda nesta fonte. Nenhum número foi estimado.</p>`
        : `
    <h2>Indicadores</h2>
    <table><tr><th>Indicador</th><th>Valor</th><th>Detalhe</th></tr>
    ${modelo.kpis.map((k) => `<tr><td>${esc(k.rotulo)}</td><td><strong>${esc(k.valor)}</strong></td><td>${esc(k.detalhe || "")}</td></tr>`).join("")}</table>
    ${modelo.insights.length ? `<h2>Observações dos dados</h2><ul>${modelo.insights.map((t) => `<li>${esc(t)}</li>`).join("")}</ul>` : ""}
    ${modelo.secoes.filter((s) => s.barras.length).map((s) => `<h2>${esc(s.titulo)}</h2>${s.nota ? `<p class="nota">${esc(s.nota)}</p>` : ""}
      <table><tr><th>Item</th><th></th><th>Valor</th></tr>
      ${s.barras.map((b) => `<tr><td>${esc(b.rotulo)}</td><td class="trilho"><span class="barra barra-${esc(b.cor || "azul")}" style="width:${Math.max(0, Math.min(100, b.pct || 0))}%"></span></td><td>${esc(b.valor)}</td></tr>`).join("")}</table>`).join("")}
    <h2>Resultado bruto de cada envio (${modelo.brutos.length})</h2>
    ${modelo.brutoNota ? `<p class="nota">${esc(modelo.brutoNota)}</p>` : ""}
    ${modelo.brutos.length > limiteBrutos ? `<p class="nota">Tabela resumida aos ${limiteBrutos} envios mais recentes de ${modelo.brutos.length}; o resultado bruto completo fica na tela da Administração.</p>` : ""}
    ${brutosRel.map((b) => `<h3>${esc(b.titulo)}</h3><table>${b.linhas.map(([c, v]) => `<tr><th>${esc(c)}</th><td>${esc(v)}</td></tr>`).join("")}</table>`).join("")}`;
  return `<!DOCTYPE html><html lang="pt-BR"><head><meta charset="utf-8">
<title>Relatório ${esc(codigo)} — ${esc(modelo.titulo)}</title>
<style>
*{box-sizing:border-box}body{font-family:system-ui,"Segoe UI",Arial,sans-serif;color:#1c2330;margin:0;background:#e9eef3}
.folha{max-width:900px;margin:18px auto;background:#fff;padding:36px 42px;border-radius:6px}
.cabecalho{border-bottom:4px solid #16324f;padding-bottom:14px;margin-bottom:18px}
.marca{font-weight:900;letter-spacing:.14em;color:#2e9e63;font-size:13px}
h1{color:#16324f;font-size:26px;margin:8px 0 4px}h2{color:#16324f;font-size:18px;margin:26px 0 8px}
h3{color:#24507e;font-size:15px;margin:18px 0 6px}.sub{color:#5b6575;margin:0}
.identificacao{background:#eef4fb;border:1.5px solid #b9cfe2;border-radius:10px;padding:12px 16px;font-size:14px;line-height:1.7}
.identificacao b{color:#16324f}
table{width:100%;border-collapse:collapse;margin:8px 0 14px;font-size:14px}
th,td{border:1px solid #d9dee6;padding:6px 9px;text-align:left;vertical-align:top}
th{background:#eef4fb;color:#16324f;width:38%}
tr th:first-child{width:auto}
.nota{color:#5b6575;font-size:13px}.aviso{border:2px solid #c0392b;background:#fdf0ee;border-radius:10px;padding:14px 18px}
.selo{background:#fdf3e0;border:1.5px solid #d9a441;color:#7a5a12;border-radius:999px;padding:3px 12px;font-weight:800}
.simulacao{background:#7a1f2b;color:#fff;font-weight:900;text-align:center;border-radius:8px;padding:10px;margin-bottom:16px;letter-spacing:.06em}
.trilho{width:34%;background:#e3ebf5;padding:0}.barra{display:block;height:14px;border-radius:3px}
.barra-azul{background:#24507e}.barra-ok{background:#2e9e63}.barra-alerta{background:#c97b1e}
.acoes{text-align:center;margin:16px}.acoes button{padding:12px 22px;border:0;border-radius:999px;background:#2e9e63;color:#fff;font-weight:800;cursor:pointer;font-size:15px}
.rodape{border-top:2px solid #16324f;margin-top:28px;padding-top:12px;font-size:13px;color:#33536e;line-height:1.7}
@page{size:A4;margin:14mm}
@media print{body{background:#fff}.folha{margin:0;padding:0;max-width:none}.acoes{display:none}
h2,h3{break-after:avoid}table{break-inside:auto}tr{break-inside:avoid}}
</style></head><body>
<div class="acoes"><button type="button" onclick="window.print()">Emitir PDF (imprimir / salvar em PDF)</button></div>
<main class="folha">
${meta.simulacao ? `<p class="simulacao">SIMULAÇÃO — DADOS DE EXEMPLO, NÃO SÃO RESPOSTAS REAIS</p>` : ""}
<header class="cabecalho"><p class="marca">GV PLATAFORMA DE CURSOS · ADMINISTRAÇÃO</p>
<h1>${esc(modelo.titulo)}</h1><p class="sub">${esc(modelo.subtitulo)}</p></header>
<section class="identificacao" aria-label="Identificação do relatório">
<b>Código do relatório:</b> ${esc(codigo)}<br>
<b>Gerado em:</b> ${esc(fmtDataHora(geradoEm))}${meta.geradoPor ? `<br><b>Gerado por:</b> ${esc(meta.geradoPor)} (administração)` : ""}<br>
<b>Fonte dos dados:</b> ${esc(modelo.fonte)}<br>
${url ? `<b>Site (prova de origem):</b> ${esc(url)}<br>` : ""}
<b>Registros no relatório:</b> ${modelo.brutos.length} envio(s)${meta.simulacao ? " de exemplo (simulação)" : ""}
</section>
${corpo}
<footer class="rodape">
Relatório gerado pela Administração da GV Plataforma de Cursos a partir da fonte indicada acima.<br>
Código <b>${esc(codigo)}</b> · ${esc(fmtDataHora(geradoEm))}${url ? ` · ${esc(url)}` : ""}<br>
Sem CPF; contatos, quando existem, vão mascarados. Números calculados dos envios lidos — sem estimativa quando não há dado.
</footer>
</main></body></html>`;
}

// Abre o relatório em nova aba (mesmo padrão do certificado do introdutório).
// imprimir=true já chama a impressão (Emitir PDF).
export function abrirRelatorio(modelo, meta = {}, { imprimir = false } = {}) {
  const w = window.open("", "_blank");
  if (!w) return false;
  w.document.write(relatorioDocumento(modelo, meta));
  w.document.close();
  if (imprimir) setTimeout(() => { try { w.focus(); w.print(); } catch (_) {} }, 350);
  return true;
}

// Liga os botões Gerar relatório / Emitir PDF dentro de um container.
export function ligarBotoesDashboard(container, modelos, metaBase = {}) {
  const porId = new Map(modelos.map((m) => [m.id, m]));
  container.querySelectorAll("[data-dash-relatorio],[data-dash-pdf]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const modelo = porId.get(btn.dataset.dashRelatorio || btn.dataset.dashPdf);
      if (!modelo) return;
      const ok = abrirRelatorio(modelo, { ...metaBase, geradoEm: new Date() }, { imprimir: btn.hasAttribute("data-dash-pdf") });
      if (!ok) alert("Permita pop-ups para abrir o relatório.");
    });
  });
}
