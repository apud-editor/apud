// A forma das referências na tela (R27o-5): cada valor aparece como um pedaço de referência escrito daquele jeito
// ("São Paulo, Vértice"), e não pelo nome técnico ("vírgula"). Vale nas Configurações do trabalho e no Editor de modelo.
//
// Aqui estão os pedaços de cada valor, o pedaço que o próprio estilo escreve (lido de obras inventadas montadas com ele, como
// em valor-do-estilo.ts) e por que uma opção aparece apagada. Funções puras, sem tela.

import { notaDoEstilo } from "../modelos/notas-das-regras";
import type { PerfilResolvido } from "../perfis/tipos";
import { COMO_NO_ESTILO } from "../modelos/valores";
import type { ItemCsl } from "./csl-json";
import { motivosDaForma, REGRA_DA_FORMA, type DestaqueNaLista, type OpcaoDaForma } from "./forma-da-lista";
import type { ListaPronta, PedacoDaLista } from "./lista";
import { dadosDoEstilo } from "./por-cima";

/** Um pedaço de referência, com o destaque dele. */
export interface PedacoDaForma {
  texto: string;
  destaque?: Exclude<DestaqueNaLista, "sem destaque">;
}

const LIVRO = "Ecodesenvolvimento";
const REVISTA = "Dados";
const destaques = (texto: string): Record<string, PedacoDaForma> => ({ itálico: { texto, destaque: "itálico" }, negrito: { texto, destaque: "negrito" }, sublinhado: { texto, destaque: "sublinhado" }, "sem destaque": { texto } });

/** O que a pessoa lê em cada valor. O volume não está aqui: o valor dele já é o pedaço ("25(3), 275-296"). */
const PEDACOS: Partial<Record<OpcaoDaForma, Record<string, PedacoDaForma>>> = {
  tituloDoArtigo: { "entre aspas": { texto: "“Equidade na saúde”" }, "sem aspas": { texto: "Equidade na saúde" } },
  tituloDoLivro: { ...destaques(LIVRO), "entre aspas": { texto: `“${LIVRO}”` } },
  destaqueDaRevista: destaques(REVISTA),
  ano: { "depois dos autores": { texto: "Sachs, I. (1986)" }, "no fim": { texto: "São Paulo: Vértice, 1986" } },
  paginas: { inteiras: { texto: "275-296" }, abreviadas: { texto: "275-96" } },
  dataDoArtigo: { completa: { texto: "23 mar. 2016" }, "só o ano": { texto: "2016" } },
  entreCidadeEEditora: { "dois-pontos": { texto: "São Paulo: Vértice" }, vírgula: { texto: "São Paulo, Vértice" } },
  dataDoAcesso: { "por extenso": { texto: "14 de fevereiro de 2020" }, "mês abreviado": { texto: "14 fev. 2020" }, "em números": { texto: "14/02/2020" } },
  enderecoEntreSinais: { sim: { texto: "<https://exemplo.org>" }, não: { texto: "https://exemplo.org" } },
  particulas: { manter: { texto: "Pelegrini, M. de L." }, tirar: { texto: "Pelegrini, M. L." } },
};
const OPCAO_DA_REGRA = new Map(Object.entries(REGRA_DA_FORMA).map(([o, regra]) => [regra, o as OpcaoDaForma]));

/** As palavras no lugar da cidade e da editora que faltam: com "nenhum", nada sai no lugar. */
export const SEM_CIDADE = "referências, sem local";
export const SEM_EDITORA = "referências, sem editora";
const PALAVRAS_DO_QUE_FALTA: Record<string, readonly string[]> = { [SEM_CIDADE]: ["[S. l.]", "nenhum"], [SEM_EDITORA]: ["[s. n.]", "nenhum"] };
/** Os valores comuns de uma palavra do que falta; qualquer outra se escreve. */
export const palavrasDoQueFalta = (regra: string): readonly string[] | undefined => PALAVRAS_DO_QUE_FALTA[regra];

/** As três mais usadas aparecem logo; as outras, em "Mostrar todas". */
export const FORMA_A_VISTA: readonly string[] = [REGRA_DA_FORMA.tituloDoArtigo, REGRA_DA_FORMA.ano, REGRA_DA_FORMA.volume];
export const FORMA_RECOLHIDA: readonly string[] = [...Object.values(REGRA_DA_FORMA).filter((r) => !FORMA_A_VISTA.includes(r)), SEM_CIDADE, SEM_EDITORA];
/** As da forma da lista que nascem "como no estilo" (as que "Voltar ao estilo" desfaz). */
export const REGRAS_DA_FORMA: readonly string[] = Object.values(REGRA_DA_FORMA);

export const ehDaForma = (regra: string): boolean => OPCAO_DA_REGRA.has(regra) || regra in PALAVRAS_DO_QUE_FALTA;

/** Como o valor de uma regra aparece na tela (undefined: a regra não é da forma da lista, ou fica com o estilo). */
export function pedacoDoValor(regra: string, valor: string): PedacoDaForma | undefined {
  const opcao = OPCAO_DA_REGRA.get(regra);
  if (opcao) return valor === COMO_NO_ESTILO ? undefined : (PEDACOS[opcao]?.[valor] ?? { texto: valor });
  if (regra in PALAVRAS_DO_QUE_FALTA) return { texto: valor === "nenhum" ? "Nada" : valor };
  return undefined;
}

// ---------------------------------------------------------------------------
// O que o estilo escreve

const data = (...partes: number[]) => ({ "date-parts": [partes] });
const PELEGRINI = [{ family: "Pelegrini", given: "Maria de Lourdes" }];
/** As obras inventadas de que se lê o pedaço de cada opção. O ano vai também onde os estilos do Apud o leem (call-number). */
export const OBRAS_DA_FORMA: readonly ItemCsl[] = [
  { id: "forma-artigo", type: "article-journal", title: "Equidade na saúde", author: PELEGRINI, "container-title": REVISTA, volume: "25", issue: "3", page: "275-296", issued: data(2005), "call-number": "2005" },
  // O volume, o número e as páginas não têm os algarismos da data.
  { id: "forma-data", type: "article-journal", title: "Assunto", author: PELEGRINI, "container-title": REVISTA, volume: "47", issue: "5", page: "81-89", issued: data(2016, 3, 23), "call-number": "2016" },
  { id: "forma-livro", type: "book", title: LIVRO, author: [{ family: "Sachs", given: "Ignacy" }], publisher: "Vértice", "publisher-place": "São Paulo", issued: data(1986), "call-number": "1986" },
  { id: "forma-pagina", type: "webpage", title: "Assunto", author: PELEGRINI, "container-title": "Portal", URL: "https://exemplo.org", issued: data(2019), "call-number": "2019", accessed: data(2020, 2, 14) },
];

const umTraco = (t: string) => t.replace(/[–‑−]/g, "-").replace(/\s+/g, " ").trim();
/** O pedaço com essa palavra, com o destaque e as aspas que o estilo põe. */
function comDestaque(pedacos: readonly PedacoDaLista[], palavra: string): PedacoDaForma | undefined {
  const texto = pedacos.map((p) => p.texto).join("");
  const i = texto.toLowerCase().indexOf(palavra.toLowerCase());
  if (i < 0) return undefined;
  let fim = 0;
  const dele = pedacos.find((p) => (fim += p.texto.length) > i)!;
  const destaque = dele.negrito ? "negrito" : dele.italico ? "itálico" : dele.sublinhado ? "sublinhado" : undefined;
  const aspas = /["“„«‘']\s?$/.exec(texto.slice(0, i))?.[0] ?? "";
  const fecha = aspas ? (/^[.,]?\s?["”“»’']/.exec(texto.slice(i + palavra.length))?.[0] ?? "") : "";
  return { texto: `${aspas}${texto.slice(i, i + palavra.length)}${fecha}`, ...(destaque ? { destaque } : {}) };
}
/** A data com esses algarismos e esse mês (o começo do nome dele, nos idiomas do Apud), com o que o estilo põe entre eles. */
function dataEscrita(texto: string, dia: string, numeroDoMes: number, mes: string, ano: string): string | undefined {
  const parte = `(?<![\\p{L}\\d])(?:${dia}|0?${numeroDoMes}|(?:${mes})\\p{L}*\\.?|de|of)(?![\\p{L}\\d])`;
  const inteira = new RegExp(`(?:(?:${parte})[\\s,./-]*)*${ano}(?:[\\s,./-]*(?:${parte}))*`, "giu");
  const achadas = [...texto.matchAll(inteira)].map((m) => m[0].replace(/^[\s,./-]+|[\s,/-]+$/g, ""));
  return achadas.sort((a, b) => b.length - a.length)[0];
}

/** O pedaço de cada opção no estilo, pelo nome da regra. Sem a peça no estilo, a regra fica de fora. */
export function pedacosNoEstilo(lista: ListaPronta): Map<string, PedacoDaForma> {
  const de = (id: string) => lista.referencias.find((r) => r.id === id)?.pedacos ?? [];
  const textoDe = (id: string) => umTraco(de(id).map((p) => p.texto).join(""));
  const saida = new Map<string, PedacoDaForma>();
  const por = (o: OpcaoDaForma, p: PedacoDaForma | string | undefined) => {
    const pedaco = typeof p === "string" ? { texto: p.trim() } : p;
    // Comprido demais para a linha: a tela fica com a frase "como no estilo".
    if (pedaco?.texto && pedaco.texto.length <= 44) saida.set(REGRA_DA_FORMA[o], pedaco);
  };
  const [artigo, datado, livro, pagina] = OBRAS_DA_FORMA.map((o) => textoDe(o.id));
  const noTitulo = comDestaque(de("forma-artigo"), "Equidade na saúde");
  por("tituloDoArtigo", noTitulo && { texto: noTitulo.texto });
  por("tituloDoLivro", comDestaque(de("forma-livro"), LIVRO));
  por("destaqueDaRevista", comDestaque(de("forma-artigo"), REVISTA));

  const [ano, titulo] = [livro.indexOf("1986"), livro.toLowerCase().indexOf(LIVRO.toLowerCase())];
  if (ano >= 0) {
    const fecha = /^[)\]]/.exec(livro.slice(ano + 4))?.[0] ?? "";
    const daPublicacao = ["São Paulo", "Vértice"].map((p) => livro.indexOf(p)).filter((i) => i >= 0 && i < ano);
    const comeco = ano < titulo ? livro.search(/sachs/i) : daPublicacao.length ? Math.min(...daPublicacao) : titulo;
    if (comeco >= 0 && comeco < ano) por("ano", livro.slice(comeco, ano + 4) + fecha);
  }
  por("volume", /(?:(?<!\p{L})(?:v|vol|volume|t|bd|band)\.?\s?)?(?<!\d)25(?!\d).{0,24}?275-\d+/iu.exec(artigo)?.[0]);
  por("paginas", /275-\d+/.exec(artigo)?.[0]);
  por("dataDoArtigo", dataEscrita(datado, "23", 3, "mar|mär|mrz", "2016"));
  por("entreCidadeEEditora", /São Paulo.{1,4}Vértice|Vértice.{1,4}São Paulo/.exec(livro)?.[0]);
  por("dataDoAcesso", dataEscrita(pagina, "14", 2, "fe[bv]|fév", "2020"));
  por("enderecoEntreSinais", /<?https?:\/\/exemplo\.org\/?>?/.exec(pagina)?.[0]);
  // "Pelegrini M de L. Equidade": nas iniciais sem ponto, o ponto do fim é o da frase.
  const iniciais = /(?:pelegrini,? )?M(\.?) ?(?:de )?L\b\.?(?: pelegrini)?/i.exec(artigo);
  por("particulas", iniciais?.[1] ? iniciais[0] : iniciais?.[0].replace(/\.$/, ""));
  return saida;
}

// ---------------------------------------------------------------------------
// A opção apagada

const motivos = new Map<string, ReturnType<typeof motivosDaForma>>();
function motivosGuardados(csl: string, dados: ReturnType<typeof dadosDoEstilo>) {
  let m = motivos.get(csl);
  if (!m) motivos.set(csl, (m = motivosDaForma(csl, dados)));
  while (motivos.size > 8) motivos.delete(motivos.keys().next().value!);
  return m;
}

/** Por que uma opção aparece apagada, em poucas palavras ("este estilo não mostra o ano"). `porExtenso`: os prenomes saem inteiros na lista. */
export function motivoNaTela(regra: string, norma: { cslDoEstilo: string; perfil: PerfilResolvido }, porExtenso = false): string | undefined {
  const opcao = OPCAO_DA_REGRA.get(regra);
  if (!opcao) return regra in PALAVRAS_DO_QUE_FALTA && notaDoEstilo(regra, norma.perfil.regras.get("estilo csl")?.texto) ? "este estilo não escreve nada no lugar" : undefined;
  const motivo = motivosGuardados(norma.cslDoEstilo, dadosDoEstilo(norma.perfil))[opcao];
  if (motivo) return `este estilo ${motivo}`;
  return opcao === "particulas" && porExtenso ? "os prenomes saem por extenso na lista" : undefined;
}
