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
  // traço com curva suave e espessura de caneta (mais grosso devagar, fino rápido)
  // traco guardado: { r: largura/altura do quadro, t: [[ [x,y], ... ], ...] } (0 a 1)
  const lerTraco = (tr) => (Array.isArray(tr) ? { r: 2.4, t: tr } : (tr && tr.t ? tr : { r: 2.4, t: [] }));

  // desenha os traços em (0,0,w,h). o.fracao = até onde já foi desenhado (0 a 1);
  // o.ajustar = encaixa a assinatura no quadro sem esticar; o.base = espessura
  function tinta(g, traco, w, h, o) {
    const { r, t: tracos } = lerTraco(traco);
    const base = o.base || 3;
    let tx = (x) => x * w, ty = (y) => y * h, esc = 1;
    if (o.ajustar) {
      let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9;
      for (const t of tracos) for (const [x, y] of t) { x0 = Math.min(x0, x * r); x1 = Math.max(x1, x * r); y0 = Math.min(y0, y); y1 = Math.max(y1, y); }
      if (x0 > x1) return;
      const bw = Math.max(x1 - x0, .05), bh = Math.max(y1 - y0, .05), m = .1;
      esc = Math.min(w * (1 - 2 * m) / bw, h * (1 - 2 * m) / bh);
      const ox = (w - bw * esc) / 2 - x0 * esc, oy = (h - bh * esc) / 2 - y0 * esc;
      tx = (x) => ox + x * r * esc; ty = (y) => oy + y * esc;
    }
    const tot = tracos.reduce((s, t) => s + t.length, 0);
    let falta = Math.floor(tot * (o.fracao == null ? 1 : o.fracao));
    g.lineCap = "round"; g.lineJoin = "round";
    for (const t of tracos) {
      if (falta <= 0) break;
      const n = Math.min(t.length, falta);
      const P = t.slice(0, n).map(([x, y]) => [tx(x), ty(y)]);
      if (n === 1) { g.fillStyle = g.strokeStyle; g.beginPath(); g.arc(P[0][0], P[0][1], base * .6, 0, 7); g.fill(); }
      let lw = base, ax = P[0][0], ay = P[0][1];
      for (let i = 1; i < n; i++) {
        const [px, py] = P[i - 1], [qx, qy] = P[i];
        const d = Math.hypot(qx - px, qy - py) / Math.max(w, h) * 300;
        lw = lw * .65 + base * Math.max(.5, Math.min(1.35, 1.45 - d / 14)) * .35;
        const mx = (px + qx) / 2, my = (py + qy) / 2;
        g.lineWidth = lw; g.beginPath(); g.moveTo(ax, ay);
        if (i === n - 1) { g.quadraticCurveTo(px, py, qx, qy); } else g.quadraticCurveTo(px, py, mx, my);
        g.stroke(); ax = mx; ay = my;
      }
      falta -= t.length;
    }
  }

  // canvas nítido em tela de celular (retina)
  function nitido(cv) {
    const r = cv.getBoundingClientRect(), dpr = Math.min(window.devicePixelRatio || 1, 2.5);
    cv.width = Math.round(r.width * dpr); cv.height = Math.round(r.height * dpr);
    const g = cv.getContext("2d"); g.setTransform(dpr, 0, 0, dpr, 0, 0);
    return { g, w: r.width, h: r.height };
  }

  function blocoAssinatura(pai) {
    const caixa = H("div", { class: "assinar-caixa" }, pai);
    const cv = H("canvas", { class: "assinar", "aria-label": "Espaço para assinar com o dedo" }, caixa);
    const dica = H("span", { class: "assinar-dica", "aria-hidden": "true", texto: "assine aqui" }, caixa);
    const tracos = [];
    let atual = null, total = 0, M = null, pedido = false;
    const pintar = () => {
      pedido = false;
      M.g.clearRect(0, 0, M.w, M.h); M.g.strokeStyle = "#1d2f52";
      tinta(M.g, { r: M.w / M.h, t: tracos }, M.w, M.h, { base: 3.2 });
    };
    const pedir = () => { if (!pedido) { pedido = true; requestAnimationFrame(pintar); } };
    requestAnimationFrame(() => { M = nitido(cv); pintar(); });
    addEventListener("resize", () => { if (cv.isConnected) { M = nitido(cv); pintar(); } });
    const ponto = (ev) => { const r = cv.getBoundingClientRect(); return [+((ev.clientX - r.left) / r.width).toFixed(4), +((ev.clientY - r.top) / r.height).toFixed(4)]; };
    const comeca = (ev) => { atual = [ponto(ev)]; tracos.push(atual); dica.hidden = true; pedir(); };
    const junta = (ev) => {
      if (!atual || total > 1500) return;
      const p = ponto(ev), a = atual[atual.length - 1];
      if (Math.hypot(p[0] - a[0], p[1] - a[1]) < .0035) return;
      atual.push(p); total++;
    };
    const move = (ev) => {
      if (!atual) return;
      // pontos "escondidos" entre um quadro e outro: traço rápido fica liso
      let lista = null;
      try { if (ev.getCoalescedEvents) lista = ev.getCoalescedEvents(); } catch (e) {}
      if (lista && lista.length) lista.forEach(junta); else junta(ev);
      pedir();
    };
    const soltar = () => { atual = null; };
    if (window.PointerEvent) {
      cv.addEventListener("pointerdown", (ev) => { ev.preventDefault(); try { cv.setPointerCapture(ev.pointerId); } catch (e) {} comeca(ev); });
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
      traco: () => ({ r: +(M ? M.w / M.h : 2.4).toFixed(3), t: tracos }),
      desfazer() { const t = tracos.pop(); if (t) total -= t.length; if (!tracos.length) dica.hidden = false; pedir(); },
      limpar() { tracos.length = 0; total = 0; dica.hidden = false; pedir(); },
      vazio: () => tracos.reduce((s, t) => s + t.length, 0) < 4,
    };
  }

  function guardado() { try { return localStorage.getItem("muralEnviado"); } catch (e) { return null; } }

  // a assinatura se desenha de novo, encaixada no quadro
  function animarAssinatura(cv, traco, cor) {
    const M = nitido(cv);
    const base = Math.max(1.6, Math.min(3, M.w / 120));
    const t0 = performance.now();
    const passo = (t) => {
      const f = Math.min(1, (t - t0) / 1800);
      M.g.clearRect(0, 0, M.w, M.h); M.g.strokeStyle = cor || "#1d2f52";
      tinta(M.g, traco, M.w, M.h, { fracao: f, ajustar: true, base });
      if (f < 1) requestAnimationFrame(passo);
    };
    requestAnimationFrame(passo);
  }

  // quantos dias faltam para o mural parar de aceitar frases
  function faltam() {
    const d = Math.ceil((Date.parse(MURAL.fecha) - Date.now()) / 864e5);
    const dia = new Date(MURAL.fecha).toLocaleDateString("pt-BR", { day: "numeric", month: "long" });
    return d > 1 ? `O mural recebe frases até ${dia}. Faltam ${d} dias.` : d === 1 ? `O mural fecha amanhã, ${dia}.` : "";
  }

  // ── formulário: nome, frase e assinatura ──
  function abrirFormulario() {
    const caixa = painel("Deixe sua frase");
    if (!ligado()) return aviso(caixa, "O mural abre em breve. Volte aqui mais tarde para deixar sua frase e sua assinatura.");
    if (!aberto()) return aviso(caixa, "O mural não está aceitando frases agora. Mas você ainda pode ver o que a turma deixou.");
    if (guardado()) aviso(caixa, "Você já mandou uma frase deste aparelho. Se mandar outra, as duas aparecem.");
    if (faltam()) aviso(caixa, faltam());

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
    const bDesfazer = H("button", { type: "button", class: "botao", texto: "desfazer" }, linha);
    const bLimpar = H("button", { type: "button", class: "botao", texto: "apagar" }, linha);
    const bEnviar = H("button", { type: "submit", class: "botao principal", texto: "enviar" }, linha);
    const status = H("p", { class: "painel-aviso", role: "status" }, form);
    bLimpar.addEventListener("click", () => ass.limpar());
    bDesfazer.addEventListener("click", () => ass.desfazer());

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
          body: JSON.stringify({ nome, frase: frase.value.trim(), traco: ass.traco() }),
        });
        if (!r.ok) throw new Error(r.status);
        try { localStorage.setItem("muralEnviado", "1"); localStorage.setItem("muralNome", nome); } catch (e) {}
        form.innerHTML = "";
        aviso(form, "Enviado. Sua frase já está no mural. Obrigado.");
        setTimeout(() => abrirMural(), 1400);   // leva direto ao céu, com a sua estrela acesa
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
    try { Som.iniciar(); } catch (e) {}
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
    if (aberto() && faltam()) aviso(caixa, faltam());
    if (lista.length) {
      // dois formatos: post (1080x1350) e story (1080x1920)
      const linhaFoto = H("div", { class: "linha-foto" }, caixa);
      [["post", "foto para post"], ["story", "foto para story"]].forEach(([fmt, txt]) => {
        const b = H("button", { class: "botao principal foto", type: "button", texto: txt, "data-formato": fmt }, linhaFoto);
        b.addEventListener("click", () => { if (!b.dataset.pronta) fotoConstelacao(lista, caixa, b, fmt); });
      });
      // vídeo passeando de estrela em estrela + modo apresentação (telão)
      const linhaVideo = H("div", { class: "linha-foto" }, caixa);
      const porEstrela = (r) => Math.round(4 + lista.length * (r ? 2.6 : 4.4) + 6);
      const bV1 = H("button", { class: "botao principal foto", type: "button", texto: `vídeo rápido (${porEstrela(true)} s)` }, linhaVideo);
      const bV2 = H("button", { class: "botao principal foto", type: "button", texto: `vídeo completo (${porEstrela(false)} s)` }, linhaVideo);
      const bAp = H("button", { class: "botao", type: "button", texto: "modo apresentação" }, linhaVideo);
      bV1.addEventListener("click", () => gravarVideo(lista, true, bV1));
      bV2.addEventListener("click", () => gravarVideo(lista, false, bV2));
      bAp.addEventListener("click", () => apresentar(lista));
    }
    const ceu = H("div", { class: "ceu" }, caixa);
    const cartao = H("div", { class: "cartao-frase", hidden: "" }, caixa);
    // céu maior quando tem mais gente
    ceu.style.height = Math.min(480, Math.max(300, 150 + lista.length * 13)) + "px";
    const cw = ceu.clientWidth || 440, chh = ceu.clientHeight || 300;
    const lay = constelacao(lista, { x: cw * .07, y: chh * .07, w: cw * .86, h: chh * .84 }, { fonte: 13, raio: 13, folga: cw * .06 });
    let svg = `<svg class="linhas-ceu" viewBox="0 0 ${cw} ${chh}" aria-hidden="true">`;
    lay.linhas.forEach(([a1, b1], k) => {
      const p = lay.pts[a1], q = lay.pts[b1];
      svg += `<line x1="${p.x.toFixed(1)}" y1="${p.y.toFixed(1)}" x2="${q.x.toFixed(1)}" y2="${q.y.toFixed(1)}" pathLength="1" style="animation-delay:${(k * .12).toFixed(2)}s"/>`;
    });
    ceu.insertAdjacentHTML("afterbegin", svg + "</svg>");
    H("span", { class: "cadente", "aria-hidden": "true" }, ceu);
    // um "plim" suave enquanto as primeiras linhas se desenham
    lay.linhas.slice(0, 8).forEach((_, k) => setTimeout(() => { try { Som.ding(k); } catch (e) {} }, 300 + k * 240));
    let meu = null; try { meu = localStorage.getItem("muralNome"); } catch (e) {}
    const minha = meu ? lista.map((it) => it.nome).lastIndexOf(meu) : -1;
    lista.forEach((item, i) => {
      const pt = lay.pts[i];
      const x = (pt.x / cw * 100).toFixed(2), y = (pt.y / chh * 100).toFixed(2);
      const b = H("button", { class: "pontinho", type: "button", style: `left:${x}%;top:${y}%;--d:${(i % 7) * .4}s;--a:${(i * .09).toFixed(2)}s;--k:${(.85 + brilhoDe(item.nome) * .35).toFixed(2)}`, "aria-label": "Frase de " + item.nome }, ceu);
      const eu = i === minha;
      H("span", { class: "pontinho-nome" + (eu ? " meu-nome" : ""), style: `left:${(pt.nx / cw * 100).toFixed(2)}%;top:${(pt.ny / chh * 100).toFixed(2)}%;--a:${(i * .09).toFixed(2)}s`, texto: item.nome.split(" ")[0] + (eu ? " (você)" : "") }, ceu);
      if (eu) b.classList.add("minha");
      b.addEventListener("click", () => {
        ceu.querySelectorAll(".pontinho.aceso").forEach((p) => p.classList.remove("aceso"));
        b.classList.add("aceso");
        cartao.hidden = false;
        cartao.innerHTML = "";
        H("p", { class: "cartao-texto", texto: item.frase }, cartao);
        const cv = H("canvas", { class: "assinatura-vista", "aria-hidden": "true" }, cartao);
        H("p", { class: "cartao-nome", texto: item.nome }, cartao);
        requestAnimationFrame(() => animarAssinatura(cv, item.traco || []));
        const bE = H("button", { class: "botao principal foto", type: "button", texto: "foto desta estrela" }, cartao);
        bE.addEventListener("click", () => { if (!bE.dataset.pronta) fotoEstrela(item, bE); });
        try { Som.ding(i); } catch (e) {}
      });
    });
    // link que abre direto no mural (para bio ou grupo)
    const bLink = H("button", { class: "botao link-mural", type: "button", texto: "copiar link do mural" }, caixa);
    bLink.addEventListener("click", async () => {
      const link = location.origin + location.pathname + "?mural";
      try {
        if (navigator.share && matchMedia("(pointer: coarse)").matches) await navigator.share({ title: "O céu da Informática 2", url: link });
        else if (navigator.clipboard) { await navigator.clipboard.writeText(link); bLink.textContent = "link copiado"; }
        else copiarVelho(link, bLink);
      } catch (e) { if (!e || e.name !== "AbortError") copiarVelho(link, bLink); }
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
  // ── constelação: distribuição, linhas e nomes ──
  // número aleatório que sempre se repete para a mesma semente
  function sorteio(txt) {
    let h = 2166136261; for (const ch of txt) h = Math.imul(h ^ ch.charCodeAt(0), 16777619) >>> 0;
    return () => { h = Math.imul(h ^ (h >>> 15), 2246822507) >>> 0; h = Math.imul(h ^ (h >>> 13), 3266489909) >>> 0; return ((h ^= h >>> 16) >>> 0) / 4294967296; };
  }

  // monta a constelação dentro da área A (em pixels):
  // 1) cada pessoa, na ordem em que assinou, vai para o ponto mais longe das outras
  //    entre vários sorteados (fica bem espalhado, sem buraco e sem montinho;
  //    quem já estava não muda de lugar quando chega gente nova)
  // 2) linhas: árvore mínima, cortando as muito compridas (vira várias constelações)
  // 3) nome: embaixo, em cima ou do lado, onde não bate em outro nome, estrela ou linha
  function constelacao(lista, A, o) {
    const fonte = o.fonte, raio = o.raio;
    const pts = [];
    lista.forEach((it, i) => {
      const r = sorteio(it.nome + "|" + i);
      let melhor = null;
      for (let k = 0; k < 40; k++) {
        const x = A.x + r() * A.w, y = A.y + r() * A.h;
        let d = 1e9;
        for (const p of pts) d = Math.min(d, Math.hypot(p.x - x, (p.y - y) * 1.15));
        // borda também conta como vizinho (não gruda na beirada)
        d = Math.min(d, (x - A.x) * 2.2, (A.x + A.w - x) * 2.2, (y - A.y) * 2.2, (A.y + A.h - y) * 2.2);
        if (!melhor || d > melhor[2]) melhor = [x, y, d];
      }
      pts.push({ x: melhor[0], y: melhor[1], nome: it.nome.split(" ")[0], i });
    });
    // linhas: árvore mínima (Prim)
    let linhas = [];
    if (pts.length > 1) {
      const dentro = [0], fora = pts.map((_, i) => i).slice(1);
      while (fora.length) {
        let m = null;
        for (const a of dentro) for (const b of fora) { const d = Math.hypot(pts[a].x - pts[b].x, pts[a].y - pts[b].y); if (!m || d < m[2]) m = [a, b, d]; }
        linhas.push(m); dentro.push(m[1]); fora.splice(fora.indexOf(m[1]), 1);
      }
      // corta as linhas longas demais: a turma vira algumas constelações
      if (pts.length > 7) {
        const ord = linhas.map((l) => l[2]).sort((a, b) => a - b), med = ord[ord.length >> 1];
        linhas = linhas.filter((l) => l[2] <= med * 1.55);
      }
      // ninguém fica sozinho: estrela sem linha liga na vizinha mais perto
      const grau = pts.map(() => 0); linhas.forEach(([a, b]) => { grau[a]++; grau[b]++; });
      pts.forEach((p, i) => {
        if (grau[i]) return;
        let m = null;
        pts.forEach((q, j) => { if (j !== i) { const d = Math.hypot(p.x - q.x, p.y - q.y); if (!m || d < m[1]) m = [j, d]; } });
        if (m) { linhas.push([i, m[0], m[1]]); grau[i]++; grau[m[0]]++; }
      });
    }
    linhas = linhas.map(([a, b]) => [a, b]);
    // nomes: escolhe a posição com menos batida
    const caixas = [];
    const bate = (c, d) => Math.max(0, Math.min(c.x2, d.x2) - Math.max(c.x1, d.x1)) * Math.max(0, Math.min(c.y2, d.y2) - Math.max(c.y1, d.y1));
    const cortaLinha = (c, a, b) => {
      let n = 0;
      for (let k = 1; k < 12; k++) { const u = k / 12, x = a.x + (b.x - a.x) * u, y = a.y + (b.y - a.y) * u; if (x > c.x1 && x < c.x2 && y > c.y1 && y < c.y2) n++; }
      return n;
    };
    for (const p of pts) {
      const w = p.nome.length * fonte * .5 + 4, h = fonte * 1.05, g = raio * .9;
      const opcoes = [[0, g + h / 2, 0], [0, -g - h / 2, 1.5], [g + w / 2, 0, 1], [-g - w / 2, 0, 1], [g * .7 + w / 2, g * .7 + h / 2, 2], [-g * .7 - w / 2, g * .7 + h / 2, 2]];
      let melhor = null;
      for (const [dx, dy, pref] of opcoes) {
        const c = { x1: p.x + dx - w / 2, x2: p.x + dx + w / 2, y1: p.y + dy - h / 2, y2: p.y + dy + h / 2 };
        let custo = pref * fonte * 2;
        for (const d of caixas) custo += bate(c, d) * 4;
        for (const q of pts) if (q !== p) custo += bate(c, { x1: q.x - raio, x2: q.x + raio, y1: q.y - raio, y2: q.y + raio }) * 3;
        for (const [a, b] of linhas) custo += cortaLinha(c, pts[a], pts[b]) * fonte * 3;
        // fora da área visível custa muito
        if (c.x1 < A.x - o.folga || c.x2 > A.x + A.w + o.folga) custo += 1e6;
        if (!melhor || custo < melhor[0]) melhor = [custo, c];
      }
      caixas.push(melhor[1]);
      p.nx = (melhor[1].x1 + melhor[1].x2) / 2; p.ny = (melhor[1].y1 + melhor[1].y2) / 2;
    }
    return { pts, linhas };
  }

  // brilho de cada estrela: sempre igual para o mesmo nome (0 a 1)
  function brilhoDe(nome) { let h = 7; for (const ch of nome) h = (h * 33 + ch.charCodeAt(0)) >>> 0; return (h % 100) / 100; }

  // céu de fundo das fotos: degradê, via láctea, nebulosas, estrelinhas, estrela cadente
  function fundoCeu(g, W, Hh, T) {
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
  }

  async function fontesProntas() {
    try { if (document.fonts) await Promise.all([document.fonts.load("700 90px Caveat"), document.fonts.load("40px 'Patrick Hand'")]); } catch (e) {}
  }

  // mostra a foto (segurar o dedo salva) e transforma o botão em compartilhar/baixar
  function entregarFoto(cv, bt, ondePor, classe, nomeArq, rotulo) {
    const url = cv.toDataURL("image/png");
    let vista = ondePor.parentNode.querySelector(".foto-constelacao." + classe);
    if (!vista) { vista = H("div", { class: "foto-constelacao " + classe }); ondePor.parentNode.insertBefore(vista, ondePor.nextSibling); }
    vista.innerHTML = "";
    H("img", { src: url, alt: rotulo }, vista);
    H("p", { class: "painel-aviso", texto: "Se o botão não funcionar, segure o dedo na foto e salve." }, vista);
    vista.scrollIntoView({ behavior: "smooth", block: "start" });
    bt.disabled = false;
    // arquivo pronto ANTES do toque: o iPhone só deixa compartilhar logo depois do toque
    const bin = atob(url.split(",")[1]), bytes = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
    let arq = null;
    try { arq = new File([bytes], nomeArq, { type: "image/png" }); } catch (e) {}
    const pode = !!(arq && navigator.canShare && navigator.canShare({ files: [arq] }));
    const baixar = () => { const a = H("a", { href: url, download: nomeArq }, document.body); a.click(); a.remove(); };
    bt.onclick = () => {
      if (pode) navigator.share({ files: [arq], title: rotulo }).catch((e) => { if (!e || e.name !== "AbortError") baixar(); });
      else baixar();
    };
    bt.dataset.pronta = "1";
    return pode;
  }

  // foto de uma estrela só: frase + assinatura + nome (story 1080x1920)
  async function fotoEstrela(item, bt) {
    bt.disabled = true; bt.textContent = "montando a foto...";
    await fontesProntas();
    const W = 1080, Hh = 1920, T = 300;
    const cv = document.createElement("canvas"); cv.width = W; cv.height = Hh;
    const g = cv.getContext("2d");
    fundoCeu(g, W, Hh, T);
    g.textAlign = "center";
    g.fillStyle = "rgba(246,231,191,.75)"; g.font = "700 60px Caveat, cursive";
    g.fillText("Constelação da Informática 2", W / 2, T + 40);
    // a estrela da pessoa
    const sx = W / 2, sy = T + 190;
    let gr = g.createRadialGradient(sx, sy, 0, sx, sy, 110);
    gr.addColorStop(0, "rgba(255,240,190,.95)"); gr.addColorStop(.25, "rgba(240,200,110,.35)"); gr.addColorStop(1, "rgba(240,200,110,0)");
    g.fillStyle = gr; g.beginPath(); g.arc(sx, sy, 110, 0, 7); g.fill();
    const L = 48; g.fillStyle = "#fffaf0"; g.beginPath();
    g.moveTo(sx, sy - L); g.quadraticCurveTo(sx, sy, sx + L * .8, sy); g.quadraticCurveTo(sx, sy, sx, sy + L);
    g.quadraticCurveTo(sx, sy, sx - L * .8, sy); g.quadraticCurveTo(sx, sy, sx, sy - L); g.fill();
    // frase, quebrada em linhas
    g.fillStyle = "#f6e7bf"; g.font = "58px 'Patrick Hand', sans-serif";
    const linhas = []; let linha = "";
    for (const p of ("\u201C" + item.frase + "\u201D").split(/\s+/)) {
      const t = linha ? linha + " " + p : p;
      if (g.measureText(t).width > W - 200 && linha) { linhas.push(linha); linha = p; } else linha = t;
    }
    if (linha) linhas.push(linha);
    const y0 = T + 400 + Math.max(0, (5 - linhas.length) * 30);
    linhas.forEach((l, i) => g.fillText(l, W / 2, y0 + i * 76));
    // assinatura em tinta clara
    const ay = y0 + linhas.length * 76 + 40;
    g.save(); g.translate(190, ay); g.strokeStyle = "#fbefcd";
    tinta(g, item.traco, W - 380, 300, { ajustar: true, base: 5 });
    g.restore();
    g.fillStyle = "#f6e7bf"; g.font = "700 76px Caveat, cursive";
    g.fillText(item.nome, W / 2, ay + 390);
    g.fillStyle = "rgba(246,231,191,.7)"; g.font = "32px 'Patrick Hand', sans-serif";
    g.fillText("deixe a sua: francisco12-cpu.github.io/Carta-Aberta", W / 2, 1715);
    g.fillStyle = "rgba(246,231,191,.5)"; g.font = "26px 'Patrick Hand', sans-serif";
    g.fillText("feito por Francisco Audir (@filho.af)", W / 2, 1764);
    const pode = entregarFoto(cv, bt, bt, "estrela", "estrela-" + item.nome.split(" ")[0].toLowerCase() + ".png", "Estrela de " + item.nome);
    bt.textContent = pode ? "compartilhar" : "baixar a foto";
  }

  async function fotoConstelacao(lista, caixa, bt, formato) {
    const story = formato === "story";
    bt.disabled = true; bt.textContent = "montando a foto...";
    await fontesProntas();
    const W = 1080, Hh = story ? 1920 : 1350;
    // story: o Instagram cobre ~250px em cima e ~300px embaixo, então tudo desce
    const T = story ? 300 : 0;
    const cv = document.createElement("canvas"); cv.width = W; cv.height = Hh;
    const g = cv.getContext("2d");
    fundoCeu(g, W, Hh, T);
    let gr;
    // área das estrelas da turma
    const A = story ? { x: 120, y: 650, w: W - 240, h: 880 } : { x: 110, y: 340, w: W - 220, h: Hh - 600 };
    const { pts, linhas } = constelacao(lista, A, { fonte: 30, raio: 30, folga: 70 });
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
      g.font = "30px 'Patrick Hand', sans-serif"; g.textAlign = "center"; g.textBaseline = "middle";
      g.shadowColor = "rgba(0,0,0,.7)"; g.shadowBlur = 8;
      g.fillStyle = "rgba(255,240,205,.95)"; g.fillText(p.nome, p.nx, p.ny);
      g.shadowBlur = 0; g.textBaseline = "alphabetic";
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
    const pode = entregarFoto(cv, bt, bt.parentNode, formato, "constelacao-info2-" + formato + ".png", "Constelação da Informática 2");
    bt.textContent = (pode ? "compartilhar " : "baixar ") + formato;
  }

  // ── passeio pelo céu: vídeo (gravar) e modo apresentação (telão) ──
  // a câmera vai de estrela em estrela na ordem em que cada um assinou;
  // em cada uma aparecem a frase, a assinatura se desenhando e o nome.
  function criarPasseio(lista, cv, rapido) {
    const W = 1080, Hh = 1920;
    cv.width = W; cv.height = Hh;
    const g = cv.getContext("2d");
    const fundo = document.createElement("canvas"); fundo.width = W; fundo.height = Hh;
    fundoCeu(fundo.getContext("2d"), W, Hh, -2000);
    const A = { x: 130, y: 560, w: W - 260, h: 880 };
    const { pts, linhas } = constelacao(lista, A, { fonte: 30, raio: 30, folga: 70 });
    const INI = 4, POR = rapido ? 2.6 : 4.4, FIM = 6;
    const total = INI + pts.length * POR + FIM;
    const suave = (u) => (u <= 0 ? 0 : u >= 1 ? 1 : u * u * (3 - 2 * u));
    const visao = { x: W / 2, y: A.y + A.h / 2, z: 1 };
    const alvo = (p) => ({ x: p.x, y: p.y + 360 / 2.3, z: 2.3 });   // estrela fica em cima, cartão embaixo
    function camera(t) {
      if (t < INI) return visao;
      const k = Math.min(pts.length - 1, Math.floor((t - INI) / POR));
      const u = (t - INI - k * POR) / POR;
      if (t >= INI + pts.length * POR) {   // final: volta para o céu inteiro
        const de = alvo(pts[pts.length - 1]), f = suave((t - INI - pts.length * POR) / 1.8);
        return { x: de.x + (visao.x - de.x) * f, y: de.y + (visao.y - de.y) * f, z: de.z + (visao.z - de.z) * f };
      }
      const de = k === 0 ? visao : alvo(pts[k - 1]), para = alvo(pts[k]), f = suave(u / .3);
      // no meio do caminho afasta um pouco (parece voo)
      const zoom = de.z + (para.z - de.z) * f - Math.sin(f * Math.PI) * .45;
      return { x: de.x + (para.x - de.x) * f, y: de.y + (para.y - de.y) * f, z: Math.max(.9, zoom) };
    }
    function estrelaEm(p, k, brilho) {
      const R = 46 * k, L = 21 * k;
      let gr = g.createRadialGradient(p.x, p.y, 0, p.x, p.y, R * (1 + brilho));
      gr.addColorStop(0, `rgba(255,240,190,${.75 + brilho * .25})`); gr.addColorStop(.25, `rgba(240,200,110,${.3 + brilho * .25})`); gr.addColorStop(1, "rgba(240,200,110,0)");
      g.fillStyle = gr; g.beginPath(); g.arc(p.x, p.y, R * (1 + brilho), 0, 7); g.fill();
      g.fillStyle = "rgba(255,250,232,.95)"; g.beginPath();
      g.moveTo(p.x, p.y - L); g.quadraticCurveTo(p.x, p.y, p.x + L * .8, p.y); g.quadraticCurveTo(p.x, p.y, p.x, p.y + L);
      g.quadraticCurveTo(p.x, p.y, p.x - L * .8, p.y); g.quadraticCurveTo(p.x, p.y, p.x, p.y - L); g.fill();
    }
    function textoQuebrado(txt, x, y, larg, alt) {
      const linhasT = []; let l = "";
      for (const p of txt.split(/\s+/)) { const t = l ? l + " " + p : p; if (g.measureText(t).width > larg && l) { linhasT.push(l); l = p; } else l = t; }
      if (l) linhasT.push(l);
      linhasT.forEach((ln, i) => g.fillText(ln, x, y + i * alt));
      return linhasT.length;
    }
    function quadro(t) {
      g.setTransform(1, 0, 0, 1, 0, 0);
      g.globalAlpha = 1; g.drawImage(fundo, 0, 0);
      const c = camera(t);
      g.setTransform(c.z, 0, 0, c.z, W / 2 - c.x * c.z, Hh / 2 - c.y * c.z);
      // linhas se desenham na abertura
      const fl = suave((t - .6) / 2.4);
      g.lineCap = "round"; g.strokeStyle = "rgba(255,238,200,.5)"; g.lineWidth = 1.8 / Math.sqrt(c.z);
      linhas.forEach(([a, b], i) => {
        const f = Math.max(0, Math.min(1, fl * linhas.length - i));
        if (f <= 0) return;
        g.beginPath(); g.moveTo(pts[a].x, pts[a].y); g.lineTo(pts[a].x + (pts[b].x - pts[a].x) * f, pts[a].y + (pts[b].y - pts[a].y) * f); g.stroke();
      });
      const atual = t >= INI && t < INI + pts.length * POR ? Math.floor((t - INI) / POR) : -1;
      const noFim = t >= INI + pts.length * POR;
      // quanto o cartão da frase está visível (as estrelas atrás dele somem)
      let cartaoA = 0;
      if (atual >= 0) { const u = (t - INI - atual * POR) / POR; cartaoA = suave((u - .25) / .12) * (1 - suave((u - .9) / .1)); }
      pts.forEach((p, i) => {
        const aparece = Math.max(0, Math.min(1, (t - .2 - i * (2.6 / pts.length)) / .5));   // acende na ordem de quem assinou
        if (!aparece) return;
        const sy = (p.y - c.y) * c.z + Hh / 2;
        const atras = sy > 960 ? 1 - cartaoA * .95 : sy < 420 ? 1 - cartaoA * .7 : 1;
        g.globalAlpha = aparece * atras;
        const pulso = noFim ? .25 + .2 * Math.sin(t * 4 + i) : i === atual ? .35 + .15 * Math.sin(t * 5) : 0;
        estrelaEm(p, .8 + brilhoDe(p.nome) * .4, pulso);
        g.font = "30px 'Patrick Hand', sans-serif"; g.textAlign = "center"; g.textBaseline = "middle";
        g.fillStyle = i === atual ? "#ffe08a" : "rgba(255,240,205,.92)";
        g.fillText(p.nome, p.nx, p.ny);
      });
      g.globalAlpha = 1; g.textBaseline = "alphabetic";
      g.setTransform(1, 0, 0, 1, 0, 0);
      // título pequeno em cima durante o passeio
      g.textAlign = "center";
      const ab = 1 - suave((t - INI + .5) / 1);   // título grande da abertura some
      if (ab > 0) {
        g.globalAlpha = ab * suave(t / .8); g.fillStyle = "#f6e7bf"; g.font = "700 96px Caveat, cursive";
        g.fillText("Constelação da", W / 2, 360); g.fillText("Informática 2", W / 2, 452);
        g.font = "38px 'Patrick Hand', sans-serif"; g.fillStyle = "rgba(246,231,191,.8)"; g.fillText("3INFO2, turma de 2026", W / 2, 505);
      }
      if (atual >= 0) {
        const it = lista[atual], u = (t - INI - atual * POR) / POR;
        const ent = suave((u - .25) / .12), sai = 1 - suave((u - .9) / .1);
        // faixa escura em cima para o título não brigar com as estrelas
        let gt = g.createLinearGradient(0, 200, 0, 470);
        gt.addColorStop(0, "rgba(8,18,40,.85)"); gt.addColorStop(.6, "rgba(8,18,40,.55)"); gt.addColorStop(1, "rgba(8,18,40,0)");
        g.globalAlpha = 1; g.fillStyle = gt; g.fillRect(0, 0, W, 470);
        g.fillStyle = "rgba(8,18,40,.85)"; g.fillRect(0, 0, W, 200);
        g.globalAlpha = .85; g.fillStyle = "rgba(246,231,191,.8)"; g.font = "700 54px Caveat, cursive";
        g.fillText("Constelação da Informática 2", W / 2, 335);
        // cartão embaixo: frase, assinatura e nome
        g.globalAlpha = ent * sai;
        const gr = g.createLinearGradient(0, 980, 0, 1920);
        gr.addColorStop(0, "rgba(8,18,40,0)"); gr.addColorStop(.18, "rgba(8,18,40,.82)"); gr.addColorStop(1, "rgba(8,18,40,.95)");
        g.fillStyle = gr; g.fillRect(0, 980, W, 940);
        g.fillStyle = "#f6e7bf"; g.font = "50px 'Patrick Hand', sans-serif";
        const nl = textoQuebrado("\u201C" + it.frase + "\u201D", W / 2, 1210, W - 200, 64);
        const ay = 1210 + nl * 64;
        g.save(); g.translate(170, ay - 30); g.strokeStyle = "#fbefcd";
        tinta(g, it.traco, W - 340, 230, { ajustar: true, base: 5, fracao: suave((u - .35) / .45) });
        g.restore();
        g.fillStyle = "#ffe08a"; g.font = "700 72px Caveat, cursive"; g.fillText(it.nome, W / 2, ay + 260);
        g.font = "30px 'Patrick Hand', sans-serif"; g.fillStyle = "rgba(246,231,191,.6)";
        g.fillText(`${atual + 1} de ${pts.length}`, W / 2, ay + 315);
      }
      if (noFim) {
        const f = suave((t - INI - pts.length * POR - 1.4) / 1.2);
        g.globalAlpha = f; g.fillStyle = "#f6e7bf"; g.font = "700 96px Caveat, cursive";
        g.fillText("Constelação da", W / 2, 360); g.fillText("Informática 2", W / 2, 452);
        g.font = "44px 'Patrick Hand', sans-serif";
        g.fillText(`${pts.length} ${pts.length === 1 ? "estrela" : "estrelas"}. Cada uma é alguém da turma.`, W / 2, 1560);
        g.globalAlpha = f * .75; g.font = "32px 'Patrick Hand', sans-serif";
        g.fillText("deixe a sua: francisco12-cpu.github.io/Carta-Aberta", W / 2, 1620);
        g.globalAlpha = f * .55; g.font = "26px 'Patrick Hand', sans-serif";
        g.fillText("feito por Francisco Audir (@filho.af)", W / 2, 1668);
      }
      // escurece no fim do vídeo
      const apaga = suave((t - (total - .8)) / .8);
      if (apaga > 0) { g.globalAlpha = apaga; g.fillStyle = "#050b18"; g.fillRect(0, 0, W, Hh); }
      g.globalAlpha = 1;
    }
    return { quadro, total, pts };
  }

  // tela cheia por cima de tudo, com o canvas do passeio
  function telaPasseio() {
    const tela = H("div", { class: "tela-passeio" }, document.body);
    const cv = H("canvas", { "aria-label": "Passeio pelo céu da Informática 2" }, tela);
    const info = H("div", { class: "passeio-info" }, tela);
    const sair = H("button", { class: "botao passeio-sair", type: "button", texto: "sair" }, tela);
    return { tela, cv, info, sair };
  }

  // modo apresentação: repete sem parar (para telão); toque em "sair" fecha
  async function apresentar(lista) {
    await fontesProntas();
    const { tela, cv, sair } = telaPasseio();
    const P = criarPasseio(lista, cv, false);
    try { Som.iniciar(); Som.musica({ vol: .8 }); } catch (e) {}
    try { if (tela.requestFullscreen) await tela.requestFullscreen(); } catch (e) {}
    let vivo = true; const t0 = performance.now();
    const passo = (agora) => { if (!vivo) return; P.quadro(((agora - t0) / 1000) % P.total); requestAnimationFrame(passo); };
    requestAnimationFrame(passo);
    const fechar = () => { vivo = false; try { if (document.fullscreenElement) document.exitFullscreen(); } catch (e) {} tela.remove(); };
    sair.addEventListener("click", fechar);
    addEventListener("keydown", function esc(ev) { if (ev.key === "Escape") { fechar(); removeEventListener("keydown", esc); } });
  }

  // grava o passeio em vídeo (tempo real) com a música da carta
  async function gravarVideo(lista, rapido, bt) {
    const cvTeste = document.createElement("canvas");
    if (!window.MediaRecorder || !cvTeste.captureStream) { bt.textContent = "este navegador não grava vídeo"; return; }
    await fontesProntas();
    const { tela, cv, info, sair } = telaPasseio();
    const P = criarPasseio(lista, cv, rapido);
    const tipos = ["video/mp4;codecs=avc1", "video/mp4", "video/webm;codecs=vp9,opus", "video/webm;codecs=vp8,opus", "video/webm"];
    const tipo = tipos.find((m) => MediaRecorder.isTypeSupported && MediaRecorder.isTypeSupported(m)) || "";
    const fluxo = cv.captureStream(30);
    try { Som.iniciar(); const a = Som.fluxo(); if (a) a.getAudioTracks().forEach((tr) => fluxo.addTrack(tr)); Som.musica({ vol: .8 }); } catch (e) {}
    const partes = [];
    let rec;
    try { rec = new MediaRecorder(fluxo, tipo ? { mimeType: tipo, videoBitsPerSecond: 4e6 } : { videoBitsPerSecond: 4e6 }); }
    catch (e) { tela.remove(); bt.textContent = "não consegui gravar neste aparelho"; return; }
    rec.ondataavailable = (ev) => { if (ev.data && ev.data.size) partes.push(ev.data); };
    let cancelou = false, vivo = true;
    sair.textContent = "cancelar";
    sair.addEventListener("click", () => { cancelou = true; vivo = false; try { rec.stop(); } catch (e) {} tela.remove(); });
    P.quadro(0);
    rec.start(500);
    const t0 = performance.now();
    const passo = (agora) => {
      if (!vivo) return;
      const t = (agora - t0) / 1000;
      P.quadro(Math.min(t, P.total));
      info.textContent = `gravando... ${Math.max(0, Math.ceil(P.total - t))} s (deixe a tela ligada)`;
      if (t < P.total) requestAnimationFrame(passo); else { vivo = false; rec.stop(); }
    };
    requestAnimationFrame(passo);
    rec.onstop = () => {
      if (cancelou) return;
      const mime = (rec.mimeType || tipo || "video/webm").split(";")[0];
      const ext = mime.indexOf("mp4") >= 0 ? "mp4" : "webm";
      const blob = new Blob(partes, { type: mime });
      const url = URL.createObjectURL(blob);
      tela.innerHTML = "";
      const caixa = H("div", { class: "passeio-pronto" }, tela);
      H("p", { class: "passeio-titulo", texto: "Vídeo pronto" }, caixa);
      const v = H("video", { src: url, controls: "", playsinline: "", loop: "" }, caixa);
      v.muted = false;
      if (ext === "webm") H("p", { class: "painel-aviso", texto: "Este celular gravou em WebM. Se o Instagram não aceitar, abra o vídeo no CapCut ou na galeria e salve de novo." }, caixa);
      const linha = H("div", { class: "linha-foto" }, caixa);
      const nomeArq = "ceu-info2." + ext;
      let arq = null; try { arq = new File([blob], nomeArq, { type: mime }); } catch (e) {}
      const pode = !!(arq && navigator.canShare && navigator.canShare({ files: [arq] }));
      const bS = H("button", { class: "botao principal foto", type: "button", texto: pode ? "compartilhar vídeo" : "baixar vídeo" }, linha);
      const baixar = () => { const a = H("a", { href: url, download: nomeArq }, document.body); a.click(); a.remove(); };
      bS.addEventListener("click", () => {
        if (pode) navigator.share({ files: [arq], title: "O céu da Informática 2" }).catch((e) => { if (!e || e.name !== "AbortError") baixar(); });
        else baixar();
      });
      const bF = H("button", { class: "botao", type: "button", texto: "fechar" }, linha);
      bF.addEventListener("click", () => { URL.revokeObjectURL(url); tela.remove(); });
    };
  }

  return { abrirFormulario, abrirMural, fotoConstelacao, gravarVideo, apresentar, criarPasseio };
})();
