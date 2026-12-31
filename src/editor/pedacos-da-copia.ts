// O que se copia e onde se cola, dentro do programa (R17b). O colar do ProseMirror refaz os blocos em volta do que foi
// copiado: uma palavra do título de uma figura virava outra figura, células soltas perdiam a tabela, e três parágrafos
// colados numa célula partiam a tabela em duas. Aqui o trecho se acerta antes: ao copiar (só ali se sabe se o bloco foi
// pego inteiro) e ao colar (só ali se sabe o que cabe no lugar).

import { Fragment, Slice, type Node as NoPM } from "@tiptap/pm/model";
import { Selection, type EditorState, type Transaction } from "@tiptap/pm/state";
import {
  NO_DA_CITACAO_LONGA,
  NO_DA_EPIGRAFE,
  NO_DA_FONTE_DA_ILUSTRACAO,
  NO_DA_NOTA_DA_ILUSTRACAO,
  NO_DA_PARTE_DA_FIGURA,
  NO_DA_TABELA,
  NO_DA_LINHA_DO_ALGORITMO,
  NO_DO_ALGORITMO,
  NO_DO_CODIGO,
  NO_DO_GLOSSARIO,
  NO_DO_TITULO_DA_ILUSTRACAO,
  NOS_DAS_ILUSTRACOES,
} from "../documento/tiptap";
import { comEquacoesNaFrase, comFormulasEmTexto, semFormulaAqui } from "./equacoes-no-texto";
import { algoritmoDoCursor, linhaDepoisDoAlgoritmo, linhasDoPedaco, porLinhas } from "./algoritmo-no-texto";
import { ehTextoDoCodigo } from "./codigo-no-texto";
import { MARCA_DE_CODIGO } from "./marca-de-codigo";
import { figuraDaParte } from "./partes-da-figura";

/** Os blocos feitos de partes: só vão como bloco quando copiados inteiros. */
const FEITOS_DE_PARTES = new Set([...NOS_DAS_ILUSTRACOES, NO_DO_GLOSSARIO, NO_DA_EPIGRAFE]);

/** Os textos (parágrafos, títulos, partes) de dentro de um pedaço, na ordem. */
function textosDe(pedaco: Fragment | NoPM): NoPM[] {
  if ("isTextblock" in pedaco && pedaco.isTextblock) return [pedaco];
  const textos: NoPM[] = [];
  pedaco.descendants((no) => {
    if (!no.isTextblock) return true;
    textos.push(no);
    return false;
  });
  return textos;
}

/** Um programa pego pela metade (R27d-1): com mais de uma linha, um código com elas; numa linha, o trecho, com a letra de código. */
function pedacoDoPrograma(texto: NoPM, bloco: NoPM | null): NoPM {
  const { nodes, marks } = texto.type.schema;
  if (!texto.textContent.includes("\n")) return nodes.paragraph.create(null, texto.textContent ? texto.type.schema.text(texto.textContent, [marks[MARCA_DE_CODIGO].create()]) : null);
  const { linguagem = null, numerarLinhas = false } = bloco?.attrs ?? {};
  return nodes[NO_DO_CODIGO].create({ linguagem, numerarLinhas }, [nodes[NO_DO_TITULO_DA_ILUSTRACAO].create(), texto, nodes[NO_DA_FONTE_DA_ILUSTRACAO].create(), nodes[NO_DA_NOTA_DA_ILUSTRACAO].create()]);
}

/** As linhas de um algoritmo pego pela metade (R27d-2): um algoritmo só com elas, que entra em outro com os níveis delas. */
function pedacoDoAlgoritmo(bloco: NoPM): NoPM | null {
  const linhas = bloco.children.filter((f) => f.type.name === NO_DA_LINHA_DO_ALGORITMO);
  if (linhas.length < 2) return null;
  const { nodes } = bloco.type.schema;
  const pontas = bloco.children.filter((f) => f.type.name !== NO_DA_LINHA_DO_ALGORITMO);
  const parte = (nome: string) => pontas.find((f) => f.type.name === nome) ?? nodes[nome].create();
  return nodes[NO_DO_ALGORITMO].create({ numerarLinhas: bloco.attrs.numerarLinhas }, [parte(NO_DO_TITULO_DA_ILUSTRACAO), ...linhas, parte(NO_DA_FONTE_DA_ILUSTRACAO), parte(NO_DA_NOTA_DA_ILUSTRACAO)]);
}

const inteiro = (no: NoPM): boolean => {
  try {
    no.check();
    return true;
  } catch {
    return false;
  }
};

/** O trecho que vai para a área de transferência: de um bloco pego pela metade, só os textos dele. */
export function acertarACopia(slice: Slice): Slice {
  const { content, openStart, openEnd } = slice;
  if (!content.childCount) return slice;
  const paragrafo = content.firstChild!.type.schema.nodes.paragraph;
  // R26b: a imagem selecionada de uma figura com partes vai como uma figura; de uma legenda à outra, vão só os textos.
  const partes = content.content.filter((no) => no.type.name === NO_DA_PARTE_DA_FIGURA);
  if (partes.length) {
    if (!openStart && !openEnd && partes.length === content.childCount) return new Slice(Fragment.from(partes.map(figuraDaParte)), 0, 0);
    const textos = textosDe(content).filter((t) => t.content.size);
    return new Slice(Fragment.from(textos.length ? textos.map((t) => paragrafo.create(null, t.content)) : paragrafo.create()), 1, 1);
  }
  // Algumas palavras de um texto só: só o texto. O parágrafo e o título do texto corrido vão como são.
  let no = content.firstChild!;
  let fundo = 1;
  let um = content.childCount === 1;
  const deCodigo = no.type.name === NO_DO_CODIGO ? no : null;
  while (um && !no.isTextblock) {
    um = no.childCount === 1;
    if (um) no = no.firstChild!;
    fundo++;
  }
  if (um && no.isTextblock && openStart === fundo && openEnd === fundo) {
    if (ehTextoDoCodigo(no)) {
      const pedaco = pedacoDoPrograma(no, deCodigo);
      return pedaco.type === paragrafo ? new Slice(Fragment.from(pedaco), 1, 1) : new Slice(Fragment.from(pedaco), 0, 0);
    }
    if (fundo === 1 && (no.type === paragrafo || no.type.name === "heading")) return slice;
    return new Slice(Fragment.from(paragrafo.create(null, no.content)), 1, 1);
  }
  let abreNoComeco = openStart;
  let abreNoFim = openEnd;
  const blocos: NoPM[] = [];
  content.forEach((bloco, _pos, i) => {
    const comeco = i === 0 && openStart > 0;
    const fim = i === content.childCount - 1 && openEnd > 0;
    if (!FEITOS_DE_PARTES.has(bloco.type.name) || !(comeco || fim)) return void blocos.push(bloco);
    if (inteiro(bloco)) {
      blocos.push(bloco);
      if (comeco) abreNoComeco = 0;
      if (fim) abreNoFim = 0;
      return;
    }
    const algoritmo = bloco.type.name === NO_DO_ALGORITMO ? pedacoDoAlgoritmo(bloco) : null;
    const textos = textosDe(bloco).filter((t) => t.content.size);
    const soltos = algoritmo ? [algoritmo] : textos.length ? textos.map((t) => (ehTextoDoCodigo(t) ? pedacoDoPrograma(t, bloco) : paragrafo.create(null, t.content))) : [paragrafo.create()];
    blocos.push(...soltos);
    if (comeco) abreNoComeco = soltos[0].isTextblock ? 1 : 0;
    if (fim) abreNoFim = soltos[soltos.length - 1].isTextblock ? 1 : 0;
  });
  return new Slice(Fragment.from(blocos), abreNoComeco, abreNoFim);
}

/** Os blocos que cabem dentro de um item de lista ou de uma citação longa. Os outros só existem direto no texto. */
const DE_DENTRO = new Set(["paragraph", "heading", "bulletList", "orderedList", NO_DA_CITACAO_LONGA]);

/**
 * O colar do que foi copiado do programa, quando o do editor não serve para o lugar. Nulo: o do editor serve.
 * `idioma`: o das palavras-chave do algoritmo. `umaLinha`: no cursor só cabe uma linha (a célula, o título da figura). "texto": cole o texto simples.
 */
export function colarACopia(estado: EditorState, colado: Slice, umaLinha: boolean, idioma = "pt-BR"): Transaction | "texto" | null {
  const slice = semFormulaAqui(estado.selection.$from) ? comFormulasEmTexto(colado) : umaLinha ? comEquacoesNaFrase(colado) : colado;
  if (!slice.content.childCount) return null;
  const { schema } = estado;
  const deGrade = slice.content.firstChild!.type.name === "table";
  const { $from } = estado.selection;

  // Num algoritmo (R27d-2), as linhas entram como linhas, com os níveis delas. O que não é texto (uma figura, uma tabela) entra depois dele.
  if (algoritmoDoCursor(estado) && (slice.content.childCount > 1 || slice.content.firstChild!.type.name === NO_DO_ALGORITMO || !slice.content.firstChild!.isTextblock)) {
    const soltos = slice.content.firstChild!.isInline;
    const linhas = soltos ? null : linhasDoPedaco(slice.content);
    if (linhas) return porLinhas(estado.tr, linhas, idioma);
    if (!soltos && slice.content.content.every((b) => b.isBlock && inteiro(b))) {
      const depois = linhaDepoisDoAlgoritmo(estado)!;
      const onde = depois.selection.$from.before();
      return depois.replaceWith(onde, onde + 2, slice.content).setSelection(Selection.near(depois.doc.resolve(onde + slice.content.size), -1)).scrollIntoView();
    }
  }

  if (umaLinha) {
    // Células numa célula: a grade cuida.
    if (deGrade && $from.depth > 1 && $from.node(1).type.name === NO_DA_TABELA && $from.node(-1).type.spec.tableRole) return null;
    const textos = slice.content.firstChild!.isInline ? [schema.nodes.paragraph.create(null, slice.content)] : textosDe(slice.content).filter((t) => t.content.size);
    if (textos.length < 2 && !slice.content.firstChild!.isTextblock && !textos.length) return null;
    // Um programa não tem quebra que caiba numa linha (R27d-1): entra o texto simples, que as troca por espaços.
    if (textos.some((t) => t.textContent.includes("\n"))) return "texto";
    let linha = Fragment.empty;
    textos.forEach((t, i) => (linha = linha.append(i ? Fragment.from(schema.text(" ")).append(t.content) : t.content)));
    if (!$from.parent.type.validContent(linha)) return "texto";
    return estado.tr.replaceSelection(new Slice(linha, 0, 0)).scrollIntoView();
  }

  // Células soltas fora de uma tabela: uma tabela nova com elas.
  let certo = slice;
  if (deGrade) {
    const blocos: NoPM[] = [];
    slice.content.forEach((no) =>
      blocos.push(
        no.type.name === "table"
          ? schema.nodes[NO_DA_TABELA].create(null, [schema.nodes[NO_DO_TITULO_DA_ILUSTRACAO].create(), no, schema.nodes[NO_DA_FONTE_DA_ILUSTRACAO].create(), schema.nodes[NO_DA_NOTA_DA_ILUSTRACAO].create()])
          : no,
      ),
    );
    certo = new Slice(Fragment.from(blocos), 0, 0);
  }

  // Uma figura num item de lista: entra logo depois da lista, inteira.
  const blocos = certo.content.content;
  if ($from.depth > 1 && blocos.some((b) => !DE_DENTRO.has(b.type.name)) && blocos.every((b) => b.isBlock && inteiro(b))) {
    const tr = estado.tr;
    if (!estado.selection.empty) tr.deleteSelection();
    const $la = tr.selection.$from;
    const onde = $la.depth ? $la.after(1) : $la.pos;
    tr.insert(onde, certo.content);
    return tr.setSelection(Selection.near(tr.doc.resolve(onde + certo.content.size), -1)).scrollIntoView();
  }
  return certo === colado ? null : estado.tr.replaceSelection(certo).scrollIntoView();
}
