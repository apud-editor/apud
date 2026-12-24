// As páginas de fora antes de entrarem nas anotações (R15f): ler os .md e os .zip que a pessoa escolheu, sugerir de que obra cada
// página é e dizer o que já foi trazido. Só contas: a janela mostra, a pessoa confirma, e quem põe é importar.ts.
//
// A obra sugerida é uma ajuda, e errar é pior que não ajudar: o título da obra tem de estar inteiro no da página, entre sinais de
// pontuação, e o que mais o título disser (o autor, o ano) não pode contrariar. Na dúvida, "Sem obra".

import type { Biblioteca, ObraDaBiblioteca } from "../biblioteca/biblioteca";
import { ehInstituicao } from "../documento/referencias";
import { tituloDoNome } from "../trazer/texto/abrir";
import { lerPaginasDoPacote } from "../trazer/texto/pacote";
import { textoDosBytes } from "../trazer/texto/txt";
import { paginaDoTrabalho, type TrabalhoNaLista } from "./contas";
import { lerPagina, type BlocoLido, type OQueNaoVeio, type PaginaLida } from "./markdown/ler";
import type { Anotacoes, DonoDaPagina, ObraDaAnotacao, PaginaDeAnotacoes, TextoDaAnotacao } from "./modelo";
import { paginaDaObra } from "./mudancas";
import { letrasDe, obraDaAnotacao } from "./tela/lista";

// ---- ler os arquivos -------------------------------------------------------------------------------------------------

export interface PaginasLidas {
  paginas: PaginaLida[];
  /** O que não veio, somado: a janela diz numa frase. `semTexto`: as páginas sem nada para anotar. */
  naoVeio: Omit<OQueNaoVeio, "paginas"> & { paginas: number; semTexto: number };
}

const semCodigo = (caminho: string) => (caminho.split("/").pop() ?? caminho).normalize("NFC").toLowerCase();

/** Lê os arquivos escolhidos. Um que não se lê barra a importação: a pessoa saberia dele só pela falta. */
export async function lerParaImportar(arquivos: ReadonlyArray<{ nome: string; bytes: Uint8Array }>): Promise<PaginasLidas | { erro: string }> {
  const textos: Array<{ caminho: string; bytes: Uint8Array }> = [];
  let tabelas = 0;
  for (const { nome, bytes } of arquivos) {
    if (!bytes.length) return { erro: `“${nome}” está vazio.` };
    if (/\.zip$/i.test(nome)) {
      const pacote = lerPaginasDoPacote(bytes, nome);
      if ("erro" in pacote) return pacote;
      textos.push(...pacote.textos);
      tabelas += pacote.tabelas;
    } else textos.push({ caminho: nome, bytes });
  }
  const lidas: PaginaLida[] = [];
  for (const { caminho, bytes } of textos) lidas.push(await lerPagina(textoDosBytes(bytes), tituloDoNome(caminho)));
  const paginas = lidas.filter((p) => p.blocos.some((b) => b.tipo !== "divisoria"));
  if (!paginas.length) return { erro: arquivos.length === 1 ? `Não achei nada escrito em “${arquivos[0].nome}”.` : "Não achei nada escrito nestes arquivos." };
  const vieram = new Set(textos.map((t) => semCodigo(t.caminho)));
  return {
    paginas,
    naoVeio: {
      imagens: lidas.reduce((n, p) => n + p.naoVeio.imagens, 0),
      tabelas: tabelas + lidas.reduce((n, p) => n + p.naoVeio.tabelas, 0),
      paginas: new Set(lidas.flatMap((p) => p.naoVeio.paginas.map(semCodigo)).filter((n) => !vieram.has(n))).size,
      semTexto: lidas.length - paginas.length,
    },
  };
}

const quantas = (n: number, uma: string, varias: string) => (n === 1 ? `1 ${uma}` : `${n} ${varias}`);

/** "Não vêm 3 imagens, 1 tabela (só o texto dela) e 2 páginas de dentro." Nulo se veio tudo. */
export function fraseDoQueNaoVeio({ imagens, tabelas, paginas, semTexto }: PaginasLidas["naoVeio"]): string | null {
  const partes = [
    ...(imagens ? [quantas(imagens, "imagem", "imagens")] : []),
    ...(tabelas ? [quantas(tabelas, "tabela (só o texto dela)", "tabelas (só o texto delas)")] : []),
    ...(paginas ? [quantas(paginas, "página de dentro", "páginas de dentro")] : []),
    ...(semTexto ? [quantas(semTexto, "página sem texto", "páginas sem texto")] : []),
  ];
  if (!partes.length) return null;
  const soUma = imagens + tabelas + paginas + semTexto === 1;
  return `${soUma ? "Não vem" : "Não vêm"} ${partes.length > 1 ? `${partes.slice(0, -1).join(", ")} e ${partes.at(-1)}` : partes[0]}.`;
}

// ---- a obra sugerida -------------------------------------------------------------------------------------------------

interface Palavra {
  p: string;
  /** Há um sinal de pontuação (ou o começo do texto) antes dela. */
  depoisDeSinal: boolean;
}
const semAcento = (t: string) => t.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase();

function palavrasDe(escrito: string): Palavra[] {
  const texto = semAcento(escrito);
  const saida: Palavra[] = [];
  let sinal = true;
  // O hífen e o apóstrofo dentro de uma palavra não são pontuação ("guarda-chuva", "d'água").
  for (const m of texto.matchAll(/[\p{L}\p{N}]+|[^\p{L}\p{N}\s]+|\s+/gu)) {
    if (/^[\p{L}\p{N}]/u.test(m[0])) {
      saida.push({ p: m[0], depoisDeSinal: sinal });
      sinal = false;
    } else if (m[0].trim() && !(/^[-'’*_]+$/.test(m[0]) && /\S/.test(texto[m.index! - 1] ?? " ") && /\S/.test(texto[m.index! + m[0].length] ?? " "))) sinal = true;
  }
  return saida;
}
const ehAno = (p: string) => /^(1[5-9]|20)\d\d[a-z]?$/.test(p);

/** Onde a sequência está, inteira: começa e acaba num sinal, no começo ou no fim do texto, ou antes do ano. */
function onde(texto: readonly Palavra[], procurada: readonly string[]): [number, number] | null {
  for (let i = 0; procurada.length && i + procurada.length <= texto.length; i++) {
    if (!texto[i].depoisDeSinal || procurada.some((p, j) => texto[i + j].p !== p)) continue;
    const depois = texto[i + procurada.length];
    if (!depois || depois.depoisDeSinal || ehAno(depois.p)) return [i, i + procurada.length];
  }
  return null;
}
const contem = (texto: readonly Palavra[], procurada: readonly string[]) => procurada.length > 0 && texto.some((_, i) => procurada.every((p, j) => texto[i + j]?.p === p));

/** O que se escreve antes do nome da obra sem ser dela. */
const ROTULO = /^\s*(fichamentos?|resumos?|resenhas?|anota[çc][õo]es|notas|leitura|livro|artigo|texto|cita[çc][õo]es)\s*(?:[:–—-]|d[eo]\s)\s*/iu;

/** A obra da Biblioteca que o título da página (e a referência embaixo dele) diz, se é uma só e com certeza. */
export function obraSugerida(pagina: Pick<PaginaLida, "titulo" | "referencia">, b: Biblioteca): ObraDaAnotacao | null {
  const titulo = palavrasDe(pagina.titulo.replace(ROTULO, ""));
  const naReferencia = palavrasDe(letrasDe(pagina.referencia));
  const achadas: Array<{ obra: ObraDaBiblioteca; lugar: [number, number] }> = [];
  for (const o of b.obras) {
    const so = palavrasDe(o.obra.titulo ?? "").map((x) => x.p);
    const inteiro = [...so, ...palavrasDe(o.obra.subtitulo ?? "").map((x) => x.p)];
    const lugar = onde(titulo, inteiro) ?? onde(titulo, so);
    if (!lugar) continue;
    const antes = titulo.slice(0, lugar[0]);
    const depois = titulo.slice(lugar[1]);
    // "SILVA. A escuta. In: COSTA. Manual": o que vem depois do "In:" é o livro de onde o capítulo é.
    if (antes.some((x, i) => x.p === "in" && (antes[i + 1] ?? titulo[lugar[0]]).depoisDeSinal)) continue;

    const nomes = o.obra.autores.flatMap((a) => (ehInstituicao(a) ? [a.instituicao, a.sigla] : [a.sobrenome])).flatMap((n) => (n ? [palavrasDe(n).map((x) => x.p)] : []));
    const temOAutor = (t: readonly Palavra[]) => nomes.some((n) => contem(t, n));
    const autor = temOAutor(antes) || temOAutor(depois) || temOAutor(naReferencia);
    const anos = [...antes, ...depois, ...naReferencia].flatMap((x) => (ehAno(x.p) ? [x.p.slice(0, 4)] : []));
    const doTrabalho = o.obra.data?.ano === undefined ? null : String(o.obra.data.ano);
    const ano = doTrabalho !== null && anos.includes(doTrabalho);
    // Outro ano é outra edição; e o que vem antes do título, numa referência, é o autor.
    if (anos.length && doTrabalho !== null && !ano) continue;
    if (antes.length && !autor) continue;
    if ((so.length < 3 || depois.some((x) => !ehAno(x.p))) && !autor && !ano) continue;
    achadas.push({ obra: o, lugar });
  }
  // "Ética" dentro de "Ética e cuidado": vale o título que ocupa mais.
  const maiores = achadas.filter((x) => !achadas.some((y) => y !== x && y.lugar[0] <= x.lugar[0] && y.lugar[1] >= x.lugar[1] && y.lugar[1] - y.lugar[0] > x.lugar[1] - x.lugar[0]));
  return maiores.length === 1 ? obraDaAnotacao(maiores[0].obra) : null;
}

// ---- para onde a página vai ------------------------------------------------------------------------------------------

export type Destino = { tipo: "obra"; obra: ObraDaAnotacao } | { tipo: "trabalho"; dono: DonoDaPagina & { tipo: "trabalho" } } | { tipo: "ninguem" };

const palavras = (t: string) => palavrasDe(t).map((x) => x.p).join(" ");
/** O que se lê num bloco, para comparar: só as palavras. A mesma anotação, corrigida na pontuação, é a mesma. */
const pedacos = (textos: ReadonlyArray<TextoDaAnotacao | undefined>) => textos.map((t) => palavras(letrasDe(t))).filter(Boolean);
/** Cada texto do bloco, dos jeitos em que ele pode ter entrado: a obra que não se achou ficou escrita no fim do trecho. */
const doBlocoLido = (b: BlocoLido): string[][] => {
  if (b.tipo === "divisoria") return [];
  if (b.tipo === "citacao") return pedacos([b.trecho, b.comentario]).map((x) => [x]);
  if (b.tipo !== "citacao-lida") return pedacos([b.texto]).map((x) => [x]);
  const trecho = pedacos([b.trecho, ...(b.onde?.escrito ? [[...b.trecho, { texto: " " }, ...b.onde.escrito]] : [])]);
  return [...(trecho.length ? [trecho] : []), ...pedacos([b.comentario]).map((x) => [x])];
};

const daPaginaDaqui = new WeakMap<PaginaDeAnotacoes, Set<string>>();
function pedacosDaPagina(p: PaginaDeAnotacoes): Set<string> {
  let s = daPaginaDaqui.get(p);
  if (!s) {
    s = new Set(p.blocos.flatMap((b) => (b.tipo === "divisoria" ? [] : ((c) => (c.tipo === "citacao" ? pedacos([c.trecho, c.comentario]) : pedacos([c.texto])))(b.tipo === "aparece" ? b.copia : b))));
    daPaginaDaqui.set(p, s);
  }
  return s;
}

/** Tudo o que a página diz já está nas anotações de lá: da obra, do trabalho ou, sem obra, em alguma página. */
export function jaEstaNasAnotacoes(pagina: PaginaLida, destino: Destino, a: Anotacoes, trabalhos: readonly TrabalhoNaLista[], deHoje: (obra: string) => string): boolean {
  const dela = pagina.blocos.flatMap(doBlocoLido);
  const tem = (p: PaginaDeAnotacoes | undefined) => !!p && dela.every((jeitos) => jeitos.some((x) => pedacosDaPagina(p).has(x)));
  if (destino.tipo === "obra") return tem(paginaDaObra(a, destino.obra.codigo, deHoje));
  if (destino.tipo === "trabalho") return tem(paginaDoTrabalho(a, destino.dono.arquivo, trabalhos));
  return [...a.values()].some(tem);
}
