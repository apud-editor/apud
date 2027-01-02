// O número de cada figura e tabela (etapa 3g): uma conta só para o PDF, a lista
// de ilustrações, a lista de tabelas e a referência cruzada ("ver Tabela 2"),
// para o editor e o PDF nunca discordarem.
//
//   - ABNT: cada espécie do modelo tem a contagem dela (Figura 1, Quadro 1,
//     Gráfico 1, Tabela 1), na ordem do texto.
//   - Uma espécie que o modelo não tem entra na contagem da primeira (na APA,
//     figura, quadro e gráfico são todos "Figura").
//   - A tabela tem o rótulo dela ("Tabela").
//   - O Quadro feito como tabela (etapa 3l-1) conta como Quadro, junto com os
//     quadros feitos como imagem, e entra na lista de ilustrações, onde o
//     modelo tem a espécie Quadro (ABNT). Onde não tem (APA), conta como Tabela
//     e entra na lista de tabelas: a APA põe texto em grade numa Tabela.
//   - O código de programação (R27d-1) tem o elemento dele, com o rótulo
//     ("Código"), e conta à parte em toda norma. Entra na lista de ilustrações
//     e, se a pessoa quiser, tem a dele ("Lista de códigos"). O algoritmo
//     (R27d-2) é igual, com o rótulo e a conta dele.
//   - Com a numeração "por capítulo" (etapa 3k-1a), a contagem recomeça a cada
//     seção primária numerada e o número leva o dela ("Figura 2.1"); num
//     apêndice ou anexo leva a letra dele ("Figura A.1"). Uma ilustração antes
//     da primeira seção primária leva o 0 ("Figura 0.1"), como o Word faz.

import { ehIlustracao, type Bloco, type Ilustracao, type Tabela } from "../documento/modelo";
import { numeroEmLetra, numeroNaForma, type FormaDoNumeroDoTitulo } from "./algarismos";
import { valorEfetivo } from "./herdar";
import { modeloOriginal, palavraNoIdioma } from "./idiomas";
import { formaDoNumeroDosTitulos, numeraSozinho } from "./titulos";
import type { DestaqueDoCodigo } from "../codigo/destaque";
import type { ModeloResolvido } from "./tipos";

/** O código de programação e o algoritmo na conta: não é um nome que um modelo liste como espécie de figura. */
const DO_CODIGO = "bloco de código";
const DO_ALGORITMO = "bloco de algoritmo";

const semAcento = (s: string) => s.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();

/** Em que lista a ilustração entra: a de ilustrações (figuras, quadros, gráficos) ou a de tabelas. */
export type ListaDaIlustracao = "ilustracoes" | "tabelas";

/** A espécie do código de programação (R27d-1): é por ela, e não pelo rótulo do modelo, que a lista dele acha os seus. */
export const ESPECIE_DO_CODIGO = "Código";
/** A do algoritmo (R27d-2), igual. */
export const ESPECIE_DO_ALGORITMO = "Algoritmo";
/** As que têm um elemento delas no modelo, e por isso contam à parte e podem ter a lista delas em toda norma. */
export const ESPECIES_COM_ELEMENTO = [ESPECIE_DO_CODIGO, ESPECIE_DO_ALGORITMO] as const;
type ComElemento = Extract<Ilustracao, { tipo: "codigo" | "algoritmo" }>;
const COM_ELEMENTO: Record<ComElemento["tipo"], { naConta: string; elemento: string; especie: string }> = {
  codigo: { naConta: DO_CODIGO, elemento: "ilustracoes.codigo", especie: ESPECIE_DO_CODIGO },
  algoritmo: { naConta: DO_ALGORITMO, elemento: "ilustracoes.algoritmo", especie: ESPECIE_DO_ALGORITMO },
};
const temElemento = <B extends Pick<Ilustracao, "tipo">>(b: B): b is B & { tipo: ComElemento["tipo"] } => b.tipo === "codigo" || b.tipo === "algoritmo";

/** O destaque do código que o modelo dá ("Destaque do código"): na tela, no PDF e no Word. */
export const destaqueDoCodigo = (modelo: ModeloResolvido) => valorEfetivo(modelo, "ilustracoes.codigo", "destaque do código")?.texto as DestaqueDoCodigo | undefined;

export interface RotulosDasIlustracoes {
  /** O nome que vai antes do número, pela espécie ("Figura", "Gráfico", "Quadro", "Tabela"). */
  rotulo: (especie: string) => string;
  /**
   * Qual contagem a espécie usa: a dela, se o modelo a tem; senão a da primeira
   * (numa figura) ou a da tabela (numa tabela, "deTabela").
   */
  chave: (especie: string, deTabela?: boolean) => string;
  /** Se o modelo conta a espécie separada (tem "Quadro" nas espécies). */
  temEspecie: (especie: string) => boolean;
}

/** As espécies das figuras que o modelo lista, na ordem dele ("Figura", "Quadro", "Gráfico"...; 3n-2a). */
export function especiesDoModelo(modelo: ModeloResolvido): string[] {
  const v = valorEfetivo(modelo, "ilustracoes", "espécies")?.valor;
  return v?.tipo === "lista" ? v.itens : [];
}

/** Se duas espécies são a mesma, sem acento e sem maiúsculas ("grafico" e "Gráfico"; 3n-2a). */
export const mesmaEspecie = (a: string, b: string) => semAcento(a) === semAcento(b);

/**
 * O plural da espécie, em minúsculas, para o título da lista de uma espécie só
 * ("Gráfico" → "gráficos", "Imagem" → "imagens", "Ilustração" → "ilustrações";
 * 3n-2a). As regras do português que cobrem os nomes das espécies.
 */
export function pluralDaEspecie(especie: string): string {
  const e = especie.trim().toLocaleLowerCase("pt-BR");
  if (/ão$/.test(e)) return e.replace(/ão$/, "ões");
  if (/m$/.test(e)) return e.replace(/m$/, "ns");
  if (/[aeiouáéíóúâêôã]$/.test(e)) return `${e}s`;
  if (/[rz]$/.test(e)) return `${e}es`;
  if (/al$|el$|ol$|ul$/.test(e)) return e.replace(/l$/, "is");
  return e;
}

/** O título da lista de uma espécie só: "Lista de " e a espécie no plural (3n-2a). */
export const tituloDaListaDaEspecie = (especie: string) => `Lista de ${pluralDaEspecie(especie)}`;

/** O mesmo, com o rótulo que o modelo dá ao código de programação ("Lista de listagens") e ao algoritmo, no idioma do trabalho (R27d-1). */
export function tituloDaListaNoModelo(modelo: ModeloResolvido, especie: string): string {
  const dela = Object.values(COM_ELEMENTO).find((e) => mesmaEspecie(especie, e.especie));
  const doModelo = dela ? valorEfetivo(modeloOriginal(modelo), dela.elemento, "rótulo")?.texto : undefined;
  return palavraNoIdioma(modelo, tituloDaListaDaEspecie(doModelo ?? especie));
}

/**
 * Se a ilustração entra na lista de ilustrações (3n-2a): sem espécie, todas as
 * figuras e quadros; com a espécie, só as que saem com aquele rótulo (uma
 * espécie que o modelo não tem sai com o rótulo da primeira e entra na lista dela).
 * O código de programação (R27d-1) entra na dos códigos com qualquer rótulo, e o algoritmo, na dos algoritmos.
 */
export const entraNaListaDeIlustracoes = (n: Pick<NumeroDaIlustracao, "lista" | "rotulo" | "rotuloNoModelo"> & { bloco: Pick<Ilustracao, "tipo"> }, especie?: string) =>
  n.lista === "ilustracoes" && (!especie || (temElemento(n.bloco) ? mesmaEspecie(COM_ELEMENTO[n.bloco.tipo].especie, especie) : mesmaEspecie(n.rotuloNoModelo ?? n.rotulo, especie)));

/**
 * Os rótulos e as contagens das espécies, lidos do modelo. Num trabalho em
 * outro idioma (3n-3a), a figura se acha pela espécie como ela está no modelo
 * ("Fotografia", a que a figura guarda), e o rótulo sai traduzido ("Photograph").
 */
export function rotulosDasIlustracoes(modelo: ModeloResolvido): RotulosDasIlustracoes {
  const especies = especiesDoModelo(modeloOriginal(modelo));
  const traduzidas = especiesDoModelo(modelo);
  const rotuloDaTabela = valorEfetivo(modelo, "ilustracoes.tabela", "rótulo")?.texto ?? palavraNoIdioma(modelo, "Tabela");
  const comElemento = Object.values(COM_ELEMENTO).map((e) => {
    const rotulo = (m: ModeloResolvido) => valorEfetivo(m, e.elemento, "rótulo")?.texto ?? palavraNoIdioma(m, e.especie);
    // Com o rótulo de outra ilustração ("Figura"), o código conta junto com ela: duas "Figura 1" não se distinguem.
    return { naConta: e.naConta, rotulo: rotulo(modelo), chave: semAcento(rotulo(modeloOriginal(modelo))) };
  });
  const dela = (especie: string) => comElemento.find((e) => e.naConta === especie);
  // A espécie da figura é o nome que o modelo lista (3n-2a) ou, nos arquivos antigos, "grafico" e
  // "quadro": as duas formas se acham sem acento e sem maiúsculas.
  const indice = (especie: string) => especies.findIndex((t) => semAcento(t) === semAcento(especie));
  const saida = (i: number) => traduzidas[i] ?? especies[i];
  return {
    rotulo: (especie) => {
      if (especie === "tabela") return rotuloDaTabela;
      const propria = dela(especie);
      if (propria) return propria.rotulo;
      const i = indice(especie);
      return i >= 0 ? saida(i) : especies.length ? saida(0) : palavraNoIdioma(modelo, "Figura");
    },
    chave: (especie, deTabela) => dela(especie)?.chave ?? (especie === "tabela" ? especie : indice(especie) >= 0 ? semAcento(especie) : deTabela ? "tabela" : semAcento(especies[0] ?? "Figura")),
    temEspecie: (especie) => indice(especie) >= 0,
  };
}

export interface NumeroDaIlustracao {
  bloco: Ilustracao;
  /** A posição do bloco no texto. */
  indice: number;
  /** "Figura", "Quadro", "Tabela"... (num trabalho em outro idioma, traduzido: "Figure"). */
  rotulo: string;
  /** 3n-3a: o rótulo como o modelo o escreve, em português ("Fotografia"): é por ele que a lista de uma espécie acha as suas. */
  rotuloNoModelo?: string;
  /** A posição na contagem (dentro do capítulo, quando a numeração é por capítulo). */
  numero: number;
  /** O número como se escreve: "2" na sequência, "2.1" por capítulo (capítulo 2, segunda... primeira figura). */
  numeroEscrito: string;
  /** A forma do número na contagem, quando não é em arábicos (R27o-7): o campo do Word a pede. */
  forma?: FormaDoNumeroDoTitulo;
  lista: ListaDaIlustracao;
}

/** Se o modelo numera as figuras e tabelas por capítulo. */
export const numeracaoPorCapitulo = (modelo: ModeloResolvido): boolean => valorEfetivo(modelo, "ilustracoes", "numeração")?.texto === "por capítulo";

/** A espécie da ilustração: "figura", "tabela", o código, o algoritmo, o nome que o modelo lista ("Fotografia") ou, nos arquivos antigos, "grafico" e "quadro". */
export const especieDoBloco = (b: Ilustracao) => (temElemento(b) ? COM_ELEMENTO[b.tipo].naConta : (b.especie ?? (b.tipo === "tabela" ? "tabela" : "figura")));

export interface ContagemPorCapitulo {
  /** Anda pelo texto: chamada em cada bloco, na ordem, antes de contar o que há nele. */
  passar(b: Bloco): void;
  /** O próximo número da contagem `chave`, dentro do capítulo de agora quando a numeração é por capítulo; `forma`: em romanos ou letras (R27o-7), sem mudar o do capítulo. */
  proximo(chave: string, forma?: FormaDoNumeroDoTitulo): { numero: number; escrito: string };
}

/** A contagem das ilustrações e, à parte, das equações (R27a-1): em sequência ou, por capítulo, com o número da seção primária ou a letra do apêndice. */
export function contagemPorCapitulo(modelo: ModeloResolvido, porCapitulo: boolean): ContagemPorCapitulo {
  const { forma: formaDoCapitulo } = formaDoNumeroDosTitulos(modelo);
  const contagem = new Map<string, number>();
  // De que seção primária ou apêndice/anexo o bloco é.
  let capitulo = 0;
  let parte: { tipo: "apendice" | "anexo"; letra: string } | undefined;
  const letras = { apendice: 0, anexo: 0 };
  return {
    passar(b) {
      if (!porCapitulo) return;
      if (b.tipo === "titulo" && !parte && b.nivel === 1 && b.trechos.some((t) => !("texto" in t) || t.texto.trim()) && numeraSozinho(modelo, 1, b.excecoes)) {
        capitulo++;
      } else if (b.tipo === "apendice" || b.tipo === "anexo") {
        parte = { tipo: b.tipo, letra: numeroEmLetra(++letras[b.tipo]) };
      } else if (b.tipo === "glossario" || b.tipo === "indice" || b.tipo === "referencias") {
        // Fecham o apêndice, e não a contagem dos capítulos: os títulos seguem contando depois deles, e a lista de
        // referências pode sair ao fim de cada capítulo (R17c).
        parte = undefined;
      }
    },
    proximo(chave, forma = "arábicos") {
      // Cada capítulo e cada apêndice ou anexo tem a contagem dele, e quem volta a um capítulo continua a dele.
      const daVez = porCapitulo ? `${parte ? `${parte.tipo} ${parte.letra}` : capitulo} ${chave}` : chave;
      const numero = (contagem.get(daVez) ?? 0) + 1;
      contagem.set(daVez, numero);
      const prefixo = parte?.letra ?? (capitulo === 0 ? "0" : numeroNaForma(capitulo, formaDoCapitulo));
      return { numero, escrito: porCapitulo ? `${prefixo}.${numeroNaForma(numero, forma)}` : numeroNaForma(numero, forma) };
    },
  };
}

/**
 * A forma do número de uma contagem (R27o-7): a da Tabela nas tabelas, a da Figura em todas as espécies dela (o Quadro também,
 * feito como imagem ou como tabela). O código e o algoritmo ficam em arábicos, menos quando contam junto com elas.
 */
function formaDoNumeroDaContagem(modelo: ModeloResolvido, chave: string): FormaDoNumeroDoTitulo {
  const especies = especiesDoModelo(modeloOriginal(modelo));
  const deFigura = (especies.length ? especies : ["Figura"]).some((e) => semAcento(e) === chave);
  const elemento = chave === "tabela" ? "ilustracoes.tabela" : deFigura ? "ilustracoes.figura" : undefined;
  const forma = elemento && valorEfetivo(modelo, elemento, "forma do número")?.texto;
  return forma === "romanos" || forma === "letras" ? forma : "arábicos";
}

/** O número de cada figura e tabela, na ordem do texto. */
export function numerarIlustracoes(blocos: Bloco[], modelo: ModeloResolvido): NumeroDaIlustracao[] {
  const r = rotulosDasIlustracoes(modelo);
  const noModelo = modelo.traducao ? rotulosDasIlustracoes(modeloOriginal(modelo)) : undefined;
  const contagem = contagemPorCapitulo(modelo, numeracaoPorCapitulo(modelo));
  const saida: NumeroDaIlustracao[] = [];
  const formas = new Map<string, FormaDoNumeroDoTitulo>();
  blocos.forEach((b, indice) => {
    contagem.passar(b);
    if (!ehIlustracao(b)) return;
    const especie = especieDoBloco(b);
    const chave = r.chave(especie, b.tipo === "tabela");
    if (!formas.has(chave)) formas.set(chave, formaDoNumeroDaContagem(modelo, chave));
    const forma = formas.get(chave)!;
    const { numero, escrito } = contagem.proximo(chave, forma);
    saida.push({
      bloco: b,
      indice,
      rotulo: r.rotulo(temElemento(b) ? especie : chave),
      ...(noModelo ? { rotuloNoModelo: noModelo.rotulo(temElemento(b) ? especie : chave) } : {}),
      numero,
      numeroEscrito: escrito,
      ...(forma !== "arábicos" ? { forma } : {}),
      lista: chave === "tabela" && !temElemento(b) ? "tabelas" : "ilustracoes",
    });
  });
  return saida;
}

/**
 * A nota discreta do quadro feito como tabela (etapa 3l-1, paridade): o modelo
 * que não conta a espécie Quadro (a APA) o numera como Tabela. Undefined quando
 * o modelo tem a espécie (ABNT, Em branco) ou a tabela não é um quadro.
 */
export function notaDoQuadro(b: Pick<Tabela, "especie">, modelo: ModeloResolvido, nomeDaNorma: string): string | undefined {
  const r = rotulosDasIlustracoes(modelo);
  if (b.especie !== "quadro" || r.temEspecie("quadro")) return undefined;
  // "A APA", "O modelo Revista X", como a nota da Abertura (telas/abertura.ts, quemPede).
  const quem = /^(ABNT|APA)$/.test(nomeDaNorma) ? `A ${nomeDaNorma}` : `O modelo ${nomeDaNorma}`;
  return `${quem} não tem quadro: sai como ${r.rotulo("tabela")}, contado com as tabelas, com os fios do quadro.`;
}

/** "Tabela 2": o que a referência cruzada escreve. */
export const textoDaReferencia = (n: Pick<NumeroDaIlustracao, "rotulo" | "numeroEscrito">) => `${n.rotulo} ${n.numeroEscrito}`;

/** O que a referência cruzada escreve quando a figura ou tabela não existe mais. */
export const REFERENCIA_SEM_ALVO = "[ilustração apagada]";

/**
 * O nome da marca de cada tabela no Typst ("tabela-1", "quadro-2.1"), sem repetir: por capítulo, o apêndice A e o anexo A
 * têm os dois a "Tabela A.1", e duas marcas iguais não deixavam o PDF sair (R17c). A segunda leva a vez dela ("tabela-A.1-2").
 */
export function marcasDasTabelas(numeros: NumeroDaIlustracao[]): Map<Bloco, string> {
  const usadas = new Set<string>();
  const saida = new Map<Bloco, string>();
  for (const n of numeros) {
    if (n.bloco.tipo !== "tabela") continue;
    const base = `${n.bloco.especie ?? "tabela"}-${n.numeroEscrito}`;
    let marca = base;
    for (let vez = 2; usadas.has(marca); vez++) marca = `${base}-${vez}`;
    usadas.add(marca);
    saida.set(n.bloco, marca);
  }
  return saida;
}

/** As ilustrações pelo identificador, para a referência cruzada achar o alvo. */
export function ilustracoesPeloId(numeros: NumeroDaIlustracao[]): Map<string, NumeroDaIlustracao> {
  const saida = new Map<string, NumeroDaIlustracao>();
  for (const n of numeros) if (n.bloco.id && !saida.has(n.bloco.id)) saida.set(n.bloco.id, n);
  return saida;
}
