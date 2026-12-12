"use strict";
// ─────────────────────────────────────────────────────────────
// TODOS os textos da carta moram aqui. Pode mudar à vontade.
// Cada parágrafo é um texto. Para uma palavra desbotar depois
// de escrita (memória apagando), coloque entre { }.
// Notas vermelhas da margem: { nota: "..." }.
// ─────────────────────────────────────────────────────────────

const INICIO_AULAS = "2024-02-01";   // primeiro dia do 1º ano (aproximado)
const FORMATURA = "2026-12-12";      // dia da formatura

const TEXTOS = {
  envelope: {
    titulo: "Carta aberta para Informática 2",
    para: "para: 3INFO2",
    de: "de: Francisco",
    dica: "toque no meio para abrir",
  },

  // página 1
  comeco: [
    "Informática 2,",
    "No começo, alguns parentes meus me zoavam. Diziam que eu ia morar aqui, dormir aqui. Era o jeito deles de dizer que eu ia ter que estudar e trabalhar muito.",
    "E eles até que estavam certos.",
    { nota: "-F. e pode dormi, pode?" },
    "Aqui se tornou minha casa. Ou melhor: vocês se tornaram minha casa. Cada um de vocês.",
  ],

  // página 2
  esquecer: [
    "Uma das minhas maiores agonias sempre foi saber que o presente vai se esquecendo. Os detalhes vão se apagando, e não há nada que a gente possa fazer.",
    "As piadas internas. Os momentos engraçados. As situações tão absurdas que ninguém acredita, a não ser quem viveu.",
    { nota: "gente, silêncio." },
    "{O lugar onde cada um sempre sentava.} {Os apelidos que surgiram sem ninguém perceber.} {O barulho da sala.}",
    { nota: "cadê o crachá?!" },
    "Tudo isso vai ser esquecido. É a sinfonia virando cacofonia. Eu sei que vai acontecer, mas não gosto da ideia de aceitar.",
  ],

  // página 3
  agora: [
    "Agora, no tempo em que estamos quase nos formando, admito: me sinto mal por saber que não vou mais ver vocês. Posso até ver, mas não vai ser como antes.",
    "Essa sensação é horrível. Eu sabia que isso ia acontecer, e mesmo assim não tinha nada que eu pudesse fazer.",
    { nota: "-F. (pesou o clima)" },
    "Esperei tanto por esse dia, porque demorou demais. Mas, ao mesmo tempo, eu queria que tivesse durado mais.",
  ],

  // página 4 (contagem dos dias)
  dias: {
    antes: "Contei.",
    depois: "Dias que eu não troco por nada.",
    fim: "formatura.",
  },

  // página 5
  mascara: [
    "A formatura vai ser um baile de máscaras.",
    "Mas quero que saibam: foi aqui, com vocês, que eu finalmente pude tirar a minha. Onde eu podia ser eu.",
    // a máscara cai aqui
    "Nessa noite todo mundo vai usar uma. Eu não preciso. Não preciso esconder nada do que eu sou, nem o que eu sinto por vocês.",
  ],

  // página 6 (recortes da arte da camisa)
  recortes: {
    antes: "Isso aqui só faz sentido pra gente. E é por isso que é nosso.",
    // nome do arquivo em img/recortes/ (sem .png). "medio" e "grande" deixam o recorte maior.
    lista: [
      { img: "talento", grande: true }, { img: "liberou", medio: true }, { img: "silencio" }, { img: "takeonme", grande: true },
      { img: "inferno" }, { img: "queima" }, { img: "diskiviu", grande: true }, { img: "desiste" },
      { img: "cracha" }, { img: "barao", medio: true }, { img: "clima", medio: true }, { img: "virada", medio: true },
      { img: "protags" }, { img: "dormir" }, { img: "interrupt", medio: true }, { img: "transcender", medio: true },
      { img: "chiquitito" }, { img: "ensaio" }, { img: "estranho" }, { img: "ponto" },
      { img: "babado" }, { img: "telefome" }, { img: "celular", medio: true }, { img: "peao", medio: true },
    ],
  },

  // página 7
  fim: [
    "Obrigado, Informática 2. Por cada risada, cada aula, cada dia.",
    "Por terem sido minha casa.",
    "Com carinho, e sem máscara nenhuma,",
  ],
  assinatura: "Francisco Audir",
  carimbo: { volta: "INFORMÁTICA 2 · TERCEIRÃO ·", meio: "12.12.26" },
  botoes: { denovo: "ler de novo", copiar: "copiar link", copiado: "link copiado" },
  credito: "feito por Francisco Audir (@filho.af)",

  ui: { virar: "toque para virar a página", pular: "pular", mudo: "som" },
};
