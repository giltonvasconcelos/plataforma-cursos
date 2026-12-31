window.AP_CFG={"chave": "guia", "barra": "header", "menos": "#a-menos", "mais": "#a-mais", "temaProprio": "#tema"};
/* ===== Padrão acessibilidade leitura (31/12/2026) ===== */
(function(){
 var cfg=window.AP_CFG||{};
 var barra=document.querySelector(cfg.barra||"header.topo,header,.toolbar");
 if(!barra||barra.dataset.ap)return; barra.dataset.ap="1";
 if(cfg.moverBarra)document.body.prepend(barra);
 if(cfg.marca){var mk=document.createElement("span");mk.className="ap-marca";mk.textContent=cfg.marca;barra.prepend(mk)}
 barra.querySelectorAll("a").forEach(function(a){if(/Programas/.test(a.textContent)){a.setAttribute("aria-label","Programas");a.title="Programas";if(window.innerWidth<640)a.textContent="←"}});
 barra.classList.add("ap-barra");
 var chave="ap-"+(cfg.chave||location.pathname);
 function ler(k,d){try{var v=localStorage.getItem(chave+"-"+k);return v===null?d:v}catch(e){return d}}
 function gravar(k,v){try{localStorage.setItem(chave+"-"+k,v)}catch(e){}}
 function botao(txt,classe,rotulo){var b=document.createElement("button");b.type="button";
  b.className="ap-btn "+(classe||"");b.textContent=txt;if(rotulo)b.setAttribute("aria-label",rotulo);return b}
 var nav=document.createElement("nav");nav.className="ap-controles";
 nav.setAttribute("aria-label","Acessibilidade de leitura");
 var bLetra=botao("Letra","","Letra, tema, contraste e espaçamento");
 bLetra.setAttribute("aria-expanded","false");
 var bRolar=botao("\u25B6 Rolar","","Rolar a página automaticamente");
 bRolar.setAttribute("aria-pressed","false");
 var bMenos=botao("\u2212","ap-grande","Diminuir a velocidade da rolagem");
 var bMais=botao("+","ap-grande","Aumentar a velocidade da rolagem");
 nav.append(bLetra,bRolar,bMenos,bMais);
 var ouvirAntigo=cfg.ouvir?document.querySelector(cfg.ouvir):null;
 if(ouvirAntigo){barra.classList.add("ap-com-ouvir");var bOuvir=botao("\u266A Ouvir","ap-ouvir","Ouvir o texto da página");
  bOuvir.onclick=function(){ouvirAntigo.click()};nav.append(bOuvir)}
 barra.append(nav);
 /* Painel Letra */
 var painel=document.createElement("div");painel.className="ap-painel";
 painel.setAttribute("role","group");painel.setAttribute("aria-label","Ajustes de leitura");
 var linha=document.createElement("div");linha.className="ap-linha";
 function pBotao(txt,rotulo){var b=document.createElement("button");b.type="button";
  b.textContent=txt;if(rotulo)b.setAttribute("aria-label",rotulo);linha.append(b);return b}
 var pMenos=pBotao("A\u2212","Diminuir a letra"),pMais=pBotao("A+","Aumentar a letra");
 var pTema=pBotao("\u25D0 Tema","Tema claro ou escuro");
 var pContraste=pBotao("Contraste","Ligar ou desligar o contraste");
 var pEspaco=pBotao("Espaço","Ligar ou desligar o espaçamento entre linhas");
 painel.append(linha);
 var vels=barra.querySelectorAll("[data-vel]");
 if(vels.length){var linha2=document.createElement("div");linha2.className="ap-linha";
  var rot=document.createElement("span");rot.textContent="Velocidade do Ouvir:";
  rot.style.cssText="align-self:center;font-weight:800";linha2.append(rot);
  vels.forEach(function(v){linha2.append(v)});painel.append(linha2)}
 var nota=document.createElement("p");nota.className="ap-nota";
 nota.textContent="Fecha sozinho após o ajuste — leitura limpa.";painel.append(nota);
 barra.append(painel);
 var timer=null;
 function fechar(){painel.classList.remove("ap-aberto");bLetra.setAttribute("aria-expanded","false");
  if(timer)clearTimeout(timer)}
 function fecharLogo(ms){if(timer)clearTimeout(timer);timer=setTimeout(fechar,ms)}
 bLetra.onclick=function(){var aberto=painel.classList.toggle("ap-aberto");
  bLetra.setAttribute("aria-expanded",aberto?"true":"false");if(aberto)fecharLogo(6000)};
 document.addEventListener("click",function(e){if(!barra.contains(e.target))fechar()});
 document.addEventListener("keydown",function(e){if(e.key==="Escape")fechar()});
 function proxy(sel){var el=sel&&document.querySelector(sel);if(el)el.click()}
 pMenos.onclick=function(){proxy(cfg.menos);fecharLogo(2500)};
 pMais.onclick=function(){proxy(cfg.mais);fecharLogo(2500)};
 function alternar(classe,btn,nome){var ligado=document.documentElement.classList.toggle(classe);
  btn.setAttribute("aria-pressed",ligado?"true":"false");gravar(nome,ligado?"1":"");fecharLogo(700)}
 if(ler("escuro","")==="1"&&!cfg.temaProprio){document.documentElement.classList.add("ap-escuro");
  pTema.setAttribute("aria-pressed","true")}
 if(ler("contraste","")==="1"){document.documentElement.classList.add("ap-contraste");
  pContraste.setAttribute("aria-pressed","true")}
 if(ler("espaco","")==="1"){document.documentElement.classList.add("ap-espaco");
  pEspaco.setAttribute("aria-pressed","true")}
 pTema.onclick=function(){if(cfg.temaProprio){proxy(cfg.temaProprio);fecharLogo(700)}
  else alternar("ap-escuro",pTema,"escuro")};
 pContraste.onclick=function(){alternar("ap-contraste",pContraste,"contraste")};
 pEspaco.onclick=function(){alternar("ap-espaco",pEspaco,"espaco")};
 /* Rolar automático neutro, −/+ grandes = velocidade */
 var velocidades=[0.5,1,1.8,2.8,4.2],nivel=Math.min(4,Math.max(0,+ler("vel",1)||1));
 var rolando=null;
 function parar(){if(rolando){clearInterval(rolando);rolando=null}
  bRolar.textContent="\u25B6 Rolar";bRolar.setAttribute("aria-pressed","false")}
 bRolar.onclick=function(){if(rolando){parar();return}
  bRolar.textContent="\u23F8 Parar";bRolar.setAttribute("aria-pressed","true");
  rolando=setInterval(function(){window.scrollBy(0,velocidades[nivel]);
   if(window.innerHeight+window.scrollY>=document.documentElement.scrollHeight-4)parar()},30)};
 bMenos.onclick=function(){nivel=Math.max(0,nivel-1);gravar("vel",nivel)};
 bMais.onclick=function(){nivel=Math.min(velocidades.length-1,nivel+1);gravar("vel",nivel)};
 /* Barra some ao descer, volta ao arrastar para cima */
 var ultimoY=window.scrollY;
 window.addEventListener("scroll",function(){var y=window.scrollY,dy=y-ultimoY;
  if(y<60||dy<-8)barra.classList.remove("ap-oculta");
  else if(y>120&&dy>8){barra.classList.add("ap-oculta");fechar()}
  ultimoY=y},{passive:true});
})();
