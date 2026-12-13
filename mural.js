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
    if (lista.length) {
      // dois formatos: post (1080x1350) e story (1080x1920)
      const linhaFoto = H("div", { class: "linha-foto" }, caixa);
      [["post", "foto para post"], ["story", "foto para story"]].forEach(([fmt, txt]) => {
        const b = H("button", { class: "botao principal foto", type: "button", texto: txt, "data-formato": fmt }, linhaFoto);
        b.addEventListener("click", () => { if (!b.dataset.pronta) fotoConstelacao(lista, caixa, b, fmt); });
      });
    }
    const ceu = H("div", { class: "ceu" }, caixa);
    const cartao = H("div", { class: "cartao-frase", hidden: "" }, caixa);
    // céu maior quando tem mais gente
    ceu.style.height = Math.min(480, Math.max(300, 150 + lista.length * 13)) + "px";
    const cw = ceu.clientWidth || 440, chh = ceu.clientHeight || 300;
    const lay = constelacao(lista, { x: cw * .08, y: chh * .07, w: cw * .84, h: chh * .8 }, cw < 400 ? 54 : 62, 1.9);
    let svg = `<svg class="linhas-ceu" viewBox="0 0 ${cw} ${chh}" aria-hidden="true">`;
    lay.linhas.forEach(([a1, b1], k) => {
      const p = lay.pts[a1], q = lay.pts[b1];
      svg += `<line x1="${p.x.toFixed(1)}" y1="${p.y.toFixed(1)}" x2="${q.x.toFixed(1)}" y2="${q.y.toFixed(1)}" pathLength="1" style="animation-delay:${(k * .12).toFixed(2)}s"/>`;
    });
    ceu.insertAdjacentHTML("afterbegin", svg + "</svg>");
    lista.forEach((item, i) => {
      const pt = lay.pts[i];
      const x = (pt.x / cw * 100).toFixed(2), y = (pt.y / chh * 100).toFixed(2);
      const b = H("button", { class: "pontinho", type: "button", style: `left:${x}%;top:${y}%;--d:${(i % 7) * .4}s;--k:${(.85 + brilhoDe(item.nome) * .35).toFixed(2)}`, "aria-label": "Frase de " + item.nome }, ceu);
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

  // ── foto da constelação (post do Instagram, 1080x1350) ──
  // mesma posição de cada estrela do mural; linhas ligam as estrelas mais próximas
  function posicao(item, i) {
    let hsh = 0; for (const ch of item.nome + i) hsh = (hsh * 31 + ch.charCodeAt(0)) >>> 0;
    return [(6 + (hsh % 880) / 10) / 100, (8 + ((hsh >>> 10) % 820) / 10) / 100];
  }

  // monta a constelação dentro de uma área: posição fixa por nome, afasta quem
  // ficou perto demais (ry pesa mais o vertical, porque o nome fica embaixo)
  // e liga as estrelas pela árvore mínima (Prim), como constelação de verdade
  function constelacao(lista, A, MIN, ry) {
    const pts = lista.map((it, i) => { const p = posicao(it, i); return { x: A.x + p[0] * A.w, y: A.y + p[1] * A.h, nome: it.nome.split(" ")[0], i }; });
    for (let volta = 0; volta < 120; volta++) {
      let mexeu = false;
      for (let a = 0; a < pts.length; a++) for (let b = a + 1; b < pts.length; b++) {
        const dx = pts[b].x - pts[a].x, dy = (pts[b].y - pts[a].y) * ry, d = Math.hypot(dx, dy) || 1;
        if (d < MIN) {
          const f = (MIN - d) / 2 / d; mexeu = true;
          pts[a].x -= dx * f; pts[b].x += dx * f; pts[a].y -= dy * f / ry; pts[b].y += dy * f / ry;
        }
      }
      for (const p of pts) { p.x = Math.max(A.x, Math.min(A.x + A.w, p.x)); p.y = Math.max(A.y, Math.min(A.y + A.h, p.y)); }
      if (!mexeu) break;
    }
    const linhas = [];
    if (pts.length > 1) {
      const dentro = [0], fora = pts.map((_, i) => i).slice(1);
      while (fora.length) {
        let melhor = null;
        for (const a of dentro) for (const b of fora) {
          const d = Math.hypot(pts[a].x - pts[b].x, pts[a].y - pts[b].y);
          if (!melhor || d < melhor[2]) melhor = [a, b, d];
        }
        linhas.push([melhor[0], melhor[1]]);
        dentro.push(melhor[1]); fora.splice(fora.indexOf(melhor[1]), 1);
      }
    }
    return { pts, linhas };
  }

  function pts_min(n) { return n > 30 ? 95 : 135; }

  // brilho de cada estrela: sempre igual para o mesmo nome (0 a 1)
  function brilhoDe(nome) { let h = 7; for (const ch of nome) h = (h * 33 + ch.charCodeAt(0)) >>> 0; return (h % 100) / 100; }

  async function fotoConstelacao(lista, caixa, bt, formato) {
    const story = formato === "story";
    bt.disabled = true; bt.textContent = "montando a foto...";
    try { if (document.fonts) await Promise.all([document.fonts.load("700 90px Caveat"), document.fonts.load("40px 'Patrick Hand'")]); } catch (e) {}
    const W = 1080, Hh = story ? 1920 : 1350;
    // story: o Instagram cobre ~250px em cima e ~300px embaixo, então tudo desce
    const T = story ? 300 : 0;
    const cv = document.createElement("canvas"); cv.width = W; cv.height = Hh;
    const g = cv.getContext("2d");
    // céu
    let gr = g.createRadialGradient(W * .5, Hh * 1.05, 50, W * .5, Hh * .6, Hh);
    gr.addColorStop(0, "#4a7cb8"); gr.addColorStop(.45, "#1d3a66"); gr.addColorStop(1, "#0b1730");
    g.fillStyle = gr; g.fillRect(0, 0, W, Hh);
    // faixa de via láctea
    g.save(); g.translate(W / 2, Hh / 2); g.rotate(-.5);
    gr = g.createLinearGradient(0, -170, 0, 170);
    gr.addColorStop(0, "rgba(255,255,255,0)"); gr.addColorStop(.5, "rgba(200,215,255,.10)"); gr.addColorStop(1, "rgba(255,255,255,0)");
    g.fillStyle = gr; g.fillRect(-W, -170, W * 2, 340); g.restore();
    // nebulosas bem leves (roxo e verde-água)
    for (const [nx, ny, nr, cor] of [[.18, .3, 420, "120,90,200"], [.85, .62, 460, "70,170,190"], [.4, .92, 380, "150,110,210"]]) {
      gr = g.createRadialGradient(W * nx, Hh * ny, 0, W * nx, Hh * ny, nr);
      gr.addColorStop(0, `rgba(${cor},.13)`); gr.addColorStop(1, `rgba(${cor},0)`);
      g.fillStyle = gr; g.fillRect(0, 0, W, Hh);
    }
    // estrelinhas de fundo (sempre iguais)
    let semente = 7; const r = () => (semente = (semente * 16807) % 2147483647) / 2147483647;
    for (let i = 0; i < 420; i++) {
      const tam = r() < .9 ? r() * 1.4 + .3 : r() * 2.2 + 1;
      g.fillStyle = `rgba(255,${235 + r() * 20 | 0},${210 + r() * 45 | 0},${.25 + r() * .6})`;
      g.beginPath(); g.arc(r() * W, r() * Hh, tam, 0, 7); g.fill();
    }
    // estrela cadente
    gr = g.createLinearGradient(W * .7, T + 70, W * .9, T + 20);
    gr.addColorStop(0, "rgba(255,245,220,0)"); gr.addColorStop(1, "rgba(255,245,220,.8)");
    g.strokeStyle = gr; g.lineWidth = 2.5; g.lineCap = "round";
    g.beginPath(); g.moveTo(W * .7, T + 70); g.lineTo(W * .9, T + 20); g.stroke();
    // área das estrelas da turma
    const A = story ? { x: 110, y: 640, w: W - 220, h: 900 } : { x: 90, y: 300, w: W - 180, h: Hh - 560 };
    const { pts, linhas } = constelacao(lista, A, pts_min(lista.length), 1.6);
    // linhas com brilho suave
    g.lineCap = "round";
    for (const [lw, cor] of [[7, "rgba(255,220,150,.08)"], [1.6, "rgba(255,238,200,.5)"]]) {
      g.strokeStyle = cor; g.lineWidth = lw;
      for (const [a, b] of linhas) { g.beginPath(); g.moveTo(pts[a].x, pts[a].y); g.lineTo(pts[b].x, pts[b].y); g.stroke(); }
    }
    // estrelas: tamanho muda um pouco de pessoa para pessoa
    for (const p of pts) {
      const k = .8 + brilhoDe(p.nome) * .45, R = 48 * k, L = 22 * k;
      gr = g.createRadialGradient(p.x, p.y, 0, p.x, p.y, R);
      gr.addColorStop(0, "rgba(255,240,190,.9)"); gr.addColorStop(.25, "rgba(240,200,110,.32)"); gr.addColorStop(1, "rgba(240,200,110,0)");
      g.fillStyle = gr; g.beginPath(); g.arc(p.x, p.y, R, 0, 7); g.fill();
      // estrela de 4 pontas (curvas finas)
      g.fillStyle = "rgba(255,250,232,.95)"; g.beginPath();
      g.moveTo(p.x, p.y - L); g.quadraticCurveTo(p.x, p.y, p.x + L * .8, p.y); g.quadraticCurveTo(p.x, p.y, p.x, p.y + L);
      g.quadraticCurveTo(p.x, p.y, p.x - L * .8, p.y); g.quadraticCurveTo(p.x, p.y, p.x, p.y - L); g.fill();
      g.fillStyle = "#fffdf4"; g.beginPath(); g.arc(p.x, p.y, 4.5 * k, 0, 7); g.fill();
      g.font = "30px 'Patrick Hand', sans-serif"; g.textAlign = "center";
      g.fillStyle = "rgba(255,240,205,.92)"; g.fillText(p.nome, p.x, p.y + 50);
    }
    // textos
    g.textAlign = "center"; g.shadowColor = "rgba(0,0,0,.45)"; g.shadowBlur = 18;
    g.fillStyle = "#f6e7bf"; g.font = "700 96px Caveat, cursive";
    g.fillText("Constelação da", W / 2, 140 + T); g.fillText("Informática 2", W / 2, 232 + T);
    g.shadowBlur = 0;
    g.fillStyle = "rgba(246,231,191,.75)"; g.font = "36px 'Patrick Hand', sans-serif";
    g.fillText("3INFO2, turma de 2026", W / 2, 282 + T);
    const n = lista.length;
    g.fillStyle = "#f6e7bf"; g.font = "44px 'Patrick Hand', sans-serif";
    g.fillText(`${n} ${n === 1 ? "estrela" : "estrelas"}. Cada uma é alguém da turma.`, W / 2, story ? 1660 : Hh - 170);
    g.fillStyle = "rgba(246,231,191,.7)"; g.font = "32px 'Patrick Hand', sans-serif";
    g.fillText("deixe a sua: francisco12-cpu.github.io/Carta-Aberta", W / 2, story ? 1715 : Hh - 115);
    g.fillStyle = "rgba(246,231,191,.5)"; g.font = "26px 'Patrick Hand', sans-serif";
    g.fillText("feito por Francisco Audir (@filho.af)", W / 2, story ? 1764 : Hh - 62);

    // mostra a foto (segurar o dedo para salvar) e oferece compartilhar/baixar
    const url = cv.toDataURL("image/png");
    // cada formato tem sua própria prévia, logo abaixo dos botões
    let vista = caixa.querySelector(".foto-constelacao." + formato);
    if (!vista) { const l = bt.parentNode; vista = H("div", { class: "foto-constelacao " + formato }); l.parentNode.insertBefore(vista, l.nextSibling); }
    vista.innerHTML = "";
    H("img", { src: url, alt: "Constelação da Informática 2" }, vista);
    H("p", { class: "painel-aviso", texto: "Se o botão não funcionar, segure o dedo na foto e salve." }, vista);
    vista.scrollIntoView({ behavior: "smooth", block: "start" });
    bt.disabled = false;
    const nomeArq = "constelacao-info2-" + formato + ".png";
    // arquivo pronto ANTES do toque: o iPhone só deixa compartilhar logo depois do toque
    const bin = atob(url.split(",")[1]), bytes = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
    let arq = null;
    try { arq = new File([bytes], nomeArq, { type: "image/png" }); } catch (e) {}
    const baixar = () => { const a = H("a", { href: url, download: nomeArq }, document.body); a.click(); a.remove(); };
    bt.onclick = () => {
      if (arq && navigator.canShare && navigator.canShare({ files: [arq] })) {
        navigator.share({ files: [arq], title: "Constelação da Informática 2" }).catch((e) => { if (!e || e.name !== "AbortError") baixar(); });
      } else baixar();
    };
    bt.dataset.pronta = "1";
    bt.textContent = (arq && navigator.canShare && navigator.canShare({ files: [arq] })) ? ("compartilhar " + formato) : ("baixar " + formato);
  }

  return { abrirFormulario, abrirMural, fotoConstelacao };
})();
