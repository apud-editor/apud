// Conversão entre o modelo do Apud (modelo.ts) e o formato interno do editor TipTap.
//
// Regra principal: nenhum texto pode se perder. Se o editor tiver algo que o
// modelo não conhece, o texto vira parágrafo comum em vez de sumir.
//
// O editor só cuida dos blocos do texto. As referências do trabalho não passam
// por ele: quem guarda e grava o documento inteiro é a tela do trabalho. Assim,
// nada que o editor faça pode apagar uma referência.
//
// Cada citação é um nó "citacao" do editor, que não se divide (o cursor pula
// por cima dele), com os dados da citação guardados como estão no modelo. A
// nota de rodapé é parecida: um nó "notaDeRodape" no ponto do número, com o
// texto da nota guardado nele.
//
// Figura e tabela (fase 3) são um nó com partes: o título, a imagem ou a
// grade, a fonte e a nota, na mesma ordem em que saem no PDF. Assim, as
// citações da fonte ficam na ordem certa do texto.
//
// As partes depois do texto (etapa 3g): o começo de um apêndice ou anexo é um
// nó parecido com o título (o texto é o título da parte); o glossário é um nó
// com os termos, cada um com o termo e a definição. A referência cruzada é um
// nó dentro da frase, como a citação, com o identificador da figura ou tabela.
//
// A fórmula na frase (R27a-1) é um nó dentro da frase, e a equação em linha
// própria, um bloco sem nada dentro: as duas levam o código nos atributos.
//
// Os dados do trabalho, a abertura (capa, resumos...) e as imagens não passam
// pelo editor, como as referências: quem os guarda é a tela do trabalho.

import type { JSONContent } from "@tiptap/core";
import {
  ehCitacao,
  ehFormula,
  ehNota,
  ehReferenciaCruzada,
  ehTexto,
  NUMERACOES_DA_EQUACAO,
  type Equacao,
  type LinhaDaEquacao,
  ARRUMACAO_DE_PARTIDA,
  ARRUMACOES,
  especieDaFigura,
  type Arrumacao,
  type FiguraComPartes,
  type FiguraComum,
  ESPECIES_DA_TABELA,
  ESPECIES_DE_ENUNCIADO,
  type Enunciado,
  ORDEM_DAS_MARCAS,
  type Algoritmo,
  type AlinhamentoDaCelula,
  type Bloco,
  type Codigo,
  type Citacao,
  type Epigrafe,
  type ListaDeReferencias,
  type ReferenciaDaObra,
  type Excecoes,
  type Identificacao,
  type ItemDeLista,
  tamanhoDoEspacoValido,
  type TamanhoDoEspaco,
  type Marca,
  type NivelDeTitulo,
  type NotaDeRodape,
  type TermoDoGlossario,
  type TermoDoIndice,
  type Remissiva,
  LISTAS_DO_INDICE,
  type Trecho,
  type TrechoDeTexto,
} from "./modelo";
import { encerraOEnunciado, outroNomeValido } from "./enunciados";
import { codigoInteiro } from "../equacoes/ler";
import { semLinhasVazias } from "./equacao";
import { codigoDeFora, linhasCitadasQueValem, nomeDaLinguagem } from "./codigo";
import { comNiveisCertos } from "../algoritmo/trechos";
import { ELEMENTO_DA_NOTA, ELEMENTO_DO_QUADRO, excecoesQueValem } from "../modelos/excecoes";
import { gradeDoEditor, gradeParaOEditor, type GradeDaTabela, type LinhaDoEditor } from "./tabela";

/** Nome do nó das citações no editor (extensão em editor/extensoes.ts). */
export const NO_DA_CITACAO = "citacao";
/** Nome do nó da lista de referências no editor. */
export const NO_DA_LISTA_DE_REFERENCIAS = "listaDeReferencias";
/** Nome do nó do bloco "Referência da obra" no editor (5f-3). */
export const NO_DA_REFERENCIA_DA_OBRA = "referenciaDaObra";
/** Nomes dos nós da fase 3 no editor (editor/nos.ts). */
export const NO_DA_CITACAO_LONGA = "citacaoLonga";
/** Etapa 3m-1: o Espaço entre blocos (decisão 20). */
export const NO_DO_ESPACO = "espaco";

/**
 * O tamanho do Espaço guardado no nó: os atributos "linhas" e "pontos" (este,
 * desde a 4a-1, quando o tamanho é em pontos). Um tamanho que não vale vira 1 linha.
 */
export function tamanhoDoNo(attrs: Record<string, unknown> | undefined): TamanhoDoEspaco {
  const pontos = attrs?.pontos;
  const t = tamanhoDoEspacoValido(pontos !== null && pontos !== undefined ? { pontos: Number(pontos) } : { linhas: Number(attrs?.linhas) });
  return t ?? { linhas: 1 };
}

/** Os atributos do nó para um tamanho: só um dos dois vale. */
export const atributosDoTamanho = (t: TamanhoDoEspaco) => ("pontos" in t ? { linhas: null, pontos: t.pontos } : { linhas: t.linhas, pontos: null });

export const NO_DA_NOTA = "notaDeRodape";
export const NO_DA_FIGURA = "figura";
/** R26b: cada imagem de uma figura com partes, com a legenda dela dentro (a imagem e o `id` nos atributos). */
export const NO_DA_PARTE_DA_FIGURA = "parteDaFigura";
export const NO_DA_TABELA = "tabela";
/** R27d-1: o código de programação, uma ilustração como a tabela, e o texto do programa dentro dele. */
export const NO_DO_CODIGO = "blocoDeCodigo";
export const NO_DO_TEXTO_DO_CODIGO = "textoDoCodigo";
/** R27d-2: o algoritmo em pseudocódigo, uma ilustração como o código, e cada passo dele (o nível e o `id` nos atributos). */
export const NO_DO_ALGORITMO = "algoritmo";
export const NO_DA_LINHA_DO_ALGORITMO = "linhaDoAlgoritmo";
/** Os blocos que são uma ilustração: com título, fonte e nota. */
export const NOS_DAS_ILUSTRACOES: readonly string[] = [NO_DA_FIGURA, NO_DA_TABELA, NO_DO_CODIGO, NO_DO_ALGORITMO];
export const NO_DO_TITULO_DA_ILUSTRACAO = "tituloDaIlustracao";
export const NO_DA_FONTE_DA_ILUSTRACAO = "fonteDaIlustracao";
export const NO_DA_NOTA_DA_ILUSTRACAO = "notaDaIlustracao";
/** Nomes dos nós da etapa 3g no editor. */
export const NO_DA_PARTE = "parteDepoisDoTexto";
export const NO_DO_GLOSSARIO = "glossario";
export const NO_DO_TERMO = "termoDoGlossario";
export const NO_DA_PALAVRA_DO_TERMO = "palavraDoTermo";
export const NO_DA_DEFINICAO = "definicaoDoTermo";
export const NO_DA_REFERENCIA_CRUZADA = "referenciaCruzada";
/** R27a-1: a fórmula na frase e a equação em linha própria (o código em LaTeX no atributo `formula`). */
export const NO_DA_FORMULA = "formula";
export const NO_DA_EQUACAO = "equacao";
/** R27c: o rótulo de um teorema, uma definição ou uma demonstração; o que está dentro do nó é o nome. O texto são os blocos seguintes, com a marca `noEnunciado`. */
export const NO_DO_ENUNCIADO = "enunciado";
/** 3n-1b: a epígrafe no começo de um capítulo e a página em branco, no texto. */
export const NO_DA_EPIGRAFE = "epigrafeNoTexto";
/** A autoria dentro da epígrafe do texto (3n-4b): a última parte do bloco, depois dos parágrafos da frase. */
export const NO_DA_AUTORIA_DA_EPIGRAFE = "autoriaDaEpigrafe";
export const NO_DA_PAGINA_EM_BRANCO = "paginaEmBranco";
/** 3n-2b: o bloco do índice remissivo e a marca do termo (os menus e o atalho são da 3n-4c). */
export const NO_DO_INDICE = "indiceRemissivo";
export const MARCA_DO_TERMO = "termoDoIndice";
/** 3n-3b: o trecho em outro idioma (o atributo `idioma`, um código do Apud; a forma na tela é da 3n-4d). */
export const MARCA_DO_IDIOMA = "trechoEmOutroIdioma";

/** O idioma da marca, como o Apud o guarda (sem a marca ou sem o código, nenhum). */
export function idiomaDosAtributos(attrs: Record<string, unknown> | undefined): string | undefined {
  return typeof attrs?.idioma === "string" && attrs.idioma ? attrs.idioma : undefined;
}

/** A marca do termo como o editor a guarda (os atributos vazios são null) e como o Apud a guarda (sem os vazios). */
export function termoDosAtributos(attrs: Record<string, unknown> | undefined): TermoDoIndice {
  const forma = typeof attrs?.forma === "string" && attrs.forma.trim() ? attrs.forma : undefined;
  const sub = typeof attrs?.sub === "string" && attrs.sub.trim() ? attrs.sub : undefined;
  return { ...(forma ? { forma } : {}), ...(sub ? { sub } : {}), ...(attrs?.tipo === "nome" ? { tipo: "nome" as const } : {}) };
}
const atributosDoTermo = (t: TermoDoIndice) => ({ forma: t.forma ?? null, sub: t.sub ?? null, tipo: t.tipo ?? null });
const mesmoTermo = (a: TermoDoIndice | undefined, b: TermoDoIndice | undefined) => JSON.stringify(a ?? null) === JSON.stringify(b ?? null);

export const MARCA_DO_EDITOR: Record<Marca, string> = {
  negrito: "bold",
  italico: "italic",
  sublinhado: "underline",
  sobrescrito: "superscript",
  subscrito: "subscript",
  codigo: "code",
};
const MARCA_DO_APUD: Record<string, Marca> = {
  bold: "negrito",
  italic: "italico",
  underline: "sublinhado",
  superscript: "sobrescrito",
  subscript: "subscrito",
  code: "codigo",
};

// ---------------------------------------------------------------------------
// Do editor para o Apud

/** Converte o conteúdo do editor nos blocos do texto do Apud. */
export function blocosDoEditor(json: JSONContent): Bloco[] {
  const blocos: Bloco[] = [];
  for (const no of json.content ?? []) blocos.push(...blocosDoNo(no));
  if (blocos.length === 0) blocos.push({ tipo: "paragrafo", trechos: [] });
  return blocos;
}

/** Os blocos do Apud que um nó do topo do editor dá (nenhum ou um: a referência da obra sem a obra não dá nenhum). */
export function blocosDoNo(no: JSONContent): Bloco[] {
  const blocos = blocosSemAFolha(no);
  // A página deitada (R26a): a marca vale para qualquer bloco, e por isso se lê num lugar só.
  // A marca do enunciado (R27c) também; o título e o próprio rótulo não a têm.
  const doEnunciado = no.attrs?.noEnunciado === true && !blocos.some((b) => encerraOEnunciado(b.tipo));
  if (no.attrs?.deitada !== true && !doEnunciado) return blocos;
  return blocos.map((b) => ({ ...b, ...(no.attrs?.deitada === true ? { deitada: true as const } : {}), ...(doEnunciado ? { noEnunciado: true as const } : {}) }));
}

function blocosSemAFolha(no: JSONContent): Bloco[] {
  switch (no.type) {
    case "paragraph":
      return [{ tipo: "paragrafo", trechos: trechosDe(no), ...excecoesDe(no) }];
    case "heading":
      return [{ tipo: "titulo", nivel: nivelValido(no.attrs?.level), ...idDe(no), ...(no.attrs?.doTrabalho ? { doTrabalho: true as const } : {}), trechos: trechosDe(no), ...excecoesDe(no) }];
    case "quebraDePagina":
      return [{ tipo: "quebra" }];
    case NO_DA_PAGINA_EM_BRANCO:
      return [{ tipo: "paginaEmBranco", ...(no.attrs?.contar === false ? { contar: false as const } : {}), ...(no.attrs?.mostrarNumero === true ? { mostrarNumero: true as const } : {}) }];
    case NO_DA_EPIGRAFE:
      return [epigrafeDoNo(no)];
    case NO_DO_ESPACO:
      return [{ tipo: "espaco", ...tamanhoDoNo(no.attrs) }];
    case NO_DA_LISTA_DE_REFERENCIAS:
      return [{ tipo: "referencias", ...excecoesDe(no), ...mudancasDaListaDe(no) }];
    case NO_DA_REFERENCIA_DA_OBRA: {
      // Sem a obra, o bloco não tem o que mostrar e não vai para o arquivo.
      const obra = no.attrs?.obra;
      if (typeof obra !== "string" || !obra) return [];
      const aMao = no.attrs?.aMao;
      return [
        {
          tipo: "referenciaDaObra",
          obra,
          ...(no.attrs?.naLista ? { naLista: true as const } : {}),
          ...(aMao && typeof aMao === "object" ? { aMao: structuredClone(aMao) as ReferenciaDaObra["aMao"] } : {}),
        },
      ];
    }
    case NO_DA_EQUACAO:
      return [equacaoDosAtributos(no.attrs)];
    case NO_DO_ENUNCIADO:
      return [enunciadoDoNo(no)];
    case NO_DA_PARTE:
      return [{ tipo: no.attrs?.tipo === "anexo" ? "anexo" : "apendice", ...idDe(no), trechos: trechosDe(no), ...excecoesDe(no) }];
    case NO_DO_GLOSSARIO:
      return [{ tipo: "glossario", termos: termosDe(no), ...excecoesDe(no) }];
    case NO_DO_INDICE: {
      const lista = LISTAS_DO_INDICE.find((l) => l === no.attrs?.lista) ?? "todos";
      const remissivas = Array.isArray(no.attrs?.remissivas) ? (structuredClone(no.attrs.remissivas) as Remissiva[]) : [];
      return [{ tipo: "indice", lista, ...(remissivas.length ? { remissivas } : {}), ...excecoesDe(no) }];
    }
    case NO_DA_CITACAO_LONGA:
      return [{ tipo: "citacaoLonga", paragrafos: paragrafosDe(no), ...excecoesDe(no) }];
    case NO_DA_FIGURA: {
      const especie = especieDaFigura(no.attrs?.especie);
      const largura = Number(no.attrs?.largura);
      return [
        {
          tipo: "figura",
          ...idDe(no),
          ...imagensDoNo(no),
          ...(especie ? { especie } : {}),
          ...(Number.isFinite(largura) && largura >= 10 && largura <= 100 ? { largura } : {}),
          ...duasColunasDe(no),
          ...identificacaoDe(no),
          ...excecoesDe(no),
        },
      ];
    }
    case NO_DA_TABELA: {
      const grade = no.content?.find((f) => f.type === "table");
      const especie = ESPECIES_DA_TABELA.find((e) => e === no.attrs?.especie);
      return [{ tipo: "tabela", ...idDe(no), ...gradeDe(grade), ...(especie ? { especie } : {}), ...duasColunasDe(no), ...identificacaoDe(no), ...excecoesDe(no) }];
    }
    case NO_DO_CODIGO:
      return [codigoDoNo(no)];
    case NO_DO_ALGORITMO:
      return [algoritmoDoNo(no)];
    case "bulletList":
    case "orderedList":
      return [{ tipo: "lista", sequencia: no.type === "orderedList", itens: itensDe(no), ...excecoesDe(no) }];
    default: {
      // Algo que o modelo não conhece: guarda o texto como parágrafo.
      const trechos = trechosDe(no);
      return trechos.length ? [{ tipo: "paragrafo", trechos }] : [];
    }
  }
}

/**
 * As exceções "só este" do nó (etapa 2), como estão no modelo do documento.
 * Só entram as que o elemento do bloco aceita, com valor certo: o editor nunca
 * entrega ao arquivo uma exceção que o faria ser recusado ao abrir.
 */
function excecoesDe(no: JSONContent): { excecoes?: Excecoes } {
  const elemento = elementoDoNo(no.type ?? "", no.type === NO_DA_PARTE ? no.attrs?.tipo : no.attrs?.level);
  const ex = elemento ? excecoesQueValem(elemento, no.attrs?.excecoes) : undefined;
  return ex ? { excecoes: ex } : {};
}

/** As referências escritas à mão e as movidas no bloco da lista (5d-1b), quando o nó as tem. */
function mudancasDaListaDe(no: JSONContent): Pick<ListaDeReferencias, "aMao" | "movidas"> {
  const aMao = no.attrs?.aMao;
  const movidas = no.attrs?.movidas;
  return {
    ...(aMao && typeof aMao === "object" && Object.keys(aMao).length ? { aMao: structuredClone(aMao) as ListaDeReferencias["aMao"] } : {}),
    ...(Array.isArray(movidas) && movidas.length ? { movidas: structuredClone(movidas) as ListaDeReferencias["movidas"] } : {}),
  };
}

/**
 * A epígrafe do texto como o editor a tem (3n-4b): os parágrafos da frase e, por último, a autoria, escritos no
 * próprio bloco. Só o texto e as marcas valem (a epígrafe não tem citação, nota nem referência cruzada).
 * Um nó de antes, com os dados nos atributos (3n-1b), ainda é lido.
 */
function epigrafeDoNo(no: JSONContent): Epigrafe {
  const filhos = no.content ?? [];
  if (!filhos.length) return { tipo: "epigrafe", paragrafos: paragrafosDaEpigrafe(no.attrs?.paragrafos), autoria: typeof no.attrs?.autoria === "string" ? no.attrs.autoria : "" };
  const autoria = filhos.filter((f) => f.type === NO_DA_AUTORIA_DA_EPIGRAFE).map((f) => (f.content ?? []).map((t) => t.text ?? "").join("")).join(" ");
  // A fórmula que chegou ali por outro caminho (arrastada) fica como o código: a epígrafe não a tem, e ela não pode sumir.
  const frase = filhos.filter((f) => f.type === "paragraph").map((f) => trechosDe(f).map((t) => (ehFormula(t) ? { texto: codigoInteiro(t) } : t)));
  return { tipo: "epigrafe", paragrafos: paragrafosDaEpigrafe(frase), autoria: autoria.trim() };
}

function noDaEpigrafe(b: Epigrafe): JSONContent {
  return {
    type: NO_DA_EPIGRAFE,
    content: [
      ...(b.paragrafos.length ? b.paragrafos : [[]]).map((p) => comTexto({ type: "paragraph" }, p)),
      comTexto({ type: NO_DA_AUTORIA_DA_EPIGRAFE }, b.autoria ? [{ texto: b.autoria }] : []),
    ],
  };
}

/**
 * Os parágrafos da epígrafe guardados no nó (3n-1b): só os trechos de texto que
 * valem, para o editor nunca entregar ao arquivo uma epígrafe estragada.
 */
function paragrafosDaEpigrafe(valor: unknown): TrechoDeTexto[][] {
  if (!Array.isArray(valor)) return [];
  return valor.filter(Array.isArray).map((p: unknown[]) =>
    p
      .filter((t): t is TrechoDeTexto => !!t && typeof t === "object" && typeof (t as TrechoDeTexto).texto === "string")
      .map((t) => {
        const marcas = ORDEM_DAS_MARCAS.filter((m) => Array.isArray(t.marcas) && t.marcas.includes(m));
        return { texto: t.texto, ...(marcas.length ? { marcas } : {}), ...(typeof t.idioma === "string" && t.idioma ? { idioma: t.idioma } : {}) };
      }),
  );
}

/** A figura ou a tabela nas duas colunas do texto (3n-1a): só quando marcada. */
function duasColunasDe(no: JSONContent): { duasColunas?: true } {
  return no.attrs?.duasColunas === true ? { duasColunas: true } : {};
}

function idDe(no: JSONContent): { id?: string } {
  const id = no.attrs?.id;
  return typeof id === "string" && /^[A-Za-z0-9_-]{1,64}$/.test(id) ? { id } : {};
}

/** O que o nó da equação guarda de cada linha, conferido (R27a-1): o editor nunca entrega ao arquivo uma linha estragada. */
export function linhasDaEquacaoDoNo(valor: unknown): LinhaDaEquacao[] {
  if (!Array.isArray(valor)) return [];
  return semLinhasVazias(valor.map((l: unknown) => (l && typeof l === "object" ? { ...idDe({ attrs: l as Record<string, unknown> }), ...((l as LinhaDaEquacao).semNumero === true ? { semNumero: true as const } : {}) } : {})));
}

/** A equação dos atributos do nó. A sem fórmula também vai para o arquivo: ela não sai, e a pessoa a encontra onde a deixou. */
export function equacaoDosAtributos(attrs: Record<string, unknown> | undefined): Equacao {
  const linhas = linhasDaEquacaoDoNo(attrs?.linhas);
  const numeracao = NUMERACOES_DA_EQUACAO.find((n) => n === attrs?.numeracao);
  return { tipo: "equacao", ...idDe({ attrs }), formula: typeof attrs?.formula === "string" ? attrs.formula : "", ...valeDosAtributos(attrs), ...(numeracao ? { numeracao } : {}), ...(linhas.length ? { linhas } : {}) };
}

/** O que valem os atalhos da fórmula, quando ela tem algum. */
const valeDosAtributos = (attrs: Record<string, unknown> | undefined) => (typeof attrs?.vale === "string" ? { vale: attrs.vale } : {});

/** Os atributos do nó de uma equação. */
export const atributosDaEquacao = (b: Equacao) => ({ id: b.id ?? null, formula: b.formula, vale: b.vale ?? null, numeracao: b.numeracao ?? null, linhas: b.linhas ? structuredClone(b.linhas) : null });

/** O rótulo de um enunciado (R27c). Um "outro nome" sem nome escrito é um teorema: o editor nunca entrega ao arquivo um tipo que não existe. */
function enunciadoDoNo(no: JSONContent): Enunciado {
  const outro = outroNomeValido(typeof no.attrs?.outro === "string" ? no.attrs.outro : "");
  const pedida = ESPECIES_DE_ENUNCIADO.find((e) => e === no.attrs?.especie) ?? "teorema";
  const especie = pedida === "outro" && !outro ? "teorema" : pedida;
  return { tipo: "enunciado", especie, ...(especie === "outro" ? { outro } : {}), ...(typeof no.attrs?.comNumero === "boolean" ? { comNumero: no.attrs.comNumero } : {}), ...idDe(no), trechos: trechosDe(no) };
}

/** O texto do programa num bloco de código, como a pessoa o escreveu. */
const programaDoNo = (no: JSONContent) => codigoDeFora((no.content?.find((f) => f.type === NO_DO_TEXTO_DO_CODIGO)?.content ?? []).map((f) => f.text ?? "").join(""));

/** O código de programação (R27d-1). */
function codigoDoNo(no: JSONContent): Codigo {
  const codigo = programaDoNo(no);
  const linguagem = nomeDaLinguagem(no.attrs?.linguagem);
  const linhasCitadas = linhasCitadasQueValem(no.attrs?.linhasCitadas, codigo);
  return {
    tipo: "codigo",
    ...idDe(no),
    codigo,
    ...(linguagem ? { linguagem } : {}),
    ...(no.attrs?.numerarLinhas === true ? { numerarLinhas: true as const } : {}),
    ...(linhasCitadas.length ? { linhasCitadas } : {}),
    ...duasColunasDe(no),
    ...identificacaoDe(no),
    ...excecoesDe(no),
  };
}

/** O algoritmo (R27d-2). */
function algoritmoDoNo(no: JSONContent): Algoritmo {
  const linhas = (no.content ?? []).filter((f) => f.type === NO_DA_LINHA_DO_ALGORITMO).map((f) => ({ ...idDe(f), nivel: Number(f.attrs?.nivel) || 0, trechos: trechosDe(f) }));
  return {
    tipo: "algoritmo",
    ...idDe(no),
    linhas: comNiveisCertos(linhas.length ? linhas : [{ nivel: 0, trechos: [] }]),
    ...(no.attrs?.numerarLinhas === false ? { semNumeros: true as const } : {}),
    ...duasColunasDe(no),
    ...identificacaoDe(no),
    ...excecoesDe(no),
  };
}

/** Os termos do glossário. Um termo sem nada escrito (nem termo nem definição) não vai para o arquivo. */
function termosDe(no: JSONContent): TermoDoGlossario[] {
  const termos: TermoDoGlossario[] = [];
  for (const t of no.content ?? []) {
    if (t.type !== NO_DO_TERMO) continue;
    const palavra = t.content?.find((f) => f.type === NO_DA_PALAVRA_DO_TERMO);
    const definicao = t.content?.find((f) => f.type === NO_DA_DEFINICAO);
    const termo = trechosDe(palavra ?? {}).filter((x): x is TrechoDeTexto => "texto" in x);
    const def = trechosDe(definicao ?? {});
    if (termo.length || def.length) termos.push({ termo, definicao: def });
  }
  return termos;
}

/**
 * O elemento da árvore de um nó do editor que guarda exceções "só este": o
 * mesmo do bloco (modelos/excecoes.ts, elementoDoBloco). Undefined nos outros.
 * O segundo valor é o nível, no título, o tipo ("apendice", "anexo"), na parte, ou a espécie ("quadro"), na tabela.
 */
export function elementoDoNo(tipo: string, nivel?: unknown): string | undefined {
  switch (tipo) {
    case "paragraph":
      return "paragrafo";
    case "heading":
      return `titulos.nivel${nivelValido(nivel)}`;
    case NO_DA_CITACAO_LONGA:
      return "citacaoLonga";
    case "bulletList":
    case "orderedList":
      return "listas";
    case NO_DA_FIGURA:
      return "ilustracoes.figura";
    case NO_DA_TABELA:
      // O quadro feito como tabela (3l-1) tem o elemento dele, que herda da Tabela.
      return nivel === "quadro" ? ELEMENTO_DO_QUADRO : "ilustracoes.tabela";
    case NO_DO_CODIGO:
      return "ilustracoes.codigo";
    case NO_DO_ALGORITMO:
      return "ilustracoes.algoritmo";
    case NO_DA_LISTA_DE_REFERENCIAS:
      return "referencias";
    case NO_DO_GLOSSARIO:
      return "depois.glossario";
    case NO_DO_INDICE:
      return "depois.indice";
    case NO_DA_PARTE:
      return nivel === "anexo" ? "depois.anexo" : "depois.apendice";
    default:
      return undefined;
  }
}

/** O elemento de um nó do ProseMirror (o nível do título, o tipo da parte). */
export const elementoDoNoDoEditor = (no: { type: { name: string }; attrs: Record<string, unknown> }) =>
  elementoDoNo(no.type.name, no.type.name === NO_DA_PARTE ? no.attrs.tipo : no.type.name === NO_DA_TABELA ? no.attrs.especie : no.attrs.level);

/** Os nós do editor com o atributo "excecoes". */
export const NOS_COM_EXCECOES = [
  "paragraph",
  "heading",
  NO_DA_CITACAO_LONGA,
  "bulletList",
  "orderedList",
  NO_DA_FIGURA,
  NO_DA_TABELA,
  NO_DO_CODIGO,
  NO_DO_ALGORITMO,
  NO_DA_LISTA_DE_REFERENCIAS,
  NO_DA_PARTE,
  NO_DO_GLOSSARIO,
  NO_DO_INDICE,
] as const;

/** A nota como está no nó, com só as exceções que valem (o editor nunca entrega ao arquivo uma exceção estragada). */
export function notaDoNo(dados: NotaDeRodape): NotaDeRodape {
  const { excecoes, ...resto } = structuredClone(dados);
  const valem = excecoesQueValem(ELEMENTO_DA_NOTA, excecoes);
  return valem ? { ...resto, excecoes: valem } : resto;
}

/** Título, fonte e nota de uma figura ou tabela. */
/** A arrumação guardada no nó da figura: 1, 2 ou 3 por linha (a de partida, quando não há ou não vale). */
export const arrumacaoDoNo = (attrs: Record<string, unknown> | undefined): Arrumacao => ARRUMACOES.find((n) => n === attrs?.porLinha) ?? ARRUMACAO_DE_PARTIDA;

/** A imagem da figura comum, ou as partes de uma figura com partes (R26b). O editor nunca deixa uma figura com uma parte só (partes-da-figura.ts). */
function imagensDoNo(no: JSONContent): Pick<FiguraComum, "imagem"> | Pick<FiguraComPartes, "partes" | "porLinha"> {
  const partes = (no.content ?? []).filter((f) => f.type === NO_DA_PARTE_DA_FIGURA);
  if (!partes.length) return { imagem: String(no.attrs?.imagem ?? "") };
  return {
    partes: partes.map((p) => {
      const legenda = trechosDe(p);
      return { ...idDe(p), imagem: String(p.attrs?.imagem ?? ""), ...(legenda.length ? { legenda } : {}) };
    }),
    porLinha: arrumacaoDoNo(no.attrs),
  };
}

function identificacaoDe(no: JSONContent): Identificacao {
  const parte = (tipo: string) => no.content?.find((f) => f.type === tipo);
  const nota = parte(NO_DA_NOTA_DA_ILUSTRACAO);
  const trechosDaNota = nota ? trechosDe(nota) : [];
  return {
    titulo: trechosDe(parte(NO_DO_TITULO_DA_ILUSTRACAO) ?? {}),
    fonte: trechosDe(parte(NO_DA_FONTE_DA_ILUSTRACAO) ?? {}),
    ...(no.attrs?.fontePropria ? { fontePropria: true as const } : {}),
    ...(trechosDaNota.length ? { nota: trechosDaNota } : {}),
    ...(Array.isArray(no.attrs?.tituloCurto) ? { tituloCurto: structuredClone(no.attrs.tituloCurto) as Identificacao["tituloCurto"] } : {}),
  };
}

/**
 * As células da grade do editor, com as junções (colspan e rowspan), o
 * alinhamento de cada célula e o fio de cada linha (etapa 3f). A grade sai
 * sempre retangular e conferida (documento/tabela.ts, gradeDoEditor).
 */
export function gradeDe(grade: JSONContent | undefined): GradeDaTabela {
  return gradeDoEditor(linhasDoJson(grade));
}

/** As linhas da grade do editor (o JSON do ProseMirror), como documento/tabela.ts as lê. */
export function linhasDoJson(grade: JSONContent | undefined): LinhaDoEditor[] {
  return (grade?.content ?? []).map((linha) => ({
      fio: !!linha.attrs?.fio,
      celulas: (linha.content ?? [])
        .filter((c) => c.type === "tableCell" || c.type === "tableHeader")
        .map((c) => ({
          trechos: textoDaCelula(c),
          colunas: Number(c.attrs?.colspan) || 1,
          linhas: Number(c.attrs?.rowspan) || 1,
          cabecalho: c.type === "tableHeader",
          ...(typeof c.attrs?.alinhamento === "string" ? { alinhamento: c.attrs.alinhamento as AlinhamentoDaCelula } : {}),
          // A largura das colunas (3l-1) é o "colwidth" da célula, em porcentagem da largura do texto.
          ...(Array.isArray(c.attrs?.colwidth) ? { larguras: (c.attrs.colwidth as unknown[]).map((w) => (typeof w === "number" ? w : null)) } : {}),
        })),
  }));
}

/** Uma célula com mais de um parágrafo vira um texto só, com espaço entre eles. */
function textoDaCelula(c: JSONContent): Trecho[] {
  const partes = (c.content ?? []).map((p) => trechosDe(p)).filter((p) => p.length);
  return normalizar(partes.flatMap((p, i) => (i ? [{ texto: " " }, ...p] : p)));
}

/**
 * Os parágrafos de uma citação longa (etapa 3m-1): um por parágrafo do nó,
 * mesmo os vazios (o PDF pula os vazios; o arquivo guarda o que a pessoa vê).
 * Uma citação sem parágrafo nenhum (não acontece no editor) fica com um vazio.
 */
function paragrafosDe(no: JSONContent): Trecho[][] {
  const filhos = no.content ?? [];
  // Uma citação de antes da 3m-1, com o texto direto no nó (colada de um Apud antigo): um parágrafo só.
  if (filhos.some((f) => f.type !== "paragraph")) return [trechosDe(no)];
  const paragrafos = filhos.map((f) => trechosDe(f));
  return paragrafos.length ? paragrafos : [[]];
}

function nivelValido(n: unknown): NivelDeTitulo {
  const v = Number(n);
  return (v >= 1 && v <= 5 ? Math.round(v) : 1) as NivelDeTitulo;
}

function itensDe(lista: JSONContent): ItemDeLista[] {
  const itens: ItemDeLista[] = [];
  for (const filho of lista.content ?? []) {
    const item: ItemDeLista = { ...idDe(filho), trechos: [] };
    const partes: Trecho[][] = [];
    for (const parte of filho.content ?? []) {
      if (parte.type === "bulletList" || parte.type === "orderedList") {
        item.subitens = [...(item.subitens ?? []), ...itensDe(parte)];
      } else {
        partes.push(trechosDe(parte));
      }
    }
    // Etapa 3m-1: o primeiro parágrafo é o do item; os outros (Shift+Enter), os parágrafos seguintes do
    // mesmo item, na ordem (um parágrafo escrito depois dos subitens sobe para antes deles, sem perder o texto).
    const [primeiro, ...outros] = partes;
    item.trechos = primeiro ?? [];
    if (outros.length) item.maisParagrafos = outros;
    itens.push(item);
  }
  return itens;
}

/** Junta todo o texto de um nó (e dos nós dentro dele), com as marcas. */
function trechosDe(no: JSONContent): Trecho[] {
  const trechos: Trecho[] = [];
  const visitar = (n: JSONContent) => {
    if (n.type === "text" && n.text) {
      const marcas = ORDEM_DAS_MARCAS.filter((m) => n.marks?.some((x) => MARCA_DO_APUD[x.type] === m));
      const termo = n.marks?.find((x) => x.type === MARCA_DO_TERMO);
      const idioma = idiomaDosAtributos(n.marks?.find((x) => x.type === MARCA_DO_IDIOMA)?.attrs);
      trechos.push({ texto: n.text, ...(marcas.length ? { marcas } : {}), ...(termo ? { indice: termoDosAtributos(termo.attrs) } : {}), ...(idioma ? { idioma } : {}) });
    } else if (n.type === "hardBreak") {
      trechos.push({ texto: " " });
    } else if (n.type === NO_DA_CITACAO && n.attrs?.dados) {
      trechos.push({ citacao: structuredClone(n.attrs.dados as Citacao) });
    } else if (n.type === NO_DA_NOTA && n.attrs?.dados) {
      trechos.push({ nota: notaDoNo(n.attrs.dados as NotaDeRodape) });
    } else if (n.type === NO_DA_REFERENCIA_CRUZADA && typeof n.attrs?.alvo === "string" && /^[A-Za-z0-9_-]{1,64}$/.test(n.attrs.alvo)) {
      trechos.push({ referenciaCruzada: { alvo: n.attrs.alvo, ...(n.attrs.soNumero ? { soNumero: true as const } : {}) } });
    } else if (n.type === NO_DA_FORMULA && typeof n.attrs?.formula === "string" && n.attrs.formula.trim()) {
      trechos.push({ formula: n.attrs.formula, ...valeDosAtributos(n.attrs) });
    }
    n.content?.forEach(visitar);
  };
  no.content?.forEach(visitar);
  return normalizar(trechos);
}

/** Os trechos de um nó do editor. */
export const trechosDoNo = (no: { toJSON(): unknown }): Trecho[] => trechosDe(no.toJSON() as JSONContent);

/** Junta trechos de texto vizinhos com as mesmas marcas e tira os vazios. As citações, as notas, as referências cruzadas e as fórmulas ficam como estão. */
export function normalizar(trechos: Trecho[]): Trecho[] {
  const saida: Trecho[] = [];
  for (const t of trechos) {
    if (!ehTexto(t)) {
      saida.push(t);
      continue;
    }
    if (!t.texto) continue;
    const ultimo = saida[saida.length - 1];
    // 3n-2b: pedaços com termos do índice diferentes ficam separados; 3n-3b: e com idiomas diferentes.
    if (ultimo && "texto" in ultimo && (ultimo.marcas ?? []).join() === (t.marcas ?? []).join() && mesmoTermo(ultimo.indice, t.indice) && ultimo.idioma === t.idioma) ultimo.texto += t.texto;
    else saida.push({ texto: t.texto, ...(t.marcas?.length ? { marcas: [...t.marcas] } : {}), ...(t.indice ? { indice: { ...t.indice } } : {}), ...(t.idioma ? { idioma: t.idioma } : {}) });
  }
  return saida;
}

// ---------------------------------------------------------------------------
// Do Apud para o editor

/** Converte os blocos do texto no conteúdo que o editor abre. */
export function editorDosBlocos(blocos: Bloco[]): JSONContent {
  const content = blocos.map(noDoBloco);
  return { type: "doc", content: content.length ? content : [{ type: "paragraph" }] };
}

function noDoBloco(b: Bloco): JSONContent {
  const no = noSemAFolha(b);
  if (!b.deitada && !b.noEnunciado) return no;
  return { ...no, attrs: { ...no.attrs, ...(b.deitada ? { deitada: true } : {}), ...(b.noEnunciado ? { noEnunciado: true } : {}) } };
}

function noSemAFolha(b: Bloco): JSONContent {
  switch (b.tipo) {
    case "paragrafo":
      return comTexto(b.excecoes ? { type: "paragraph", attrs: { excecoes: { ...b.excecoes } } } : { type: "paragraph" }, b.trechos);
    case "titulo":
      return comTexto({ type: "heading", attrs: { level: b.nivel, ...(b.id ? { id: b.id } : {}), ...(b.doTrabalho ? { doTrabalho: true } : {}), ...(b.excecoes ? { excecoes: { ...b.excecoes } } : {}) } }, b.trechos);
    case "quebra":
      return { type: "quebraDePagina" };
    case "paginaEmBranco":
      return { type: NO_DA_PAGINA_EM_BRANCO, attrs: { contar: b.contar !== false, mostrarNumero: !!b.mostrarNumero } };
    case "epigrafe":
      return noDaEpigrafe(b);
    case "espaco":
      return { type: NO_DO_ESPACO, attrs: atributosDoTamanho(b) };
    case "referencias": {
      // As referências escritas à mão e as movidas nesta lista (5d-1b) vão com o bloco.
      const attrs = {
        ...(b.excecoes ? { excecoes: { ...b.excecoes } } : {}),
        ...(b.aMao ? { aMao: structuredClone(b.aMao) } : {}),
        ...(b.movidas ? { movidas: structuredClone(b.movidas) } : {}),
      };
      return Object.keys(attrs).length ? { type: NO_DA_LISTA_DE_REFERENCIAS, attrs } : { type: NO_DA_LISTA_DE_REFERENCIAS };
    }
    case "equacao":
      return { type: NO_DA_EQUACAO, attrs: atributosDaEquacao(b) };
    case "enunciado":
      return comTexto({ type: NO_DO_ENUNCIADO, attrs: { especie: b.especie, outro: b.outro ?? null, comNumero: b.comNumero ?? null, id: b.id ?? null } }, b.trechos);
    case "referenciaDaObra":
      return { type: NO_DA_REFERENCIA_DA_OBRA, attrs: { obra: b.obra, naLista: !!b.naLista, aMao: b.aMao ? structuredClone(b.aMao) : null } };
    case "apendice":
    case "anexo":
      return comTexto({ type: NO_DA_PARTE, attrs: { tipo: b.tipo, ...(b.id ? { id: b.id } : {}), ...(b.excecoes ? { excecoes: { ...b.excecoes } } : {}) } }, b.trechos);
    case "glossario": {
      // Sem termos, um em branco, para o editor ter onde escrever.
      const termos = b.termos.length ? b.termos : [{ termo: [], definicao: [] }];
      return {
        type: NO_DO_GLOSSARIO,
        ...(b.excecoes ? { attrs: { excecoes: { ...b.excecoes } } } : {}),
        content: termos.map((t) => ({
          type: NO_DO_TERMO,
          content: [comTexto({ type: NO_DA_PALAVRA_DO_TERMO }, t.termo), comTexto({ type: NO_DA_DEFINICAO }, t.definicao)],
        })),
      };
    }
    case "indice":
      return { type: NO_DO_INDICE, attrs: { lista: b.lista, remissivas: b.remissivas ? structuredClone(b.remissivas) : [], ...(b.excecoes ? { excecoes: { ...b.excecoes } } : {}) } };
    case "lista": {
      const lista = noDaLista(b.itens, b.sequencia);
      return b.excecoes ? { ...lista, attrs: { excecoes: { ...b.excecoes } } } : lista;
    }
    case "citacaoLonga":
      return {
        type: NO_DA_CITACAO_LONGA,
        ...(b.excecoes ? { attrs: { excecoes: { ...b.excecoes } } } : {}),
        content: (b.paragrafos.length ? b.paragrafos : [[]]).map((p) => comTexto({ type: "paragraph" }, p)),
      };
    case "figura": {
      const [titulo, ...resto] = partesDaIdentificacao(b);
      const partes = (b.partes ?? []).map((p) => comTexto({ type: NO_DA_PARTE_DA_FIGURA, attrs: { id: p.id ?? null, imagem: p.imagem } }, p.legenda ?? []));
      return {
        type: NO_DA_FIGURA,
        attrs: { id: b.id ?? null, imagem: b.imagem ?? "", porLinha: b.porLinha ?? null, especie: b.especie ?? null, largura: b.largura ?? null, duasColunas: !!b.duasColunas, fontePropria: !!b.fontePropria, tituloCurto: b.tituloCurto ?? null, ...(b.excecoes ? { excecoes: { ...b.excecoes } } : {}) },
        content: [titulo, ...partes, ...resto],
      };
    }
    case "tabela": {
      const [titulo, ...resto] = partesDaIdentificacao(b);
      const grade = gradeParaJson(b);
      return {
        type: NO_DA_TABELA,
        attrs: { id: b.id ?? null, especie: b.especie ?? null, duasColunas: !!b.duasColunas, fontePropria: !!b.fontePropria, tituloCurto: b.tituloCurto ?? null, ...(b.excecoes ? { excecoes: { ...b.excecoes } } : {}) },
        content: [titulo, grade, ...resto],
      };
    }
    case "codigo": {
      const [titulo, ...resto] = partesDaIdentificacao(b);
      return {
        type: NO_DO_CODIGO,
        attrs: {
          id: b.id ?? null,
          linguagem: b.linguagem ?? null,
          numerarLinhas: !!b.numerarLinhas,
          linhasCitadas: b.linhasCitadas ? structuredClone(b.linhasCitadas) : null,
          duasColunas: !!b.duasColunas,
          fontePropria: !!b.fontePropria, tituloCurto: b.tituloCurto ?? null,
          ...(b.excecoes ? { excecoes: { ...b.excecoes } } : {}),
        },
        content: [titulo, { type: NO_DO_TEXTO_DO_CODIGO, ...(b.codigo ? { content: [{ type: "text", text: b.codigo }] } : {}) }, ...resto],
      };
    }
    case "algoritmo": {
      const [titulo, ...resto] = partesDaIdentificacao(b);
      return {
        type: NO_DO_ALGORITMO,
        attrs: { id: b.id ?? null, numerarLinhas: !b.semNumeros, duasColunas: !!b.duasColunas, fontePropria: !!b.fontePropria, tituloCurto: b.tituloCurto ?? null, ...(b.excecoes ? { excecoes: { ...b.excecoes } } : {}) },
        content: [titulo, ...b.linhas.map((l) => comTexto({ type: NO_DA_LINHA_DO_ALGORITMO, attrs: { nivel: l.nivel, id: l.id ?? null } }, l.trechos)), ...resto],
      };
    }
  }
}

/** A grade da tabela no formato do editor (só as células que aparecem, com colspan, rowspan e o alinhamento; o fio na linha). */
export function gradeParaJson(b: GradeDaTabela): JSONContent {
  return {
    type: "table",
    content: gradeParaOEditor(b).map((linha) => ({
      type: "tableRow",
      ...(linha.fio ? { attrs: { fio: true } } : {}),
      content: linha.celulas.map((celula) => ({
        type: celula.cabecalho ? "tableHeader" : "tableCell",
        ...(celula.colunas > 1 || celula.linhas > 1 || celula.alinhamento || celula.larguras
          ? {
              attrs: {
                ...(celula.colunas > 1 ? { colspan: celula.colunas } : {}),
                ...(celula.linhas > 1 ? { rowspan: celula.linhas } : {}),
                ...(celula.alinhamento ? { alinhamento: celula.alinhamento } : {}),
                ...(celula.larguras ? { colwidth: celula.larguras } : {}),
              },
            }
          : {}),
        content: [comTexto({ type: "paragraph" }, celula.trechos)],
      })),
    })),
  };
}

/** Título, fonte e nota (sempre as três, mesmo vazias, para o editor ter onde escrever). */
function partesDaIdentificacao(b: Identificacao): JSONContent[] {
  return [
    comTexto({ type: NO_DO_TITULO_DA_ILUSTRACAO }, b.titulo),
    comTexto({ type: NO_DA_FONTE_DA_ILUSTRACAO }, b.fonte),
    comTexto({ type: NO_DA_NOTA_DA_ILUSTRACAO }, b.nota ?? []),
  ];
}

function noDaLista(itens: ItemDeLista[], sequencia: boolean): JSONContent {
  return {
    type: sequencia ? "orderedList" : "bulletList",
    // Os subitens seguem o tipo da lista de fora.
    content: itens.map((item) => ({
      type: "listItem",
      ...(item.id ? { attrs: { id: item.id } } : {}),
      content: [
        comTexto({ type: "paragraph" }, item.trechos),
        ...(item.maisParagrafos ?? []).map((p) => comTexto({ type: "paragraph" }, p)),
        ...(item.subitens?.length ? [noDaLista(item.subitens, sequencia)] : []),
      ],
    })),
  };
}

function comTexto(no: JSONContent, trechos: Trecho[]): JSONContent {
  const content = trechosNoEditor(trechos);
  return content.length ? { ...no, content } : no;
}

/** Os trechos como o editor os guarda dentro de um parágrafo. */
export function trechosNoEditor(trechos: readonly Trecho[]): JSONContent[] {
  const content: JSONContent[] = [];
  for (const t of trechos) {
    if (ehCitacao(t)) {
      content.push({ type: NO_DA_CITACAO, attrs: { dados: structuredClone(t.citacao) } });
    } else if (ehNota(t)) {
      content.push({ type: NO_DA_NOTA, attrs: { dados: structuredClone(t.nota) } });
    } else if (ehReferenciaCruzada(t)) {
      content.push({ type: NO_DA_REFERENCIA_CRUZADA, attrs: { ...t.referenciaCruzada } });
    } else if (ehFormula(t)) {
      content.push({ type: NO_DA_FORMULA, attrs: { formula: t.formula, ...(t.vale === undefined ? {} : { vale: t.vale }) } });
    } else if (t.texto) {
      const marks = [
        ...(t.marcas ?? []).map((m) => ({ type: MARCA_DO_EDITOR[m] })),
        ...(t.indice ? [{ type: MARCA_DO_TERMO, attrs: atributosDoTermo(t.indice) }] : []),
        ...(t.idioma ? [{ type: MARCA_DO_IDIOMA, attrs: { idioma: t.idioma } }] : []),
      ];
      content.push({ type: "text", text: t.texto, ...(marks.length ? { marks } : {}) });
    }
  }
  return content;
}
