// "Faltam dados" (R6i, M-27): a etiqueta amarela da obra na gaveta Referências. Desde a R11b, uma conta só diz QUAIS
// dados faltam (`oQueFalta`), e todos a usam: a etiqueta, o filtro do "Ver", a linha da janela Exportar, o ponto e a linha
// "Faltam: …" do formulário e o "Ignorar os dados que faltam" do ⋯. Falta o dado que o modelo do trabalho usaria, que o
// tipo da obra pede, que está vazio e que a pessoa não mandou ignorar (`Referencia.ignorados`). O autor, o ano e os campos
// de texto acendem a etiqueta; os papéis e as datas do tipo só ganham o ponto no formulário.

import type { Bloco, ObraSemCitacao, Referencia } from "../documento/modelo";
import { contarBlocosDaObra, contarCitacoes, resumoDaReferencia } from "./lista";
import { camposDoTipo, DESCRICAO_DOS_TIPOS, papeisDoTipo, papelEhEssencial, referenciaParaFormulario, type AutorNoFormulario, type ChaveDoCampo, type Formulario } from "./formulario";
import { fazFalta, type ChaveMostrada } from "./previa-do-formulario";

export interface QuemSabeOQueOModeloMostra {
  camposMostrados(tipo: Referencia["tipo"], caso?: string): Promise<Set<ChaveMostrada>>;
}

/** Um dado que falta (ou que a pessoa mandou ignorar). */
export interface DadoQueFalta {
  /** A chave da marca de "ignorado": a do campo ("paginas"), "autor", "ano", "papel:tradutor" ou "data:dataDoJulgamento". */
  chave: string;
  /** O nome do dado como o formulário o mostra ("Revista", "Páginas", "Autores"). */
  rotulo: string;
  /** Acende a etiqueta "faltam dados"? (o autor, o ano e os campos de texto; não os papéis e as datas do tipo) */
  etiqueta: boolean;
  /** O campo de texto, quando é um (vai entre colchetes na referência pronta do formulário). */
  campo?: ChaveDoCampo;
}

export interface OQueFalta {
  /** O que falta, na ordem do formulário: o autor, os papéis, os campos de texto, o ano e as datas do tipo. */
  faltam: DadoQueFalta[];
  /** O que faltaria, mas a pessoa mandou ignorar, na mesma ordem. */
  ignorados: DadoQueFalta[];
}

/** O campo da obra já está escrito? */
const tem = (f: Formulario, chave: ChaveDoCampo) => f.texto[chave].trim() !== "";
/** Os campos da lei que são da publicação de onde ela veio (o Diário Oficial). */
const DA_PUBLICACAO_DA_LEI: ReadonlySet<ChaveDoCampo> = new Set<ChaveDoCampo>(["publicacao.titulo", "publicacao.subtitulo", "publicacao.cidade", "publicacao.volume", "publicacao.numero", "paginas"]);
/** Destes, os que podem faltar quando a lei veio mesmo de uma publicação. */
const PEDIDOS_DA_PUBLICACAO_DA_LEI: ReadonlySet<ChaveDoCampo> = new Set<ChaveDoCampo>(["publicacao.cidade", "publicacao.numero", "paginas"]);

/**
 * O campo está vazio, mas os outros dados DESTA obra o dispensam (R14f; `fazFalta` só olha o tipo):
 * - a lei: com endereço, nada de onde ela saiu falta; com o nome da publicação, só a cidade, o número e as páginas dela
 *   podem faltar; sem um nem outro, a cidade e quem publicou. A Constituição não tem ementa;
 * - o volume e o número: só faltam quando os dois estão vazios;
 * - a cidade da revista ou do jornal: não falta no que se lê na internet;
 * - o total de folhas da tese é complementar.
 */
function dispensado(f: Formulario, chave: ChaveDoCampo): boolean {
  if ((chave === "publicacao.volume" && tem(f, "publicacao.numero")) || (chave === "publicacao.numero" && tem(f, "publicacao.volume"))) return true;
  const naInternet = tem(f, "url") || tem(f, "doi");
  switch (f.tipo) {
    case "lei": {
      if (chave === "ementa") return /^\[?constituição(?!\p{L})/iu.test(f.texto.titulo.trim());
      const daPublicacao = DA_PUBLICACAO_DA_LEI.has(chave);
      if (!daPublicacao && chave !== "cidade" && chave !== "editora") return false;
      if (naInternet) return true;
      return tem(f, "publicacao.titulo") ? !PEDIDOS_DA_PUBLICACAO_DA_LEI.has(chave) : daPublicacao;
    }
    case "artigo":
    case "noticia":
      return chave === "publicacao.cidade" && naInternet;
    case "tese":
      return chave === "folhas";
    default:
      return false;
  }
}

const nomeVazio = (a: AutorNoFormulario) => (a.tipo === "pessoa" ? !a.sobrenome.trim() : !a.nome.trim());

/**
 * O que falta na obra, com o que o modelo mostra (`mostrados`, de `camposMostrados`). Um campo de texto falta quando não é
 * raro, o modelo o mostra, ele faz falta no tipo (`fazFalta`) e está vazio; as páginas não faltam no artigo com o número
 * eletrônico (o "Número do artigo (sem páginas)", R11b), e os outros dados da obra podem dispensá-lo (`dispensado`, R14f). O
 * autor não falta onde o rótulo diz "se houver". Um papel falta quando está aberto (ou é essencial no tipo), vazio e
 * o modelo o mostra; uma data do tipo, quando está vazia e o modelo a mostra.
 */
export function oQueFalta(f: Formulario, mostrados: ReadonlySet<ChaveMostrada>): OQueFalta {
  const todos: DadoQueFalta[] = [];
  const descricao = DESCRICAO_DOS_TIPOS[f.tipo];
  if (f.autores.every(nomeVazio) && !descricao.rotuloDosAutores.includes("se houver")) todos.push({ chave: "autor", rotulo: descricao.rotuloDosAutores, etiqueta: true });
  for (const p of papeisDoTipo(f.tipo, f.subtipo)) {
    const chave = `papel:${p.papel}` as const;
    const linhas = f.papeis[p.papel] ?? (papelEhEssencial(p, f.subtipo) ? [] : undefined);
    if (linhas && linhas.every(nomeVazio) && mostrados.has(chave)) todos.push({ chave, rotulo: p.legenda, etiqueta: false });
  }
  for (const c of camposDoTipo(f.tipo, f.subtipo)) {
    if (c.raro || !mostrados.has(c.chave) || !fazFalta(f.tipo, c.chave) || f.texto[c.chave].trim()) continue;
    if (dispensado(f, c.chave)) continue;
    if (c.chave === "paginas" && f.texto.numeroEletronico.trim()) continue;
    todos.push({ chave: c.chave, rotulo: c.rotulo, etiqueta: true, campo: c.chave });
  }
  if (!f.data.ano.trim() && !f.dataIncerta.trim()) todos.push({ chave: "ano", rotulo: "Ano", etiqueta: true });
  for (const extra of descricao.datasExtras ?? []) {
    const chave = `data:${extra.campo}` as const;
    if (!f[extra.campo].ano.trim() && mostrados.has(chave)) todos.push({ chave, rotulo: extra.legenda, etiqueta: false });
  }
  const marcas = new Set(f.ignorados ?? []);
  return { faltam: todos.filter((d) => !marcas.has(d.chave)), ignorados: todos.filter((d) => marcas.has(d.chave)) };
}

/** O que falta na obra, no modelo do trabalho (`estilo`). */
export async function oQueFaltaNaObra(r: Referencia, estilo: QuemSabeOQueOModeloMostra): Promise<OQueFalta> {
  const f = referenciaParaFormulario(r);
  return oQueFalta(f, await estilo.camposMostrados(f.tipo, f.subtipo || undefined));
}

/** A obra tem a etiqueta "faltam dados"? (algum dado que acende a etiqueta falta, e a pessoa não o ignorou) */
export async function faltamDadosDaObra(r: Referencia, estilo: QuemSabeOQueOModeloMostra): Promise<boolean> {
  return (await oQueFaltaNaObra(r, estilo)).faltam.some((d) => d.etiqueta);
}

/**
 * "Ignorar os dados que faltam" (R11b): a obra com a marca de "ignorado" em tudo o que falta agora, inclusive os papéis e
 * as datas (o mesmo que o "Ignorar" do formulário). Sem nada que falte, a obra volta igual.
 */
export function comOQueFaltaIgnorado(r: Referencia, faltam: readonly DadoQueFalta[]): Referencia {
  if (faltam.length === 0) return r;
  const ignorados = [...new Set([...(r.ignorados ?? []), ...faltam.map((d) => d.chave)])].sort();
  return { ...r, ignorados };
}

/** O "Desfazer" do aviso (R11b): tira da obra as marcas de `chaves` (sem marca nenhuma, a lista sai). */
export function semAsMarcas(r: Referencia, chaves: readonly string[]): Referencia {
  const tirar = new Set(chaves);
  const { ignorados, ...resto } = r;
  const ficam = (ignorados ?? []).filter((k) => !tirar.has(k));
  return ficam.length ? { ...resto, ignorados: ficam } : resto;
}

/** O aviso do "Ignorar os dados que faltam" do ⋯ (R11b): "Páginas: ignorado em Silva (2019)." */
export function fraseDoIgnorado(r: Referencia, dados: readonly Pick<DadoQueFalta, "rotulo">[]): string {
  const lista = listaDosDados(dados);
  const resumo = resumoDaReferencia(r);
  const obra = r.autores.length ? `${resumo.autores} (${resumo.ano})` : `“${resumo.titulo}”`;
  return `${lista.charAt(0).toLocaleUpperCase("pt-BR")}${lista.slice(1)}: ${dados.length === 1 ? "ignorado" : "ignorados"} em ${obra}.`;
}

/** "Faltam: revista e páginas" fica "revista e páginas"; o rótulo em minúsculas, como na linha do formulário. */
export function listaDosDados(dados: readonly Pick<DadoQueFalta, "rotulo">[]): string {
  const nomes = dados.map((d) => d.rotulo.toLocaleLowerCase("pt-BR"));
  return nomes.length <= 1 ? (nomes[0] ?? "") : `${nomes.slice(0, -1).join(", ")} e ${nomes[nomes.length - 1]}`;
}

/** Como cada dado se diz depois de "sem": "sem o ano", "sem a cidade". Os que dizem o mesmo contam juntos. */
const SEM_O_QUE: Readonly<Record<string, string>> = {
  autor: "o autor",
  ano: "o ano",
  titulo: "o título",
  cidade: "a cidade",
  "publicacao.cidade": "a cidade",
  "evento.cidade": "a cidade do evento",
  editora: "a editora ou a instituição",
  "publicacao.titulo": "o nome da publicação",
  paginas: "as páginas",
  "publicacao.volume": "o volume e o número",
  "publicacao.numero": "o volume e o número",
  url: "o endereço",
  ementa: "a ementa",
  tipoDoTrabalho: "o tipo do trabalho",
  grau: "o grau",
  "evento.nome": "o nome do evento",
  "evento.numero": "o número do evento",
  "evento.ano": "o ano do evento",
  relator: "o relator",
  versao: "a versão",
};

/** Um dado e em quantas obras ele falta. */
export interface FaltaEmQuantas {
  /** "o ano", "a cidade"; sem um nome nosso, o do formulário entre aspas. */
  nome: string;
  quantas: number;
}

/** O que falta nas obras que saem (a janela Exportar; R8f, linha 55, e R27o-6, item 52). */
export interface ResumoDoQueFalta {
  /** Quantas obras têm a etiqueta "faltam dados": as que o "Ver" mostra. */
  obras: number;
  /** O que a norma pede nas obras daquele tipo, do que mais falta ao que menos falta; o autor e o ano vêm antes. */
  pedidos: FaltaEmQuantas[];
  /** O que só completa a referência: os outros nomes e as outras datas da obra. */
  recomendados: FaltaEmQuantas[];
}

/** Junta o que falta em todas as obras, separando o que a norma pede (o que acende a etiqueta) do que só completa. */
export async function resumirOQueFalta(obras: readonly Referencia[], estilo: QuemSabeOQueOModeloMostra): Promise<ResumoDoQueFalta> {
  const porObra = await Promise.all(obras.map((o) => oQueFaltaNaObra(o, estilo).then((r) => r.faltam, () => [] as DadoQueFalta[])));
  const contar = (etiqueta: boolean): FaltaEmQuantas[] => {
    const contas = new Map<string, number>();
    for (const faltam of porObra) for (const nome of new Set(faltam.filter((d) => d.etiqueta === etiqueta).map((d) => SEM_O_QUE[d.chave] ?? `“${d.rotulo}”`))) contas.set(nome, (contas.get(nome) ?? 0) + 1);
    const antes = (nome: string) => (nome === SEM_O_QUE.autor ? 0 : nome === SEM_O_QUE.ano ? 1 : 2);
    return [...contas].map(([nome, quantas]) => ({ nome, quantas })).sort((a, b) => antes(a.nome) - antes(b.nome) || b.quantas - a.quantas);
  };
  return { obras: porObra.filter((f) => f.some((d) => d.etiqueta)).length, pedidos: contar(true), recomendados: contar(false) };
}

/** Quantos dados a frase diz por extenso. */
const DADOS_POR_EXTENSO = 3;
/** "3 obras sem o ano, 18 sem a cidade". */
export function fraseDoQueFalta(faltas: readonly FaltaEmQuantas[]): string {
  const ditas = faltas.slice(0, DADOS_POR_EXTENSO).map(({ nome, quantas }, i) => `${quantas}${i ? "" : quantas === 1 ? " obra" : " obras"} sem ${nome}`);
  const resto = faltas.length - ditas.length;
  return `${ditas.join(", ")}${resto > 0 ? ` e mais ${resto === 1 ? "um dado" : `${resto} dados`}` : ""}`;
}

/**
 * A obra sai no que se exporta (R9b, W19)? Sai a citada (no texto, nas notas, nas figuras), a de um bloco "Referência da
 * obra" e a marcada "nas referências" ou "consultada". A "ainda não citada" (sem citação, sem bloco e sem marca) não sai
 * em lugar nenhum: os dados que faltam nela não aparecem no PDF nem no Word.
 */
export const obraSai = (id: string, citacoes: ReadonlyMap<string, number>, nosBlocos: ReadonlyMap<string, number>, marcas: Readonly<Record<string, ObraSemCitacao | undefined>>): boolean =>
  (citacoes.get(id) ?? 0) > 0 || (nosBlocos.get(id) ?? 0) > 0 || !!marcas[id];

/** As obras do trabalho que saem no que se exporta (W19): a conta e o "Ver" da linha "N obras com dados faltando" olham só estas. */
export function obrasQueSaem(obras: readonly Referencia[], blocos: Bloco[], marcas: Readonly<Record<string, ObraSemCitacao | undefined>> = {}): Referencia[] {
  const citacoes = contarCitacoes(blocos);
  const nosBlocos = contarBlocosDaObra(blocos);
  return obras.filter((o) => obraSai(o.id, citacoes, nosBlocos, marcas));
}
