// O texto corrido no Word (6a-2): os trechos de um parágrafo (o texto com as
// marcas, as citações montadas, as notas e as referências cruzadas) viram os
// pedaços de um parágrafo do Word ("runs").
//
// - As marcas: itálico, negrito, sublinhado, sobrescrito, subscrito; nas
//   citações e nas referências, também o versalete; o endereço vira um
//   hiperlink, sem a cor nem o sublinhado do Word (como no PDF).
// - O trecho em outro idioma (3n-3b): o idioma do pedaço (`w:lang`), para o
//   corretor e a hifenização do Word.
// - A chamada que começa sobrescrita (a ABNT numérica, 14a) e a nota do Apud
//   colam na palavra de antes: o espaço que a pessoa deixou sai, como no PDF.
// - O "[ênfase adicionada]" da APA, logo depois do trecho em itálico (5g-1;
//   citacoes/enfase.ts, a mesma conta do PDF).
// - A referência cruzada (decisão da 6a-2): um campo REF do Word, com o texto
//   pronto ("Tabela 2") como resultado. O marcador fica na legenda da figura ou
//   da tabela, desde a 6b-2a (`marcadorDaIlustracao`; ilustracoes.ts).
// - A nota da pessoa e a nota do Apud (o sistema de notas, 14d): uma nota de
//   rodapé ou de fim do Word (6a-2b), com o conteúdo dela depois de uma
//   tabulação (ABNT, sob a primeira letra) ou de um espaço (APA), o "só esta"
//   como formatação direta e a expressão latina escolhida pela página
//   (notas.ts). O "ref." de outra nota é o número que ela mostra no Word; na
//   numeração do rodapé que recomeça, um campo NOTEREF para o marcador da
//   chamada dela.
// - O termo do índice remissivo (6b-2b): o campo XE e o marcador do paginador
//   logo depois do último pedaço de cada ocorrência (indice.ts), nos textos em
//   que a escrita leva os termos.

import { TrocaDeAspas } from "../percurso/aspas";
import { Bookmark, EndnoteReferenceRun, ExternalHyperlink, FootnoteReferenceRun, InternalHyperlink, Paragraph, SimpleField, Tab, TextRun, UnderlineType, type IRunOptions, type ParagraphChild } from "docx";
import { ehCitacao, ehFormula, ehNota, ehReferenciaCruzada, ehTexto, nenhumOutroTrecho, type ReferenciaCruzada, type Trecho } from "../documento/modelo";
import { enderecoQueAbre } from "../documento/texto-limpo";
import type { Pedaco } from "../citacoes/motor";
import type { PedacoDaLista } from "../citacoes/lista";
import { pedacosDaLatina, pedacosDaNota, type LatinaDaNota, type NotaMontada, type ReferenciasDasNotas } from "../citacoes/notas";
import { posicionarEnfase } from "../citacoes/enfase";
import type { CitacoesDoTrabalho } from "../percurso/citacoes";
import type { FormaDaNota } from "../forma/notas";
import { formulaVazia, lerFormula, semCifroes, type FormulaEscrita, type FormulaLida } from "../equacoes/ler";
import { semLinhaPropria, type EquacoesDoWord } from "./equacoes";
import { comoCodigoNoTexto, comTabulacoes } from "./codigo";
import { campoDoWord, chamadaReta, pedacosEmItalico } from "./enunciados";
import { ESTILOS, idiomaNoWord } from "./estilos";
import { entrelinha, meiosPontos } from "./medidas";
import { marcadorDaNota, type NotasDoWord } from "./notas";
import { etiquetaDaOcorrencia, ocorrenciasNoTexto } from "../documento/indice";
import type { TermosDoWord } from "./indice";

/** O que o corrido precisa saber do trabalho. */
export interface Escrita {
  citacoes: CitacoesDoTrabalho;
  /** A expressão do destaque seu (APA), quando vai depois do trecho em itálico. */
  enfase?: string;
  /** Uma referência cruzada. */
  referencia(r: ReferenciaCruzada): ReferenciaNoWord;
  /** As referências completas das notas do Apud (14d). */
  referenciasDasNotas?: ReferenciasDasNotas;
  /** O idioma do trabalho (o do trecho só muda quando é outro). */
  idioma: string | undefined;
  /** As equações deste documento (R27b). */
  equacoes: EquacoesDoWord;
  /** As notas: o lugar, a conta e as latinas (notas.ts). */
  notas: NotasDoWord;
  /** Os termos do índice remissivo (6b-2b), quando o trabalho tem o bloco do índice e o texto conta nele. */
  termos?: TermosDoWord;
}

/**
 * Uma referência cruzada no Word: o texto dela, num campo que o Word atualiza ("Tabela 2", o número da seção), com o que
 * vem antes do campo ("seção ") e depois dele (a letra da parte de uma figura, R26b) em texto comum, ou num link interno, quando o Word não tem o que atualizar (o título
 * entre aspas, a letra do apêndice). Sem os dois, o alvo foi apagado.
 */
export interface ReferenciaNoWord {
  antes?: string;
  texto: string;
  depois?: string;
  campo?: string;
  link?: string;
  /** O que vem depois de tudo isso (R27c): o enunciado do item apontado, "do teorema 2.1". */
  mais?: ReferenciaNoWord;
}

/** Um pedaço do corrido antes de virar Word. */
type Peca =
  | { tipo: "texto"; texto: string; marcas: Marcas; idioma?: string; endereco?: string }
  | { tipo: "formula"; formula: FormulaLida; inteira?: true }
  /** O código de uma fórmula que o Apud não entende (R27a-1): sai como está, com aviso. */
  | { tipo: "codigo"; codigo: string }
  | ({ tipo: "referencia" } & ReferenciaNoWord)
  | { tipo: "nota"; /** R27c: a chamada fica reta no meio do itálico. */ reta?: true; numero: number; conteudo: Peca[]; latina?: { pecas: Peca[]; latina: LatinaDaNota }; propria?: FormaDaNota }
  | { tipo: "numeroDeNota"; nota: number }
  | { tipo: "termo"; etiqueta: string; forma: string; sub?: string; nome: boolean };

interface Marcas {
  /** R27d-1: código de programação no meio da frase. */
  codigo?: boolean;
  negrito?: boolean;
  italico?: boolean;
  /** R27c: reto no meio de um texto em itálico. */
  reto?: boolean;
  sobrescrito?: boolean;
  subscrito?: boolean;
  versalete?: boolean;
  sublinhado?: boolean;
  /** R27e-3: as maiúsculas da norma não mudam as letras dele (o índice, no título do trabalho). */
  comoEscrito?: boolean;
}

/** O marcador (bookmark) da figura ou tabela de número `k` (a partir de 1), na ordem do texto: o alvo do campo REF. */
export const marcadorDaIlustracao = (k: number): string => `_apud_ilustracao_${k}`;
/** O marcador só do número dela, dentro do outro, quando alguém pede "só o número" (R23). */
export const marcadorDoNumero = (k: number): string => `${marcadorDaIlustracao(k)}_numero`;
/** O marcador do título, do apêndice ou do anexo que alguém aponta (R23), pela ordem entre os apontados. */
export const marcadorDaSecao = (k: number): string => `_apud_secao_${k}`;

/** Uma fórmula, ou o código dela, se ela não se entende. A vazia não é nada. */
const daFormula = (f: FormulaEscrita): Peca | undefined => {
  const { formula } = lerFormula(f);
  if (!formula) return { tipo: "codigo", codigo: codigoDaFormulaNoWord(f.formula) };
  return formulaVazia(f.formula) ? undefined : { tipo: "formula", formula };
};

const deUmPedaco = (p: Pedaco | PedacoDaLista): Peca => (p.formula !== undefined && daFormula({ formula: p.formula })) || doTexto(p);

const doTexto = (p: Pedaco | PedacoDaLista): Peca => ({
  tipo: "texto",
  texto: p.texto,
  marcas: {
    ...(p.negrito ? { negrito: true } : {}),
    ...(p.italico ? { italico: true } : {}),
    ...(p.sobrescrito ? { sobrescrito: true } : {}),
    ...(p.subscrito ? { subscrito: true } : {}),
    ...(p.versalete ? { versalete: true } : {}),
    ...("sublinhado" in p && p.sublinhado ? { sublinhado: true } : {}),
  },
  // Só http, https e mailto viram link (R0c-1): outro começo (como "javascript:") sai como texto.
  ...("endereco" in p && enderecoQueAbre(p.endereco) ? { endereco: enderecoQueAbre(p.endereco) } : {}),
});

/** Tira o espaço do fim do texto de antes (a chamada sobrescrita e a nota do Apud colam na palavra de antes). */
function colar(pecas: Peca[]): void {
  while (pecas.length) {
    const ultima = pecas[pecas.length - 1];
    if (ultima.tipo !== "texto") return;
    ultima.texto = ultima.texto.replace(/\s+$/, "");
    if (ultima.texto) return;
    pecas.pop();
  }
}

/** Os pedaços de uma referência pronta ou do conteúdo de uma nota (as marcas e os endereços das listas prontas). */
export const pecasDaLista = (pedacos: PedacoDaLista[]): Peca[] => pedacos.map(deUmPedaco);

/** O número de outra nota no "ref." (14d-2): um marcador, trocado pela peça do número em `pecasDaNota`. */
const MARCA_DO_NUMERO = "\uE000";

/** Os pedaços de uma nota do Apud, com o número de outra nota ("ref.") como peça própria. */
const pecasDaNota = (pedacos: PedacoDaLista[]): Peca[] =>
  pedacos.map((p) => (p.texto.startsWith(MARCA_DO_NUMERO) ? { tipo: "numeroDeNota", nota: Number(p.texto.slice(1)) } : deUmPedaco(p)));

/** O conteúdo de uma nota do Apud: numerada, uma nota colada na palavra de antes; sem número, no lugar (num título, numa nota da pessoa). */
function notaDoApud(nota: NotaMontada, e: Escrita, pecas: Peca[]): void {
  const conteudo = pecasDaNota(pedacosDaNota(nota, e.referenciasDasNotas, (n) => ({ texto: `${MARCA_DO_NUMERO}${n}` })));
  if (nota.numero === undefined) {
    pecas.push(...conteudo);
    return;
  }
  colar(pecas);
  const latina = nota.latina && pedacosDaLatina(nota);
  pecas.push({ tipo: "nota", numero: nota.numero, conteudo, ...(latina ? { latina: { pecas: pecasDaNota(latina), latina: nota.latina! } } : {}) });
}

/** O código de uma fórmula que não se entende, em texto corrido: numa linha só, sem os cifrões. */
export const codigoDaFormulaNoWord = (formula: string): string => semCifroes(formula).replace(/\s+/g, " ");
/** As maiúsculas de um título mudariam o comando, e o corretor sublinharia o código. */
export const COMO_CODIGO: IRunOptions = { allCaps: false, noProof: true };

/** Os pedaços de um texto (parágrafo, título, item), com as citações montadas na norma. */
export function pecasDosTrechos(trechos: Trecho[], e: Escrita): Peca[] {
  const pecas: Peca[] = [];
  const lista = posicionarEnfase(trechos, e.enfase);
  // 6b-2b: as ocorrências dos termos do índice, pela posição do último pedaço de cada uma (a mesma conta do PDF).
  const termos = e.termos ? ocorrenciasNoTexto(lista) : undefined;
  lista.forEach((t, i) => {
    if (ehCitacao(t)) {
      const c = e.citacoes.montada(t.citacao);
      c.pedacos.forEach((p, i) => {
        if (i === 0 && p.sobrescrito) colar(pecas);
        pecas.push(deUmPedaco(p));
      });
      if (c.nota) notaDoApud(c.nota, e, pecas);
    } else if (ehNota(t)) {
      const propria = e.notas.daNota(t.nota.excecoes);
      pecas.push({ tipo: "nota", numero: e.citacoes.numeroDaNota(t.nota), conteudo: pecasDosTrechos(t.nota.trechos, e), ...(propria ? { propria } : {}) });
    } else if (ehReferenciaCruzada(t)) {
      pecas.push({ tipo: "referencia", ...e.referencia(t.referenciaCruzada) });
    } else if (ehFormula(t)) {
      const peca = daFormula(t);
      if (peca) pecas.push(peca);
    } else if (ehTexto(t)) {
      const m = t.marcas ?? [];
      pecas.push({
        tipo: "texto",
        texto: t.texto,
        marcas: { ...(m.includes("negrito") ? { negrito: true } : {}), ...(m.includes("italico") ? { italico: true } : {}), ...(m.includes("sublinhado") ? { sublinhado: true } : {}), ...(m.includes("sobrescrito") ? { sobrescrito: true } : {}), ...(m.includes("subscrito") ? { subscrito: true } : {}), ...(m.includes("codigo") ? { codigo: true } : {}) },
        ...(t.idioma ? { idioma: t.idioma } : {}),
      });
      const o = termos?.get(i);
      const etiqueta = o && etiquetaDaOcorrencia(e.termos!.etiquetas, o);
      if (o && etiqueta) pecas.push({ tipo: "termo", etiqueta, forma: o.forma, ...(o.sub ? { sub: o.sub } : {}), nome: o.nome });
    } else nenhumOutroTrecho(t);
  });
  return pecas;
}

/** As marcas de um pedaço como as do Word, por cima das de fora (`extra`: o destaque de um título que corre no parágrafo, por exemplo). */
function marcasDoWord(m: Marcas, extra: IRunOptions): IRunOptions {
  return {
    ...extra,
    ...(m.negrito ? { bold: true } : {}),
    ...(m.italico ? { italics: true } : m.reto ? { italics: false } : {}),
    ...(m.sobrescrito ? { superScript: true } : {}),
    ...(m.subscrito ? { subScript: true } : {}),
    ...(m.versalete ? { smallCaps: true } : {}),
    ...(m.sublinhado ? { underline: { type: UnderlineType.SINGLE } } : {}),
    ...(m.codigo ? comoCodigoNoTexto(!!m.italico) : {}),
    ...(m.comoEscrito ? { allCaps: false } : {}),
  };
}

/** Como um texto sai em itálico (R27c): o estilo do parágrafo já o põe, ou ele vai escrito em cada pedaço. */
export type ComItalico = "no estilo" | "escrito";

/** O texto de um enunciado em itálico: os números, os parênteses e os colchetes ficam retos, e o itálico da pessoa também. */
function emItalico(pecas: Peca[], como: ComItalico): Peca[] {
  return pecas.flatMap((p): Peca[] => {
    if (p.tipo === "nota") return [{ ...p, reta: true }];
    // O código não muda com o itálico de um enunciado.
    if (p.tipo !== "texto" || p.marcas.codigo) return [p];
    const { italico, ...marcas } = p.marcas;
    if (italico) return [{ ...p, marcas: { ...marcas, reto: true } }];
    return pedacosEmItalico(p.texto, como === "no estilo").map((x) => ({ ...p, texto: x.texto, marcas: { ...marcas, ...(x.italico === undefined ? {} : x.italico ? { italico: true } : { reto: true }) } }));
  });
}

/** Um campo e o texto em volta dele. No meio do itálico, o que o campo mostra segue a regra do texto. */
function referenciaDoWord(p: ReferenciaNoWord, extra: IRunOptions, italico: ComItalico | undefined): ParagraphChild[] {
  const pedacos = (t: string): IRunOptions[] => (italico ? pedacosEmItalico(t, italico === "no estilo").map((x) => ({ ...extra, text: x.texto, ...(x.italico === undefined ? {} : { italics: x.italico }) })) : [{ text: t, ...extra }]);
  const texto = (t: string) => pedacos(t).map((r) => new TextRun(r));
  const filhos: ParagraphChild[] = [];
  if (p.antes) filhos.push(...texto(p.antes));
  // Sem itálico em volta, o campo é o simples: a forma é a do parágrafo. O de MERGEFORMAT vai sempre aberto: no simples, o Word
  // troca o resultado por "Erro! Argumento de opção desconhecido." ao atualizar.
  if (p.campo) {
    const [primeiro] = pedacos(p.texto);
    const { text: _, ...forma } = primeiro ?? {};
    filhos.push(...(italico || extra.italics !== undefined || p.campo.includes("MERGEFORMAT") ? campoDoWord(p.campo, p.texto, forma, pedacos(p.texto)) : campoDoWord(p.campo, p.texto)));
  } else {
    const runs = texto(p.texto);
    filhos.push(...(p.link ? [new InternalHyperlink({ anchor: p.link, children: runs })] : runs));
  }
  if (p.depois) filhos.push(...texto(p.depois));
  if (p.mais) filhos.push(...referenciaDoWord(p.mais, extra, italico));
  return filhos;
}

/** Os pedaços como filhos de um parágrafo do Word. */
export function filhosDoWord(daPessoa: Peca[], e: Escrita, extra: IRunOptions = {}, aspas = new TrocaDeAspas(), italico?: ComItalico): ParagraphChild[] {
  const pecas = italico ? emItalico(daPessoa, italico) : daPessoa;
  const filhos: ParagraphChild[] = [];
  // R27b: sozinha no parágrafo, a equação do Word iria para o centro da linha; e duas coladas virariam uma só.
  const soFormulas = pecas.some((p) => p.tipo === "formula") && pecas.every((p) => p.tipo === "formula" || p.tipo === "termo" || (p.tipo === "texto" && !p.texto.trim()));
  for (const [i, p] of pecas.entries()) {
    if (p.tipo === "formula") {
      if (i && pecas[i - 1].tipo === "formula") filhos.push(semLinhaPropria());
      filhos.push(e.equacoes.naFrase(p.formula, typeof extra.size === "number" ? extra.size : undefined, p.inteira));
    } else if (p.tipo === "termo") {
      if (e.termos) filhos.push(...e.termos.ocorrencia(p.etiqueta, p.forma, p.sub, p.nome));
    } else if (p.tipo === "codigo") {
      if (p.codigo) filhos.push(new TextRun({ text: p.codigo, ...extra, ...COMO_CODIGO, ...(italico ? { italics: false } : {}) }));
    } else if (p.tipo === "nota") {
      filhos.push(notaDoWord(p, e));
    } else if (p.tipo === "numeroDeNota") {
      const mostrado = String(e.notas.mostrado(p.nota));
      filhos.push(e.notas.comCampo ? new SimpleField(`NOTEREF ${marcadorDaNota(p.nota)} \\h`, mostrado) : new TextRun({ text: mostrado, ...extra }));
    } else if (p.tipo === "referencia") {
      filhos.push(...referenciaDoWord(p, extra, italico));
    } else {
      if (!p.texto) continue;
      const idioma = p.idioma && idiomaNoWord(p.idioma) !== idiomaNoWord(e.idioma) ? { language: { value: idiomaNoWord(p.idioma) } } : {};
      if (p.marcas.codigo) {
        // As aspas de dentro ficam retas; as de fora, que podem se fechar logo depois, contam só com a última letra.
        aspas.trocar(p.texto.replace(/["']/g, "x"), e.idioma);
        filhos.push(new TextRun({ children: comTabulacoes(p.texto), ...marcasDoWord(p.marcas, extra) }));
        continue;
      }
      const run = new TextRun({ text: aspas.trocar(p.texto, p.idioma ?? e.idioma), ...marcasDoWord(p.marcas, extra), ...idioma });
      const endereco = enderecoQueAbre(p.endereco);
      filhos.push(endereco ? new ExternalHyperlink({ link: endereco, children: [run] }) : run);
    }
  }
  if (soFormulas) filhos.push(semLinhaPropria());
  return filhos;
}

/**
 * Uma nota do Word: de rodapé ou de fim, com a chamada sobrescrita no texto e
 * o conteúdo depois da tabulação (ABNT) ou de um espaço (APA). A latina sai
 * quando vale pela página (notas.ts); o "só esta", como formatação direta.
 */
function notaDoWord(p: Extract<Peca, { tipo: "nota" }>, e: Escrita): ParagraphChild {
  const notas = e.notas;
  notas.registrar(p.numero);
  const conteudo = p.latina && notas.latinaVale(p.numero, p.latina.latina) ? p.latina.pecas : p.conteudo;
  const propria: IRunOptions = p.propria ? { size: meiosPontos(p.propria.tamanho) } : {};
  const paragrafo = new Paragraph({
    style: notas.fim ? ESTILOS.notaDeFim : ESTILOS.nota,
    ...(p.propria ? { spacing: entrelinha(p.propria.entrelinha), run: propria } : {}),
    children: [new TextRun({ ...propria, children: [notas.forma.sobAPrimeiraLetra ? new Tab() : " "] }), ...filhosDoWord(conteudo, e, propria)],
  });
  const chamadaDela = notas.fim ? new EndnoteReferenceRun({ children: [paragrafo] }) : new FootnoteReferenceRun({ children: [paragrafo] });
  const chamada = p.reta ? chamadaReta(chamadaDela) : chamadaDela;
  return notas.comCampo ? new Bookmark({ id: marcadorDaNota(p.numero), children: [chamada] }) : chamada;
}

/** Os trechos de um texto como filhos de um parágrafo do Word. */
export const corrido = (trechos: Trecho[], e: Escrita, extra: IRunOptions = {}, aspas?: TrocaDeAspas, italico?: ComItalico): ParagraphChild[] => filhosDoWord(pecasDosTrechos(trechos, e), e, extra, aspas, italico);

/**
 * O título do trabalho com a aparência dele (R27e-3), na capa, no cabeçalho, no resumo e no começo do texto: a mesma regra do PDF
 * (`tituloComAparencia`, typst.ts). As maiúsculas da norma não mudam os índices nem a fórmula, e a que cabe numa linha não se parte.
 */
export const tituloNoWord = (trechos: readonly Trecho[], e: Escrita, extra: IRunOptions = {}, aspas?: TrocaDeAspas): ParagraphChild[] =>
  filhosDoWord(
    pecasDosTrechos([...trechos], e).map((p) => (p.tipo === "texto" && (p.marcas.sobrescrito || p.marcas.subscrito) ? { ...p, marcas: { ...p.marcas, comoEscrito: true } } : p.tipo === "formula" ? { ...p, inteira: true as const } : p)),
    e,
    extra,
    aspas,
  );
