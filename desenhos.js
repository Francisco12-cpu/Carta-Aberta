"use strict";
// ─────────────────────────────────────────────────────────────
// Desenhos a lápis (SVG). Cada caminho com class="t" se desenha sozinho,
// em ordem. data-dur = segundos daquele traço.
// class="h" = sombra hachurada (aparece depois do traço).
// class="f" = preenchimento ou texto (aparece no fim).
// O motor duplica cada traço levemente torto, para parecer lápis de verdade.
// ─────────────────────────────────────────────────────────────

// hachura em 45 graus dentro de um retângulo (sombra de lápis)
function hachura(x, y, w, h, passo = 6) {
  let d = "";
  for (let c = passo / 2; c < w + h; c += passo) {
    let sx = x + c, sy = y, ex = x + c - h, ey = y + h;
    if (c > w) { sx = x + w; sy = y + (c - w); }
    if (c < h) { ex = x; ey = y + c; }
    d += `M${sx.toFixed(1)} ${sy.toFixed(1)} L${ex.toFixed(1)} ${ey.toFixed(1)} `;
  }
  return d;
}

const DESENHOS = {
  // menino (cabelo cacheado, óculos) dormindo na carteira
  dormindo: () => `<svg viewBox="0 0 300 200" aria-hidden="true">
    <path class="h" d="${hachura(54, 182, 200, 10, 7)}"/>
    <path class="t" data-dur=".7" d="M40 104 L250 96 L262 112 L52 121 Z"/>
    <path class="t" data-dur=".3" d="M52 121 L52 128 L262 119 L262 112"/>
    <path class="t" data-dur=".5" d="M60 128 L58 186 M252 119 L254 180 M74 124 L73 172 M240 116 L241 168"/>
    <path class="t" data-dur=".5" d="M70 108 L108 104 L114 112 L76 116 Z M108 104 L146 101 L150 109 L114 112"/>
    <path class="t" data-dur=".4" d="M80 110 L104 108 M118 108 L142 106 M84 113 L100 112"/>
    <path class="t" data-dur=".3" d="M152 110 L170 108 L175 107 L171 110"/>
    <path class="t" data-dur=".6" d="M150 102 C162 94 192 92 210 97 C214 103 204 108 188 108 C172 109 160 108 150 102 Z"/>
    <path class="t" data-dur=".5" d="M164 86 a16 15 0 1 0 32 0 a16 15 0 1 0 -32 0"/>
    <path class="t" data-dur=".9" d="M164 82 c-4 -6 2 -11 6 -7 c-1 -7 8 -9 10 -3 c1 -7 10 -7 10 0 c4 -5 11 -1 8 5 c6 0 6 8 1 9 c4 3 1 9 -4 7"/>
    <path class="t" data-dur=".4" d="M170 92 a4 3.4 0 1 0 8 0 a4 3.4 0 1 0 -8 0 M180 92 a4 3.4 0 1 0 8 0 a4 3.4 0 1 0 -8 0 M178 92 L180 92"/>
    <path class="t" data-dur=".6" d="M198 92 C220 90 234 102 238 122 L240 144"/>
    <path class="t" data-dur=".5" d="M240 144 L218 150 L214 182 M236 146 L210 162 L204 182"/>
    <path class="t" data-dur=".6" d="M228 146 L266 143 M232 146 L231 184 M262 143 L264 180 M266 143 L272 106 L266 104"/>
    <path class="t" data-dur=".7" d="M92 184 C88 158 96 146 114 146 C132 146 138 158 134 184 Z M100 164 L126 164 L126 178 L100 178 Z M106 148 C106 136 122 136 122 148"/>
    <path class="h" d="${hachura(102, 166, 22, 11, 4)}"/>
    <path class="t" data-dur=".7" d="M212 62 l10 0 l-10 10 l10 0 M228 46 l8 0 l-8 8 l8 0 M240 32 l6 0 l-6 6 l6 0"/>
  </svg>`,

  // a urna de sorteio: o papel sai e abre mostrando INFO 2
  sorteio: () => `<svg viewBox="0 0 300 200" aria-hidden="true">
    <path class="t" data-dur=".7" d="M70 110 L190 110 L196 186 L64 186 Z"/>
    <path class="t" data-dur=".4" d="M70 110 L86 96 L206 96 L190 110 M206 96 L212 172 L196 186"/>
    <path class="t" data-dur=".3" d="M112 104 L160 104"/>
    <path class="h" d="${hachura(196, 100, 14, 84, 5)}"/>
    <path class="t" data-dur=".4" d="M96 142 l14 -6 l4 10 l-14 6 z M140 150 l12 4 l-4 10 l-12 -4 z M118 166 l14 -2 l2 10 l-14 2 z"/>
    <path class="t" data-dur=".5" d="M84 132 c-2 -10 10 -12 12 -4 c2 8 -8 8 -6 14 M89 150 l0 2"/>
    <path class="t" data-dur=".5" d="M160 120 c-2 -10 10 -12 12 -4 c2 8 -8 8 -6 14 M165 138 l0 2"/>
    <path class="t" data-dur=".4" d="M150 92 C160 70 172 58 190 48"/>
    <path class="t" data-dur=".7" d="M188 18 L262 8 L270 62 L196 72 Z M192 44 L266 34"/>
    <path class="t" data-dur=".3" d="M170 52 l-10 -4 M176 40 l-10 -6 M182 30 l-8 -8"/>
    <text class="f" x="231" y="48" text-anchor="middle" transform="rotate(-8 231 48)" font-family="Caveat, cursive" font-weight="700" font-size="26" fill="#2a1f14">INFO 2</text>
  </svg>`,

  // a sala vista de cima: as carteiras somem uma por uma
  sala: () => {
    let s = `<svg viewBox="0 0 300 220" aria-hidden="true" class="sala">
      <path class="t" data-dur=".6" d="M14 14 L286 14 L286 206 L14 206 Z"/>
      <path class="t" data-dur=".4" d="M80 20 L220 20 M80 26 L220 26"/>
      <path class="t" data-dur=".3" d="M118 40 L182 40 L182 56 L118 56 Z"/>
      <path class="t" data-dur=".3" d="M286 150 L286 196 M286 150 C266 152 262 176 266 196"/>`;
    for (let r = 0; r < 5; r++) for (let c = 0; c < 6; c++) {
      const x = 34 + c * 42, y = 74 + r * 26;
      s += `<g class="cadeira"><path class="t" data-dur=".08" d="M${x} ${y} l26 0 l0 12 l-26 0 z M${x + 6} ${y + 14} l14 0 l0 6 l-14 0 z"/></g>`;
    }
    return s + `</svg>`;
  },

  // câmera de foto de formatura
  camera: () => `<svg viewBox="0 0 300 180" aria-hidden="true">
    <path class="t" data-dur=".8" d="M70 60 L110 60 L122 42 L178 42 L190 60 L230 60 Q240 60 240 70 L240 150 Q240 160 230 160 L70 160 Q60 160 60 150 L60 70 Q60 60 70 60 Z"/>
    <path class="t" data-dur=".6" d="M114 108 a36 36 0 1 0 72 0 a36 36 0 1 0 -72 0"/>
    <path class="t" data-dur=".5" d="M126 108 a24 24 0 1 0 48 0 a24 24 0 1 0 -48 0"/>
    <path class="t" data-dur=".3" d="M138 98 c4 -6 12 -8 18 -6"/>
    <path class="h" d="${hachura(134, 100, 32, 30, 4)}"/>
    <path class="t" data-dur=".3" d="M78 72 L100 72 L100 84 L78 84 Z M206 72 a6 6 0 1 0 12 0 a6 6 0 1 0 -12 0"/>
    <path class="t" data-dur=".5" d="M250 52 l8 -8 M252 66 l12 0 M248 38 l4 -12"/>
    <text class="f" x="150" y="30" text-anchor="middle" font-family="Caveat, cursive" font-weight="700" font-size="22" fill="#7e2217">será que eles conseguem?</text>
  </svg>`,

  // estímulos: rabiscos que enchem tudo (depois se acalmam numa linha só)
  estimulos: () => {
    const r = (() => { let s = 99; return () => { s = (s * 16807) % 2147483647; return (s - 1) / 2147483646; }; })();
    let s = `<svg viewBox="0 0 300 160" aria-hidden="true" class="estimulos">`;
    for (let i = 0; i < 14; i++) {
      let x = 20 + r() * 260, y = 20 + r() * 120, d = `M${x.toFixed(0)} ${y.toFixed(0)}`;
      for (let k = 0; k < 7; k++) { x = Math.min(290, Math.max(10, x + (r() - .5) * 90)); y = Math.min(150, Math.max(10, y + (r() - .5) * 70)); d += ` Q${(x + (r() - .5) * 40).toFixed(0)} ${(y + (r() - .5) * 40).toFixed(0)} ${x.toFixed(0)} ${y.toFixed(0)}`; }
      s += `<path class="t caos" data-dur=".22" d="${d}"/>`;
    }
    s += `<path class="calma" d="M20 80 C80 78 120 82 150 80 C190 78 230 82 280 80"/>`;
    return s + `</svg>`;
  },

  // envelopes empilhados presos por barbante, com nomes
  envelopes: () => {
    const nomes = ["Bianca", "Lucas", "Kalew", "Maria", "Matheus", "Saulo"];
    let s = `<svg viewBox="0 0 300 200" aria-hidden="true">`;
    nomes.forEach((n, i) => {
      const x = 40 + (i % 3) * 78 + (i > 2 ? 18 : 0), y = 30 + (i > 2 ? 70 : 0), rot = [-6, 3, -2, 5, -4, 2][i];
      s += `<g transform="rotate(${rot} ${x + 34} ${y + 22})">
        <path class="t" data-dur=".3" d="M${x} ${y} l68 0 l0 44 l-68 0 z M${x} ${y} l34 22 l34 -22"/>
        <text class="f" x="${x + 34}" y="${y + 38}" text-anchor="middle" font-family="Caveat, cursive" font-weight="700" font-size="14" fill="#2a1f14">${n}</text></g>`;
    });
    s += `<path class="t" data-dur=".8" d="M150 12 C148 60 152 120 150 186 M20 96 C90 92 210 100 282 94"/>
      <path class="t" data-dur=".5" d="M150 95 c-16 -14 -26 -2 -14 4 c-12 6 -2 18 14 -4 c16 -14 26 -2 14 4 c12 6 2 18 -14 -4 M150 95 l-8 22 M150 95 l10 22"/>
      <path class="t" data-dur=".4" d="M40 188 L262 188"/>
      <path class="h" d="${hachura(44, 180, 216, 8, 6)}"/>`;
    return s + `</svg>`;
  },

  // dois celulares com os mesmos vídeos, e um morcego no canto
  celulares: () => {
    let s = `<svg viewBox="0 0 300 200" aria-hidden="true">`;
    [40, 172].forEach((x) => {
      s += `<path class="t" data-dur=".6" d="M${x + 8} 20 L${x + 80} 20 Q${x + 88} 20 ${x + 88} 28 L${x + 88} 182 Q${x + 88} 190 ${x + 80} 190 L${x + 8} 190 Q${x} 190 ${x} 182 L${x} 28 Q${x} 20 ${x + 8} 20 Z M${x + 34} 28 l20 0"/>`;
      for (let k = 0; k < 4; k++) {
        const y = 40 + k * 36;
        s += `<path class="t" data-dur=".2" d="M${x + 8} ${y} l30 0 l0 24 l-30 0 z M${x + 44} ${y + 4} l36 0 M${x + 44} ${y + 12} l26 0"/>
          <path class="t" data-dur=".1" d="M${x + 19} ${y + 7} l0 10 l9 -5 z"/>`;
      }
    });
    s += `<path class="t" data-dur=".4" d="M142 96 l16 0 M142 106 l16 0"/>
      <path class="f" fill="#2a1f14" d="M244 6 c6 4 10 4 14 0 l2 6 l2 -6 c4 4 8 4 14 0 c-2 8 -8 10 -12 8 c-2 4 -4 6 -4 6 c0 0 -2 -2 -4 -6 c-4 2 -10 0 -12 -8 z"/>`;
    return s + `</svg>`;
  },

  // papel amassado (raiva)
  amassado: () => `<svg viewBox="0 0 300 150" aria-hidden="true">
    <path class="t" data-dur=".9" d="M120 40 L150 26 L176 36 L196 30 L204 58 L214 80 L196 104 L200 120 L168 126 L146 120 L120 126 L106 104 L96 82 L108 62 Z"/>
    <path class="t" data-dur=".7" d="M120 40 L138 66 L150 26 M138 66 L176 36 M138 66 L160 84 L204 58 M160 84 L196 104 M160 84 L146 120 M138 66 L108 62 M138 66 L106 104 L146 120"/>
    <path class="h" d="${hachura(140, 88, 44, 30, 4)}"/>
    <path class="t" data-dur=".4" d="M80 132 L230 132"/>
  </svg>`,

  // máscara de baile: penas, filigrana, fitas e cabo
  mascara: () => `<svg viewBox="0 -40 320 270" class="mascara" aria-hidden="true">
    <defs><pattern id="hachMasc" width="5" height="5" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><path d="M0 0 L0 5" stroke="#3a2c1c" stroke-width="1"/></pattern></defs>
    <path class="f" fill="url(#hachMasc)" opacity=".35" d="M40 92 C52 58 112 48 160 74 C208 48 268 58 280 92 C288 126 256 150 214 146 C188 144 172 126 160 126 C148 126 132 144 106 146 C64 150 32 126 40 92 Z M80 98 C94 114 126 114 140 100 C126 80 92 80 80 98 Z M180 100 C194 114 226 114 240 98 C228 80 194 80 180 100 Z" fill-rule="evenodd"/>
    <path class="t" data-dur="1.6" d="M40 92 C52 58 112 48 160 74 C208 48 268 58 280 92 C288 126 256 150 214 146 C188 144 172 126 160 126 C148 126 132 144 106 146 C64 150 32 126 40 92 Z"/>
    <path class="t" data-dur=".7" d="M80 98 C92 80 126 80 140 100 C126 114 94 114 80 98 Z"/>
    <path class="t" data-dur=".7" d="M180 100 C194 80 228 80 240 98 C226 114 194 114 180 100 Z"/>
    <path class="t" data-dur=".5" d="M78 96 l-6 -5 M84 88 l-4 -7 M234 88 l4 -7 M242 96 l6 -5"/>
    <path class="t" data-dur=".8" d="M50 96 C62 68 114 60 160 86 C206 60 258 68 270 96"/>
    <path class="t" data-dur=".6" d="M88 76 C100 64 124 64 136 74 M184 74 C196 64 220 64 232 76"/>
    <path class="t" data-dur=".4" d="M160 88 l8 10 l-8 10 l-8 -10 Z M160 112 c-4 6 4 6 0 0"/>
    <path class="t" data-dur=".7" d="M66 128 c10 8 24 8 30 0 c4 -6 -4 -10 -8 -4 M254 128 c-10 8 -24 8 -30 0 c-4 -6 4 -10 8 -4"/>
    <path class="t" data-dur=".5" d="M122 134 c6 -10 18 -10 22 -2 M176 132 c4 -8 16 -8 22 2"/>
    <path class="t" data-dur=".9" d="M62 72 C40 32 50 0 78 -18 C80 12 76 44 62 72 Z"/>
    <path class="t" data-dur=".6" d="M62 72 C66 42 72 14 78 -18 M68 52 l-12 -6 M70 40 l-12 -8 M72 28 l-10 -9 M75 14 l-8 -10 M66 56 l10 -9 M68 44 l10 -10 M71 30 l8 -10"/>
    <path class="t" data-dur=".9" d="M74 66 C72 22 98 -8 124 -16 C116 16 100 46 74 66 Z"/>
    <path class="t" data-dur=".6" d="M74 66 C90 40 106 12 124 -16 M84 50 l-8 -10 M92 38 l-6 -12 M102 24 l-4 -12 M88 52 l12 -2 M96 40 l12 -4 M106 26 l12 -4"/>
    <path class="t" data-dur=".7" d="M52 80 C24 64 16 34 26 8 C44 30 52 56 52 80 Z M52 80 C44 56 34 30 26 8"/>
    <path class="t" data-dur=".9" d="M40 96 C20 104 10 130 22 160 C26 170 16 184 8 194 M44 102 C32 122 36 152 48 172"/>
    <path class="t" data-dur=".9" d="M280 96 C300 104 310 130 298 160 C294 170 304 184 312 194"/>
    <path class="t" data-dur=".7" d="M266 132 L298 226 M274 130 L306 224 M296 226 l12 -4"/>
    <circle class="f" fill="#3a2c1c" cx="104" cy="70" r="2.4"/><circle class="f" fill="#3a2c1c" cx="216" cy="70" r="2.4"/>
    <circle class="f" fill="#3a2c1c" cx="120" cy="64" r="1.8"/><circle class="f" fill="#3a2c1c" cx="200" cy="64" r="1.8"/>
    <circle class="f" fill="#b8861f" cx="160" cy="98" r="5"/>
  </svg>`,

  // um pendrive com a etiqueta da turma
  pendrive: () => `<svg viewBox="0 0 300 140" aria-hidden="true">
    <path class="t" data-dur=".7" d="M60 50 L196 44 Q206 44 206 54 L208 92 Q208 102 198 102 L62 108 Q52 108 52 98 L50 60 Q50 50 60 50 Z"/>
    <path class="t" data-dur=".4" d="M206 56 L244 54 L246 94 L208 96"/>
    <path class="t" data-dur=".3" d="M220 66 l10 0 l0 8 l-10 0 z M220 80 l10 0 l0 8 l-10 0 z"/>
    <path class="t" data-dur=".4" d="M70 62 L180 58 L182 94 L72 98 Z"/>
    <path class="t" data-dur=".3" d="M40 80 a6 6 0 1 0 12 0 a6 6 0 1 0 -12 0 M40 80 C20 84 14 110 30 124"/>
    <path class="h" d="${hachura(56, 100, 150, 8, 5)}"/>
    <text class="f" x="126" y="84" text-anchor="middle" transform="rotate(-2 126 84)" font-family="Caveat, cursive" font-weight="700" font-size="22" fill="#2a1f14">INFO 2 · 2024-2026</text>
  </svg>`,

  // a mesma carteira da primeira página, agora vazia, com sol entrando pela janela
  carteira: () => `<svg viewBox="0 0 300 200" aria-hidden="true">
    <path class="t" data-dur=".6" d="M190 14 L282 14 L282 96 L190 96 Z M236 14 L236 96 M190 55 L282 55"/>
    <path class="t" data-dur=".8" d="M190 96 L120 150 M236 96 L180 160 M282 96 L250 168 M214 96 L150 156"/>
    <path class="t" data-dur=".7" d="M40 104 L250 96 L262 112 L52 121 Z"/>
    <path class="t" data-dur=".3" d="M52 121 L52 128 L262 119 L262 112"/>
    <path class="t" data-dur=".5" d="M60 128 L58 186 M252 119 L254 180 M74 124 L73 172 M240 116 L241 168"/>
    <path class="t" data-dur=".6" d="M218 146 L256 143 M222 146 L221 184 M252 143 L254 180 M256 143 L262 106 L256 104"/>
    <path class="h" d="${hachura(54, 182, 200, 10, 7)}"/>
    <path class="f" fill="#b8861f" opacity=".18" d="M190 96 L120 150 L180 160 L236 96 Z M236 96 L180 160 L250 168 L282 96 Z"/>
  </svg>`,
};
