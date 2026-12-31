// O destaque das palavras de um código (R27d-1). Uma conta só para a tela, o PDF e o Word, para os três saírem iguais: a peça diz de
// que tipo é cada pedaço do código, e cada saída sabe como o tipo se mostra (`ASPECTO_DO_TIPO`).
//
// As gramáticas pesam e só se carregam quando há código no trabalho. Antes disso, e numa linguagem que a peça não conhece, o código
// sai inteiro, sem destaque: nunca falta um caractere. Se algo na peça falhar, ou se ela devolver um texto diferente do que recebeu,
// vale o código como a pessoa o escreveu.

import type { Documento } from "../documento/modelo";
import { linhasDoPrograma } from "../documento/codigo";

/** O que cada pedaço é. Sem tipo, é texto comum do código. */
export type TipoDoPedaco = "palavra" | "comentario" | "texto" | "numero" | "nome" | "outro";

export interface PedacoDoCodigo {
  texto: string;
  tipo?: TipoDoPedaco;
}

/** Como cada tipo se mostra: no "negrito e itálico", a palavra da linguagem e o comentário; no "colorido", a cor, sobre o papel branco. */
export const ASPECTO_DO_TIPO: Readonly<Record<TipoDoPedaco, { negrito?: true; italico?: true; cor: string }>> = {
  palavra: { negrito: true, cor: "#8a2252" },
  comentario: { italico: true, cor: "#5a6b5d" },
  texto: { cor: "#1f6b3a" },
  numero: { cor: "#9a4a00" },
  nome: { cor: "#1f4e9c" },
  outro: { cor: "#5b3f99" },
};

export type DestaqueDoCodigo = "negrito e itálico" | "colorido" | "nenhum";

/** Um pedaço com o que o destaque do modelo dá a ele: a conta do PDF e do Word. */
export function aspectoDoPedaco(p: PedacoDoCodigo, destaque: DestaqueDoCodigo): { negrito?: true; italico?: true; cor?: string } {
  if (!p.tipo || destaque === "nenhum") return {};
  const { negrito, italico, cor } = ASPECTO_DO_TIPO[p.tipo];
  return destaque === "colorido" ? { cor } : { ...(negrito ? { negrito } : {}), ...(italico ? { italico } : {}) };
}

/** O que a peça devolve: uma árvore de pedaços, com a classe de cada um. */
interface NoDaPeca {
  type: string;
  value?: string;
  properties?: { className?: unknown };
  children?: NoDaPeca[];
}
type Gramaticas = (linguagem: string, codigo: string) => unknown;

let gramaticas: Gramaticas | undefined;
let carregando: Promise<void> | undefined;
const guardados = new Map<string, PedacoDoCodigo[][]>();
/** Quantos códigos ficam guardados. */
const GUARDADOS = 60;

export function usarAsGramaticas(g: Gramaticas) {
  gramaticas = g;
  guardados.clear();
}

export const temAsGramaticas = () => !!gramaticas;

/** Carrega as gramáticas, uma vez. Se não der, o código sai sem destaque, e a próxima vez tenta de novo. */
export function carregarOsDestaques(): Promise<void> {
  if (gramaticas) return Promise.resolve();
  carregando ??= import("./gramaticas").then(
    () => undefined,
    () => void (carregando = undefined),
  );
  return carregando;
}

export const temCodigo = (doc: Pick<Documento, "blocos">): boolean => doc.blocos.some((b) => b.tipo === "codigo");

/** O trabalho tem código no meio de uma frase, ou num bloco? As imagens, que pesam, não contam. */
export const temLetraDeCodigo = (doc: Documento): boolean => /"tipo":"codigo"|"marcas":\[[^\]]*"codigo"/.test(JSON.stringify({ ...doc, imagens: undefined, referencias: undefined }));

/** O mesmo, só se o trabalho tem código: a chamar antes de montar o PDF e o Word. */
export const destaquesDoTrabalho = async (doc: Pick<Documento, "blocos">): Promise<void> => {
  if (temCodigo(doc)) await carregarOsDestaques();
};

const DA_CLASSE: Readonly<Record<string, TipoDoPedaco>> = {
  keyword: "palavra", literal: "palavra", type: "palavra", "selector-tag": "palavra", name: "palavra",
  comment: "comentario", quote: "comentario", doctag: "comentario",
  string: "texto", regexp: "texto", char: "texto", "template-variable": "texto", addition: "texto",
  number: "numero", symbol: "numero", bullet: "numero",
  title: "nome", built_in: "nome", section: "nome", "selector-id": "nome", "selector-class": "nome", link: "nome",
  meta: "outro", attr: "outro", attribute: "outro", "selector-attr": "outro", "selector-pseudo": "outro", deletion: "outro", property: "outro",
};

function pedacosDaArvore(raiz: NoDaPeca): PedacoDoCodigo[] {
  const saida: PedacoDoCodigo[] = [];
  const andar = (no: NoDaPeca, tipo: TipoDoPedaco | undefined) => {
    if (no.type === "text") {
      if (no.value) saida.push({ texto: no.value, ...(tipo ? { tipo } : {}) });
      return;
    }
    const classes = Array.isArray(no.properties?.className) ? (no.properties.className as string[]) : [];
    const [, classe] = /^hljs-(.+)$/.exec(classes[0] ?? "") ?? [];
    // Dentro de um comentário tudo é comentário; o que um texto entre aspas calcula ("{x}") é código comum.
    const deste = tipo === "comentario" || !classe ? tipo : classe === "subst" ? undefined : (DA_CLASSE[classe] ?? tipo);
    for (const f of no.children ?? []) andar(f, deste);
  };
  andar(raiz, undefined);
  return saida;
}

/** Os pedaços repartidos por linha: um comentário e um texto entre aspas de várias linhas vêm num pedaço só. */
function porLinha(pedacos: readonly PedacoDoCodigo[]): PedacoDoCodigo[][] {
  const linhas: PedacoDoCodigo[][] = [[]];
  for (const { texto, tipo } of pedacos)
    texto.split("\n").forEach((t, i) => {
      if (i) linhas.push([]);
      const linha = linhas[linhas.length - 1];
      const ultimo = linha[linha.length - 1];
      if (!t) return;
      if (ultimo && ultimo.tipo === tipo) ultimo.texto += t;
      else linha.push({ texto: t, ...(tipo ? { tipo } : {}) });
    });
  return linhas;
}

/** O código em linhas, e cada linha nos pedaços dela. Juntos, eles dão o código exato. */
export function linhasDestacadas(codigo: string, linguagem: string | undefined): PedacoDoCodigo[][] {
  const chave = `${linguagem ?? ""}\n${codigo}`;
  const guardado = guardados.get(chave);
  if (guardado) return guardado;
  let linhas: PedacoDoCodigo[][] | undefined;
  if (linguagem && gramaticas) {
    try {
      const arvore = gramaticas(linguagem, codigo) as NoDaPeca | undefined;
      const pedacos = arvore && pedacosDaArvore(arvore);
      if (pedacos && pedacos.map((p) => p.texto).join("") === codigo) linhas = porLinha(pedacos);
    } catch {
      // Sem destaque.
    }
  }
  linhas ??= linhasDoPrograma(codigo).map((l) => (l ? [{ texto: l }] : []));
  if (guardados.size >= GUARDADOS) guardados.delete(guardados.keys().next().value!);
  guardados.set(chave, linhas);
  return linhas;
}
