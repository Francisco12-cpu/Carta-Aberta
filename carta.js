"use strict";
// ─────────────────────────────────────────────────────────────
// Motor da carta: envelope, páginas, escrita letra a letra, desenhos,
// chuva 3D e a cor do fim. Textos em textos.js, desenhos em desenhos.js,
// som em som.js, mural em mural.js.
// Testes: ?pagina=N abre direto na página N. ?rapido=1 escreve tudo na hora.
// ─────────────────────────────────────────────────────────────
const $ = (s) => document.querySelector(s);
const Q = new URLSearchParams(location.search);
const RAPIDO = Q.get("rapido") === "1";
const REDUZIDO = matchMedia("(prefers-reduced-motion: reduce)").matches;
const PAGS = TEXTOS.paginas;
const TOTAL = PAGS.length;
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
    if (RAPIDO) return id !== E.corrida ? falha(PARAR) : ok();
    let t = 0;
    const passo = () => {
      if (id !== E.corrida) return falha(PARAR);
      if (E.apressar || t >= ms) return ok();
      t += 50; setTimeout(passo, 50);
    };
    passo();
  });
}
const espera = (ms) => new Promise((r) => setTimeout(r, RAPIDO ? 0 : ms));
function semente(s) { return () => { s = (s * 16807) % 2147483647; return (s - 1) / 2147483646; }; }
function rolarAte(el) {
  const c = $("#conteudo");
  const fundo = el.offsetTop + el.offsetHeight + 120 - c.clientHeight;
  if (fundo > c.scrollTop) c.scrollTo({ top: fundo, behavior: REDUZIDO || RAPIDO ? "auto" : "smooth" });
}

// escreve texto letra a letra; "{...}" desbota depois, "[...]" borra (chuva)
async function escrever(el, texto, id, vel = 30) {
  const partes = texto.split(/(\{[^}]*\}|\[[^\]]*\])/).filter(Boolean);
  let n = 0;
  for (const p of partes) {
    const tipo = p[0] === "{" ? "apaga" : p[0] === "[" ? "borra" : "";
    const alvo = tipo ? H("span", { class: tipo }, el) : el;
    const txt = tipo ? p.slice(1, -1) : p;
    const no = document.createTextNode("");
    alvo.appendChild(no);
    for (const ch of txt) {
      vivo(id);
      no.data += ch;
      if (E.apressar || RAPIDO) continue;
      if (++n % 3 === 0) Som.caneta();
      if (n % 60 === 0) rolarAte(el);
      const d = ".!?".includes(ch) ? 380 : ",:;".includes(ch) ? 150 : vel;
      await new Promise((r) => setTimeout(r, d));
    }
    if (tipo === "borra") requestAnimationFrame(() => alvo.classList.add("molhou"));
  }
}

// ── desenhos ─────────────────────────────────────────────────
// monta o SVG, duplica os traços (efeito lápis) e desenha em ordem
function desenho(nome, pai) {
  const box = H("div", { class: "caixa-desenho" }, pai);
  box.innerHTML = DESENHOS[nome]();
  const el = box.firstElementChild;
  el.classList.add("rabisco", "d-" + nome);
  const r = semente(nome.length * 31 + 7);
  let atraso = 0;
  el.querySelectorAll(".t").forEach((t) => {
    t.setAttribute("pathLength", "1");
    const dur = +(t.dataset.dur || .5);
    const sombra = t.cloneNode();
    sombra.classList.add("lapis");
    sombra.setAttribute("transform", `translate(${(r() * 1.6 - .8).toFixed(2)} ${(r() * 1.2 - .4).toFixed(2)})`);
    for (const p of [t, sombra]) {
      p.style.setProperty("--dur", dur + "s");
      p.style.setProperty("--atraso", atraso + "s");
    }
    t.after(sombra);
    atraso += dur * .75;
  });
  requestAnimationFrame(() => el.classList.add("desenha"));
  return { el, box, dur: atraso * 1000 + 300 };
}

async function mostrarDesenho(nome, pai, id) {
  const d = desenho(nome, pai);
  rolarAte(d.box);
  let n = 0;
  const t0 = performance.now();
  while (performance.now() - t0 < d.dur && !E.apressar && !RAPIDO) {
    vivo(id);
    if (n++ % 2 === 0) Som.caneta();
    await espera(110);
  }
  d.el.classList.add("cheia");
  if (E.apressar || RAPIDO) d.el.classList.add("pronto");
  await pausa(400, id);
  return d;
}

// ── efeitos de página ────────────────────────────────────────
const EFEITOS = {
  // a sala de cima e as frases vão sumindo
  async apagar(c, id) {
    await pausa(600, id);
    const cadeiras = [...c.querySelectorAll(".cadeira")].sort(() => Math.random() - .5);
    const frases = [...c.querySelectorAll(".apaga")];
    const cada = Math.ceil(cadeiras.length / (frases.length + 1));
    let j = 0;
    for (let i = 0; i < cadeiras.length; i++) {
      cadeiras[i].classList.add("sumiu");
      if (i > 0 && i % cada === 0 && frases[j]) frases[j++].classList.add("sumiu");
      await pausa(120, id);
    }
    frases.forEach((f) => f.classList.add("sumiu"));
  },
  // os rabiscos se acalmam e viram uma linha só
  async acalmar(c, id) {
    const svg = c.querySelector(".d-estimulos");
    if (!svg) return;
    svg.classList.add("calmo");
    Som.musica({ vol: .8 });
    await pausa(2200, id);
  },
  // a página treme de raiva
  async tremer(c, id) {
    const f = $("#folha");
    f.classList.remove("treme"); void f.offsetWidth; f.classList.add("treme");
    Som.rasgo();
    await pausa(700, id);
  },
};

// escreve uma página comum: textos, notas, desenhos, efeitos e pausas
async function escreverItens(itens, c, id) {
  for (const item of itens) {
    vivo(id);
    if (typeof item === "string") {
      const p = H("p", { class: "txt" }, c);
      rolarAte(p);
      await escrever(p, item, id);
      rolarAte(p);
      await pausa(550, id);
    } else if (item.nota) {
      const r = (Math.random() * 5 - 4).toFixed(1);
      const n = H("span", { class: "nota", style: `--r:${r}deg` }, c);
      rolarAte(n);
      await escrever(n, item.nota, id, 45);
      await pausa(450, id);
    } else if (item.desenho) {
      await mostrarDesenho(item.desenho, c, id);
    } else if (item.efeito) {
      await EFEITOS[item.efeito](c, id);
    } else if (item.pausa) {
      await pausa(item.pausa, id);
    }
  }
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

// ── chuva 3D (canvas por cima da folha) ──────────────────────
const Chuva = (() => {
  let cv, g, gotas = [], molhados = [], alvo = 0, atual = 0, rodando = false, ult = 0, w = 0, h = 0, media = .016, cortou = 0, limite = 0;
  function medir() {
    const f = $("#folha").getBoundingClientRect();
    w = f.width; h = f.height;
    cv.width = w; cv.height = h;
  }
  function nova(z = Math.random()) {
    return { x: Math.random() * (w + 80) - 40, y: -Math.random() * h, z: .25 + z * .75 };
  }
  function passo(t) {
    const dt = Math.min(.05, (t - ult) / 1000 || .016); ult = t;
    // celular lento: menos gotas (mantém a página leve)
    media = media * .95 + dt * .05;
    if (media > .034 && gotas.length > 40 && t - cortou > 1500) { gotas.length = Math.floor(gotas.length * .75); limite = gotas.length; cortou = t; }
    atual += (alvo - atual) * Math.min(1, dt * .6);
    g.clearRect(0, 0, w, h);
    // manchas molhadas no papel, escorrendo devagar
    for (const m of molhados) {
      m.y += m.vy * dt; m.vida -= dt;
      const a = Math.max(0, Math.min(1, m.vida / 3)) * .16;
      g.fillStyle = `rgba(60,70,90,${a})`; g.beginPath(); g.ellipse(m.x, m.y, m.r * .8, m.r, 0, 0, 7); g.fill();
      g.strokeStyle = `rgba(60,70,90,${a * .7})`; g.lineWidth = m.r * .35;
      g.beginPath(); g.moveTo(m.x, m.y); g.lineTo(m.x, m.y - m.rastro); g.stroke();
      m.rastro = Math.min(m.rastro + m.vy * dt, 90);
    }
    molhados = molhados.filter((m) => m.vida > 0);
    // gotas: as de perto são maiores, mais rápidas e mais fortes (profundidade)
    const n = Math.floor(gotas.length * atual);
    g.lineCap = "round";
    for (let i = 0; i < n; i++) {
      const d = gotas[i];
      const v = 520 + d.z * 900;
      d.y += v * dt; d.x += v * .12 * dt;
      const len = 8 + d.z * 26;
      g.strokeStyle = `rgba(70,88,120,${.12 + d.z * .45})`;
      g.lineWidth = .6 + d.z * 1.6;
      g.beginPath(); g.moveTo(d.x, d.y); g.lineTo(d.x - len * .12, d.y - len); g.stroke();
      if (d.y > h * (.35 + d.z * .65)) {
        // pingo cai no papel: às vezes deixa uma mancha que escorre
        if (d.z > .7 && Math.random() < .08 && molhados.length < 18)
          molhados.push({ x: d.x, y: d.y, r: 4 + Math.random() * 7, vy: 6 + Math.random() * 14, vida: 4 + Math.random() * 4, rastro: 0 });
        g.strokeStyle = `rgba(70,88,120,${.25 * d.z})`; g.lineWidth = 1;
        g.beginPath(); g.ellipse(d.x, d.y, 5 * d.z, 1.6 * d.z, 0, 0, 7); g.stroke();
        Object.assign(d, nova(d.z - .25));
      }
    }
    if (atual < .01 && alvo === 0 && !molhados.length) { rodando = false; g.clearRect(0, 0, w, h); return; }
    requestAnimationFrame(passo);
  }
  return {
    ligar(forca = 1) {
      if (!cv) { cv = $("#chuva"); g = cv.getContext("2d"); addEventListener("resize", medir); }
      medir();
      if (!limite) limite = w < 500 ? 90 : 140;
      while (gotas.length < limite) gotas.push(nova());
      alvo = forca;
      Som.chuva(forca);
      $("#folha").classList.toggle("chovendo", forca > .5);
      if (!rodando) { rodando = true; ult = performance.now(); requestAnimationFrame(passo); }
    },
    desligar() { alvo = 0; Som.chuva(0); $("#folha").classList.remove("chovendo"); },
  };
})();

// ── páginas especiais ────────────────────────────────────────
const ESPECIAIS = {
  // os dias, risquinho por risquinho, até a formatura
  async dias(pg, c, id) {
    const p = H("p", { class: "txt" }, c);
    await escrever(p, pg.antes, id);
    const cont = H("p", { class: "contador", texto: "dia 1" }, c);
    const quando = H("p", { class: "contador-data" }, c);
    const cv = H("canvas", { id: "riscos", "aria-hidden": "true" }, c);
    const fim = H("p", { class: "fim-dias" }, c);
    const depois = H("p", { class: "txt" }, c);

    const ini = new Date(INICIO_AULAS + "T12:00");
    const total = Math.round((new Date(FORMATURA + "T12:00") - ini) / 864e5) + 1;
    const grupos = Math.ceil(total / 5);
    const larg = c.clientWidth - parseFloat(getComputedStyle(c).paddingLeft) * 2;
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
    risco(total - 1, "#b8861f", 3);
    cont.textContent = "dia " + total.toLocaleString("pt-BR");
    quando.textContent = fmt(total - 1);
    Som.sinos();
    fim.textContent = pg.fim;
    fim.classList.add("ve");
    rolarAte(fim);
    await pausa(1600, id);
    await escrever(depois, pg.depois, id);
    rolarAte(depois);
  },

  // a máscara se desenha, ganha sombra e brilho, e depois cai da página
  async mascara(pg, c, id) {
    const d = await mostrarDesenho("mascara", c, id);
    await pausa(600, id);
    await escreverItens(pg.itens.slice(0, 2), c, id);
    await pausa(800, id);
    Som.queda();
    d.el.classList.add("cai");
    d.box.style.height = d.box.offsetHeight + "px";
    d.box.style.transition = "height 1.4s ease .9s";
    requestAnimationFrame(() => { d.box.style.height = "0px"; });
    await pausa(1800, id);
    Som.musica({ glock: true });
    await escreverItens(pg.itens.slice(2), c, id);
  },

  // a chuva começa devagar e vai engrossando
  async chuva(pg, c, id) {
    Chuva.ligar(.35);
    await pausa(1500, id);
    await escreverItens(pg.itens.slice(0, 2), c, id);
    Chuva.ligar(1);
    await escreverItens(pg.itens.slice(2), c, id);
  },

  // caderninho de recortes da turma
  async recortes(pg, c, id) {
    const p = H("p", { class: "txt" }, c);
    await escrever(p, pg.antes, id);
    await pausa(500, id);
    const album = H("div", { class: "album" }, c);
    const r = semente(31);
    for (const item of pg.lista) {
      vivo(id);
      const rot = (r() * 14 - 7).toFixed(1);
      const fr = (r() * 12 - 6).toFixed(1);
      const el = H("figure", { class: "recorte" + (item.grande ? " grande" : item.medio ? " medio" : ""), style: `--r:${rot}deg;margin:0` }, album);
      H("span", { class: "fita", style: `--fr:${fr}deg` }, el);
      H("img", { src: `img/recortes/${item.img}.png`, alt: "", decoding: "async" }, el);
      el.addEventListener("click", () => {
        el.classList.remove("balanca"); void el.offsetWidth; el.classList.add("balanca"); Som.cola();
      });
      if (!E.apressar && !RAPIDO) Som.cola();
      rolarAte(el);
      await pausa(650, id);
    }
  },

  // fim: a chuva para, o céu abre e a carta ganha cor
  async fim(pg, c, id) {
    $("#btPular").hidden = true;
    Chuva.desligar();
    document.body.classList.add("cor");
    const po = $("#poeira");
    if (!po.childElementCount) for (let i = 0; i < 16; i++) H("i", { style: `left:${(i * 6.3 + Math.random() * 4).toFixed(1)}%;--t:${(9 + Math.random() * 8).toFixed(1)}s;--a:${(-Math.random() * 12).toFixed(1)}s` }, po);
    Som.musica({ glock: true, pad: true });
    const arco = H("div", { class: "arco-iris", html: `<svg viewBox="0 0 300 90" aria-hidden="true">
      <path d="M20 88 A130 76 0 0 1 280 88" stroke="#e8a3a3" pathLength="1"/><path d="M34 88 A116 64 0 0 1 266 88" stroke="#ecd08e" pathLength="1"/>
      <path d="M48 88 A102 52 0 0 1 252 88" stroke="#a9d3a5" pathLength="1"/><path d="M62 88 A88 40 0 0 1 238 88" stroke="#9cc3e6" pathLength="1"/></svg>` }, c);
    requestAnimationFrame(() => arco.classList.add("abre"));
    await pausa(2200, id);
    await escreverItens(pg.itens, c, id);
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
    await pausa(1400, id);
    const conv = H("p", { class: "txt convite" }, c);
    rolarAte(conv);
    await escrever(conv, TEXTOS.convite, id);
    const acoes = H("div", { class: "acoes" }, c);
    const bF = H("button", { class: "botao principal", type: "button", texto: TEXTOS.botoes.frase }, acoes);
    const bM = H("button", { class: "botao", type: "button", texto: TEXTOS.botoes.mural }, acoes);
    const acoes2 = H("div", { class: "acoes pequenas" }, c);
    const b1 = H("button", { class: "botao", type: "button", texto: TEXTOS.botoes.denovo }, acoes2);
    const b2 = H("button", { class: "botao", type: "button", texto: TEXTOS.botoes.copiar }, acoes2);
    bF.addEventListener("click", () => Mural.abrirFormulario());
    bM.addEventListener("click", () => Mural.abrirMural());
    b1.addEventListener("click", () => { document.body.classList.remove("cor"); irPara(1); });
    b2.addEventListener("click", async () => {
      const link = location.origin + location.pathname;
      try {
        if (navigator.share && matchMedia("(pointer: coarse)").matches) await navigator.share({ title: document.title, url: link });
        else if (navigator.clipboard) { await navigator.clipboard.writeText(link); b2.textContent = TEXTOS.botoes.copiado; }
        else copiarVelho(link, b2);
      } catch (e) {
        if (!e || e.name !== "AbortError") copiarVelho(link, b2);
      }
    });
    H("p", { class: "credito", texto: TEXTOS.credito }, c);
    acoes.classList.add("ve"); acoes2.classList.add("ve");
    rolarAte(acoes2);
  },
};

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
  const pg = PAGS[n - 1];
  c.classList.remove("sai", "entra", "raiva");
  c.innerHTML = "";
  c.scrollTop = 0;
  void c.offsetWidth;
  c.classList.add("entra");
  if (pg.raiva) c.classList.add("raiva");
  $("#folha").classList.toggle("rasgada", !!pg.raiva);
  E.pagina = n;
  $("#folio").textContent = `${n} / ${TOTAL}`;
  $("#btPular").hidden = n === TOTAL;
  manchas(n);
  // a chuva continua fraquinha depois da página da chuva, e para no fim
  const iChuva = PAGS.findIndex((p) => p.tipo === "chuva") + 1;
  if (n > iChuva && n < TOTAL) Chuva.ligar(.3);
  else if (n < iChuva) Chuva.desligar();
  if (n < TOTAL) document.body.classList.remove("cor");
  try {
    if (pg.cabeca) {
      H("h2", { class: "cabeca", texto: pg.cabeca }, c);
      H("p", { class: "data", texto: new Date(FORMATURA + "T12:00").toLocaleDateString("pt-BR", { day: "numeric", month: "long", year: "numeric" }) }, c);
    }
    if (pg.tipo) await ESPECIAIS[pg.tipo](pg, c, id);
    else await escreverItens(pg.itens, c, id);
    if (n < TOTAL) {
      await esperarVirar(id);
      irPara(n + 1);
    }
  } catch (e) {
    if (e === PARAR) return;
    console.error(e);
    // algo falhou nesta página: mostra o resto do texto direto e deixa seguir
    try {
      if (!pg.tipo && pg.itens) for (const it of pg.itens) if (typeof it === "string" && c.textContent.indexOf(it.slice(0, 30)) < 0) H("p", { texto: it.replace(/[{}\[\]]/g, "") }, c);
      if (n < TOTAL && id === E.corrida) { await esperarVirar(id); irPara(n + 1); }
    } catch (e2) { /* desistiu da página */ }
  }
}

// toque na folha: apressa a escrita, ou vira a página quando ela terminou
function aoTocarFolha(ev) {
  if (ev.target.closest("button, .recorte, a, #painel")) return;
  if (E.esperandoVirar) E.esperandoVirar();
  else E.apressar = true;
}

// copiar em navegador antigo (sem navigator.clipboard)
function copiarVelho(link, bt) {
  const t = H("textarea", { readonly: "" }, document.body);
  t.value = link; t.style.position = "fixed"; t.style.opacity = "0";
  t.select();
  let ok = false;
  try { ok = document.execCommand("copy"); } catch (e) {}
  t.remove();
  bt.textContent = ok ? TEXTOS.botoes.copiado : link;
}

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
    env.classList.add("aberto");
    // som nunca pode travar a abertura (celular sem áudio, navegador velho)
    try { Som.iniciar(); Som.musica({ vol: .8 }); Som.lacre(); } catch (e) {}
    await espera(750);
    try { Som.papel(); } catch (e) {}
    env.classList.add("subiu");
    await espera(900);
    abrirFolha(1);
  });
}

function abrirFolha(n, direto = false) {
  if (direto) $("#cenaEnvelope").hidden = true;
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
  // teclado: espaço, Enter ou seta para a direita também avançam
  addEventListener("keydown", (ev) => {
    if ($("#folha").hidden || !$("#painel").hidden) return;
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
if (inicial >= 1 && inicial <= TOTAL) abrirFolha(inicial, true);
// teste: ?abrir=frase ou ?abrir=mural abre o painel do mural direto
// ?mural abre direto o céu da turma (link da bio ou do grupo)
if (Q.has("mural")) Mural.abrirMural();
if (Q.get("abrir") === "frase") Mural.abrirFormulario();
if (Q.get("abrir") === "mural") Mural.abrirMural();
if (Q.get("abrir") === "foto") Mural.abrirMural().then(() => { const b = document.querySelector('.botao.foto[data-formato="' + (Q.get("formato") || "post") + '"]'); if (b) b.click(); });
