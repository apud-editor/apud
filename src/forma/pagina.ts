// A forma resolvida da página (etapa 6a-1; até lá, conversor/numeracao.ts):
// o papel, as margens, a numeração das páginas e das linhas, as colunas, a
// imagem de fundo e o cabeçalho, como valores.
//
// A numeração das páginas e a página, como valores (etapa 3k-1a).
//
// O modelo guarda a numeração como uma lista de partes: as páginas antes do
// texto e as páginas do texto em diante. Cada parte tem os algarismos, a
// contagem, se o número aparece, o lugar e a distância. O conversor do PDF
// (typst.ts) e, na etapa 6, o do Word leem esta lista: cada parte vira uma
// seção do Word, com o formato do número ("i", "1"), o "iniciar em" e o
// cabeçalho vazio quando o número não aparece. O mesmo vale para o frente e
// verso (margens interna e externa, lado do número no verso, seção primária em
// página ímpar) e para o papel.
//
// Nenhuma conta aqui depende de algo que só o Typst faz (medir um texto na hora,
// dividir o espaço que sobra): são valores do modelo, lidos com a herança.

import type { ModeloResolvido } from "../modelos/tipos";
import { valorEfetivo } from "../modelos/herdar";
import { COMECOS_DAS_LINHAS, SEM_NUMERO_DA_PAGINA, ALGARISMOS_DA_PAGINA, ONDE_VAI_A_IMAGEM_DE_FUNDO, type Papel } from "../modelos/elementos";
import { Leitor } from "./leitor";
import { emCm, LINHA_SIMPLES, type Destaque, type Medida } from "./medidas";

export type Algarismos = (typeof ALGARISMOS_DA_PAGINA)[number];

/** O formato do número como o Typst e o Word o escrevem: "1" (arábicos), "i" ou "I" (romanos). */
export type FormatoDoNumero = "1" | "i" | "I";

export const FORMATO_DOS_ALGARISMOS: Record<Algarismos, FormatoDoNumero> = {
  arábicos: "1",
  "romanos minúsculos": "i",
  "romanos maiúsculos": "I",
};

/** Lado em que o número fica na página. */
export type LadoDoNumero = "direita" | "esquerda" | "centro";

/** Onde o número fica: o canto ou o centro, de cima ou de baixo, e a que distância das bordas. */
export interface LugarDoNumero {
  /** "canto superior direito", "centro inferior"... (o valor do modelo). */
  posicao: string;
  lado: LadoDoNumero;
  /** Em cima ou embaixo; "nenhum": a página sai sem número (R27o-8), e a contagem continua. */
  vertical: "alto" | "pe" | "nenhum";
  /** A distância da borda de cima (ou de baixo), em cm: a do modelo, ou a que cabe na margem (R27o-2; `distanciaQueCabe`). */
  distanciaVertical: number;
  /** A distância da lateral, em cm; "na margem" alinha o número à margem do texto. */
  distanciaLateral: number | "na margem";
}

export interface ParteDaNumeracao {
  parte: "antesDoTexto" | "texto";
  algarismos: Algarismos;
  formato: FormatoDoNumero;
  /**
   * Como a contagem começa. Antes do texto: "desde o início" (a primeira página
   * contada é a 1). No texto: "continua" (segue a das páginas de antes) ou
   * "recomeça em 1".
   */
  contagem: "desde o início" | "continua" | "recomeça em 1";
  /** Se o número aparece nas páginas da parte (a contagem corre mesmo quando ele não aparece). */
  aparece: boolean;
  /** Onde o número fica nas páginas da frente (ímpares, em frente e verso). */
  lugar: LugarDoNumero;
}

export interface NumeracaoDasPaginas {
  antesDoTexto: ParteDaNumeracao;
  texto: ParteDaNumeracao;
  /** A capa conta (APA) ou só a folha de rosto em diante (ABNT, NBR 14724). */
  contarACapa: boolean;
  /** Em frente e verso, onde o número fica nas páginas pares (o verso); undefined quando é só frente. */
  lugarNoVerso?: LugarDoNumero;
}

/** A impressão: as margens e o começo das seções, como valores (para o PDF e para o Word). */
export interface PaginaImpressa {
  papel: Papel;
  /** As quatro margens, em cm. Em frente e verso, a esquerda é a interna e a direita é a externa. */
  margens: { superior: number; inferior: number; esquerda: number; direita: number };
  frenteEVerso: boolean;
  /** Em frente e verso, as margens trocam de lado no verso. */
  invertidasNoVerso: boolean;
  /** Em frente e verso, cada seção primária começa numa página ímpar. */
  secaoPrimariaEmPaginaImpar: boolean;
  /** O papel Carta (21,59 × 27,94 cm) ou o A4 (21 × 29,7 cm), em cm. */
  tamanho: { largura: number; altura: number };
}

export const TAMANHO_DO_PAPEL: Record<Papel, { largura: number; altura: number }> = {
  A4: { largura: 21, altura: 29.7 },
  Carta: { largura: 21.59, altura: 27.94 },
};

function leitura(modelo: ModeloResolvido) {
  const v = (el: string, p: string) => {
    const x = valorEfetivo(modelo, el, p);
    if (!x) throw new Error(`o modelo ${modelo.identificacao.nome} não dá valor a “${p}” em ${el}`);
    return x;
  };
  const texto = (el: string, p: string) => v(el, p).texto;
  const cm = (el: string, p: string): number => {
    const x = v(el, p).valor;
    if (x.tipo !== "medida") throw new Error(`“${p}” em ${el} precisa ser uma medida`);
    return x.numero;
  };
  return { texto, cm };
}

/** O que fica sempre livre entre o número (ou o cabeçalho) e o texto da página, em cm. */
const FOLGA_ATE_O_TEXTO = 0.25;
/** O que ainda se aceita a mais, em cm: um décimo de milímetro não se vê, nem no Word. */
const UM_FIO = 0.01;

/** Se o alto da página leva o cabeçalho (o título curto ou o da seção), e não só o número. */
const comCabecalho = (r: Leitor): boolean => r.sim("pagina.cabecalho", "título da seção") || r.texto("pagina.cabecalho", "título curto") !== "não";

/**
 * A distância da borda em que o número e o cabeçalho saem (R27o-2), em cm. A que o modelo pede, enquanto eles couberem na
 * margem sem encostar no texto; quando não, a maior que cabe com uma folga: o número vai para mais perto da borda, e o texto continua na
 * margem pedida. O PDF e o Word leem daqui (o Word, sozinho, empurraria o texto).
 */
function distanciaQueCabe(modelo: ModeloResolvido, onde: "alto" | "pe", pedida: number): number {
  const r = new Leitor(modelo);
  const letra = Math.max(emCm(r.medida("pagina.numero", "tamanho")), comCabecalho(r) ? emCm(r.medida("pagina.cabecalho", "tamanho")) : 0);
  // A altura da letra, com a perna do "g" do cabeçalho; e a linha do Word, que tem também a altura da letra do texto.
  const altura = Math.max(0.95 * letra + FOLGA_ATE_O_TEXTO, 1.25 * Math.max(letra, emCm(r.medida("texto", "tamanho"))));
  const margem = emCm(r.medida("pagina", onde === "alto" ? "margem superior" : "margem inferior"));
  // Cabe enquanto a linha inteira do número fica na margem: nada encosta, e o Word não empurra o texto.
  if (pedida + LINHA_SIMPLES * Math.max(letra, emCm(r.medida("texto", "tamanho"))) <= margem + UM_FIO) return pedida;
  return Math.max(0, Math.floor((margem - altura) * 100) / 100);
}

/** Uma distância que saiu diferente da pedida: a do número ou a do cabeçalho, e a margem em que ela não cabia. */
export interface DistanciaMudada {
  oQue: "o número" | "o cabeçalho";
  margem: "superior" | "inferior";
  /** O tamanho da margem e a distância que saiu, em cm. */
  tamanhoDaMargem: number;
  distancia: number;
}

/** As distâncias do número e do cabeçalho que não cabem na margem (R27o-2), para as Configurações dizerem. */
export function distanciasMudadas(modelo: ModeloResolvido): DistanciaMudada[] {
  const { cm } = leitura(modelo);
  const numeracao = numeracaoDasPaginas(modelo);
  const lugares = [numeracao.texto.lugar, lugarNaPagina(numeracao, numeracao.texto, true)];
  const pedida = cm("pagina.numero", "distância vertical");
  const mudada = (oQue: DistanciaMudada["oQue"], onde: "alto" | "pe"): DistanciaMudada[] => {
    const distancia = distanciaQueCabe(modelo, onde, pedida);
    const margem = onde === "alto" ? "superior" : "inferior";
    return distancia === pedida ? [] : [{ oQue, margem, tamanhoDaMargem: cm("pagina", `margem ${margem}`), distancia }];
  };
  const noAlto = lugares.some((l) => l.vertical === "alto");
  return [...(noAlto ? mudada("o número", "alto") : comCabecalho(new Leitor(modelo)) ? mudada("o cabeçalho", "alto") : []), ...(lugares.some((l) => l.vertical === "pe") ? mudada("o número", "pe") : [])];
}

/** O lugar do número de um elemento (a parte ou o Número da página): a posição pedida e as distâncias que valem para ele. */
function lugar(modelo: ModeloResolvido, elemento: string, propriedade: string): LugarDoNumero {
  const { texto, cm } = leitura(modelo);
  const posicao = texto(elemento, propriedade);
  const lateral = texto(elemento, "distância lateral");
  const vertical = posicao === SEM_NUMERO_DA_PAGINA ? "nenhum" : posicao.includes("superior") ? "alto" : "pe";
  return {
    posicao,
    lado: posicao.includes("direito") ? "direita" : posicao.includes("esquerdo") ? "esquerda" : "centro",
    vertical,
    distanciaVertical: vertical === "nenhum" ? cm(elemento, "distância vertical") : distanciaQueCabe(modelo, vertical, cm(elemento, "distância vertical")),
    distanciaLateral: lateral === "na margem" ? "na margem" : cm(elemento, "distância lateral"),
  };
}

/**
 * O lugar do número numa página de uma parte: no verso, o do verso. Sem número na frente, o verso também sai sem ele (R27o-8): a
 * posição do verso só diz de que lado o número fica.
 */
export const lugarNaPagina = (numeracao: NumeracaoDasPaginas, parte: ParteDaNumeracao, noVerso: boolean): LugarDoNumero =>
  noVerso && numeracao.lugarNoVerso && parte.lugar.vertical !== "nenhum" ? numeracao.lugarNoVerso : parte.lugar;

/** Os lugares em que o número pode sair neste trabalho (nenhum, quando as páginas saem sem ele). */
export const lugaresDoNumero = (numeracao: NumeracaoDasPaginas): LugarDoNumero[] =>
  [numeracao.antesDoTexto, numeracao.texto].flatMap((parte) => [parte.lugar, lugarNaPagina(numeracao, parte, true)]).filter((l) => l.vertical !== "nenhum");

/** Se o trabalho sai em frente e verso (e, por isso, as regras do verso valem). */
export function emFrenteEVerso(modelo: ModeloResolvido): boolean {
  return valorEfetivo(modelo, "pagina", "impressão")?.texto === "frente e verso";
}

/**
 * Se uma página "não contada" (a ficha catalográfica) sai da contagem (3n-1a).
 * Só na impressão só de frente: em frente e verso, a ficha ocupa o verso da
 * folha de rosto, e as páginas contam todas (NBR 14724:2024, 5.3). Tirar a
 * ficha da contagem ali poria número par nas páginas da frente, daí em diante.
 */
export function paginaNaoContadaSai(modelo: ModeloResolvido, contada: boolean): boolean {
  return !contada && !emFrenteEVerso(modelo);
}

/** O papel do trabalho: o A4 ou o Carta. */
export function papelDoModelo(modelo: ModeloResolvido): Papel {
  return valorEfetivo(modelo, "pagina", "papel")?.texto === "Carta" ? "Carta" : "A4";
}

/**
 * A numeração das páginas como lista de partes. É a conta que o PDF usa e que o
 * Word vai usar: antes do texto (capa, folha de rosto, resumo, sumário...) e do
 * texto em diante (inclui as referências, os apêndices e os anexos).
 */
export function numeracaoDasPaginas(modelo: ModeloResolvido): NumeracaoDasPaginas {
  const { texto } = leitura(modelo);
  const algarismos = (el: string) => texto(el, "algarismos") as Algarismos;
  const antes = algarismos("pagina.numero.antesDoTexto");
  const noTexto = algarismos("pagina.numero.texto");
  const mostrarDesde = texto("pagina.numero", "mostrar desde");
  return {
    antesDoTexto: {
      parte: "antesDoTexto",
      algarismos: antes,
      formato: FORMATO_DOS_ALGARISMOS[antes],
      contagem: "desde o início",
      aparece: mostrarDesde === "primeira página contada",
      lugar: lugar(modelo, "pagina.numero.antesDoTexto", "posição"),
    },
    texto: {
      parte: "texto",
      algarismos: noTexto,
      formato: FORMATO_DOS_ALGARISMOS[noTexto],
      contagem: texto("pagina.numero.texto", "contagem") === "recomeça em 1" ? "recomeça em 1" : "continua",
      aparece: true,
      lugar: lugar(modelo, "pagina.numero.texto", "posição"),
    },
    contarACapa: texto("pagina.numero", "contar desde") === "capa",
    ...(emFrenteEVerso(modelo) ? { lugarNoVerso: lugar(modelo, "pagina.numero", "página no verso, posição do número") } : {}),
  };
}

/** O papel, as margens e as regras do frente e verso, como valores. */
export function paginaImpressa(modelo: ModeloResolvido): PaginaImpressa {
  const { texto, cm } = leitura(modelo);
  const frenteEVerso = emFrenteEVerso(modelo);
  const papel = papelDoModelo(modelo);
  return {
    papel,
    margens: { superior: cm("pagina", "margem superior"), inferior: cm("pagina", "margem inferior"), esquerda: cm("pagina", "margem esquerda"), direita: cm("pagina", "margem direita") },
    frenteEVerso,
    invertidasNoVerso: frenteEVerso && texto("pagina", "margens, inverter no verso") === "sim",
    secaoPrimariaEmPaginaImpar: frenteEVerso && texto("titulos.nivel1", "seção primária, em frente e verso") === "página ímpar",
    tamanho: TAMANHO_DO_PAPEL[papel],
  };
}

export { numeroEmLetra, numeroNaForma, numeroRomano } from "../modelos/algarismos";

/** A forma da página: o que o conversor escreve no começo do trabalho, valendo para todas as páginas. */
export interface FormaDaPagina {
  impressa: PaginaImpressa;
  /** As margens na unidade do modelo (a mesma conta de `impressa.margens`, que as dá em cm). */
  margens: { esquerda: Medida; superior: Medida; direita: Medida; inferior: Medida };
  numeracao: NumeracaoDasPaginas;
  /** O tamanho do número da página (e o dos números das linhas). */
  tamanhoDoNumero: Medida;
  /** ABNT: o número só aparece a partir da primeira folha do texto; APA: desde a primeira página contada. */
  numeroSoNoTexto: boolean;
  /** 3n-1a (ideia 36): o texto em duas colunas e o espaço entre elas. */
  colunas: { duas: false } | { duas: true; espaco: Medida };
  /** 3n-1a (ideia 4): a numeração das linhas, do texto em diante ou (R27o-8) desde o título e o resumo; null quando não há. */
  numeracaoDasLinhas: { aCadaPagina: boolean; lado: "esquerdo" | "direito"; desdeAPrimeiraPagina: boolean } | null;
  /** 3n-1a (ideia 25): onde a imagem de fundo do modelo aparece e o tamanho dela (a imagem está nos dados da instituição). */
  fundo: { onde: (typeof ONDE_VAI_A_IMAGEM_DE_FUNDO)[number]; dentroDasMargens: boolean };
  /** O cabeçalho (etapa 3h, 3n-1a): o título da seção, o destaque, a posição, o tamanho e a distância da borda de cima. */
  cabecalho: { tituloDaSecao: boolean; destaque: Destaque; centralizado: boolean; tamanho: Medida; distanciaVertical: Medida };
}

/** A forma da página, lida do modelo. */
export function formaDaPagina(modelo: ModeloResolvido): FormaDaPagina {
  const r = new Leitor(modelo);
  const duas = r.texto("pagina", "colunas") === "duas";
  // O cabeçalho anda na altura do número, e cabe na margem como ele (R27o-2).
  const pedida = r.medida("pagina.numero", "distância vertical");
  const doCabecalho = distanciaQueCabe(modelo, "alto", emCm(pedida));
  return {
    impressa: paginaImpressa(modelo),
    margens: {
      esquerda: r.medida("pagina", "margem esquerda"),
      superior: r.medida("pagina", "margem superior"),
      direita: r.medida("pagina", "margem direita"),
      inferior: r.medida("pagina", "margem inferior"),
    },
    numeracao: numeracaoDasPaginas(modelo),
    tamanhoDoNumero: r.medida("pagina.numero", "tamanho"),
    numeroSoNoTexto: r.texto("pagina.numero", "mostrar desde") === "primeira folha do texto",
    colunas: duas ? { duas, espaco: r.medida("pagina", "espaço entre as colunas") } : { duas },
    numeracaoDasLinhas: r.sim("pagina", "numeração das linhas")
      ? { aCadaPagina: r.texto("pagina", "numeração das linhas, contagem") === "a cada página", lado: r.texto("pagina", "numeração das linhas, lado") === "direito" ? "direito" : "esquerdo", desdeAPrimeiraPagina: r.texto("pagina", "numeração das linhas, começa") === COMECOS_DAS_LINHAS[1] }
      : null,
    fundo: {
      onde: r.texto("pagina", "imagem de fundo") as FormaDaPagina["fundo"]["onde"],
      dentroDasMargens: r.texto("pagina", "imagem de fundo, tamanho") === "dentro das margens",
    },
    cabecalho: {
      tituloDaSecao: r.sim("pagina.cabecalho", "título da seção"),
      destaque: r.destaque("pagina.cabecalho", "destaque"),
      centralizado: r.texto("pagina.cabecalho", "posição") === "centralizado",
      tamanho: r.medida("pagina.cabecalho", "tamanho"),
      distanciaVertical: doCabecalho === emCm(pedida) ? pedida : { numero: doCabecalho, unidade: "cm" },
    },
  };
}
