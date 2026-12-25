// O painel completo (etapa 3e), em funções puras: o que cada linha desenha e o
// que ela escreve. A tela (PainelCompleto.tsx) só desenha. O painel não decide
// nada de norma: lê painelDoElemento e escreve com mudarSoEste, mudarTodos e
// tirarExcecao (modelos/excecoes.ts), pelas mesmas funções da janelinha.

import { ALINHAMENTOS_DO_TRABALHO_TODO } from "../modelos/alcance";
import type { Excecoes } from "../documento/modelo";
import { mudarSoEste, tirarExcecao } from "../modelos/excecoes";
import { valorEfetivo } from "../modelos/herdar";
import { ABAS, type Aba, type ControleDaLinha, type LinhaDoPainel, type Painel, type SecaoDoPainel } from "../modelos/painel";
import type { ModeloResolvido } from "../modelos/tipos";
import { NA_MARGEM, SEM_LIMITE, SOB_O_TEXTO_DA_ALINEA } from "../modelos/valores";
import { alternarDestaque, FONTES_DO_TRABALHO, type Escrita, type ParteDoDestaque } from "./janelinha";
import type { MudarTodos } from "./Ajustes";

export type ModoDoPainel = "todos" | "este";

/** O que a linha escreve quando a pessoa escolhe `texto`: o atalho em par ("fonte e tamanho") quando a norma escolhe em par. */
export function escritaDaLinha(l: LinhaDoPainel, texto: string): Escrita {
  return [[l.atalho ?? l.propriedade, texto]];
}

/** "1,25" vira "1,25 cm" (a unidade vem do tipo da linha); "2" vira "2 linhas". O resto fica como a pessoa escreveu. */
export function completarValor(l: LinhaDoPainel, escrito: string): string {
  const t = escrito.trim();
  if (!/^\d+(?:[.,]\d+)?$/.test(t)) return t;
  // O espaço (4a-1) aceita linhas, meia linha e pontos: o número sozinho vale como linhas. O controle dele
  // muda com o valor que vale (6 pt é uma medida; 1 linha, uma quantidade), mas a regra é a mesma.
  if (familiaDaLista(l) === "espaço") return `${t} ${Number(t.replace(",", ".")) < 2 ? "linha" : "linhas"}`;
  if (l.controle === "medida") {
    const unidade = /uma medida em (cm|pt)/.exec(l.tipo)?.[1];
    return unidade ? `${t} ${unidade}` : t;
  }
  if (l.controle === "quantidade") {
    const plural = /^um número de ([^,]+)/.exec(l.tipo)?.[1];
    if (!plural) return t;
    return `${t} ${Number(t.replace(",", ".")) === 1 ? singular(plural) : plural}`;
  }
  return t;
}

/** Os valores que a lista de uma linha de medida ou de espaço traz (4b-5, decisão 18); o resto é do "Personalizar…". */
export type FamiliaDaLista = "espaço" | "recuo" | "tamanho" | "distância" | "quantidade";

export const VALORES_COMUNS: Record<FamiliaDaLista, readonly string[]> = {
  espaço: ["nenhum", "meia linha", "1 linha", "1,5 linha", "2 linhas", "3 linhas", "6 pt", "12 pt"],
  recuo: ["nenhum", "0,63 cm", "1,25 cm", "1,27 cm", "2 cm", "4 cm"],
  tamanho: ["9 pt", "10 pt", "10,5 pt", "11 pt", "12 pt", "14 pt"],
  // As margens e as outras distâncias em cm, como a lista de margens do Word.
  distância: ["1 cm", "1,5 cm", "2 cm", "2,5 cm", "3 cm", "4 cm"],
  // A quantidade ("3 níveis") não tem lista fixa: valoresComuns monta de 1 a 5 com a palavra do tipo.
  quantidade: [],
};

/** A que família de valores comuns a linha pertence, se pertence a alguma: pelo tipo que o modelo aceita. */
export function familiaDaLista(l: Pick<LinhaDoPainel, "controle" | "tipo" | "propriedade">): FamiliaDaLista | null {
  // O espaço troca de controle com o valor (linhas são uma quantidade; pontos, uma medida): a família é a mesma.
  if ((l.controle === "quantidade" || l.controle === "medida") && l.tipo.includes("meia linha")) return "espaço";
  // Os níveis do sumário chegam do modelo só como "um número de níveis" (R19b): sem o "como “3 níveis”".
  if (l.controle === "quantidade" && /^um número de ([^,]+, como “|níveis$)/.test(l.tipo)) return "quantidade";
  if (l.controle !== "medida") return null;
  if (l.propriedade.startsWith("recuo") && l.tipo.startsWith("uma medida em cm")) return "recuo";
  if (l.propriedade === "tamanho" && l.tipo.startsWith("uma medida em pt")) return "tamanho";
  if (l.tipo.startsWith("uma medida em cm")) return "distância";
  return null;
}

/** A lista da linha: os valores comuns da família, mais "como no texto", "como no estilo" e "sob o texto da alínea" (3n-2c) quando o tipo aceita. */
export function valoresComuns(l: Pick<LinhaDoPainel, "controle" | "tipo" | "propriedade">): readonly string[] | null {
  const familia = familiaDaLista(l);
  if (!familia) return null;
  if (familia === "quantidade") {
    const plural = /^um número de ([^,]+)/.exec(l.tipo)![1];
    const sem = l.tipo.includes(`“${SEM_LIMITE}”`) ? [SEM_LIMITE] : [];
    return [1, 2, 3, 4, 5].map((n) => `${n} ${n === 1 ? singular(plural) : plural}`).concat(sem);
  }
  // R6k-4: o tamanho (fora do Texto) também segue o texto.
  const extras = familia === "recuo" || familia === "distância" || familia === "tamanho" ? ["como no texto", "como no estilo", SOB_O_TEXTO_DA_ALINEA, NA_MARGEM].filter((e) => l.tipo.includes(`“${e}”`)) : [];
  return [...VALORES_COMUNS[familia], ...extras];
}

/** "linhas" → "linha", "linhas em branco" → "linha em branco", "níveis" → "nível". */
function singular(plural: string): string {
  const [primeira, ...resto] = plural.split(" ");
  const um = primeira.endsWith("eis") ? primeira.slice(0, -3) + "el" : primeira.replace(/s$/, "");
  return [um, ...resto].join(" ");
}

/** As opções que a lista da linha oferece: as da norma em par, as fontes do Apud, ou as da propriedade. */
export function opcoesDaLinha(l: LinhaDoPainel): readonly string[] {
  if (l.atalho && l.situacao.tipo === "escolha") return l.situacao.opcoes;
  if (l.propriedade === "fonte" && l.todosEm === "texto") return FONTES_DO_TRABALHO;
  // R6k-4: o alinhamento do trabalho todo só tem "À esquerda" e "Justificado" (o centralizado e o à direita do Texto não
  // chegam ao PDF). O trabalho que já tem outro valor continua a mostrá-lo.
  if (l.propriedade === "alinhamento" && l.todosEm === "texto") {
    const doTodo: readonly string[] = ALINHAMENTOS_DO_TRABALHO_TODO;
    const agora = l.valor.trim().toLocaleLowerCase("pt-BR");
    const fora = (l.opcoes ?? []).find((o) => o.toLocaleLowerCase("pt-BR") === agora && !doTodo.includes(agora));
    return (l.opcoes ?? doTodo).filter((o) => doTodo.includes(o.toLocaleLowerCase("pt-BR")) || o === fora);
  }
  return l.opcoes ?? [];
}

/** A linha como a tela mostra: na APA, a fonte e o tamanho são uma linha só ("Calibri 11 pt"). */
export interface LinhaNaTela {
  linha: LinhaDoPainel;
  rotulo: string;
  controle: ControleDaLinha;
}

export function linhasNaTela(linhas: readonly LinhaDoPainel[]): LinhaNaTela[] {
  const juntas = new Set(linhas.filter((l) => l.atalho && l.propriedade === "fonte").map((l) => l.todosEm));
  const resultado: LinhaNaTela[] = [];
  for (const l of linhas) {
    // O tamanho já vem junto da fonte.
    if (l.atalho && l.propriedade === "tamanho" && juntas.has(l.todosEm)) continue;
    if (l.atalho && l.propriedade === "fonte") resultado.push({ linha: l, rotulo: "Fonte e tamanho", controle: "opções" });
    else if (l.propriedade === "fonte" && l.todosEm === "texto") resultado.push({ linha: l, rotulo: l.rotulo, controle: "opções" });
    else resultado.push({ linha: l, rotulo: l.rotulo, controle: l.controle });
  }
  return resultado;
}

/** Com a norma em par, o valor que vale é a fonte e o tamanho juntos. */
export function valorNaTela(linhas: readonly LinhaDoPainel[], l: LinhaDoPainel): string {
  if (!(l.atalho && l.propriedade === "fonte")) return l.valor;
  const tamanho = linhas.find((x) => x.atalho === l.atalho && x.propriedade === "tamanho" && x.todosEm === l.todosEm);
  return tamanho ? `${l.valor} ${tamanho.valor}` : l.valor;
}

/** Em "só este", a linha não aceita a mudança (a propriedade não tem "só este", ou vale para o trabalho todo). */
export function linhaSoParaLer(l: LinhaDoPainel, modo: ModoDoPainel): boolean {
  return modo === "este" && !l.aceitaSoEste && !l.doTrabalho;
}

/** A linha vale para o trabalho todo, qualquer que seja o modo (a fonte e o tamanho do Texto). */
export function escreveEmTodos(l: LinhaDoPainel, modo: ModoDoPainel): boolean {
  return modo === "todos" || !!l.doTrabalho;
}

/** "Voltar ao modelo" aparece quando há o que tirar: a exceção do bloco, ou a escolha do trabalho. */
export function podeVoltarAoDoModelo(l: LinhaDoPainel, modo: ModoDoPainel): boolean {
  if (l.doTrabalho) return l.origem === "este trabalho";
  return modo === "este" ? l.temExcecao : l.origem === "este trabalho";
}

/** O texto que o modelo (sem as escolhas do trabalho) dá à linha: para "Voltar ao modelo" em "todos os iguais". */
export function valorDoModeloNaLinha(base: ModeloResolvido, l: LinhaDoPainel): string | undefined {
  if (l.atalho) return base.atalhos.get(l.todosEm)?.get(l.atalho)?.texto;
  return valorEfetivo(base, l.todosEm, l.propriedade)?.texto;
}

/** Os quatro destaques como chaves: nos títulos, as maiúsculas são uma propriedade à parte ("Maiúsculas sozinho"), então ficam de fora. */
export function partesDoDestaqueNaLinha(l: LinhaDoPainel): ParteDoDestaque[] {
  const doTitulo = l.todosEm.startsWith("titulos");
  return doTitulo ? ["negrito", "itálico", "sublinhado"] : ["maiúsculas", "negrito", "itálico", "sublinhado"];
}

export function destaqueLigado(valor: string, parte: ParteDoDestaque): boolean {
  return valor
    .toLocaleLowerCase("pt-BR")
    .split(/\s*,\s*|\s+e\s+/)
    .includes(parte);
}

/** O destaque como texto depois de ligar ou desligar uma parte. */
export function destaqueDepoisDe(valor: string, parte: ParteDoDestaque): string {
  return alternarDestaque(valor, parte, !destaqueLigado(valor, parte));
}

// ---------------------------------------------------------------------------
// Escrever "só este" num alvo qualquer (um bloco do texto, uma nota)

export type ResultadoDoPainel = { ok: true; excecoes: Excecoes | undefined; avisos: string[] } | { ok: false; erro: string };

/** Aplica a escrita às exceções do alvo, uma propriedade por vez (a mesma conta da janelinha). */
export function escreverSoEsteNoAlvo(modelo: ModeloResolvido, alvo: { elemento: string; excecoes?: Excecoes }, escrita: Escrita): ResultadoDoPainel {
  let excecoes = alvo.excecoes;
  const avisos: string[] = [];
  for (const [propriedade, escrito] of escrita) {
    const r = mudarSoEste(modelo, alvo.elemento, excecoes, propriedade, escrito);
    if (!r.ok) return r;
    excecoes = r.resultado;
    if (r.aviso) avisos.push(r.aviso);
  }
  return { ok: true, excecoes, avisos };
}

/** O alvo em que a linha escreve: o elemento, as exceções de agora e quem as grava (o bloco do texto, uma peça da Abertura). */
export interface AlvoQueEscreve {
  elemento: string;
  excecoes?: Excecoes;
  escreverExcecoes: (excecoes: Excecoes | undefined) => void;
}

/** O que a tela mostra depois de escrever: o erro (o modelo recusou) ou os avisos. */
export type DepoisDeEscrever = { erro: string | null; avisos: string[] };

/**
 * Escreve uma linha (R6k): em "todos os iguais" (ou numa linha do trabalho todo) nas escolhas do trabalho; em "só este",
 * nas exceções do alvo. A mesma conta para o painel do Editor de modelo e para a página do bloco nas Configurações.
 */
export function escreverNaLinha(l: LinhaDoPainel, modo: ModoDoPainel, escrita: Escrita, alvo: AlvoQueEscreve, modelo: ModeloResolvido, aoMudarTodos: MudarTodos): DepoisDeEscrever {
  if (escreveEmTodos(l, modo)) {
    const r = aoMudarTodos(l.todosEm, escrita);
    return r.ok ? { erro: null, avisos: r.avisos } : { erro: r.erro, avisos: [] };
  }
  const r = escreverSoEsteNoAlvo(modelo, alvo, escrita);
  if (!r.ok) return { erro: r.erro, avisos: [] };
  alvo.escreverExcecoes(r.excecoes);
  return { erro: null, avisos: r.avisos };
}

/** "Voltar ao modelo" de uma linha: o valor do modelo nas escolhas do trabalho, ou sem a exceção do alvo. */
export function voltarNaLinha(l: LinhaDoPainel, modo: ModoDoPainel, base: ModeloResolvido, alvo: AlvoQueEscreve, aoMudarTodos: MudarTodos): DepoisDeEscrever {
  if (escreveEmTodos(l, modo)) {
    const texto = valorDoModeloNaLinha(base, l);
    if (texto === undefined) return { erro: null, avisos: [] };
    const r = aoMudarTodos(l.todosEm, escritaDaLinha(l, texto));
    return { erro: r.ok ? null : r.erro, avisos: [] };
  }
  alvo.escreverExcecoes(voltarSoEsteNoAlvo(alvo, l.propriedade));
  return { erro: null, avisos: [] };
}

/** "Voltar ao modelo" no "só este": tira a exceção de uma propriedade. */
export function voltarSoEsteNoAlvo(alvo: { excecoes?: Excecoes }, propriedade: string): Excecoes | undefined {
  return tirarExcecao(alvo.excecoes, propriedade);
}

// ---------------------------------------------------------------------------
// Os cartões (R8h: a mesma conta na página do bloco das Configurações e na coluna do Editor de modelo)

const ROTULO_DA_ABA: Record<Aba, string> = { aparência: "Aparência", montagem: "Montagem", opções: "Opções" };

/** Um cartão de linhas: o nome do grupo (Aparência, Montagem, Opções) e as linhas. */
export interface CartaoDoPainel {
  chave: string;
  titulo?: string;
  /** A seção de onde vêm as linhas (o elemento e as partes dele). */
  secao: SecaoDoPainel;
  linhas: LinhaDoPainel[];
  /** O primeiro cartão da seção (o Editor de modelo põe a explicação da seção antes dele). */
  primeiroDaSecao: boolean;
}

/**
 * Os cartões do painel de um elemento: um por aba de cada seção, as partes do elemento (a identificação da figura) com o
 * nome delas. Com `semTitulo` (uma parte das regras de citação no Editor de modelo, onde o nome da parte já está no alto), um
 * cartão por seção, sem título.
 */
export function cartoesDoPainel(painel: Painel, semTitulo = false): CartaoDoPainel[] {
  if (semTitulo) {
    return painel.secoes.map((secao) => ({ chave: secao.elemento, secao, linhas: ABAS.flatMap((a) => secao.abas[a]), primeiroDaSecao: false })).filter((c) => c.linhas.length > 0);
  }
  return painel.secoes.flatMap((secao, i) => {
    const abas = ABAS.filter((a) => secao.abas[a].length > 0);
    return abas.map((a, k) => ({
      chave: `${secao.elemento}/${a}`,
      titulo: i === 0 ? ROTULO_DA_ABA[a] : abas.length > 1 ? `${secao.nome} · ${ROTULO_DA_ABA[a]}` : secao.nome,
      secao,
      linhas: secao.abas[a],
      primeiroDaSecao: k === 0,
    }));
  });
}

/** O valor de agora é o que a norma pede? (Sem a norma na linha, não há padrão.) */
export function ehOPadraoDaNorma(valor: string, daNorma: LinhaDoPainel["daNorma"]): boolean {
  return !!daNorma && valor.toLocaleLowerCase("pt-BR") === daNorma.texto.toLocaleLowerCase("pt-BR");
}

/**
 * "Diferente da norma" (M-38): o valor de agora não é o que a norma do trabalho pede, seja qual for o modelo dele (ABNT, APA,
 * Vancouver, o da pessoa): `daNorma` é o valor do modelo de base, sem as escolhas do trabalho nem a exceção do bloco.
 * Sem a norma na linha (o modelo não diz nada ali), não há o que comparar.
 */
export function diferenteDaNorma(l: LinhaDoPainel, valor: string): boolean {
  return !!l.daNorma && !ehOPadraoDaNorma(valor, l.daNorma);
}
