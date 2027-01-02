// O que os leitores de pacotes de escritório têm em comum (16b, o .docx; 16e, o .odt).
//
// O .docx e o .odt são pacotes .zip com XML dentro, e os dois leitores andam pelo texto do mesmo jeito:
// juntam "itens do corpo" (parágrafos com o papel do estilo, tabelas, figuras) e depois os montam em
// blocos da forma comum: a citação longa que continua, a lista dentro da lista, a legenda e a fonte ligadas
// à tabela e à figura. Esta parte é a mesma nos dois, então mora aqui. O que é de cada formato (os estilos,
// a numeração, os campos, as notas) fica no leitor dele.

import { fonteDeTabela, legendaDeTabela, rotuloDeTabela, separarEquacoes } from "./equacoes";
import { textoCorrido, type AlgoritmoDeFora, type AvisoDeFora, type BlocoDeFora, type CodigoDeFora, type EnunciadoDeFora, type ItemDeFora, type PedacoDeFora } from "./forma";

/** O papel do parágrafo no texto, já com o estilo e o que o parágrafo muda. */
export type Papel = "titulo" | "citacao" | "legenda" | "notaDaLegenda" | "fonte" | "tituloDoDocumento" | "comum";

export type FiguraDeFora = Extract<BlocoDeFora, { tipo: "figura" }>;
export type TabelaDeFora = Extract<BlocoDeFora, { tipo: "tabela" }>;
export type ListaDeFora = Extract<BlocoDeFora, { tipo: "lista" }>;

export type ItemDoCorpo = (
  /** O rótulo de um enunciado (R27c). */
  | { tipo: "enunciado"; bloco: EnunciadoDeFora }
  | { tipo: "listaDeReferencias" }
  | { tipo: "paragrafo"; papel: Papel; nivel?: number; lista?: { numerada: boolean; nivel: number; continuacao?: boolean; marcador?: string }; pedacos: PedacoDeFora[] }
  | { tipo: "figura"; bloco: FiguraDeFora }
  /** Só o .docx do programa o traz (R27d-1). */
  | { tipo: "codigo"; bloco: CodigoDeFora }
  | { tipo: "algoritmo"; bloco: AlgoritmoDeFora }
  /** `equacoes`: ela só põe o número do lado de cada equação (equacoes.ts). Com legenda ou fonte, é uma tabela de verdade. */
  | { tipo: "tabela"; bloco: TabelaDeFora; equacoes?: PedacoDeFora[][] }
) & {
  /** O enunciado em que ele está (R27c). */
  dono?: object;
};

/** O que um parágrafo vai juntando: os pedaços de texto e, no meio deles, as figuras e as caixas de texto. */
export class Saida {
  partes: Array<PedacoDeFora | { tipo: "figura"; bloco: FiguraDeFora } | { tipo: "itens"; itens: ItemDoCorpo[] }> = [];
  push(p: Saida["partes"][number]) {
    this.partes.push(p);
  }
  /** Só os pedaços de texto, a partir de uma posição. */
  pedacos(de = 0): PedacoDeFora[] {
    return this.partes.slice(de).filter((p): p is PedacoDeFora => p.tipo !== "figura" && p.tipo !== "itens");
  }
}

/** Tem texto de verdade, uma nota ou uma citação? (Um parágrafo só de espaços é vazio.) */
export function temConteudo(pedacos: readonly PedacoDeFora[]): boolean {
  return pedacos.some((p) => (p.tipo === "texto" ? p.texto.trim() !== "" : p.tipo !== "quebra"));
}

/** Os parágrafos de uma célula num só (a legenda e a fonte que o Apud escreve dentro da tabela). */
export function juntarParagrafos(paragrafos: PedacoDeFora[][]): PedacoDeFora[] {
  return paragrafos.flatMap((p, i) => (i ? [{ tipo: "quebra" } as PedacoDeFora, ...p] : p));
}

/** O texto do link é o próprio endereço (então nada se perde)? */
export function mesmoEndereco(texto: string, endereco: string): boolean {
  const limpo = (s: string) => s.trim().replace(/^mailto:/i, "").replace(/^https?:\/\//i, "").replace(/^www\./i, "").replace(/\/$/, "").toLowerCase();
  // O DOI escrito sem o "https://doi.org/" também é o endereço.
  return limpo(texto) === limpo(endereco) || (limpo(texto).length >= 8 && limpo(endereco).endsWith(`/${limpo(texto)}`));
}

/** O título que a pessoa escreve antes da lista de referências (em português, inglês ou espanhol). */
export const TITULO_DA_LISTA = /^\s*(?:\d+(?:\.\d+)*\.?\s+)?(?:refer[eê]ncias(?:\s+bibliogr[aá]ficas)?|lista\s+de\s+refer[eê]ncias|bibliografia|obras\s+citadas|references|reference\s+list|bibliography|works\s+cited|referencias(?:\s+bibliogr[aá]ficas)?)\s*$/i;

// ---------------------------------------------------------------------------
// A legenda e a fonte

/** O começo da legenda que o modelo escreve sozinho ("Tabela 1 – ", "Figura 2: "): sai, e fica só o título. */
const ROTULO_COM_SEPARADOR = /^\s*\p{L}[\p{L}\p{M}]*(?:\s+\p{L}[\p{L}\p{M}]*)?\s+\d+(?:[.\-–]\d+)*\s*[–—:.|\-]\s*/u;
const ROTULO_SOZINHO = /^\s*\p{L}[\p{L}\p{M}]*(?:\s+\p{L}[\p{L}\p{M}]*)?\s+\d+(?:[.\-–]\d+)*\s*[–—:.|\-]?\s*$/u;
/**
 * O número da legenda que o processador de texto conta (o campo SEQ do Word): com ele, o rótulo é certo também em romanos, em letras ou
 * com a letra do apêndice ("Tabela II | ", "Figura A.1 – "; R27o-7). Sem ele, a letra é do título: "Retrato D. Pedro II".
 */
const NUMEROS_DA_LEGENDA = new WeakSet<PedacoDeFora>();
export const marcarONumero = (pedacos: readonly PedacoDeFora[]) => pedacos.forEach((p) => NUMEROS_DA_LEGENDA.add(p));
const ANTES_DO_NUMERO = /^\s*\p{L}[\p{L}\p{M}]*(?:\s+\p{L}[\p{L}\p{M}]*)?\s+(?:[\dA-Z]+[.\-–])*$/u;
/** Quantas letras tem o rótulo com o número contado, e o separador; zero, sem ele. */
function comecoComONumero(pedacos: PedacoDeFora[]): number {
  const fim = pedacos.findIndex((p) => p.tipo !== "texto");
  const doComeco = fim < 0 ? pedacos : pedacos.slice(0, fim);
  const primeiro = doComeco.findIndex((p) => NUMEROS_DA_LEGENDA.has(p));
  if (primeiro < 0 || !ANTES_DO_NUMERO.test(textoDoComeco(doComeco.slice(0, primeiro)))) return 0;
  let numero = primeiro;
  while (numero + 1 < doComeco.length && NUMEROS_DA_LEGENDA.has(doComeco[numero + 1])) numero++;
  const separador = /^\s*(?:[–—:.|\-]\s*|$)/.exec(textoDoComeco(doComeco.slice(numero + 1)));
  return separador ? textoDoComeco(doComeco.slice(0, numero + 1)).length + separador[0].length : 0;
}

/**
 * A legenda sem o rótulo e o número: "Tabela 1 – Estratégias…" (ABNT, numa linha) e "Figura 1" com o título
 * na linha de baixo (APA, com a quebra de linha). Sem o rótulo reconhecido, a legenda fica como veio.
 */
export function semORotulo(pedacos: PedacoDeFora[]): PedacoDeFora[] {
  const quebra = pedacos.findIndex((p) => p.tipo === "quebra");
  const naLinhaDeCima = quebra > 0 ? textoCorrido(pedacos.slice(0, quebra)) : "";
  if (naLinhaDeCima && (ROTULO_SOZINHO.test(naLinhaDeCima) || comecoComONumero(pedacos.slice(0, quebra)) === textoDoComeco(pedacos.slice(0, quebra)).length)) return pedacos.slice(quebra + 1);
  const comeco = textoDoComeco(pedacos);
  const tamanho = comecoComONumero(pedacos) || (ROTULO_COM_SEPARADOR.exec(comeco)?.[0].length ?? 0);
  return tamanho ? cortarComeco(pedacos, tamanho) : pedacos;
}

/**
 * A nota que o programa escreve na linha do título (R27o-7): ela vai junto da fonte, como a nota de baixo. Sai o que a ligava ao título
 * (o ponto, o separador ou a quebra de linha).
 */
function comANotaDaLegenda(b: { fonte?: PedacoDeFora[] }, nota: PedacoDeFora[]) {
  const semAQuebra = nota[0]?.tipo === "quebra" ? nota.slice(1) : nota;
  const ligacao = /^\s*[.–—:|-]?\s*/.exec(textoDoComeco(semAQuebra))![0].length;
  const sozinha = semOComecoDaFonte(cortarComeco(semAQuebra, ligacao));
  b.fonte = b.fonte?.length ? [...b.fonte, { tipo: "texto", texto: " " }, ...sozinha] : sozinha;
}

/** A fonte sem o "Fonte:" (ABNT) ou o "Nota." (APA), que o modelo escreve sozinho. */
export function semOComecoDaFonte(pedacos: PedacoDeFora[]): PedacoDeFora[] {
  const m = /^\s*(?:fontes?|notas?|source|sources|notes?|fuente)\s*[:.]\s*/i.exec(textoDoComeco(pedacos));
  return m ? cortarComeco(pedacos, m[0].length) : pedacos;
}

/** O texto dos pedaços do começo, até o primeiro que não é texto. */
function textoDoComeco(pedacos: PedacoDeFora[]): string {
  let t = "";
  for (const p of pedacos) {
    if (p.tipo !== "texto") break;
    t += p.texto;
  }
  return t;
}

function cortarComeco(pedacos: PedacoDeFora[], n: number): PedacoDeFora[] {
  const saida: PedacoDeFora[] = [];
  let falta = n;
  for (const p of pedacos) {
    if (falta > 0 && p.tipo === "texto") {
      if (p.texto.length <= falta) {
        falta -= p.texto.length;
        continue;
      }
      saida.push({ ...p, texto: p.texto.slice(falta) });
      falta = 0;
      continue;
    }
    saida.push(p);
  }
  return saida;
}

/**
 * A legenda e a fonte numa linha só delas, dentro da tabela, como o Apud escreve na ABNT (a identificação e a
 * fonte dentro da tabela): saem das linhas e ficam no bloco. `papeis` diz o papel de cada parágrafo de cada célula.
 */
export function legendaEFonteDentroDaTabela(bloco: TabelaDeFora, papeis: Papel[][][]) {
  const linhas = bloco.linhas;
  // A linha sem célula é a coberta por uma junção da de cima (o LibreOffice as escreve): some com a legenda ou a fonte que a cobria.
  const vazia = (i: number) => linhas.length > 1 && linhas[i].length === 0;
  const linhaDe = (i: number, papel: Papel) => linhas[i]?.length === 1 && papeis[i][0].length > 0 && papeis[i][0].every((p) => p === papel);
  // A nota na linha do título é o parágrafo depois da legenda.
  const daPrimeira = linhas.length > 1 && linhas[0].length === 1 ? papeis[0][0] : [];
  const nota = daPrimeira.length > 1 && daPrimeira[daPrimeira.length - 1] === "notaDaLegenda" ? linhas[0][0].conteudo.pop() : undefined;
  if (nota) daPrimeira.pop();
  if (linhas.length > 1 && linhaDe(0, "legenda")) {
    bloco.titulo = semORotulo(juntarParagrafos(linhas[0][0].conteudo));
    do {
      linhas.shift();
      papeis.shift();
      if (bloco.cabecalho) bloco.cabecalho = bloco.cabecalho - 1 || null;
    } while (vazia(0));
  }
  let ultima = linhas.length - 1;
  while (ultima > 0 && !linhas[ultima].length) ultima--;
  if (ultima > 0 && linhaDe(ultima, "fonte")) {
    bloco.fonte = semOComecoDaFonte(juntarParagrafos(linhas[ultima][0].conteudo));
    linhas.length = papeis.length = ultima;
  }
  if (nota) comANotaDaLegenda(bloco, nota);
}

// ---------------------------------------------------------------------------
// Os blocos, na ordem

/** O que o leitor de cada formato dá à montagem. */
export interface GanchosDaMontagem {
  /** O texto do parágrafo com o estilo "Título" do documento: o leitor guarda como título sugerido (a conferência sugere tirá-lo do texto). */
  tituloDoDocumento: (texto: string) => void;
  avisos: AvisoDeFora[];
}

type ListaEmMontagem = { bloco: ListaDeFora; pilha: Array<{ nivel: number; itens: ItemDeFora[] }> };

/**
 * Os itens do corpo viram os blocos da forma comum: a legenda e a fonte se ligam à tabela e à figura de perto
 * (a legenda antes da tabela e depois da figura, como o Word e o LibreOffice fazem), a citação longa junta os
 * parágrafos seguidos, e os itens de lista formam uma lista, com as de dentro.
 */
export function montar(itens: ItemDoCorpo[], ganchos: GanchosDaMontagem): BlocoDeFora[] {
  // Os parágrafos vazios (o espaço feito com Enter) saem antes de tudo: não separam a legenda da figura.
  // O número da equação é um campo, como o da legenda: o parágrafo que só tem a equação e ele não é uma legenda.
  const comAsNotas = itens.filter((i) => i.tipo !== "paragrafo" || temConteudo(i.pedacos)).map((i) => (i.tipo === "paragrafo" && i.papel === "legenda" && separarEquacoes(i.pedacos).every((p) => "equacao" in p) ? { ...i, papel: "comum" as const } : i));
  // A nota na linha do título é um parágrafo entre a legenda e a figura, ou depois das duas: sai da fila e volta com a fonte.
  const naLinhaDoTitulo = new Map<ItemDoCorpo, PedacoDeFora[]>();
  const cheios = comAsNotas.filter((item, i) => {
    if (item.tipo !== "paragrafo" || item.papel !== "notaDaLegenda") return true;
    const dela = [comAsNotas[i + 1], comAsNotas[i - 2]].find((x) => x && "bloco" in x && x.tipo !== "enunciado");
    if (dela) naLinhaDoTitulo.set(dela, item.pedacos);
    return !dela;
  });
  const usados = new Set<number>();
  const ehIlustracao = (i: number) => ["figura", "tabela", "codigo", "algoritmo"].includes(cheios[i]?.tipo ?? "");
  const comPapel = (i: number, papel: Papel) => {
    const item = cheios[i];
    return item?.tipo === "paragrafo" && item.papel === papel && !usados.has(i);
  };
  const emEquacoes = new Map<number, PedacoDeFora[][]>();
  const doParagrafo = (i: number) => {
    const p = cheios[i];
    return p?.tipo === "paragrafo" ? p.pedacos : [];
  };
  const temLegenda = (i: number) => comPapel(i, "legenda") && legendaDeTabela(doParagrafo(i));
  /** Tem legenda ou fonte, com o estilo delas ou escritas à mão (a conferência ainda vai sugerir ligá-las). */
  const deVerdade = (i: number) =>
    temLegenda(i - 1) || (temLegenda(i + 1) && !ehIlustracao(i + 2)) || comPapel(i + 1, "fonte") || rotuloDeTabela(doParagrafo(i - 1)) || rotuloDeTabela(doParagrafo(i - 2), { sozinho: true }) || fonteDeTabela(doParagrafo(i + 1));
  cheios.forEach((item, i) => {
    if (item.tipo === "paragrafo" || item.tipo === "listaDeReferencias" || item.tipo === "enunciado") return;
    const b = item.bloco;
    if (item.tipo === "tabela" && item.equacoes && !b.titulo && !deVerdade(i)) {
      emEquacoes.set(i, item.equacoes);
      return;
    }
    let depois = i + 1;
    if (!b.titulo) {
      if (comPapel(i - 1, "legenda")) {
        b.titulo = semORotulo((cheios[i - 1] as Extract<ItemDoCorpo, { tipo: "paragrafo" }>).pedacos);
        usados.add(i - 1);
      } else if (comPapel(i + 1, "legenda") && !ehIlustracao(i + 2)) {
        b.titulo = semORotulo((cheios[i + 1] as Extract<ItemDoCorpo, { tipo: "paragrafo" }>).pedacos);
        usados.add(i + 1);
        depois = i + 2;
      }
    }
    if (!b.fonte && comPapel(depois, "fonte")) {
      b.fonte = semOComecoDaFonte((cheios[depois] as Extract<ItemDoCorpo, { tipo: "paragrafo" }>).pedacos);
      usados.add(depois);
    }
    const nota = naLinhaDoTitulo.get(item);
    if (nota) comANotaDaLegenda(b, nota);
  });

  const blocos: BlocoDeFora[] = [];
  let lista: ListaEmMontagem | null = null;
  let citacao: Extract<BlocoDeFora, { tipo: "citacaoLonga" }> | null = null;
  const montarItem = (item: ItemDoCorpo, i: number) => {
    if (item.tipo === "enunciado") {
      blocos.push(item.bloco);
      return;
    }
    if (item.tipo === "listaDeReferencias") {
      lista = null;
      citacao = null;
      // A lista do Apud já sai com o título da norma: o "Referências" escrito logo antes dela sairia duas vezes.
      const antes = blocos[blocos.length - 1];
      if (antes?.tipo === "titulo" && TITULO_DA_LISTA.test(textoCorrido(antes.conteudo))) blocos.pop();
      blocos.push({ tipo: "listaDeReferencias" });
      return;
    }
    if (item.tipo !== "paragrafo") {
      lista = null;
      citacao = null;
      const equacoes = emEquacoes.get(i);
      if (equacoes) blocos.push(...equacoes.map((conteudo) => ({ tipo: "paragrafo" as const, conteudo })));
      else blocos.push(item.bloco);
      return;
    }
    if (item.lista) {
      citacao = null;
      lista = itemDeLista(lista, item.lista, item.pedacos, blocos);
      return;
    }
    lista = null;
    if (item.papel === "citacao") {
      if (citacao) citacao.paragrafos.push(item.pedacos);
      else {
        citacao = { tipo: "citacaoLonga", paragrafos: [item.pedacos] };
        blocos.push(citacao);
      }
      return;
    }
    citacao = null;
    if (item.papel === "titulo") {
      blocos.push({ tipo: "titulo", nivel: item.nivel ?? 1, conteudo: item.pedacos });
      return;
    }
    if (item.papel === "tituloDoDocumento") {
      const texto = textoCorrido(item.pedacos);
      ganchos.tituloDoDocumento(texto);
      // A conferência sugere tirá-lo do texto (16f: o título do trabalho repetido no começo, reconhecer.ts).
    }
    blocos.push({ tipo: "paragrafo", conteudo: item.pedacos });
  };
  let dono: object | undefined;
  cheios.forEach((item, i) => {
    if (usados.has(i)) return;
    // Uma lista ou uma citação longa não atravessa o começo nem o fim de um enunciado.
    if (item.dono !== dono || item.tipo === "enunciado") {
      lista = null;
      citacao = null;
      dono = item.dono;
    }
    const antes = blocos.length;
    montarItem(item, i);
    if (dono) for (const b of blocos.slice(antes)) if (b.tipo !== "enunciado") b.noEnunciado = true;
  });
  return blocos;
}

/** Um item numa lista: a mesma lista continua (no nível dele) ou começa outra (o tipo mudou no primeiro nível). */
function itemDeLista(atual: ListaEmMontagem | null, l: { numerada: boolean; nivel: number; continuacao?: boolean; marcador?: string }, pedacos: PedacoDeFora[], blocos: BlocoDeFora[]): ListaEmMontagem {
  // O segundo parágrafo do mesmo item (o .odt tem item com vários parágrafos): entra no item, sem número novo.
  if (l.continuacao && atual) {
    while (atual.pilha.length > 1 && atual.pilha[atual.pilha.length - 1].nivel > l.nivel) atual.pilha.pop();
    const topo = atual.pilha[atual.pilha.length - 1];
    const ultimo = topo.itens[topo.itens.length - 1];
    if (ultimo && topo.nivel === l.nivel) {
      ultimo.paragrafos.push(pedacos);
      return atual;
    }
  }
  if (atual && atual.pilha[0].nivel >= l.nivel && atual.bloco.numerada !== l.numerada) atual = null;
  if (!atual) {
    const bloco: ListaDeFora = { tipo: "lista", numerada: l.numerada, itens: [] };
    blocos.push(bloco);
    atual = { bloco, pilha: [{ nivel: l.nivel, itens: bloco.itens }] };
  }
  const pilha = atual.pilha;
  while (pilha.length > 1 && pilha[pilha.length - 1].nivel > l.nivel) pilha.pop();
  if (pilha[pilha.length - 1].nivel > l.nivel) pilha[pilha.length - 1].nivel = l.nivel;
  if (pilha[pilha.length - 1].nivel < l.nivel) {
    const de = pilha[pilha.length - 1].itens;
    if (!de.length) de.push({ paragrafos: [] });
    const pai = de[de.length - 1];
    pai.subitens ??= [];
    pilha.push({ nivel: l.nivel, itens: pai.subitens });
  }
  pilha[pilha.length - 1].itens.push({ paragrafos: [pedacos], ...(l.marcador ? { marcador: l.marcador } : {}) });
  return atual;
}
