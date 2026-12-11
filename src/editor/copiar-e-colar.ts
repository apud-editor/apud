// A citação, a nota e a lista de referências na área de transferência (R0c-1).
//
// - O copiar (A-D4 = B-D7): o HTML que vai para a área de transferência leva o texto na norma, como o
//   texto simples já levava, e não "[citação]". O Word, o Google Docs e o e-mail colam o HTML.
// - O colar do próprio Apud (A-D1): os dados da citação e da nota que chegam no HTML passam pela mesma
//   conferência do arquivo ao abrir. O que não passa entra como o texto que mostrava.
// - Em outro trabalho, onde a obra não está, a citação entra como o texto que mostrava (decisão do
//   Claude, R0c-1), e não como "(referência apagada)". Levar a obra junto é da reforma (A-M11 = B-M6).

import type { DOMOutputSpec } from "@tiptap/pm/model";
import { conferirCitacao, conferirNotaDeRodape } from "../arquivos/formato";
import { pedacosDaNota } from "../citacoes/notas";
import type { CitacaoMontada, Pedaco } from "../citacoes/motor";
import type { PedacoDaLista } from "../citacoes/lista";
import { comAsMudancas } from "../citacoes/lista-a-mao";
import type { ListaDoBlocoNoEditor } from "../citacoes/lista-no-editor";
import { ehCitacao, type Citacao, type NotaDeRodape, type TrechoDaNota } from "../documento/modelo";
import { normalizar } from "../documento/tiptap";

/** Os pedaços que a citação mostra fora do Apud: a chamada e, quando a nota sai no lugar (14d), a nota. */
export function pedacosQueSaem(m: CitacaoMontada): Pedaco[] {
  return [...m.pedacos, ...(m.nota && m.nota.numero === undefined ? pedacosDaNota(m.nota) : [])];
}

export const textoQueSai = (m: CitacaoMontada): string => pedacosQueSaem(m).map((p) => p.texto).join("");

/** Um filho do HTML copiado: um texto ou uma etiqueta (o ProseMirror escreve o texto como texto). */
export type FilhoDoHtml = string | DOMOutputSpec;

/** Os pedaços como filhos do HTML copiado, com as marcas (o itálico, o negrito...), como o editor os mostra. */
export function pedacosNoHtml(pedacos: readonly (Pedaco | PedacoDaLista)[]): FilhoDoHtml[] {
  return pedacos
    .filter((p) => p.texto)
    .map((p) => {
      let no: FilhoDoHtml = p.texto;
      if (p.italico) no = ["i", no];
      if (p.versalete) no = ["span", { style: "font-variant: small-caps" }, no];
      if (p.negrito) no = ["b", no];
      if (p.sobrescrito) no = ["sup", no];
      if (p.subscrito) no = ["sub", no];
      if ("sublinhado" in p && p.sublinhado) no = ["u", no];
      return no;
    });
}

/** As obras que a citação usa (a citada e, no apud, a original cadastrada). */
function obrasDaCitacao(c: Citacao): string[] {
  switch (c.tipo) {
    case "parenteses":
      return c.obras.map((o) => o.referencia);
    case "narrativa":
      return [c.obra.referencia];
    case "apud":
      return [c.obra.referencia, ...(c.referenciaOriginal ? [c.referenciaOriginal] : [])];
    default:
      return [];
  }
}

/** Alguma obra da citação não está entre as do trabalho. */
const faltaObra = (c: Citacao, obras: ReadonlySet<string>) => obrasDaCitacao(c).some((id) => !obras.has(id));

const lerJson = (texto: string | null): unknown => {
  try {
    return JSON.parse(texto ?? "null");
  } catch {
    return null;
  }
};

/**
 * Os dados de uma citação colada, se o arquivo os aceita e (quando se sabem as obras do trabalho) as obras
 * dela estão no trabalho. Nulo: a citação entra como o texto que mostrava.
 */
export function citacaoColada(atributo: string | null, obras: ReadonlySet<string> | undefined): Citacao | null {
  const c = conferirCitacao(lerJson(atributo));
  return c && !(obras && faltaObra(c, obras)) ? c : null;
}

/**
 * Os dados de uma nota colada, se o arquivo os aceita. A citação de dentro dela cuja obra não está no trabalho
 * vira o texto que mostrava (`textos`, um por citação, na ordem); sem o texto, fica como estava. As escolhas
 * "só esta nota" que não valem saem antes, como saem ao gravar. Nulo: a nota não entra.
 */
export function notaColada(
  atributo: string | null,
  atributoDosTextos: string | null,
  obras: ReadonlySet<string> | undefined,
  limparExcecoes: (n: NotaDeRodape) => NotaDeRodape,
): NotaDeRodape | null {
  const dados = lerJson(atributo);
  if (typeof dados !== "object" || dados === null || Array.isArray(dados)) return null;
  const lida = conferirNotaDeRodape(limparExcecoes(dados as NotaDeRodape));
  if (!lida || !obras) return lida;
  const textos = lerJson(atributoDosTextos);
  let k = 0;
  const trechos = lida.trechos.map((t): TrechoDaNota => {
    if (!ehCitacao(t)) return t;
    const texto = Array.isArray(textos) ? textos[k] : undefined;
    k++;
    return faltaObra(t.citacao, obras) && typeof texto === "string" ? { texto } : t;
  });
  return { ...lida, trechos: normalizar(trechos) as TrechoDaNota[] };
}

/** O texto de cada citação de dentro da nota, na ordem, como ela mostra: vai no HTML copiado, para o colar em outro trabalho. */
export const textosDasCitacoesDaNota = (montadas: readonly CitacaoMontada[]): string[] => montadas.map(textoQueSai);

/**
 * A lista de referências copiada, como o bloco mostra (com o que a pessoa escreveu à mão ou moveu): o título, as
 * referências e, quando saem neste bloco, as consultadas. Sem a lista montada, nada.
 */
export function listaNoHtml(dados: ListaDoBlocoNoEditor | undefined, attrs: Record<string, unknown>, titulo: string, tituloDasConsultadas: string): FilhoDoHtml[] {
  if (!dados) return [];
  const mudancas = { ...(attrs.aMao ? { aMao: attrs.aMao } : {}), ...(attrs.movidas ? { movidas: attrs.movidas } : {}) } as Parameters<typeof comAsMudancas>[1];
  const paragrafos = (lista: { pedacos: PedacoDaLista[] }[]): DOMOutputSpec[] => lista.map((r) => ["p", ...pedacosNoHtml(r.pedacos)]);
  const principal = comAsMudancas(dados.estilo, mudancas, dados.ordem).referencias;
  const consultadas = dados.consultadas ? comAsMudancas(dados.consultadas, mudancas, dados.ordem).referencias : [];
  if (!principal.length && !consultadas.length) return [];
  return [
    ["p", ["b", titulo]],
    ...paragrafos(principal),
    ...(consultadas.length ? [["p", ["b", tituloDasConsultadas]] as DOMOutputSpec, ...paragrafos(consultadas)] : []),
  ];
}
