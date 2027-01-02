// Figuras e tabelas dentro do editor: como entram no texto, como se muda o que
// elas têm de próprio (espécie, largura, "elaborado pelo autor") e como a
// colagem do Excel preenche a grade. Funções puras sobre o estado do editor
// (ProseMirror), para poderem ser testadas sem navegador.

import { Selection, TextSelection, type EditorState, type Transaction } from "@tiptap/pm/state";
import type { Node as NoPM } from "@tiptap/pm/model";
import type { JSONContent } from "@tiptap/core";
import { NO_DA_FIGURA, NO_DA_TABELA, NO_DO_ALGORITMO, NO_DO_CODIGO, NOS_DAS_ILUSTRACOES, editorDosBlocos, gradeParaJson, linhasDoJson } from "../documento/tiptap";
import { colarNaGradeGuardada, colunaDaCelula, gradeDoEditor, mapaDaGrade } from "../documento/tabela";
import type { AlinhamentoNaCelula, Bloco, JuncaoDeCelulas } from "../documento/modelo";
import { novoIdDeIlustracao } from "./partes";

// ---------------------------------------------------------------------------
// Inserir um bloco novo

/** Uma tabela nova: linhas × colunas, com a primeira linha de cabeçalho. Com "quadro", o Quadro feito como tabela (3l-2). */
export function tabelaNova(linhas = 3, colunas = 3, especie?: "quadro"): Bloco {
  return {
    tipo: "tabela",
    ...(especie ? { especie } : {}),
    // Etapa 3g: cada figura e tabela nova já nasce com o identificador da referência cruzada.
    id: novoIdDeIlustracao(),
    linhas: Array.from({ length: Math.max(2, linhas) }, () => Array.from({ length: Math.max(1, colunas) }, () => [])),
    cabecalho: 1,
    titulo: [],
    fonte: [],
  };
}

// ---------------------------------------------------------------------------
// O cronograma (3n-4a, ideia 26): um Quadro pronto

/** Uma etapa do cronograma: o nome e os meses (do mês `de` ao mês `ate`, contados de 1). */
export interface EtapaDoCronograma {
  nome: string;
  de: number;
  ate: number;
}

/** Quantos meses o cronograma pode ter (uma coluna cada; passando disso a letra não cabe na página). */
export const MAXIMO_DE_MESES_DO_CRONOGRAMA = 24;

/** O que marca um mês da etapa (R27o-3). */
export const MARCAS_DO_CRONOGRAMA = ["X", "•"] as const;
export type MarcaDoCronograma = (typeof MARCAS_DO_CRONOGRAMA)[number];

/** O mês em que o cronograma começa (1 é janeiro) e o ano (R27o-3). */
export interface InicioDoCronograma {
  mes: number;
  ano: number;
}

export interface OpcoesDoCronograma {
  /** Com ele, o cabeçalho tem os anos em cima e os meses embaixo; sem ele, os meses se contam (1, 2, 3…). */
  inicio?: InicioDoCronograma;
  marca?: MarcaDoCronograma;
}

export const MESES_DO_ANO = ["Janeiro", "Fevereiro", "Março", "Abril", "Maio", "Junho", "Julho", "Agosto", "Setembro", "Outubro", "Novembro", "Dezembro"] as const;

/** Com mais meses que isto, a coluna não comporta "Mar" em negrito na letra do texto (o Word partiria a palavra): fica a primeira letra. */
const MESES_COM_TRES_LETRAS = 9;

/** O mês e o ano de cada coluna: o mês 1 é o do início. */
export const mesesDoCronograma = (inicio: InicioDoCronograma, meses: number): InicioDoCronograma[] =>
  Array.from({ length: meses }, (_, m) => ({ mes: ((inicio.mes - 1 + m) % 12) + 1, ano: inicio.ano + Math.floor((inicio.mes - 1 + m) / 12) }));

/** O título que o cronograma já traz (a pessoa muda como o de qualquer quadro). */
export const TITULO_DO_CRONOGRAMA = "Cronograma de atividades";

/** O motivo de os dados não darem um cronograma, ou null. As etapas sem nome são ignoradas. */
export function conferirCronograma(etapas: readonly EtapaDoCronograma[], meses: number, inicio?: InicioDoCronograma): string | null {
  if (!Number.isInteger(meses) || meses < 1 || meses > MAXIMO_DE_MESES_DO_CRONOGRAMA) return `Os meses vão de 1 a ${MAXIMO_DE_MESES_DO_CRONOGRAMA}.`;
  if (inicio && (!Number.isInteger(inicio.ano) || inicio.ano < 1000 || inicio.ano > 9999)) return "Escreva o ano com quatro números.";
  const comNome = etapas.filter((e) => e.nome.trim());
  if (!comNome.length) return "Escreva ao menos uma etapa.";
  for (const e of comNome) {
    if (!Number.isInteger(e.de) || !Number.isInteger(e.ate) || e.de < 1 || e.ate > meses) return `A etapa “${e.nome.trim()}” precisa ficar entre o mês 1 e o mês ${meses}.`;
    if (e.de > e.ate) return `Na etapa “${e.nome.trim()}”, o mês do começo vem depois do mês do fim.`;
  }
  return null;
}

/**
 * As larguras das colunas do cronograma, em % da largura do texto: a etapa fica
 * com uma fatia grande (quanto mais meses, menor) e os meses dividem o resto por
 * igual, com uma casa decimal; a coluna da etapa leva a sobra, e a soma dá 100.
 */
export function largurasDoCronograma(meses: number, anos: readonly number[] = []): number[] {
  const etapa = meses <= 6 ? 40 : meses <= 12 ? 30 : 25;
  const mes = Math.floor(((100 - etapa) / meses) * 10) / 10;
  // Os meses de um ano que só tem um ou dois no cronograma ganham a largura de que o ano precisa, tirada da etapa.
  const dosMeses = anos.length ? anos.flatMap((quantos) => Array.from({ length: quantos }, () => Math.max(mes, Math.ceil((LARGURA_DO_ANO / quantos) * 10) / 10))) : Array.from({ length: meses }, () => mes);
  return [Math.round((100 - dosMeses.reduce((soma, x) => soma + x, 0)) * 10) / 10, ...dosMeses];
}

/** A largura que um ano ("2027") pede no cabeçalho, em % do texto. */
const LARGURA_DO_ANO = 8;

/**
 * Um Quadro (a tabela da espécie quadro, 3l) com o cronograma: a primeira coluna
 * é a etapa; as outras, os meses (1, 2, 3…), no cabeçalho; e um "X" em cada mês
 * da etapa. As colunas dos meses são centralizadas (a ABNT alinha o Quadro à
 * esquerda) e a fonte é "elaborado pelo próprio autor". Depois, é um quadro como
 * outro qualquer. Não confere os dados: use conferirCronograma antes.
 * Com o mês inicial (R27o-3), o cabeçalho tem duas linhas: os anos, cada um por
 * cima dos meses dele, e os meses; a célula "Etapa" ocupa as duas.
 */
export function cronogramaNovo(etapas: readonly EtapaDoCronograma[], meses: number, { inicio, marca = "X" }: OpcoesDoCronograma = {}): Bloco {
  const comNome = etapas.filter((e) => e.nome.trim());
  const celula = (texto: string) => (texto ? [{ texto }] : []);
  const calendario = inicio ? mesesDoCronograma(inicio, meses) : [];
  // Quantos meses cada ano tem aqui, na ordem.
  const anos = [...new Set(calendario.map((x) => x.ano))].map((ano) => calendario.filter((x) => x.ano === ano).length);
  const nomeDoMes = ({ mes }: InicioDoCronograma) => MESES_DO_ANO[mes - 1].slice(0, meses > MESES_COM_TRES_LETRAS ? 1 : 3);
  const cabecalho = inicio
    ? [
        [celula("Etapa"), ...calendario.map((x, m) => celula(m === 0 || calendario[m - 1].ano !== x.ano ? String(x.ano) : ""))],
        [celula(""), ...calendario.map((x) => celula(nomeDoMes(x)))],
      ]
    : [[celula("Etapa"), ...Array.from({ length: meses }, (_, m) => celula(String(m + 1)))]];
  const linhas = [...cabecalho, ...comNome.map((e) => [celula(e.nome.trim()), ...Array.from({ length: meses }, (_, m) => celula(m + 1 >= e.de && m + 1 <= e.ate ? marca : ""))])];
  const juncoes: JuncaoDeCelulas[] = inicio
    ? [
        { linha: 0, coluna: 0, linhas: 2, colunas: 1 },
        ...anos.flatMap((quantos, a) => (quantos > 1 ? [{ linha: 0, coluna: 1 + anos.slice(0, a).reduce((soma, n) => soma + n, 0), linhas: 1, colunas: quantos }] : [])),
      ]
    : [];
  const coberta = (linha: number, coluna: number) => juncoes.some((j) => j.linha === linha && coluna > j.coluna && coluna < j.coluna + j.colunas);
  const alinhamentos: AlinhamentoNaCelula[] = [];
  for (let linha = 0; linha < linhas.length; linha++) for (let coluna = 1; coluna <= meses; coluna++) if (!coberta(linha, coluna)) alinhamentos.push({ linha, coluna, alinhamento: "centralizado" });
  return {
    tipo: "tabela",
    especie: "quadro",
    id: novoIdDeIlustracao(),
    linhas,
    cabecalho: cabecalho.length,
    ...(juncoes.length ? { juncoes } : {}),
    larguras: largurasDoCronograma(meses, anos),
    alinhamentos,
    titulo: [{ texto: TITULO_DO_CRONOGRAMA }],
    fonte: [],
    fontePropria: true,
  };
}

/** Uma figura nova, com a imagem pelo código. */
export const figuraNova = (imagem: string): Bloco => ({ tipo: "figura", id: novoIdDeIlustracao(), imagem, titulo: [], fonte: [] });

/**
 * Coloca o bloco depois de onde está o cursor (no lugar do parágrafo, se ele
 * estiver vazio), garante um parágrafo depois dele (para o cursor poder sair)
 * e leva o cursor para o título do bloco. `json` é o bloco como o editor o abre.
 */
export function inserirBlocoDeIlustracao(state: EditorState, json: JSONContent): Transaction {
  const no = state.schema.nodeFromJSON(json);
  const { $from } = state.selection;
  let de: number;
  let ate: number;
  if ($from.depth >= 1) {
    const topo = $from.node(1);
    const vazio = topo.type.name === "paragraph" && topo.content.size === 0;
    de = vazio ? $from.before(1) : $from.after(1);
    ate = vazio ? $from.after(1) : de;
  } else {
    de = ate = state.selection.to;
  }
  const tr = state.tr.replaceWith(de, ate, no);
  const fim = de + no.nodeSize;
  if (!tr.doc.resolve(fim).nodeAfter) tr.insert(fim, state.schema.nodes.paragraph.create());
  // Dentro do bloco (+1), dentro do título (+1): o começo do texto do título.
  return tr.setSelection(TextSelection.create(tr.doc, de + 2)).scrollIntoView();
}

/**
 * Figuras novas onde a pessoa soltou os arquivos (R26b), uma para cada imagem: depois do bloco que está no ponto, ou no
 * lugar dele, se é um parágrafo vazio. O cursor vai para o título da primeira.
 */
export function inserirFigurasNoPonto(state: EditorState, ponto: number, imagens: readonly string[]): Transaction | null {
  const novas = editorDosBlocos(imagens.map(figuraNova)).content!.map((json) => state.schema.nodeFromJSON(json));
  if (!novas.length) return null;
  const $la = state.doc.resolve(Math.min(ponto, state.doc.content.size));
  const topo = $la.depth ? $la.node(1) : null;
  const vazio = topo?.type.name === "paragraph" && topo.content.size === 0;
  const de = topo ? (vazio ? $la.before(1) : $la.after(1)) : $la.pos;
  const tr = state.tr.replaceWith(de, vazio ? $la.after(1) : de, novas);
  const fim = de + novas.reduce((soma, no) => soma + no.nodeSize, 0);
  if (!tr.doc.resolve(fim).nodeAfter) tr.insert(fim, state.schema.nodes.paragraph.create());
  return tr.setSelection(TextSelection.create(tr.doc, de + 2)).scrollIntoView();
}

export const inserirFigura = (state: EditorState, imagem: string) => inserirBlocoDeIlustracao(state, editorDosBlocos([figuraNova(imagem)]).content![0]);
export const inserirTabela = (state: EditorState, linhas = 3, colunas = 3, especie?: "quadro") =>
  inserirBlocoDeIlustracao(state, editorDosBlocos([tabelaNova(linhas, colunas, especie)]).content![0]);
/** O cronograma pronto no lugar do cursor, como qualquer quadro (uma transação: o Ctrl+Z desfaz tudo). */
export const inserirCronograma = (state: EditorState, etapas: readonly EtapaDoCronograma[], meses: number, opcoes?: OpcoesDoCronograma) =>
  inserirBlocoDeIlustracao(state, editorDosBlocos([cronogramaNovo(etapas, meses, opcoes)]).content![0]);
/** O Quadro feito como tabela: duas colunas (a categoria e a descrição, o uso mais comum), com o cabeçalho. */
export const inserirQuadro = (state: EditorState) => inserirTabela(state, 3, 2, "quadro");

// ---------------------------------------------------------------------------
// Onde o cursor está

export interface IlustracaoDoCursor {
  tipo: "figura" | "tabela" | "codigo" | "algoritmo";
  pos: number;
  no: NoPM;
}

/** A figura, a tabela, o código de programação ou o algoritmo onde o cursor está (em qualquer parte), se estiver. */
export function ilustracaoDoCursor(state: EditorState): IlustracaoDoCursor | null {
  const { $from } = state.selection;
  for (let d = $from.depth; d >= 1; d--) {
    const no = $from.node(d);
    if (no.type.name === NO_DA_FIGURA) return { tipo: "figura", pos: $from.before(d), no };
    if (no.type.name === NO_DA_TABELA) return { tipo: "tabela", pos: $from.before(d), no };
    if (no.type.name === NO_DO_CODIGO) return { tipo: "codigo", pos: $from.before(d), no };
    if (no.type.name === NO_DO_ALGORITMO) return { tipo: "algoritmo", pos: $from.before(d), no };
  }
  return null;
}

/** Muda os atributos da figura ou tabela (espécie, largura, imagem, "elaborado pelo autor"). */
export function mudarIlustracao(state: EditorState, pos: number, parcial: Record<string, unknown>): Transaction | null {
  const no = state.doc.nodeAt(pos);
  if (!no || !NOS_DAS_ILUSTRACOES.includes(no.type.name)) return null;
  return state.tr.setNodeMarkup(pos, undefined, { ...no.attrs, ...parcial });
}

/** Onde está a figura ou a tabela com este identificador, ou null. */
export function ilustracaoComOId(doc: NoPM, id: string | null | undefined): number | null {
  let achada: number | null = null;
  if (id)
    doc.forEach((no, pos) => {
      if (achada === null && NOS_DAS_ILUSTRACOES.includes(no.type.name) && no.attrs.id === id) achada = pos;
    });
  return achada;
}

/** Apaga a figura ou tabela inteira. Se era o único bloco do texto, deixa um parágrafo vazio. */
export function apagarIlustracao(state: EditorState, pos: number): Transaction | null {
  const no = state.doc.nodeAt(pos);
  if (!no || !NOS_DAS_ILUSTRACOES.includes(no.type.name)) return null;
  const tr = state.tr;
  if (state.doc.childCount === 1) tr.replaceWith(pos, pos + no.nodeSize, state.schema.nodes.paragraph.create());
  else tr.delete(pos, pos + no.nodeSize);
  return tr.setSelection(Selection.near(tr.doc.resolve(Math.min(pos, tr.doc.content.size)), -1)).scrollIntoView();
}

// ---------------------------------------------------------------------------
// Colar do Excel

/**
 * O texto copiado de uma planilha (colunas separadas por tabulação, linhas
 * por quebra de linha; célula com quebra ou tabulação vem entre aspas).
 * Devolve a grade, ou null quando é só um valor (uma célula).
 */
export function gradeDoTextoColado(texto: string): string[][] | null {
  const dados = texto.replace(/\r\n?/g, "\n");
  const linhas: string[][] = [];
  let linha: string[] = [];
  let celula = "";
  let entreAspas = false;
  let comecoDaCelula = true;
  for (let i = 0; i < dados.length; i++) {
    const c = dados[i];
    if (entreAspas) {
      if (c === '"' && dados[i + 1] === '"') {
        celula += '"';
        i++;
      } else if (c === '"') entreAspas = false;
      else celula += c;
      continue;
    }
    if (c === '"' && comecoDaCelula) {
      entreAspas = true;
      comecoDaCelula = false;
    } else if (c === "\t") {
      linha.push(celula);
      celula = "";
      comecoDaCelula = true;
    } else if (c === "\n") {
      linha.push(celula);
      linhas.push(linha);
      linha = [];
      celula = "";
      comecoDaCelula = true;
    } else {
      celula += c;
      comecoDaCelula = false;
    }
  }
  // O Excel termina o texto com quebra de linha: a última linha só existe se tiver algo.
  if (celula !== "" || linha.length > 0) {
    linha.push(celula);
    linhas.push(linha);
  }
  const limpas = linhas.map((l) => l.map((c) => c.replace(/\s+/g, " ").trim()));
  if (limpas.length === 0 || (limpas.length === 1 && limpas[0].length === 1)) return null;
  const largura = Math.max(...limpas.map((l) => l.length));
  return limpas.map((l) => [...l, ...Array.from({ length: largura - l.length }, () => "")]);
}

/**
 * A grade que o texto colado traz, só quando o que foi copiado é mesmo uma
 * tabela (Excel, Calc, Word, Google Docs: todos põem uma <table> no HTML da
 * área de transferência). Texto comum também traz tabulações e quebras de
 * linha (o recuo de um parágrafo do Word, "1.<Tab>item"), e com elas parecia
 * planilha: o texto ia para a coluna do lado. Sem <table>, devolve null e a
 * colagem normal cuida.
 */
export function planilhaColada(texto: string, html: string): string[][] | null {
  if (!/<table[\s>]/i.test(html)) return null;
  return gradeDoTextoColado(texto);
}

/** A tabela do cursor, a linha e a coluna da célula onde ele está. */
function celulaDoCursor(state: EditorState) {
  const { $from } = state.selection;
  for (let d = $from.depth; d >= 1; d--) {
    if ($from.node(d).type.name === "table") {
      return { pos: $from.before(d), tabela: $from.node(d), linha: $from.index(d), coluna: $from.index(d + 1) };
    }
  }
  return null;
}

export const cursorNaGrade = (state: EditorState): boolean => celulaDoCursor(state) !== null;


/**
 * Cola a grade a partir da célula onde o cursor está: sobrescreve as células
 * e, se faltar espaço, cria as linhas e colunas que faltam. Devolve null se o
 * cursor não está numa tabela.
 */
export function colarNaGrade(state: EditorState, dados: string[][]): Transaction | null {
  const alvo = celulaDoCursor(state);
  if (!alvo) return null;
  // Na grade guardada (retangular), para as células juntadas não deslocarem as colunas (3f).
  const linhasDoEditor = linhasDoJson(alvo.tabela.toJSON() as JSONContent);
  const coluna = colunaDaCelula(linhasDoEditor, alvo.linha, alvo.coluna);
  const grade = colarNaGradeGuardada(gradeDoEditor(linhasDoEditor), alvo.linha, coluna, dados);
  const nova = state.schema.nodeFromJSON(gradeParaJson(grade));
  const tr = state.tr.replaceWith(alvo.pos, alvo.pos + alvo.tabela.nodeSize, nova);
  // O cursor fica no começo da primeira célula colada (a junção dela foi desfeita, então ela aparece).
  const mapa = mapaDaGrade(grade.linhas.length, grade.linhas[0].length, grade.juncoes);
  const indice = mapa[alvo.linha].slice(0, coluna).filter((p) => p.dona).length;
  let pos = alvo.pos + 1;
  for (let r = 0; r < alvo.linha; r++) pos += nova.child(r).nodeSize;
  pos += 1;
  for (let c = 0; c < indice; c++) pos += nova.child(alvo.linha).child(c).nodeSize;
  return tr.setSelection(TextSelection.create(tr.doc, pos + 2)).scrollIntoView();
}

/**
 * Planilha colada num parágrafo vazio (e não numa tabela): vira uma tabela
 * nova, com a primeira linha de cabeçalho. Devolve null se o cursor não está
 * num parágrafo vazio no meio do texto.
 */
export function tabelaDaPlanilha(state: EditorState, dados: string[][]): Transaction | null {
  const { $from, empty } = state.selection;
  if (!empty || $from.depth !== 1 || $from.parent.type.name !== "paragraph" || $from.parent.content.size !== 0) return null;
  const bloco: Bloco = {
    tipo: "tabela",
    linhas: dados.map((l) => l.map((texto) => (texto ? [{ texto }] : []))),
    cabecalho: 1,
    titulo: [],
    fonte: [],
  };
  return inserirBlocoDeIlustracao(state, editorDosBlocos([bloco]).content![0]);
}
