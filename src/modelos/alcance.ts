// R6k-3 (item 3): o alcance de uma mudança no tamanho, na entrelinha ou no alinhamento do texto, num lugar só. As
// funções recebem o modelo do trabalho (a cópia, sem as escolhas), as escolhas do trabalho ("Iguais", na chave
// "Elemento › propriedade") e, quando precisam, o documento; devolvem as escolhas novas (e os blocos novos), sem
// mexer no que receberam. A tela (R6k-4) só as chama.
//
// O princípio: nenhum modelo tem regra só dele. Nenhuma função aqui pergunta se o modelo é a ABNT ou a APA (nem pelo
// nome, nem pelo código): olha só os valores. Um elemento segue o Texto quando o modelo dá a ele o mesmo valor do
// Texto (ou "como no texto", ou nada, herdando); fica de fora quando o modelo dá outro valor. A comparação é sempre
// com os valores do MODELO, nunca com os de agora: assim, 12 → 10 → 12 no texto não prende a citação longa da ABNT
// (10 pt no modelo) em 12.
//
//   a) `mudarOTrabalhoTodo`: "O trabalho todo".
//   b) `citacaoAcompanha`, `ligarCitacaoAcompanha`, `desligarCitacaoAcompanha`: "Citação longa acompanha o texto".
//   c) `igualar`: tira as mudanças da pessoa naquela propriedade, no texto.
//   d) `iguaisAPartirDoSoEste`: "Iguais" a partir de um bloco com "só este".
//   e) `oQueMuda`: o que muda e o que fica, com os nomes (para a barra de mel na margem e a frase do menu).
//   f) `oQueIgualar`: o que o "Igualar" desfaz, com os nomes (o botão do menu) (R6k-4).
//
// O alinhamento (R6k-4, conferido no PDF): o título e a figura têm a posição deles, e a tabela o alinhamento das células
// e o da identificação; nenhum segue o alinhamento do texto. E o texto inteiro só vai ao PDF à esquerda ou justificado:
// "Ao centro" e "À direita" valem para um bloco ou para um tipo, mas não para o trabalho todo (`ALINHAMENTOS_DO_TRABALHO_TODO`).

import { fimDaAbertura } from "../documento/lista";
import type { BlocoDoTrabalho, Documento, Excecoes } from "../documento/modelo";
import { normalizar } from "../perfis/texto";
import type { Valor } from "../perfis/tipos";
import { aplicarAjustes, destinoDaEscolha } from "./ajustes";
import { elementoPeloId, linhagem, propriedade as definicaoDaPropriedade, SEGUEM_O_TEXTO } from "./elementos";
import { chaveDaEscolha, elementoDoBloco, mudarTodos, tirarExcecao, type Mudanca } from "./excecoes";
import { valorEfetivo } from "./herdar";
import type { ModeloResolvido, ValorNoModelo } from "./tipos";
import { COMO_NO_TEXTO, ehComoNoTexto } from "./valores";

/** As propriedades do texto que estas funções mudam. */
export type PropriedadeDoAlcance = "tamanho" | "entrelinha" | "alinhamento";

export type Escolhas = Record<string, string>;

// ---------------------------------------------------------------------------
// Ajudas

/** Dois valores iguais (o número e a unidade, ou a palavra, sem caixa nem acento). */
function mesmoValor(a: Valor | undefined, b: Valor | undefined): boolean {
  if (!a || !b || a.tipo !== b.tipo) return false;
  if (a.tipo === "opcao" && b.tipo === "opcao") return normalizar(a.valor) === normalizar(b.valor);
  return JSON.stringify(a) === JSON.stringify(b);
}

/** A chave das escolhas que escreve a propriedade no elemento ("Citação longa › tamanho"), se há. */
function chaveNoElemento(escolhas: Escolhas, elemento: string, propriedade: string): string | undefined {
  return Object.keys(escolhas).find((k) => {
    const d = destinoDaEscolha(k);
    return d?.elemento === elemento && normalizar(d.propriedade) === normalizar(propriedade);
  });
}

const semChave = (escolhas: Escolhas, chave: string | undefined): Escolhas => (chave === undefined ? escolhas : Object.fromEntries(Object.entries(escolhas).filter(([k]) => k !== chave)));

/** O valor escrito numa escolha, lido pelo tipo da propriedade. */
function lido(elemento: string, propriedade: string, escrito: string): Valor | undefined {
  const r = definicaoDaPropriedade(elemento, propriedade)?.tipo.ler(escrito, propriedade);
  return r?.ok ? r.valor : undefined;
}

/** O modelo com as escolhas (as que não se aplicam deixam o modelo como está). */
const comAsEscolhas = (base: ModeloResolvido, escolhas: Escolhas) => aplicarAjustes(base, escolhas).modelo ?? base;

/** O alinhamento do texto não chega ao título, à figura e à tabela: eles têm a posição deles (e a tabela, o das células). */
const semOAlinhamentoDoTexto = (elemento: string) => linhagem(elemento).some((e) => e.id === "titulos" || e.id === "ilustracoes");

/**
 * Os alinhamentos que o texto inteiro aceita: o PDF põe o texto todo "ao centro" ou "à direita" à esquerda (medido na
 * ABNT e na APA), e o Word leva o valor; os dois ficariam diferentes. Para um bloco ou para um tipo, os quatro valem.
 */
export const ALINHAMENTOS_DO_TRABALHO_TODO = ["à esquerda", "justificado"] as const;

/** A frase de quando o alinhamento pedido não vale no trabalho todo. */
export const SO_PARA_UM_BLOCO_OU_UM_TIPO = "Só para um bloco ou para um tipo";

/** O alinhamento vale para o texto inteiro? */
export const alinhamentoDoTrabalhoTodo = (valor: string) => ALINHAMENTOS_DO_TRABALHO_TODO.some((a) => normalizar(a) === normalizar(valor));

/** Escreve uma escolha pelo caminho de sempre (`mudarTodos`): confere o valor e apaga a escolha igual ao modelo. */
function escrever(base: ModeloResolvido, escolhas: Escolhas, elemento: string, propriedade: string, escrito: string): Escolhas {
  const r = mudarTodos(base, escolhas, elemento, propriedade, escrito);
  if (!r.ok) throw new Error(`${elemento} › ${propriedade}: ${r.erro}`);
  return r.resultado;
}

/** O nome do elemento, como a pessoa lê ("Citação longa", "Nota de rodapé"). */
const nomeDe = (elemento: string) => elementoPeloId(elemento)?.nome ?? elemento;

/**
 * Como o elemento fica numa mudança do texto todo, pelo valor que ele mesmo tem (sem olhar os de cima):
 *   - "segue": acompanha o Texto ("como no texto"; o mesmo valor do Texto no modelo; o Texto; o Parágrafo);
 *   - "do modelo": o modelo dá a ele outro valor que o do Texto (a citação longa da ABNT, as notas);
 *   - "da pessoa": a pessoa mudou em "Iguais";
 *   - undefined: não tem valor próprio (herda do de cima).
 */
type Estado = "segue" | "do modelo" | "da pessoa";

function estadoNoElemento(base: ModeloResolvido, escolhas: Escolhas, propriedade: string, elemento: string, textoAgora: ValorNoModelo | undefined): Estado | undefined {
  if (elemento === "texto" || elemento === "paragrafo") return "segue";
  const doTexto = valorEfetivo(base, "texto", propriedade);
  const doModelo = base.valores.get(elemento)?.get(propriedade);
  const seguiaNoModelo = !!doModelo && (ehComoNoTexto(doModelo.valor) || mesmoValor(doModelo.valor, doTexto?.valor));
  const chave = chaveNoElemento(escolhas, elemento, propriedade);
  if (chave !== undefined) {
    const v = lido(elemento, propriedade, escolhas[chave]);
    if (v && ehComoNoTexto(v)) return "segue";
    // Um elemento que segue o Texto no modelo, com o valor do Texto de agora: foi escrito por `mudarOTrabalhoTodo`.
    if (seguiaNoModelo && mesmoValor(v, textoAgora?.valor)) return "segue";
    return "da pessoa";
  }
  if (!doModelo) return undefined;
  return seguiaNoModelo ? "segue" : "do modelo";
}

/** O elemento que manda no valor (o próprio ou um de cima) e como ele fica: undefined quando é o Texto. */
function quemManda(base: ModeloResolvido, escolhas: Escolhas, propriedade: string, elemento: string, textoAgora: ValorNoModelo | undefined): { elemento: string; estado: Estado } {
  for (const e of linhagem(elemento)) {
    const estado = estadoNoElemento(base, escolhas, propriedade, e.id, textoAgora);
    if (estado) return { elemento: e.id, estado };
  }
  return { elemento: "texto", estado: "segue" };
}

/** Os elementos com valor próprio na propriedade (no modelo ou nas escolhas), menos o Texto e o Parágrafo. */
function elementosComValor(base: ModeloResolvido, escolhas: Escolhas, propriedade: string): string[] {
  const ids = new Set<string>();
  for (const [id, props] of base.valores) if (props.has(propriedade)) ids.add(id);
  for (const k of Object.keys(escolhas)) {
    const d = destinoDaEscolha(k);
    if (d && normalizar(d.propriedade) === normalizar(propriedade)) ids.add(d.elemento);
  }
  ids.delete("texto");
  ids.delete("paragrafo");
  return [...ids];
}

/** O que escrever no Texto: o tamanho, na norma que escolhe a fonte e o tamanho em par, vai no par com a fonte de agora. */
function escritaDoTexto(base: ModeloResolvido, agora: ModeloResolvido, propriedade: string, valor: string): [string, string] {
  if (propriedade !== "tamanho" || !base.atalhos.get("texto")?.has("fonte e tamanho")) return [propriedade, valor];
  return ["fonte e tamanho", `${valorEfetivo(agora, "texto", "fonte")?.texto ?? ""} ${valor}`];
}

// ---------------------------------------------------------------------------
// a) O trabalho todo

/**
 * "O trabalho todo": escreve o valor no Texto e tira o do Parágrafo (os parágrafos seguem sempre o Texto). Seguem
 * junto os elementos a que o MODELO dá o mesmo valor do Texto, mesmo escrito à parte (a página de título da APA, com
 * a entrelinha dupla escrita nela, vai para 1,5 com o texto): ganham "como no texto" (no alinhamento, que não tem
 * "como no texto", o valor). Ficam como estão: o que o modelo faz diferente do Texto (a citação longa da ABNT, as
 * notas, o número da página, a linha da fonte), o que a pessoa mudou em "Iguais" e os blocos com "só este" (os blocos
 * nem entram aqui). Na APA, o tamanho vai no par "fonte e tamanho", e a fonte fica. Voltar ao valor do modelo apaga
 * tudo o que esta função escreveu.
 */
export function mudarOTrabalhoTodo(base: ModeloResolvido, escolhas: Escolhas, propriedade: PropriedadeDoAlcance, valor: string): Mudanca<Escolhas> {
  if (propriedade === "alinhamento" && !alinhamentoDoTrabalhoTodo(valor) && !mesmoValor(lido("texto", "alinhamento", valor), valorEfetivo(base, "texto", "alinhamento")?.valor)) {
    return { ok: false, erro: `${SO_PARA_UM_BLOCO_OU_UM_TIPO}.` };
  }
  const agora = comAsEscolhas(base, escolhas);
  const textoAgora = valorEfetivo(agora, "texto", propriedade);
  const [nome, escrito] = escritaDoTexto(base, agora, propriedade, valor);
  const doTexto = mudarTodos(base, escolhas, "texto", nome, escrito);
  if (!doTexto.ok) return doTexto;
  let novas = semChave(doTexto.resultado, chaveNoElemento(doTexto.resultado, "paragrafo", propriedade));
  const textoDoModelo = valorEfetivo(base, "texto", propriedade);
  const voltou = mesmoValor(valorEfetivo(comAsEscolhas(base, novas), "texto", propriedade)?.valor, textoDoModelo?.valor);
  for (const elemento of elementosComValor(base, escolhas, propriedade)) {
    const doModelo = base.valores.get(elemento)?.get(propriedade);
    // Só os que o modelo põe junto do Texto, com o valor escrito neles (os que herdam já seguem).
    if (!doModelo || ehComoNoTexto(doModelo.valor) || !mesmoValor(doModelo.valor, textoDoModelo?.valor)) continue;
    if (estadoNoElemento(base, escolhas, propriedade, elemento, textoAgora) !== "segue") continue;
    novas = semChave(novas, chaveNoElemento(novas, elemento, propriedade));
    if (!voltou) novas = escrever(base, novas, elemento, propriedade, SEGUEM_O_TEXTO.has(propriedade) ? COMO_NO_TEXTO : valor);
  }
  return { ok: true, resultado: novas, ...(doTexto.aviso ? { aviso: doTexto.aviso } : {}) };
}

// ---------------------------------------------------------------------------
// b) Citação longa acompanha o texto

/** O grupo do "acompanha o texto": a citação longa sempre; os outros, quando o modelo os faz diferentes do Texto. */
const GRUPO_DA_CITACAO = ["citacaoLonga", "referencias", "abertura.resumo", "abertura.pecas.natureza", "abertura.pecas.orientador"] as const;

/** Fora do grupo, sempre: o que nunca acompanha o texto por esta escolha (para a frase do menu). */
const FORA_DO_GRUPO = ["nota", "pagina.numero", "pagina.cabecalho", "ilustracoes.tabela", "ilustracoes", "titulos"] as const;

export interface NoGrupo {
  elemento: string;
  nome: string;
  /** Acompanha o texto agora. */
  segue: boolean;
}

/** Os elementos do grupo neste modelo: a citação longa e os que o modelo faz diferentes do Texto. */
function grupoDaCitacao(base: ModeloResolvido, propriedade: string): string[] {
  const doTexto = valorEfetivo(base, "texto", propriedade);
  return GRUPO_DA_CITACAO.filter((e) => e === "citacaoLonga" || !mesmoValor(valorEfetivo(base, e, propriedade)?.valor, doTexto?.valor));
}

/** O elemento segue o Texto agora: o primeiro valor próprio na linhagem é o do Texto ou "como no texto". */
function segueAgora(agora: ModeloResolvido, propriedade: string, elemento: string): boolean {
  for (const e of linhagem(elemento)) {
    const v = agora.valores.get(e.id)?.get(propriedade);
    if (v) return e.id === "texto" || ehComoNoTexto(v.valor);
  }
  return true;
}

/** Quem está no grupo do "Citação longa acompanha o texto", quem segue o texto agora, e se todos seguem. */
export function citacaoAcompanha(base: ModeloResolvido, escolhas: Escolhas, propriedade: "tamanho" | "entrelinha"): { grupo: NoGrupo[]; todos: boolean } {
  const agora = comAsEscolhas(base, escolhas);
  const grupo = grupoDaCitacao(base, propriedade).map((elemento) => ({ elemento, nome: nomeDe(elemento), segue: segueAgora(agora, propriedade, elemento) }));
  return { grupo, todos: grupo.every((g) => g.segue) };
}

/** Ligar: o grupo passa a acompanhar o texto ("como no texto" em quem ainda não acompanha). */
export function ligarCitacaoAcompanha(base: ModeloResolvido, escolhas: Escolhas, propriedade: "tamanho" | "entrelinha"): Escolhas {
  let novas = escolhas;
  for (const { elemento, segue } of citacaoAcompanha(base, escolhas, propriedade).grupo) {
    if (!segue) novas = escrever(base, semChave(novas, chaveNoElemento(novas, elemento, propriedade)), elemento, propriedade, COMO_NO_TEXTO);
  }
  return novas;
}

/**
 * Desligar: cada um do grupo volta a ter valor próprio: o que a pessoa tinha antes (`antes`, quando a tela guarda),
 * senão o do modelo, senão (o modelo também o faz seguir o texto) o número de agora.
 */
export function desligarCitacaoAcompanha(base: ModeloResolvido, escolhas: Escolhas, propriedade: "tamanho" | "entrelinha", antes: Readonly<Record<string, string>> = {}): Escolhas {
  const agora = comAsEscolhas(base, escolhas);
  let novas = escolhas;
  for (const elemento of grupoDaCitacao(base, propriedade)) {
    novas = semChave(novas, chaveNoElemento(novas, elemento, propriedade));
    if (antes[elemento] !== undefined) {
      novas = escrever(base, novas, elemento, propriedade, antes[elemento]);
      continue;
    }
    if (!segueAgora(base, propriedade, elemento)) continue; // o modelo dá um valor próprio: volta a ele
    const numero = valorEfetivo(agora, elemento, propriedade)?.texto;
    if (numero) novas = { ...novas, [chaveDaEscolha(elemento, propriedade)]: numero };
  }
  return novas;
}

// ---------------------------------------------------------------------------
// c) Igualar

/** Os elementos cujo "Iguais" o igualar desfaz: os parágrafos, os títulos, as listas e as tabelas. */
const igualaveis = (elemento: string) => linhagem(elemento).some((e) => ["paragrafo", "titulos", "listas", "ilustracoes.tabela"].includes(e.id));

const temNoBloco = (excecoes: Excecoes | undefined, propriedade: string) => !!excecoes && Object.keys(excecoes).some((k) => normalizar(k) === normalizar(propriedade));

const excecoesDe = (b: BlocoDoTrabalho): Excecoes | undefined => ("excecoes" in b ? (b.excecoes as Excecoes | undefined) : undefined);

/**
 * Igualar: tira as mudanças da pessoa na propriedade, no texto: o "só este" de todos os blocos e o "Iguais" dos
 * parágrafos, dos títulos, das listas e das tabelas. Cada um volta ao modelo. Não mexe no grupo da citação longa (b),
 * nem no Texto.
 */
export function igualar(base: ModeloResolvido, escolhas: Escolhas, documento: Documento, propriedade: PropriedadeDoAlcance): { escolhas: Escolhas; documento: Documento } {
  let novas = escolhas;
  for (const k of Object.keys(escolhas)) {
    const d = destinoDaEscolha(k);
    if (d && normalizar(d.propriedade) === normalizar(propriedade) && elementoPeloId(d.elemento) && igualaveis(d.elemento)) novas = semChave(novas, k);
  }
  const grupo = new Set<string>(grupoDaCitacao(base, propriedade));
  const inicio = fimDaAbertura(documento.blocos);
  const blocos = documento.blocos.map((b, i) => {
    const elemento = i >= inicio ? elementoDoBloco(b as never) : undefined;
    if (!elemento || grupo.has(elemento) || !temNoBloco(excecoesDe(b), propriedade)) return b;
    const excecoes = tirarExcecao(excecoesDe(b), propriedade);
    const { excecoes: _, ...resto } = b as BlocoDoTrabalho & { excecoes?: Excecoes };
    return (excecoes ? { ...resto, excecoes } : resto) as BlocoDoTrabalho;
  });
  return { escolhas: novas, documento: { ...documento, blocos } as Documento };
}

// ---------------------------------------------------------------------------
// d) "Iguais" a partir de um bloco com "só este"

/** "Iguais" escolhido num bloco que tem "só este": o elemento muda para todos, e este bloco perde a exceção (os outros ficam com a deles). */
export function iguaisAPartirDoSoEste(
  base: ModeloResolvido,
  escolhas: Escolhas,
  excecoes: Excecoes | undefined,
  elemento: string,
  propriedade: string,
  valor: string,
): Mudanca<{ escolhas: Escolhas; excecoes: Excecoes | undefined }> {
  const r = mudarTodos(base, escolhas, elemento, propriedade, valor);
  if (!r.ok) return r;
  return { ok: true, resultado: { escolhas: r.resultado, excecoes: tirarExcecao(excecoes, propriedade) }, ...(r.aviso ? { aviso: r.aviso } : {}) };
}

// ---------------------------------------------------------------------------
// e) O que muda e o que fica

export type Alcance =
  | { tipo: "trabalho todo" }
  | { tipo: "citação acompanha" }
  | { tipo: "igualar" }
  /** "Iguais" num elemento (todos os parágrafos, todas as listas, os títulos de um nível). */
  | { tipo: "iguais"; elemento: string }
  /** "Só este" nos blocos escolhidos (os índices em `documento.blocos`). */
  | { tipo: "só este"; blocos: number[] };

export interface QueFica {
  /** O elemento ("citacaoLonga", "nota"), ou "só este" para os blocos com exceção. */
  elemento: string;
  /** O nome para a frase ("Citação longa", "Nota de rodapé", "Blocos com “só este”"). */
  nome: string;
  /** Os blocos do texto que ficam (índices em `documento.blocos`); vazio para o que não é bloco (notas, número da página). */
  blocos: number[];
}

export interface OQueMuda {
  /** Os blocos do texto que mudam (índices em `documento.blocos`): a barra de mel na margem. */
  mudam: number[];
  /** O que fica de fora, com o nome: a frase do menu. */
  ficam: QueFica[];
}

export const NOME_DOS_BLOCOS_COM_SO_ESTE = "Blocos com “só este”";

/** Os blocos que começam com um título de nível 1 sem número. */
const COM_TITULO_SEM_NUMERO = ["referencias", "depois.glossario", "depois.indice", "depois.apendice", "depois.anexo"];

/** O elemento tem valor próprio na propriedade (no modelo ou nas escolhas), mesmo "como no texto". */
const temValorProprio = (base: ModeloResolvido, escolhas: Escolhas, elemento: string, propriedade: string) => base.valores.get(elemento)?.has(propriedade) || chaveNoElemento(escolhas, elemento, propriedade) !== undefined;

/**
 * O que muda e o que fica numa mudança da propriedade, pelo alcance escolhido. `ficam` traz também o que está em volta
 * do texto e não é bloco (as notas, o número da página, a linha da fonte), com `blocos` vazio: a frase do menu olha só
 * quem tem blocos no texto. "Iguais" e "só este" também valem para a posição do título e da figura.
 */
export function oQueMuda(base: ModeloResolvido, escolhas: Escolhas, documento: Documento, alcance: Alcance, propriedade: PropriedadeDoAlcance | "posição"): OQueMuda {
  if (alcance.tipo === "só este") return { mudam: [...alcance.blocos], ficam: [] };
  const inicio = fimDaAbertura(documento.blocos);
  const doTexto: Array<{ i: number; elemento: string; soEste: boolean }> = [];
  documento.blocos.forEach((b, i) => {
    const elemento = i >= inicio ? elementoDoBloco(b as never) : undefined;
    if (elemento) doTexto.push({ i, elemento, soEste: temNoBloco(excecoesDe(b), propriedade) });
  });
  const ficam = new Map<string, QueFica>();
  const ficar = (elemento: string, nome: string, i?: number) => {
    if (!ficam.has(elemento)) ficam.set(elemento, { elemento, nome, blocos: [] });
    if (i !== undefined) ficam.get(elemento)!.blocos.push(i);
  };
  const mudam: number[] = [];

  if (alcance.tipo === "iguais") {
    for (const { i, elemento, soEste } of doTexto) {
      const linha = linhagem(elemento).map((e) => e.id);
      const ate = linha.indexOf(alcance.elemento);
      if (ate < 0) continue;
      // Um elemento de baixo com valor próprio (o Quadro, na tabela) não acompanha o de cima.
      const proprio = linha.slice(0, ate).find((e) => temValorProprio(base, escolhas, e, propriedade));
      if (soEste) ficar("só este", NOME_DOS_BLOCOS_COM_SO_ESTE, i);
      else if (proprio) ficar(proprio, nomeDe(proprio), i);
      else mudam.push(i);
    }
    // O título da lista de referências (e o do glossário, do índice, do apêndice e do anexo) é um título de nível 1 sem
    // número: o tamanho do Título 1 chega a ele (conferido no PDF).
    if (propriedade === "tamanho" && (alcance.elemento === "titulos" || alcance.elemento === "titulos.nivel1")) {
      for (const { i, elemento } of doTexto) if (COM_TITULO_SEM_NUMERO.includes(elemento)) mudam.push(i);
      mudam.sort((a, b) => a - b);
    }
    return { mudam, ficam: [...ficam.values()] };
  }
  if (propriedade === "posição") return { mudam, ficam: [] };

  const agora = comAsEscolhas(base, escolhas);
  const textoAgora = valorEfetivo(agora, "texto", propriedade);
  // No alinhamento, o título, a figura e a tabela não contam: o alinhamento do texto não chega a eles.
  const conta = (elemento: string) => propriedade !== "alinhamento" || !semOAlinhamentoDoTexto(elemento);

  if (alcance.tipo === "trabalho todo") {
    for (const { i, elemento, soEste } of doTexto) {
      if (!conta(elemento)) continue;
      if (soEste) ficar("só este", NOME_DOS_BLOCOS_COM_SO_ESTE, i);
      else {
        const q = quemManda(base, escolhas, propriedade, elemento, textoAgora);
        if (q.estado === "segue") mudam.push(i);
        else ficar(q.elemento, nomeDe(q.elemento), i);
      }
    }
    for (const elemento of elementosComValor(base, escolhas, propriedade)) {
      if (!conta(elemento)) continue;
      const estado = estadoNoElemento(base, escolhas, propriedade, elemento, textoAgora);
      if (estado && estado !== "segue") ficar(elemento, nomeDe(elemento));
    }
  } else if (alcance.tipo === "citação acompanha") {
    const grupo = new Set<string>(grupoDaCitacao(base, propriedade));
    for (const { i, elemento } of doTexto) {
      if (grupo.has(elemento)) mudam.push(i);
      else {
        const fora = FORA_DO_GRUPO.find((f) => linhagem(elemento).some((e) => e.id === f));
        if (fora) ficar(fora, nomeDe(fora), i);
      }
    }
    for (const f of FORA_DO_GRUPO) ficar(f, nomeDe(f));
  } else {
    const grupo = new Set<string>(grupoDaCitacao(base, propriedade));
    const daPessoa = elementosIgualaveis(escolhas, propriedade);
    const comOTitulo1 = propriedade === "tamanho" && daPessoa.some((e) => e === "titulos" || e === "titulos.nivel1");
    for (const { i, elemento, soEste } of doTexto) {
      // O título de nível 1 sem número (o da lista de referências) muda com o Título 1, mesmo que a lista fique.
      if (comOTitulo1 && COM_TITULO_SEM_NUMERO.includes(elemento)) mudam.push(i);
      else if (grupo.has(elemento)) ficar(elemento, nomeDe(elemento), i);
      else if (soEste || linhagem(elemento).some((e) => daPessoa.includes(e.id))) mudam.push(i);
    }
    for (const e of grupo) ficar(e, nomeDe(e));
  }
  return { mudam, ficam: [...ficam.values()] };
}

/** Os elementos que a pessoa mudou em "Iguais" na propriedade e que o "Igualar" desfaz, na ordem das escolhas. */
function elementosIgualaveis(escolhas: Escolhas, propriedade: string): string[] {
  const saida: string[] = [];
  for (const k of Object.keys(escolhas)) {
    const d = destinoDaEscolha(k);
    if (d && normalizar(d.propriedade) === normalizar(propriedade) && elementoPeloId(d.elemento) && igualaveis(d.elemento) && !saida.includes(d.elemento)) saida.push(d.elemento);
  }
  return saida;
}

// ---------------------------------------------------------------------------
// f) O que o "Igualar" desfaz

/** O nome do elemento no menu: os níveis de título se chamam "Título 1", como no campo do tipo (no modelo, "Nível 1"). */
export function nomeNoMenu(elemento: string): string {
  const nivel = /^titulos\.nivel(\d)$/.exec(elemento)?.[1];
  if (nivel) return `Título ${nivel}`;
  if (elemento === "titulos") return "Títulos";
  if (elemento === "ilustracoes.tabela") return "Tabela";
  if (elemento === "ilustracoes.tabela.quadro") return "Quadro";
  return nomeDe(elemento);
}

export interface OQueIgualar {
  /** Os elementos que a pessoa mudou em "Iguais" ("Título 1"), mesmo sem bloco no texto ainda. */
  elementos: Array<{ elemento: string; nome: string }>;
  /** Quantos blocos do texto têm "só este" na propriedade (fora do grupo da citação longa). */
  blocosSoEste: number;
  /** Há o que igualar (o botão aparece). */
  ha: boolean;
}

/**
 * O que o "Igualar" desfaz: os elementos mudados em "Iguais" (pelo nome do menu) e quantos blocos têm "só este". Um
 * Título 1 mudado num texto que ainda não tem título 1 dá zero blocos, mas há o que igualar.
 */
export function oQueIgualar(base: ModeloResolvido, escolhas: Escolhas, documento: Documento, propriedade: PropriedadeDoAlcance): OQueIgualar {
  const grupo = new Set<string>(grupoDaCitacao(base, propriedade));
  const elementos = elementosIgualaveis(escolhas, propriedade).map((elemento) => ({ elemento, nome: nomeNoMenu(elemento) }));
  const inicio = fimDaAbertura(documento.blocos);
  let blocosSoEste = 0;
  documento.blocos.forEach((b, i) => {
    const elemento = i >= inicio ? elementoDoBloco(b as never) : undefined;
    if (elemento && !grupo.has(elemento) && temNoBloco(excecoesDe(b), propriedade)) blocosSoEste++;
  });
  return { elementos, blocosSoEste, ha: elementos.length > 0 || blocosSoEste > 0 };
}
