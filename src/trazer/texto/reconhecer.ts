// O reconhecimento da porta de entrada (16f): o que o texto trazido de fora tem e o arquivo não marcou.
//
// Vale para todos os formatos (o .docx, o .html, o .txt, o Markdown): trabalha com os blocos do Apud que o
// tradutor entregou, sem saber de onde vieram. Faz duas coisas:
//
// 1. **O que é claro, faz sozinho e conta na conferência** (do plano, "valem para todos os formatos"):
//    - o sumário escrito no documento (o título "Sumário" e as linhas com as páginas) não entra: o Apud monta
//      o dele. O mesmo vale para a lista de ilustrações e a de tabelas escritas;
//    - o resumo e o abstract com o rótulo ("Resumo", "Abstract") e as palavras-chave vão para a Abertura;
//    - os dados com o rótulo no começo ("Autora: …", "Orientador: …") preenchem o assistente;
//    - a lista de referências digitada fica como texto (para a pessoa cadastrar aos poucos), e a conferência
//      diz quantas entradas vieram assim; a citação escrita que não acha a obra também fica como texto e
//      entra na conferência.
// 2. **O que é palpite, sugere** (a lista com as caixinhas da conferência; nada muda sem a confirmação):
//    - o título feito à mão (só negrito, letra maior, em maiúsculas, numerado "1.2"), com o nível sugerido;
//    - a legenda e a fonte escritas num parágrafo comum ("Tabela 1 – …", "Fonte: …"), ligadas à tabela ou à
//      figura do lado;
//    - o título do trabalho repetido no começo do texto (vai para os Dados e sai do texto);
//    - ignorar o começo (a capa e as primeiras páginas), até o ponto que a pessoa escolher;
//    - os agradecimentos com o rótulo, no começo, que vão para a Abertura;
//    - as citações escritas à mão ("(Silva, 2019)", "Silva (2019, p. 15)") que viram citações do Apud, pelo
//      reconhecimento de sempre (criarReconhecedor, desde a 1.5): uma sugestão por obra.
//
// A lição do FastFormat (consultado em 02/12/2026): lá, a pessoa apaga a capa, o sumário e os resumos antes
// de importar e refaz as citações e a bibliografia depois; aqui, o Apud leva esses pedaços para o lugar certo
// e avisa o que não veio, só no fim.

import { ehIlustracao, ehTexto, novoIdDeReferencia, textoSimples, type Bloco, type BlocoDaAbertura, type Citacao, type ItemDeLista, type Marca, type NivelDeTitulo, type Referencia, type Trecho, type TrechoDeTexto, type TrechoDoTitulo, type TrechoDoResumo } from "../../documento/modelo";
import { criarReconhecedor, type CitacaoReconhecida } from "../../citacoes/rapida";
import { numeroEscritoNoTitulo } from "../../modelos/titulos";
import { trazerParaOTrabalho, type ObraDaBiblioteca } from "../../biblioteca/biblioteca";
import { comOsEnunciadosCertos } from "../../documento/enunciados";
import { comOTitulo, comoTitulo, comUmEspaco, semEspacosNasPontas } from "../../documento/titulo-com-forma";
import { comecoDoTexto, type DadosDeFora } from "./forma";
import { PALAVRAS_CHAVE, RESUMOS, TITULOS_DAS_REFERENCIAS, paraComparar } from "./secoes";
import { soOTexto, textoComFormulas, type LinhaDaConferencia, type PistaDoBloco, type TextoTrazido } from "./tradutor";

// ---------------------------------------------------------------------------
// As sugestões

/** Uma citação escrita que vira citação do Apud: o lugar dela no texto trazido. */
export interface CitacaoEscrita {
  /** O bloco e a lista de trechos dentro dele (a ordem de `listasDoBloco`). */
  bloco: number;
  lista: number;
  /** Onde começa e onde termina, no texto da lista (cada peça que não é texto vale um caractere). */
  de: number;
  ate: number;
  citacao: Citacao;
  /** Como estava escrita ("(Silva, 2019, p. 15)"). */
  escrito: string;
}

interface Base {
  /** O código da sugestão na lista (não se repete). */
  id: string;
  /** O começo do texto perto de onde estava. */
  perto?: string;
}

/** Uma sugestão a confirmar na conferência (16f). Os números de bloco são os de `TextoTrazido.blocos`. */
export type SugestaoDaConferencia =
  | (Base & { tipo: "titulo"; bloco: number; nivel: NivelDeTitulo; texto: string })
  | (Base & { tipo: "legenda"; bloco: number; /** O parágrafo do título que vem depois do rótulo sozinho ("Tabela 1" / "Título"). */ outro?: number; alvo: number; parte: "titulo" | "fonte"; ilustracao: "tabela" | "figura" | "codigo"; texto: string; especie?: string })
  | (Base & { tipo: "tituloDoTrabalho"; bloco: number; texto: string; /** Com fórmula, itálico ou índice (R27e-3). */ forma?: TrechoDoTitulo[] })
  | (Base & { tipo: "ignorar"; /** O último bloco ignorado (do primeiro até ele). */ ate: number; /** Os pontos que a pessoa pode escolher: o bloco e o começo do texto dele. */ pontos: Array<{ ate: number; texto: string }> })
  | (Base & { tipo: "abertura"; de: number; ate: number; bloco: BlocoDaAbertura; texto: string })
  | (Base & { tipo: "tirar"; de: number; ate: number; /** O que é ("Propriedades do Notion"). */ rotulo: string; texto: string })
  | (Base & { tipo: "citacoes"; referencias: Referencia[]; daBiblioteca: boolean; ocorrencias: CitacaoEscrita[]; /** O título da lista de referências digitada, que dá lugar à lista do Apud. */ lugarDaLista?: number });

export interface ContextoDoReconhecimento {
  /** O título que o arquivo declara (o <title>, o estilo "Título" do Word, as propriedades do arquivo). */
  titulo?: string;
  /** As obras que vieram com o arquivo (o .bib, o Zotero) e as do trabalho: a citação escrita que só pode ser de uma delas vira citação. */
  obras?: readonly Referencia[];
  /** As obras da biblioteca da pessoa (o trabalho novo começa sem obras): a citação que só pode ser de uma delas também. */
  biblioteca?: readonly ObraDaBiblioteca[];
}

/** Um bloco e a pista que o arquivo dava dele. */
interface Peca {
  bloco: Bloco;
  pista?: PistaDoBloco;
}

// ---------------------------------------------------------------------------
// O texto dos blocos

/** O texto de uma lista de trechos, com um caractere por peça que não é texto (como o editor conta). */
const OBJETO = "￼";
function textoDaLista(trechos: readonly Trecho[]): string {
  // O código na frase (R27d-1) não é procurado: `f(Silva, 2020)` não é uma citação.
  return trechos.map((t) => (!ehTexto(t) ? OBJETO : t.marcas?.includes("codigo") ? OBJETO.repeat(t.texto.length) : t.texto)).join("");
}

/** O texto que se lê de um bloco de uma linha (parágrafo ou título): sem as notas e as citações, e com as fórmulas como se leem. */
function textoLido(b: Bloco): string {
  if (b.tipo !== "paragrafo" && b.tipo !== "titulo") return "";
  return textoSimples(b.trechos).replace(/\s+/g, " ").trim();
}

/** O título do trabalho escrito no texto: o que se lê e, se houver, a aparência. */
function tituloEscrito(b: Bloco): { texto: string; forma?: TrechoDoTitulo[] } {
  const lido = b.tipo === "paragrafo" || b.tipo === "titulo" ? comoTitulo(b.trechos) : { texto: "" };
  const forma = lido.forma && comUmEspaco(lido.forma);
  return { texto: textoLido(b), ...(forma && textoLido(b) === textoSimples(forma) ? { forma } : {}) };
}

const ehParagrafo = (b: Bloco): b is Extract<Bloco, { tipo: "paragrafo" }> => b.tipo === "paragrafo";

/** As listas de trechos de um bloco, na ordem: o texto e, depois de cada lista, as notas de dentro dela. */
function mapearListas(b: Bloco, f: (trechos: Trecho[], k: number) => Trecho[]): Bloco {
  let k = 0;
  const lista = (trechos: Trecho[]): Trecho[] => {
    const fora = f(trechos, k++);
    return fora.map((t) => ("nota" in t ? { nota: { ...t.nota, trechos: f(t.nota.trechos as Trecho[], k++) as typeof t.nota.trechos } } : t));
  };
  const itens = (is: ItemDeLista[]): ItemDeLista[] =>
    is.map((i) => ({
      ...i,
      trechos: lista(i.trechos),
      ...(i.maisParagrafos ? { maisParagrafos: i.maisParagrafos.map(lista) } : {}),
      ...(i.subitens ? { subitens: itens(i.subitens) } : {}),
    }));
  switch (b.tipo) {
    case "paragrafo":
    case "enunciado":
      return { ...b, trechos: lista(b.trechos) };
    case "citacaoLonga":
      return { ...b, paragrafos: b.paragrafos.map(lista) };
    case "lista":
      return { ...b, itens: itens(b.itens) };
    default:
      return b;
  }
}

/** Troca pedaços de uma lista de trechos por outros: `cortes` em ordem, sem se cruzar, nas posições de `textoDaLista`. */
export function trocarNosTrechos(trechos: readonly Trecho[], cortes: ReadonlyArray<{ de: number; ate: number; novo: Trecho }>): Trecho[] {
  // Um caractere (ou uma peça) por unidade, com o trecho de onde veio: o que fica se junta de novo depois.
  const unidades: Array<{ de: number; char?: string; peca?: Trecho }> = [];
  trechos.forEach((t, i) => {
    if (ehTexto(t)) for (const c of t.texto) unidades.push({ de: i, char: c });
    else unidades.push({ de: i, peca: t });
  });
  // As posições contam as unidades de 16 bits do JavaScript (as do `textoDaLista`); o for…of acima anda por letra.
  const pos: number[] = [];
  let p = 0;
  for (const u of unidades) {
    pos.push(p);
    p += u.char ? u.char.length : 1;
  }
  const saida: Trecho[] = [];
  let c = 0;
  for (let i = 0; i < unidades.length; i++) {
    const corte = cortes[c];
    if (corte && pos[i] >= corte.de) {
      saida.push(corte.novo);
      while (i < unidades.length && pos[i] < corte.ate) i++;
      i--;
      c++;
      continue;
    }
    const u = unidades[i];
    if (u.peca) {
      saida.push(u.peca);
      continue;
    }
    const ultimo = saida[saida.length - 1];
    const original = trechos[u.de] as TrechoDeTexto;
    if (ultimo && ehTexto(ultimo) && (ultimo as { _de?: number })._de === u.de) ultimo.texto += u.char;
    else saida.push(Object.assign({ ...original, texto: u.char! }, { _de: u.de }));
  }
  for (; c < cortes.length; c++) saida.push(cortes[c].novo);
  for (const t of saida) delete (t as { _de?: number })._de;
  return saida.filter((t) => !ehTexto(t) || t.texto);
}

// ---------------------------------------------------------------------------
// Como o texto parece

/** Todo o texto com a marca. */
function todoCom(trechos: readonly Trecho[], marca: Marca): boolean {
  const comTexto = trechos.filter((t): t is TrechoDeTexto => ehTexto(t) && t.texto.trim() !== "");
  return comTexto.length > 0 && comTexto.every((t) => t.marcas?.includes(marca));
}

/** Em maiúsculas: ao menos três letras, todas maiúsculas. */
function emMaiusculas(texto: string): boolean {
  const letras = texto.match(/\p{L}/gu) ?? [];
  return letras.length >= 3 && letras.every((l) => l === l.toLocaleUpperCase("pt-BR") && l !== l.toLocaleLowerCase("pt-BR"));
}

/** O tamanho da letra do corpo: o que mais aparece no texto (pelo número de letras). Nulo quando o arquivo não diz. */
function tamanhoDoCorpo(pecas: readonly Peca[]): number | null {
  const conta = new Map<string, number>();
  for (const p of pecas) {
    if (!ehParagrafo(p.bloco)) continue;
    const chave = p.pista?.tamanho ? String(p.pista.tamanho) : "?";
    conta.set(chave, (conta.get(chave) ?? 0) + textoLido(p.bloco).length);
  }
  let melhor: [string, number] | null = null;
  for (const e of conta) if (!melhor || e[1] > melhor[1]) melhor = e;
  return melhor && melhor[0] !== "?" ? Number(melhor[0]) : null;
}

/** A letra maior que a do corpo (sem saber a do corpo, a partir de 14 pontos). */
function letraMaior(p: Peca, corpo: number | null): boolean {
  const t = p.pista?.tamanho;
  if (!t) return false;
  return corpo === null ? t >= 14 : t > corpo + 0.5;
}

const ROTULOS_DE_ILUSTRACAO = String.raw`figura|figure|tabela|table|quadro|gr[aá]fico|chart|graph|imagem|fotografia|foto|mapa|ilustra[cç][aã]o|desenho|esquema|fluxograma|organograma|planta|diagrama|retrato|prancha|lâmina|lamina`;
/** "Tabela 1 – Título", "Figura 2: Título", "Quadro 3. Título", ou só "Tabela 1" (o título vem no parágrafo de baixo, como na APA). */
const LEGENDA = new RegExp(String.raw`^(${ROTULOS_DE_ILUSTRACAO})\s+(\d+(?:[.-]\d+)?)\s*(?:[–—:.|-]\s*)?`, "iu");
/** O mesmo, em cima de um código (R27d-1), que muitos trabalhos também chamam de figura ou de quadro. */
const LEGENDA_DO_CODIGO = new RegExp(String.raw`^(${ROTULOS_DE_ILUSTRACAO}|c[oó]digo(?:[ -]fonte)?|code|listagem|listing|programa|script)\s+(\d+(?:[.-]\d+)?)\s*(?:[–—:.-]\s*)?`, "iu");
/** "Fonte: …", "Fontes: …", "Source: …", "Nota: …" (a nota da tabela vai junto com a fonte, como no .docx). */
const FONTE = /^(?:fontes?|source|sources|notas?|notes?)\s*[:.–—-]\s*/iu;

/** O nome que o Apud dá à espécie pelo rótulo escrito ("Gráfico", "Quadro"); nulo para a figura e a tabela de sempre. */
function especieDoRotulo(rotulo: string): string | undefined {
  const r = paraComparar(rotulo);
  if (r === "figura" || r === "figure" || r === "tabela" || r === "table") return undefined;
  const nomes: Record<string, string> = { grafico: "Gráfico", chart: "Gráfico", graph: "Gráfico", quadro: "Quadro", foto: "Fotografia" };
  return nomes[r] ?? rotulo.charAt(0).toLocaleUpperCase("pt-BR") + rotulo.slice(1).toLocaleLowerCase("pt-BR");
}

/** Tira os primeiros `n` caracteres de uma lista de trechos (o rótulo "Tabela 1 –", o "Fonte:"). */
function semOComeco(trechos: readonly Trecho[], n: number): Trecho[] {
  const saida: Trecho[] = [];
  let falta = n;
  for (const t of trechos) {
    if (falta > 0 && ehTexto(t)) {
      if (t.texto.length <= falta) {
        falta -= t.texto.length;
        continue;
      }
      saida.push({ ...t, texto: t.texto.slice(falta) });
      falta = 0;
    } else if (falta > 0) falta--;
    else saida.push(t);
  }
  return aparar(saida);
}

/** Sem espaços no começo e no fim. */
function aparar(trechos: Trecho[]): Trecho[] {
  const saida = trechos.map((t) => ({ ...t }));
  const primeiro = saida[0];
  if (primeiro && ehTexto(primeiro)) primeiro.texto = primeiro.texto.replace(/^\s+/, "");
  const ultimo = saida[saida.length - 1];
  if (ultimo && ehTexto(ultimo)) ultimo.texto = ultimo.texto.replace(/\s+$/, "");
  return saida.filter((t) => !ehTexto(t) || t.texto);
}

/** Os trechos sem uma marca (o título feito à mão em negrito: o destaque vem do modelo). */
function semAMarca(trechos: readonly Trecho[], marca: Marca): Trecho[] {
  return trechos.map((t) => {
    if (!ehTexto(t) || !t.marcas?.includes(marca)) return t;
    const marcas = t.marcas.filter((m) => m !== marca);
    const { marcas: _, ...resto } = t;
    return marcas.length ? { ...resto, marcas } : resto;
  });
}

/** O espaço que o Word põe no título numerado com tabulação ("1\tIntrodução", que o leitor já deixa como espaço) fica um só. */
const umEspaco = (t: string) => t.replace(/\s+/g, " ").trim();

// ---------------------------------------------------------------------------
// Os nomes das seções

/** A seção que começa o corpo do texto. */
const INTRODUCAO = new Set(["introducao", "introduction", "introduccion", "apresentacao"]);
/** As seções que são de nível 1 em qualquer trabalho. */
const DE_NIVEL_1 = new Set([...INTRODUCAO, "conclusao", "conclusoes", "consideracoes finais", "conclusion", "conclusions", "referencias", "referencias bibliograficas", "references", "bibliografia", "bibliography", "glossario", "apendice", "apendices", "anexo", "anexos", "metodologia", "discussao", "resultados", "resultados e discussao"]);
/** O sumário e as listas que o Apud monta sozinho (a lista de ilustrações e a de tabelas). */
const SUMARIOS = new Set(["sumario", "indice", "contents", "table of contents", "lista de ilustracoes", "lista de figuras", "lista de tabelas", "lista de quadros", "lista de graficos", "list of figures", "list of tables"]);
/** Uma linha de sumário: o texto e, no fim, a página (depois de pontos, de reticências ou de espaço). */
const LINHA_DO_SUMARIO = /^(.*\p{L}.*?)\s*(?:\.{2,}|…+|_{2,}|\s)\s*\.*\s*(\d{1,4}|[ivxlc]{1,6})$/iu;
const AGRADECIMENTOS = new Set(["agradecimentos", "agradecimento", "acknowledgments", "acknowledgements"]);
const COORIENTADOR = /^(?:prof(?:essor|essora)?\.?(?:\(a\))?\s+)?co-?orientador(?:a|\(a\))?\s*:\s*(.+)$/iu;
const ROTULOS_DOS_DADOS: Array<[RegExp, keyof DadosDeFora]> = [
  [/^(?:autor(?:a|es|as)?|alun[oa]s?|discentes?|acad[eê]mic[oa]s?|estudantes?|author|authors)\s*:\s*(.+)$/iu, "autores"],
  [/^(?:prof(?:essor|essora)?\.?(?:\(a\))?\s+)?orientador(?:a|\(a\))?\s*:\s*(.+)$/iu, "orientador"],
  [COORIENTADOR, "coorientadores"],
  [/^(?:t[ií]tulo|title)\s*:\s*(.+)$/iu, "titulo"],
  [/^curso\s*:\s*(.+)$/iu, "curso"],
  [/^(?:institui[cç][aã]o|universidade|faculdade)\s*:\s*(.+)$/iu, "instituicao"],
  [/^disciplina\s*:\s*(.+)$/iu, "disciplina"],
];

// ---------------------------------------------------------------------------
// O reconhecimento

/** O que o reconhecimento junta para a conferência. */
class Conta {
  constructor(
    readonly simples: LinhaDaConferencia[],
    readonly naoVeio: LinhaDaConferencia[],
  ) {}
  avisar(grupo: "simples" | "naoVeio", rotulo: string, o: { detalhe?: string; perto?: string } = {}) {
    const linhas = grupo === "simples" ? this.simples : this.naoVeio;
    let linha = linhas.find((l) => l.rotulo === rotulo);
    if (!linha) linhas.push((linha = { rotulo, ocorrencias: [] }));
    linha.ocorrencias.push({ ...(o.detalhe ? { detalhe: o.detalhe } : {}), ...(o.perto ? { perto: o.perto } : {}) });
  }
  /** Os que o leitor do arquivo contou como "Citação do <programa> sem os dados da obra": cada um cobre uma ocorrência do mesmo texto. */
  private readonly doLeitor = new Map<string, number>();
  contarAsDoLeitor() {
    for (const l of this.simples)
      if (/^Citação do .+ sem os dados da obra \(ficou como texto\)$/.test(l.rotulo))
        for (const o of l.ocorrencias) if (o.detalhe) this.doLeitor.set(o.detalhe, (this.doLeitor.get(o.detalhe) ?? 0) + 1);
  }
  /** Esta citação escrita sem obra já foi contada pelo leitor? Se foi, gasta uma das contadas. */
  jaContadaSemObra(escrito: string): boolean {
    const restam = this.doLeitor.get(escrito) ?? 0;
    if (!restam) return false;
    this.doLeitor.set(escrito, restam - 1);
    return true;
  }
}

export const AVISO_DO_SUMARIO_ESCRITO = "Sumário escrito no arquivo (o programa monta o dele)";
export const AVISO_DA_LISTA_DIGITADA = "Lista de referências digitada (as entradas ficaram como texto: cadastre as obras aos poucos)";
export const AVISO_DA_CITACAO_SEM_OBRA = "Citação escrita sem a obra cadastrada (ficou como texto)";

/**
 * Reconhece no texto trazido o que o arquivo não marcou: faz o que é claro (o sumário escrito sai, o resumo vai
 * para a Abertura, os dados com rótulo vão para o assistente) e devolve as sugestões na conferência.
 * `colar`: o colar só tem o que muda o texto (sem a capa, a Abertura e os dados, que são do trabalho todo).
 */
export function reconhecer(t: TextoTrazido, ctx: ContextoDoReconhecimento = {}, colar = false): TextoTrazido {
  const conta = new Conta(
    t.conferencia.simples.map((l) => ({ ...l, ocorrencias: [...l.ocorrencias] })),
    t.conferencia.naoVeio.map((l) => ({ ...l, ocorrencias: [...l.ocorrencias] })),
  );
  conta.contarAsDoLeitor();
  let pecas: Peca[] = t.blocos.map((bloco, i) => ({ bloco, pista: t.pistas?.[i] }));
  const abertura = [...t.abertura];
  const dados: DadosDeFora = { ...t.dados };
  const reconhecido = { ...t.conferencia.reconhecido };

  pecas = tirarOsSumarios(pecas, conta);
  if (!colar) {
    const r = resumosComRotulo(pecas, abertura, conta);
    pecas = r.pecas;
    if (r.quantos) reconhecido.textosDaAbertura = (reconhecido.textosDaAbertura ?? 0) + r.quantos;
  }

  const corpo = tamanhoDoCorpo(pecas);
  const inicio = colar ? 0 : comecoDoCorpo(pecas, corpo);
  if (!colar) dadosComRotulo(pecas.slice(0, Math.max(inicio, Math.min(pecas.length, 30))), dados);

  const sugestoes: SugestaoDaConferencia[] = [];
  const usados = new Set<number>();
  const perto = (i: number) => comecoDoTexto(textoDeUmBloco(pecas[i].bloco)) || undefined;

  if (!colar) {
    // O título do trabalho repetido no começo do texto.
    const titulo = tituloNoComeco(pecas, inicio, corpo, ctx.titulo ?? dados.titulo);
    if (titulo !== null) {
      usados.add(titulo);
      sugestoes.push({ id: `tituloDoTrabalho:${titulo}`, tipo: "tituloDoTrabalho", bloco: titulo, ...tituloEscrito(pecas[titulo].bloco) });
    }
    // Os agradecimentos com o rótulo, antes do corpo, e (16f-2) a dedicatória e a epígrafe sem título, no alto.
    const agradecimentos = agradecimentosNoComeco(pecas, inicio, usados);
    const primeiroTitulo = pecas.findIndex((p) => p.bloco.tipo === "titulo");
    const dedicatorias = dedicatoriaEEpigrafe(pecas, inicio > 0 ? inicio : Math.max(0, primeiroTitulo), usados);
    const daAbertura = [...agradecimentos, ...dedicatorias];
    sugestoes.push(...daAbertura);
    // As propriedades do Notion, logo abaixo do título da página (16f-2).
    sugestoes.push(...propriedadesDoNotion(pecas, usados));
    // A capa e as primeiras páginas: o ponto sugerido para antes dos textos da Abertura, que têm a sugestão deles.
    if (inicio > 0) {
      const pontos = pecas.slice(0, inicio).map((p, i) => ({ ate: i, texto: comecoDoTexto(textoDeUmBloco(p.bloco), 10) || "(sem texto)" }));
      let ate = inicio - 1;
      while (ate >= 0 && (daAbertura.some((g) => g.tipo === "abertura" && ate >= g.de && ate <= g.ate) || pecas[ate].pista?.propriedades)) ate--;
      if (ate >= 0) sugestoes.unshift({ id: "ignorar", tipo: "ignorar", ate, pontos });
    }
  }

  // A lista de referências digitada: fica como texto, e a conferência conta as entradas.
  const lista = listaDigitada(pecas);
  if (lista) {
    for (let i = lista.titulo; i <= lista.ultima; i++) usados.add(i);
    const n = lista.ultima - lista.titulo;
    conta.avisar("simples", AVISO_DA_LISTA_DIGITADA, { detalhe: n === 1 ? "1 entrada" : `${n} entradas`, perto: perto(lista.titulo) });
  }

  // As legendas e as fontes escritas num parágrafo comum, perto da tabela ou da figura.
  for (const s of legendas(pecas, usados)) sugestoes.push(s);

  // Os títulos feitos à mão (do começo do corpo em diante; a capa não tem títulos).
  for (const s of titulosFeitosAMao(pecas, Math.max(0, inicio), corpo, usados)) sugestoes.push(s);
  // Na lista digitada, o título dela também é sugerido como título.
  if (lista && ehParagrafo(pecas[lista.titulo].bloco) && !sugestoes.some((s) => s.tipo === "titulo" && s.bloco === lista.titulo)) {
    const b = pecas[lista.titulo].bloco;
    sugestoes.push({ id: `titulo:${lista.titulo}`, tipo: "titulo", bloco: lista.titulo, nivel: 1, texto: textoLido(b), perto: perto(lista.titulo + 1) });
  }

  // As citações escritas à mão.
  const citacoes = citacoesEscritas(pecas, ctx, t.referencias, usados, lista, sugestoes, conta);
  sugestoes.push(...citacoes);

  sugestoes.sort((a, b) => ordemDaSugestao(a) - ordemDaSugestao(b));

  const blocos = pecas.map((p) => p.bloco);
  // O resumo e o sumário saíram do texto: os números contam o que ficou.
  reconhecido.titulos = blocos.filter((b) => b.tipo === "titulo").length;
  reconhecido.paragrafos = blocos.filter((b) => b.tipo === "paragrafo").length;
  return {
    ...t,
    blocos,
    abertura,
    ...(Object.keys(dados).length ? { dados } : {}),
    conferencia: { reconhecido, simples: conta.simples, naoVeio: conta.naoVeio, sugestoes },
    pistas: pecas.map((p) => p.pista),
  };
}

/** A ordem na lista: o começo, os blocos na ordem do texto e as citações no fim. */
function ordemDaSugestao(s: SugestaoDaConferencia): number {
  switch (s.tipo) {
    case "ignorar":
      return -3;
    case "tituloDoTrabalho":
      return -2;
    case "abertura":
    case "tirar":
      return -1 + s.de / 1e6;
    case "citacoes":
      return 1e9 + (s.ocorrencias[0]?.bloco ?? 0);
    default:
      return s.bloco;
  }
}

function textoDeUmBloco(b: Bloco): string {
  if (b.tipo === "paragrafo" || b.tipo === "titulo") return textoLido(b);
  if (b.tipo === "citacaoLonga") return b.paragrafos.map(textoSimples).join(" ");
  if (b.tipo === "lista") return b.itens.map((i) => textoSimples(i.trechos)).join(" ");
  if (b.tipo === "tabela") return b.linhas.flat().map(textoSimples).join(" ");
  if (b.tipo === "figura") return "Figura";
  if (b.tipo === "codigo") return "Código";
  if (b.tipo === "algoritmo") return "Algoritmo";
  return "";
}

// --- O que é claro

/** O sumário escrito (e as listas de ilustrações e de tabelas): o título e as linhas com a página saem. */
function tirarOsSumarios(pecas: Peca[], conta: Conta): Peca[] {
  const fora = new Set<number>();
  for (let i = 0; i < pecas.length; i++) {
    const b = pecas[i].bloco;
    if ((b.tipo !== "paragrafo" && b.tipo !== "titulo") || !SUMARIOS.has(paraComparar(textoLido(b)))) continue;
    let j = i + 1;
    while (j < pecas.length && pecas[j].bloco.tipo === "paragrafo" && LINHA_DO_SUMARIO.test(textoLido(pecas[j].bloco))) j++;
    if (j === i + 1) continue;
    for (let k = i; k < j; k++) fora.add(k);
    conta.avisar("naoVeio", AVISO_DO_SUMARIO_ESCRITO, { detalhe: `${textoLido(b)}: ${j - i - 1 === 1 ? "1 linha" : `${j - i - 1} linhas`}` });
    i = j - 1;
  }
  return pecas.filter((_, i) => !fora.has(i));
}

/** "Resumo" (ou "Resumo: o texto…") e os parágrafos até as palavras-chave: o resumo da Abertura, no idioma do rótulo. */
function resumosComRotulo(pecas: Peca[], abertura: BlocoDaAbertura[], conta: Conta): { pecas: Peca[]; quantos: number } {
  const fora = new Set<number>();
  let quantos = 0;
  for (let i = 0; i < pecas.length; i++) {
    const b = pecas[i].bloco;
    if (b.tipo !== "paragrafo" && b.tipo !== "titulo") continue;
    const texto = textoLido(b);
    const soRotulo = RESUMOS[paraComparar(texto)];
    const comTexto = /^(resumo|abstract|resumen|r[eé]sum[eé]|riassunto|zusammenfassung)\s*[:.–—-]\s*(?=\S)/iu.exec(texto);
    const idioma = soRotulo ?? (comTexto && b.tipo === "paragrafo" ? RESUMOS[paraComparar(comTexto[1])] : undefined);
    if (!idioma || abertura.some((a) => a.tipo === "resumo" && a.idioma === idioma)) continue;
    // Os parágrafos até as palavras-chave (no máximo 15): sem elas, não é claro onde o resumo acaba, e ele fica no texto.
    const textos: Trecho[][] = soRotulo ? [] : [semOComeco(b.trechos, comTexto![0].length)];
    let palavras: string[] | null = null;
    let j = i + 1;
    for (; j < pecas.length && j <= i + 15; j++) {
      const p = pecas[j].bloco;
      if (p.tipo !== "paragrafo") break;
      const m = PALAVRAS_CHAVE.exec(textoLido(p));
      if (m) {
        palavras = textoLido(p)
          .slice(m[0].length)
          .replace(/\.$/, "")
          .split(/\s*[;,]\s*/)
          .map((k) => k.trim())
          .filter(Boolean);
        break;
      }
      textos.push(p.trechos);
    }
    if (!palavras || !textos.length) continue;
    const trechos = textos
      .map((p) => textoComFormulas(p, (escrita) => conta.avisar("simples", "Citação num texto da Abertura (ficou como texto)", { detalhe: escrita })))
      .flatMap((p, k) => (k ? [{ texto: " " }, ...p] : p));
    abertura.push({ tipo: "resumo", idioma, trechos: aparar(trechos) as TrechoDoResumo[], palavrasChave: palavras });
    for (let k = i; k <= j; k++) fora.add(k);
    quantos++;
    i = j;
  }
  return { pecas: pecas.filter((_, i) => !fora.has(i)), quantos };
}

/** Onde começa o corpo: a introdução, o título numerado "1" ou, sem eles, o primeiro título de verdade. Zero: não há começo a ignorar. */
function comecoDoCorpo(pecas: readonly Peca[], corpo: number | null): number {
  for (let i = 0; i < pecas.length; i++) {
    const b = pecas[i].bloco;
    if (b.tipo !== "paragrafo" && b.tipo !== "titulo") continue;
    const texto = textoLido(b);
    const n = numeroEscritoNoTitulo(texto);
    const nome = paraComparar(n ? n.resto : texto);
    if (INTRODUCAO.has(nome) && (b.tipo === "titulo" || pareceTitulo(pecas[i], corpo))) return i;
    if (n && /^1\.?$/.test(n.numero) && (b.tipo === "titulo" || pareceTitulo(pecas[i], corpo))) return i;
  }
  const primeiro = pecas.findIndex((p) => p.bloco.tipo === "titulo");
  return primeiro > 1 ? primeiro : 0;
}

/** Os dados com o rótulo ("Autora: …", "Orientador: …"): preenchem o assistente, se o arquivo não disse antes. O bloco fica (é da capa). */
function dadosComRotulo(pecas: readonly Peca[], dados: DadosDeFora) {
  const jaTinhaCoorientador = !!dados.coorientadores?.length;
  const coorientadores: string[] = [];
  for (const p of pecas) {
    if (!ehParagrafo(p.bloco)) continue;
    // O orientador e os coorientadores saem do Apud num parágrafo só, um por linha (R27o-4).
    const linhas = textoSimples(p.bloco.trechos).split("\n").map(umEspaco);
    for (const texto of linhas.some((l) => COORIENTADOR.test(l)) ? linhas : [textoLido(p.bloco)]) {
      for (const [re, campo] of ROTULOS_DOS_DADOS) {
        const m = re.exec(texto);
        if (!m) continue;
        const valor = umEspaco(m[1]).replace(/[.;]$/, "");
        if (campo === "autores") {
          if (!dados.autores?.length) dados.autores = valor.split(/\s*;\s*|\s+e\s+/u).map((a) => a.trim()).filter(Boolean);
        } else if (campo === "coorientadores") {
          if (!jaTinhaCoorientador) coorientadores.push(valor);
        } else if (!dados[campo]) (dados as Record<string, unknown>)[campo] = valor;
        break;
      }
    }
  }
  // A mesma pessoa na folha de rosto e em outra folha conta uma vez.
  if (coorientadores.length) dados.coorientadores = [...new Set(coorientadores)];
}

// --- As sugestões

/** O título do trabalho no começo: o bloco igual ao título que o arquivo declara ou, sem ele, o de letra maior (um só). */
function tituloNoComeco(pecas: readonly Peca[], inicio: number, corpo: number | null, titulo?: string): number | null {
  const ate = inicio > 0 ? inicio : Math.min(pecas.length, 3);
  const alvo = titulo ? paraComparar(titulo) : "";
  if (alvo) {
    for (let i = 0; i < ate; i++) {
      const b = pecas[i].bloco;
      if ((b.tipo === "paragrafo" || b.tipo === "titulo") && paraComparar(textoLido(b)) === alvo) return i;
    }
  }
  if (inicio <= 0) return null;
  let maior: number | null = null;
  let empate = false;
  for (let i = 0; i < inicio; i++) {
    const p = pecas[i];
    if (!ehParagrafo(p.bloco) || !letraMaior(p, corpo) || ROTULOS_DOS_DADOS.some(([re]) => re.test(textoLido(p.bloco)))) continue;
    const t = p.pista!.tamanho!;
    const atual = maior === null ? 0 : pecas[maior].pista!.tamanho!;
    if (maior === null || t > atual + 0.1) {
      maior = i;
      empate = false;
    } else if (Math.abs(t - atual) <= 0.1) empate = true;
  }
  return maior !== null && !empate ? maior : null;
}

/** "AGRADECIMENTOS" no começo e os parágrafos até o próximo rótulo (ou o corpo): os agradecimentos da Abertura. */
function agradecimentosNoComeco(pecas: readonly Peca[], inicio: number, usados: Set<number>): SugestaoDaConferencia[] {
  for (let i = 0; i < inicio; i++) {
    const b = pecas[i].bloco;
    if ((b.tipo !== "paragrafo" && b.tipo !== "titulo") || !AGRADECIMENTOS.has(paraComparar(textoLido(b)))) continue;
    const paragrafos: TrechoDeTexto[][] = [];
    let j = i + 1;
    for (; j < inicio; j++) {
      const p = pecas[j].bloco;
      if (!ehParagrafo(p) || ehRotulo(p)) break;
      paragrafos.push(aparar(soOTexto(p.trechos)) as TrechoDeTexto[]);
    }
    if (!paragrafos.length) return [];
    for (let k = i; k < j; k++) usados.add(k);
    return [{ id: `abertura:${i}`, tipo: "abertura", de: i, ate: j - 1, bloco: { tipo: "agradecimentos", paragrafos }, texto: comecoDoTexto(textoLido(pecas[i + 1].bloco)) }];
  }
  return [];
}

/** W42: o tamanho a partir do qual um parágrafo é do texto (a natureza da folha de rosto, a mais comprida das linhas do alto, tem uns 200). */
const PARAGRAFO_DO_CORPO = 300;

/**
 * A dedicatória e a epígrafe sem título no alto do texto (16f-2): a citação longa antes do corpo. A que termina
 * com a autoria numa linha com travessão ("— Clarice Lispector", como o Markdown do Apud escreve) é a epígrafe;
 * a primeira sem autoria é a dedicatória, e a segunda, a epígrafe sem autoria.
 */
function dedicatoriaEEpigrafe(pecas: readonly Peca[], ate: number, usados: Set<number>): SugestaoDaConferencia[] {
  const saida: SugestaoDaConferencia[] = [];
  const tem = (tipo: string) => saida.some((s) => s.tipo === "abertura" && s.bloco.tipo === tipo);
  for (let i = 0; i < ate && i < pecas.length; i++) {
    const b = pecas[i].bloco;
    // W42: um parágrafo do texto (comprido, que não é dos agradecimentos) já é o corpo: a citação longa depois dele é do
    // texto, e não da Abertura (a introdução sem título da APA, com citações longas antes do primeiro título). As linhas da
    // capa e da folha de rosto são curtas e não param a busca.
    if (b.tipo === "paragrafo" && !usados.has(i) && textoDeUmBloco(b).trim().length >= PARAGRAFO_DO_CORPO) break;
    if (b.tipo !== "citacaoLonga" || usados.has(i)) continue;
    let paragrafos = b.paragrafos.map((p) => aparar(soOTexto(p)) as TrechoDeTexto[]).filter((p) => p.some((t) => t.texto.trim()));
    if (!paragrafos.length || textoDeUmBloco(b).length > 1200) continue;
    // A autoria é a linha sem as notas dela: a nota ("Em A hora da estrela, p. 3.") vai para o fim da epígrafe.
    const daUltima = [...b.paragrafos].reverse().find((p) => soOTexto(p).some((t) => t.texto.trim()))!;
    const autoria = /^[—–-]\s*(\S.*)$/u.exec(soOTexto(daUltima.filter((t) => !("nota" in t))).map((t) => t.texto).join("").trim())?.[1].trim();
    if (autoria) {
      const notas = soOTexto(daUltima.filter((t) => "nota" in t));
      paragrafos = paragrafos.slice(0, -1);
      if (notas.length && paragrafos.length) paragrafos.push([...paragrafos.pop()!, { texto: " " }, ...notas]);
    }
    const tipo = autoria || tem("dedicatoria") ? "epigrafe" : "dedicatoria";
    if (tem(tipo) || !paragrafos.length) continue;
    usados.add(i);
    const bloco: BlocoDaAbertura = tipo === "epigrafe" ? { tipo, paragrafos, autoria: autoria ?? "" } : { tipo, paragrafos };
    saida.push({ id: `abertura:${i}`, tipo: "abertura", de: i, ate: i, bloco, texto: comecoDoTexto(paragrafos.map((p) => p.map((t) => t.texto).join("")).join(" ")) });
    if (tem("dedicatoria") && tem("epigrafe")) break;
  }
  return saida;
}

/** As propriedades do Notion (as linhas que o leitor do Markdown marcou): uma sugestão de tirá-las do texto (16f-2). */
function propriedadesDoNotion(pecas: readonly Peca[], usados: Set<number>): SugestaoDaConferencia[] {
  const de = pecas.findIndex((p) => p.pista?.propriedades);
  if (de < 0) return [];
  let ate = de;
  while (pecas[ate + 1]?.pista?.propriedades) ate++;
  for (let i = de; i <= ate; i++) usados.add(i);
  const linhas = pecas.slice(de, ate + 1).map((p) => textoLido(p.bloco));
  return [{ id: `tirar:${de}`, tipo: "tirar", de, ate, rotulo: "Propriedades do Notion", texto: comecoDoTexto(linhas.join("; "), 14) }];
}

/** Um rótulo da capa ou da Abertura: curto, todo em maiúsculas ou todo em negrito. */
function ehRotulo(b: Extract<Bloco, { tipo: "paragrafo" }>): boolean {
  const texto = textoLido(b);
  return texto.length <= 60 && !/[.:;,]$/.test(texto) && (emMaiusculas(texto) || todoCom(b.trechos, "negrito"));
}

/** A lista de referências digitada: o título dela e as entradas (os parágrafos até o próximo título). */
function listaDigitada(pecas: readonly Peca[]): { titulo: number; ultima: number } | null {
  for (let i = pecas.length - 1; i >= 0; i--) {
    const b = pecas[i].bloco;
    if (b.tipo !== "paragrafo" && b.tipo !== "titulo") continue;
    const n = numeroEscritoNoTitulo(textoLido(b));
    if (!TITULOS_DAS_REFERENCIAS.has(paraComparar(n ? n.resto : textoLido(b))) && paraComparar(textoLido(b)) !== "obras consultadas") continue;
    let j = i + 1;
    while (j < pecas.length) {
      const p = pecas[j].bloco;
      if (!ehParagrafo(p)) break;
      const texto = textoLido(p);
      // O próximo título feito à mão (o apêndice, o anexo) fecha a lista.
      if (texto.length <= 60 && ehRotulo(p) && !/\d{4}/.test(texto)) break;
      j++;
    }
    return j > i + 1 ? { titulo: i, ultima: j - 1 } : null;
  }
  return null;
}

/** As legendas e as fontes escritas num parágrafo comum: a legenda antes da tabela (ou depois da figura), a fonte depois. */
function legendas(pecas: readonly Peca[], usados: Set<number>): SugestaoDaConferencia[] {
  const saida: SugestaoDaConferencia[] = [];
  const paragrafo = (i: number) => {
    const b = pecas[i]?.bloco;
    return b && ehParagrafo(b) && !usados.has(i) ? b : null;
  };
  /** O rótulo no parágrafo `i`: o comprimento do rótulo, o nome da espécie e se o título vem junto. */
  const rotulo = (i: number, doQue = LEGENDA) => {
    const b = paragrafo(i);
    if (!b) return null;
    const texto = textoDaLista(b.trechos).replace(/^\s+/, "");
    const m = doQue.exec(texto);
    if (!m) return null;
    const espacos = textoDaLista(b.trechos).length - texto.length;
    const resto = texto.slice(m[0].length).trim();
    return { corte: m[0].length + espacos, especie: m[1], soRotulo: !resto, b };
  };
  pecas.forEach((p, alvo) => {
    const b = p.bloco;
    // O algoritmo só vem do .docx do programa, com o título e a fonte já no lugar.
    if (!ehIlustracao(b) || b.tipo === "algoritmo") return;
    const ilustracao = b.tipo;
    const LEGENDA_DELE = ilustracao === "codigo" ? LEGENDA_DO_CODIGO : LEGENDA;
    // A legenda: em cima (a ABNT e a APA) ou embaixo (o padrão do Word para a figura).
    if (!textoDaLista(b.titulo).trim()) {
      const achar = (): { i: number; outro?: number } | null => {
        const acima = rotulo(alvo - 1, LEGENDA_DELE);
        if (acima && !acima.soRotulo) return { i: alvo - 1 };
        const doisAcima = rotulo(alvo - 2, LEGENDA_DELE);
        if (doisAcima?.soRotulo && paragrafo(alvo - 1) && !LEGENDA_DELE.test(textoLido(paragrafo(alvo - 1)!))) return { i: alvo - 2, outro: alvo - 1 };
        const abaixo = rotulo(alvo + 1, LEGENDA_DELE);
        if (abaixo && !abaixo.soRotulo) return { i: alvo + 1 };
        if (abaixo?.soRotulo && paragrafo(alvo + 2) && !FONTE.test(textoLido(paragrafo(alvo + 2)!))) return { i: alvo + 1, outro: alvo + 2 };
        // R0d-3 (12): o rótulo sozinho, sem título (o que o Apud escreve na tabela sem título: "Tabela 1"). Em cima
        // vale sempre; embaixo, só se o parágrafo seguinte não for a ilustração a que ele pertence.
        if (acima?.soRotulo) return { i: alvo - 1 };
        if (abaixo?.soRotulo && !["tabela", "figura", "codigo"].includes(pecas[alvo + 2]?.bloco.tipo ?? "")) return { i: alvo + 1 };
        return null;
      };
      const achada = achar();
      if (achada) {
        const r = rotulo(achada.i, LEGENDA_DELE)!;
        const titulo = achada.outro !== undefined ? paragrafo(achada.outro)!.trechos : semOComeco(r.b.trechos, r.corte);
        usados.add(achada.i);
        if (achada.outro !== undefined) usados.add(achada.outro);
        const especie = ilustracao === "codigo" ? undefined : ilustracao === "figura" ? especieDoRotulo(r.especie) : paraComparar(r.especie) === "quadro" ? "quadro" : undefined;
        saida.push({
          id: `legenda:${achada.i}`,
          tipo: "legenda",
          bloco: achada.i,
          ...(achada.outro !== undefined ? { outro: achada.outro } : {}),
          alvo,
          parte: "titulo",
          ilustracao,
          texto: textoSimples(titulo).trim(),
          ...(especie ? { especie } : {}),
        });
      }
    }
    // A fonte: logo depois (ou depois da legenda que ficou embaixo).
    if (!textoDaLista(b.fonte).trim()) {
      let i = alvo + 1;
      while (usados.has(i) && saida.some((s) => s.tipo === "legenda" && s.alvo === alvo && (s.bloco === i || s.outro === i))) i++;
      const f = paragrafo(i);
      const m = f ? FONTE.exec(textoDaLista(f.trechos).trimStart()) : null;
      if (f && m) {
        usados.add(i);
        const espacos = textoDaLista(f.trechos).length - textoDaLista(f.trechos).trimStart().length;
        const fonte = /^not/i.test(m[0]) ? f.trechos : semOComeco(f.trechos, m[0].length + espacos);
        saida.push({ id: `fonte:${i}`, tipo: "legenda", bloco: i, alvo, parte: "fonte", ilustracao, texto: textoSimples(fonte).trim() });
      }
    }
  });
  return saida;
}

/** O parágrafo tem o jeito de um título feito à mão? O motivo e a aparência (para o nível). */
function pareceTitulo(p: Peca, corpo: number | null): { numero?: string; chave: string; forca: number } | null {
  const b = p.bloco;
  // O parágrafo de um teorema não é um título (R27c).
  if (!ehParagrafo(b) || b.noEnunciado) return null;
  if (b.trechos.some((t) => "citacao" in t)) return null;
  const texto = textoLido(b);
  if (!texto || texto.length > 120 || texto.split(" ").length > 14) return null;
  if (/[.:;,]$/.test(texto)) return null;
  if (!/^[\p{Lu}\d]/u.test(texto)) return null;
  if (LEGENDA.test(texto) || FONTE.test(texto) || PALAVRAS_CHAVE.test(texto) || ROTULOS_DOS_DADOS.some(([re]) => re.test(texto))) return null;
  const n = numeroEscritoNoTitulo(texto);
  if (n && !/^\p{L}/u.test(n.resto)) return null;
  const negrito = todoCom(b.trechos, "negrito");
  const italico = todoCom(b.trechos, "italico");
  const caixa = emMaiusculas(n ? n.resto : texto);
  const maior = letraMaior(p, corpo);
  const fundo = n ? n.numero.replace(/\.$/, "").split(".").length : 0;
  if (!(negrito || caixa || maior || (n && (italico || fundo >= 2)))) return null;
  const tamanho = maior ? p.pista!.tamanho! : 0;
  const forca = tamanho * 10 + (caixa && negrito ? 4 : caixa ? 3 : negrito ? 2 : italico ? 1 : 0);
  return { ...(n ? { numero: n.numero } : {}), chave: `${tamanho}|${caixa}|${negrito}|${italico}`, forca };
}

/** Os títulos feitos à mão, com o nível: pelo número escrito ("2.1" é nível 2) ou pela aparência (a mais forte é o nível 1). */
function titulosFeitosAMao(pecas: readonly Peca[], inicio: number, corpo: number | null, usados: Set<number>): SugestaoDaConferencia[] {
  const achados: Array<{ i: number; jeito: NonNullable<ReturnType<typeof pareceTitulo>> }> = [];
  for (let i = inicio; i < pecas.length; i++) {
    if (usados.has(i)) continue;
    const jeito = pareceTitulo(pecas[i], corpo);
    // O parágrafo seguido de outro parecido, sem texto entre eles, é um título de verdade só se for numerado (as linhas de uma capa ou de um endereço não).
    if (jeito) achados.push({ i, jeito });
  }
  // O nível de cada aparência, pelos títulos numerados.
  const nivelDaChave = new Map<string, number>();
  for (const a of achados) {
    if (!a.jeito.numero) continue;
    const nivel = a.jeito.numero.replace(/\.$/, "").split(".").length;
    if (!nivelDaChave.has(a.jeito.chave)) nivelDaChave.set(a.jeito.chave, nivel);
  }
  const forcas = [...new Map(achados.map((a) => [a.jeito.chave, a.jeito.forca])).entries()];
  const nivelPelaAparencia = (chave: string, forca: number): number => {
    const ja = nivelDaChave.get(chave);
    if (ja) return ja;
    if (nivelDaChave.size) {
      const acima = forcas.filter(([k, f]) => nivelDaChave.has(k) && f > forca).map(([k]) => nivelDaChave.get(k)!);
      return acima.length ? Math.max(...acima) + 1 : 1;
    }
    return 1 + new Set(forcas.filter(([, f]) => f > forca).map(([, f]) => f)).size;
  };
  return achados.map(({ i, jeito }): SugestaoDaConferencia => {
    const texto = textoLido(pecas[i].bloco);
    const n = numeroEscritoNoTitulo(texto);
    let nivel = jeito.numero ? jeito.numero.replace(/\.$/, "").split(".").length : DE_NIVEL_1.has(paraComparar(texto)) ? 1 : nivelPelaAparencia(jeito.chave, jeito.forca);
    if (n && DE_NIVEL_1.has(paraComparar(n.resto)) && nivel > 1) nivel = jeito.numero ? nivel : 1;
    usados.add(i);
    return { id: `titulo:${i}`, tipo: "titulo", bloco: i, nivel: Math.min(5, Math.max(1, nivel)) as NivelDeTitulo, texto, perto: comecoDoTexto(textoDeUmBloco(pecas[i + 1]?.bloco ?? pecas[i].bloco)) || undefined };
  });
}

/** Uma citação escrita que parece citação ("(Autor, 2019)", "Autor (2019)"), para dizer quais não acharam a obra. */
const PARECE_CITACAO = [
  /\((?:[^()]*?;\s*)?\p{Lu}[\p{L}'’-]+(?:[^()]{0,80}?),?\s+(?:\d{4}[a-z]?|s\.\s?d\.)(?:\s*,[^()]{0,40})?\)/gu,
  /\b\p{Lu}[\p{L}'’-]+(?:\s+(?:e|and|&)\s+\p{Lu}[\p{L}'’-]+)?(?:\s+et\s+al\.)?\s+\((?:\d{4}[a-z]?|s\.\s?d\.)(?:\s*,[^()]{0,40})?\)/gu,
];

/** As citações escritas: uma sugestão por obra (ou por grupo de obras citadas juntas). As que não acham a obra vão para a conferência. */
function citacoesEscritas(
  pecas: readonly Peca[],
  ctx: ContextoDoReconhecimento,
  jaNoTrabalho: readonly Referencia[],
  usados: ReadonlySet<number>,
  lista: { titulo: number; ultima: number } | null,
  sugestoes: readonly SugestaoDaConferencia[],
  conta: Conta,
): SugestaoDaConferencia[] {
  const doArquivo = [...jaNoTrabalho, ...(ctx.obras ?? []).filter((o) => !jaNoTrabalho.some((r) => r.id === o.id))];
  const primeiro = doArquivo.length ? criarReconhecedor(doArquivo) : null;
  // As da biblioteca: cópias para o trabalho (com a ligação), com códigos que não se repetem com as do arquivo.
  const daBiblioteca: Referencia[] = [];
  for (const o of ctx.biblioteca ?? []) daBiblioteca.push(trazerParaOTrabalho(o, [...doArquivo, ...daBiblioteca], novoIdDeReferencia).obra);
  const segundo = daBiblioteca.length ? criarReconhecedor(daBiblioteca) : null;
  const porId = new Map([...doArquivo, ...daBiblioteca].map((r) => [r.id, r]));
  const grupos = new Map<string, Extract<SugestaoDaConferencia, { tipo: "citacoes" }>>();
  const titulos = new Set(sugestoes.filter((s) => s.tipo === "titulo").map((s) => (s as { bloco: number }).bloco));
  const lugarDaLista = lista ? lista.titulo : undefined;

  pecas.forEach((p, bloco) => {
    // Nem nos títulos, nem nas legendas, nem na lista de referências digitada.
    if (titulos.has(bloco) || usados.has(bloco)) return;
    mapearListas(p.bloco, (trechos, k) => {
      const texto = textoDaLista(trechos);
      const achadas: Array<CitacaoReconhecida & { daBiblioteca: boolean }> = [];
      const ocupado = (de: number, ate: number) => achadas.some((a) => de < a.ate && ate > a.de);
      for (const a of primeiro?.(texto) ?? []) if (!texto.slice(a.de, a.ate).includes(OBJETO)) achadas.push({ ...a, daBiblioteca: false });
      for (const a of segundo?.(texto) ?? []) if (!ocupado(a.de, a.ate) && !texto.slice(a.de, a.ate).includes(OBJETO)) achadas.push({ ...a, daBiblioteca: true });
      for (const a of achadas) {
        const ids = idsDaCitacao(a.citacao);
        const chave = ids.join("+");
        let g = grupos.get(chave);
        if (!g) {
          g = { id: `citacoes:${chave}`, tipo: "citacoes", referencias: ids.map((id) => porId.get(id)!).filter(Boolean), daBiblioteca: a.daBiblioteca, ocorrencias: [], ...(lugarDaLista !== undefined ? { lugarDaLista } : {}) };
          grupos.set(chave, g);
        }
        g.ocorrencias.push({ bloco, lista: k, de: a.de, ate: a.ate, citacao: a.citacao, escrito: texto.slice(a.de, a.ate) });
      }
      // O que parece citação e não achou a obra fica como texto, e a conferência diz (na ordem do texto).
      const semObra: Array<{ de: number; escrito: string }> = [];
      for (const re of PARECE_CITACAO)
        for (const m of texto.matchAll(re)) {
          const de = m.index!;
          const ate = de + m[0].length;
          if (ocupado(de, ate) || m[0].includes(OBJETO)) continue;
          semObra.push({ de, escrito: m[0] });
          achadas.push({ de, ate, citacao: { tipo: "sem-referencia", texto: m[0] }, daBiblioteca: false });
        }
      const perto = comecoDoTexto(texto.split(OBJETO).join("…"));
      // A citação que o leitor do arquivo já contou ("Citação do Zotero sem os dados da obra") não se conta de novo (R2d-2, M-6).
      for (const c of semObra.sort((x, y) => x.de - y.de)) if (!conta.jaContadaSemObra(c.escrito)) conta.avisar("simples", AVISO_DA_CITACAO_SEM_OBRA, { detalhe: c.escrito, perto });
      return trechos;
    });
  });
  for (const g of grupos.values()) g.ocorrencias.sort((a, b) => a.bloco - b.bloco || a.lista - b.lista || a.de - b.de);
  return [...grupos.values()];
}

function idsDaCitacao(c: Citacao): string[] {
  switch (c.tipo) {
    case "parenteses":
      return c.obras.map((o) => o.referencia);
    case "narrativa":
    case "apud":
      return [c.obra.referencia];
    default:
      return [];
  }
}

// ---------------------------------------------------------------------------
// Aplicar as sugestões que a pessoa confirmou

/**
 * O texto trazido com as sugestões confirmadas: os títulos, as legendas, o título do trabalho, o começo ignorado,
 * a Abertura e as citações. Sem nenhuma, o texto fica como veio. A conferência continua a do texto lido.
 * `colar` (16f-2): o trecho colado não ganha a lista de referências do Apud (ela é do trabalho todo, que já tem a dele).
 */
export function aplicarSugestoes(t: TextoTrazido, escolhidas: readonly SugestaoDaConferencia[], colar = false): TextoTrazido {
  if (!escolhidas.length) return t;
  const fora = new Set<number>();
  const titulos = new Map<number, NivelDeTitulo>();
  const legendasDe = new Map<number, Array<Extract<SugestaoDaConferencia, { tipo: "legenda" }>>>();
  const cortes = new Map<string, Array<{ de: number; ate: number; novo: Trecho }>>();
  const abertura = [...t.abertura];
  const dados: DadosDeFora = { ...t.dados };
  const referencias = [...t.referencias];
  let lugarDaLista: number | undefined;
  let comCitacao = false;

  for (const s of escolhidas) {
    switch (s.tipo) {
      case "ignorar":
        for (let i = 0; i <= s.ate; i++) fora.add(i);
        break;
      case "tituloDoTrabalho": {
        fora.add(s.bloco);
        const [titulo, subtitulo] = partirOTitulo(s.forma ?? [{ texto: s.texto }]);
        for (const c of ["subtitulo", "formaDoTitulo", "formaDoSubtitulo"] as const) delete dados[c];
        Object.assign(dados, comOTitulo(comOTitulo({}, "titulo", titulo), "subtitulo", subtitulo ?? []));
        break;
      }
      case "abertura":
        for (let i = s.de; i <= s.ate; i++) fora.add(i);
        if (!abertura.some((a) => a.tipo === s.bloco.tipo)) abertura.push(s.bloco);
        break;
      case "tirar":
        for (let i = s.de; i <= s.ate; i++) fora.add(i);
        break;
      case "titulo":
        titulos.set(s.bloco, s.nivel);
        break;
      case "legenda":
        fora.add(s.bloco);
        if (s.outro !== undefined) fora.add(s.outro);
        legendasDe.set(s.alvo, [...(legendasDe.get(s.alvo) ?? []), s]);
        break;
      case "citacoes":
        for (const r of s.referencias) if (!referencias.some((x) => x.id === r.id)) referencias.push(r);
        for (const o of s.ocorrencias) {
          const chave = `${o.bloco}:${o.lista}`;
          cortes.set(chave, [...(cortes.get(chave) ?? []), { de: o.de, ate: o.ate, novo: { citacao: o.citacao } }]);
        }
        comCitacao = true;
        lugarDaLista ??= s.lugarDaLista;
        break;
    }
  }

  const blocos: Bloco[] = [];
  t.blocos.forEach((original, i) => {
    if (fora.has(i)) return;
    let b = original;
    // As citações escritas viram citações do Apud.
    if ([...cortes.keys()].some((k) => k.startsWith(`${i}:`)))
      b = mapearListas(b, (trechos, k) => {
        const daLista = (cortes.get(`${i}:${k}`) ?? []).sort((x, y) => x.de - y.de);
        return daLista.length ? trocarNosTrechos(trechos, daLista) : trechos;
      });
    // O título feito à mão: sem o negrito (o destaque vem do modelo), e sem o itálico e o sublinhado quando todo o título era.
    const nivel = titulos.get(i);
    if (nivel && b.tipo === "paragrafo") {
      let trechos = semAMarca(b.trechos, "negrito");
      for (const marca of ["italico", "sublinhado"] as const) if (todoCom(trechos, marca)) trechos = semAMarca(trechos, marca);
      b = { tipo: "titulo", nivel, trechos: aparar(trechos.map((x) => (ehTexto(x) ? { ...x, texto: x.texto.replace(/\s+/g, " ") } : x))) };
    }
    // A legenda e a fonte.
    for (const l of legendasDe.get(i) ?? []) {
      if (!ehIlustracao(b)) break;
      const doParagrafo = l.outro !== undefined ? (t.blocos[l.outro] as Extract<Bloco, { tipo: "paragrafo" }>).trechos : trechosDaLegenda(t.blocos[l.bloco], l.parte, l.ilustracao);
      const trechos = aparar(semAMarca(doParagrafo, "negrito"));
      if (l.parte === "titulo") {
        b = { ...b, titulo: trechos };
        if (l.especie && b.tipo === "figura") b = { ...b, especie: l.especie };
        if (l.especie === "quadro" && b.tipo === "tabela") b = { ...b, especie: "quadro" };
      } else b = { ...b, fonte: trechos };
    }
    // A lista de referências digitada dá lugar à lista do Apud quando o texto passa a ter citações.
    if (!colar && comCitacao && lugarDaLista === i && !t.blocos.some((x) => x.tipo === "referencias")) {
      blocos.push({ tipo: "referencias" });
      return;
    }
    blocos.push(b);
  });
  if (!colar && comCitacao && !blocos.some((b) => b.tipo === "referencias")) blocos.push({ tipo: "referencias" });

  return { ...t, blocos: comOsEnunciadosCertos(blocos), abertura, referencias, ...(Object.keys(dados).length ? { dados } : {}), pistas: undefined };
}

/** Os trechos da legenda ou da fonte, sem o rótulo ("Tabela 1 –", "Fonte:"). */
function trechosDaLegenda(b: Bloco, parte: "titulo" | "fonte", de: "tabela" | "figura" | "codigo"): Trecho[] {
  if (!ehParagrafo(b)) return [];
  const texto = textoDaLista(b.trechos);
  const espacos = texto.length - texto.trimStart().length;
  const m = (parte === "titulo" ? (de === "codigo" ? LEGENDA_DO_CODIGO : LEGENDA) : FONTE).exec(texto.trimStart());
  if (!m || (parte === "fonte" && /^not/i.test(m[0]))) return b.trechos;
  return semOComeco(b.trechos, m[0].length + espacos);
}

/** "TÍTULO: SUBTÍTULO" vira o título e o subtítulo (a ABNT separa os dois por dois-pontos). */
function partirOTitulo(trechos: TrechoDoTitulo[]): [TrechoDoTitulo[], TrechoDoTitulo[]?] {
  const k = trechos.findIndex((t) => ehTexto(t) && t.texto.includes(":"));
  const onde = trechos[k];
  if (!onde || !ehTexto(onde)) return [trechos];
  const i = onde.texto.indexOf(":");
  const titulo = semEspacosNasPontas([...trechos.slice(0, k), { ...onde, texto: onde.texto.slice(0, i) }]);
  const subtitulo = semEspacosNasPontas([{ ...onde, texto: onde.texto.slice(i + 1) }, ...trechos.slice(k + 1)]);
  return titulo.length && subtitulo.length ? [titulo, subtitulo] : [trechos];
}
