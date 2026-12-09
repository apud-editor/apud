// A janela "Configurações do trabalho" (17d-1, decisão 37, ideia 9), em funções puras: os assuntos da lista, as linhas
// que cada um mostra primeiro ("as mais usadas"), o ponto de "algo diferente do modelo" e a busca. A tela
// (Configuracoes.tsx) só desenha. As linhas são as do painel: lidas por `painelDoElemento`, como o painel completo.
//
// O critério das "mais usadas" é o da seção 5.4 da revisão de usabilidade (documentos/consulta/v2-revisao-de-usabilidade.md):
// o que as faculdades e os professores mais pedem diferente da norma pura, e o que a pessoa vem conferir mesmo quando a
// norma fixa. Uma linha que o modelo do trabalho não usa não aparece (a página de título só existe em alguns modelos).

import type { EscolhaDoAutor } from "../referencias/escolhas";
import { linhasNaTela } from "../editor/painel-controles";
import { ABAS, painelDoElemento, type LinhaDoPainel, type SecaoDoPainel } from "../modelos/painel";
import type { ModeloResolvido } from "../modelos/tipos";

export type AssuntoDasConfiguracoes =
  | "trabalho"
  | "mais-usadas"
  | "pagina-e-texto"
  | "titulos"
  | "abertura"
  | "citacoes"
  | "ilustracoes"
  | "notas"
  | "referencias"
  | "fora-da-norma"
  | "dados";

export interface Assunto {
  id: AssuntoDasConfiguracoes;
  nome: string;
  /** Embaixo da lista, separado dos outros: o que fica fora da norma e os dados do trabalho. */
  embaixo?: true;
}

/** A lista da esquerda, na ordem da tela. */
export const ASSUNTOS: readonly Assunto[] = [
  { id: "trabalho", nome: "Trabalho" },
  { id: "mais-usadas", nome: "Mais usadas" },
  { id: "pagina-e-texto", nome: "Página e texto" },
  { id: "titulos", nome: "Títulos" },
  { id: "abertura", nome: "Abertura" },
  { id: "citacoes", nome: "Citações" },
  { id: "ilustracoes", nome: "Ilustrações" },
  { id: "notas", nome: "Notas" },
  { id: "referencias", nome: "Referências" },
  { id: "fora-da-norma", nome: "Fora da norma", embaixo: true },
  { id: "dados", nome: "Dados do trabalho", embaixo: true },
];

export const nomeDoAssunto = (id: AssuntoDasConfiguracoes) => ASSUNTOS.find((a) => a.id === id)!.nome;

/** Os assuntos que têm linhas do painel (os outros têm um conteúdo só deles). */
export type AssuntoComLinhas = "pagina-e-texto" | "titulos" | "abertura" | "citacoes" | "ilustracoes" | "notas" | "referencias";
export const ASSUNTOS_COM_LINHAS: readonly AssuntoComLinhas[] = ["pagina-e-texto", "titulos", "abertura", "citacoes", "ilustracoes", "notas", "referencias"];

/** Uma parte do assunto: as linhas de um elemento do painel, com um título pequeno quando o assunto tem mais de uma. */
interface GrupoComum {
  elemento: string;
  titulo?: string;
  linhas: readonly string[];
  /** O grupo só aparece quando o trabalho usa esta folha (a página de título não é da ABNT). */
  soSeUsa?: "paginaDeTitulo";
}

const DOS_NIVEIS = ["destaque", "posição", "tamanho", "página nova"] as const;

/** As linhas comuns de cada assunto (seção 5.4 da revisão), na ordem em que aparecem. */
export const LINHAS_COMUNS: Record<AssuntoComLinhas, readonly GrupoComum[]> = {
  "pagina-e-texto": [
    { elemento: "texto", titulo: "Texto", linhas: ["fonte", "tamanho", "entrelinha", "alinhamento", "recuo da primeira linha"] },
    { elemento: "pagina", titulo: "Página", linhas: ["margem superior", "margem inferior", "margem esquerda", "margem direita", "papel", "impressão"] },
    { elemento: "pagina.numero", titulo: "Número da página", linhas: ["posição"] },
  ],
  titulos: [1, 2, 3, 4, 5].map((n) => ({ elemento: `titulos.nivel${n}`, titulo: `Nível ${n}`, linhas: DOS_NIVEIS })),
  abertura: [
    { elemento: "abertura.sumario", titulo: "Sumário", linhas: ["níveis"] },
    { elemento: "abertura.paginaDeTitulo", titulo: "Página de título", linhas: ["modo quando o trabalho é artigo"], soSeUsa: "paginaDeTitulo" },
  ],
  // A citação longa é uma citação: fica aqui, como na seção 5.4 (o índice da 5.5 a põe em "Página e tipografia").
  citacoes: [{ elemento: "citacaoLonga", titulo: "Citação longa", linhas: ["tamanho", "recuo à esquerda"] }],
  ilustracoes: [{ elemento: "ilustracoes.figura", linhas: ["numeração"] }],
  notas: [{ elemento: "nota", linhas: ["lugar das notas", "numeração das notas"] }],
  referencias: [{ elemento: "referencias", linhas: ["título", "listas"] }],
};

/**
 * As Escolhas do autor que ficam nas mais usadas: o "Como citar" e as de autores e de lista. As de expressão (grifo,
 * tradução, citação de citação, sigla, obras consultadas, autores com o mesmo sobrenome) ficam para "Mostrar todas".
 */
export const ESCOLHAS_COMUNS: readonly string[] = [
  "como citar",
  "citação, autor na chamada",
  "autores, quatro ou mais",
  "referências, destaque do título",
  "estilo, prenomes",
  "citação, primeira vez com três a cinco autores",
  "referências, cidade da editora",
];

export const escolhasComuns = (escolhas: readonly EscolhaDoAutor[]) => escolhas.filter((e) => ESCOLHAS_COMUNS.includes(e.chave));

/** As linhas de um grupo, já lidas do painel. */
export interface GrupoLido {
  /** Muda de um grupo para outro (para a chave do React). */
  chave: string;
  titulo?: string;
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

/** A linha foi escolhida neste trabalho (o selo "Deste trabalho"): é o que o ponto do assunto avisa. */
export const linhaMudou = (l: LinhaDoPainel) => l.origem === "este trabalho";
export const escolhaMudou = (e: EscolhaDoAutor) => e.atual !== e.padrao;

/** Os assuntos em que alguma linha está diferente do modelo (o "o que eu mexi?"). */
export function assuntosComMudanca(lido: Record<AssuntoComLinhas, GrupoLido[]>, escolhas: readonly EscolhaDoAutor[]): Set<AssuntoDasConfiguracoes> {
  const saida = new Set<AssuntoDasConfiguracoes>();
  for (const assunto of ASSUNTOS_COM_LINHAS) if (lido[assunto].some((g) => g.linhas.some(linhaMudou))) saida.add(assunto);
  if (escolhasComuns(escolhas).some(escolhaMudou)) saida.add("citacoes");
  return saida;
}

// ---------------------------------------------------------------------------
// A busca

/** O que a busca acha: uma linha do painel, uma Escolha do autor ou um assunto inteiro (os que só têm conteúdo próprio). */
export type ResultadoDaBusca =
  | { tipo: "linha"; assunto: AssuntoComLinhas; caminho: string[]; grupo: GrupoLido; linha: LinhaDoPainel }
  | { tipo: "escolha"; assunto: "citacoes"; caminho: string[]; escolha: EscolhaDoAutor }
  | { tipo: "assunto"; assunto: AssuntoDasConfiguracoes; caminho: string[] };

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

/** Todas as coisas que a busca procura, cada uma com o caminho que mostra ("Títulos › Nível 2 › Posição"). */
export function entradasDaBusca(lido: Record<AssuntoComLinhas, GrupoLido[]>, escolhas: readonly EscolhaDoAutor[], temForaDaNorma: boolean): ResultadoDaBusca[] {
  const saida: ResultadoDaBusca[] = [];
  for (const nome of DO_TRABALHO) saida.push({ tipo: "assunto", assunto: "trabalho", caminho: ["Trabalho", nome] });
  for (const assunto of ASSUNTOS_COM_LINHAS) {
    const doAssunto = nomeDoAssunto(assunto);
    if (assunto === "citacoes") for (const e of escolhasComuns(escolhas)) saida.push({ tipo: "escolha", assunto, caminho: [doAssunto, e.nome], escolha: e });
    for (const grupo of lido[assunto]) {
      for (const t of linhasNaTela(grupo.linhas)) {
        saida.push({ tipo: "linha", assunto, caminho: [doAssunto, ...(grupo.titulo ? [grupo.titulo] : []), t.rotulo], grupo, linha: t.linha });
      }
    }
  }
  if (temForaDaNorma) saida.push({ tipo: "assunto", assunto: "fora-da-norma", caminho: ["Fora da norma"] });
  saida.push({ tipo: "assunto", assunto: "dados", caminho: ["Dados do trabalho"] });
  return saida;
}

/** Uma palavra curta (“2”) só vale no caminho: no valor, “2” acharia “12 pt” em toda parte. */
const PALAVRA_MINIMA_NO_VALOR = 3;

/** As entradas que têm todas as palavras da busca (no caminho, ou, nas de 3 letras ou mais, no valor que a linha tem hoje). */
export function buscar(consulta: string, entradas: readonly ResultadoDaBusca[]): ResultadoDaBusca[] {
  const palavras = paraBuscar(consulta).split(" ").filter(Boolean);
  if (palavras.length === 0) return [];
  return entradas.filter((e) => {
    const caminho = paraBuscar(e.caminho.join(" "));
    const valor = paraBuscar(e.tipo === "linha" ? e.linha.valor : e.tipo === "escolha" ? e.escolha.atual : "");
    return palavras.every((p) => caminho.includes(p) || (p.length >= PALAVRA_MINIMA_NO_VALOR && valor.includes(p)));
  });
}

/** "Títulos › Nível 2": o caminho que fica acima da linha (o nome da linha já está nela). */
export const caminhoAteOGrupo = (r: ResultadoDaBusca) => (r.tipo === "assunto" ? r.caminho : r.caminho.slice(0, -1)).join(" › ");
