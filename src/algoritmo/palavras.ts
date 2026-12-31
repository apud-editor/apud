// As palavras-chave do algoritmo (R27d-2), nos seis idiomas do programa, e onde cada uma vale.
//
// As palavras são as do pacote algorithm2e do LaTeX, com as que faltavam nele. Uma palavra só é palavra-chave no lugar dela: "se" no
// começo da linha, "então" no fim ou depois de um "se". Quem reconhece é `palavrasDaLinha`, uma conta pura: diz onde estão as palavras
// de uma linha e não muda nada. O negrito delas fica guardado no texto, posto uma vez, quando a palavra se completa (src/editor/
// algoritmo-palavras.ts): assim o Ctrl+Z deixa a palavra em paz, e mudar o idioma do trabalho não mexe no que já está escrito.
//
// Uma palavra guardada é palavra-chave quando está em negrito e no lugar dela, em qualquer dos seis idiomas (`papelDaLinha`). É por
// isso que "Entrada:" continua sem número num trabalho que mudou de português para inglês.

import { semAQuimica } from "../equacoes/quimica";

/** O que a palavra faz na linha. */
export type Papel =
  | "entrada"
  | "saida"
  | "se"
  | "entao"
  | "senaoSe"
  | "senao"
  | "para"
  | "enquanto"
  | "faca"
  | "repita"
  | "ate"
  | "ateDoPara"
  | "passo"
  | "retorne"
  | "pare"
  | "continue";

type Palavras = Record<Papel | "paraCada", readonly string[]> & { fim: string };

/** A primeira de cada lista é a do algorithm2e, ou a que entrou no lugar dela; as outras são jeitos comuns de escrever a mesma. */
export const PALAVRAS_DO_ALGORITMO: Record<string, Palavras> = {
  "pt-BR": {
    entrada: ["entrada", "entradas"],
    saida: ["saída", "saídas"],
    se: ["se"],
    entao: ["então"],
    senaoSe: ["senão se"],
    senao: ["senão"],
    para: ["para"],
    paraCada: ["para cada"],
    enquanto: ["enquanto"],
    faca: ["faça"],
    repita: ["repita"],
    ate: ["até"],
    ateDoPara: ["até"],
    passo: ["passo"],
    retorne: ["retorne", "retorna"],
    pare: ["pare"],
    continue: ["continue"],
    fim: "fim",
  },
  en: {
    entrada: ["input", "inputs"],
    saida: ["output", "outputs"],
    se: ["if"],
    entao: ["then"],
    senaoSe: ["else if"],
    senao: ["else"],
    para: ["for"],
    paraCada: ["for each", "foreach"],
    enquanto: ["while"],
    faca: ["do"],
    repita: ["repeat"],
    ate: ["until"],
    ateDoPara: ["to"],
    passo: ["step"],
    retorne: ["return"],
    pare: ["break"],
    continue: ["continue"],
    fim: "end",
  },
  es: {
    entrada: ["entrada", "entradas"],
    saida: ["salida", "salidas"],
    se: ["si"],
    entao: ["entonces"],
    senaoSe: ["si no si", "sino si"],
    senao: ["si no", "sino"],
    para: ["para"],
    paraCada: ["para cada"],
    enquanto: ["mientras"],
    faca: ["hacer"],
    repita: ["repetir"],
    ate: ["hasta que"],
    ateDoPara: ["hasta"],
    passo: ["paso"],
    retorne: ["devolver"],
    pare: ["parar"],
    continue: ["continuar"],
    fim: "fin",
  },
  fr: {
    entrada: ["entrées", "entrée"],
    saida: ["sorties", "sortie"],
    se: ["si"],
    entao: ["alors"],
    senaoSe: ["sinon si"],
    senao: ["sinon"],
    para: ["pour"],
    paraCada: ["pour chaque"],
    enquanto: ["tant que"],
    faca: ["faire"],
    repita: ["répéter"],
    ate: ["jusqu'à"],
    ateDoPara: ["jusqu'à", "à"],
    passo: ["pas"],
    retorne: ["retourner"],
    pare: ["arrêter"],
    continue: ["continuer"],
    fim: "fin",
  },
  it: {
    entrada: ["ingresso", "ingressi"],
    saida: ["uscita", "uscite"],
    se: ["se"],
    entao: ["allora"],
    senaoSe: ["altrimenti se"],
    senao: ["altrimenti"],
    para: ["per"],
    paraCada: ["per ciascun", "per ciascuna", "per ogni"],
    enquanto: ["finché"],
    faca: ["fai"],
    repita: ["ripeti"],
    ate: ["finché"],
    ateDoPara: ["fino a"],
    passo: ["passo"],
    retorne: ["ritorna"],
    pare: ["interrompi"],
    continue: ["continua"],
    fim: "fine",
  },
  de: {
    entrada: ["eingabe", "eingaben"],
    saida: ["ausgabe", "ausgaben"],
    se: ["wenn"],
    entao: ["dann"],
    senaoSe: ["sonst wenn"],
    senao: ["sonst"],
    para: ["für"],
    paraCada: ["für jedes", "für jede", "für jeden"],
    enquanto: ["solange"],
    faca: ["tue"],
    repita: ["wiederhole"],
    ate: ["bis"],
    ateDoPara: ["bis"],
    passo: ["schritt"],
    retorne: ["zurück"],
    pare: ["abbrechen"],
    continue: ["fortfahren"],
    fim: "Ende",
  },
};

/** Os idiomas em que há palavras-chave. */
export const IDIOMAS_DO_ALGORITMO: readonly string[] = Object.keys(PALAVRAS_DO_ALGORITMO);
const PADRAO = "pt-BR";
const palavrasDo = (idioma: string): Palavras => PALAVRAS_DO_ALGORITMO[idioma] ?? PALAVRAS_DO_ALGORITMO[PADRAO];

/** O que o programa escreve no fim de um bloco, com a opção "Fim dos blocos: escrito". */
export const fimDoBloco = (idioma: string): string => palavrasDo(idioma).fim;
export const ehPalavraDoFim = (texto: string): boolean => Object.values(PALAVRAS_DO_ALGORITMO).some((p) => p.fim === texto.trim());

/**
 * Um pedaço da linha, na ordem: o texto (com as marcas que importam aqui) ou o que não é texto (uma fórmula, uma citação). O tamanho
 * do que não é texto vem de quem chama: 1, no documento; o do nó, no editor. As posições devolvidas são a soma dos tamanhos.
 */
export interface Peca {
  texto?: string;
  tamanho: number;
  negrito?: boolean;
  codigo?: boolean;
  /** O código em LaTeX, quando é uma fórmula. */
  formula?: string;
}

/** Onde está uma palavra-chave, contado do começo da linha. */
export interface PalavraNaLinha {
  de: number;
  ate: number;
  papel: Papel;
}

/** Uma letra que não é letra, no lugar do que não é texto de leitura: a fórmula, a citação e o trecho em código. */
const FORA = "\uFFFC";

/** O texto da linha com o que não é texto apagado, do mesmo tamanho das posições. */
export const textoDasPecas = (pecas: readonly Peca[]): string => pecas.map((p) => (p.texto !== undefined && !p.codigo ? p.texto : FORA.repeat(p.tamanho))).join("");

/**
 * Onde começa o comentário da linha: o `//` no começo dela ou depois de um espaço, fora de uma fórmula e de um código. "https://…" não é
 * comentário. A tela, o PDF, o Word e o Markdown perguntam aqui, e só aqui.
 */
export function comecoDoComentario(texto: string): number | undefined {
  const achado = /(?:^|\s)(?=\/\/)/u.exec(texto);
  return achado ? achado.index + achado[0].length : undefined;
}

const escapar = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
/** A palavra acaba aqui: não vem outra letra, nem o hífen ou o apóstrofo de uma palavra maior ("para-raios"). */
const FIM_DA_PALAVRA = "(?![\\p{L}\\p{N}_]|[-'’][\\p{L}\\p{N}])";
const COMECO_DA_PALAVRA = "(?<![\\p{L}\\p{N}_]|[\\p{L}\\p{N}][-'’])";
/** As listas viram uma expressão só, com a mais comprida na frente ("senão se" antes de "senão"); o espaço de dentro pode ser qualquer um. */
const alternativas = (lista: readonly string[]) =>
  [...lista]
    .sort((a, b) => b.length - a.length)
    .map((p) => escapar(p).replace(/ /g, "\\s+").replace(/'/g, "['’]"))
    .join("|");

interface Expressoes {
  comeco: { papel: Papel; re: RegExp; cada?: true }[];
  entao: RegExp;
  faca: RegExp;
  senaoNoMeio: RegExp;
  ateDoPara: RegExp;
  passo: RegExp;
  /** retorne, pare, continue, logo depois de um "então", de um "senão" ou de um "faça". */
  depois: { papel: Papel; re: RegExp }[];
}
const prontas = new Map<string, Expressoes>();
function expressoes(idioma: string): Expressoes {
  const chave = PALAVRAS_DO_ALGORITMO[idioma] ? idioma : PADRAO;
  const guardada = prontas.get(chave);
  if (guardada) return guardada;
  const p = PALAVRAS_DO_ALGORITMO[chave];
  const aqui = (lista: readonly string[], fim = FIM_DA_PALAVRA) => new RegExp(`(?:${alternativas(lista)})${fim}`, "iuy");
  const adiante = (lista: readonly string[]) => new RegExp(`${COMECO_DA_PALAVRA}(?:${alternativas(lista)})${FIM_DA_PALAVRA}`, "giu");
  const e: Expressoes = {
    comeco: [
      { papel: "entrada", re: aqui(p.entrada, "\\s*:") },
      { papel: "saida", re: aqui(p.saida, "\\s*:") },
      { papel: "senaoSe", re: aqui(p.senaoSe) },
      { papel: "senao", re: aqui(p.senao) },
      { papel: "se", re: aqui(p.se) },
      { papel: "para", re: aqui(p.paraCada), cada: true },
      { papel: "para", re: aqui(p.para) },
      { papel: "enquanto", re: aqui(p.enquanto) },
      { papel: "repita", re: aqui(p.repita) },
      { papel: "ate", re: aqui(p.ate) },
      { papel: "retorne", re: aqui(p.retorne) },
      { papel: "pare", re: aqui(p.pare) },
      { papel: "continue", re: aqui(p.continue) },
    ],
    entao: adiante(p.entao),
    faca: adiante(p.faca),
    senaoNoMeio: adiante(p.senao),
    ateDoPara: adiante(p.ateDoPara),
    passo: adiante(p.passo),
    depois: (["retorne", "pare", "continue"] as const).map((papel) => ({ papel, re: aqui(p[papel]) })),
  };
  prontas.set(chave, e);
  return e;
}

/** Uma atribuição no texto, logo depois do nome da variável: "i ← 1", "i := 1", "i = 1", "i <- 1". */
const ATRIBUI = /^\s*[^\s=←⟵:<]+\s*(?:←|⟵|:=|<-|=(?!=))/u;
/** E dentro de uma fórmula, em qualquer lugar dela. */
const ATRIBUI_NA_FORMULA = /\\(?:gets|leftarrow|longleftarrow|coloneqq|coloneq)(?![a-zA-Z])|←|⟵|(?<![<>!=])=(?!=)/u;

/** Só sinais e espaços até o fim: o que pode vir depois de "então" sem deixar de ser o fim da linha. */
const SO_SINAIS = /^[\s.:;,]*$/u;

/**
 * As palavras-chave de uma linha, em ordem, no idioma dado. `completa` é o fim da linha de verdade: enquanto se escreve, a palavra que
 * encosta no cursor (`cursor`) ainda não acabou ("se" pode virar "sentido"), e não conta.
 *
 * - No começo da linha: Entrada e Saída (só com os dois-pontos), se, senão, senão se, para cada, enquanto, repita, até, retorne, pare e
 *   continue. "para" só quando a linha é mesmo a de uma repetição: com "cada", com uma atribuição logo depois ("para i ← 1") ou acabando
 *   em "faça". "para isso, some os dois" é uma frase.
 * - "então" depois de um "se", e "faça" depois de um "para" ou de um "enquanto". Sem o começo, "então" é uma palavra comum.
 * - "até" e "passo" depois de um "para".
 * - "retorne", "pare" e "continue" também logo depois de "então", "senão" ou "faça", e o "senão" de "se … então … senão …" numa linha só.
 */
export function palavrasDaLinha(pecas: readonly Peca[], idioma: string, cursor?: number): PalavraNaLinha[] {
  const inteiro = textoDasPecas(pecas);
  const comentario = comecoDoComentario(inteiro);
  const texto = comentario === undefined ? inteiro : inteiro.slice(0, comentario);
  const e = expressoes(idioma);
  const saida: PalavraNaLinha[] = [];
  const pronta = (ate: number) => cursor === undefined || ate !== cursor;
  const por = (de: number, ate: number, papel: Papel) => {
    if (!pronta(ate)) return false;
    saida.push({ de, ate, papel });
    return true;
  };
  const aqui = (re: RegExp, pos: number) => {
    re.lastIndex = pos;
    const m = re.exec(texto);
    return m ? { de: m.index, ate: m.index + m[0].length } : undefined;
  };
  const adiante = aqui;
  const inicio = /^\s*/u.exec(texto)![0].length;
  // A palavra que encosta no cursor ainda não acabou: vale a menor, que já acabou ("senão", enquanto se escreve "senão se").
  // "si no", em espanhol, também começa uma frase ("si no hay datos"): só é o "senão" sozinho na linha acabada, ou com o que o prova.
  const primeira = e.comeco
    .map((c) => ({ ...c, onde: aqui(c.re, inicio) }))
    .find(({ papel, onde }) => {
      if (!onde || !(papel === "entrada" || papel === "saida" || pronta(onde.ate))) return false;
      if (papel !== "senao" || !/^si\s/iu.test(texto.slice(onde.de, onde.ate))) return true;
      const resto = onde.ate + /^\s*/u.exec(texto.slice(onde.ate))![0].length;
      return (cursor === undefined && SO_SINAIS.test(texto.slice(onde.ate))) || e.depois.some((d) => !!aqui(d.re, resto));
    });
  if (!primeira?.onde) return saida;
  const { papel, onde } = primeira;
  const noFim = (r: { ate: number } | undefined) => !!r && SO_SINAIS.test(texto.slice(r.ate)) && pronta(r.ate);

  /** O "retorne" (ou o "pare", ou o "continue") que vem logo depois. */
  const oQueVem = (pos: number) => {
    const p = pos + /^\s*/u.exec(texto.slice(pos))![0].length;
    for (const d of e.depois) {
      const r = aqui(d.re, p);
      if (r) return void por(r.de, r.ate, d.papel);
    }
  };
  /** "finché", em italiano, serve ao "enquanto" e ao "até": é o primeiro quando a linha tem um "fai" depois. */
  const facaDaLinha = () => {
    // O último "faça" da linha, se ela acaba nele; senão, o primeiro.
    let r = adiante(e.faca, onde.ate);
    for (let prox = r; prox; prox = adiante(e.faca, prox.ate)) if (noFim(prox)) r = prox;
    return r;
  };

  if (papel === "se" || papel === "senaoSe") {
    if (!por(onde.de, onde.ate, papel)) return saida;
    const entao = adiante(e.entao, onde.ate);
    if (!entao || !por(entao.de, entao.ate, "entao")) return saida;
    oQueVem(entao.ate);
    const senao = adiante(e.senaoNoMeio, entao.ate);
    if (senao && por(senao.de, senao.ate, "senao")) oQueVem(senao.ate);
    return saida;
  }
  if (papel === "senao") {
    if (por(onde.de, onde.ate, papel)) oQueVem(onde.ate);
    return saida;
  }
  if (papel === "enquanto" || papel === "para") {
    const faca = facaDaLinha();
    const acabaEmFaca = noFim(faca);
    const mesma = papel === "enquanto" && aqui(e.comeco.find((c) => c.papel === "ate")!.re, inicio);
    if (mesma && !acabaEmFaca) {
      // Enquanto se escreve, não se sabe qual dos dois é.
      if (cursor === undefined) por(onde.de, onde.ate, "ate");
      return saida;
    }
    const cada = papel === "para" && !!primeira.cada;
    const prova = papel === "enquanto" || cada || acabaEmFaca || atribuiLogoDepois(pecas, onde.ate, comentario);
    if (!prova || !por(onde.de, onde.ate, papel)) return saida;
    if (papel === "para" && !cada) {
      const ate = adiante(e.ateDoPara, onde.ate);
      if (ate && (!faca || ate.de < faca.de) && por(ate.de, ate.ate, "ateDoPara")) {
        const passo = adiante(e.passo, ate.ate);
        if (passo && (!faca || passo.de < faca.de)) por(passo.de, passo.ate, "passo");
      }
    }
    if (faca && por(faca.de, faca.ate, "faca")) oQueVem(faca.ate);
    return saida;
  }
  // O sinal de dois-pontos já acaba a palavra: não se espera mais nada.
  if (papel === "entrada" || papel === "saida") saida.push({ de: onde.de, ate: onde.ate, papel });
  else por(onde.de, onde.ate, papel);
  return saida;
}

/** O que vem logo depois do "para" é uma atribuição? Olha também dentro da fórmula e do trecho em código. */
function atribuiLogoDepois(pecas: readonly Peca[], pos: number, comentario: number | undefined): boolean {
  let aqui = 0;
  let resto = "";
  for (const p of pecas) {
    const de = aqui;
    aqui += p.tamanho;
    if (aqui <= pos || (comentario !== undefined && de >= comentario)) continue;
    if (p.formula !== undefined) {
      if (!resto.trim() && ATRIBUI_NA_FORMULA.test(semAQuimica(p.formula))) return true;
      resto += FORA;
    } else resto += p.texto === undefined ? FORA : p.texto.slice(Math.max(0, pos - de));
  }
  return ATRIBUI.test(resto);
}

/** A linha abre um bloco: o Enter depois dela já entra um nível. As palavras são as que contam (as reconhecidas e em negrito). */
export function abreBloco(pecas: readonly Peca[], palavras: readonly PalavraNaLinha[]): boolean {
  const inteiro = textoDasPecas(pecas);
  const comentario = comecoDoComentario(inteiro);
  const texto = inteiro.slice(0, comentario);
  const ultima = palavras[palavras.length - 1];
  if (!ultima || !SO_SINAIS.test(texto.slice(ultima.ate))) return false;
  if (ultima.papel === "entao" || ultima.papel === "faca") return true;
  return (ultima.papel === "repita" || ultima.papel === "senao") && palavras.length === 1;
}

/** Todo o trecho da palavra está em negrito. */
export function estaEmNegrito(pecas: readonly Peca[], { de, ate }: Pick<PalavraNaLinha, "de" | "ate">): boolean {
  let aqui = 0;
  for (const p of pecas) {
    const comeco = aqui;
    aqui += p.tamanho;
    if (aqui <= de || comeco >= ate) continue;
    if (!p.negrito && !/^\s*$/u.test((p.texto ?? FORA).slice(Math.max(0, de - comeco), ate - comeco))) return false;
  }
  return true;
}

/** Os idiomas na ordem em que se procura: o do trabalho primeiro. */
const naOrdem = (idioma: string) => [idioma, ...IDIOMAS_DO_ALGORITMO.filter((i) => i !== idioma)];

/** O que uma linha guardada é: a palavra-chave do começo dela, em qualquer idioma. Undefined numa linha comum. */
export interface PapelDaLinha {
  papel?: Papel;
  abre: boolean;
  /** "se … então … senão …" numa linha só: o "senão" da linha seguinte não é dele. */
  fechada?: true;
}

export function papelDaLinha(pecas: readonly Peca[], idioma: string = PADRAO): PapelDaLinha {
  if (!pecas.some((p) => p.negrito)) return { abre: false };
  const antes = /^\s*/u.exec(textoDasPecas(pecas))![0].length;
  // Há palavras de dois idiomas ("para", "se"): vale o idioma em que mais palavras da linha são conhecidas.
  const lidas = naOrdem(idioma)
    .map((i) => palavrasDaLinha(pecas, i).filter((p) => estaEmNegrito(pecas, p)))
    .filter((palavras) => palavras[0]?.de === antes);
  const palavras = lidas.reduce<PalavraNaLinha[]>((a, b) => (b.length > a.length ? b : a), []);
  const primeira = palavras[0];
  if (primeira)
    return { papel: primeira.papel, abre: abreBloco(pecas, palavras), ...(palavras.slice(1).some((p) => p.papel === "senao") ? { fechada: true as const } : {}) };
  return { abre: false };
}
