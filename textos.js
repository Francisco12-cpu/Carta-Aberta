"use strict";
// ─────────────────────────────────────────────────────────────
// TODOS os textos da carta moram aqui. Pode mudar à vontade.
// Cada página é uma lista. Dentro dela:
//   "texto"              -> parágrafo escrito letra a letra
//   "{trecho}"           -> esse trecho desbota depois (memória apagando)
//   "[trecho]"           -> esse trecho borra (chuva)
//   { nota: "..." }      -> nota vermelha na margem
//   { desenho: "nome" }  -> desenho a lápis (nomes em desenhos.js)
//   { efeito: "nome" }   -> efeito da página (apagar, acalmar, tremer)
//   { pausa: 1500 }      -> espera um pouco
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

  paginas: [
    // 1. o começo
    { cabeca: "Carta aberta", itens: [
      "Informática 2,",
      "No começo, alguns parentes meus me zoavam. Diziam que eu ia morar aqui, dormir aqui. Era o jeito deles de dizer que eu ia ter que estudar e trabalhar muito.",
      "E eles até que estavam certos.",
      { desenho: "dormindo" },
      { nota: "-F. e pode dormi, pode?" },
      "Aqui se tornou minha casa. Ou melhor: vocês se tornaram minha casa. Cada um de vocês.",
    ]},

    // 2. por acaso
    { itens: [
      "Eu caí nessa sala por acaso.",
      "Na hora de escolher o curso, eu não tinha prestado muita atenção. Falei várias opções, e sempre me pediam a segunda, a terceira. Hoje eu nem lembro qual foi a primeira. Nem lembro direito qual curso eu escolhi. Só sei que caí na Informática 2.",
      { desenho: "sorteio" },
      "E eu não poderia pedir sala melhor.",
      "Já me peguei pensando qual seria a combinação de sala perfeita pra mim: a que tivesse mais gente que eu conheço, mais gente com quem eu gosto de conviver, o melhor ambiente. Eu juro, sem brincadeira: não consegui pensar em nenhuma melhor.",
      "O máximo que eu mudaria seria colocar mais algumas pessoas, como o Saulo, o Antônio, e agora o Oeysa e o Iago, que saíram. Mas a Informática 2 sempre foi uma sala aberta. Quem não era daqui acabou sendo também.",
      "Então não tem nada que eu precise mudar.",
    ]},

    // 3. o que eu não quero esquecer (a sala some)
    { itens: [
      "Uma das minhas maiores agonias sempre foi saber que o presente vai se esquecendo. Os detalhes vão se apagando, e não há nada que a gente possa fazer.",
      "As piadas internas. Os momentos engraçados. As situações tão absurdas que ninguém acredita, a não ser quem viveu.",
      { nota: "gente, silêncio." },
      { desenho: "sala" },
      "{O lugar onde cada um sempre sentava.} {Os apelidos que surgiram sem ninguém perceber.} {O barulho da sala.}",
      { nota: "cadê o crachá?!" },
      "Tudo isso vai ser esquecido. É a sinfonia virando cacofonia. Eu sei que vai acontecer, mas não gosto da ideia de aceitar.",
      { efeito: "apagar" },
    ]},

    // 4. eu não sou fácil
    { itens: [
      "Eu sei que não sou uma pessoa fácil. Tenho mudanças de humor, umas coisas na cabeça que me deixam estranho e difícil de entender. Perdi as contas de quantas vezes eu pensei uma coisa, falei, e a pessoa entendeu outra. E eu não consegui me explicar.",
      "Lembro como se fosse ontem: a gente falando das fotos de formatura, de como editam a foto pra pessoa ficar mais bonita sem mudar demais, pra não parecer falso. Fizeram a piada de que finalmente o Maxwell ia ficar bonito na foto.",
      { desenho: "camera" },
      "E eu, pensando de verdade em como eles conseguiriam deixar alguém mais bonito sem mudar os traços reais, falei: \"será que eles conseguem?\"",
      "Pareceu que eu estava dizendo que nem editando dava jeito. Todo mundo riu. E eu nunca consegui explicar.",
      "Maxwell: não era isso. Eu estava pensando na edição. Desculpa por só falar agora.",
      { nota: "-F. eu sou assim." },
    ]},

    // 5. o barulho (rabiscos que se acalmam)
    { itens: [
      "E tem o barulho. Na verdade não é o barulho que me incomoda, são os estímulos. É coisa demais acontecendo ao mesmo tempo, coisa demais pra processar por segundo.",
      { desenho: "estimulos" },
      "Como eu sou alguém que observa e analisa tudo, quando tem muita coisa acontecendo eu simplesmente travo. Por isso eu quase nunca consigo falar. Nem pedir silêncio.",
      "Mesmo assim, muitos de vocês pediam silêncio por mim.",
      "O Arthur uma vez viu que eu estava assim. O Guilherme pediu silêncio. E o Atu viu que eu estava sobrecarregado e começou uma mini batalha de rap comigo, só pra eu conseguir focar numa coisa só. Isso me ajudou muito.",
      { efeito: "acalmar" },
      "Mesmo com tudo isso, vocês me aceitaram. E fizeram daqui um lar.",
    ]},

    // 6. as cartas que eu não consegui terminar
    { itens: [
      "Eu fico com muita raiva de uma coisa: não consegui fazer essa carta ser o que eu queria.",
      "O plano original era fazer uma carta para cada um de vocês. Ia ter uma bolinha para cada pessoa, e cada um ia entrar e ler o que eu escrevi só pra ele. Todos, sem exceção. Cheguei a escrever quase todas. Acho que todo mundo da Info 2 já tem uma carta escrita. E também gente que não é da Info 2: o Saulo, o Antônio, alguns professores.",
      { desenho: "envelopes" },
      "Mas não deu tempo de colocar no site. E isso me irrita muito.",
      "Me irrita não poder falar da nostalgia que a Bianca me traz, que me lembra o tempo do Marcelino, um pouco da infância.",
      "Da segurança que o Lucas passa. Um amigo, um ombro amigo. Muito bom, principalmente em tempos como esse.",
      "De como eu posso falar sem medo de julgamento com o Kalew.",
      "De como eu sempre posso esperar uma piada muito boa do Ícaro.",
      "De ver a Mazu contando, toda animada, a ideia nova dela para algum RPG aleatório.",
      "De como eu admiro a Maria, que eu sempre vi como alguém muito inteligente, com um futuro brilhante.",
    ]},

    // 7. Matheus
    { itens: [
      "E até das pessoas com quem eu não converso. Porque, mesmo sem falar, eu escuto tudo e analiso, por mais que não pareça.",
      "O Matheus, por exemplo. A gente quase não troca palavra. Dá pra contar nos dedos as vezes que eu falei com ele. Parecia que a gente não tinha nada em comum.",
      "Até que um dia eu vi o YouTube dele, os vídeos que apareciam pra ele. E levei um susto: era igual ao meu. Os mesmos canais. Os mesmos gostos.",
      { desenho: "celulares" },
      "A gente até chegou a conversar um tempão sobre o Batman Absoluto.",
      "E me irrita que eu só percebi isso agora. Agora que eu finalmente achei assunto, motivo pra conversar, acabou. Não vai ter mais tempo.",
      "É como se preparar a viagem inteira e, no fim, ela não acontecer porque choveu.",
    ]},

    // 8. raiva (letra forte, papel rasgado)
    { raiva: true, itens: [
      "Me irrita ter demorado tanto pra me sentir à vontade com vocês. Pra me sentir em casa. Pra ver vocês não só como uma família, mas como um lar.",
      "E agora que eu finalmente consegui, acaba.",
      { efeito: "tremer" },
      "Dá a sensação de que todo o esforço foi em vão. Eu gosto de pensar que foi muito bom enquanto durou. Mas mesmo assim a sensação não deixa de ser raiva. Raiva de que vai acabar. Raiva de sentir que o esforço vai ser desperdiçado.",
      "E não só raiva. Agonia também. E tantas outras palavras que eu queria dizer e não vou conseguir.",
      { desenho: "amassado" },
      "Por isso eu fiz essa carta aberta. E mesmo com ela, eu ainda não consigo dizer tudo.",
      "Talvez no futuro eu atualize esse site e coloque a carta de cada um. Provavelmente vou. Mesmo que algumas pessoas não leiam. Porque uma carta aberta é muito mais sobre eu poder falar do que sobre alguém escutar.",
    ]},

    // 9. agora
    { itens: [
      "Agora, quase nos formando, admito: me sinto mal por saber que não vou mais ver vocês. Posso até ver, mas não vai ser como antes.",
      "Essa sensação é horrível. Eu sabia que isso ia acontecer, e mesmo assim não tinha nada que eu pudesse fazer.",
      { nota: "-F. (pesou o clima)" },
      "Esperei tanto por esse dia, porque demorou demais. Mas, ao mesmo tempo, eu queria que tivesse durado mais.",
    ]},

    // 10. os dias
    { tipo: "dias", antes: "Contei.", depois: "Dias que eu não troco por nada.", fim: "formatura." },

    // 11. a máscara
    { tipo: "mascara", itens: [
      "A formatura vai ser um baile de máscaras.",
      "Mas quero que saibam: foi aqui, com vocês, que eu finalmente pude tirar a minha. Onde eu podia ser eu.",
      "Nessa noite todo mundo vai usar uma. Eu não preciso. Não preciso esconder nada do que eu sou, nem o que eu sinto por vocês.",
    ]},

    // 12. a chuva (chuva 3D na página)
    { tipo: "chuva", itens: [
      "Eu sempre amei a chuva. Tudo nela.",
      "O barulho, que me traz paz e vontade de descansar. O cheiro, que me dá vontade de deitar e ficar em casa desenhando. O frio, que me faz sentir seguro e confortável dentro de casa.",
      "A sensação da chuva em casa sempre me deixou feliz. Sempre foi assim.",
      "E ela tem um significado que eu gosto muito, que combina perfeitamente com hoje: limpeza da alma, e novos começos.",
      "Pode ser que hoje o céu esteja sem nenhuma nuvem. Mas eu aviso: na formatura vai estar chovendo.",
      "Mesmo sem nuvens, eu vou sentir a paz que aquele barulho traz. A calma. A sensação de estar em casa, seguro. Porque eu vou estar em casa ali. Vai ser um novo começo.",
      "Mesmo que vocês não vejam, eu garanto: vai chover. Pelo menos pra mim.",
      { pausa: 800 },
      "Então, se o meu [rosto estiver molhado], é por causa da chuva.",
    ]},

    // 13. o caderninho (recortes da arte da camisa)
    { tipo: "recortes",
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

    // 14. fechar os olhos
    { itens: [
      "Eu queria muito que alguém tivesse gravado todos os nossos anos juntos, num pendrive, pra eu poder assistir de novo sempre que quisesse.",
      { desenho: "pendrive" },
      "Eu não confio muito na minha memória pra isso. Odeio ter que confiar nela.",
      "Queria poder ter a Informática 2 pra sempre. Que um dia, cansado, ou com saudade, eu pudesse fechar os olhos e acordar na minha cadeira de novo.",
      "Olhar ao redor, como eu fiz tantas vezes. Ver a sala inteira. O pessoal conversando atrás de mim. As piadas estranhas, as conversas que eu não entendia. Me sentir em casa.",
      { desenho: "carteira" },
      "Deitar a cabeça na mesa e só ficar ali, ouvindo, participando.",
    ]},

    // 15. obrigado (a carta ganha cor)
    { tipo: "fim", itens: [
      "Obrigado, Informática 2.",
      "Obrigado por me fazer sentir em casa. Obrigado por serem a minha casa. Obrigado por me aceitarem.",
      "E não só a Informática 2: o Saulo, os professores, todo mundo que eu só conheci nessa escola. Obrigado, muito obrigado mesmo.",
      "Vocês não sabem o quanto essas palavras vêm do peito. Nem há quanto tempo eu carrego elas. Nem o quanto são sinceras.",
      "Eu já repeti tantas vezes, e mesmo assim nunca vai fazer jus ao que eu sinto. Talvez nunca faça. O que me resta é esperar que vocês entendam. Sei que vai ser difícil entender o quanto eu sou grato, mas é assim que eu consigo me comunicar. Espero que seja o suficiente, pelo menos por enquanto.",
      "Eu não sei o que vem daqui pra frente. Mas o que teve até aqui já é suficiente pra me deixar feliz com o futuro.",
      "De mim para vocês,",
    ]},
  ],

  assinatura: "Francisco Audir",
  carimbo: { volta: "INFORMÁTICA 2 · TERCEIRÃO ·", meio: "12.12.26" },
  convite: "Agora, se quiserem, deixem uma frase e a assinatura de vocês. Pra ficar guardado aqui um pedacinho de cada um da Informática 2.",
  botoes: {
    frase: "deixar minha frase", mural: "ver o mural",
    denovo: "ler de novo", copiar: "copiar link", copiado: "link copiado",
  },
  credito: "feito por Francisco Audir (@filho.af)",
  ui: { virar: "toque para virar a página", pular: "pular" },
};
