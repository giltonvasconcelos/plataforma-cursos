/* Barra de leitura acessível — padrão aprovado (31/12/2026).
   Uso: LeituraAcessivel.montar({ montarEm, aplicar, obterTexto, temTTS,
   fonteInicial }) — aplicar(prefs) é chamado na montagem e a cada ajuste;
   obterTexto() devolve o texto da leitura para o Ouvir (TTS).
   Preferências compartilhadas entre as leituras da plataforma. */
(function () {
  "use strict";
  var CHAVE = "leitura-acessivel-v1";
  function lerPrefs(fonteInicial) {
    var p = {};
    try { p = JSON.parse(localStorage.getItem(CHAVE) || "{}") || {}; } catch (e) { p = {}; }
    return {
      fonte: Math.min(160, Math.max(80, +p.fonte || fonteInicial || 100)),
      tema: p.tema === "escuro" ? "escuro" : "claro",
      contraste: !!p.contraste,
      espaco: p.espaco === "amplo" ? "amplo" : "normal",
      rolagem: Math.min(120, Math.max(10, +p.rolagem || 35)),
      velocidade: Math.min(2, Math.max(0.5, +p.velocidade || 1))
    };
  }

  function montar(opcoes) {
    opcoes = opcoes || {};
    var alvo = typeof opcoes.montarEm === "string"
      ? document.querySelector(opcoes.montarEm) : opcoes.montarEm;
    if (!alvo) return null;
    if (window.__leituraAcessivelLimpar) window.__leituraAcessivelLimpar();

    var prefs = lerPrefs(opcoes.fonteInicial);
    var temTTS = opcoes.temTTS !== false && "speechSynthesis" in window;
    var salvar = function () {
      try { localStorage.setItem(CHAVE, JSON.stringify(prefs)); } catch (e) {}
    };
    var aplicar = function () { if (opcoes.aplicar) opcoes.aplicar(prefs); };

    var topo = document.createElement("div");
    topo.className = "leitura-topo";
    topo.innerHTML =
      '<div class="leitura-barra" role="toolbar" aria-label="Controles de leitura">' +
      '<button type="button" class="leitura-letra" aria-expanded="false" aria-controls="leitura-painel" aria-label="Ajustes de letra e aparência">Letra</button>' +
      '<button type="button" class="leitura-rolar" aria-pressed="false" aria-label="Iniciar rolagem automática da leitura">▶ Rolar</button>' +
      '<button type="button" class="leitura-passo leitura-rolar-menos" aria-label="Diminuir velocidade da rolagem">−</button>' +
      '<button type="button" class="leitura-passo leitura-rolar-mais" aria-label="Aumentar velocidade da rolagem">+</button>' +
      (temTTS ? '<button type="button" class="leitura-ouvir" aria-label="Ouvir a leitura em voz alta">🔊 Ouvir</button>' : "") +
      "</div>" +
      '<div class="leitura-painel fechada" id="leitura-painel" role="region" aria-label="Ajustes de leitura">' +
      '<div class="leitura-linha">' +
      '<button type="button" class="leitura-fonte-menos" aria-label="Diminuir a letra">A−</button>' +
      '<button type="button" class="leitura-fonte-mais" aria-label="Aumentar a letra">A+</button>' +
      '<button type="button" class="leitura-tema" aria-label="Alternar tema claro ou escuro"></button>' +
      '<button type="button" class="leitura-contraste-btn" aria-pressed="false">Contraste</button>' +
      '<button type="button" class="leitura-espaco" aria-pressed="false">Espaço</button>' +
      "</div>" +
      '<div class="leitura-linha"><label>Velocidade da rolagem' +
      '<input type="range" class="leitura-rolagem-vel" min="10" max="120" step="5" aria-label="Velocidade da rolagem automática"></label>' +
      '<output class="leitura-rolagem-valor" aria-live="polite"></output></div>' +
      (temTTS
        ? '<div class="leitura-linha"><label>Velocidade da voz' +
          '<input type="range" class="leitura-voz-vel" min="0.5" max="2" step="0.25" aria-label="Velocidade da voz"></label>' +
          '<output class="leitura-voz-valor" aria-live="polite"></output>' +
          '<button type="button" class="leitura-parar" hidden>⏹ Parar de ouvir</button></div>'
        : "") +
      '<p class="leitura-status" role="status" aria-live="polite">Use Rolar e − / + na barra superior. Para pausar, toque ou arraste a tela.</p>' +
      "</div>";
    alvo.replaceChildren(topo);

    var q = function (s) { return topo.querySelector(s); };
    var painel = q(".leitura-painel"), btnLetra = q(".leitura-letra"),
      btnTema = q(".leitura-tema"), btnContraste = q(".leitura-contraste-btn"),
      btnEspaco = q(".leitura-espaco"), btnRolar = q(".leitura-rolar"),
      btnOuvir = q(".leitura-ouvir"), btnParar = q(".leitura-parar"),
      selRolagem = q(".leitura-rolagem-vel"), valorRolagem = q(".leitura-rolagem-valor"),
      selVoz = q(".leitura-voz-vel"), valorVoz = q(".leitura-voz-valor"),
      status = q(".leitura-status");
    var limpezas = [];
    var ouvir = function (el, ev, fn, opts) {
      if (!el) return;
      el.addEventListener(ev, fn, opts);
      limpezas.push(function () { el.removeEventListener(ev, fn, opts); });
    };

    function rotulos() {
      btnTema.textContent = prefs.tema === "escuro" ? "☀ Claro" : "◐ Tema";
      btnContraste.setAttribute("aria-pressed", String(prefs.contraste));
      btnEspaco.setAttribute("aria-pressed", String(prefs.espaco === "amplo"));
      selRolagem.value = prefs.rolagem;
      valorRolagem.textContent = prefs.rolagem + "px/s";
      selRolagem.setAttribute("aria-valuetext", prefs.rolagem + " pixels por segundo");
      if (selVoz) {
        selVoz.value = prefs.velocidade;
        valorVoz.textContent = String(prefs.velocidade).replace(".", ",") + "×";
      }
    }
    function atualizar() { salvar(); rotulos(); aplicar(); }

    /* Painel Letra: abre e fecha sozinho (2,6s sem interação) */
    var timerFechar = null;
    var fecharPainel = function () {
      painel.classList.add("fechada");
      btnLetra.setAttribute("aria-expanded", "false");
      btnLetra.textContent = "Letra";
    };
    var agendarFechar = function () {
      clearTimeout(timerFechar);
      timerFechar = setTimeout(fecharPainel, 2600);
    };
    ouvir(btnLetra, "click", function () {
      var abrir = painel.classList.contains("fechada");
      painel.classList.toggle("fechada", !abrir);
      topo.classList.remove("oculta");
      btnLetra.setAttribute("aria-expanded", String(abrir));
      btnLetra.textContent = abrir ? "Fechar" : "Letra";
      clearTimeout(timerFechar);
      if (abrir) agendarFechar();
    });
    ouvir(painel, "pointerdown", agendarFechar);
    ouvir(document, "pointerdown", function (e) {
      if (!painel.classList.contains("fechada") && !topo.contains(e.target)) fecharPainel();
    }, { passive: true });
    ouvir(document, "keydown", function (e) {
      if (e.key === "Escape") fecharPainel();
    });

    ouvir(q(".leitura-fonte-menos"), "click", function () {
      prefs.fonte = Math.max(80, prefs.fonte - 10); atualizar(); agendarFechar();
    });
    ouvir(q(".leitura-fonte-mais"), "click", function () {
      prefs.fonte = Math.min(160, prefs.fonte + 10); atualizar(); agendarFechar();
    });
    ouvir(btnTema, "click", function () {
      prefs.tema = prefs.tema === "claro" ? "escuro" : "claro";
      atualizar(); agendarFechar();
      status.textContent = prefs.tema === "escuro" ? "Tema escuro ligado." : "Tema claro ligado.";
    });
    ouvir(btnContraste, "click", function () {
      prefs.contraste = !prefs.contraste; atualizar(); agendarFechar();
      status.textContent = prefs.contraste ? "Contraste alto ligado." : "Contraste normal.";
    });
    ouvir(btnEspaco, "click", function () {
      prefs.espaco = prefs.espaco === "amplo" ? "normal" : "amplo";
      atualizar(); agendarFechar();
      status.textContent = prefs.espaco === "amplo" ? "Espaçamento amplo." : "Espaçamento normal.";
    });

    /* Barra some ao descer, volta ao arrastar para cima */
    var ultimoY = window.scrollY, timerMostrar = null;
    var painelAberto = function () { return !painel.classList.contains("fechada"); };
    var mostrar = function () {
      topo.classList.remove("oculta");
      clearTimeout(timerMostrar);
      timerMostrar = setTimeout(function () {
        if (window.scrollY > 140 && !painelAberto() && !topo.contains(document.activeElement)) {
          topo.classList.add("oculta");
        }
      }, 2600);
    };
    ouvir(window, "scroll", function () {
      var y = window.scrollY;
      if (y < 80) { topo.classList.remove("oculta"); clearTimeout(timerMostrar); }
      else if (y > ultimoY + 8 && !painelAberto() && !rolando) {
        topo.classList.add("oculta"); clearTimeout(timerMostrar);
      } else if (y < ultimoY - 8) mostrar();
      ultimoY = y;
    }, { passive: true });
    ouvir(topo, "pointerdown", function () { clearTimeout(timerMostrar); });
    ouvir(topo, "pointerup", mostrar);

    /* Rolagem automática (Rolar neutro, −/+ grandes) */
    var rolando = false, raf = null, ultimoTempo = null, resto = 0;
    function pararRolar(mensagem, mostrarBarra) {
      if (!rolando && !raf) return;
      rolando = false; ultimoTempo = null; resto = 0;
      if (raf) cancelAnimationFrame(raf);
      raf = null;
      btnRolar.textContent = "▶ Rolar";
      btnRolar.setAttribute("aria-pressed", "false");
      btnRolar.setAttribute("aria-label", "Iniciar rolagem automática da leitura");
      if (mensagem) status.textContent = mensagem;
      if (mostrarBarra !== false) topo.classList.remove("oculta");
    }
    function passo(agora) {
      if (!rolando) return;
      if (ultimoTempo == null) ultimoTempo = agora;
      var delta = Math.min(100, agora - ultimoTempo);
      ultimoTempo = agora;
      resto += (prefs.rolagem * delta) / 1000;
      var mover = Math.floor(resto);
      resto -= mover;
      if (mover) window.scrollBy(0, mover);
      if (window.scrollY + window.innerHeight >= document.documentElement.scrollHeight - 2) {
        pararRolar("Fim da página. Rolagem automática pausada.");
        return;
      }
      raf = requestAnimationFrame(passo);
    }
    function iniciarRolar() {
      if (window.scrollY + window.innerHeight >= document.documentElement.scrollHeight - 2) {
        status.textContent = "Você já está no fim da página. Volte um pouco para rolar de novo.";
        return;
      }
      rolando = true; ultimoTempo = null; resto = 0;
      btnRolar.textContent = "⏸ Pausar";
      btnRolar.setAttribute("aria-pressed", "true");
      btnRolar.setAttribute("aria-label", "Pausar rolagem automática da leitura");
      status.textContent = "Rolando sozinho a " + prefs.rolagem +
        " pixels por segundo. Toque ou arraste a tela para pausar.";
      raf = requestAnimationFrame(passo);
    }
    ouvir(btnRolar, "click", function () {
      if (rolando) pararRolar("Rolagem automática pausada."); else iniciarRolar();
    });
    function definirRolagem(v) {
      prefs.rolagem = Math.min(120, Math.max(10, v));
      atualizar();
      status.textContent = (rolando ? "Rolando sozinho a " : "Velocidade da rolagem: ") +
        prefs.rolagem + " pixels por segundo.";
    }
    ouvir(q(".leitura-rolar-menos"), "click", function () { definirRolagem(prefs.rolagem - 10); });
    ouvir(q(".leitura-rolar-mais"), "click", function () { definirRolagem(prefs.rolagem + 10); });
    ouvir(selRolagem, "input", function () { definirRolagem(+selRolagem.value); agendarFechar(); });
    var pausarPorToque = function (e) {
      if (!rolando || (e.target.closest && e.target.closest(".leitura-topo"))) return;
      pararRolar("Rolagem pausada pelo seu toque. Toque em Rolar na barra superior para continuar.");
    };
    ouvir(document, "pointerdown", pausarPorToque, { passive: true });
    ouvir(document, "touchstart", pausarPorToque, { passive: true });
    ouvir(window, "wheel", pausarPorToque, { passive: true });
    ouvir(document, "keydown", function (e) {
      if (rolando && ["ArrowDown", "ArrowUp", "PageDown", "PageUp", "Home", "End", " "].includes(e.key) &&
          !(e.target.closest && e.target.closest(".leitura-topo"))) {
        pararRolar("Rolagem pausada pelo teclado. Toque em Rolar na barra superior para continuar.");
      }
    });
    ouvir(document, "visibilitychange", function () {
      if (document.hidden) pararRolar("Rolagem pausada porque a página saiu da tela.");
    });

    /* Ouvir (TTS) em destaque no final da barra */
    var partes = [], parteAtual = 0;
    function rotuloOuvir() {
      if (!btnOuvir) return;
      var falando = "speechSynthesis" in window && (speechSynthesis.speaking || speechSynthesis.pending);
      btnOuvir.textContent = falando && speechSynthesis.paused ? "▶ Seguir"
        : falando ? "⏸ Pausar" : "🔊 Ouvir";
      if (btnParar) btnParar.hidden = !falando;
    }
    function falarDesde(inicio) {
      speechSynthesis.cancel();
      parteAtual = inicio;
      partes.slice(inicio).forEach(function (parte, i) {
        var u = new SpeechSynthesisUtterance(parte.trim());
        u.lang = "pt-BR";
        u.rate = prefs.velocidade;
        var voz = speechSynthesis.getVoices().find(function (v) {
          return v.lang && v.lang.toLowerCase().startsWith("pt");
        });
        if (voz) u.voice = voz;
        u.onend = function () { parteAtual = inicio + i + 1; rotuloOuvir(); };
        u.onerror = rotuloOuvir;
        speechSynthesis.speak(u);
      });
      setTimeout(rotuloOuvir, 60);
    }
    if (btnOuvir) {
      ouvir(btnOuvir, "click", function () {
        if (speechSynthesis.speaking && !speechSynthesis.paused) {
          speechSynthesis.pause(); rotuloOuvir(); return;
        }
        if (speechSynthesis.paused) { speechSynthesis.resume(); rotuloOuvir(); return; }
        var texto = opcoes.obterTexto ? String(opcoes.obterTexto() || "") : "";
        texto = texto.replace(/\s+/g, " ").trim();
        if (!texto) { status.textContent = "Não há texto para ouvir nesta tela."; return; }
        partes = texto.match(/[^.!?]+[.!?]+|[^.!?]+$/g) || [texto];
        falarDesde(0);
      });
    }
    if (btnParar) {
      ouvir(btnParar, "click", function () {
        speechSynthesis.cancel(); parteAtual = 0; rotuloOuvir(); agendarFechar();
      });
    }
    if (selVoz) {
      ouvir(selVoz, "input", function () {
        prefs.velocidade = +selVoz.value;
        atualizar(); agendarFechar();
        if ((speechSynthesis.speaking || speechSynthesis.paused) && partes.length) {
          falarDesde(Math.min(parteAtual, partes.length - 1));
        }
      });
    }

    window.__leituraAcessivelLimpar = function () {
      pararRolar("", false);
      clearTimeout(timerFechar); clearTimeout(timerMostrar);
      if ("speechSynthesis" in window) speechSynthesis.cancel();
      limpezas.forEach(function (fn) { fn(); });
      window.__leituraAcessivelLimpar = null;
    };
    /* SPA: ao trocar de rota, parar rolagem/voz da leitura anterior */
    ouvir(window, "hashchange", function () {
      pararRolar("", false);
      if ("speechSynthesis" in window) speechSynthesis.cancel();
      rotuloOuvir();
    });

    rotulos();
    aplicar();
    mostrar();
    return { prefs: prefs, aplicar: aplicar, topo: topo };
  }

  window.LeituraAcessivel = { montar: montar };
})();
