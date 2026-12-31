// O menu do tamanho, da entrelinha e do alinhamento (R6k-4), por dentro: em funções puras, testadas sem navegador. A
// tela (src/telas/moldura/CamposDaBarra.tsx) só desenha o que sai daqui e grava o resultado.
//
//   [Só este | Iguais | Trabalho todo]     o alcance (no Editor de modelo: Iguais · Modelo todo)
//   Muda 3 parágrafos                      a frase: o que vai mudar, contado nos blocos do texto
//   [10][11][12][13][14][Outro]            os valores (no alinhamento, as linhas com ícone)
//   ─────────────
//   Citação longa acompanha o texto  ◯     só em "Trabalho todo", no tamanho e na entrelinha
//   Igualar Título 1 e 2 blocos que você mudou
//
// Toda conta de o que muda é do motor (`src/modelos/alcance.ts`, R6k-3 e R6k-4): a frase, as barras azuis da margem e o
// PDF saem da mesma função (`oQueMuda`), e o teste `alcance-pdf.test.ts` confere bloco a bloco que o PDF muda onde ela
// diz. Nada aqui lê o nome do modelo, a não ser para escrevê-lo embaixo do valor que ele pede.
//
// Os índices dos blocos são os de `documento.blocos` (a Abertura na frente). A tela os acha no editor com
// `blocos-no-editor.ts`.

import type { Transaction } from "@tiptap/pm/state";
import { fimDaAbertura } from "../documento/lista";
import type { Bloco, Documento, Excecoes } from "../documento/modelo";
import { aplicarAjustes, destinoDaEscolha } from "../modelos/ajustes";
import {
  alinhamentoDoTrabalhoTodo,
  citacaoAcompanha,
  desligarCitacaoAcompanha,
  igualar,
  ligarCitacaoAcompanha,
  mudarOTrabalhoTodo,
  nomeNoMenu,
  NOME_DOS_BLOCOS_COM_SO_ESTE,
  oQueIgualar,
  oQueMuda,
  SO_PARA_UM_BLOCO_OU_UM_TIPO,
  type Escolhas,
  type PropriedadeDoAlcance,
} from "../modelos/alcance";
import { elementoDoBloco, mudarSoEste, mudarTodos, propriedadesComExcecao, tirarExcecao, valorNoBloco } from "../modelos/excecoes";
import { valorEfetivo } from "../modelos/herdar";
import type { ModeloResolvido } from "../modelos/tipos";
import { normalizar } from "../perfis/texto";
import type { NomeDeIcone } from "../pecas/funcoes";
import type { ExcecoesDoBloco } from "./blocos-no-editor";
import { ALINHAMENTOS_DO_TEXTO, entrelinhaParaATela, lerAEntrelinha, lerOTamanho, mesmoNumero, POSICOES_DA_FIGURA, POSICOES_DO_TITULO, tamanhoParaATela, type OpcaoComIcone } from "./valores-comuns";

export type CampoDoMenu = "tamanho" | "entrelinha" | "alinhamento";
export type AlcanceDoMenu = "este" | "iguais" | "todo";

/** O que a tela sabe quando o menu abre. */
export interface ContextoDoMenu {
  /** O modelo de base: o do trabalho sem as escolhas (no Editor de modelo, o modelo de cima). */
  base: ModeloResolvido;
  /** As escolhas por cima dele (no Editor de modelo, as diferenças do modelo editado). */
  escolhas: Escolhas;
  documento: Documento;
  /** Os blocos selecionados (índices em `documento.blocos`): o do cursor, ou todos os que a seleção toca. */
  selecionados: readonly number[];
  /** A seleção pega o texto todo (Ctrl+A): o menu não tem escolha de alcance, só "Trabalho todo". */
  textoTodo?: boolean;
  /** A nota de rodapé selecionada (o menu conta as notas, e não há barra na margem). */
  nota?: { excecoes?: Excecoes };
  /** As notas do texto, com o "só esta" de cada uma (para contar). */
  notas?: ReadonlyArray<{ excecoes?: Excecoes }>;
  /** No Editor de modelo: sem "Só este", e "Modelo todo" no lugar de "Trabalho todo". */
  emModelo?: boolean;
}

// ---------------------------------------------------------------------------
// O campo em cada bloco

/** A propriedade do campo no bloco, ou null quando o bloco não tem o campo (ou ele não chega ao PDF ali). */
export function propriedadeNoBloco(campo: CampoDoMenu, bloco: Bloco): string | null {
  switch (bloco.tipo) {
    case "paragrafo":
    case "citacaoLonga":
    case "lista":
    case "referencias":
      return campo;
    case "titulo":
      return campo === "tamanho" ? "tamanho" : campo === "alinhamento" ? "posição" : null;
    case "tabela":
      // O alinhamento da tabela é o das células (R6c), com o menu dele.
      return campo === "alinhamento" ? null : campo;
    case "figura":
      return campo === "alinhamento" ? "posição" : null;
    default:
      return null;
  }
}

const ELEMENTO_DA_NOTA = "nota";

/** Os blocos selecionados que têm o campo, com o elemento e a propriedade. Os que não têm ficam de fora (e não contam). */
export function blocosDoCampo(ctx: ContextoDoMenu, campo: CampoDoMenu): Array<{ indice: number; elemento: string; propriedade: string; excecoes?: Excecoes }> {
  const saida: Array<{ indice: number; elemento: string; propriedade: string; excecoes?: Excecoes }> = [];
  const inicio = fimDaAbertura(ctx.documento.blocos);
  for (const indice of ctx.selecionados) {
    const b = ctx.documento.blocos[indice] as Bloco | undefined;
    if (!b || indice < inicio) continue;
    const propriedade = propriedadeNoBloco(campo, b);
    const elemento = elementoDoBloco(b);
    if (!propriedade || !elemento) continue;
    saida.push({ indice, elemento, propriedade, excecoes: "excecoes" in b ? (b.excecoes ?? undefined) : undefined });
  }
  // No alinhamento, o título e a figura (a posição) e o texto (o alinhamento) não se misturam: vale a do primeiro.
  const primeira = saida[0]?.propriedade;
  return saida.filter((s) => s.propriedade === primeira);
}

const temNoBloco = (excecoes: Excecoes | undefined, propriedade: string) => !!excecoes && Object.keys(excecoes).some((k) => normalizar(k) === normalizar(propriedade));

const comAsEscolhas = (base: ModeloResolvido, escolhas: Escolhas) => aplicarAjustes(base, escolhas).modelo ?? base;

// ---------------------------------------------------------------------------
// O alcance

export interface OpcaoDoAlcance {
  valor: AlcanceDoMenu;
  rotulo: string;
}

export interface AlcancesDoMenu {
  /** As opções do alto, na ordem fixa "Só este · Iguais · Trabalho todo". Null: não há escolha (Ctrl+A). */
  opcoes: OpcaoDoAlcance[] | null;
  /** Sem escolha: o nome do grupo que o alto mostra ("Trabalho todo"). */
  titulo?: string;
  /** O alcance com que o menu abre. */
  inicial: AlcanceDoMenu;
}

/** O nome do "Trabalho todo" (no Editor de modelo, "Modelo todo"). */
const rotuloDoTodo = (ctx: ContextoDoMenu) => (ctx.emModelo ? "Modelo todo" : "Trabalho todo");

/**
 * As opções do alto do menu. "Só este" só onde o motor aceita a exceção (a lista de referências não tem); "Só estes" com
 * vários blocos; "Trabalho todo" não existe na posição do título e da figura, nem na nota. O menu abre em "Iguais", ou
 * em "Só este" quando o bloco já tem valor próprio.
 */
export function alcancesDoMenu(ctx: ContextoDoMenu, campo: CampoDoMenu): AlcancesDoMenu {
  if (ctx.textoTodo) return { opcoes: null, titulo: rotuloDoTodo(ctx), inicial: "todo" };
  if (ctx.nota) {
    const opcoes: OpcaoDoAlcance[] = [
      ...(ctx.emModelo ? [] : [{ valor: "este" as const, rotulo: "Só este" }]),
      { valor: "iguais", rotulo: "Iguais" },
    ];
    const inicial = !ctx.emModelo && temNoBloco(ctx.nota.excecoes, campo) ? "este" : "iguais";
    return opcoes.length > 1 ? { opcoes, inicial } : { opcoes: null, titulo: "Iguais", inicial };
  }
  const blocos = blocosDoCampo(ctx, campo);
  const aceitaSoEste = !ctx.emModelo && blocos.length > 0 && blocos.every((b) => propriedadesComExcecao(b.elemento).some((p) => normalizar(p) === normalizar(b.propriedade)));
  const comTodo = blocos.length > 0 && blocos[0].propriedade !== "posição";
  const opcoes: OpcaoDoAlcance[] = [
    ...(aceitaSoEste ? [{ valor: "este" as const, rotulo: blocos.length > 1 ? "Só estes" : "Só este" }] : []),
    { valor: "iguais", rotulo: "Iguais" },
    ...(comTodo ? [{ valor: "todo" as const, rotulo: rotuloDoTodo(ctx) }] : []),
  ];
  const inicial: AlcanceDoMenu = aceitaSoEste && blocos.some((b) => temNoBloco(b.excecoes, b.propriedade)) ? "este" : "iguais";
  return opcoes.length > 1 ? { opcoes, inicial } : { opcoes: null, titulo: opcoes[0].rotulo, inicial: opcoes[0].valor };
}

// ---------------------------------------------------------------------------
// O que muda (as barras azuis e a frase)

/** Os blocos que mudam no alcance (índices em `documento.blocos`). Com uma nota selecionada, nenhum: a nota não tem barra. */
export function blocosQueMudam(ctx: ContextoDoMenu, campo: CampoDoMenu, alcance: AlcanceDoMenu): number[] {
  if (ctx.nota) return [];
  const blocos = blocosDoCampo(ctx, campo);
  if (alcance === "este") return blocos.map((b) => b.indice);
  if (alcance === "todo") return oQueMuda(ctx.base, ctx.escolhas, ctx.documento, { tipo: "trabalho todo" }, campo).mudam;
  const todos = new Set<number>();
  for (const elemento of new Set(blocos.map((b) => b.elemento))) {
    const propriedade = blocos.find((b) => b.elemento === elemento)!.propriedade as PropriedadeDoAlcance | "posição";
    for (const i of oQueMuda(ctx.base, ctx.escolhas, ctx.documento, { tipo: "iguais", elemento }, propriedade).mudam) todos.add(i);
  }
  // Os selecionados mudam sempre (o "Iguais" a partir de um bloco com "só este" tira a exceção dele).
  for (const b of blocos) todos.add(b.indice);
  return [...todos].sort((a, b) => a - b);
}

/** O nome de cada tipo de bloco na frase, no singular e no plural. */
function nomeDoTipo(b: Bloco): [string, string] {
  switch (b.tipo) {
    case "paragrafo":
      return ["parágrafo", "parágrafos"];
    case "titulo":
      return ["título", "títulos"];
    case "citacaoLonga":
      return ["citação longa", "citações longas"];
    case "lista":
      return ["lista", "listas"];
    case "tabela":
      return b.especie === "quadro" ? ["quadro", "quadros"] : ["tabela", "tabelas"];
    case "figura":
      return ["figura", "figuras"];
    case "codigo":
      return ["código", "códigos"];
    case "algoritmo":
      return ["algoritmo", "algoritmos"];
    case "referencias":
      return ["lista de referências", "listas de referências"];
    case "glossario":
      return ["glossário", "glossários"];
    case "indice":
      return ["índice", "índices"];
    case "apendice":
      return ["apêndice", "apêndices"];
    case "anexo":
      return ["anexo", "anexos"];
    default:
      return ["bloco", "blocos"];
  }
}

/** "a", "b e c", "a, b e c". */
export function juntarComE(itens: readonly string[]): string {
  if (itens.length <= 1) return itens.join("");
  return `${itens.slice(0, -1).join(", ")} e ${itens[itens.length - 1]}`;
}

const contar = (n: number, [um, varios]: readonly [string, string]) => `${n} ${n === 1 ? um : varios}`;

/** "3 parágrafos", "2 parágrafos e 1 lista": os blocos contados por tipo, na ordem em que aparecem no texto. */
export function contagemDosBlocos(documento: Documento, indices: readonly number[]): string {
  const porTipo = new Map<string, { nomes: [string, string]; n: number }>();
  for (const i of indices) {
    const nomes = nomeDoTipo(documento.blocos[i] as Bloco);
    const chave = nomes[0];
    const atual = porTipo.get(chave) ?? { nomes, n: 0 };
    atual.n++;
    porTipo.set(chave, atual);
  }
  return juntarComE([...porTipo.values()].map((t) => contar(t.n, t.nomes)));
}

/** O nome de uma parte do texto que fica, como a frase a diz ("a citação longa", "as referências", "o Título 1"). */
function parteQueFica(elemento: string): string {
  const fixo: Record<string, string> = {
    citacaoLonga: "a citação longa",
    referencias: "as referências",
    "ilustracoes.tabela": "as tabelas",
    "ilustracoes.tabela.quadro": "os quadros",
    "ilustracoes.figura": "as figuras",
    "ilustracoes.codigo": "os códigos",
    "ilustracoes.algoritmo": "os algoritmos",
    ilustracoes: "as ilustrações",
    titulos: "os títulos",
    listas: "as listas",
    paragrafo: "os parágrafos",
    "depois.glossario": "o glossário",
    "depois.indice": "o índice",
    "depois.apendice": "os apêndices",
    "depois.anexo": "os anexos",
  };
  if (fixo[elemento]) return fixo[elemento];
  const nome = nomeNoMenu(elemento);
  return /^Título \d$/.test(nome) ? `o ${nome}` : `o ${nome.toLocaleLowerCase("pt-BR")}`;
}

/** Quantos blocos que você mudou: "1 bloco que você mudou", "2 blocos que você mudou". */
export const blocosQueVoceMudou = (n: number) => `${n} ${n === 1 ? "bloco" : "blocos"} que você mudou`;

/** Até três nomes; depois, "e mais 2 partes". */
function ateTres(nomes: readonly string[]): string {
  if (nomes.length <= 3) return juntarComE(nomes);
  const resto = nomes.length - 3;
  return `${nomes.slice(0, 3).join(", ")} e mais ${resto} ${resto === 1 ? "parte" : "partes"}`;
}

/** Quantas notas mudam com "Iguais" (as que não têm "só esta" na propriedade). */
function notasQueMudam(ctx: ContextoDoMenu, campo: CampoDoMenu, alcance: AlcanceDoMenu): number {
  if (alcance === "este") return 1;
  return (ctx.notas ?? []).filter((n) => n === ctx.nota || !temNoBloco(n.excecoes, campo)).length || 1;
}

/**
 * A frase do menu: "Muda 3 parágrafos", "Muda 2 parágrafos e 1 lista"; no trabalho todo, "Muda todo o texto" ou "Muda
 * o texto, menos a citação longa, as referências e as tabelas". Só entram as partes com blocos no texto (as notas, o
 * número da página e a linha da fonte, que não são blocos, não entram). Nunca diz "todo" com um bloco do texto de fora.
 */
export function fraseDoMenu(ctx: ContextoDoMenu, campo: CampoDoMenu, alcance: AlcanceDoMenu): string {
  if (ctx.nota) return `Muda ${contar(notasQueMudam(ctx, campo, alcance), ["nota de rodapé", "notas de rodapé"])}`;
  if (alcance !== "todo") {
    const mudam = blocosQueMudam(ctx, campo, alcance);
    return mudam.length ? `Muda ${contagemDosBlocos(ctx.documento, mudam)}` : "Não muda nenhum bloco";
  }
  const r = oQueMuda(ctx.base, ctx.escolhas, ctx.documento, { tipo: "trabalho todo" }, campo);
  const comBlocos = r.ficam.filter((f) => f.blocos.length > 0);
  if (!comBlocos.length) return "Muda todo o texto";
  const soEste = comBlocos.find((f) => f.nome === NOME_DOS_BLOCOS_COM_SO_ESTE);
  // A citação longa e as referências na frente (as do interruptor), depois as outras na ordem do texto.
  const ordem = (e: string) => (e === "citacaoLonga" ? 0 : e === "referencias" ? 1 : 2);
  const outras = comBlocos.filter((f) => f !== soEste).sort((a, b) => ordem(a.elemento) - ordem(b.elemento));
  const nomes = outras.map((f) => parteQueFica(f.elemento));
  if (soEste) nomes.push(blocosQueVoceMudou(soEste.blocos.length));
  return `Muda o texto, menos ${ateTres(nomes)}`;
}

/** O que o leitor de tela ouve depois de escolher: "Tamanho 11: 14 parágrafos", "Entrelinha 1,5: todo o texto". */
export function fraseDoLeitor(rotulo: string, valorNaTela: string, frase: string): string {
  return `${rotulo} ${valorNaTela}: ${frase.replace(/^Muda /, "")}`;
}

// ---------------------------------------------------------------------------
// Os valores

export interface ValorDoMenu {
  /** O que aparece no botão ("12", "1,5", "Ao centro"). */
  rotulo: string;
  /** O que o modelo lê ("12 pt", "1,5", "centralizado"). */
  escrito: string;
  marcado: boolean;
  /** O nome do modelo, embaixo do valor que ele pede. */
  norma?: string;
  icone?: NomeDeIcone;
  desativado?: boolean;
  dica?: string;
}

export const TAMANHOS_DO_MENU = ["10", "11", "12", "13", "14"] as const;
export const ENTRELINHAS_DO_MENU = ["1", "1,15", "1,5", "2"] as const;

/** O valor de agora no alcance: o do Texto no trabalho todo; o dos blocos (todos iguais) nos outros, ou undefined ("—"). */
export function valorAgora(ctx: ContextoDoMenu, campo: CampoDoMenu, alcance: AlcanceDoMenu): string | undefined {
  const agora = comAsEscolhas(ctx.base, ctx.escolhas);
  if (alcance === "todo") return valorEfetivo(agora, "texto", campo)?.texto;
  if (ctx.nota) return valorNoBloco(agora, ELEMENTO_DA_NOTA, campo, ctx.nota.excecoes)?.texto;
  const valores = new Set<string>();
  let um: string | undefined;
  for (const b of blocosDoCampo(ctx, campo)) {
    const v = valorNoBloco(agora, b.elemento, b.propriedade, b.excecoes)?.texto;
    if (v === undefined) continue;
    valores.add(normalizar(comoNaTela(campo, v)));
    um = v;
  }
  return valores.size === 1 ? um : undefined;
}

/** O valor que o modelo (sem as escolhas) pede no alcance, para escrever o nome dele embaixo. */
function valorDaNorma(ctx: ContextoDoMenu, campo: CampoDoMenu, alcance: AlcanceDoMenu): string | undefined {
  if (alcance === "todo") return valorEfetivo(ctx.base, "texto", campo)?.texto;
  if (ctx.nota) return valorEfetivo(ctx.base, ELEMENTO_DA_NOTA, campo)?.texto;
  const valores = new Set(blocosDoCampo(ctx, campo).map((b) => valorEfetivo(ctx.base, b.elemento, b.propriedade)?.texto ?? ""));
  return valores.size === 1 ? [...valores][0] || undefined : undefined;
}

export const comoNaTela = (campo: CampoDoMenu, texto: string) => (campo === "tamanho" ? tamanhoParaATela(texto) : campo === "entrelinha" ? entrelinhaParaATela(texto) : texto);

/** As opções do alinhamento (ou da posição) dos blocos selecionados. */
function opcoesDoAlinhamento(ctx: ContextoDoMenu): readonly OpcaoComIcone[] {
  const b = blocosDoCampo(ctx, "alinhamento")[0];
  if (b?.propriedade === "posição") return b.elemento === "ilustracoes.figura" ? POSICOES_DA_FIGURA : POSICOES_DO_TITULO;
  return ALINHAMENTOS_DO_TEXTO;
}

/**
 * Os valores do menu: o tamanho 10 a 14, a entrelinha 1, 1,15, 1,5 e 2 (e o "Outro", que a tela desenha); no
 * alinhamento, as linhas de sempre. Marcado: o valor de agora. No "Trabalho todo", "ao centro" e "à direita" ficam à
 * vista, apagados: o PDF não leva o texto todo para lá.
 */
export function valoresDoMenu(ctx: ContextoDoMenu, campo: CampoDoMenu, alcance: AlcanceDoMenu): ValorDoMenu[] {
  const agora = valorAgora(ctx, campo, alcance);
  const daNorma = valorDaNorma(ctx, campo, alcance);
  const nome = ctx.base.identificacao.nome;
  if (campo === "alinhamento") {
    return opcoesDoAlinhamento(ctx).map((o) => {
      const fora = alcance === "todo" && !alinhamentoDoTrabalhoTodo(o.escrito);
      return {
        rotulo: o.rotulo,
        escrito: o.escrito,
        marcado: !!agora && normalizar(agora) === normalizar(o.escrito),
        ...(daNorma && normalizar(daNorma) === normalizar(o.escrito) ? { norma: nome } : {}),
        ...(o.icone ? { icone: o.icone } : {}),
        ...(fora ? { desativado: true, dica: SO_PARA_UM_BLOCO_OU_UM_TIPO } : {}),
      };
    });
  }
  const lista = campo === "tamanho" ? TAMANHOS_DO_MENU : ENTRELINHAS_DO_MENU;
  const naTela = agora ? comoNaTela(campo, agora) : undefined;
  const daNormaNaTela = daNorma ? comoNaTela(campo, daNorma) : undefined;
  return lista.map((t) => ({
    rotulo: t,
    escrito: campo === "tamanho" ? `${t} pt` : t,
    marcado: !!naTela && mesmoNumero(naTela, t),
    ...(daNormaNaTela && mesmoNumero(daNormaNaTela, t) ? { norma: nome } : {}),
  }));
}

/** O valor de agora que não está na lista (10,5): o "Outro" o mostra, marcado. */
export function valorForaDaLista(ctx: ContextoDoMenu, campo: Exclude<CampoDoMenu, "alinhamento">, alcance: AlcanceDoMenu): string | undefined {
  const agora = valorAgora(ctx, campo, alcance);
  if (!agora) return undefined;
  const naTela = comoNaTela(campo, agora);
  return valoresDoMenu(ctx, campo, alcance).some((v) => v.marcado) ? undefined : naTela;
}

/** O "Outro": lê o que a pessoa escreveu. O erro é a frase curta de dentro do menu ("O tamanho vai de 6 a 72 pt."). */
export function lerOOutro(campo: Exclude<CampoDoMenu, "alinhamento">, escrito: string): { ok: true; escrito: string } | { ok: false; erro: string } {
  return campo === "tamanho" ? lerOTamanho(escrito) : lerAEntrelinha(escrito);
}

// ---------------------------------------------------------------------------
// Aplicar

export type Aplicado = { ok: true; escolhas: Escolhas; excecoes: ExcecoesDoBloco[]; notaExcecoes?: Excecoes | undefined } | { ok: false; erro: string };

/**
 * O que escolher um valor faz: as escolhas novas e o "só este" de cada bloco que muda (a tela grava tudo num passo só).
 *   - Só este: a exceção em cada bloco selecionado.
 *   - Iguais: cada tipo selecionado muda para todos (no modelo de base); o bloco selecionado com "só este" perde a dele.
 *   - Trabalho todo: o Texto muda (`mudarOTrabalhoTodo`); o que a pessoa mudou à parte e os blocos com "só este" ficam.
 */
export function aplicarNoMenu(ctx: ContextoDoMenu, campo: CampoDoMenu, alcance: AlcanceDoMenu, escrito: string): Aplicado {
  if (alcance === "todo") {
    const r = mudarOTrabalhoTodo(ctx.base, ctx.escolhas, campo, escrito);
    return r.ok ? { ok: true, escolhas: r.resultado, excecoes: [] } : r;
  }
  const agora = comAsEscolhas(ctx.base, ctx.escolhas);
  if (ctx.nota) {
    if (alcance === "este") {
      const r = mudarSoEste(agora, ELEMENTO_DA_NOTA, ctx.nota.excecoes, campo, escrito);
      return r.ok ? { ok: true, escolhas: ctx.escolhas, excecoes: [], notaExcecoes: r.resultado } : r;
    }
    const r = mudarTodos(ctx.base, ctx.escolhas, ELEMENTO_DA_NOTA, campo, escrito);
    if (!r.ok) return r;
    return { ok: true, escolhas: r.resultado, excecoes: [], notaExcecoes: tirarExcecao(ctx.nota.excecoes, campo) };
  }
  const blocos = blocosDoCampo(ctx, campo);
  if (!blocos.length) return { ok: false, erro: "Coloque o cursor num bloco." };
  if (alcance === "este") {
    const excecoes: ExcecoesDoBloco[] = [];
    for (const b of blocos) {
      const r = mudarSoEste(agora, b.elemento, b.excecoes, b.propriedade, escrito);
      if (!r.ok) return r;
      excecoes.push({ indice: b.indice, excecoes: r.resultado });
    }
    return { ok: true, escolhas: ctx.escolhas, excecoes };
  }
  let escolhas = ctx.escolhas;
  for (const elemento of new Set(blocos.map((b) => b.elemento))) {
    const propriedade = blocos.find((b) => b.elemento === elemento)!.propriedade;
    const r = mudarTodos(ctx.base, escolhas, elemento, propriedade, escrito);
    if (!r.ok) return r;
    escolhas = r.resultado;
  }
  const excecoes = blocos.filter((b) => temNoBloco(b.excecoes, b.propriedade)).map((b) => ({ indice: b.indice, excecoes: tirarExcecao(b.excecoes, b.propriedade) }));
  return { ok: true, escolhas, excecoes };
}

// ---------------------------------------------------------------------------
// O pé do menu (só em "Trabalho todo", no tamanho e na entrelinha)

export interface InterruptorDoMenu {
  /** "Citação longa acompanha o texto", "Citação longa, referências e Abertura acompanham o texto". */
  rotulo: string;
  ligado: boolean;
}

/** O nome de cada parte do grupo da citação no interruptor (o resumo, a natureza e o orientador são a "Abertura"). */
const parteDoGrupo = (elemento: string) => (elemento.startsWith("abertura.") ? "Abertura" : elemento === "citacaoLonga" ? "Citação longa" : elemento === "referencias" ? "referências" : nomeNoMenu(elemento).toLocaleLowerCase("pt-BR"));

/** O interruptor do pé: sempre presente em "Trabalho todo" (tamanho e entrelinha), em todos os modelos. */
export function interruptorDoMenu(ctx: ContextoDoMenu, campo: CampoDoMenu, alcance: AlcanceDoMenu): InterruptorDoMenu | null {
  if (alcance !== "todo" || campo === "alinhamento" || ctx.nota) return null;
  const { grupo, todos } = citacaoAcompanha(ctx.base, ctx.escolhas, campo);
  const nomes: string[] = [];
  for (const g of grupo) {
    const n = parteDoGrupo(g.elemento);
    if (!nomes.includes(n)) nomes.push(n);
  }
  const lista = juntarComE(nomes);
  return { rotulo: `${lista.charAt(0).toLocaleUpperCase("pt-BR")}${lista.slice(1)} ${nomes.length > 1 ? "acompanham" : "acompanha"} o texto`, ligado: todos };
}

/** Os valores que a pessoa tinha no grupo antes de ligar (a tela guarda, para devolver ao desligar). */
export function valoresDoGrupo(ctx: ContextoDoMenu, campo: "tamanho" | "entrelinha"): Record<string, string> {
  const grupo = new Set(citacaoAcompanha(ctx.base, ctx.escolhas, campo).grupo.map((g) => g.elemento));
  const saida: Record<string, string> = {};
  for (const [chave, valor] of Object.entries(ctx.escolhas)) {
    const d = destinoDaEscolha(chave);
    if (d && grupo.has(d.elemento) && normalizar(d.propriedade) === normalizar(campo) && normalizar(valor) !== "como no texto") saida[d.elemento] = valor;
  }
  return saida;
}

/** Liga ou desliga o interruptor: `antes` são os valores da pessoa guardados ao ligar. */
export function alternarOInterruptor(ctx: ContextoDoMenu, campo: "tamanho" | "entrelinha", ligar: boolean, antes: Readonly<Record<string, string>> = {}): Escolhas {
  return ligar ? ligarCitacaoAcompanha(ctx.base, ctx.escolhas, campo) : desligarCitacaoAcompanha(ctx.base, ctx.escolhas, campo, antes);
}

/** "Igualar Título 1 e 2 blocos que você mudou": só quando há o que igualar. */
export function rotuloDoIgualar(ctx: ContextoDoMenu, campo: CampoDoMenu, alcance: AlcanceDoMenu): string | null {
  if (alcance !== "todo" || campo === "alinhamento" || ctx.nota) return null;
  const r = oQueIgualar(ctx.base, ctx.escolhas, ctx.documento, campo);
  if (!r.ha) return null;
  const partes = r.elementos.map((e) => e.nome);
  if (r.blocosSoEste) partes.push(blocosQueVoceMudou(r.blocosSoEste));
  return `Igualar ${juntarComE(partes)}`;
}

/** O "Igualar": as escolhas sem o que a pessoa mudou à parte, e o "só este" que sai dos blocos. */
export function aplicarIgualar(ctx: ContextoDoMenu, campo: "tamanho" | "entrelinha"): { escolhas: Escolhas; excecoes: ExcecoesDoBloco[] } {
  const r = igualar(ctx.base, ctx.escolhas, ctx.documento, campo);
  const excecoes: ExcecoesDoBloco[] = [];
  r.documento.blocos.forEach((b, indice) => {
    const antes = ctx.documento.blocos[indice] as { excecoes?: Excecoes };
    const depois = b as { excecoes?: Excecoes };
    if (JSON.stringify(antes.excecoes ?? null) !== JSON.stringify(depois.excecoes ?? null)) excecoes.push({ indice, excecoes: depois.excecoes });
  });
  return { escolhas: r.escolhas, excecoes };
}

// ---------------------------------------------------------------------------
// O que a tela do trabalho dá ao menu

/**
 * A tela do trabalho (ou o Editor de modelo) diz ao menu o que ele precisa ler ao abrir e como gravar. No trabalho, a
 * base é a cópia do modelo e as escolhas são as do trabalho; no Editor de modelo, a base é o modelo de cima e as
 * escolhas são as diferenças do modelo editado (`src/modelos/alcance-no-modelo.ts`).
 */
export interface AlcanceDaTela {
  ler: () => { base: ModeloResolvido; escolhas: Escolhas; documento: Documento; emModelo: boolean };
  /** Grava as escolhas (de `antes` para `depois`) e, no mesmo passo do histórico, o que `junto` muda no texto. */
  gravar: (antes: Escolhas, depois: Escolhas, junto?: (tr: Transaction) => void) => { ok: true; marca: number | null } | { ok: false; erro: string };
}

/** As mesmas escolhas (o "só este" de vários blocos não muda as escolhas: o passo é só do texto). */
export const mesmasEscolhas = (a: Escolhas, b: Escolhas) => {
  const ka = Object.keys(a);
  return ka.length === Object.keys(b).length && ka.every((k) => a[k] === b[k]);
};
