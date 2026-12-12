// O símbolo do Word (Inserir › Símbolo, `<w:sym w:font="Symbol" w:char="F061"/>`) como a letra do Unicode (A-D13).
//
// O Word guarda o símbolo como o código dele na fonte, não como letra: o "α" é o código 61 da fonte Symbol,
// escrito com o prefixo F0 (a faixa privada do Unicode que o Word usa para isso): F061. Numa fonte comum, o
// código pode vir também como o do Unicode (00B0 é o "°"). O que o Apud não sabe converter volta nulo, e o
// leitor avisa em vez de calar.

/** A fonte Symbol (a da Adobe, a que o Word instala): do código ao Unicode. Os pedaços de colchete e de chave (E6 a EF, F3 a FE) não têm letra. */
const SYMBOL: Record<number, string> = {
  0x22: "∀", 0x24: "∃", 0x27: "∋", 0x2a: "∗", 0x2d: "−", 0x40: "≅",
  0x41: "Α", 0x42: "Β", 0x43: "Χ", 0x44: "Δ", 0x45: "Ε", 0x46: "Φ", 0x47: "Γ", 0x48: "Η", 0x49: "Ι", 0x4a: "ϑ", 0x4b: "Κ", 0x4c: "Λ", 0x4d: "Μ",
  0x4e: "Ν", 0x4f: "Ο", 0x50: "Π", 0x51: "Θ", 0x52: "Ρ", 0x53: "Σ", 0x54: "Τ", 0x55: "Υ", 0x56: "ς", 0x57: "Ω", 0x58: "Ξ", 0x59: "Ψ", 0x5a: "Ζ",
  0x5c: "∴", 0x5e: "⊥", 0x60: "‾",
  0x61: "α", 0x62: "β", 0x63: "χ", 0x64: "δ", 0x65: "ε", 0x66: "φ", 0x67: "γ", 0x68: "η", 0x69: "ι", 0x6a: "ϕ", 0x6b: "κ", 0x6c: "λ", 0x6d: "μ",
  0x6e: "ν", 0x6f: "ο", 0x70: "π", 0x71: "θ", 0x72: "ρ", 0x73: "σ", 0x74: "τ", 0x75: "υ", 0x76: "ϖ", 0x77: "ω", 0x78: "ξ", 0x79: "ψ", 0x7a: "ζ",
  0x7e: "∼",
  0xa0: "€", 0xa1: "ϒ", 0xa2: "′", 0xa3: "≤", 0xa4: "⁄", 0xa5: "∞", 0xa6: "ƒ", 0xa7: "♣", 0xa8: "♦", 0xa9: "♥", 0xaa: "♠", 0xab: "↔", 0xac: "←", 0xad: "↑",
  0xae: "→", 0xaf: "↓", 0xb0: "°", 0xb1: "±", 0xb2: "″", 0xb3: "≥", 0xb4: "×", 0xb5: "∝", 0xb6: "∂", 0xb7: "•", 0xb8: "÷", 0xb9: "≠", 0xba: "≡", 0xbb: "≈",
  0xbc: "…", 0xbf: "↵", 0xc0: "ℵ", 0xc1: "ℑ", 0xc2: "ℜ", 0xc3: "℘", 0xc4: "⊗", 0xc5: "⊕", 0xc6: "∅", 0xc7: "∩", 0xc8: "∪", 0xc9: "⊃", 0xca: "⊇", 0xcb: "⊄",
  0xcc: "⊂", 0xcd: "⊆", 0xce: "∈", 0xcf: "∉", 0xd0: "∠", 0xd1: "∇", 0xd2: "®", 0xd3: "©", 0xd4: "™", 0xd5: "∏", 0xd6: "√", 0xd7: "⋅", 0xd8: "¬", 0xd9: "∧",
  0xda: "∨", 0xdb: "⇔", 0xdc: "⇐", 0xdd: "⇑", 0xde: "⇒", 0xdf: "⇓", 0xe0: "◊", 0xe1: "⟨", 0xe2: "®", 0xe3: "©", 0xe4: "™", 0xe5: "∑", 0xf1: "⟩", 0xf2: "∫",
};

/** No Symbol, estes códigos são o mesmo caractere do ASCII (o resto da faixa é de letras gregas e sinais). */
const IGUAIS_AO_ASCII = " !#%&()+,./0123456789:;<=>?[]_{|}";

/** A fonte Wingdings: só os sinais que se usam no texto (a caixa de marcar e o "certo"). */
const WINGDINGS: Record<number, string> = { 0xa8: "☐", 0xfb: "✗", 0xfc: "✓", 0xfd: "☒", 0xfe: "☑" };

/** As fontes de sinais, que não têm letras: o que não está nas tabelas acima fica com o aviso. */
const FONTE_DE_SINAIS = /^(webdings|marlett|zapf dingbats|mt extra|monotype sorts)/i;

/** Os códigos de 0xA0 a 0xFF do Windows-1252 são os mesmos do Unicode; os de 0x80 a 0x9F são estes. */
const WINDOWS_1252: Record<number, string> = {
  0x80: "€", 0x82: "‚", 0x83: "ƒ", 0x84: "„", 0x85: "…", 0x86: "†", 0x87: "‡", 0x88: "ˆ", 0x89: "‰", 0x8a: "Š", 0x8b: "‹", 0x8c: "Œ", 0x8e: "Ž",
  0x91: "‘", 0x92: "’", 0x93: "“", 0x94: "”", 0x95: "•", 0x96: "–", 0x97: "—", 0x98: "˜", 0x99: "™", 0x9a: "š", 0x9b: "›", 0x9c: "œ", 0x9e: "ž", 0x9f: "Ÿ",
};

/**
 * O símbolo `w:sym` (a fonte e o código, em hexadecimal) como letra do Unicode, ou nulo se o Apud não sabe converter.
 * O Word escreve o código da fonte com o F0 na frente (F061 é o código 61); numa fonte de texto, o código pode
 * vir também como o do próprio Unicode (00B0).
 */
export function simboloDoWord(fonte: string, char: string): string | null {
  if (!/^[0-9a-f]{2,6}$/i.test(char)) return null;
  const codigo = parseInt(char, 16);
  const deFonte = codigo >= 0xf000 && codigo <= 0xf0ff;
  const byte = deFonte ? codigo - 0xf000 : codigo;
  if (byte < 0x20 || (codigo >= 0xd800 && codigo <= 0xdfff) || codigo > 0x10ffff) return null;
  const nome = fonte.trim().toLowerCase();
  if (nome === "symbol") return deFonte || byte <= 0xff ? (SYMBOL[byte] ?? (byte < 0x7f && IGUAIS_AO_ASCII.includes(String.fromCharCode(byte)) ? String.fromCharCode(byte) : null)) : null;
  if (nome === "wingdings") return deFonte || byte <= 0xff ? (WINGDINGS[byte] ?? null) : null;
  if (FONTE_DE_SINAIS.test(nome)) return null;
  // Outra fonte de sinais, ou um código da faixa privada fora da faixa F0xx: sem letra conhecida.
  if (codigo >= 0xe000 && codigo <= 0xf8ff && !deFonte) return null;
  // Uma fonte de texto: o byte dela (o Windows-1252) na faixa F0xx, ou o código do Unicode.
  if (byte >= 0x80 && byte <= 0x9f) return deFonte ? (WINDOWS_1252[byte] ?? null) : null;
  return String.fromCodePoint(byte);
}
