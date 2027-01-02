// A forma resolvida das figuras e tabelas (etapa 6a-1): a identificação
// ("Figura 1 – Título"), a fonte e a nota, a legenda (o lugar e os
// alinhamentos, 3n-2a), os espaços, a posição e, na tabela, os fios, as
// células, a largura, a entrelinha, o tamanho e a continuidade numa página
// seguinte. Cada figura ou tabela lê o elemento dela (Figura, Tabela ou
// Quadro), com as exceções "só esta" (etapa 3d).
//
// A largura das colunas e os fios de cada tabela, como valores prontos para o
// Word, ficam em tabelas.ts.

import type { Excecoes, Ilustracao, TamanhoDoEspaco } from "../documento/modelo";
import type { DestaqueDoCodigo } from "../codigo/destaque";
import { LUGARES_DA_FIGURA, LUGARES_DA_NOTA, LUGARES_DAS_FIGURAS_NO_TRABALHO, LUGARES_DAS_TABELAS_NO_TRABALHO, SINAIS_DOS_SEPARADORES, TABELAS_CURTAS } from "../modelos/elementos";
import { ELEMENTO_DO_QUADRO } from "../modelos/excecoes";
import { formaDasPartes, type FormaDasPartes } from "../modelos/partes-da-figura";
import type { ModeloResolvido } from "../modelos/tipos";
import { Leitor, LeitorDoBloco } from "./leitor";
import { emCm, type Destaque, type Medida } from "./medidas";
import type { FormaDaPagina } from "./pagina";
import { larguraDoTextoNaPagina } from "./tabelas";

/** O lugar da identificação e os alinhamentos da legenda, pelo nome do modelo ("à esquerda", "centralizado", "à direita"). */
export interface FormaDaLegenda {
  /** 3n-2a (ideia 18): a identificação embaixo da ilustração, e não em cima. */
  identificacaoEmbaixo: boolean;
  alinhamentoDaIdentificacao: string;
  alinhamentoDaFonte: string;
}

/**
 * Tabela em mais de uma página (IBGE, 8.3): número e título repetidos em cada
 * página, com as indicações da primeira, das do meio e da última.
 */
export interface ContinuidadeDaTabela {
  continua: string;
  continuacao: string;
  conclusao: string;
  /** As indicações à direita (senão, à esquerda). */
  direita: boolean;
}

/** A forma do corpo de uma tabela. */
export interface FormaDaTabela {
  /** Os fios do IBGE e da APA (em cima e embaixo do cabeçalho e no fim, sem fios nas laterais); senão, todos. */
  fiosDoIBGE: boolean;
  /** O cabeçalho ao centro, a primeira coluna à esquerda e as demais ao centro; senão, como o texto. */
  alinharCelulas: boolean;
  /** O texto do cabeçalho em negrito (R27o-3), igual na tela. */
  cabecalhoEmNegrito: boolean;
  /** A tabela na largura do conteúdo, no meio da página (IBGE); senão, na largura do texto. */
  naLarguraDoConteudo: boolean;
  /** A entrelinha dentro da tabela (1 = simples). */
  entrelinha: number;
  /** O tamanho da letra dentro da tabela. */
  tamanho: Medida;
  /** A tabela que cabe numa página não se parte (R27o-7). */
  curtaInteira: boolean;
  /** Null: só o cabeçalho se repete numa página seguinte. */
  continuidade: ContinuidadeDaTabela | null;
}

/** O que muda de uma figura ou tabela para outra: o elemento dela e as exceções "só esta". */
export interface FormaDaIlustracao {
  centralizada: boolean;
  espacoAntes: TamanhoDoEspaco;
  espacoDepois: TamanhoDoEspaco;
  legenda: FormaDaLegenda;
  /** Só na figura: ela fica no alto ou no pé da página, onde couber melhor, e não onde está no texto (R27o-4). */
  ondeCouber?: true;
  /** Só na tabela (e no quadro feito como tabela, 3l-1, que lê o elemento dele). */
  tabela?: FormaDaTabela;
}

/** A forma das figuras e tabelas. */
export interface FormaDasIlustracoes extends FormaDaIlustracao {
  /** "Figura 1" com o destaque do número; o título com o dele. */
  destaqueDoNumero: Destaque;
  destaqueDoTitulo: Destaque;
  /** O título na linha de baixo do número (APA); senão, na mesma linha, depois do separador. */
  tituloNaLinhaDeBaixo: boolean;
  /** As linhas de baixo de um título comprido começam sob a primeira letra dele, e não na margem (R27o-3). Só com o título na linha do número. */
  linhasSobOTitulo: boolean;
  /** O sinal entre o número e o título (" – "). */
  separador: string;
  /** A entrelinha da identificação. */
  entrelinhaDaIdentificacao: number;
  /** A fonte vai dentro da nota ("Nota. ... Fonte"), em vez de "Fonte: ..." e depois a nota. */
  fonteDentroDaNota: boolean;
  destaqueDoRotuloDaNota: Destaque;
  rotuloDaFonte: string;
  /** A fonte quando a ilustração é da pessoa ("Elaborado pelo autor"; vazia, se o modelo não diz). */
  fonteSua: string;
  /** Vazio, a nota começa direto no texto dela (R27o-7). */
  rotuloDaNota: string;
  /** A nota segue o título, na mesma linha, e não embaixo da figura ou da tabela (R27o-7). */
  notaNoTitulo: boolean;
  /** Onde as figuras e as tabelas saem (R27o-7; percurso/no-fim.ts). */
  noTrabalho: LugarNoTrabalho;
  /** O título e a fonte na largura da ilustração (ABNT); senão, na largura do texto. */
  naLarguraDaIlustracao: boolean;
  /** O tamanho e a entrelinha da fonte e da nota (ABNT: menor, simples). */
  tamanhoDoRodape: Medida;
  entrelinhaDoRodape: number;
  /** A tabela nas regras gerais (a do elemento Tabela). */
  tabela: FormaDaTabela;
  /** A figura com partes (R26b): a letra de cada uma e o lugar dela e da legenda. */
  partes: FormaDasPartes;
  /** Como as palavras de um código se destacam (R27d-1), igual em todos. */
  destaqueDoCodigo: DestaqueDoCodigo;
  /** A largura do texto na página, em cm, para a largura padrão das figuras. */
  larguraDoTexto: number;
  /** Na página deitada (R26a): a altura que uma figura não passa, em cm. Na página em pé, não há. */
  alturaDaFigura?: number;
  /** A forma de uma figura ou tabela: a do elemento dela, com as exceções "só esta". */
  doBloco(b: Ilustracao): FormaDaIlustracao;
}

/** Onde as figuras e as tabelas saem (R27o-7): no texto, no fim do trabalho ou, das figuras, só as legendas no fim. */
export interface LugarNoTrabalho {
  figuras: "texto" | "fim" | "legendas";
  tabelas: "texto" | "fim";
}

export function lugarNoTrabalho(modelo: ModeloResolvido): LugarNoTrabalho {
  const r = new Leitor(modelo);
  const figuras = LUGARES_DAS_FIGURAS_NO_TRABALHO.indexOf(r.texto("ilustracoes.figura", "lugar no trabalho") as (typeof LUGARES_DAS_FIGURAS_NO_TRABALHO)[number]);
  return {
    figuras: figuras === 2 ? "legendas" : figuras === 1 ? "fim" : "texto",
    tabelas: r.texto("ilustracoes.tabela", "lugar no trabalho") === LUGARES_DAS_TABELAS_NO_TRABALHO[1] ? "fim" : "texto",
  };
}

/** O elemento de uma figura ou tabela no modelo (o quadro feito como tabela lê o dele, que herda da Tabela). */
export const elementoDaIlustracao = (b: Ilustracao): string =>
  b.tipo === "figura" ? "ilustracoes.figura" : b.tipo === "codigo" ? "ilustracoes.codigo" : b.tipo === "algoritmo" ? "ilustracoes.algoritmo" : b.especie === "quadro" ? ELEMENTO_DO_QUADRO : "ilustracoes.tabela";

function formaDaLegenda(r: Leitor, el: string): FormaDaLegenda {
  return {
    identificacaoEmbaixo: r.texto(el, "lugar da identificação") === "embaixo",
    alinhamentoDaIdentificacao: r.texto(el, "alinhamento da identificação"),
    alinhamentoDaFonte: r.texto(el, "alinhamento da fonte"),
  };
}

function continuidadeDaTabela(r: Leitor, el: string): ContinuidadeDaTabela | null {
  if (r.texto(el, "em mais de uma página") !== "número, título e cabeçalho repetidos em cada página") return null;
  const [continua, continuacao, conclusao] = r.lista(el, "indicações");
  return { continua, continuacao, conclusao, direita: r.texto(el, "posição das indicações") !== "à esquerda" };
}

function formaDaTabela(r: Leitor, el: string, continuidade: ContinuidadeDaTabela | null): FormaDaTabela {
  return {
    fiosDoIBGE: r.texto(el, "fios") === "acima e abaixo do cabeçalho e no fim, sem fios nas laterais",
    alinharCelulas: r.texto(el, "alinhamento das células") === "cabeçalho ao centro, primeira coluna à esquerda, demais ao centro",
    cabecalhoEmNegrito: r.texto(el, "destaque do cabeçalho") === "negrito",
    naLarguraDoConteudo: r.texto(el, "largura") === "largura do conteúdo",
    entrelinha: r.numero(el, "entrelinha"),
    tamanho: r.medida(el, "tamanho"),
    curtaInteira: r.texto(el, "tabela curta") === TABELAS_CURTAS[0],
    continuidade,
  };
}

function formaDoElemento(r: Leitor, el: string): Omit<FormaDaIlustracao, "tabela"> {
  return {
    centralizada: r.texto(el, "posição") !== "à esquerda",
    espacoAntes: r.espaco(el, "espaço antes"),
    espacoDepois: r.espaco(el, "espaço depois"),
    legenda: formaDaLegenda(r, el),
  };
}

/** A forma das figuras e tabelas do modelo. */
export function formaDasIlustracoes(modelo: ModeloResolvido): FormaDasIlustracoes {
  const r = new Leitor(modelo);
  const tabela = formaDaTabela(r, "ilustracoes.tabela", continuidadeDaTabela(r, "ilustracoes.tabela"));
  return {
    destaqueDoNumero: r.destaque("ilustracoes.identificacao", "destaque do número"),
    destaqueDoTitulo: r.destaque("ilustracoes.identificacao", "destaque do título"),
    tituloNaLinhaDeBaixo: r.sim("ilustracoes.identificacao", "título na linha de baixo"),
    linhasSobOTitulo: !r.sim("ilustracoes.identificacao", "título na linha de baixo") && r.texto("ilustracoes.identificacao", "linhas seguintes") === "sob o título",
    separador: SINAIS_DOS_SEPARADORES[r.texto("ilustracoes.identificacao", "separador")] ?? " – ",
    entrelinhaDaIdentificacao: r.numero("ilustracoes.identificacao", "entrelinha"),
    fonteDentroDaNota: r.sim("ilustracoes.fonte", "fonte dentro da nota"),
    destaqueDoRotuloDaNota: r.destaque("ilustracoes.fonte", "destaque do rótulo da nota"),
    rotuloDaFonte: r.texto("ilustracoes.fonte", "rótulo da fonte"),
    fonteSua: r.textoOuVazio("ilustracoes.fonte", "fonte quando é sua"),
    rotuloDaNota: r.textoOuVazio("ilustracoes.fonte", "rótulo da nota"),
    notaNoTitulo: r.texto("ilustracoes.fonte", "lugar da nota") === LUGARES_DA_NOTA[1],
    noTrabalho: lugarNoTrabalho(modelo),
    naLarguraDaIlustracao: r.texto("ilustracoes", "largura do título e da fonte") === "largura da ilustração",
    tamanhoDoRodape: r.medida("ilustracoes.fonte", "tamanho"),
    entrelinhaDoRodape: r.numero("ilustracoes.fonte", "entrelinha"),
    ...formaDoElemento(r, "ilustracoes"),
    tabela,
    partes: formaDasPartes(modelo),
    destaqueDoCodigo: r.texto("ilustracoes.codigo", "destaque do código") as DestaqueDoCodigo,
    larguraDoTexto: larguraDoTextoNaPagina(modelo),
    doBloco(b) {
      const el = elementoDaIlustracao(b);
      const rb = new LeitorDoBloco(modelo, el, b.excecoes ?? ({} as Excecoes));
      const forma = formaDoElemento(rb, el);
      if (b.tipo === "figura" && rb.texto(el, "lugar na página") === LUGARES_DA_FIGURA[1]) return { ...forma, ondeCouber: true };
      if (b.tipo !== "tabela") return forma;
      // A continuidade da Tabela é a de todas; o Quadro lê a dele.
      const continuidade = el === "ilustracoes.tabela" ? tabela.continuidade : continuidadeDaTabela(rb, el);
      return { ...forma, tabela: formaDaTabela(rb, el, continuidade) };
    },
  };
}

/**
 * A largura, em cm, de onde a ilustração fica: a do texto ou, no texto em duas colunas (6c), a da coluna, menos
 * quando ela ocupa as duas. É sobre ela que valem a porcentagem da figura (e a largura padrão, o tamanho natural da
 * imagem) e as larguras da tabela: no PDF, o bloco fica dentro da coluna, e o Word faz a mesma conta.
 */
export function larguraDaArea(b: Pick<Ilustracao, "duasColunas">, forma: { ilustracoes: Pick<FormaDasIlustracoes, "larguraDoTexto">; pagina: Pick<FormaDaPagina, "colunas"> }): number {
  const texto = forma.ilustracoes.larguraDoTexto;
  const colunas = forma.pagina.colunas;
  return colunas.duas && !b.duasColunas ? (texto - emCm(colunas.espaco)) / 2 : texto;
}
