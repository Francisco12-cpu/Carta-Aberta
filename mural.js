"use strict";
// ─────────────────────────────────────────────────────────────
// Mural da turma: cada pessoa deixa uma frase e assina com o dedo.
// Cada frase vira um pontinho de luz no céu. Tocar no pontinho mostra
// a frase e a assinatura se desenhando de novo.
// Guarda no Supabase (config.js). Aparece na hora, sem aprovação.
// ─────────────────────────────────────────────────────────────
const Mural = (() => {
  const ligado = () => !!(MURAL.url && MURAL.chave);
  const aberto = () => { const t = Date.now(); return t >= Date.parse(MURAL.abre) && t <= Date.parse(MURAL.fecha); };
  const cab = () => ({ apikey: MURAL.chave, Authorization: "Bearer " + MURAL.chave, "Content-Type": "application/json" });

  // ── painel por cima da carta ──
  function painel(titulo) {
    const p = $("#painel");
    p.innerHTML = "";
    p.hidden = false;
    const caixa = H("div", { class: "painel-caixa", role: "dialog", "aria-modal": "true", "aria-label": titulo }, p);
    const fechar = H("button", { class: "painel-fechar", type: "button", "aria-label": "Fechar", texto: "fechar" }, caixa);
    fechar.addEventListener("click", () => { p.hidden = true; p.innerHTML = ""; });
    H("h2", { class: "painel-titulo", texto: titulo }, caixa);
    return caixa;
  }
  function aviso(caixa, texto) { H("p", { class: "painel-aviso", texto }, caixa); }

  // ── assinatura com o dedo: guarda só os pontos (poucos KB) ──
  function blocoAssinatura(pai) {
    const cv = H("canvas", { class: "assinar", "aria-label": "Espaço para assinar com o dedo" }, pai);
    const g = cv.getContext("2d");
    const tracos = [];
    let atual = null, total = 0;
    function medir() {
      const r = cv.getBoundingClientRect();
      cv.width = r.width; cv.height = r.height;
      g.lineCap = "round"; g.lineJoin = "round"; g.lineWidth = 2.6; g.strokeStyle = "#1d2f52";
      redesenhar(tracos, g, cv.width, cv.height, 1);
    }
    requestAnimationFrame(medir);
    const ponto = (ev) => { const r = cv.getBoundingClientRect(); return [+((ev.clientX - r.left) / r.width).toFixed(3), +((ev.clientY - r.top) / r.height).toFixed(3)]; };
    const comeca = (ev) => { atual = [ponto(ev)]; tracos.push(atual); };
    const move = (ev) => {
      if (!atual || total > 900) return;
      const p = ponto(ev), a = atual[atual.length - 1];
      if (Math.hypot(p[0] - a[0], p[1] - a[1]) < .006) return;
      atual.push(p); total++;
      g.beginPath(); g.moveTo(a[0] * cv.width, a[1] * cv.height); g.lineTo(p[0] * cv.width, p[1] * cv.height); g.stroke();
    };
    const soltar = () => { atual = null; };
    if (window.PointerEvent) {
      cv.addEventListener("pointerdown", (ev) => { try { cv.setPointerCapture(ev.pointerId); } catch (e) {} comeca(ev); });
      cv.addEventListener("pointermove", move);
      cv.addEventListener("pointerup", soltar); cv.addEventListener("pointercancel", soltar);
    } else {
      // iPhone antigo: só eventos de toque e mouse
      cv.addEventListener("touchstart", (ev) => { ev.preventDefault(); comeca(ev.touches[0]); }, { passive: false });
      cv.addEventListener("touchmove", (ev) => { ev.preventDefault(); move(ev.touches[0]); }, { passive: false });
      cv.addEventListener("touchend", soltar);
      cv.addEventListener("mousedown", comeca); cv.addEventListener("mousemove", (ev) => { if (ev.buttons) move(ev); }); addEventListener("mouseup", soltar);
    }
    return {
      tracos,
      limpar() { tracos.length = 0; total = 0; g.clearRect(0, 0, cv.width, cv.height); },
      vazio: () => tracos.reduce((s, t) => s + t.length, 0) < 4,
    };
  }

  function guardado() { try { return localStorage.getItem("muralEnviado"); } catch (e) { return null; } }

  // desenha uma assinatura (fracao de 0 a 1 = até onde já foi desenhada)
  function redesenhar(tracos, g, w, h, fracao) {
    const tot = tracos.reduce((s, t) => s + t.length, 0);
    let falta = Math.floor(tot * fracao);
    g.clearRect(0, 0, w, h);
    for (const t of tracos) {
      if (falta <= 0) break;
      g.beginPath();
      t.slice(0, falta).forEach(([x, y], i) => (i ? g.lineTo(x * w, y * h) : g.moveTo(x * w, y * h)));
      g.stroke();
      falta -= t.length;
    }
  }
  function animarAssinatura(cv, tracos) {
    const g = cv.getContext("2d");
    const r = cv.getBoundingClientRect();
    cv.width = r.width; cv.height = r.height;
    g.lineCap = "round"; g.lineJoin = "round"; g.lineWidth = 2.4; g.strokeStyle = "#1d2f52";
    const t0 = performance.now();
    const passo = (t) => {
      const f = Math.min(1, (t - t0) / 1800);
      redesenhar(tracos, g, cv.width, cv.height, f);
      if (f < 1) requestAnimationFrame(passo);
    };
    requestAnimationFrame(passo);
  }

  // ── formulário: nome, frase e assinatura ──
  function abrirFormulario() {
    const caixa = painel("Deixe sua frase");
    if (!ligado()) return aviso(caixa, "O mural abre em breve. Volte aqui mais tarde para deixar sua frase e sua assinatura.");
    if (!aberto()) return aviso(caixa, "O mural não está aceitando frases agora. Mas você ainda pode ver o que a turma deixou.");
    if (guardado()) aviso(caixa, "Você já mandou uma frase deste aparelho. Se mandar outra, as duas aparecem.");

    const form = H("form", { class: "form-mural" }, caixa);
    H("label", { for: "mNome", texto: "Quem é você?" }, form);
    const sel = H("select", { id: "mNome", required: "" }, form);
    H("option", { value: "", texto: "escolha seu nome" }, sel);
    NOMES_TURMA.forEach((n) => H("option", { value: n, texto: n }, sel));
    H("option", { value: "outro", texto: "outra pessoa (professor, amigo...)" }, sel);
    const outro = H("input", { id: "mOutro", type: "text", maxlength: "40", placeholder: "seu nome", hidden: "" }, form);
    sel.addEventListener("change", () => { outro.hidden = sel.value !== "outro"; });

    H("label", { for: "mFrase", texto: "Sua frase para a turma" }, form);
    const frase = H("textarea", { id: "mFrase", maxlength: "160", rows: "3", required: "", placeholder: "uma frase, uma lembrança, uma piada interna..." }, form);
    const cont = H("span", { class: "contagem", texto: "0 / 160" }, form);
    frase.addEventListener("input", () => { cont.textContent = `${frase.value.length} / 160`; });

    H("span", { class: "rotulo", texto: "Sua assinatura (com o dedo)" }, form);
    const ass = blocoAssinatura(form);
    const linha = H("div", { class: "form-botoes" }, form);
    const bLimpar = H("button", { type: "button", class: "botao", texto: "apagar assinatura" }, linha);
    const bEnviar = H("button", { type: "submit", class: "botao principal", texto: "enviar" }, linha);
    const status = H("p", { class: "painel-aviso", role: "status" }, form);
    bLimpar.addEventListener("click", () => ass.limpar());

    form.addEventListener("submit", async (ev) => {
      ev.preventDefault();
      const nome = (sel.value === "outro" ? outro.value : sel.value).trim();
      if (!nome) return (status.textContent = "Escolha seu nome na lista.");
      if (frase.value.trim().length < 2) return (status.textContent = "Escreva sua frase.");
      if (ass.vazio()) return (status.textContent = "Assine no quadrinho com o dedo.");
      bEnviar.disabled = true; status.textContent = "enviando...";
      try {
        const r = await fetch(`${MURAL.url}/rest/v1/mural`, {
          method: "POST", headers: { ...cab(), Prefer: "return=minimal" },
          body: JSON.stringify({ nome, frase: frase.value.trim(), traco: ass.tracos }),
        });
        if (!r.ok) throw new Error(r.status);
        try { localStorage.setItem("muralEnviado", "1"); } catch (e) {}
        form.innerHTML = "";
        aviso(form, "Enviado. Sua frase já está no mural. Obrigado.");
        Som.sinos();
      } catch (e) {
        bEnviar.disabled = false;
        status.textContent = "Não consegui enviar. Confira a internet e toque em enviar de novo.";
      }
    });
  }

  // ── o mural: um céu com um pontinho para cada frase ──
  async function abrirMural() {
    const caixa = painel("O céu da Informática 2");
    if (!ligado()) return aviso(caixa, "O mural abre em breve. Volte aqui mais tarde.");
    const status = H("p", { class: "painel-aviso", texto: "carregando..." }, caixa);
    let lista = [];
    try {
      const r = await fetch(`${MURAL.url}/rest/v1/mural?select=nome,frase,traco,criado_em&aprovado=eq.true&order=criado_em.asc`, { headers: cab() });
      if (!r.ok) throw new Error(r.status);
      lista = await r.json();
    } catch (e) {
      status.textContent = "Não consegui carregar o mural. Confira a internet e abra de novo.";
      return;
    }
    status.textContent = lista.length ? `${lista.length} ${lista.length === 1 ? "pessoa deixou" : "pessoas deixaram"} um pedacinho aqui. Toque nos pontinhos.` : "Ainda não tem nenhuma frase aprovada. Seja a primeira pessoa.";
    const ceu = H("div", { class: "ceu" }, caixa);
    const cartao = H("div", { class: "cartao-frase", hidden: "" }, caixa);
    lista.forEach((item, i) => {
      // posição fixa para cada nome (sempre no mesmo lugar do céu)
      let hsh = 0; for (const ch of item.nome + i) hsh = (hsh * 31 + ch.charCodeAt(0)) >>> 0;
      const x = 6 + (hsh % 880) / 10, y = 8 + ((hsh >>> 10) % 820) / 10;
      const b = H("button", { class: "pontinho", type: "button", style: `left:${x}%;top:${y}%;--d:${(i % 7) * .4}s`, "aria-label": "Frase de " + item.nome }, ceu);
      H("span", { class: "pontinho-nome", style: `left:${x}%;top:${y}%`, texto: item.nome.split(" ")[0] }, ceu);
      b.addEventListener("click", () => {
        ceu.querySelectorAll(".pontinho.aceso").forEach((p) => p.classList.remove("aceso"));
        b.classList.add("aceso");
        cartao.hidden = false;
        cartao.innerHTML = "";
        H("p", { class: "cartao-texto", texto: item.frase }, cartao);
        const cv = H("canvas", { class: "assinatura-vista", "aria-hidden": "true" }, cartao);
        H("p", { class: "cartao-nome", texto: item.nome }, cartao);
        requestAnimationFrame(() => animarAssinatura(cv, item.traco || []));
        Som.ding(i);
      });
    });
    // todas as assinaturas juntas, como na camisa
    if (lista.length) {
      H("h3", { class: "painel-sub", texto: "Assinaturas" }, caixa);
      const grade = H("div", { class: "grade-assinaturas" }, caixa);
      lista.forEach((item) => {
        const cv = H("canvas", { "aria-label": "Assinatura de " + item.nome }, grade);
        requestAnimationFrame(() => animarAssinatura(cv, item.traco || []));
      });
    }
  }

  return { abrirFormulario, abrirMural };
})();
