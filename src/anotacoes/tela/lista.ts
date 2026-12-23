// O que a aba Anotações mostra na lista, nos menus e na primeira vez (R15c): contas puras, sem tela. A regra que organiza tudo é
// que a anotação é da obra: cada obra aparece uma vez só, e nunca dentro de um trabalho.

import type { LinhaDoPainel } from "../../arquivos/lista-dos-trabalhos";
import { codigoNaBiblioteca, obraDaBiblioteca, type Biblioteca, type ObraDaBiblioteca } from "../../biblioteca/biblioteca";
import { textoDoLocalizador } from "../../citacoes/leve";
import { ehInstituicao, type Localizador, type Referencia } from "../../documento/referencias";
import { resumosComDistintivo } from "../../referencias/distintivo";
import { nomeNaLista, ordenarParaGaveta, palavrasDaBusca, simplificar } from "../../referencias/lista";
import { codigoDeHoje, trabalhoDaPagina } from "../contas";
import type { PaginaComProblema } from "../guardada";
import type { Anotacoes, BlocoDaAnotacao, ConteudoDoBloco, DonoDaPagina, ObraDaAnotacao, PaginaDeAnotacoes, TextoDaAnotacao } from "../modelo";
import { nomeDaObra, paginaDaObra } from "../mudancas";

const porNome = (a: string, b: string) => a.localeCompare(b, "pt-BR", { sensitivity: "base", numeric: true });

// ---- como uma obra se chama na tela ----------------------------------------------------------------------------------

export interface ObraNaTela {
  codigo: string;
  /** O autor ou, sem ele, o título. */
  nome: string;
  ano: string;
  /** O título, e "sem autor" quando o nome já é o título. */
  embaixo: string;
  titulo: string;
  /** Falso se ela não está na Biblioteca: vale o nome guardado. */
  naBiblioteca: boolean;
}

/** "CNDH (2024)". */
export const comAno = (o: Pick<ObraNaTela, "nome" | "ano">) => (o.ano ? `${o.nome} (${o.ano})` : o.nome);
/** "CNDH, 2024, p. 31", como o autor e a data de uma citação. */
export const comPagina = (o: Pick<ObraNaTela, "nome" | "ano">, pagina = "") => [o.nome, o.ano, pagina].filter(Boolean).join(", ");

/** "p. 31"; o que não é uma página se diz por extenso ("cap. 3"). */
export const paginaNaTela = (l: Localizador | null | undefined) => (l ? (l.tipo === "pagina" ? `p. ${l.valor}` : textoDoLocalizador(l)) : "");

/** "CNDH (2019)": a obra original de um trecho, guardada como na citação ("CNDH, 2019") ou como a pessoa a escreveu. */
export const originalNaTela = (original: string) => {
  const m = /^(.*[^\s,]),?\s+(\d{4}[a-z]?|\[?s\. ?d\.?\]?|n\.d\.)$/.exec(original.trim());
  return m ? `${m[1]} (${m[2]})` : original.trim();
};

export type ComoSeChama = (o: ObraDaAnotacao) => ObraNaTela;

/** Uma instituição com sigla se chama por ela, como na citação ("CNDH"). */
const pelaSigla = (r: Referencia): Referencia => (r.autores.some((a) => ehInstituicao(a) && a.sigla) ? { ...r, autores: r.autores.map((a) => (ehInstituicao(a) && a.sigla ? { ...a, instituicao: a.sigla } : a)) } : r);

/** Os autores por inteiro: "Conselho Nacional de Direitos Humanos", "Ana Silva e Bruno Costa". */
export function autoresPorInteiro(r: Referencia): string {
  const nomes = r.autores.map((a) => (ehInstituicao(a) ? a.instituicao : [a.prenomes, a.sobrenome].filter(Boolean).join(" ")));
  return nomes.length < 2 ? (nomes[0] ?? "") : `${nomes.slice(0, -1).join(", ")} e ${nomes.at(-1)}`;
}

/** Os nomes das obras pela Biblioteca de agora; os de quem não está nela, como ficaram guardados. */
export function nomesDasObras(b: Biblioteca | null): ComoSeChama {
  const resumos = b ? resumosComDistintivo(b.obras.map((o) => pelaSigla(o.obra))) : null;
  const deHoje = codigoDeHoje(b);
  const prontas = new Map<string, ObraNaTela | null>();
  const daBiblioteca = (codigo: string): ObraNaTela | null => {
    const obra = b && obraDaBiblioteca(b, deHoje(codigo));
    const resumo = obra && resumos?.get(obra.codigo);
    if (!obra || !resumo) return null;
    const n = nomeNaLista(obra.obra, resumo);
    return { codigo: obra.codigo, nome: n.nome, ano: resumo.ano, embaixo: n.embaixo, titulo: resumo.titulo, naBiblioteca: true };
  };
  return ({ codigo, nome }) => {
    if (!prontas.has(codigo)) prontas.set(codigo, daBiblioteca(codigo));
    const pronta = prontas.get(codigo);
    if (pronta) return pronta;
    const semAutor = !nome.autores || nome.autores === "(sem autor)";
    return { codigo, nome: semAutor ? nome.titulo : nome.autores, ano: nome.ano, embaixo: semAutor ? "sem autor" : nome.titulo, titulo: nome.titulo, naBiblioteca: false };
  };
}

export const obraDaAnotacao = (o: ObraDaBiblioteca): ObraDaAnotacao => ({ codigo: o.codigo, nome: nomeDaObra(o.obra) });

// ---- o que uma página tem --------------------------------------------------------------------------------------------

export const letrasDe = (t: TextoDaAnotacao | undefined) => (t ?? []).map((x) => x.texto).join("");
const conteudo = (b: BlocoDaAnotacao): ConteudoDoBloco | null => (b.tipo === "divisoria" ? null : b.tipo === "aparece" ? b.copia : b);
/** O que se lê num bloco: o texto, ou o trecho e, sem ele, o comentário. */
export function oQueDiz(b: BlocoDaAnotacao): string {
  const c = conteudo(b);
  if (!c) return "";
  return (c.tipo === "citacao" ? letrasDe(c.trecho).trim() || letrasDe(c.comentario) : letrasDe(c.texto)).replace(/\s+/g, " ").trim();
}
/** Uma anotação: um bloco com algo escrito que não seja o título de um pedaço da página. */
export const ehAnotacao = (b: BlocoDaAnotacao) => {
  const c = conteudo(b);
  return !!c && c.tipo !== "titulo" && c.tipo !== "subtitulo" && oQueDiz(b) !== "";
};
export const quantasAnotacoes = (p: PaginaDeAnotacoes) => p.blocos.filter(ehAnotacao).length;

/** O que a barra de estado conta. */
export function contagem(blocos: readonly BlocoDaAnotacao[]): { citacoes: number; comentarios: number } {
  const citacoes = blocos.flatMap((b) => {
    const c = conteudo(b);
    return c?.tipo === "citacao" ? [c] : [];
  });
  return { citacoes: citacoes.length, comentarios: citacoes.filter((c) => letrasDe(c.comentario).trim()).length };
}

const textos = new WeakMap<PaginaDeAnotacoes, string>();
/** Tudo o que está escrito numa página, pronto para a busca. */
function escrito(p: PaginaDeAnotacoes): string {
  let t = textos.get(p);
  if (t === undefined) {
    t = simplificar(
      p.blocos
        .flatMap((b) => {
          const c = conteudo(b);
          return !c ? [] : c.tipo === "citacao" ? [letrasDe(c.trecho), letrasDe(c.comentario)] : [letrasDe(c.texto)];
        })
        .join("\n"),
    );
    textos.set(p, t);
  }
  return t;
}
const temTudo = (texto: string, palavras: readonly string[]) => palavras.every((p) => texto.includes(p));

// ---- a lista ---------------------------------------------------------------------------------------------------------

/** O que está aberto na tela, ou se pode abrir: uma página, uma que ainda não nasceu, ou o arquivo que não abre. */
export type Alvo = { tipo: "pagina"; codigo: string } | { tipo: "nova"; dono: DonoDaPagina } | { tipo: "problema"; arquivo: string };

/** O nome de um alvo, para marcar o aberto na lista. */
export function chaveDoAlvo(a: Alvo, deHoje: (obra: string) => string = (c) => c): string {
  if (a.tipo === "pagina") return `p ${a.codigo}`;
  if (a.tipo === "problema") return `x ${a.arquivo}`;
  return a.dono.tipo === "obra" ? `o ${deHoje(a.dono.obra.codigo)}` : a.dono.tipo === "trabalho" ? `t ${a.dono.arquivo}` : "n";
}

export interface LinhaDaLista {
  chave: string;
  alvo: Alvo;
  nome: string;
  ano?: string;
  embaixo?: string;
}

export interface GruposDaLista {
  obras: LinhaDaLista[];
  trabalhos: LinhaDaLista[];
  semObra: LinhaDaLista[];
  /** Os arquivos que não abriram, no fim. */
  problemas: LinhaDaLista[];
}
export const linhasDosGrupos = (g: GruposDaLista) => [...g.obras, ...g.trabalhos, ...g.semObra, ...g.problemas];

export interface DadosDaLista {
  anotacoes: Anotacoes;
  problemas: readonly PaginaComProblema[];
  /** Nula enquanto não carregou (ou se não abriu). */
  biblioteca: Biblioteca | null;
  /** Nulo enquanto a pasta é lida: até lá, não se diz que um trabalho não está nela. */
  trabalhos: readonly LinhaDoPainel[] | null;
  chamar: ComoSeChama;
}

export const TITULO_PROVISORIO = "Sem título";

/** Como a página se chama: a obra, o trabalho (como ele se chama agora) ou o título dela. */
export function nomeDaPagina(dono: DonoDaPagina, { trabalhos, chamar }: Pick<DadosDaLista, "trabalhos" | "chamar">): string {
  if (dono.tipo === "obra") return comAno(chamar(dono.obra));
  if (dono.tipo === "ninguem") return dono.titulo.trim() || TITULO_PROVISORIO;
  return trabalhoDaPagina(dono, trabalhos ?? [])?.trabalho?.nome ?? dono.nome;
}

export interface OpcoesDaLista {
  busca?: string;
  /** O arquivo do trabalho do filtro. */
  filtro?: string | null;
  /** As obras da etiqueta do filtro (R15g): só as páginas delas. */
  daEtiqueta?: readonly string[] | null;
  /** A página que está aberta e ainda não nasceu. */
  nova?: DonoDaPagina | null;
}

export function gruposDaLista(d: DadosDaLista, { busca = "", filtro = null, daEtiqueta = null, nova = null }: OpcoesDaLista = {}): GruposDaLista {
  const { anotacoes, problemas, biblioteca, trabalhos, chamar } = d;
  const deHoje = codigoDeHoje(biblioteca);
  const palavras = palavrasDaBusca(busca);
  const doFiltro = filtro === null ? null : new Set(obrasAnotadasDoTrabalho(d, filtro).map((o) => o.pagina.codigo));
  const g: GruposDaLista = { obras: [], trabalhos: [], semObra: [], problemas: [] };
  const comEtiqueta = daEtiqueta && new Set(daEtiqueta.map(deHoje));

  const por = (dono: DonoDaPagina, alvo: Alvo, pagina?: PaginaDeAnotacoes) => {
    const chave = chaveDoAlvo(alvo, deHoje);
    let linha: LinhaDaLista;
    let grupo: LinhaDaLista[];
    let nome: string;
    if (dono.tipo === "trabalho") {
      const t = trabalhoDaPagina(dono, trabalhos ?? []);
      const fora = trabalhos !== null && !t && !trabalhos.some((x) => x.arquivo === dono.arquivo);
      linha = { chave, alvo, nome: t?.trabalho?.nome ?? dono.nome, ...(fora ? { embaixo: "Não está na pasta" } : {}) };
      grupo = g.trabalhos;
      nome = linha.nome;
      if (pagina && filtro !== null && t?.arquivo !== filtro) return;
    } else if (dono.tipo === "obra") {
      const o = chamar(dono.obra);
      linha = { chave, alvo, nome: o.nome, ano: o.ano, embaixo: o.embaixo };
      grupo = biblioteca && !o.naBiblioteca ? g.semObra : g.obras;
      nome = `${o.nome} ${o.ano} ${o.titulo}`;
      if (pagina && doFiltro && !doFiltro.has(pagina.codigo)) return;
    } else {
      linha = { chave, alvo, nome: dono.titulo.trim() || TITULO_PROVISORIO };
      grupo = g.semObra;
      nome = linha.nome;
      if (pagina && filtro !== null) return;
    }
    // Página de trabalho e página sem obra não têm etiqueta.
    if (pagina && comEtiqueta && !(dono.tipo === "obra" && comEtiqueta.has(deHoje(dono.obra.codigo)))) return;
    // A que acabou de ser escolhida fica à vista, mesmo com uma busca ou um filtro que não a acham.
    if (pagina && palavras.length && !temTudo(`${simplificar(nome)}\n${escrito(pagina)}`, palavras)) return;
    grupo.push(linha);
  };
  for (const p of anotacoes.values()) por(p.dono, { tipo: "pagina", codigo: p.codigo }, p);
  if (nova) por(nova, { tipo: "nova", dono: nova });

  for (const p of filtro === null && !daEtiqueta ? problemas : []) {
    const obra = p.obra !== undefined && biblioteca ? obraDaBiblioteca(biblioteca, deHoje(p.obra)) : undefined;
    const o = obra && chamar(obraDaAnotacao(obra));
    const linha: LinhaDaLista = { chave: `x ${p.arquivo}`, alvo: { tipo: "problema", arquivo: p.arquivo }, ...(o ? { nome: o.nome, ano: o.ano, embaixo: o.embaixo } : { nome: "Página que não abriu" }) };
    if (!palavras.length || temTudo(simplificar(`${linha.nome} ${linha.ano ?? ""} ${linha.embaixo ?? ""}`), palavras)) g.problemas.push(linha);
  }

  const emOrdem = (a: LinhaDaLista, b: LinhaDaLista) => porNome(a.nome, b.nome) || porNome(a.ano ?? "", b.ano ?? "") || porNome(a.embaixo ?? "", b.embaixo ?? "");
  for (const grupo of [g.obras, g.trabalhos, g.semObra, g.problemas]) grupo.sort(emOrdem);
  return g;
}

// ---- as obras de um trabalho -----------------------------------------------------------------------------------------

export interface ObraAnotada {
  obra: ObraNaTela;
  pagina: PaginaDeAnotacoes;
  anotacoes: number;
}

/**
 * As obras com anotações de um trabalho, em ordem de autor: as que estão nele, citadas ou não, e as que têm alguma anotação na
 * página dele. `deQuem`: o arquivo do trabalho ou, se ele não está na pasta, a página de anotações dele.
 */
export function obrasAnotadasDoTrabalho({ anotacoes, biblioteca, trabalhos, chamar }: DadosDaLista, deQuem: string | PaginaDeAnotacoes): ObraAnotada[] {
  const deHoje = codigoDeHoje(biblioteca);
  const t = trabalhos?.find((x) => x.arquivo === (typeof deQuem === "string" ? deQuem : trabalhoDaPagina(deQuem.dono, trabalhos)?.arquivo));
  const paginas = new Set<PaginaDeAnotacoes>();
  if (t?.trabalho && biblioteca) {
    for (const r of t.trabalho.referencias) {
      const codigo = codigoNaBiblioteca(biblioteca, t.trabalho.criadoEm, r);
      const p = codigo && paginaDaObra(anotacoes, codigo, deHoje);
      if (p) paginas.add(p);
    }
  }
  const dele = typeof deQuem === "string" ? [...anotacoes.values()].filter((p) => trabalhoDaPagina(p.dono, trabalhos ?? [])?.arquivo === deQuem) : [deQuem];
  for (const b of dele.flatMap((p) => p.blocos)) {
    const p = b.tipo !== "divisoria" && b.obra && paginaDaObra(anotacoes, b.obra.codigo, deHoje);
    if (p) paginas.add(p);
  }
  return [...paginas]
    .flatMap((pagina) => {
      const n = quantasAnotacoes(pagina);
      return n && pagina.dono.tipo === "obra" ? [{ obra: chamar(pagina.dono.obra), pagina, anotacoes: n }] : [];
    })
    .sort((x, y) => porNome(x.obra.nome, y.obra.nome) || porNome(x.obra.ano, y.obra.ano) || porNome(x.obra.titulo, y.obra.titulo));
}

/** Os trabalhos do "Filtrar", em ordem de nome, com quantas obras anotadas cada um tem. */
export function trabalhosDoFiltro(d: DadosDaLista): Array<{ arquivo: string; nome: string; obras: number }> {
  return (d.trabalhos ?? [])
    .flatMap((t) => (t.trabalho ? [{ arquivo: t.arquivo, nome: t.trabalho.nome, obras: obrasAnotadasDoTrabalho(d, t.arquivo).length }] : []))
    .sort((x, y) => porNome(x.nome, y.nome));
}

/** As obras com a etiqueta que ainda não têm página: a linha "3 obras sem anotações" (R15g). */
export function obrasSemPagina(d: DadosDaLista, daEtiqueta: readonly string[]): number {
  const semPagina = new Set(quemNaoTemPagina(d).obras.map((o) => o.codigo));
  const deHoje = codigoDeHoje(d.biblioteca);
  return new Set(daEtiqueta.map(deHoje).filter((c) => semPagina.has(c))).size;
}

// ---- "Nova página" ---------------------------------------------------------------------------------------------------

export interface QuemNaoTemPagina {
  obras: ObraDaBiblioteca[];
  trabalhos: Array<{ arquivo: string; nome: string; criadoEm: string }>;
}

/** As obras e os trabalhos que ainda não têm página. A obra cuja página não abriu fica de fora: ela tem uma. */
export function quemNaoTemPagina({ anotacoes, problemas, biblioteca, trabalhos }: DadosDaLista): QuemNaoTemPagina {
  const deHoje = codigoDeHoje(biblioteca);
  const comPagina = new Set<string>();
  const doTrabalho = new Set<string>();
  for (const p of anotacoes.values()) {
    if (p.dono.tipo === "obra") comPagina.add(deHoje(p.dono.obra.codigo));
    const t = trabalhoDaPagina(p.dono, trabalhos ?? []);
    if (t) doTrabalho.add(t.arquivo);
  }
  for (const p of problemas) if (p.obra !== undefined) comPagina.add(deHoje(p.obra));
  const obras = new Map((biblioteca?.obras ?? []).filter((o) => !comPagina.has(o.codigo)).map((o) => [o.codigo, o]));
  return {
    obras: ordenarParaGaveta([...obras.values()].map((o) => o.obra)).map((r) => obras.get(r.id)!),
    trabalhos: (trabalhos ?? [])
      .flatMap((t) => (t.trabalho && !doTrabalho.has(t.arquivo) ? [{ arquivo: t.arquivo, nome: t.trabalho.nome, criadoEm: t.trabalho.criadoEm }] : []))
      .sort((x, y) => porNome(x.nome, y.nome)),
  };
}

// ---- o "@" da página de um trabalho ----------------------------------------------------------------------------------

export interface AnotacaoParaTrazer {
  codigo: string;
  texto: string;
  obra: ObraNaTela;
  /** "CNDH, 2024, p. 32". */
  deOnde: string;
  /** O texto em que a busca do "@" procura. */
  busca: string;
}

/** As anotações das obras, para a página de um trabalho: as das obras dele primeiro; as que já estão nela não aparecem. */
export function anotacoesParaTrazer(d: DadosDaLista, trabalho: PaginaDeAnotacoes | null, arquivo: string | null, jaNaTela: ReadonlySet<string>): AnotacaoParaTrazer[] {
  const deQuem = trabalho ?? arquivo;
  const dele = new Set(deQuem ? obrasAnotadasDoTrabalho(d, deQuem).map((o) => o.pagina.codigo) : []);
  const paginas = [...d.anotacoes.values()].flatMap((p) => (p.dono.tipo === "obra" ? [{ p, obra: d.chamar(p.dono.obra) }] : []));
  paginas.sort((x, y) => Number(dele.has(y.p.codigo)) - Number(dele.has(x.p.codigo)) || porNome(x.obra.nome, y.obra.nome) || porNome(x.obra.ano, y.obra.ano) || porNome(x.obra.titulo, y.obra.titulo));
  return paginas.flatMap(({ p, obra }) =>
    p.blocos.flatMap((b) => {
      if (jaNaTela.has(b.codigo) || !ehAnotacao(b)) return [];
      const c = conteudo(b)!;
      const texto = oQueDiz(b);
      const comentario = c.tipo === "citacao" ? letrasDe(c.comentario) : "";
      return [{ codigo: b.codigo, texto, obra, deOnde: comPagina(obra, c.tipo === "citacao" ? paginaNaTela(c.localizador) : ""), busca: `${texto} ${comentario} ${obra.nome} ${obra.ano} ${obra.titulo}` }];
    }),
  );
}

export const acha = (texto: string, busca: string) => temTudo(simplificar(texto), palavrasDaBusca(busca));

// ---- a primeira vez --------------------------------------------------------------------------------------------------

/**
 * As obras dos cartões da primeira vez: as do trabalho mexido por último, as citadas primeiro (`citadas`: os códigos delas no
 * trabalho, na ordem do texto).
 */
export function obrasDosCartoes(b: Biblioteca, t: LinhaDoPainel | undefined, citadas: readonly string[], quantas = 4): ObraDaBiblioteca[] {
  if (!t?.trabalho) return [];
  const { criadoEm, referencias } = t.trabalho;
  const vez = (id: string) => {
    const i = citadas.indexOf(id);
    return i < 0 ? citadas.length : i;
  };
  const obras = [...referencias]
    .sort((x, y) => vez(x.id) - vez(y.id))
    .flatMap((r) => {
      const codigo = codigoNaBiblioteca(b, criadoEm, r);
      const o = codigo && obraDaBiblioteca(b, codigo);
      return o ? [o] : [];
    });
  return [...new Set(obras)].slice(0, quantas);
}
