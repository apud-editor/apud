// Onde a frase começa e acaba (modo foco, R6d; pendência 8). Só a conta, sem tela, para ser testada.
//
// A frase acaba em ".", "?", "!" ou "…" (sozinhos ou juntos: "...", "?!") seguidos de espaço ou do fim do parágrafo.
// A aspa, o parêntese ou o colchete que fecha vai com a frase. Não acaba a frase:
// - o ponto depois de uma abreviatura comum do texto acadêmico (a lista abaixo, a única do código);
// - o ponto depois de um número de ordem ("3.", "1.2."): um ou dois algarismos, sozinhos ou em seção. Um ano ("2019.")
//   tem quatro, e acaba a frase;
// - o ponto sem espaço depois ("1.2", "www.apud.com.br").
// Uma citação (a marca do Apud) é uma peça só no texto, e entra aqui como o caractere MARCA_DA_PECA: o ponto de dentro
// dela nunca aparece, então nunca acaba a frase.

/** O caractere que vale por uma peça que não é texto (citação, nota) no texto que se lê aqui. */
export const MARCA_DA_PECA = "\uFFFC";

/** As abreviaturas depois das quais o ponto não acaba a frase (sem o ponto, em minúsculas). Uma só lista, para o código todo. */
export const ABREVIATURAS: readonly string[] = [
  "p", // página
  "pp", // páginas
  "v", // volume
  "n", // número
  "ed", // edição
  "org", // organizador
  "orgs", // organizadores
  "coord", // coordenador
  "trad", // tradutor
  "cf", // conforme
  "et al", // e outros
  "etc",
  "dr",
  "dra",
  "sr",
  "sra",
  "prof",
  "profa",
];

/** Uma frase: de onde começa até onde acaba (o fim fica de fora, como no `slice`), já com a pontuação. */
export interface Frase {
  de: number;
  ate: number;
}

const ESPACO = /\s/;
const LETRA_OU_NUMERO = /[\p{L}\p{N}]/u;
const FINAL = new Set([".", "?", "!", "…"]);
const FECHA = new Set([")", "]", "}", "\"", "'", "”", "’", "»", "›"]);

/** A palavra que acaba logo antes de `fim` (só letras e números): a abreviatura ou o número que o ponto fecha. */
function palavraAntes(texto: string, fim: number): string {
  let inicio = fim;
  while (inicio > 0 && LETRA_OU_NUMERO.test(texto[inicio - 1]!)) inicio--;
  return texto.slice(inicio, fim);
}

/** O ponto em `i` fecha uma abreviatura ou um número de ordem, e então não acaba a frase? */
function pontoQueNaoAcaba(texto: string, i: number): boolean {
  const palavra = palavraAntes(texto, i);
  if (palavra) {
    if (ABREVIATURAS.includes(palavra.toLowerCase())) return true;
    // "et al.": a abreviatura de duas palavras (a segunda sozinha, "al", não vale).
    const antes = texto.slice(0, i - palavra.length).toLowerCase();
    if (ABREVIATURAS.includes(`${antes.trimEnd().split(/\s+/).pop() ?? ""} ${palavra.toLowerCase()}`) && /\s$/.test(antes)) return true;
  }
  // Um número de ordem: "3", "1.2", "1.2.3" (um ou dois algarismos em cada parte).
  let inicio = i;
  while (inicio > 0 && /[\d.]/.test(texto[inicio - 1]!)) inicio--;
  const numero = texto.slice(inicio, i);
  return /^\d{1,2}(\.\d{1,2})*$/.test(numero) && !LETRA_OU_NUMERO.test(texto[inicio - 1] ?? " ");
}

/** As frases do texto de um parágrafo, na ordem. */
export function frasesDoTexto(texto: string): Frase[] {
  const frases: Frase[] = [];
  let comeco = 0;
  const n = texto.length;
  const abrir = () => {
    while (comeco < n && ESPACO.test(texto[comeco]!)) comeco++;
  };
  abrir();
  let i = comeco;
  while (i < n) {
    if (!FINAL.has(texto[i]!)) {
      i++;
      continue;
    }
    // A pontuação (uma ou várias) e o que fecha logo depois dela.
    let fim = i;
    while (fim < n && FINAL.has(texto[fim]!)) fim++;
    const soUmPonto = fim === i + 1 && texto[i] === ".";
    let depois = fim;
    while (depois < n && FECHA.has(texto[depois]!)) depois++;
    const separa = depois >= n || ESPACO.test(texto[depois]!);
    if (!separa || (soUmPonto && pontoQueNaoAcaba(texto, i))) {
      i = fim;
      continue;
    }
    frases.push({ de: comeco, ate: depois });
    comeco = depois;
    abrir();
    i = comeco;
  }
  if (comeco < n) {
    let ate = n;
    while (ate > comeco && ESPACO.test(texto[ate - 1]!)) ate--;
    frases.push({ de: comeco, ate });
  }
  return frases;
}

/**
 * A frase onde o cursor está (`cursor` é um lugar entre dois caracteres do texto). No espaço entre duas frases, vale a
 * de antes: ela só passa para a próxima quando a pessoa começa a escrevê-la. Antes de tudo, vale a primeira. Sem frase,
 * null.
 */
export function fraseDoCursor(texto: string, cursor: number): Frase | null {
  const frases = frasesDoTexto(texto);
  if (!frases.length) return null;
  let escolhida = frases[0]!;
  for (const f of frases) {
    if (f.de <= cursor) escolhida = f;
    else break;
  }
  return escolhida;
}
