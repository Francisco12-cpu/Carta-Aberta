"use strict";
// ─────────────────────────────────────────────────────────────
// Configuração do mural (frases e assinaturas da turma).
// Enquanto url e chave estiverem vazios, o site mostra "o mural abre em breve".
// Passo a passo para preencher: MURAL-PASSO-A-PASSO.md (na pasta do projeto).
// A chave aqui é a "publishable" do Supabase: ela pode ficar pública,
// quem protege os dados são as regras do banco (o site só envia e lê).
// Sem aprovação: a frase aparece no mural assim que é enviada.
// ─────────────────────────────────────────────────────────────
const MURAL = {
  url: "https://nujctnqzkhntwlxhgscd.supabase.co",
  chave: "sb_publishable_yW3XV9We45gZpFDDkC1TQA_ZmSxw-Qq",  // chave publishable (pode ser pública)
  abre: "2026-12-12T00:00:00-03:00",   // quando o mural começa a aceitar frases
  fecha: "2027-01-31T23:59:00-03:00",  // quando para de aceitar (o mural continua visível)
};

// nomes que aparecem na lista "quem é você?"
const NOMES_TURMA = [
  "Ana Luiza", "Antônio Rairton", "Arthur Soares", "Bianca Moraes", "Carlos Eduardo",
  "David Erick", "Emilly Nascimento", "Erick Luann", "Francisco Audir", "Gabriel Gleysom",
  "Guilherme Cavalcante", "Jamilly Vitória", "João Emanuel", "Lara Silva", "Lucas Adriano",
  "Luige Oliveira", "Maria Clara", "Matheus Silva", "Maxwell Araújo", "Pedro Gabriel",
  "Raylane Costa", "Rodrigo Santos", "Sebastião Ribeiro", "Victor Kalew", "Ytalo Santos",
];
