// A janela "Configurações do trabalho" (17d-1, decisão 37, ideia 9), em funções puras: os assuntos da lista, as linhas
// que cada um mostra primeiro ("as mais usadas"), o ponto de "algo diferente do modelo" e a busca. A tela
// (Configuracoes.tsx) só desenha. As linhas são as do painel: lidas por `painelDoElemento`, como o painel completo.
//
// O critério das "mais usadas" é o da seção 5.4 da revisão de usabilidade (documentos/consulta/v2-revisao-de-usabilidade.md):
// o que as faculdades e os professores mais pedem diferente da norma pura, e o que a pessoa vem conferir mesmo quando a
// norma fixa. Uma linha que o modelo do trabalho não usa não aparece (a página de título só existe em alguns modelos).

import type { BlocoDaAbertura } from "../documento/modelo";
import { FORMA_A_VISTA, FORMA_RECOLHIDA } from "../citacoes/forma-na-tela";
import { linhasNaTela } from "../editor/painel-controles";
import { ELEMENTO_DA_ABERTURA } from "../forma/abertura";
import { ABAS, painelDoElemento, type LinhaDoPainel, type SecaoDoPainel } from "../modelos/painel";
import type { ModeloResolvido } from "../modelos/tipos";
import type { EscolhaDoAutor } from "../referencias/escolhas";
import { nomeNoIndice } from "./editor-de-modelo";

export type AssuntoDasConfiguracoes =
  | "trabalho"
  | "mais-usadas"
  | "pagina-e-texto"
  | "titulos"
  | "abertura"
  | "citacoes"
  | "ilustracoes"
  | "equacoes"
  | "enunciados"
  | "notas"
  | "referencias"
  | "fora-da-norma"
  | "dados"
  | FolhaDaLista;

/**
 * Uma folha ligada na Abertura (17d-2): a lista a mostra recuada embaixo de "Abertura", e cada uma abre as escolhas
 * dela. O que vem depois de "folha:" é o elemento ("folha:abertura.capa").
 */
export type FolhaDaLista = `folha:${string}`;
export const ehFolha = (a: AssuntoDasConfiguracoes): a is FolhaDaLista => a.startsWith("folha:");
export const idDaFolha = (elemento: string): FolhaDaLista => `folha:${elemento}`;
export const elementoDaFolha = (a: FolhaDaLista) => a.slice("folha:".length);

export interface Assunto {
  id: AssuntoDasConfiguracoes;
  nome: string;
  /** O nome na lista da esquerda, quando o inteiro não cabe nela numa linha, em negrito e com o número do que mudou. */
  naLista?: string;
  /** Embaixo da lista, separado dos outros: o que o trabalho mudou. */
  embaixo?: true;
}

/** A lista da esquerda, na ordem da tela. */
export const ASSUNTOS: readonly Assunto[] = [
  { id: "mais-usadas", nome: "Geral" },
  { id: "trabalho", nome: "Trabalho" },
  { id: "dados", nome: "Dados do trabalho" },
  { id: "pagina-e-texto", nome: "Página e texto" },
  { id: "titulos", nome: "Títulos" },
  { id: "abertura", nome: "Abertura" },
  { id: "citacoes", nome: "Citações" },
  { id: "ilustracoes", nome: "Ilustrações" },
  { id: "equacoes", nome: "Equações" },
  { id: "enunciados", nome: "Teoremas e definições", naLista: "Teoremas" },
  { id: "notas", nome: "Notas" },
  { id: "referencias", nome: "Referências" },
  { id: "fora-da-norma", nome: "O que mudou", embaixo: true },
];

export const nomeDoAssunto = (id: AssuntoDasConfiguracoes): string => (ehFolha(id) ? nomeNoIndice(elementoDaFolha(id)) : ASSUNTOS.find((a) => a.id === id)!.nome);

/**
 * O assunto em que mora um elemento (R6k): a página do bloco, aberta pelo "Opções avançadas…" do ⚙, acende este assunto
 * na lista. O parágrafo, a lista e o que não tem assunto próprio ficam em "Página e texto".
 */
export function assuntoDoElemento(elemento: string): AssuntoComLinhas {
  if (elemento.startsWith("titulos")) return "titulos";
  if (elemento.startsWith("abertura") || elemento.startsWith("depois.")) return "abertura";
  if (elemento.startsWith("citacao")) return "citacoes";
  if (elemento.startsWith("ilustracoes")) return "ilustracoes";
  if (elemento === "equacoes") return "equacoes";
  if (elemento === "enunciados") return "enunciados";
  if (elemento === "nota" || elemento.startsWith("nota.")) return "notas";
  if (elemento.startsWith("referencias")) return "referencias";
  return "pagina-e-texto";
}

/** Os assuntos que têm linhas do painel (os outros têm um conteúdo só deles). */
export type AssuntoComLinhas = "pagina-e-texto" | "titulos" | "abertura" | "citacoes" | "ilustracoes" | "equacoes" | "enunciados" | "notas" | "referencias";
export const ASSUNTOS_COM_LINHAS: readonly AssuntoComLinhas[] = ["pagina-e-texto", "titulos", "abertura", "citacoes", "ilustracoes", "equacoes", "enunciados", "notas", "referencias"];

/** Uma parte do assunto: as linhas de um elemento do painel, com um título pequeno quando o assunto tem mais de uma. */
interface GrupoComum {
  elemento: string;
  titulo?: string;
  linhas: readonly string[];
  /** O grupo só aparece quando o trabalho usa esta folha (a página de título não é da ABNT). */
  soSeUsa?: "paginaDeTitulo";
}

const DOS_NIVEIS = ["destaque", "posição", "tamanho", "página nova"] as const;

/** O cartão da forma das referências (R27o-5), à vista e em "Todas as configurações de referências". */
export const TITULO_DA_FORMA = "Forma das referências";

/** As linhas comuns de cada assunto (seção 5.4 da revisão), na ordem em que aparecem. */
export const LINHAS_COMUNS: Record<AssuntoComLinhas, readonly GrupoComum[]> = {
  "pagina-e-texto": [
    { elemento: "texto", titulo: "Texto", linhas: ["fonte", "tamanho", "entrelinha", "alinhamento", "recuo da primeira linha"] },
    { elemento: "pagina", titulo: "Página", linhas: ["margem superior", "margem inferior", "margem esquerda", "margem direita", "papel", "impressão"] },
    // R6k-4: o tamanho do número da página, o da nota e o da "Fonte:" não estão no menu da barra; ficam à vista aqui.
    { elemento: "pagina.numero", titulo: "Número da página", linhas: ["posição", "tamanho"] },
  ],
  titulos: [1, 2, 3, 4, 5].map((n) => ({ elemento: `titulos.nivel${n}`, titulo: `Nível ${n}`, linhas: DOS_NIVEIS })),
  abertura: [
    { elemento: "abertura.sumario", titulo: "Sumário", linhas: ["níveis"] },
    { elemento: "abertura.paginaDeTitulo", titulo: "Página de título", linhas: ["modo quando o trabalho é artigo"], soSeUsa: "paginaDeTitulo" },
  ],
  // A citação longa é uma citação: fica aqui, como na seção 5.4 (o índice da 5.5 a põe em "Página e tipografia").
  citacoes: [{ elemento: "citacaoLonga", titulo: "Citação longa", linhas: ["tamanho", "recuo à esquerda"] }],
  ilustracoes: [
    { elemento: "ilustracoes.figura", titulo: "Figura", linhas: ["numeração", "lugar na página", "lugar no trabalho", "letra das partes", "lugar da letra e da legenda"] },
    { elemento: "ilustracoes.tabela", titulo: "Tabela", linhas: ["lugar no trabalho", "tabela curta"] },
    { elemento: "ilustracoes.codigo", titulo: "Código", linhas: ["destaque do código"] },
    { elemento: "ilustracoes.algoritmo", titulo: "Algoritmo", linhas: ["fim dos blocos"] },
    { elemento: "ilustracoes.fonte", titulo: "Fonte e nota", linhas: ["tamanho"] },
  ],
  // R27a-2: são poucas, e nenhuma fica escondida.
  equacoes: [{ elemento: "equacoes", linhas: ["equação nova", "numeração", "forma do número", "lado do número", "alinhamento da equação", "na referência", "parágrafo depois da equação", "espaço em volta"] }],
  // R27c: o mesmo.
  enunciados: [{ elemento: "enunciados", linhas: ["contagem", "numeração", "tipos sem número", "texto do teorema", "depois do número", "fim da demonstração"] }],
  notas: [{ elemento: "nota", linhas: ["tamanho", "lugar das notas", "numeração das notas"] }],
  referencias: [
    { elemento: "referencias", linhas: ["título", "listas"] },
    // R27o-5: as três mudanças de forma mais usadas; as outras, em "Todas as configurações de referências".
    { elemento: "citacoes", titulo: TITULO_DA_FORMA, linhas: FORMA_A_VISTA },
  ],
};

/**
 * As Escolhas do autor que ficam nas mais usadas: o "Como citar" e as de autores e de lista. As de expressão (grifo,
 * tradução, citação de citação, sigla, obras consultadas, autores com o mesmo sobrenome) ficam para "Mostrar todas".
 */
export const ESCOLHAS_COMUNS: readonly string[] = [
  "como citar",
  // R27o-6: só existe no sistema numérico, e fica logo abaixo dele.
  "citação, forma do número",
  "citação, autor na chamada",
  "autores, quatro ou mais",
  "estilo, prenomes",
  "citação, primeira vez com três a cinco autores",
  "referências, cidade da editora",
];

/**
 * As escolhas comuns que falam da lista de referências, e não da citação no texto (R6m-1, polimento; o Francisco aprovou em
 * 18/12/2026): moram em Referências, e não em Citações.
 */
export const ESCOLHAS_DE_REFERENCIAS: readonly string[] = ["estilo, prenomes", "referências, cidade da editora"];

/** As escolhas comuns da citação no texto (Citações). */
export const escolhasComuns = (escolhas: readonly EscolhaDoAutor[]) => escolhas.filter((e) => ESCOLHAS_COMUNS.includes(e.chave) && !ESCOLHAS_DE_REFERENCIAS.includes(e.chave));
/** As escolhas comuns da lista de referências (Referências). */
export const escolhasDeReferencias = (escolhas: readonly EscolhaDoAutor[]) => escolhas.filter((e) => ESCOLHAS_DE_REFERENCIAS.includes(e.chave));
/** O assunto em que mora uma escolha do autor. */
export const assuntoDaEscolha = (e: EscolhaDoAutor): "citacoes" | "referencias" => (ESCOLHAS_DE_REFERENCIAS.includes(e.chave) ? "referencias" : "citacoes");

/** As linhas de um grupo, já lidas do painel. */
export interface GrupoLido {
  /** Muda de um grupo para outro (para a chave do React). */
  chave: string;
  titulo?: string;
  /** O elemento de que este grupo é uma parte, quando o título é o da parte ("Palavras-chave", do Resumo): entra no caminho da busca. */
  de?: string;
  secao: SecaoDoPainel;
  linhas: LinhaDoPainel[];
}

/** O painel de um elemento com só as linhas pedidas, na ordem pedida. Sem o elemento no modelo (ou sem linha nenhuma), nada. */
function lerGrupo(base: ModeloResolvido, modelo: ModeloResolvido, g: GrupoComum): GrupoLido | null {
  try {
    const secao = painelDoElemento(base, modelo, g.elemento).secoes[0];
    const todas = ABAS.flatMap((a) => secao.abas[a]);
    const linhas = g.linhas.map((nome) => todas.find((l) => l.propriedade === nome)).filter((l): l is LinhaDoPainel => !!l);
    return linhas.length ? { chave: g.elemento, ...(g.titulo ? { titulo: g.titulo } : {}), secao, linhas } : null;
  } catch {
    // O modelo não tem este elemento (a página de título na ABNT).
    return null;
  }
}

/** As folhas que o trabalho usa: a que o modelo pede ou a que já está na Abertura. */
export interface FolhasEmUso {
  paginaDeTitulo: boolean;
}

/** O que cada assunto mostra, lido do modelo do trabalho: `base` é o modelo sem as escolhas do trabalho, `modelo` o que vale. */
export function linhasDosAssuntos(base: ModeloResolvido, modelo: ModeloResolvido, emUso: FolhasEmUso): Record<AssuntoComLinhas, GrupoLido[]> {
  const lido = {} as Record<AssuntoComLinhas, GrupoLido[]>;
  for (const assunto of ASSUNTOS_COM_LINHAS) {
    lido[assunto] = LINHAS_COMUNS[assunto]
      .filter((g) => !g.soSeUsa || emUso[g.soSeUsa])
      .map((g) => lerGrupo(base, modelo, g))
      .filter((g): g is GrupoLido => !!g);
  }
  return lido;
}

// ---------------------------------------------------------------------------
// "Mostrar todas": o resto de cada assunto (17d-2)

/**
 * Os elementos de cada assunto (o índice A a G do Editor de modelo, seção 5.5 da revisão), cada um com o nome que aparece
 * como título pequeno quando "Mostrar todas" abre o resto. A Abertura é à parte (as folhas ligadas, `folhasLigadas`); a Citação
 * longa mora em Citações (decisão 1 da 17d-1). As regras de citação do painel e as palavras de cada idioma ficam só no Editor de modelo.
 */
const ELEMENTOS_DO_RESTO: Record<Exclude<AssuntoComLinhas, "abertura">, readonly { elemento: string; titulo: string; /** Só estas linhas, nesta ordem. */ so?: readonly string[] }[]> = {
  "pagina-e-texto": [
    { elemento: "texto", titulo: "Texto" },
    { elemento: "paragrafo", titulo: "Parágrafo" },
    // A página traz junto o número, as duas partes da numeração e o cabeçalho (as seções dela no painel).
    { elemento: "pagina", titulo: "Página" },
    { elemento: "listas", titulo: "Listas" },
  ],
  titulos: [...[1, 2, 3, 4, 5].map((n) => ({ elemento: `titulos.nivel${n}`, titulo: `Nível ${n}` })), { elemento: "titulos.semNumero", titulo: "Títulos sem número" }],
  citacoes: [
    // R27o-8: das regras de citação do painel, a que as Escolhas do autor não trazem.
    { elemento: "citacoes", titulo: "Citação no texto", so: ["citação, data da obra original"] },
    { elemento: "citacaoLonga", titulo: "Citação longa" },
  ],
  ilustracoes: [
    { elemento: "ilustracoes.figura", titulo: "Figura" },
    { elemento: "ilustracoes.tabela", titulo: "Tabela" },
    { elemento: "ilustracoes.tabela.quadro", titulo: "Quadro" },
    { elemento: "ilustracoes.codigo", titulo: "Código" },
    { elemento: "ilustracoes.algoritmo", titulo: "Algoritmo" },
  ],
  equacoes: [{ elemento: "equacoes", titulo: "Equações" }],
  enunciados: [{ elemento: "enunciados", titulo: "Teoremas e definições" }],
  notas: [{ elemento: "nota", titulo: "Nota de rodapé" }],
  referencias: [
    { elemento: "citacoes", titulo: TITULO_DA_FORMA, so: FORMA_RECOLHIDA },
    { elemento: "referencias", titulo: "Lista de referências" },
  ],
};

/** A identificação e a fonte da figura valem para a figura, a tabela e o quadro: aparecem uma vez só (na Figura). */
const PARTES_DE_TODAS_AS_ILUSTRACOES = new Set(["ilustracoes.identificacao", "ilustracoes.fonte"]);

/** As linhas que já estão nas "mais usadas" (elemento e propriedade): o resto não as repete. */
const CHAVES_COMUNS = new Set(Object.values(LINHAS_COMUNS).flatMap((grupos) => grupos.flatMap((g) => g.linhas.map((l) => `${g.elemento}/${l}`))));
const ehComum = (elemento: string, propriedade: string) => CHAVES_COMUNS.has(`${elemento}/${propriedade}`);

/**
 * As linhas de um elemento do painel, uma parte por seção dele. No "resto", sem as comuns; na folha da Abertura ("tudo"),
 * todas, as comuns primeiro. Sem o elemento no modelo (ou sem linha nenhuma), nada.
 */
function lerElemento(base: ModeloResolvido, modelo: ModeloResolvido, elemento: string, titulo: string, como: "resto" | "tudo", pular?: ReadonlySet<string>, so?: readonly string[]): GrupoLido[] {
  let secoes: SecaoDoPainel[];
  try {
    secoes = painelDoElemento(base, modelo, elemento).secoes;
  } catch {
    return [];
  }
  return secoes.flatMap((secao, i) => {
    if (i > 0 && pular?.has(secao.elemento)) return [];
    // O Parágrafo mostra a fonte, o tamanho e a hifenização do Texto (valem para o texto todo): a casa delas é o Texto, e só ela as mostra.
    const doElemento = ABAS.flatMap((a) => secao.abas[a]).filter((l) => !(l.doTrabalho && l.todosEm !== secao.elemento));
    const todas = so ? so.flatMap((nome) => doElemento.find((l) => l.propriedade === nome) ?? []) : doElemento;
    const comum = (l: LinhaDoPainel) => ehComum(secao.elemento, l.propriedade);
    const linhas = como === "resto" ? todas.filter((l) => !comum(l)) : [...todas.filter(comum), ...todas.filter((l) => !comum(l))];
    if (linhas.length === 0) return [];
    return [{ chave: `${elemento}/${secao.elemento}`, titulo: i === 0 ? titulo : secao.nome, ...(i === 0 ? {} : { de: titulo }), secao, linhas }];
  });
}

/** As folhas ligadas no trabalho (a Abertura) e as partes que vêm depois do texto, pelo elemento, na ordem em que aparecem. */
export interface LigadasNoTrabalho {
  folhas: string[];
  depois: string[];
}

/** O elemento do painel de cada parte que vem depois do texto (o apêndice, o anexo, o glossário e o índice remissivo). */
const ELEMENTO_DEPOIS_DO_TEXTO: Record<string, string> = { glossario: "depois.glossario", apendice: "depois.apendice", anexo: "depois.anexo", indice: "depois.indice" };

/** O que o trabalho liga: um elemento por folha (os resumos de vários idiomas são uma folha só) e cada parte depois do texto que ele usa. */
export function ligadasNoTrabalho(blocosDaAbertura: readonly BlocoDaAbertura[], tiposNoTexto: Iterable<string> = []): LigadasNoTrabalho {
  const folhas = [...new Set(blocosDaAbertura.map((b) => ELEMENTO_DA_ABERTURA[b.tipo]).filter((e): e is string => !!e))];
  const usados = new Set(tiposNoTexto);
  return { folhas, depois: Object.entries(ELEMENTO_DEPOIS_DO_TEXTO).filter(([tipo]) => usados.has(tipo)).map(([, e]) => e) };
}

/** Uma folha ligada, com todas as escolhas dela. Sem nenhuma linha (a página em branco), ela não vai para a lista. */
export interface FolhaLida {
  id: FolhaDaLista;
  elemento: string;
  nome: string;
  grupos: GrupoLido[];
}

export interface ConteudoDoResto {
  /** O que "Mostrar todas" abre em cada assunto: as linhas que não estão nas mais usadas. */
  resto: Record<AssuntoComLinhas, GrupoLido[]>;
  /** As folhas ligadas na Abertura, com todas as linhas (as mais usadas primeiro). */
  folhas: FolhaLida[];
}

/** Lê o resto de cada assunto e as folhas da Abertura: `base` é o modelo sem as escolhas do trabalho, `modelo` o que vale. */
export function linhasDoResto(base: ModeloResolvido, modelo: ModeloResolvido, ligadas: LigadasNoTrabalho): ConteudoDoResto {
  const resto = {} as Record<AssuntoComLinhas, GrupoLido[]>;
  for (const [assunto, itens] of Object.entries(ELEMENTOS_DO_RESTO) as [Exclude<AssuntoComLinhas, "abertura">, (typeof ELEMENTOS_DO_RESTO)[keyof typeof ELEMENTOS_DO_RESTO]][]) {
    resto[assunto] = itens.flatMap((item, i) => lerElemento(base, modelo, item.elemento, item.titulo, "resto", i > 0 ? PARTES_DE_TODAS_AS_ILUSTRACOES : undefined, item.so));
  }
  const folhas: FolhaLida[] = ligadas.folhas.flatMap((elemento) => {
    const nome = nomeNoIndice(elemento);
    const grupos = lerElemento(base, modelo, elemento, nome, "tudo");
    return grupos.length ? [{ id: idDaFolha(elemento), elemento, nome, grupos }] : [];
  });
  // Na Abertura, o resto é o das folhas ligadas e o das partes depois do texto: as folhas inteiras ficam na lista, e aqui só o que sobra.
  resto.abertura = [...ligadas.folhas, ...ligadas.depois].flatMap((elemento) => lerElemento(base, modelo, elemento, nomeNoIndice(elemento), "resto"));
  return { resto, folhas };
}

/** Quantas linhas "Mostrar todas" abre num assunto. */
export const contarLinhas = (grupos: readonly GrupoLido[]) => grupos.reduce((n, g) => n + linhasNaTela(g.linhas).length, 0);

/** As Escolhas do autor que ficam para "Mostrar todas" (as de expressão: grifo, tradução, citação de citação, sigla...). */
export const escolhasDoResto = (escolhas: readonly EscolhaDoAutor[]) => escolhas.filter((e) => !ESCOLHAS_COMUNS.includes(e.chave));

/** A linha foi escolhida neste trabalho (o selo "Deste trabalho"): é o que o ponto do assunto avisa. */
export const linhaMudou = (l: LinhaDoPainel) => l.origem === "este trabalho";
export const escolhaMudou = (e: EscolhaDoAutor) => e.atual !== e.padrao;

// ---------------------------------------------------------------------------
// A busca

/** O que a busca acha: uma linha do painel, uma Escolha do autor ou um assunto inteiro (os que só têm conteúdo próprio). */
export type ResultadoDaBusca =
  /** `naAbertura`: a linha é de uma peça de uma folha (a logo da capa) e mora na própria peça, neste bloco da Abertura. */
  | { tipo: "linha"; assunto: AssuntoComLinhas | FolhaDaLista; caminho: string[]; grupo: GrupoLido; linha: LinhaDoPainel; naAbertura?: number }
  | { tipo: "escolha"; assunto: "citacoes" | "referencias"; caminho: string[]; escolha: EscolhaDoAutor }
  /** `palavras`: outros nomes por que se procura. `noTexto`: a opção é de cada tabela, e o resultado leva a ela (o número do bloco no texto). */
  | { tipo: "assunto"; assunto: AssuntoDasConfiguracoes; caminho: string[]; palavras?: string; noTexto?: number };

/** Minúsculas e sem acento: "margem" acha "Margem superior" e "numeracao" acha "Numeração". */
export const paraBuscar = (t: string) =>
  t
    .normalize("NFD")
    .replace(/\p{M}/gu, "")
    .toLocaleLowerCase("pt-BR")
    .replace(/\s+/g, " ")
    .trim();

/** O que se acha em "Trabalho" (não são linhas do painel). */
const DO_TRABALHO = ["Tipo de trabalho", "Modelo", "Idioma do trabalho", "Versão sem identificação"];

/**
 * Todas as coisas que a busca procura, cada uma com o caminho que mostra ("Títulos › Nível 2 › Posição"): as linhas comuns, o
 * resto de cada assunto (mesmo fechado), todas as Escolhas do autor e as linhas de cada folha da Abertura ("Abertura › Capa ›
 * Peças do topo"). Cada linha tem um lugar só: as da folha que as mais usadas já trazem ficam nas mais usadas.
 */
export function entradasDaBusca(
  lido: Record<AssuntoComLinhas, GrupoLido[]>,
  escolhas: readonly EscolhaDoAutor[],
  temForaDaNorma: boolean,
  doResto?: ConteudoDoResto,
): ResultadoDaBusca[] {
  const saida: ResultadoDaBusca[] = [];
  for (const nome of DO_TRABALHO) saida.push({ tipo: "assunto", assunto: "trabalho", caminho: ["Trabalho", nome] });
  const daLinha = (assunto: AssuntoComLinhas | FolhaDaLista, grupo: GrupoLido) => {
    const nomeAssunto = nomeDoAssunto(assunto);
    // Numa folha, o nome dela já é o do assunto; uma parte dela (as palavras-chave do resumo) acrescenta o seu.
    const antes = ehFolha(assunto) ? ["Abertura", nomeAssunto, ...(grupo.de ? [grupo.titulo ?? ""] : [])] : [nomeAssunto, ...(grupo.titulo ? [grupo.titulo] : [])];
    for (const t of linhasNaTela(grupo.linhas)) saida.push({ tipo: "linha", assunto, caminho: [...antes, t.rotulo], grupo, linha: t.linha });
  };
  const escolhasOrdenadas = [...escolhasComuns(escolhas), ...escolhasDeReferencias(escolhas), ...escolhasDoResto(escolhas)];
  for (const assunto of ASSUNTOS_COM_LINHAS) {
    const doAssunto = nomeDoAssunto(assunto);
    // Cada escolha vai para o assunto dela: a citação no texto fica em Citações, e a lista de referências, em Referências.
    for (const e of escolhasOrdenadas) if (assuntoDaEscolha(e) === assunto) saida.push({ tipo: "escolha", assunto, caminho: [doAssunto, e.nome], escolha: e });
    for (const grupo of lido[assunto]) daLinha(assunto, grupo);
    // A Abertura: o resto fica nas folhas (abaixo), para cada linha aparecer uma vez só.
    // O apêndice, o anexo, o glossário e o índice não são folhas: o lugar deles é o resto mesmo (R27s).
    for (const grupo of doResto?.resto[assunto] ?? []) if (assunto !== "abertura" || grupo.secao.elemento.startsWith("depois.")) daLinha(assunto, grupo);
  }
  for (const folha of doResto?.folhas ?? []) {
    for (const grupo of folha.grupos) daLinha(folha.id, { ...grupo, linhas: grupo.linhas.filter((l) => !ehComum(grupo.secao.elemento, l.propriedade)) });
  }
  if (temForaDaNorma) saida.push({ tipo: "assunto", assunto: "fora-da-norma", caminho: ["O que mudou"] });
  saida.push({ tipo: "assunto", assunto: "dados", caminho: ["Dados do trabalho"] });
  // Quem procura "seções" quer os títulos delas.
  saida.push({ tipo: "assunto", assunto: "titulos", caminho: ["Títulos"], palavras: "seção seções" });
  return saida;
}

/** Uma peça das folhas da Abertura (a logo, a banca), e o bloco em que ela está. */
export interface PecaDoTrabalho {
  elemento: string;
  nome: string;
  bloco: number;
}

/**
 * As linhas das peças que o trabalho tem, para a busca (R27s). A página delas é a da própria peça, na Abertura: na janela, só
 * a busca as mostra. A mesma peça em duas folhas (o autor na capa e na folha de rosto) tem as mesmas linhas, e entra uma vez.
 */
export function entradasDasPecas(base: ModeloResolvido, modelo: ModeloResolvido, pecas: readonly PecaDoTrabalho[]): ResultadoDaBusca[] {
  const umaVez = pecas.filter((p, i) => pecas.findIndex((x) => x.elemento === p.elemento) === i);
  return umaVez.flatMap(({ elemento, nome, bloco }) =>
    lerElemento(base, modelo, elemento, nome, "tudo").flatMap((grupo) =>
      linhasNaTela(grupo.linhas).map((t): ResultadoDaBusca => ({ tipo: "linha", assunto: "abertura", caminho: ["Abertura", nome, t.rotulo], grupo, linha: t.linha, naAbertura: bloco })),
    ),
  );
}

/** O que se escolhe em cada tabela, nas "Propriedades da tabela", e não aqui: a busca leva à primeira do texto. */
export const entradasDaTabela = (primeira: number): ResultadoDaBusca[] => (primeira < 0 ? [] : [{ tipo: "assunto", assunto: "ilustracoes", caminho: ["Propriedades da tabela", "Linhas do cabeçalho"], noTexto: primeira }]);

/** Uma palavra curta (“2”) só vale no caminho: no valor, “2” acharia “12 pt” em toda parte. */
const PALAVRA_MINIMA_NO_VALOR = 3;

/** As entradas que têm todas as palavras da busca (no caminho, ou, nas de 3 letras ou mais, no valor que a linha tem hoje). */
export function buscar(consulta: string, entradas: readonly ResultadoDaBusca[]): ResultadoDaBusca[] {
  const palavras = paraBuscar(consulta).split(" ").filter(Boolean);
  if (palavras.length === 0) return [];
  return entradas.filter((e) => {
    const caminho = paraBuscar([...e.caminho, (e.tipo === "assunto" && e.palavras) || ""].join(" "));
    const valor = paraBuscar(e.tipo === "linha" ? e.linha.valor : e.tipo === "escolha" ? e.escolha.atual : "");
    return palavras.every((p) => caminho.includes(p) || (p.length >= PALAVRA_MINIMA_NO_VALOR && valor.includes(p)));
  });
}

/** "Títulos › Nível 2": o caminho que fica acima da linha (o nome da linha já está nela). */
export const caminhoAteOGrupo = (r: ResultadoDaBusca) => (r.tipo === "assunto" ? r.caminho : r.caminho.slice(0, -1)).join(" › ");
