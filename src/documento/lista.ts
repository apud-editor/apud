// A lista do trabalho (R3g-1, versão 49 do formato): a Abertura e o texto numa
// lista só de blocos (decisão da etapa 3, R3b: "a Abertura funciona na mesma
// lógica do resto da escrita"). Aqui ficam as funções que separam as duas
// partes, para quem lê só uma delas.
//
// Onde a Abertura termina (a regra da R3g-1): no título repetido. Ele é um
// bloco de título que todo trabalho com Abertura tem (a conversão, um trabalho
// novo e o Apud, ao abrir, o põem no fim das peças) e fecha a Abertura: o
// texto começa logo depois dele. Num trabalho sem nenhuma peça, ele pode faltar
// (a lista é só o texto, e vale o modelo) ou estar sozinho, com o "só este". Assim, a epígrafe, a página em branco e a quebra de página, que
// existem com o mesmo tipo nas duas partes, são da Abertura antes dele e do
// texto depois dele. "O que vem antes do primeiro título" (a definição da
// etapa 3) não basta: um trabalho sem títulos teria o texto todo na Abertura,
// e o título repetido, que é um título, fica na Abertura.
//
// Sem o título repetido na lista (um documento montado no código, sem passar
// pelo arquivo), a Abertura são os blocos do começo que só a Abertura tem
// (capa, resumo, sumário...), com as quebras, as epígrafes e as páginas em
// branco entre eles; depois do último deles, essas três são do texto.

import {
  FOLHAS_EM_FAIXAS,
  ORDEM_DA_ABERTURA,
  type Bloco,
  type BlocoDoTrabalho,
  type BlocoNaAbertura,
  type PaginaDaAbertura,
  type PecaDaAbertura,
  type TituloRepetido,
} from "./modelo";

/** O bloco é o título repetido (o que fecha a Abertura). */
export const ehTituloRepetido = (b: BlocoDoTrabalho): b is TituloRepetido => b.tipo === "titulo" && "repetido" in b && b.repetido === true;

/** Os tipos que só a Abertura tem (sem a epígrafe, que o texto também tem). */
const SO_DA_ABERTURA: ReadonlySet<string> = new Set(ORDEM_DA_ABERTURA.filter((t) => t !== "epigrafe"));

/** O que, sem o título repetido, fica na Abertura só entre duas peças que só ela tem. */
const ENTRE_AS_PECAS: ReadonlySet<string> = new Set(["quebra", "epigrafe", "paginaEmBranco"]);

/** Onde o texto começa na lista: o índice do primeiro bloco do texto (o tamanho da Abertura). */
export function fimDaAbertura(blocos: readonly BlocoDoTrabalho[]): number {
  let fim = blocos.findIndex(ehTituloRepetido) + 1;
  if (fim === 0) {
    // Sem o título repetido: os blocos que só a Abertura tem, e o que fica entre eles.
    for (let i = 0; i < blocos.length; i++) {
      if (SO_DA_ABERTURA.has(blocos[i].tipo)) fim = i + 1;
      else if (!ENTRE_AS_PECAS.has(blocos[i].tipo)) break;
    }
  }
  return fim;
}

type ComLista = { blocos: readonly BlocoDoTrabalho[] };

/** A Abertura na lista: as peças, as quebras entre elas e o título repetido, na ordem da lista. */
export function aberturaDe(doc: ComLista): BlocoNaAbertura[] {
  return doc.blocos.slice(0, fimDaAbertura(doc.blocos)) as BlocoNaAbertura[];
}

/** O texto: os blocos depois da Abertura. */
export function textoDe(doc: ComLista): Bloco[] {
  return doc.blocos.slice(fimDaAbertura(doc.blocos)) as Bloco[];
}

/** A peça da Abertura (sem a quebra e o título repetido). */
export const ehPecaDaAbertura = (b: BlocoNaAbertura): b is PecaDaAbertura => b.tipo !== "quebra" && !ehTituloRepetido(b);

/** A peça é uma página feita de linhas (capa, folha de rosto, página de título, folha de aprovação). */
export const ehPaginaDaAbertura = (b: BlocoNaAbertura): b is PaginaDaAbertura => (FOLHAS_EM_FAIXAS as readonly string[]).includes(b.tipo);

/** As peças da Abertura, na ordem da lista (sem as quebras e o título repetido). */
export function pecasDe(doc: ComLista): PecaDaAbertura[] {
  return aberturaDe(doc).filter(ehPecaDaAbertura);
}

/** O título repetido do trabalho (ausente: vale o modelo). */
export function tituloRepetidoDe(doc: ComLista): TituloRepetido | undefined {
  return aberturaDe(doc).find(ehTituloRepetido);
}

/** O documento com outro texto (a Abertura fica). */
export function comTexto<D extends ComLista>(doc: D, texto: Bloco[]): D {
  return { ...doc, blocos: [...aberturaDe(doc), ...texto] };
}

/** O documento com outra Abertura (o texto fica). */
export function comAbertura<D extends ComLista>(doc: D, abertura: BlocoNaAbertura[]): D {
  return { ...doc, blocos: [...abertura, ...textoDe(doc)] };
}
