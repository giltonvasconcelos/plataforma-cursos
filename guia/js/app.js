
const FN="https://obwkbvdvizjuijaxsjlo.supabase.co/functions/v1/guia-validate-access";
const app=document.getElementById("app");
let fs=+localStorage.getItem("guia-fs")||18, dados=null, atual=+(localStorage.getItem("guia-pos")||0);
function aplicar(){document.documentElement.style.setProperty("--fs",fs+"px");localStorage.setItem("guia-fs",fs)}
document.getElementById("a-mais").onclick=()=>{fs=Math.min(26,fs+1);aplicar()};
document.getElementById("a-menos").onclick=()=>{fs=Math.max(15,fs-1);aplicar()};
document.getElementById("tema").onclick=()=>{document.body.classList.toggle("escuro");localStorage.setItem("guia-tema",document.body.classList.contains("escuro")?"1":"")};
if(localStorage.getItem("guia-tema"))document.body.classList.add("escuro");aplicar();
function deviceId(){let d=localStorage.getItem("guia-device");if(!d){d=crypto.randomUUID()+crypto.randomUUID();localStorage.setItem("guia-device",d)}return d}
function esc(s){return s.replace(/[&<>"]/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]))}
function md(t){const linhas=t.split("\n");let h="",lista=false,tabela=[];
 const inline=s=>esc(s).replace(/\*\*([^*]+)\*\*/g,"<b>$1</b>").replace(/`([^`]+)`/g,"<code>$1</code>")
  .replace(/\[([^\]]+)\]\((https?:[^)]+)\)/g,'<a href="$2" target="_blank" rel="noopener">$1</a>');
 const fechaLista=()=>{if(lista){h+="</ul>";lista=false}};
 const fechaTabela=()=>{if(tabela.length){h+="<table>"+tabela.map((r,i)=>"<tr>"+r.map(c=>`<${i?"td":"th"}>${inline(c)}</${i?"td":"th"}>`).join("")+"</tr>").join("")+"</table>";tabela=[]}};
 for(const l of linhas){const s=l.trim();
  if(s.startsWith("|")&&s.endsWith("|")){if(/^\|[\s:|-]+\|$/.test(s))continue;tabela.push(s.slice(1,-1).split("|").map(x=>x.trim()));continue}
  fechaTabela();
  if(!s){fechaLista();continue}
  const m=s.match(/^(#{1,4})\s+(.*)/);if(m){fechaLista();const n=Math.min(m[1].length+1,4);h+=`<h${n}>${inline(m[2])}</h${n}>`;continue}
  if(/^[-*]\s+/.test(s)){if(!lista){h+="<ul>";lista=true}h+=`<li>${inline(s.replace(/^[-*]\s+/,""))}</li>`;continue}
  fechaLista();
  if(s.startsWith(">")){h+=`<blockquote>${inline(s.replace(/^>\s?/,""))}</blockquote>`;continue}
  h+=`<p>${inline(s)}</p>`}
 fechaLista();fechaTabela();return h}
function bloqueado(msg){app.innerHTML=`<section class="card"><h1>🔒 Guia Digital</h1>
<p>Este guia é um bônus para quem concluiu o <b>Diagnóstico de Competências Digitais</b>.</p>
${msg?`<p><b>${esc(msg)}</b></p>`:""}
<p>Já recebeu o acesso? Cole aqui o link do e-mail ou o código:</p>
<input id="codigo" placeholder="Link ou código de acesso">
<button class="btn verde" id="entrar">Abrir o Guia</button>
<a class="btn" href="../diagnostico/">Fazer o diagnóstico</a>
<a class="btn claro" href="../intro/">Curso gratuito de 10h com certificado</a></section>`;
 document.getElementById("entrar").onclick=()=>{const v=document.getElementById("codigo").value.trim();
  const m=v.match(/access=([A-Za-z0-9_-]+)/);liberar(m?m[1]:v)}}
function sumario(){let h=`<section class="card"><h1>📘 Guia Digital</h1>
<p class="meta">Acesso ativo neste aparelho · 5 módulos · ${dados.sections.length} páginas</p>
<input id="busca" placeholder="🔎 Buscar no guia">
<button class="btn verde" id="continuar">Continuar leitura →</button><div id="lista"></div></section>`;
 app.innerHTML=h;const lista=document.getElementById("lista");
 const desenha=q=>{lista.innerHTML=dados.sections.map((s,i)=>(!q||(s.title+s.markdown).toLowerCase().includes(q))?
  `<button class="item" data-i="${i}"><span class="mod">${esc(s.module)}</span><br>${esc(s.title)}</button>`:"").join("")||"<p>Nada encontrado.</p>";
  lista.querySelectorAll(".item").forEach(b=>b.onclick=()=>ler(+b.dataset.i))};
 desenha("");document.getElementById("busca").oninput=e=>desenha(e.target.value.toLowerCase());
 document.getElementById("continuar").onclick=()=>ler(atual)}
function ler(i){atual=Math.max(0,Math.min(i,dados.sections.length-1));localStorage.setItem("guia-pos",atual);
 const s=dados.sections[atual];
 app.innerHTML=`<section class="card"><span class="mod">${esc(s.module)}</span>${md(s.markdown)}
 <p class="meta">Página ${atual+1} de ${dados.sections.length}</p>
 ${atual>0?'<button class="btn claro" id="ant">← Anterior</button>':""}
 ${atual<dados.sections.length-1?'<button class="btn verde" id="prox">Próxima →</button>':""}
 <button class="btn" id="sum">☰ Sumário</button></section>`;window.scrollTo(0,0);
 const a=document.getElementById("ant"),p=document.getElementById("prox");
 if(a)a.onclick=()=>ler(atual-1);if(p)p.onclick=()=>ler(atual+1);
 document.getElementById("sum").onclick=sumario}
async function liberar(token){if(!token||token.length<32)return bloqueado("Código inválido.");
 app.innerHTML='<section class="card"><p>Conferindo seu acesso…</p></section>';
 try{const r=await fetch(FN,{method:"POST",headers:{"Content-Type":"application/json"},
   body:JSON.stringify({access_token:token,device_id:deviceId()})});
  const j=await r.json().catch(()=>({}));
  if(!j.valid)return bloqueado(j.error==="device_limit"?"Limite de 3 aparelhos atingido. Use um aparelho já liberado ou fale com a equipe.":"Acesso não reconhecido. Confira o link do e-mail.");
  localStorage.setItem("guia-token",token);
  if(!j.content||!j.content["guia.json"])return bloqueado("Acesso válido, mas o conteúdo ainda não foi publicado. Tente mais tarde.");
  const c=await fetch(j.content["guia.json"]);dados=await c.json();
  try{localStorage.setItem("guia-cache",JSON.stringify(dados))}catch(e){}
  sumario();
 }catch(e){const cache=localStorage.getItem("guia-cache");
  if(cache&&localStorage.getItem("guia-token")===token){dados=JSON.parse(cache);sumario()}
  else bloqueado("Sem conexão para conferir o acesso. Tente de novo.")}}
const q=new URLSearchParams(location.search).get("access");
if(q){history.replaceState(null,"",location.pathname);liberar(q)}
else{const t=localStorage.getItem("guia-token");t?liberar(t):bloqueado()}
if("serviceWorker" in navigator)navigator.serviceWorker.register("sw.js").catch(()=>{});
