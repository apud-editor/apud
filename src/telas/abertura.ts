// A Abertura em blocos (etapa 3, parte 3a), em funções puras: o nome de cada
// bloco, o que aparece nele (as peças da capa, da folha de rosto e da página
// de título), o que dá para adicionar, como uma peça editada muda os dados e,
// na página de título da APA (etapa 3h-2), a linha do cabeçalho com o título
// curto.
// A tela (AberturaEmBlocos.tsx) só desenha.
//
// As peças mostram os dados do trabalho (decisão do Francisco, 24/11/2026: um
// dado só). Mudar o autor na capa muda na folha de rosto e nas Configurações ›
// Dados, porque é o mesmo dado. As peças que aparecem e as faixas delas são
// as mesmas do PDF (forma/pecas.ts). Mover, formatar, pôr e apagar peças
// (parte 3c-2) fica em pecas.ts; a tela delas, em FolhaEmFaixas.tsx.

import {
  FAIXAS,
  ORDEM_DA_ABERTURA,
  TIPOS_SOLTOS_DA_ABERTURA,
  ehBlocoSolto,
  PARTES_DA_NOTA_DO_AUTOR,
  type CampoDaPeca as CampoDaPecaDaFolha,
  type FaixasDaFolha as FaixasDaFolhaNoDocumento,
  type NomeDaFaixa,
  type Abertura,
  textoSimples,
  tituloNaLista,
  type Bloco,
  type BlocoDaAbertura,
  type PecaDaAbertura,
  type DadosDoTrabalho,
  type NotaDoAutor,
  type TipoDaAbertura,
  type Resumo,
  type RotulosDoResumo,
  IDIOMA_OUTRO,
  type TipoDeTrabalho,
  type TrechoDoResumo,
  type TrechoDoTitulo,
  nomeDoMembro,
  type Trecho,
} from "../documento/modelo";
import {
  afiliacaoDoTrabalho,
  anoDoTrabalho,
  cabecalhoComTituloCurto,
  comecaEmPaginaNovaNaAbertura,
  dataDoModelo,
  pedidoNoModelo,
  temErrata,
  LIMITE_DO_TITULO_CURTO,
  naturezaDoTrabalho,
  paginaNovaPodeSair,
  PODEM_FICAR_SEM_PAGINA_NOVA,
  tituloCurtoDoTrabalho,
} from "../forma/abertura";
import { faixasDaFolha as faixasDasPecas, GRUPO_DAS_PECAS, linhasDoDado, resumosComTitulo } from "../forma/pecas";
import { ladoDaLogo } from "../forma/linha-de-logos";
import { comOTitulo, comUmEspaco, temAparencia, trechosDoTitulo, type CampoDoTitulo } from "../documento/titulo-com-forma";
import { ENTRADAS_DO_SUMARIO, SINAIS_DOS_SEPARADORES } from "../modelos/elementos";
import { comPersonalizar, type LinhaDaJanelinha } from "../editor/janelinha";
import { valorEfetivo } from "../modelos/herdar";
import { descricaoDoTipo } from "../documento/tipos-de-trabalho";
import { entraNaListaDeIlustracoes, ESPECIES_COM_ELEMENTO, especiesDoModelo, mesmaEspecie, numerarIlustracoes, tituloDaListaDaEspecie, type ListaDaIlustracao } from "../modelos/ilustracoes";
import { excecoesDaPeca, type LugarDaPeca } from "./pecas";
import type { ModeloResolvido } from "../modelos/tipos";
import { IDIOMAS_DO_RESUMO, dataDoCampo, dataParaCampo, lerAno, nomeDoIdioma } from "./trabalho";
import { quemPede } from "../perfis/texto";

/** O nome de cada bloco, como aparece na etiqueta e nos menus. */
export const NOMES_DA_ABERTURA: Record<TipoDaAbertura, string> = {
  capa: "Capa",
  folhaDeRosto: "Folha de rosto",
  fichaCatalografica: "Ficha catalográfica",
  paginaDeTitulo: "Página de título",
  errata: "Errata",
  folhaDeAprovacao: "Folha de aprovação",
  dedicatoria: "Dedicatória",
  agradecimentos: "Agradecimentos",
  epigrafe: "Epígrafe",
  resumo: "Resumo",
  listaDeIlustracoes: "Lista de ilustrações",
  listaDeTabelas: "Lista de tabelas",
  listaDeSiglas: "Lista de abreviaturas e siglas",
  listaDeSimbolos: "Lista de símbolos",
  sumario: "Sumário",
  paginaEmBranco: "Página em branco",
};

/** "Resumo (Inglês)"; num idioma que o Apud não conhece, o rótulo escrito pela pessoa ("Resumo (Резюме)"); os outros, só o nome. */
export function nomeDoBlocoDaAbertura(b: BlocoDaAbertura | PecaDaAbertura): string {
  // 3n-2a: a lista de uma espécie só ("Lista de gráficos").
  if (b.tipo === "listaDeIlustracoes" && b.especie) return tituloDaListaDaEspecie(b.especie);
  if (b.tipo !== "resumo") return NOMES_DA_ABERTURA[b.tipo];
  return `Resumo (${b.idioma === IDIOMA_OUTRO ? b.rotulo?.trim() || "outro idioma" : nomeDoIdioma(b.idioma)})`;
}

/**
 * Uma chave que não muda enquanto o bloco existe, para a tela não trocar o
 * texto de um bloco pelo de outro quando um sai: o tipo e, nos resumos, o
 * idioma e quantos do mesmo idioma vêm antes.
 */
export function chaveDoBloco(blocos: BlocoDaAbertura[], indice: number): string {
  const b = blocos[indice];
  if (ehBlocoSolto(b)) {
    // A página em branco pode haver mais de uma (3n-4b): a primeira mantém a chave de sempre.
    const antes = blocos.slice(0, indice).filter(ehBlocoSolto).length;
    return antes ? `${b.tipo}-${antes}` : b.tipo;
  }
  if (b.tipo === "listaDeIlustracoes" && b.especie) return `${b.tipo}-${b.especie}`;
  if (b.tipo !== "resumo") return b.tipo;
  const antes = blocos.slice(0, indice).filter((x) => x.tipo === "resumo" && x.idioma === b.idioma).length;
  return `resumo-${b.idioma}-${antes}`;
}

/**
 * Onde o bloco solto (a página em branco) pode ir (3n-4b): "cima" e "baixo" dizem a que bloco (o índice dele) ele
 * passa a se prender, ou null quando não há para onde. Ele anda de bloco em bloco, não de folha em folha: preso à capa,
 * fica entre a capa e a folha de rosto; preso à folha de rosto, depois dela. Não passa para antes do primeiro bloco.
 */
export function ancorasDoSolto(blocos: BlocoDaAbertura[], indice: number): { cima: number | null; baixo: number | null } {
  if (!blocos[indice] || !ehBlocoSolto(blocos[indice])) return { cima: null, baixo: null };
  const naoSoltos = blocos.flatMap((b, i) => (ehBlocoSolto(b) ? [] : [i]));
  const pai = [...naoSoltos].reverse().find((i) => i < indice);
  const antesDoPai = pai === undefined ? undefined : [...naoSoltos].reverse().find((i) => i < pai);
  const proximo = naoSoltos.find((i) => i > indice);
  return { cima: antesDoPai ?? null, baixo: proximo ?? null };
}

/**
 * Passa o bloco solto para logo depois do bloco `ancora` (o índice dele em `blocos`; não pode ser outro solto).
 * Devolve a mesma lista quando nada muda.
 */
export function moverSolto(blocos: BlocoDaAbertura[], indice: number, ancora: number): BlocoDaAbertura[] {
  const solto = blocos[indice];
  const alvo = blocos[ancora];
  if (!solto || !ehBlocoSolto(solto) || !alvo || ehBlocoSolto(alvo)) return blocos;
  const sem = blocos.filter((_, i) => i !== indice);
  const k = sem.indexOf(alvo);
  const novos = [...sem.slice(0, k + 1), solto, ...sem.slice(k + 1)];
  return novos.every((b, i) => b === blocos[i]) ? blocos : novos;
}

/**
 * O aviso do bloco, quando ele não vai sair no PDF: o bloco ainda está vazio.
 * (Desde a paridade entre as normas, todo bloco da Abertura sai no PDF em
 * qualquer modelo; o que a norma não pede ganha só a nota discreta de
 * `notaDaNorma`.)
 */
export function situacaoDoBloco(b: BlocoDaAbertura): string | null {
  const vazio = (ps: TrechoDoResumo[][]) => !ps.some((p) => p.some((t) => ("formula" in t ? t.formula : t.texto).trim()));
  if ((b.tipo === "dedicatoria" || b.tipo === "agradecimentos" || b.tipo === "epigrafe") && vazio(b.paragrafos)) return "Vazio: só sai no PDF depois de ter texto.";
  if (b.tipo === "resumo" && vazio(b.paragrafos)) return "Vazio: só sai no PDF depois de ter texto.";
  // Etapa 3j: a errata sem referência nem correção, e a lista sem nenhum par.
  if (b.tipo === "errata" && !temErrata(b)) return "Vazio: só sai no PDF depois de ter uma correção ou a referência do trabalho.";
  if ((b.tipo === "listaDeSiglas" || b.tipo === "listaDeSimbolos") && vazio(b.itens.flatMap((x) => [x.termo, x.significado]))) return "Vazio: só sai no PDF depois de ter um par.";
  return null;
}

/** "A ABNT", "A APA"; um modelo de faculdade ou da pessoa: "O modelo ABNT – Universidade X" (desde a 5c, em perfis/texto.ts, que o motor de citações também usa). */
export { quemPede, quemPedeCurto } from "../perfis/texto";

/**
 * A nota discreta de um bloco que a norma não pede (uma capa na APA, uma
 * página de título na ABNT): o bloco sai no PDF do mesmo jeito. A norma é um
 * ponto de partida, não um limite (paridade entre as normas, 29/11/2026).
 */
export function notaDaNorma(b: BlocoDaAbertura, modelo: ModeloResolvido, nomeDaNorma: string, tipoDoTrabalho?: TipoDeTrabalho): string | null {
  // A página em branco solta (3n-1b) é da pessoa: nenhuma norma a pede, e o aviso seria só ruído.
  if (b.tipo === "paginaEmBranco" || pedidoNoModelo(modelo, tipoDoTrabalho)(b.tipo)) return null;
  return `${quemPede(nomeDaNorma)} não pede ${NOMES_DA_ABERTURA[b.tipo].toLowerCase()}: sai no PDF do mesmo jeito.`;
}

/** O modelo pede o resumo num parágrafo só (a NBR 6028). É um aviso: o resumo em partes (R27o-8) sai do mesmo jeito. */
export const pedeResumoDeUmParagrafo = (modelo: ModeloResolvido) => valorEfetivo(modelo, "abertura.resumo", "resumo, forma")?.texto === "parágrafo único";

/** A nota discreta do resumo com mais de um parágrafo, num modelo que pede um só. */
export const notaDoResumoEmPartes = (b: BlocoDaAbertura, modelo: ModeloResolvido, nomeDaNorma: string): string | null =>
  b.tipo === "resumo" && b.paragrafos.length > 1 && pedeResumoDeUmParagrafo(modelo) ? `${quemPede(nomeDaNorma)} pede o resumo num parágrafo só: sai no PDF do jeito que você escreveu.` : null;

// ---------------------------------------------------------------------------
// A página nova entre os blocos (como a linha "Página nova" acima dos títulos)

export interface LinhaDePaginaNova {
  /** A linha some com Delete (vira "só este: sem página nova"). */
  podeSair: boolean;
}

/**
 * O que a linha da Abertura recolhida diz (decisão 32): os nomes dos elementos,
 * na ordem, os primeiros quatro e "…" se há mais ("capa, folha de rosto, resumo
 * (português), sumário…"). Sem nenhum: "nada antes do texto".
 */
export function resumoDaAbertura(blocos: BlocoDaAbertura[], maximo = 4): string {
  if (blocos.length === 0) return "nada antes do texto";
  const nomes = blocos.slice(0, maximo).map((b) => {
    const n = nomeDoBlocoDaAbertura(b);
    return n.charAt(0).toLocaleLowerCase("pt-BR") + n.slice(1);
  });
  return nomes.join(", ") + (blocos.length > maximo ? "…" : "");
}

/**
 * A linha "Página nova" acima de cada bloco que começa numa página nova no PDF.
 * O primeiro bloco não tem (a abertura já começa numa página). Depois de um elemento que ocupa a folha
 * inteira, a linha aparece, mas não sai (a página nova vem de qualquer jeito).
 */
export function linhasDePaginaNova(blocos: BlocoDaAbertura[], modelo: ModeloResolvido, tipoDoTrabalho?: TipoDeTrabalho): Array<LinhaDePaginaNova | null> {
  let anterior: TipoDaAbertura | undefined;
  return blocos.map((b) => {
    const antes = anterior;
    anterior = b.tipo;
    if (!antes || !comecaEmPaginaNovaNaAbertura(modelo, b.tipo, b.excecoes, tipoDoTrabalho)) return null;
    return { podeSair: paginaNovaPodeSair(antes, b.tipo, modelo) };
  });
}

/** Se o ⚙ do bloco oferece "Começar em página nova" (agradecimentos, resumos e sumário). */
export const temEscolhaDePaginaNova = (b: BlocoDaAbertura) => PODEM_FICAR_SEM_PAGINA_NOVA.has(b.tipo);

/**
 * O bloco com ou sem página nova, como "só este": igual ao modelo, a exceção
 * sai; diferente, fica escrita no bloco ("página nova": "não").
 */
export function comPaginaNova<T extends BlocoDaAbertura>(b: T, modelo: ModeloResolvido, quer: boolean, tipoDoTrabalho?: TipoDeTrabalho): T {
  const padrao = comecaEmPaginaNovaNaAbertura(modelo, b.tipo, undefined, tipoDoTrabalho);
  const excecoes = { ...(b.excecoes ?? {}) };
  delete excecoes["página nova"];
  if (quer !== padrao) excecoes["página nova"] = quer ? "sim" : "não";
  const novo = { ...b };
  if (Object.keys(excecoes).length) novo.excecoes = excecoes;
  else delete novo.excecoes;
  return novo;
}

// ---------------------------------------------------------------------------
// "Adicionar à abertura"

export interface OpcaoDeAdicionar {
  tipo: TipoDaAbertura;
  rotulo: string;
  /** Há texto guardado: o bloco volta com ele. (No resumo, quem guarda é cada idioma.) */
  guardado: boolean;
  /** A norma não pede (uma capa na APA): o bloco entra e sai no PDF do mesmo jeito; a lista só avisa. */
  naoPedido: boolean;
  /** Uma frase curta que ajuda a decidir (a ficha catalográfica: "costuma ser pedida em teses e dissertações"). */
  dica?: string;
  /** Só no resumo (etapa 3j-2): um item só, que abre a escolha do idioma. */
  idiomas?: OpcaoDeIdioma[];
  /**
   * Só na lista de ilustrações (3n-2a): um item só, que abre a escolha da
   * lista, como o Resumo abre a do idioma: a de todas juntas ou a de uma espécie.
   */
  listas?: OpcaoDeLista[];
}

/** Uma lista da escolha da Lista de ilustrações (3n-2a). */
export interface OpcaoDeLista {
  rotulo: string;
  /** A espécie da lista ("Gráfico"). Ausente: todas as ilustrações juntas. */
  especie?: string;
  /** A lista já está na abertura: aparece marcada, e escolher leva até ela. */
  naAbertura: boolean;
  indice?: number;
}

/** Um idioma da escolha do Resumo (etapa 3j-2). */
export interface OpcaoDeIdioma {
  /** O código do idioma ("en"), ou IDIOMA_OUTRO. */
  idioma: string;
  rotulo: string;
  /** O resumo neste idioma já está na abertura: aparece marcado, e escolher leva até ele. */
  naAbertura: boolean;
  /** Onde ele está na abertura (só quando `naAbertura`). */
  indice?: number;
  /** Há um resumo guardado neste idioma: ele volta com o texto. */
  guardado: boolean;
  /** Os rótulos do resumo guardado em outro idioma, para voltar o mesmo. */
  rotulos?: RotulosDoResumo;
  /** "Outro idioma…": pede o título do resumo e o rótulo das palavras-chave, escritos pela pessoa. */
  pedeRotulos?: true;
}

/** A ficha catalográfica não entra sozinha: a pessoa a põe quando a instituição pede. */
export const DICA_DA_FICHA = "costuma ser pedida em teses e dissertações";

/** A folha de aprovação também não entra sozinha (escolha do Francisco, 30/11/2026). W33: a dica diz só quando ela é pedida; onde
 * ficam a data e a banca a folha mostra depois de entrar (as faixas dela editam as duas). */
export const DICA_DA_FOLHA_DE_APROVACAO = "pedida em TCC, dissertação e tese";

/** As dicas do "+ Adicionar à abertura" (R8c, linha 30: a página em branco não tem; só a ficha e a folha de aprovação explicam o que são). */
const DICAS: Partial<Record<TipoDaAbertura, string>> = {
  fichaCatalografica: DICA_DA_FICHA,
  folhaDeAprovacao: DICA_DA_FOLHA_DE_APROVACAO,
};

/** O rótulo do item "Outro idioma…" da escolha do Resumo. */
export const ROTULO_DE_OUTRO_IDIOMA = "Outro idioma…";

/** O mesmo resumo, num idioma que o Apud não conhece: o mesmo título escrito pela pessoa. */
const mesmoOutro = (a: Resumo, rotulo: string | undefined) => (a.rotulo ?? "").trim().toLocaleLowerCase("pt-BR") === (rotulo ?? "").trim().toLocaleLowerCase("pt-BR");

/**
 * As escolhas do idioma do Resumo (etapa 3j-2): os idiomas que o Apud conhece,
 * na ordem da lista, depois os resumos em outros idiomas que o trabalho tem ou
 * guarda e, por último, "Outro idioma…". Os que já estão na abertura aparecem
 * marcados; os guardados voltam com o texto.
 */
export function idiomasDoResumo(abertura: Abertura): OpcaoDeIdioma[] {
  const resumos = abertura.blocos.flatMap((b, indice) => (b.tipo === "resumo" ? [{ b, indice }] : []));
  const guardados = abertura.guardados.flatMap((g) => (g.tipo === "resumo" ? [g] : []));
  const saida: OpcaoDeIdioma[] = IDIOMAS_DO_RESUMO.map(({ codigo }) => {
    const aqui = resumos.find((r) => r.b.idioma === codigo);
    return {
      idioma: codigo,
      rotulo: `Resumo (${nomeDoIdioma(codigo)})`,
      naAbertura: !!aqui,
      ...(aqui ? { indice: aqui.indice } : {}),
      guardado: guardados.some((g) => g.idioma === codigo),
    };
  });
  const conhecido = (idioma: string) => IDIOMAS_DO_RESUMO.some((i) => i.codigo === idioma);
  // Um idioma que a lista não tem: "Outro idioma…" (cada um com o título que a pessoa escreveu) ou um código vindo de outro lugar.
  for (const { b, indice } of resumos) {
    if (conhecido(b.idioma)) continue;
    saida.push({ idioma: b.idioma, rotulo: nomeDoBlocoDaAbertura(b), naAbertura: true, indice, guardado: false });
  }
  for (const g of guardados) {
    if (conhecido(g.idioma)) continue;
    const jaNaAbertura = resumos.some((r) => r.b.idioma === g.idioma && (g.idioma !== IDIOMA_OUTRO || mesmoOutro(r.b, g.rotulo)));
    if (jaNaAbertura) continue;
    const rotulos: RotulosDoResumo | undefined =
      g.idioma === IDIOMA_OUTRO ? { rotulo: g.rotulo ?? "", ...(g.rotuloDasPalavrasChave ? { rotuloDasPalavrasChave: g.rotuloDasPalavrasChave } : {}) } : undefined;
    saida.push({ idioma: g.idioma, rotulo: nomeDoBlocoDaAbertura(g), naAbertura: false, guardado: true, ...(rotulos ? { rotulos } : {}) });
  }
  saida.push({ idioma: IDIOMA_OUTRO, rotulo: ROTULO_DE_OUTRO_IDIOMA, naAbertura: false, guardado: false, pedeRotulos: true });
  return saida;
}

/**
 * O que falta para pôr um resumo em "Outro idioma…": o título escrito pela
 * pessoa, e que ainda não haja outro resumo com o mesmo título na abertura.
 * Null: pode pôr.
 */
export function problemaDoOutroIdioma(abertura: Abertura, rotulos: RotulosDoResumo): string | null {
  if (!rotulos.rotulo.trim()) return "Escreva o título do resumo, como ele deve sair (por exemplo, Резюме).";
  const repetido = abertura.blocos.some((b) => b.tipo === "resumo" && b.idioma === IDIOMA_OUTRO && mesmoOutro(b, rotulos.rotulo));
  return repetido ? "Já há um resumo com esse título na abertura." : null;
}

/**
 * O que dá para pôr na abertura: todos os elementos que o trabalho ainda não
 * tem, em qualquer norma, na ordem da Abertura. O Resumo é um item só, que abre
 * a escolha do idioma (etapa 3j-2). O que a norma não pede vem marcado
 * (`naoPedido`), mas entra e sai no PDF do mesmo jeito; o que estiver guardado
 * volta com o texto.
 */
export function opcoesDeAdicionar(abertura: Abertura, modelo: ModeloResolvido, tipoDoTrabalho?: TipoDeTrabalho): OpcaoDeAdicionar[] {
  const tem = pedidoNoModelo(modelo, tipoDoTrabalho);
  const saida: OpcaoDeAdicionar[] = [];
  // A página em branco (3n-1b) é solta: vem por último na lista, entra logo depois da capa e pode ser posta mais de uma vez; a alça muda o lugar (3n-4b).
  for (const tipo of [...ORDEM_DA_ABERTURA, ...TIPOS_SOLTOS_DA_ABERTURA]) {
    if (tipo === "resumo") {
      saida.push({ tipo, rotulo: NOMES_DA_ABERTURA.resumo, guardado: false, naoPedido: !tem("resumo"), idiomas: idiomasDoResumo(abertura) });
      continue;
    }
    if (tipo === "listaDeIlustracoes") {
      saida.push({ tipo, rotulo: NOMES_DA_ABERTURA[tipo], guardado: false, naoPedido: !tem(tipo), listas: listasDeIlustracoes(abertura, modelo) });
      continue;
    }
    // Só a página em branco se repete (3n-4b): pode haver mais de uma.
    if (tipo !== "paginaEmBranco" && abertura.blocos.some((b) => b.tipo === tipo)) continue;
    const guardado = abertura.guardados.some((g) => g.tipo === tipo);
    // O bloco solto não é da norma: a marca "a norma não pede" seria só ruído.
    const naoPedido = tipo !== "paginaEmBranco" && !tem(tipo);
    saida.push({ tipo, rotulo: NOMES_DA_ABERTURA[tipo], guardado, naoPedido, ...(DICAS[tipo] ? { dica: DICAS[tipo] } : {}) });
  }
  return saida;
}

/**
 * As listas de ilustrações que dá para pôr (3n-2a): a de todas juntas e uma
 * para cada espécie do modelo ("Lista de gráficos"), com as que já estão na
 * abertura marcadas. O modelo diz qual vem primeiro ("Abertura › Listas… ›
 * Ilustrações › listas"); as duas formas ficam oferecidas em qualquer modelo.
 */
/** O elemento do sumário no modelo. */
export const ELEMENTO_DO_SUMARIO = "abertura.sumario";

/**
 * As linhas do ⚙ do Sumário (3n-4c, escolha do Francisco): "Entradas" (alinhadas pelo número ou recuadas por nível) e,
 * só com as recuadas, o "Recuo de cada nível". As duas regras não têm "só este": a escolha vai sempre para "todos os
 * iguais" (`todosEm`). Os destaques de cada nível ficam no Painel.
 */
export function linhasDoSumario(modelo: ModeloResolvido): LinhaDaJanelinha[] {
  const entradas = valorEfetivo(modelo, ELEMENTO_DO_SUMARIO, "entradas")?.texto;
  const recuadas = entradas === ENTRADAS_DO_SUMARIO[1];
  const daLinha: LinhaDaJanelinha = {
    rotulo: "Entradas",
    forma: "opcoes",
    propriedades: ["entradas"],
    deExcecao: false,
    opcoes: ENTRADAS_DO_SUMARIO.map((e, i) => ({
      rotulo: i === 0 ? "Alinhadas pelo número" : "Recuadas por nível",
      ativa: entradas === e,
      escrita: [["entradas", e]],
      todosEm: ELEMENTO_DO_SUMARIO,
    })),
  };
  if (!recuadas) return [daLinha];
  const recuo = valorEfetivo(modelo, ELEMENTO_DO_SUMARIO, "recuo de cada nível");
  const medida = recuo?.valor.tipo === "medida" ? recuo.valor.numero : undefined;
  const botoes = [0.5, 1, 1.5].map((n) => ({ rotulo: `${String(n).replace(".", ",")} cm`, ativa: medida === n, escrita: [["recuo de cada nível", `${String(n).replace(".", ",")} cm`]] as Array<[string, string]>, todosEm: ELEMENTO_DO_SUMARIO }));
  const doRecuo = comPersonalizar(
    { rotulo: "Recuo de cada nível", forma: "opcoes" as const, propriedades: ["recuo de cada nível"], deExcecao: false, opcoes: botoes },
    [{ rotulo: "Recuo de cada nível", propriedade: "recuo de cada nível", valor: recuo?.texto ?? "0,5 cm", unidade: "cm" }],
    "0,5 cm, 1 cm",
  );
  return [daLinha, doRecuo];
}

/**
 * A ordem das listas de ilustrações que o modelo pede (3n-4c): as espécies na ordem do modelo, com "" para a de todas
 * juntas, que vem primeiro ("uma só") ou por último ("uma para cada espécie"). É a ordem do "+ Adicionar à abertura".
 */
export function ordemDasListasDoModelo(modelo: ModeloResolvido): string[] {
  const especies = [...especiesDoModelo(modelo), ...ESPECIES_COM_ELEMENTO];
  const cadaEspecie = valorEfetivo(modelo, "abertura.listas.ilustracoes", "listas")?.texto === "uma para cada espécie";
  return cadaEspecie ? [...especies, ""] : ["", ...especies];
}

export function listasDeIlustracoes(abertura: Abertura, modelo: ModeloResolvido): OpcaoDeLista[] {
  const onde = (especie?: string) => {
    const indice = abertura.blocos.findIndex((b) => b.tipo === "listaDeIlustracoes" && (especie ? !!b.especie && mesmaEspecie(b.especie, especie) : !b.especie));
    return indice >= 0 ? { naAbertura: true, indice } : { naAbertura: false };
  };
  const todas: OpcaoDeLista = { rotulo: "Todas juntas", ...onde() };
  // R27d-1: o código de programação e o algoritmo não são uma espécie do modelo, e podem ter a lista deles em toda norma.
  const porEspecie: OpcaoDeLista[] = [...especiesDoModelo(modelo), ...ESPECIES_COM_ELEMENTO].map((especie) => ({ rotulo: tituloDaListaDaEspecie(especie), especie, ...onde(especie) }));
  const cadaEspecie = valorEfetivo(modelo, "abertura.listas.ilustracoes", "listas")?.texto === "uma para cada espécie";
  return cadaEspecie ? [...porEspecie, todas] : [todas, ...porEspecie];
}

/** O resumo com outro idioma: nos idiomas que o Apud conhece, os rótulos são do modelo, então os da pessoa saem. */
export function comIdiomaDoResumo(b: Resumo, idioma: string): Resumo {
  const novo: Resumo = { ...b, idioma };
  if (idioma !== IDIOMA_OUTRO) {
    delete novo.rotulo;
    delete novo.rotuloDasPalavrasChave;
  }
  return novo;
}

// ---------------------------------------------------------------------------
// As peças da capa, da folha de rosto e da página de título

/** O dado de uma peça: os da capa e da folha de rosto, mais os da página de título da APA. */
export type CampoDaPeca = CampoDaPecaDaFolha | "dataDeEntrega";

export interface Peca {
  /** "dado": um dado do trabalho; "texto": um texto só desta folha; "logo": a imagem. */
  tipo: "dado" | "texto" | "logo";
  /** Só nas peças de dado. */
  campo?: CampoDaPeca;
  rotulo: string;
  /** Como a peça aparece agora (o que sai no PDF). Vazio quando falta o dado. */
  valor: string;
  /** O que vai no campo ao editar (autores, um por linha; a data como no campo de data). */
  editavel: string;
  /** Frase curta embaixo do campo, quando ajuda. */
  dica?: string;
  /** O dado não sai no PDF (versão sem identificação). */
  escondido?: boolean;
  /**
   * Uma linha por membro, como a banca sai no PDF (um membro abaixo do outro,
   * etapa 3j-2). Só na peça Banca; `valor` junta as mesmas linhas.
   */
  valorEmLinhas?: string[];
  /** O título com a aparência dele (R27e-3), quando tem alguma: `valor` é o texto que se lê. */
  trechos?: readonly TrechoDoTitulo[];
  /** A peça é uma frase montada pelo Apud, que a pessoa pode trocar (a natureza). */
  montada?: boolean;
  /** Campo de várias linhas. */
  linhas?: boolean;
  /** O dado está escrito diferente só nesta folha (o dado do trabalho não muda). */
  soAqui?: boolean;
  /** As propriedades com "só esta" (destaque, tamanho...). */
  excecoes?: string[];
  /** A logo: o código da imagem em Documento.imagens. */
  imagem?: string;
  /** Na capa, na folha de rosto e na página de título: onde a peça está nas faixas (para mover, formatar e apagar). */
  lugar?: LugarDaPeca;
  /** A peça é a lista de membros da banca: ao editar, abre um cartão por membro (etapa 3j-2). */
  membros?: boolean;
  /** A peça é a lista de afiliações dos dados: ao editar, abre a lista, com a ligação de cada autor (etapa 3k-2). */
  afiliacoes?: boolean;
  /**
   * Uma peça de vários campos (etapa 3h-2): a afiliação (curso e instituição)
   * e a nota do autor (as quatro partes). Ao editar, a peça abre um campo para
   * cada parte, e cada parte muda o dado dela.
   */
  partes?: PartesDaPeca[];
}

/** Uma parte de uma peça de vários campos. */
export interface PartesDaPeca {
  /** A chave do dado: "curso", "instituicao", "orcid", "vinculo", "declaracoes", "contato". */
  chave: string;
  rotulo: string;
  /** Frase curta embaixo do campo. */
  dica: string;
  /** O que está escrito agora. */
  valor: string;
  /** Campo de várias linhas. */
  linhas: boolean;
}

export interface Faixa {
  nome: "Topo" | "Meio" | "Pé";
  /** A faixa no documento. */
  chave?: NomeDaFaixa;
  pecas: Peca[];
}

export type FolhaComPecas = "capa" | "folhaDeRosto" | "paginaDeTitulo" | "folhaDeAprovacao";

const NOME_DA_FAIXA: Record<NomeDaFaixa, Faixa["nome"]> = { topo: "Topo", meio: "Meio", pe: "Pé" };

/** As quatro partes da nota do autor (APA 7, 2.7), na ordem da norma, com a dica de cada uma. */
export const PARTES_DA_NOTA: ReadonlyArray<{ chave: keyof NotaDoAutor; rotulo: string; dica: string }> = [
  { chave: "orcid", rotulo: "ORCID", dica: "ORCID de cada autor" },
  { chave: "vinculo", rotulo: "Mudança de vínculo", dica: "Mudança de vínculo desde a pesquisa" },
  { chave: "declaracoes", rotulo: "Declarações", dica: "Conflitos de interesse, financiamento e agradecimentos" },
  { chave: "contato", rotulo: "Contato", dica: "Com quem falar sobre o artigo, com o e-mail" },
];

/** As partes da afiliação: o curso (ou departamento) e a instituição, como estão nas Configurações › Dados. */
const PARTES_DA_AFILIACAO = [
  { chave: "curso", rotulo: "Curso", dica: "O curso ou o departamento" },
  { chave: "instituicao", rotulo: "Instituição", dica: "O nome da universidade ou da instituição" },
] as const;

/**
 * As peças de cada folha, em três faixas, na ordem em que saem no PDF. As
 * faixas são as do modelo ou as que a pessoa arrumou (a mesma conta do PDF,
 * forma/pecas.ts), com a logo e os textos a mais, e as três aparecem
 * mesmo vazias. Na página de título da APA (etapa 3h-2), a nota do autor fica
 * no Pé e o resto no Topo, quando o modelo não diz outra coisa.
 */
export function faixasDaFolha(
  tipo: FolhaComPecas,
  dados: DadosDoTrabalho,
  modelo: ModeloResolvido,
  semIdentificacao: boolean,
  arrumadas?: FaixasDaFolhaNoDocumento,
  abertura?: Abertura,
): Faixa[] {
  const p = (campo: CampoDaPeca, rotulo: string, extra: Partial<Peca> = {}): Peca => ({ tipo: "dado", campo, rotulo, ...valorDaPeca(campo, dados, modelo, abertura), ...extra });
  const naPaginaDeTitulo = tipo === "paginaDeTitulo";
  const escondida = semIdentificacao ? { escondido: true } : {};
  const autoria = () =>
    p("autores", dados.autores.length > 1 ? "Autores" : "Autoria", {
      linhas: true,
      dica: naPaginaDeTitulo ? "Um nome completo por linha, na ordem em que devem sair. Na página de título, saem numa linha só." : "Um nome completo por linha, na ordem em que devem sair.",
      ...escondida,
    });
  const rotuloDoOrientador = () => {
    if (naPaginaDeTitulo) return "Professor(a)";
    const rotulo = valorEfetivo(modelo, "abertura.folhaDeRosto", descricaoDoTipo(dados.tipo).deDisciplina ? "rótulo do professor" : "rótulo do orientador")?.texto ?? "";
    return rotulo.replace(/:\s*$/, "") || "Orientação";
  };
  const doCampo = (campo: CampoDaPeca): Peca => {
    switch (campo) {
      case "autores":
        return autoria();
      case "subtitulo":
        return p("subtitulo", "Subtítulo", { dica: "Sai depois do título, separado por dois-pontos." });
      case "ano":
        return p("ano", "Ano", { dica: "Com quatro números, como 2026." });
      case "orientador":
        // R27o-4: com coorientador, a linha mostra todos, como no PDF; o campo dela é o do orientador.
        if (dados.coorientadores?.some((c) => c.trim())) {
          const linhas = linhasDoDado("orientador", dados, modelo, tipo);
          return p("orientador", rotuloDoOrientador(), { valor: linhas.join("; "), valorEmLinhas: linhas, dica: "Os coorientadores ficam em Configurações › Dados.", ...escondida });
        }
        return p("orientador", rotuloDoOrientador(), escondida);
      case "natureza":
        return p("natureza", "Natureza do trabalho", {
          linhas: true,
          montada: !dados.natureza?.trim(),
          dica: "Deixe em branco: o programa monta a frase com o tipo, a disciplina, o curso e a instituição. Se você escrever a sua, vale a sua.",
        });
      case "dataDeEntrega":
        return p("dataDeEntrega", "Data de entrega", { dica: "Sai por extenso, como 29 de novembro de 2026." });
      case "dataDeAprovacao":
        return p("dataDeAprovacao", "Data da aprovação", { dica: "Vem depois da aprovação. Em branco, a folha sai com o espaço para preencher à mão." });
      // 3n-1b (decisão 38, item 9): as datas do artigo e os títulos dos resumos (a tela de verdade é da 3n-4b).
      case "datasDeSubmissaoEAprovacao":
        return p("datasDeSubmissaoEAprovacao", ROTULO_DO_CAMPO.datasDeSubmissaoEAprovacao, { dica: "A data de submissão e a de aprovação ficam em Configurações › Dados." });
      case "tituloEmOutroIdioma":
        return p("tituloEmOutroIdioma", ROTULO_DO_CAMPO.tituloEmOutroIdioma, { dica: "Vem do título escrito em cada resumo em outro idioma." });
      case "banca": {
        const linhas = linhasDoDado("banca", dados, modelo, tipo);
        return p("banca", "Banca examinadora", {
          membros: true,
          valor: linhas.join("; "),
          valorEmLinhas: linhas,
          dica: "Um membro abaixo do outro, como na folha. O nome do orientador é o do campo Orientador.",
          ...escondida,
        });
      }
      case "afiliacao":
        // Etapa 3k-1b: com a lista de afiliações nos dados, a peça mostra as afiliações, uma por linha (a tela delas é da 3k-2).
        if (dados.afiliacoes?.length) {
          const linhas = linhasDoDado("afiliacao", dados, modelo, tipo);
          // Etapa 3k-2: ao editar, a peça abre a mesma lista de Configurações › Dados (o mesmo dado).
          return p("afiliacao", dados.afiliacoes.length > 1 ? "Afiliações" : "Afiliação", {
            valor: linhas.join("; "),
            valorEmLinhas: linhas,
            afiliacoes: true,
            dica: "As afiliações dos autores, uma por linha. Os números (ou os asteriscos) que ligam cada autor às suas entram sozinhos.",
            ...escondida,
          });
        }
        return p("afiliacao", "Afiliação", {
          dica: "O curso (ou departamento) e a instituição saem juntos, numa linha.",
          partes: PARTES_DA_AFILIACAO.map((x) => ({ ...x, valor: dados[x.chave] ?? "", linhas: false })),
          ...escondida,
        });
      case "notaDoAutor":
        return p("notaDoAutor", "Nota do autor", {
          dica: "Quatro partes, todas opcionais, sempre nesta ordem. As vazias não saem.",
          partes: PARTES_DA_NOTA.map((x) => ({ ...x, valor: dados.notaDoAutor?.[x.chave] ?? "", linhas: true })),
          ...escondida,
        });
      default:
        return p(campo, ROTULO_DO_CAMPO[campo]);
    }
  };

  // As três faixas sempre aparecem (mesmo vazias), para dar onde soltar e pôr peças.
  const faixas = faixasDasPecas(modelo, tipo, arrumadas, dados);
  return FAIXAS.map((f) => ({
    nome: NOME_DA_FAIXA[f],
    chave: f,
    pecas: faixas[f].map((x, indice): Peca => {
      const lugar = { faixa: f, indice };
      const excecoes = excecoesDaPeca(x, tipo);
      const extra = { lugar, ...(excecoes.length ? { excecoes } : {}) };
      if (x.tipo === "logo") {
        // R27o-4: duas na mesma linha dizem o lado de cada uma.
        const lado = ladoDaLogo(faixas[f], indice);
        return { tipo: "logo", rotulo: lado ? `Logo (${lado})` : "Logo", valor: "", editavel: "", imagem: x.imagem, ...extra };
      }
      if (x.tipo === "texto")
        return { tipo: "texto", rotulo: "Texto a mais", valor: x.texto, editavel: x.texto, linhas: true, dica: "Só nesta folha. Em branco, a peça sai.", ...extra };
      const doDado = doCampo(x.campo);
      if (x.texto === undefined) return { ...doDado, ...extra };
      const { partes: _partes, trechos: _trechos, ...semPartes } = doDado;
      const soAqui: Peca = { ...semPartes, valor: x.texto.replace(/\n/g, "; "), editavel: x.texto, linhas: true, soAqui: true, montada: false, ...extra };
      soAqui.dica = "Escrito só nesta folha: o dado do trabalho não muda. Em branco, volta ao dado.";
      return soAqui;
    }),
  }));
}

const ROTULO_DO_CAMPO: Record<CampoDaPeca, string> = {
  instituicao: "Instituição",
  curso: "Curso",
  autores: "Autoria",
  titulo: "Título",
  subtitulo: "Subtítulo",
  natureza: "Natureza do trabalho",
  orientador: "Orientação",
  disciplina: "Disciplina",
  cidade: "Cidade",
  ano: "Ano",
  dataDeEntrega: "Data de entrega",
  afiliacao: "Afiliação",
  notaDoAutor: "Nota do autor",
  dataDeAprovacao: "Data da aprovação",
  banca: "Banca examinadora",
  areaDeConcentracao: "Área de concentração",
  datasDeSubmissaoEAprovacao: "Datas de submissão e aprovação",
  tituloEmOutroIdioma: "Título em outro idioma",
  identificacaoEDisponibilidade: "Identificação e disponibilidade",
};

/**
 * A função que o modelo dá ao orientador na folha de aprovação quando a pessoa
 * não escreveu outra ("Orientador(a)"): o campo Função dele a mostra em cinza.
 */
export function funcaoPadraoDoOrientador(modelo: ModeloResolvido, qual: "orientador" | "coorientador" = "orientador"): string {
  const v = valorEfetivo(modelo, `${GRUPO_DAS_PECAS.folhaDeAprovacao}.banca`, `função do ${qual}`)?.valor;
  return v?.tipo === "texto" ? v.valor : "";
}

/** O valor que a peça mostra e o que vai no campo ao editar. */
function valorDaPeca(campo: CampoDaPeca, d: DadosDoTrabalho, modelo: ModeloResolvido, abertura?: Abertura): Pick<Peca, "valor" | "editavel" | "trechos"> {
  switch (campo) {
    case "titulo":
    case "subtitulo": {
      const trechos = trechosDoTitulo(d, campo);
      return { valor: (d[campo] ?? "").trim(), editavel: d[campo] ?? "", ...(temAparencia(trechos) ? { trechos } : {}) };
    }
    case "autores": {
      const nomes = d.autores.map((a) => a.trim()).filter(Boolean);
      return { valor: nomes.join("; "), editavel: nomes.join("\n") };
    }
    case "ano": {
      const ano = anoDoTrabalho(d);
      return { valor: ano ? String(ano) : "", editavel: d.ano !== undefined && Number.isFinite(d.ano) ? String(d.ano) : "" };
    }
    case "dataDeEntrega":
      return { valor: d.dataDeEntrega ? dataDoModelo(d.dataDeEntrega, modelo) : "", editavel: dataParaCampo(d.dataDeEntrega) };
    // Etapa 3j: a data da aprovação, como a de entrega; a banca, um membro por linha (a tela dos membros é da 3j-2).
    case "dataDeAprovacao":
      return { valor: d.dataDeAprovacao ? dataDoModelo(d.dataDeAprovacao, modelo) : "", editavel: dataParaCampo(d.dataDeAprovacao) };
    case "banca": {
      const nomes = (d.banca ?? []).map((m) => nomeDoMembro(d, m)?.trim() ?? "").filter(Boolean);
      return { valor: nomes.join(" · "), editavel: nomes.join("\n") };
    }
    case "natureza":
      return { valor: naturezaDoTrabalho(d), editavel: d.natureza ?? "" };
    case "datasDeSubmissaoEAprovacao":
    case "tituloEmOutroIdioma": {
      const linhas = linhasDoDado(campo, d, modelo, "capa", abertura);
      const titulos = campo !== "tituloEmOutroIdioma" ? [] : resumosComTitulo(abertura, d).map((r) => comUmEspaco(trechosDoTitulo(r)));
      return { valor: linhas.join("; "), editavel: linhas.join("\n"), ...(titulos.some(temAparencia) ? { trechos: titulos.flatMap((t, i) => (i ? [{ texto: "; " }, ...t] : t)) } : {}) };
    }
    // Etapa 3h: a afiliação junta o curso e a instituição; a nota do autor tem quatro partes.
    case "afiliacao": {
      // Etapa 3k-1b: com a lista de afiliações, as afiliações; sem ela, o curso e a instituição.
      const a = d.afiliacoes?.length ? linhasDoDado("afiliacao", d, modelo).join("; ") : afiliacaoDoTrabalho(d);
      return { valor: a, editavel: a };
    }
    case "notaDoAutor": {
      const partes = PARTES_DA_NOTA_DO_AUTOR.map((p) => d.notaDoAutor?.[p]?.trim() ?? "").filter(Boolean);
      return { valor: partes.join(" · "), editavel: partes.join("\n") };
    }
    default: {
      const v = (d[campo] ?? "").trim();
      return { valor: v, editavel: d[campo] ?? "" };
    }
  }
}

export type MudancaDaPeca = { ok: true; dados: DadosDoTrabalho } | { ok: false; erro: string };

/** Os dados com o título ou o subtítulo escrito na folha, com a aparência dele (R27e-3). O título não pode ficar vazio. */
export function mudarTituloDaPeca(d: DadosDoTrabalho, campo: CampoDoTitulo, escrito: readonly TrechoDoTitulo[]): MudancaDaPeca {
  const trechos = comUmEspaco(escrito);
  if (campo === "titulo" && !trechos.length) return { ok: false, erro: "O título do trabalho não pode ficar vazio." };
  return { ok: true, dados: comOTitulo(d, campo, trechos) };
}

/**
 * Os dados com a peça mudada: os autores, um por linha; o ano conferido; a
 * data como vem do campo de data. Texto em branco tira o dado (a natureza em
 * branco volta a ser montada pelo Apud). O título não pode ficar vazio.
 */
export function mudarPeca(d: DadosDoTrabalho, campo: CampoDaPeca, escrito: string): MudancaDaPeca {
  const limpo = escrito.replace(/[ \t]+/g, " ").trim();
  switch (campo) {
    case "autores":
      return { ok: true, dados: { ...d, autores: escrito.split("\n").map((a) => a.replace(/\s+/g, " ").trim()).filter(Boolean) } };
    case "titulo":
      if (!limpo) return { ok: false, erro: "O título do trabalho não pode ficar vazio." };
      return { ok: true, dados: { ...d, titulo: limpo.replace(/\s+/g, " ") } };
    case "ano": {
      const ano = lerAno(limpo);
      if (ano !== undefined && (Number.isNaN(ano) || ano < 1900 || ano > 2200)) return { ok: false, erro: "Escreva o ano com quatro números, como 2026." };
      const novo = { ...d };
      if (ano === undefined) delete novo.ano;
      else novo.ano = ano;
      return { ok: true, dados: novo };
    }
    case "dataDeEntrega":
    case "dataDeAprovacao": {
      const novo = { ...d };
      const data = dataDoCampo(limpo);
      if (data) novo[campo] = data;
      else delete novo[campo];
      return { ok: true, dados: novo };
    }
    case "banca":
      return { ok: false, erro: "A banca tem um campo para cada membro: mude em Configurações › Dados." };
    case "datasDeSubmissaoEAprovacao":
      return { ok: false, erro: "As duas datas ficam em Configurações › Dados." };
    case "tituloEmOutroIdioma":
      return { ok: false, erro: "O título em outro idioma vem do resumo: escreva no resumo de cada idioma." };
    case "natureza": {
      const novo = { ...d };
      const t = escrito.trim();
      if (t) novo.natureza = t;
      else delete novo.natureza;
      return { ok: true, dados: novo };
    }
    case "afiliacao":
      if (d.afiliacoes?.length) return { ok: false, erro: "As afiliações dos autores se mudam em Configurações › Dados." };
      return { ok: false, erro: "A afiliação junta o curso e a instituição: mude cada um em Configurações › Dados." };
    case "notaDoAutor":
      return { ok: false, erro: "A nota do autor tem quatro partes: mude cada uma em Configurações › Dados." };
    default: {
      const novo = { ...d };
      if (limpo) novo[campo] = limpo.replace(/\s+/g, " ");
      else delete novo[campo];
      return { ok: true, dados: novo };
    }
  }
}

/** O texto de uma parte: as linhas sem espaços a mais nas pontas e sem linhas em branco nas pontas. */
function limparLinhas(escrito: string | undefined): string {
  return (escrito ?? "")
    .split("\n")
    .map((l) => l.replace(/[ \t]+/g, " ").trim())
    .join("\n")
    .replace(/^\n+|\n+$/g, "");
}

/**
 * Os dados com as partes de uma peça mudadas (etapa 3h-2): a afiliação muda o
 * curso e a instituição; a nota do autor, as quatro partes dela. Parte em
 * branco tira o dado; a nota sem nenhuma parte sai dos dados.
 */
export function mudarPartesDaPeca(d: DadosDoTrabalho, campo: CampoDaPeca, valores: Record<string, string>): MudancaDaPeca {
  const novo = { ...d };
  if (campo === "afiliacao") {
    for (const { chave } of PARTES_DA_AFILIACAO) {
      const v = (valores[chave] ?? "").replace(/\s+/g, " ").trim();
      if (v) novo[chave] = v;
      else delete novo[chave];
    }
    return { ok: true, dados: novo };
  }
  if (campo === "notaDoAutor") {
    const nota: NotaDoAutor = {};
    for (const { chave } of PARTES_DA_NOTA) {
      const v = limparLinhas(valores[chave]);
      if (v) nota[chave] = v;
    }
    if (Object.keys(nota).length) novo.notaDoAutor = nota;
    else delete novo.notaDoAutor;
    return { ok: true, dados: novo };
  }
  return { ok: false, erro: "Essa peça não tem partes para mudar." };
}

// ---------------------------------------------------------------------------
// A linha do cabeçalho na página de título da APA (etapa 3h-2)

export interface LinhaDoCabecalho {
  /** O modelo diz "título curto: não": a linha fica só como um aviso, com o ⚙ (é por ele que se volta). */
  desligado: boolean;
  /** O que a pessoa escreveu no título curto. */
  escrito: string;
  /** O que vai sair no cabeçalho: o escrito ou, se ela não escreveu, o título do trabalho (se couber). Vazio: nada sai. */
  usado: string;
  /** O que sai veio do título do trabalho. */
  doTitulo: boolean;
  /** Quantas letras e espaços tem o que sai. */
  tamanho: number;
  limite: number;
  /** Passou do limite da APA ou falta o título curto: o que dizer (nada impede o PDF). */
  aviso?: string;
}

/**
 * A linha "Cabeçalho: TÍTULO CURTO" do alto da página de título: ela aparece
 * quando o modelo põe o título curto no cabeçalho deste trabalho (a APA, no
 * artigo profissional) ou, fininha, quando o modelo diz "não" (para a pessoa
 * poder voltar). Nulo: a linha não aparece (o artigo de estudante da APA não
 * leva o título curto).
 */
export function linhaDoCabecalho(modelo: ModeloResolvido, d: DadosDoTrabalho): LinhaDoCabecalho | null {
  const desligado = valorEfetivo(modelo, "pagina.cabecalho", "título curto")?.texto === "não";
  if (!desligado && !cabecalhoComTituloCurto(modelo, d)) return null;
  const curto = tituloCurtoDoTrabalho(d);
  const escrito = d.tituloCurto ?? "";
  // O aviso do título comprido fala das Configurações; aqui a pessoa já está no lugar de escrever.
  const aviso = curto.aviso && !escrito.trim() ? `O título tem ${d.titulo.trim().replace(/\s+/g, " ").length} letras e espaços, mais que as ${LIMITE_DO_TITULO_CURTO} do cabeçalho: escreva um título curto aqui.` : curto.aviso;
  return { desligado, escrito, usado: curto.texto, doTitulo: curto.doTitulo, tamanho: curto.texto.length, limite: LIMITE_DO_TITULO_CURTO, ...(aviso ? { aviso } : {}) };
}

/** Os dados com o título curto escrito (em branco, o dado sai e vale o título do trabalho). */
export function comTituloCurto(d: DadosDoTrabalho, escrito: string): DadosDoTrabalho {
  const novo = { ...d };
  if (escrito.trim()) novo.tituloCurto = escrito;
  else delete novo.tituloCurto;
  return novo;
}

/**
 * Os dados com uma parte da nota do autor escrita (o campo das Configurações ›
 * Dados, que muda a cada letra: o texto fica como a pessoa digita). Em branco,
 * a parte sai; sem nenhuma parte, a nota sai dos dados.
 */
export function comParteDaNota(d: DadosDoTrabalho, chave: keyof NotaDoAutor, escrito: string): DadosDoTrabalho {
  const nota: NotaDoAutor = { ...d.notaDoAutor };
  if (escrito.trim()) nota[chave] = escrito;
  else delete nota[chave];
  const novo = { ...d };
  if (Object.keys(nota).length) novo.notaDoAutor = nota;
  else delete novo.notaDoAutor;
  return novo;
}

/** O título curto como fica ao sair do campo: sem espaços a mais. */
export const tituloCurtoLimpo = (escrito: string) => escrito.replace(/\s+/g, " ").trim();

export interface SituacaoDaPaginaDeTitulo {
  /** O título curto sai no cabeçalho deste trabalho agora. */
  tituloCurtoSai: boolean;
  /** Por que o título curto não sai (para as Configurações › Dados dizerem). */
  porqueOTituloCurtoNaoSai?: string;
  /** A nota do autor sai neste trabalho agora: alguma folha da Abertura (capa, folha de rosto ou página de título) tem a peça. */
  notaDoAutorSai: boolean;
  /** O orientador aparece como "Professor": o modelo pede a página de título em todo trabalho, e ela traz o professor (a APA). */
  orientadorComoProfessor: boolean;
}

/** O modelo põe o nome do orientador na página de título, como "Professor", e não na folha de rosto (R22b: lido do modelo, não do nome da norma). */
function orientadorComoProfessor(modelo: ModeloResolvido): boolean {
  const pede = pedidoNoModelo(modelo);
  const campos = valorEfetivo(modelo, "abertura.paginaDeTitulo", "campos no modo estudante")?.valor;
  return pede("paginaDeTitulo") && !pede("folhaDeRosto") && campos?.tipo === "lista" && campos.itens.some((c) => c.replace(" (opcional)", "").trim() === "professor");
}

/**
 * O que o trabalho faz com o título curto e a nota do autor, para as
 * Configurações › Dados dizerem se saem. Os dois campos existem em qualquer
 * norma (paridade entre as normas): o cabeçalho com o título curto é uma
 * opção de Página › Cabeçalho, e a nota do autor é uma peça que qualquer folha
 * pode ter.
 */
export function situacaoDaPaginaDeTitulo(modelo: ModeloResolvido, d: DadosDoTrabalho, abertura: Abertura): SituacaoDaPaginaDeTitulo {
  const tituloCurtoSai = cabecalhoComTituloCurto(modelo, d);
  const quando = valorEfetivo(modelo, "pagina.cabecalho", "título curto")?.texto;
  const porque =
    quando === "não"
      ? "o cabeçalho com o título curto está desligado neste trabalho (dá para ligar em Página › Cabeçalho)."
      : "o modelo põe o título curto no cabeçalho só do artigo, no modo profissional (dá para trocar para “sempre” em Página › Cabeçalho).";
  const notaDoAutorSai = abertura.blocos.some((b) => {
    if (b.tipo !== "capa" && b.tipo !== "folhaDeRosto" && b.tipo !== "paginaDeTitulo") return false;
    const faixas = b.faixas ?? faixasDasPecas(modelo, b.tipo, undefined, d);
    return FAIXAS.some((f) => faixas[f].some((p) => p.tipo === "dado" && p.campo === "notaDoAutor"));
  });
  return { tituloCurtoSai, ...(tituloCurtoSai ? {} : { porqueOTituloCurtoNaoSai: porque }), notaDoAutorSai, orientadorComoProfessor: orientadorComoProfessor(modelo) };
}

// ---------------------------------------------------------------------------
// A ficha catalográfica (etapa 3h-2)

/** A forma da ficha como o modelo a pede, numa frase curta: "Não entra na contagem das páginas · no pé da página · 12,5 cm de largura". */
export function formaDaFicha(modelo: ModeloResolvido): string {
  const el = "abertura.fichaCatalografica";
  const contada = valorEfetivo(modelo, el, "contada")?.valor;
  const posicao = valorEfetivo(modelo, el, "posição na página")?.texto;
  const largura = valorEfetivo(modelo, el, "largura")?.valor;
  const partes = [
    contada?.tipo === "simnao" ? (contada.valor ? "Entra na contagem das páginas" : "Não entra na contagem das páginas") : undefined,
    posicao,
    largura?.tipo === "medida" ? `${String(largura.numero).replace(".", ",")} cm de largura` : undefined,
  ];
  return partes.filter(Boolean).join(" · ");
}

/** O que dizer da ficha posta: o nome do arquivo e, no PDF, o tamanho da página. */
export function descricaoDaFicha(imagem: { formato: string; nome?: string; largura?: number; altura?: number } | undefined): string {
  if (!imagem) return "";
  const nome = imagem.nome ?? "arquivo guardado no trabalho";
  if (imagem.formato !== "pdf" || !imagem.largura || !imagem.altura) return nome;
  // Pontos (1/72 de polegada) para centímetros.
  const cm = (pt: number) => (Math.round(((pt * 2.54) / 72) * 10) / 10).toString().replace(".", ",");
  return `${nome} · PDF, página de ${cm(imagem.largura)} × ${cm(imagem.altura)} cm`;
}

// ---------------------------------------------------------------------------
// As listas de ilustrações e de tabelas (etapa 3g-2): as linhas como vão sair

export interface LinhaDaLista {
  /** "Figura 1 –": o nome, o número e o separador do modelo. */
  prefixo: string;
  /** O título (só o texto, sem citações e notas). Vazio quando a figura ou tabela ainda não tem título. */
  titulo: string;
  /** O mesmo título, com as fórmulas, para a tela desenhar (R27o-6, item 53). */
  trechos: readonly Trecho[];
}

/**
 * As linhas da lista, na ordem do texto, com a mesma conta do PDF
 * (modelos/ilustracoes.ts). Sem a página: ela só existe depois de montar o PDF
 * (fica na Prévia). A lista de ilustrações junta figuras, quadros e gráficos;
 * a de tabelas, só as tabelas.
 */
export function linhasDaLista(blocos: Bloco[], modelo: ModeloResolvido, qual: ListaDaIlustracao, especie?: string): LinhaDaLista[] {
  const separador = (SINAIS_DOS_SEPARADORES[valorEfetivo(modelo, "ilustracoes.identificacao", "separador")?.texto ?? ""] ?? " – ").trimEnd();
  return numerarIlustracoes(blocos, modelo)
    .filter((n) => (qual === "tabelas" ? n.lista === "tabelas" : entraNaListaDeIlustracoes(n, especie)))
    .map((n) => ({ prefixo: `${n.rotulo} ${n.numeroEscrito}${separador}`, titulo: textoSimples(tituloNaLista(n.bloco)).trim(), trechos: tituloNaLista(n.bloco) }));
}

/** O que a lista diz quando o texto ainda não tem nada para ela. */
export const listaSemNada = (qual: ListaDaIlustracao, especie?: string) =>
  qual === "tabelas"
    ? "Nenhuma tabela no texto ainda: a lista não sai no PDF."
    : especie
      ? `Nada com o nome ${especie} no texto ainda: a lista não sai no PDF.`
      : "Nenhuma figura no texto ainda: a lista não sai no PDF.";
