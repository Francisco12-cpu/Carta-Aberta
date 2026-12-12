"use strict";
// ─────────────────────────────────────────────────────────────
// Motor da carta: envelope, páginas, escrita letra a letra, cenas.
// Textos em textos.js. Som em som.js.
// Testes: ?pagina=N abre direto na página N (1 a 7). ?rapido=1 escreve tudo na hora.
// ─────────────────────────────────────────────────────────────
const $ = (s) => document.querySelector(s);
const Q = new URLSearchParams(location.search);
const RAPIDO = Q.get("rapido") === "1";
const REDUZIDO = matchMedia("(prefers-reduced-motion: reduce)").matches;
const TOTAL = 7;
const PARAR = Symbol("parar");

const E = {
  corrida: 0,        // muda a cada troca de página: cancela o que estava rodando
  apressar: false,   // toque durante a escrita: termina na hora
  esperandoVirar: null,
  pagina: 0,
};

// ── utilidades ───────────────────────────────────────────────
function H(tag, attrs = {}, pai) {
  const el = document.createElement(tag);
  for (const k in attrs) {
    if (k === "texto") el.textContent = attrs[k];
    else if (k === "html") el.innerHTML = attrs[k];
    else el.setAttribute(k, attrs[k]);
  }
  if (pai) pai.appendChild(el);
  return el;
}
function vivo(id) { if (id !== E.corrida) throw PARAR; }
function pausa(ms, id) {
  return new Promise((ok, falha) => {
    const fim = () => (id !== E.corrida ? falha(PARAR) : ok());
    if (RAPIDO) return fim();
    let t = 0;
    const passo = () => {
      if (id !== E.corrida) return falha(PARAR);
      if (E.apressar || t >= ms) return ok();
      t += 50; setTimeout(passo, 50);
    };
    passo();
  });
}
function rolarAte(el) {
  const c = $("#conteudo");
  const fundo = el.offsetTop + el.offsetHeight + 120 - c.clientHeight;
  if (fundo > c.scrollTop) c.scrollTo({ top: fundo, behavior: REDUZIDO ? "auto" : "smooth" });
}

// escreve texto letra a letra; "{...}" vira um trecho que desbota depois
async function escrever(el, texto, id, vel = 30) {
  const partes = texto.split(/(\{[^}]*\})/).filter(Boolean);
  let n = 0;
  for (const p of partes) {
    const apaga = p.startsWith("{");
    const alvo = apaga ? H("span", { class: "apaga" }, el) : el;
    const txt = apaga ? p.slice(1, -1) : p;
    const no = document.createTextNode("");
    alvo.appendChild(no);
    for (const ch of txt) {
      vivo(id);
      no.data += ch;
      if (E.apressar || RAPIDO) continue;
      if (++n % 3 === 0) Som.caneta();
      const d = ".!?".includes(ch) ? 380 : ",:;".includes(ch) ? 150 : vel;
      await new Promise((r) => setTimeout(r, d));
    }
  }
  if (n % 40 === 0) rolarAte(el);
}

// escreve uma lista de parágrafos e notas
async function escreverLista(lista, pai, id) {
  for (const item of lista) {
    if (typeof item === "string") {
      const p = H("p", { class: "txt" }, pai);
      rolarAte(p);
      await escrever(p, item, id);
      rolarAte(p);
      await pausa(500, id);
    } else if (item.nota) {
      const r = (Math.random() * 5 - 4).toFixed(1);
      const n = H("span", { class: "nota", style: `--r:${r}deg` }, pai);
      rolarAte(n);
      await escrever(n, item.nota, id, 45);
      await pausa(450, id);
    }
  }
}

function desenho(svg, pai, id, classe = "rabisco") {
  const box = H("div", {}, pai);
  box.innerHTML = svg;
  const el = box.firstElementChild;
  el.classList.add(classe);
  // cada traço começa depois do anterior
  let atraso = 0;
  el.querySelectorAll(".t").forEach((t) => {
    t.setAttribute("pathLength", "1");
    const dur = +(t.dataset.dur || .5);
    t.style.setProperty("--dur", dur + "s");
    t.style.setProperty("--atraso", atraso + "s");
    atraso += dur * .8;
  });
  requestAnimationFrame(() => el.classList.add("desenha"));
  return { el, dur: atraso * 1000 };
}

// manchas de café diferentes em cada página
function manchas(n) {
  const m = $("#manchas");
  m.innerHTML = "";
  const r = semente(n * 97 + 13);
  const qtd = 1 + Math.floor(r() * 2);
  for (let i = 0; i < qtd; i++) {
    const t = 90 + r() * 120;
    H("div", { class: "mancha", style: `width:${t}px;height:${t}px;left:${r() * 90 - 10}%;top:${r() * 85}%;` }, m);
  }
  for (let i = 0; i < 3; i++) {
    const t = 4 + r() * 10;
    H("div", { class: "pingo", style: `width:${t}px;height:${t * .9}px;left:${r() * 95}%;top:${r() * 95}%;` }, m);
  }
}
function semente(s) { return () => { s = (s * 16807) % 2147483647; return (s - 1) / 2147483646; }; }

// ── navegação ────────────────────────────────────────────────
function esperarVirar(id) {
  if (RAPIDO) return new Promise(() => {}); // no teste, fica parado na página
  const dica = $("#dicaVirar");
  dica.textContent = TEXTOS.ui.virar;
  dica.hidden = false;
  return new Promise((ok, falha) => {
    E.esperandoVirar = () => { dica.hidden = true; E.esperandoVirar = null; id === E.corrida ? ok() : falha(PARAR); };
  });
}

async function irPara(n, comTransicao = true) {
  const id = ++E.corrida;
  E.apressar = false;
  E.esperandoVirar = null;
  $("#dicaVirar").hidden = true;
  const c = $("#conteudo");
  if (comTransicao && !RAPIDO && c.childElementCount) {
    Som.papel();
    c.classList.add("sai");
    await new Promise((r) => setTimeout(r, 520));
    if (id !== E.corrida) return;
  }
  c.classList.remove("sai", "entra");
  c.innerHTML = "";
  c.scrollTop = 0;
  void c.offsetWidth;
  c.classList.add("entra");
  E.pagina = n;
  $("#folio").textContent = `${n} / ${TOTAL}`;
  $("#btPular").hidden = n === TOTAL;
  manchas(n);
  try {
    await PAGINAS[n](c, id);
    if (n < TOTAL) {
      await esperarVirar(id);
      irPara(n + 1);
    }
  } catch (e) {
    if (e !== PARAR) console.error(e);
  }
}

// toque na folha: apressa a escrita, ou vira a página quando ela terminou
function aoTocarFolha(ev) {
  if (ev.target.closest("button, .recorte, a")) return;
  if (E.esperandoVirar) E.esperandoVirar();
  else E.apressar = true;
}

// ── desenhos (SVG a lápis) ───────────────────────────────────
const SVG_DORMINDO = `<svg viewBox="0 0 200 122" aria-hidden="true">
  <path class="t" data-dur=".6" d="M18 70 L182 66"/>
  <path class="t" data-dur=".3" d="M34 70 L31 114 M166 67 L169 112"/>
  <path class="t" data-dur=".5" d="M82 54 a13 12 0 1 0 26 0 a13 12 0 1 0 -26 0"/>
  <path class="t" data-dur=".5" d="M107 60 C128 58 140 72 142 98 L162 100 L160 117"/>
  <path class="t" data-dur=".4" d="M100 66 C114 67 124 65 131 62 M86 66 C72 67 63 66 56 63"/>
  <path class="t" data-dur=".5" d="M136 102 L176 102 L178 76 M140 102 L139 117 M174 102 L175 117"/>
  <path class="t" data-dur=".3" d="M58 63 L80 61"/>
  <path class="t" data-dur=".6" d="M112 34 L121 34 L112 43 L121 43 M126 20 L133 20 L126 27 L133 27 M137 9 L142 9 L137 14 L142 14"/>
</svg>`;

const SVG_MASCARA = `<svg viewBox="0 0 300 175" class="mascara" aria-hidden="true">
  <path class="t" data-dur="1.6" d="M22 62 C40 22 112 18 150 50 C188 18 260 22 278 62 C286 98 252 128 206 123 C180 120 166 102 150 102 C134 102 120 120 94 123 C48 128 14 98 22 62 Z"/>
  <path class="t" data-dur=".8" d="M68 72 C80 55 112 55 124 74 C111 89 82 89 68 72 Z"/>
  <path class="t" data-dur=".8" d="M176 74 C188 55 220 55 232 72 C218 89 189 89 176 74 Z"/>
  <path class="t" data-dur=".9" d="M150 50 C142 26 122 14 104 22 C96 26 100 38 110 34 M150 50 C158 26 178 14 196 22 C204 26 200 38 190 34"/>
  <path class="t" data-dur=".7" d="M40 46 C28 34 36 22 48 28 M260 46 C272 34 264 22 252 28"/>
  <path class="t" data-dur=".6" d="M50 102 C64 110 80 110 92 104 M208 104 C220 110 236 110 250 102"/>
  <path class="t" data-dur="1" d="M22 64 C6 74 2 100 14 130 C18 140 10 150 4 156 M278 64 C294 74 298 100 286 130 C282 140 290 150 296 156"/>
  <circle class="enfeite" cx="150" cy="62" r="4"/><circle class="enfeite" cx="134" cy="56" r="2.5"/><circle class="enfeite" cx="166" cy="56" r="2.5"/>
  <circle class="enfeite" cx="96" cy="44" r="2"/><circle class="enfeite" cx="204" cy="44" r="2"/>
  <circle class="enfeite" cx="60" cy="92" r="2"/><circle class="enfeite" cx="240" cy="92" r="2"/>
</svg>`;

function svgCarimbo() {
  const c = TEXTOS.carimbo;
  return `<svg viewBox="0 0 150 150" class="carimbo" aria-label="Carimbo 3INFO2 ${c.meio}">
    <defs><path id="aroTxt" d="M75 75 m-55 0 a55 55 0 1 1 110 0 a55 55 0 1 1 -110 0"/></defs>
    <g style="filter:url(#aspero)">
      <circle class="aro" cx="75" cy="75" r="70" stroke-width="3"/>
      <circle class="aro" cx="75" cy="75" r="44" stroke-width="1.2"/>
      <text font-size="12.5" letter-spacing="2.2"><textPath href="#aroTxt">${c.volta}</textPath></text>
      <text x="75" y="72" text-anchor="middle" font-size="17">3INFO2</text>
      <text x="75" y="92" text-anchor="middle" font-size="15">${c.meio}</text>
    </g>
  </svg>`;
}

// ── as páginas ───────────────────────────────────────────────
const PAGINAS = {
  // 1: o começo
  async 1(c, id) {
    H("h2", { class: "cabeca", texto: "Carta aberta" }, c);
    H("p", { class: "data", texto: new Date(FORMATURA + "T12:00").toLocaleDateString("pt-BR", { day: "numeric", month: "long", year: "numeric" }) }, c);
    const t = TEXTOS.comeco;
    await escreverLista(t.slice(0, 3), c, id);
    const d = desenho(SVG_DORMINDO, c, id);
    rolarAte(d.el);
    await pausa(d.dur, id);
    await escreverLista(t.slice(3), c, id);
  },

  // 2: o que eu não quero esquecer (alguns trechos desbotam)
  async 2(c, id) {
    await escreverLista(TEXTOS.esquecer, c, id);
    await pausa(600, id);
    const trechos = [...c.querySelectorAll(".apaga")];
    for (const s of trechos) { s.classList.add("sumiu"); await pausa(900, id); }
  },

  // 3: agora
  async 3(c, id) {
    await escreverLista(TEXTOS.agora, c, id);
  },

  // 4: os dias, risquinho por risquinho, até a formatura
  async 4(c, id) {
    const t = TEXTOS.dias;
    const p = H("p", { class: "txt" }, c);
    await escrever(p, t.antes, id);
    const cont = H("p", { class: "contador", texto: "dia 1" }, c);
    const quando = H("p", { class: "contador-data" }, c);
    const cv = H("canvas", { id: "riscos", "aria-hidden": "true" }, c);
    const fim = H("p", { class: "fim-dias" }, c);
    const depois = H("p", { class: "txt" }, c);

    const ini = new Date(INICIO_AULAS + "T12:00");
    const total = Math.round((new Date(FORMATURA + "T12:00") - ini) / 864e5) + 1;
    const grupos = Math.ceil(total / 5);
    const larg = cv.parentElement.clientWidth - parseFloat(getComputedStyle(cv.parentElement).paddingLeft) * 2;
    const colunas = larg < 420 ? 14 : 18;
    const linhas = Math.ceil(grupos / colunas);
    const cw = larg / colunas, ch = Math.min(cw * 1.25, 34);
    const dpr = Math.min(devicePixelRatio || 1, 2);
    cv.width = larg * dpr; cv.height = linhas * ch * dpr;
    cv.style.height = linhas * ch + "px";
    const g = cv.getContext("2d");
    g.scale(dpr, dpr);
    g.lineCap = "round";
    const r = semente(7);
    const fmt = (i) => new Date(ini.getTime() + i * 864e5).toLocaleDateString("pt-BR", { day: "numeric", month: "long", year: "numeric" });

    function risco(i, cor, largura) {
      const gi = Math.floor(i / 5), k = i % 5;
      const x0 = (gi % colunas) * cw + cw * .18, y0 = Math.floor(gi / colunas) * ch + ch * .2;
      const w = cw * .64, h = ch * .62;
      g.strokeStyle = cor; g.lineWidth = largura;
      g.beginPath();
      if (k < 4) {
        const x = x0 + k * (w / 3.4) + (r() - .5) * 1.5;
        g.moveTo(x, y0 + (r() - .5) * 2); g.lineTo(x + (r() - .5) * 2, y0 + h);
      } else {
        g.moveTo(x0 - 2, y0 + h * .8); g.lineTo(x0 + w + 2, y0 + h * .15);
      }
      g.stroke();
    }

    // acelera: começa devagar e termina voando
    let feitos = 0;
    while (feitos < total - 1) {
      vivo(id);
      if (E.apressar || RAPIDO) {
        while (feitos < total - 1) risco(feitos++, "rgba(42,31,20,.8)", 1.6);
      } else {
        const lote = feitos < 12 ? 1 : feitos < 60 ? 2 : feitos < 200 ? 5 : 14;
        for (let j = 0; j < lote && feitos < total - 1; j++) risco(feitos++, "rgba(42,31,20,.8)", 1.6);
        if (feitos < 40) Som.caneta();
        await new Promise((ok) => setTimeout(ok, feitos < 12 ? 320 - feitos * 18 : 30));
      }
      cont.textContent = "dia " + feitos.toLocaleString("pt-BR");
      quando.textContent = fmt(feitos - 1);
      rolarAte(cv);
    }
    E.apressar = false;
    await pausa(900, id);
    // o último risquinho é dourado
    risco(total - 1, "#b8861f", 3);
    cont.textContent = "dia " + total.toLocaleString("pt-BR");
    quando.textContent = fmt(total - 1);
    Som.sinos();
    fim.textContent = t.fim;
    fim.classList.add("ve");
    rolarAte(fim);
    await pausa(1600, id);
    await escrever(depois, t.depois, id);
    rolarAte(depois);
  },

  // 5: a máscara se desenha e depois cai da página
  async 5(c, id) {
    const t = TEXTOS.mascara;
    const d = desenho(SVG_MASCARA, c, id, "rabisco");
    await pausa(d.dur, id);
    d.el.classList.add("cheia");
    await pausa(500, id);
    await escreverLista(t.slice(0, 2), c, id);
    await pausa(800, id);
    Som.queda();
    d.el.classList.add("cai");
    // depois que a máscara sai da página, o espaço dela fecha devagar
    const caixa = d.el.parentElement;
    caixa.style.height = caixa.offsetHeight + "px";
    caixa.style.transition = "height 1.4s ease .9s";
    requestAnimationFrame(() => { caixa.style.height = "0px"; });
    await pausa(1800, id);
    Som.musica({ glock: true });
    await escreverLista(t.slice(2), c, id);
  },

  // 6: caderninho de recortes da turma
  async 6(c, id) {
    const t = TEXTOS.recortes;
    const p = H("p", { class: "txt" }, c);
    await escrever(p, t.antes, id);
    await pausa(500, id);
    const album = H("div", { class: "album" }, c);
    const r = semente(31);
    for (const item of t.lista) {
      vivo(id);
      const rot = (r() * 14 - 7).toFixed(1);
      const fr = (r() * 12 - 6).toFixed(1);
      const el = H("figure", { class: "recorte" + (item.grande ? " grande" : item.medio ? " medio" : ""), style: `--r:${rot}deg` }, album);
      el.style.margin = "0";
      H("span", { class: "fita", style: `--fr:${fr}deg` }, el);
      H("img", { src: `img/recortes/${item.img}.png`, alt: "", loading: "eager", decoding: "async" }, el);
      el.addEventListener("click", () => {
        el.classList.remove("balanca"); void el.offsetWidth; el.classList.add("balanca"); Som.cola();
      });
      if (!E.apressar && !RAPIDO) Som.cola();
      rolarAte(el);
      await pausa(650, id);
    }
  },

  // 7: fim, assinatura e carimbo
  async 7(c, id) {
    $("#btPular").hidden = true;
    Som.musica({ glock: true, pad: true });
    await escreverLista(TEXTOS.fim, c, id);
    const ass = H("span", { class: "assinatura", texto: TEXTOS.assinatura }, c);
    rolarAte(ass);
    await pausa(300, id);
    ass.classList.add("escreve");
    if (RAPIDO) ass.style.clipPath = "none";
    for (let i = 0; i < 8 && !RAPIDO; i++) { Som.caneta(); await pausa(250, id); }
    await pausa(700, id);
    const box = H("div", { html: svgCarimbo() }, c);
    const carimbo = box.firstElementChild;
    rolarAte(carimbo);
    await pausa(200, id);
    carimbo.classList.add("bate");
    Som.carimbo();
    await pausa(900, id);
    const acoes = H("div", { class: "acoes" }, c);
    const b1 = H("button", { class: "botao", type: "button", texto: TEXTOS.botoes.denovo }, acoes);
    const b2 = H("button", { class: "botao principal", type: "button", texto: TEXTOS.botoes.copiar }, acoes);
    b1.addEventListener("click", () => irPara(1));
    b2.addEventListener("click", async () => {
      const link = location.origin + location.pathname;
      try {
        if (navigator.share && matchMedia("(pointer: coarse)").matches) await navigator.share({ title: document.title, url: link });
        else { await navigator.clipboard.writeText(link); b2.textContent = TEXTOS.botoes.copiado; }
      } catch (e) { /* a pessoa cancelou */ }
    });
    H("p", { class: "credito", texto: TEXTOS.credito }, c);
    acoes.classList.add("ve");
    rolarAte(acoes);
  },
};

// ── envelope (cena 0) ────────────────────────────────────────
function montarEnvelope() {
  const t = TEXTOS.envelope;
  $("#tituloEnvelope").textContent = t.titulo;
  $("#envPara").textContent = t.para;
  $("#envDe").textContent = t.de;
  $("#dicaEnvelope").textContent = t.dica;
  $("#btPular").textContent = TEXTOS.ui.pular;
  const env = $("#envelope");
  env.addEventListener("click", async () => {
    if (env.classList.contains("aberto")) return;
    Som.iniciar();
    Som.musica({ vol: .8 });
    Som.lacre();
    env.classList.add("aberto");
    await new Promise((r) => setTimeout(r, 750));
    Som.papel();
    env.classList.add("subiu");
    await new Promise((r) => setTimeout(r, 900));
    abrirFolha(1);
  });
}

function abrirFolha(n) {
  $("#cenaEnvelope").classList.add("some");
  setTimeout(() => { $("#cenaEnvelope").hidden = true; }, 900);
  $("#folha").hidden = false;
  $("#controles").hidden = false;
  irPara(n, false);
}

function montarControles() {
  $("#folha").addEventListener("click", aoTocarFolha);
  $("#btPular").addEventListener("click", () => irPara(TOTAL));
  const bm = $("#btMudo");
  bm.addEventListener("click", () => {
    Som.iniciar();
    bm.classList.toggle("mudo", Som.alternarMudo());
  });
  // teclado: espaço ou seta para a direita também avançam
  addEventListener("keydown", (ev) => {
    if ($("#folha").hidden) return;
    if (ev.key === " " || ev.key === "ArrowRight" || ev.key === "Enter") {
      if (ev.target.closest && ev.target.closest("button")) return;
      ev.preventDefault();
      aoTocarFolha({ target: document.body });
    }
  });
}

montarEnvelope();
montarControles();
const inicial = parseInt(Q.get("pagina"), 10);
if (inicial >= 1 && inicial <= TOTAL) abrirFolha(inicial);
