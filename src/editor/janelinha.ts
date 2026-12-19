// A janelinha do ⚙ e o quadro de valores da barra (etapa 2c da v2), em funções
// puras: a conta do que mostrar e do que escrever fica aqui, testada sem
// navegador; a tela (Ajustes.tsx) só desenha.
//
// A janelinha mexe nas propriedades que a 2a deixou aceitar "só este" (modelos/
// excecoes.ts): no Parágrafo, a entrelinha, o alinhamento e o recuo da primeira
// linha; no Título, o destaque, a posição, o número, as maiúsculas e a página
// nova. Cada linha mostra o valor que vale e, ao clicar, diz o que escrever.
// Quem escreve (a exceção no bloco ou a escolha do trabalho) é a tela.

import type { Node as NoPM } from "@tiptap/pm/model";
import type { Excecoes, NivelDeTitulo, TipoDeTrabalho } from "../documento/modelo";
import { destaque } from "../perfis/valores";
import { comecaEmPaginaNova, numeraSozinho, vaiEmMaiusculas } from "../modelos/titulos";
import { deOndeVemNoBloco, descreverProcedencia, mudarSoEste, mudarTodos, propriedadesComExcecao, valorNoBloco } from "../modelos/excecoes";
import { valorEfetivo } from "../modelos/herdar";
import type { ModeloResolvido, ValorNoModelo } from "../modelos/tipos";
import { normalizar } from "../perfis/texto";
import { NO_DA_CITACAO_LONGA, NO_DA_FIGURA, NO_DA_LISTA_DE_REFERENCIAS, NO_DA_PARTE, NO_DA_TABELA, NO_DO_GLOSSARIO, NO_DO_INDICE } from "../documento/tiptap";
import { ELEMENTO_DA_NOTA, ELEMENTO_DO_QUADRO } from "../modelos/excecoes";
import type { NotaDeRodape, TamanhoDoEspaco } from "../documento/modelo";
import { mesmoTamanho } from "../documento/modelo";
import { SOB_O_TEXTO_DA_ALINEA, tamanhoDoValor, textoNaTela } from "../modelos/valores";
import { ALINHAMENTOS_DA_LEGENDA, LUGARES_DA_IDENTIFICACAO, MAIUSCULAS_DA_PARTE } from "../modelos/elementos";

/** Um bloco do texto que tem janelinha: parágrafo, título, citação longa, lista, figura, tabela (ou a nota de rodapé, que abre na janela dela). */
export interface BlocoAjustavel {
  /** O elemento na árvore: "paragrafo", "titulos.nivel2", "citacaoLonga", "listas", "ilustracoes.figura". */
  elemento: string;
  tipo: "parágrafo" | "título" | "citação longa" | "lista" | "figura" | "tabela" | "nota" | "lista de referências" | "glossário" | "índice" | "apêndice" | "anexo";
  nivel?: NivelDeTitulo;
  /** A lista é em sequência (numerada), e não com marcadores. */
  sequencia?: boolean;
  /** Quantos parágrafos a citação longa tem (a janelinha só mostra o recuo dos seguintes com 2 ou mais). */
  paragrafos?: number;
  /** A lista tem uma sub-lista dentro (a janelinha só mostra o recuo dela quando há uma, 3n-4c). */
  temSubLista?: boolean;
  excecoes?: Excecoes;
}

/** O bloco de nível mais alto do editor, se tem janelinha (parágrafo, título, citação longa, lista, figura ou tabela). */
export function blocoAjustavel(no: NoPM | null | undefined): BlocoAjustavel | null {
  if (!no) return null;
  const excecoes = (no.attrs.excecoes as Excecoes | null) ?? undefined;
  if (no.type.name === "paragraph") return { elemento: "paragrafo", tipo: "parágrafo", excecoes };
  if (no.type.name === NO_DA_CITACAO_LONGA) return { elemento: "citacaoLonga", tipo: "citação longa", paragrafos: no.childCount, excecoes };
  if (no.type.name === "bulletList" || no.type.name === "orderedList") return { elemento: "listas", tipo: "lista", sequencia: no.type.name === "orderedList", temSubLista: temSubLista(no), excecoes };
  if (no.type.name === NO_DA_FIGURA) return { elemento: "ilustracoes.figura", tipo: "figura", excecoes };
  // O quadro feito como tabela (3l-1) tem a janelinha da tabela, com o elemento dele.
  if (no.type.name === NO_DA_TABELA) return { elemento: no.attrs.especie === "quadro" ? ELEMENTO_DO_QUADRO : "ilustracoes.tabela", tipo: "tabela", excecoes };
  if (no.type.name === "heading") {
    const nivel = no.attrs.level as NivelDeTitulo;
    return { elemento: `titulos.nivel${nivel}`, tipo: "título", nivel, excecoes };
  }
  // Etapa 3g-2: a janelinha essencial das partes de depois do texto (só "Começar em página nova"; o resto, no painel).
  if (no.type.name === NO_DA_LISTA_DE_REFERENCIAS) return { elemento: "referencias", tipo: "lista de referências", excecoes };
  if (no.type.name === NO_DO_GLOSSARIO) return { elemento: "depois.glossario", tipo: "glossário", excecoes };
  // 3n-4c-2: o índice remissivo tem o "Começar em página nova"; a lista e as remissivas ficam na barra dele.
  if (no.type.name === NO_DO_INDICE) return { elemento: "depois.indice", tipo: "índice", excecoes };
  if (no.type.name === NO_DA_PARTE) return no.attrs.tipo === "anexo" ? { elemento: "depois.anexo", tipo: "anexo", excecoes } : { elemento: "depois.apendice", tipo: "apêndice", excecoes };
  return null;
}

/** A lista tem outra lista dentro de algum item (a sub-lista). */
function temSubLista(lista: NoPM): boolean {
  let achou = false;
  lista.descendants((n) => {
    if (n !== lista && (n.type.name === "bulletList" || n.type.name === "orderedList")) achou = true;
    return !achou;
  });
  return achou;
}

/** A nota de rodapé selecionada no texto, como bloco ajustável (os ajustes dela ficam na janela da nota). */
export function blocoDaNota(nota: NotaDeRodape | null | undefined): BlocoAjustavel {
  return { elemento: ELEMENTO_DA_NOTA, tipo: "nota", excecoes: nota?.excecoes ?? undefined };
}

/** Os blocos que se escrevem no feminino: "esta lista", "desta tabela". */
const FEMININOS: ReadonlyArray<BlocoAjustavel["tipo"]> = ["citação longa", "lista", "figura", "tabela", "nota", "lista de referências"];
/** O Quadro feito como tabela (3l-1): tem a janelinha da tabela, mas é "o quadro" (etapa 3l-2). */
export const ehQuadro = (b: Partial<Pick<BlocoAjustavel, "elemento">>) => b.elemento === ELEMENTO_DO_QUADRO;
export const ehFeminino = (b: Pick<BlocoAjustavel, "tipo"> & Partial<Pick<BlocoAjustavel, "elemento">>) => FEMININOS.includes(b.tipo) && !ehQuadro(b);
/** A palavra do bloco nas frases: "parágrafo", "tabela", "quadro", "nota". */
export const palavraDoBloco = (b: Pick<BlocoAjustavel, "tipo"> & Partial<Pick<BlocoAjustavel, "elemento">>) => (b.tipo === "nota" ? "nota" : ehQuadro(b) ? "quadro" : b.tipo);

/** "Parágrafo", "Título 2", "Citação longa", "Lista", "Figura", "Tabela", "Nota de rodapé". */
export function nomeDoBloco(b: BlocoAjustavel): string {
  switch (b.tipo) {
    case "parágrafo":
      return "Parágrafo";
    case "citação longa":
      return "Citação longa";
    case "título":
      return `Título ${b.nivel}`;
    case "lista":
      return "Lista";
    case "figura":
      return "Figura";
    case "tabela":
      return ehQuadro(b) ? "Quadro" : "Tabela";
    case "nota":
      return "Nota de rodapé";
    case "lista de referências":
      return "Lista de referências";
    case "glossário":
      return "Glossário";
    case "índice":
      return "Índice remissivo";
    case "apêndice":
      return "Apêndice";
    case "anexo":
      return "Anexo";
  }
}

/** "deste parágrafo", "desta citação longa": para as frases da janelinha. */
export function desteBloco(b: BlocoAjustavel): string {
  return `${ehFeminino(b) ? "desta" : "deste"} ${palavraDoBloco(b)}`;
}

// ---------------------------------------------------------------------------
// O destaque (negrito, itálico, sublinhado, maiúsculas) como interruptores

export type ParteDoDestaque = "maiúsculas" | "negrito" | "itálico" | "sublinhado";

/** O destaque como texto ("negrito, itálico"), ligando ou desligando uma parte. "normal" quando não sobra nenhuma. */
export function alternarDestaque(texto: string, parte: ParteDoDestaque, ligar: boolean): string {
  const lido = destaque().ler(texto, "destaque");
  const v = lido.ok && lido.valor.tipo === "destaque" ? lido.valor : { maiusculas: false, negrito: false, italico: false, sublinhado: false };
  const estado: Record<ParteDoDestaque, boolean> = { maiúsculas: v.maiusculas, negrito: v.negrito, itálico: v.italico, sublinhado: v.sublinhado };
  estado[parte] = ligar;
  const partes = (["maiúsculas", "negrito", "itálico", "sublinhado"] as const).filter((p) => estado[p]);
  return partes.length ? partes.join(", ") : "normal";
}

function partesDoDestaque(v: ValorNoModelo | undefined): Record<ParteDoDestaque, boolean> {
  const d = v?.valor.tipo === "destaque" ? v.valor : undefined;
  return { maiúsculas: !!d?.maiusculas, negrito: !!d?.negrito, itálico: !!d?.italico, sublinhado: !!d?.sublinhado };
}

// ---------------------------------------------------------------------------
// As linhas da janelinha

/** O que escrever: uma ou mais propriedades (ligar as maiúsculas mexe em duas). */
export type Escrita = Array<[propriedade: string, escrito: string]>;

export interface OpcaoDaLinha {
  rotulo: string;
  /** Este é o valor que vale agora. */
  ativa: boolean;
  /** O que a escolha escreve. Nas chaves (liga/desliga), é o contrário do que vale agora. */
  escrita: Escrita;
  /**
   * Escreve sempre em "todos os iguais" deste elemento, qualquer que seja o
   * "Aplicar a" (a fonte e o tamanho valem para o trabalho todo: "texto").
   */
  todosEm?: string;
}

/** Um campo do "Personalizar…" (4b-5, decisão 18): a propriedade que ele escreve e o valor de agora. */
export interface CampoDoPersonalizar {
  rotulo: string;
  propriedade: string;
  /** O valor que vale agora, como o modelo o escreve ("1,25 cm", "meia linha"). */
  valor: string;
  /**
   * A unidade que completa um número sozinho, como o Word faz ("4" vira "4 cm";
   * no espaço, "2" vira "2 linhas", como o "Outro…" do Espaço e o painel completo).
   * Sem ela, o número sozinho vai como está e o modelo diz se serve.
   */
  unidade?: "cm" | "pt" | "linha";
  /** Como o valor vira escrita, quando não é só "propriedade = valor" (a fonte do trabalho escreve o par "fonte e tamanho"). */
  escrever?: (texto: string) => Escrita;
}

/**
 * O "Personalizar…" de uma linha de botões: qualquer valor que o modelo aceite
 * (a decisão 18: a lista traz os valores comuns, e Personalizar aceita o resto).
 */
export interface PersonalizarDaLinha {
  campos: CampoDoPersonalizar[];
  /** Como escrever, em exemplos ("1,5 cm, 2 cm"). */
  exemplos: string;
  /** Nenhum botão da linha acende: o valor de agora é um valor da pessoa. */
  ativo: boolean;
  /** O valor de agora, em palavras, para o botão ("6 pt"). */
  resumo: string;
}

export interface LinhaDaJanelinha {
  rotulo: string;
  /** "opcoes": um botão por valor; "chave": um interruptor. */
  forma: "opcoes" | "chave";
  opcoes: OpcaoDaLinha[];
  /** O "Personalizar…" da linha (só nas linhas de medida e de espaço). */
  personalizar?: PersonalizarDaLinha;
  /** As propriedades que a linha mexe (para saber se o bloco tem exceção nela). */
  propriedades: string[];
  /** O bloco tem uma exceção "só este" em alguma dessas propriedades. */
  deExcecao: boolean;
  /** A linha vale para o trabalho todo (a fonte e o tamanho), fora do "Aplicar a". */
  doTrabalho?: boolean;
  /** As linhas seguidas com o mesmo grupo ficam sob um subtítulo ("Legenda", 3n-4c). */
  grupo?: string;
}

export type AplicarA = "todos" | "este";

const temExcecao = (excecoes: Excecoes | undefined, propriedade: string) =>
  !!excecoes && Object.keys(excecoes).some((k) => normalizar(k) === normalizar(propriedade));

function opcoes(rotulo: string, propriedade: string, escolhas: Array<{ rotulo: string; escrito: string; ativa: boolean }>): Omit<LinhaDaJanelinha, "deExcecao"> {
  return {
    rotulo,
    forma: "opcoes",
    propriedades: [propriedade],
    opcoes: escolhas.map((e) => ({ rotulo: e.rotulo, ativa: e.ativa, escrita: [[propriedade, e.escrito]] })),
  };
}

/** Põe o "Personalizar…" na linha: ele acende quando nenhum botão acende. */
export function comPersonalizar<L extends Omit<LinhaDaJanelinha, "deExcecao">>(linha: L, campos: CampoDoPersonalizar[], exemplos: string): L {
  const resumo = resumoDosCampos(campos);
  return { ...linha, personalizar: { campos, exemplos, ativo: !linha.opcoes.some((o) => o.ativa), resumo } };
}

/** "6 pt"; com dois campos de valores diferentes, "antes 6 pt, depois 1 linha". */
function resumoDosCampos(campos: CampoDoPersonalizar[]): string {
  if (campos.length === 1 || campos.every((c) => c.valor === campos[0].valor)) return campos[0].valor;
  return campos.map((c) => `${c.rotulo.toLocaleLowerCase("pt-BR")} ${c.valor}`).join(", ");
}

/** O número sozinho ganha a unidade do campo; o resto vai como a pessoa escreveu. */
export function completarComUnidade(escrito: string, unidade?: "cm" | "pt" | "linha"): string {
  const t = escrito.trim();
  if (!unidade || !/^\d+(?:[.,]\d+)?$/.test(t)) return t;
  if (unidade === "linha") return `${t} ${Number(t.replace(",", ".")) < 2 ? "linha" : "linhas"}`;
  return `${t} ${unidade}`;
}

/**
 * O que o "Personalizar…" escreve: um campo por propriedade, na ordem.
 * Campo vazio fica de fora; sem nenhum preenchido, devolve o motivo.
 */
export function escritaDoPersonalizar(p: PersonalizarDaLinha, escritos: string[]): { ok: true; escrita: Escrita } | { ok: false; erro: string } {
  const escrita: Escrita = [];
  p.campos.forEach((c, i) => {
    const t = (escritos[i] ?? "").trim();
    if (!t) return;
    const completo = completarComUnidade(t, c.unidade);
    if (c.escrever) escrita.push(...c.escrever(completo));
    else escrita.push([c.propriedade, completo]);
  });
  return escrita.length ? { ok: true, escrita } : { ok: false, erro: `Escreva o valor, como ${p.exemplos}.` };
}

/** O tamanho de um espaço do modelo (linhas ou pontos), ou undefined se o valor não é um espaço. */
function tamanhoDoEspacoDe(valor: ValorNoModelo["valor"] | undefined): TamanhoDoEspaco | undefined {
  if (!valor) return undefined;
  try {
    return tamanhoDoValor(valor as Parameters<typeof tamanhoDoValor>[0]);
  } catch {
    return undefined;
  }
}

export const ehEsteTamanho = (valor: ValorNoModelo["valor"] | undefined, t: TamanhoDoEspaco) => {
  const atual = tamanhoDoEspacoDe(valor);
  return !!atual && mesmoTamanho(atual, t);
};

/** Os tamanhos de espaço que têm botão (nenhum, meia linha, uma linha): o resto é do "Personalizar…". */
export const TAMANHOS_COM_BOTAO: Array<{ rotulo: string; escrito: string; tamanho: TamanhoDoEspaco }> = [
  { rotulo: "Nenhum", escrito: "nenhum", tamanho: { linhas: 0 } },
  { rotulo: "Meia linha", escrito: "meia linha", tamanho: { linhas: 0.5 } },
  { rotulo: "1 linha", escrito: "1 linha", tamanho: { linhas: 1 } },
];

/** "Espaço antes" ou "depois" como o campo do "Personalizar…" mostra: o texto do modelo, ou "nenhum". */
const textoDoEspaco = (v: ValorNoModelo | undefined) => (v ? textoNaTela("espaço", v.texto) : "nenhum");

function chave(rotulo: string, propriedades: string[], ligada: boolean, escrita: Escrita): Omit<LinhaDaJanelinha, "deExcecao"> {
  return { rotulo, forma: "chave", propriedades, opcoes: [{ rotulo, ativa: ligada, escrita }] };
}

/** Os alinhamentos da legenda como os botões os escrevem. */
const NOME_DO_ALINHAMENTO: Record<(typeof ALINHAMENTOS_DA_LEGENDA)[number], string> = { "à esquerda": "À esquerda", centralizado: "Centralizado", "à direita": "À direita" };

/** O valor do "fios" que tira os fios das laterais (o que a ABNT pede). */
const FIOS_SEM_LATERAIS = "acima e abaixo do cabeçalho e no fim, sem fios nas laterais";

/** O espaçamento entre linhas como o campo do "Personalizar…" mostra: "simples", "1,15", "duplo". */
export const textoDaEntrelinha = (numero: number | undefined) =>
  numero === undefined ? "" : numero === 1 ? "simples" : numero === 2 ? "duplo" : String(numero).replace(".", ",");

/** "Entrelinha" (o espaçamento entre linhas): simples, 1,5 e duplo; o "Personalizar…" aceita os múltiplos de 1 a 3 (1,15, 1,25…), como o Word. */
function linhaDeEntrelinha(entrelinha: ValorNoModelo["valor"] | undefined): Omit<LinhaDaJanelinha, "deExcecao"> {
  const numero = entrelinha?.tipo === "espacamento" ? entrelinha.numero : undefined;
  return comPersonalizar(
    opcoes("Entrelinha", "entrelinha", [
      { rotulo: "1", escrito: "simples", ativa: numero === 1 },
      { rotulo: "1,5", escrito: "1,5", ativa: numero === 1.5 },
      { rotulo: "2", escrito: "duplo", ativa: numero === 2 },
    ]),
    [{ rotulo: "Entrelinha", propriedade: "entrelinha", valor: textoDaEntrelinha(numero) }],
    "1,15, 1,25",
  );
}

/**
 * "Espaço antes e depois": as duas propriedades juntas. Botões: nenhum, meia
 * linha e uma linha (o botão só acende quando as duas valem o mesmo). Desde a
 * 4b-5, o "Personalizar…" aceita qualquer espaço (linhas, meia linha, pontos),
 * antes e depois separados.
 */
function linhaDeEspacoAntesEDepois(antes: ValorNoModelo | undefined, depois: ValorNoModelo | undefined): Omit<LinhaDaJanelinha, "deExcecao"> {
  const linha = {
    rotulo: "Espaço antes e depois",
    forma: "opcoes" as const,
    propriedades: ["espaço antes", "espaço depois"],
    opcoes: TAMANHOS_COM_BOTAO.map((t) => ({
      rotulo: t.rotulo,
      ativa: ehEsteTamanho(antes?.valor, t.tamanho) && ehEsteTamanho(depois?.valor, t.tamanho),
      escrita: [["espaço antes", t.escrito], ["espaço depois", t.escrito]] as Escrita,
    })),
  };
  return comPersonalizar(
    linha,
    [
      { rotulo: "Antes", propriedade: "espaço antes", valor: textoDoEspaco(antes), unidade: "linha" },
      { rotulo: "Depois", propriedade: "espaço depois", valor: textoDoEspaco(depois), unidade: "linha" },
    ],
    "meia linha, 1,5 linha, 6 pt",
  );
}

/** Uma linha de botões de medida em cm com o "Personalizar…" (recuos). */
function linhaDeRecuo(rotulo: string, propriedade: string, valor: ValorNoModelo | undefined, botoes: Array<{ rotulo: string; escrito: string; ativa: boolean }>): Omit<LinhaDaJanelinha, "deExcecao"> {
  return comPersonalizar(opcoes(rotulo, propriedade, botoes), [{ rotulo, propriedade, valor: valor?.texto ?? "nenhum", unidade: "cm" }], "1,5 cm, 2 cm, nenhum");
}

/** Uma linha de botões de tamanho da letra com o "Personalizar…" (pontos). */
function linhaDeTamanho(propriedade: string, valor: ValorNoModelo | undefined, tamanhos: number[]): Omit<LinhaDaJanelinha, "deExcecao"> {
  const pt = valor?.valor.tipo === "medida" ? valor.valor.numero : undefined;
  return comPersonalizar(
    opcoes("Tamanho", propriedade, tamanhos.map((n) => ({ rotulo: String(n), escrito: `${n} pt`, ativa: pt === n }))),
    [{ rotulo: "Tamanho", propriedade, valor: valor?.texto ?? "", unidade: "pt" }],
    "10,5 pt, 13 pt",
  );
}

/**
 * As linhas da janelinha de um bloco. Em "este", mostra o valor que vale para o
 * bloco (com a exceção dele); em "todos", o do elemento, sem a exceção do bloco:
 * cada modo mostra o que ele mesmo vai mudar.
 */
export function linhasDaJanelinha(modelo: ModeloResolvido, tipoDeTrabalho: TipoDeTrabalho, bloco: BlocoAjustavel, aplicarA: AplicarA): LinhaDaJanelinha[] {
  const ex = aplicarA === "este" ? bloco.excecoes : undefined;
  const v = (propriedade: string) => valorNoBloco(modelo, bloco.elemento, propriedade, ex);
  const opcao = (propriedade: string) => {
    const x = v(propriedade)?.valor;
    return x?.tipo === "opcao" ? x.valor : undefined;
  };

  const linhas: Array<Omit<LinhaDaJanelinha, "deExcecao">> = [];
  if (bloco.tipo === "parágrafo") {
    linhas.push(linhaDeEntrelinha(v("entrelinha")?.valor));
    const alinhamento = opcao("alinhamento");
    linhas.push(
      opcoes("Alinhamento", "alinhamento", [
        { rotulo: "À esquerda", escrito: "à esquerda", ativa: alinhamento === "à esquerda" },
        { rotulo: "Justificado", escrito: "justificado", ativa: alinhamento === "justificado" },
        { rotulo: "Centralizado", escrito: "centralizado", ativa: alinhamento === "centralizado" },
        { rotulo: "À direita", escrito: "à direita", ativa: alinhamento === "à direita" },
      ]),
    );
    const recuoDaPrimeira = v("recuo da primeira linha");
    const recuo = recuoDaPrimeira?.valor;
    const semRecuo = recuo?.tipo === "medida" && recuo.numero === 0;
    // "Sim" é o recuo do texto (o que a norma pede). Um recuo de outra medida é da pessoa: acende o "Personalizar…".
    const doTexto = valorEfetivo(modelo, "texto", "recuo da primeira linha");
    const comRecuo = !semRecuo && (recuoDaPrimeira?.texto === doTexto?.texto || recuoDaPrimeira?.texto === "como no texto");
    linhas.push(
      linhaDeRecuo("Recuo da primeira linha", "recuo da primeira linha", recuoDaPrimeira, [
        { rotulo: "Sim", escrito: "como no texto", ativa: comRecuo },
        { rotulo: "Não", escrito: "nenhum", ativa: !!semRecuo },
      ]),
    );
    // 3n-4c (ideia 15): o espaço antes e depois do parágrafo, com "só este" desde a 3n-2c.
    linhas.push(linhaDeEspacoAntesEDepois(v("espaço antes"), v("espaço depois")));
    linhas.push(...linhasDaFonte(modelo));
  } else if (bloco.tipo === "citação longa") {
    const medida = (propriedade: string) => {
      const x = v(propriedade)?.valor;
      return x?.tipo === "medida" ? x.numero : undefined;
    };
    linhas.push(linhaDeTamanho("tamanho", v("tamanho"), [9, 10, 11, 12]));
    linhas.push(linhaDeEntrelinha(v("entrelinha")?.valor));
    const recuo = medida("recuo à esquerda");
    linhas.push(
      linhaDeRecuo("Recuo à esquerda", "recuo à esquerda", v("recuo à esquerda"), [
        { rotulo: "4 cm", escrito: "4 cm", ativa: recuo === 4 },
        { rotulo: "2 cm", escrito: "2 cm", ativa: recuo === 2 },
        { rotulo: "1,27 cm", escrito: "1,27 cm", ativa: recuo === 1.27 },
        { rotulo: "Nenhum", escrito: "0 cm", ativa: recuo === 0 },
      ]),
    );
    // Etapa 3m-2 (escolha do Francisco): o recuo dos parágrafos seguintes só aparece quando a citação tem 2 ou mais
    // parágrafos, como a de uma lei; numa citação de um parágrafo ele não faria efeito.
    if ((bloco.paragrafos ?? 1) >= 2) {
      const seguintes = medida("recuo dos parágrafos seguintes");
      linhas.push(
        linhaDeRecuo("Recuo dos parágrafos seguintes", "recuo dos parágrafos seguintes", v("recuo dos parágrafos seguintes"), [
          { rotulo: "Nenhum", escrito: "0 cm", ativa: seguintes === 0 },
          { rotulo: "1,25 cm", escrito: "1,25 cm", ativa: seguintes === 1.25 },
          { rotulo: "1,27 cm", escrito: "1,27 cm", ativa: seguintes === 1.27 },
          { rotulo: "2 cm", escrito: "2 cm", ativa: seguintes === 2 },
        ]),
      );
    }
    const alinhamento = opcao("alinhamento");
    linhas.push(
      opcoes("Alinhamento", "alinhamento", [
        { rotulo: "À esquerda", escrito: "à esquerda", ativa: alinhamento === "à esquerda" },
        { rotulo: "Justificado", escrito: "justificado", ativa: alinhamento === "justificado" },
      ]),
    );
    linhas.push(linhaDeEspacoAntesEDepois(v("espaço antes"), v("espaço depois")));
  } else if (bloco.tipo === "lista") {
    const medida = (propriedade: string) => {
      const x = v(propriedade)?.valor;
      return x?.tipo === "medida" ? x.numero : undefined;
    };
    // O marcador é um molde: "a)" (letras), "1." (números) ou um sinal fixo ("•").
    const propriedadeDoMarcador = bloco.sequencia ? "marcador em sequência" : "marcador sem sequência";
    const marcador = v(propriedadeDoMarcador)?.texto;
    const marcadores = bloco.sequencia ? ["1.", "1)", "a)"] : ["•", "–", "a)"];
    linhas.push(opcoes("Marcador", propriedadeDoMarcador, marcadores.map((m) => ({ rotulo: m, escrito: m, ativa: marcador === m }))));
    linhas.push(linhaDeEntrelinha(v("entrelinha")?.valor));
    const recuo = medida("recuo à esquerda");
    linhas.push(
      linhaDeRecuo("Recuo à esquerda", "recuo à esquerda", v("recuo à esquerda"), [
        { rotulo: "Nenhum", escrito: "0 cm", ativa: recuo === 0 },
        { rotulo: "1,25 cm", escrito: "1,25 cm", ativa: recuo === 1.25 },
        { rotulo: "2 cm", escrito: "2 cm", ativa: recuo === 2 },
      ]),
    );
    // 3n-4c: o recuo da sub-lista só aparece quando a lista tem uma (como o recuo dos parágrafos seguintes da citação). Com
    // "sob o texto da alínea" o valor é uma palavra: o botão acende pelo texto, e não pelo número.
    if (bloco.temSubLista) {
      const subLista = v("recuo a mais da sub-lista");
      const dela = subLista?.valor.tipo === "medida" ? subLista.valor.numero : undefined;
      linhas.push(
        linhaDeRecuo("Recuo da sub-lista", "recuo a mais da sub-lista", subLista, [
          { rotulo: "Sob o texto", escrito: SOB_O_TEXTO_DA_ALINEA, ativa: subLista?.texto === SOB_O_TEXTO_DA_ALINEA },
          { rotulo: "1,25 cm", escrito: "1,25 cm", ativa: dela === 1.25 },
          { rotulo: "2 cm", escrito: "2 cm", ativa: dela === 2 },
        ]),
      );
    }
    const alinhamento = opcao("alinhamento");
    linhas.push(
      opcoes("Alinhamento", "alinhamento", [
        { rotulo: "À esquerda", escrito: "à esquerda", ativa: alinhamento === "à esquerda" },
        { rotulo: "Justificado", escrito: "justificado", ativa: alinhamento === "justificado" },
      ]),
    );
  } else if (bloco.tipo === "figura" || bloco.tipo === "tabela") {
    const posicao = opcao("posição");
    linhas.push(
      opcoes("Posição", "posição", [
        { rotulo: "Centralizada", escrito: "centralizada", ativa: posicao === "centralizada" },
        { rotulo: "À esquerda", escrito: "à esquerda", ativa: posicao === "à esquerda" },
      ]),
    );
    if (bloco.tipo === "tabela") {
      const fios = opcao("fios");
      linhas.push(
        opcoes("Fios", "fios", [
          { rotulo: "Todos os fios", escrito: "todos os fios", ativa: fios === "todos os fios" },
          { rotulo: "Sem fios laterais", escrito: FIOS_SEM_LATERAIS, ativa: fios === FIOS_SEM_LATERAIS },
        ]),
      );
      linhas.push(linhaDeTamanho("tamanho", v("tamanho"), [10, 11, 12]));
    }
    linhas.push(linhaDeEspacoAntesEDepois(v("espaço antes"), v("espaço depois")));
    // 3n-4c (3n-2a): a identificação e os alinhamentos dela e da fonte, num grupo "Legenda" (escolha do Francisco).
    const lugar = opcao("lugar da identificação");
    const alinhamentos = (rotulo: string, propriedade: string) => {
      const atual = opcao(propriedade);
      return opcoes(rotulo, propriedade, ALINHAMENTOS_DA_LEGENDA.map((a) => ({ rotulo: NOME_DO_ALINHAMENTO[a], escrito: a, ativa: atual === a })));
    };
    const identificacao = opcoes("Identificação", "lugar da identificação", LUGARES_DA_IDENTIFICACAO.map((l) => ({ rotulo: l === "em cima" ? "Em cima" : "Embaixo", escrito: l, ativa: lugar === l })));
    for (const l of [identificacao, alinhamentos("Alinhar a identificação", "alinhamento da identificação"), alinhamentos("Alinhar a fonte", "alinhamento da fonte")]) linhas.push({ ...l, grupo: "Legenda" });
  } else if (bloco.tipo === "lista de referências" || bloco.tipo === "glossário" || bloco.tipo === "índice" || bloco.tipo === "apêndice" || bloco.tipo === "anexo") {
    // Só a página nova (o painel completo tem o resto). A lista de referências tem o "menos em artigo" da ABNT.
    const atual = v("página nova")?.texto;
    const escolhas = [
      { rotulo: "Sim", escrito: "sim", ativa: atual === "sim" },
      { rotulo: "Não", escrito: "não", ativa: atual === "não" },
      ...(bloco.tipo === "lista de referências" ? [{ rotulo: "Menos em artigo", escrito: "menos em artigo", ativa: atual === "menos em artigo" }] : []),
    ];
    linhas.push(opcoes("Começar em página nova", "página nova", escolhas));
    // 3n-4b: a folha que separa os apêndices (ou os anexos) tem o caminho curto aqui; o texto e o número dela
    // ficam em "Mais opções…". Vale para todos os apêndices (a regra não tem "só este").
    if (bloco.tipo === "apêndice" || bloco.tipo === "anexo") {
      const separa = v("folha que separa")?.texto === "sim";
      // O rótulo diz que vale para todos (a regra não tem "só este"): a escolha vai sempre para "todos os iguais".
      const rotulo = bloco.tipo === "anexo" ? "Folha que separa os anexos" : "Folha que separa os apêndices";
      const linha = chave(rotulo, ["folha que separa"], separa, [["folha que separa", separa ? "não" : "sim"]]);
      linha.opcoes[0].todosEm = bloco.elemento;
      linhas.push(linha);
      // 3n-4c (3n-2b, decisão 38, item 4): as maiúsculas do título, no título todo ou só no rótulo. Também vale para todos.
      const maiusculas = v("maiúsculas")?.texto;
      const daParte = opcoes(
        bloco.tipo === "anexo" ? "Maiúsculas nos anexos" : "Maiúsculas nos apêndices",
        "maiúsculas",
        MAIUSCULAS_DA_PARTE.map((m) => ({ rotulo: m === "no título todo" ? "No título todo" : "Só no rótulo", escrito: m, ativa: maiusculas === m })),
      );
      linhas.push({ ...daParte, opcoes: daParte.opcoes.map((o) => ({ ...o, todosEm: bloco.elemento })) });
    }
  } else if (bloco.tipo === "nota") {
    linhas.push(linhaDeTamanho("tamanho", v("tamanho"), [9, 10, 11, 12]));
    linhas.push(linhaDeEntrelinha(v("entrelinha")?.valor));
  } else {
    const nivel = bloco.nivel!;
    const d = v("destaque");
    const partes = partesDoDestaque(d);
    const textoDoDestaque = d?.texto ?? "normal";
    for (const [rotulo, parte] of [
      ["Negrito", "negrito"],
      ["Itálico", "itálico"],
      ["Sublinhado", "sublinhado"],
    ] as const) {
      linhas.push(chave(rotulo, ["destaque"], partes[parte], [["destaque", alternarDestaque(textoDoDestaque, parte, !partes[parte])]]));
    }
    const posicao = opcao("posição");
    linhas.push(
      opcoes("Posição", "posição", [
        { rotulo: "À esquerda", escrito: "à esquerda", ativa: posicao === "à esquerda" },
        { rotulo: "Centralizado", escrito: "centralizado", ativa: posicao === "centralizado" },
        { rotulo: "Com recuo", escrito: "com recuo", ativa: posicao === "com recuo" },
      ]),
    );
    // 3n-4c (ideia 16): o tamanho da letra deste nível de título, com "só este" desde a 3n-2c.
    linhas.push(linhaDeTamanho("tamanho", v("tamanho"), [12, 14, 16, 18]));
    const numerado = numeraSozinho(modelo, nivel, ex);
    linhas.push(chave("Numerar sozinho", ["numerar sozinho"], numerado, [["numerar sozinho", numerado ? "não" : "sim"]]));
    const maiusculas = vaiEmMaiusculas(modelo, nivel, ex);
    // Ligar as maiúsculas também põe "maiúsculas" no destaque, se ele não tem: sem isso, o botão não faria nada.
    const ligarMaiusculas: Escrita = [["maiúsculas sozinho", "sim"]];
    if (!partes["maiúsculas"]) ligarMaiusculas.push(["destaque", alternarDestaque(textoDoDestaque, "maiúsculas", true)]);
    linhas.push(chave("Maiúsculas sozinho", ["maiúsculas sozinho", "destaque"], maiusculas, maiusculas ? [["maiúsculas sozinho", "não"]] : ligarMaiusculas));
    const paginaNova = comecaEmPaginaNova(modelo, nivel, tipoDeTrabalho, ex);
    linhas.push(chave("Começar em página nova", ["página nova"], paginaNova, [["página nova", paginaNova ? "não" : "sim"]]));
  }
  return linhas.map((l) => ({ ...l, deExcecao: l.propriedades.some((p) => temExcecao(bloco.excecoes, p)) }));
}

// ---------------------------------------------------------------------------
// A fonte e o tamanho do trabalho (etapa 3b): no ⚙ do parágrafo e nas Configurações

/** As fontes que o Apud oferece: as mais usadas em trabalhos científicos, todas com reserva de mesmas medidas no PDF. */
export const FONTES_DO_TRABALHO = ["Times New Roman", "Arial", "Calibri", "Georgia"] as const;
export const TAMANHOS_DO_TRABALHO = [10, 11, 12, 13, 14] as const;

/**
 * As duas linhas "Fonte" e "Tamanho", que valem para o trabalho todo (o
 * elemento Texto, em "todos os iguais"). Na APA, a fonte e o tamanho são
 * escolhidos juntos ("Calibri 11 pt"): trocar a fonte leva o tamanho que a APA
 * pede para ela, e trocar o tamanho escreve o par com a fonte de agora (fora
 * das opções da APA, com aviso). Na ABNT, cada um é escrito sozinho.
 */
export function linhasDaFonte(modelo: ModeloResolvido): LinhaDaJanelinha[] {
  const fonte = valorEfetivo(modelo, "texto", "fonte")?.texto ?? "";
  const t = valorEfetivo(modelo, "texto", "tamanho")?.valor;
  const tamanho = t?.tipo === "medida" ? t.numero : undefined;
  const propriedades = propriedadesDaFonteDoTrabalho(modelo);
  const linhaDaFonte: LinhaDaJanelinha = {
    rotulo: "Fonte",
    forma: "opcoes",
    propriedades,
    deExcecao: false,
    doTrabalho: true,
    opcoes: FONTES_DO_TRABALHO.map((f) => ({ rotulo: f, ativa: normalizar(f) === normalizar(fonte), escrita: escritaDaFonteDoTrabalho(modelo, f), todosEm: "texto" })),
  };
  const linhaDoTamanho: LinhaDaJanelinha = {
    rotulo: "Tamanho",
    forma: "opcoes",
    propriedades,
    deExcecao: false,
    doTrabalho: true,
    opcoes: TAMANHOS_DO_TRABALHO.map((n) => ({ rotulo: String(n), ativa: tamanho === n, escrita: escritaDoTamanhoDoTrabalho(modelo, `${n} pt`), todosEm: "texto" })),
  };
  // O tamanho que não tem botão (10,5 pt, 13,5 pt…) vale pelo "Personalizar…"; na APA, escreve o par com a fonte de agora.
  return [
    linhaDaFonte,
    comPersonalizar(
      linhaDoTamanho,
      [
        {
          rotulo: "Tamanho",
          propriedade: propriedades[0],
          valor: valorEfetivo(modelo, "texto", "tamanho")?.texto ?? "",
          unidade: "pt",
          escrever: (texto) => escritaDoTamanhoDoTrabalho(modelo, texto),
        },
      ],
      "10,5 pt, 13 pt",
    ),
  ];
}

/** O par "fonte e tamanho" que a norma escolhe junto (a APA), se o modelo tem. */
function paresDaNorma(modelo: ModeloResolvido) {
  const par = modelo.atalhos.get("texto")?.get("fonte e tamanho");
  return { par, pares: par?.situacao.tipo === "escolha" ? par.situacao.opcoes : [] };
}

/** As propriedades que a fonte e o tamanho do trabalho escrevem: o par na APA, cada uma sozinha na ABNT. */
export function propriedadesDaFonteDoTrabalho(modelo: ModeloResolvido): string[] {
  return paresDaNorma(modelo).par ? ["fonte e tamanho"] : ["fonte", "tamanho"];
}

/**
 * O que escrever para trocar a fonte do trabalho. Na APA, a fonte leva o tamanho que a norma pede para ela
 * ("Calibri 11 pt"); na ABNT, só a fonte.
 */
export function escritaDaFonteDoTrabalho(modelo: ModeloResolvido, fonte: string): Escrita {
  const { par, pares } = paresDaNorma(modelo);
  if (!par) return [["fonte", fonte]];
  const t = valorEfetivo(modelo, "texto", "tamanho")?.valor;
  const tamanho = t?.tipo === "medida" ? t.numero : undefined;
  const daNorma = pares.find((x) => normalizar(x).startsWith(normalizar(fonte) + " "));
  return [["fonte e tamanho", daNorma ?? `${fonte} ${String(tamanho ?? 12).replace(".", ",")} pt`]];
}

/** O que escrever para trocar o tamanho do trabalho ("12 pt"): na APA, o par com a fonte de agora. */
export function escritaDoTamanhoDoTrabalho(modelo: ModeloResolvido, tamanho: string): Escrita {
  const { par } = paresDaNorma(modelo);
  const fonte = valorEfetivo(modelo, "texto", "fonte")?.texto ?? "";
  return par ? [["fonte e tamanho", `${fonte} ${tamanho}`]] : [["tamanho", tamanho]];
}

/** As propriedades em que o bloco tem exceção, com o nome que a pessoa lê ("alinhamento", "página nova"). */
export function excecoesDoBloco(bloco: BlocoAjustavel): string[] {
  return propriedadesComExcecao(bloco.elemento).filter((p) => temExcecao(bloco.excecoes, p));
}

/** O alto da janelinha: de onde vem o que vale para o bloco. */
export function origemDaJanelinha(modelo: ModeloResolvido, bloco: BlocoAjustavel, aplicarA: AplicarA): string {
  const propria = excecoesDoBloco(bloco);
  if (aplicarA === "este" && propria.length) return `Só ${ehFeminino(bloco) ? "nesta" : "neste"} ${palavraDoBloco(bloco)}: ${propria.join(", ")}. O resto vem do modelo.`;
  const primeira =
    bloco.tipo === "parágrafo" ? "alinhamento" : bloco.tipo === "citação longa" ? "recuo à esquerda" : bloco.tipo === "lista" ? "recuo à esquerda" : bloco.tipo === "figura" || bloco.tipo === "tabela" ? "posição" : bloco.tipo === "nota" ? "tamanho" : bloco.tipo === "lista de referências" || bloco.tipo === "glossário" || bloco.tipo === "índice" || bloco.tipo === "apêndice" || bloco.tipo === "anexo" ? "página nova" : "destaque";
  const p = deOndeVemNoBloco(modelo, bloco.elemento, primeira, undefined);
  return p ? descreverProcedencia(p, bloco.tipo) : "Vem do modelo.";
}

// ---------------------------------------------------------------------------
// Escrever "só este"

export type ResultadoDoSoEste = { ok: true; excecoes: Excecoes | undefined; avisos: string[] } | { ok: false; erro: string };

/** "Só este": aplica a escrita (uma ou mais propriedades) às exceções do bloco. */
export function escreverSoEste(modelo: ModeloResolvido, bloco: BlocoAjustavel, escrita: Escrita): ResultadoDoSoEste {
  let excecoes = bloco.excecoes;
  const avisos: string[] = [];
  for (const [propriedade, escrito] of escrita) {
    const r = mudarSoEste(modelo, bloco.elemento, excecoes, propriedade, escrito);
    if (!r.ok) return r;
    excecoes = r.resultado;
    if (r.aviso) avisos.push(r.aviso);
  }
  return { ok: true, excecoes, avisos };
}

export type ResultadoDosTodos = { ok: true; ajustes: Record<string, string>; avisos: string[] } | { ok: false; erro: string };

/**
 * "Todos os iguais": aplica a escrita ao elemento inteiro, nas escolhas do
 * trabalho. `base` é o modelo do trabalho sem as escolhas; `ajustes`, as
 * escolhas dele para esse modelo.
 */
export function escreverTodos(base: ModeloResolvido, ajustes: Record<string, string>, elemento: string, escrita: Escrita): ResultadoDosTodos {
  let atuais = ajustes;
  const avisos: string[] = [];
  for (const [propriedade, escrito] of escrita) {
    const r = mudarTodos(base, atuais, elemento, propriedade, escrito);
    if (!r.ok) return r;
    atuais = r.resultado;
    if (r.aviso) avisos.push(r.aviso);
  }
  return { ok: true, ajustes: atuais, avisos };
}

// ---------------------------------------------------------------------------
// O resumo do que vale no PDF para o bloco ("No PDF: …"). Até a R6a era o quadro da barra; desde a R6a (R3a: cada valor
// no seu campo) é a dica do campo do tipo do bloco, ao passar o mouse.

const primeiraMaiuscula = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

/**
 * "No PDF: Times New Roman · 12 · esp. 1,5 · Justificado" (parágrafo) ou
 * "No PDF: Título 1 · negrito, maiúsculas · numerado · página nova" (título).
 * Null quando o bloco não tem janelinha.
 */
export function quadroDosValores(modelo: ModeloResolvido, tipoDeTrabalho: TipoDeTrabalho, bloco: BlocoAjustavel | null): string | null {
  if (!bloco) return null;
  const ex = bloco.excecoes;
  const texto = (propriedade: string) => valorNoBloco(modelo, bloco.elemento, propriedade, ex)?.texto;
  if (bloco.tipo === "parágrafo") {
    const fonte = valorEfetivo(modelo, bloco.elemento, "fonte")?.texto;
    const tamanho = valorEfetivo(modelo, bloco.elemento, "tamanho")?.texto.replace(/\s*pt$/, "");
    const entrelinha = texto("entrelinha");
    const alinhamento = texto("alinhamento");
    return ["No PDF: " + (fonte ?? "—"), tamanho, entrelinha && `esp. ${entrelinha}`, alinhamento && primeiraMaiuscula(alinhamento)].filter(Boolean).join(" · ");
  }
  if (bloco.tipo === "citação longa") {
    const tamanho = texto("tamanho")?.replace(/\s*pt$/, "");
    const entrelinha = texto("entrelinha");
    const recuo = texto("recuo à esquerda");
    return ["No PDF: Citação longa", tamanho && `${tamanho} pt`, entrelinha && `esp. ${entrelinha}`, recuo && (recuo === "0 cm" ? "sem recuo" : `recuo ${recuo}`)].filter(Boolean).join(" · ");
  }
  if (bloco.tipo === "lista") {
    const marcador = texto(bloco.sequencia ? "marcador em sequência" : "marcador sem sequência");
    const entrelinha = texto("entrelinha");
    const recuo = texto("recuo à esquerda");
    return ["No PDF: Lista", marcador && `marcador ${marcador}`, entrelinha && `esp. ${entrelinha}`, recuo && (recuo === "0 cm" ? "sem recuo" : `recuo ${recuo}`)].filter(Boolean).join(" · ");
  }
  if (bloco.tipo === "figura" || bloco.tipo === "tabela") {
    const antes = texto("espaço antes");
    const depois = texto("espaço depois");
    const espaco = antes === depois ? `${antes} antes e depois` : `${antes} antes, ${depois} depois`;
    const tamanho = bloco.tipo === "tabela" ? texto("tamanho") : undefined;
    return [`No PDF: ${nomeDoBloco(bloco)}`, texto("posição"), tamanho, antes && depois && espaco].filter(Boolean).join(" · ");
  }
  if (bloco.tipo === "nota") {
    const entrelinha = texto("entrelinha");
    return ["No PDF: Nota de rodapé", texto("tamanho"), entrelinha && `esp. ${entrelinha}`].filter(Boolean).join(" · ");
  }
  if (bloco.tipo === "lista de referências" || bloco.tipo === "glossário" || bloco.tipo === "índice" || bloco.tipo === "apêndice" || bloco.tipo === "anexo") {
    const paginaNova = texto("página nova");
    const quando = paginaNova === "sim" ? "página nova" : paginaNova === "menos em artigo" ? "página nova (menos em artigo)" : "sem página nova";
    return [`No PDF: ${nomeDoBloco(bloco)}`, quando].join(" · ");
  }
  const nivel = bloco.nivel!;
  const partes = partesDoDestaque(valorNoBloco(modelo, bloco.elemento, "destaque", ex));
  const destaques: string[] = (["negrito", "itálico", "sublinhado"] as const).filter((p) => partes[p]);
  if (vaiEmMaiusculas(modelo, nivel, ex)) destaques.push("maiúsculas");
  return [
    `No PDF: Título ${nivel}`,
    destaques.length ? destaques.join(", ") : "sem destaque",
    numeraSozinho(modelo, nivel, ex) ? "numerado" : "sem número",
    comecaEmPaginaNova(modelo, nivel, tipoDeTrabalho, ex) ? "página nova" : null,
  ]
    .filter(Boolean)
    .join(" · ");
}

// ---------------------------------------------------------------------------
// Os campos de valor da barra (R6a): a letra, o tamanho, a entrelinha e o alinhamento do bloco do cursor, cada um no seu
// campo (R3a: sai o selo "No PDF: …"). Na R6a os campos só mostram o valor; escrever e escolher nele é da R6k.

export type Alinhamento = "justificado" | "esquerda" | "centro" | "direita";

export interface ValoresDaBarra {
  letra?: string;
  tamanho?: string;
  entrelinha?: string;
  alinhamento?: Alinhamento;
  /** O texto do alinhamento, como o modelo o escreve ("justificado"). */
  textoDoAlinhamento?: string;
}

const ALINHAMENTOS: Record<string, Alinhamento> = { justificado: "justificado", "à esquerda": "esquerda", centralizado: "centro", "ao centro": "centro", "à direita": "direita" };

/** Os valores que a barra mostra para o bloco do cursor. O que o bloco não tem fica de fora (o campo fica apagado). */
export function valoresDaBarra(modelo: ModeloResolvido, bloco: BlocoAjustavel | null): ValoresDaBarra {
  if (!bloco) return {};
  const ex = bloco.excecoes;
  const tem = (p: string) => valorNoBloco(modelo, bloco.elemento, p, ex)?.texto;
  const letra = valorEfetivo(modelo, bloco.elemento, "fonte")?.texto;
  const tamanho = tem("tamanho")?.replace(/\s*pt$/, "");
  const entrelinha = tem("entrelinha");
  const textoDoAlinhamento = tem("alinhamento");
  const alinhamento = textoDoAlinhamento ? ALINHAMENTOS[textoDoAlinhamento] : undefined;
  return {
    ...(letra ? { letra } : {}),
    ...(tamanho ? { tamanho } : {}),
    ...(entrelinha ? { entrelinha } : {}),
    ...(alinhamento ? { alinhamento, textoDoAlinhamento } : {}),
  };
}
