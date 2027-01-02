// O "só este" e o "todos os iguais" (decisões 2 e 5 da v2, etapa 2).
//
// Uma exceção vale só para um bloco do texto (este parágrafo, este título) e
// fica guardada no próprio bloco, no documento: { "alinhamento": "centralizado" }.
// "Todos os iguais" muda o elemento inteiro (todos os parágrafos, todos os
// títulos de nível 2) e vai para as escolhas do trabalho, como as Escolhas do
// autor: "Parágrafo › alinhamento": "centralizado".
//
// O valor que vale para um bloco segue esta ordem:
//   1. a exceção do bloco ("só este");
//   2. o elemento do bloco (Parágrafo, Títulos › Nível 2);
//   3. o elemento de cima (Títulos, depois Texto).
// Os passos 2 e 3 já somam as camadas Em branco › norma › este trabalho.
//
// Mudar um valor que a norma fixa é permitido, com aviso (decisão do
// Francisco, 24/11/2026): o trabalho sai da norma naquele ponto.

import type { Bloco, Excecoes } from "../documento/modelo";
import { listarComE, normalizar } from "../perfis/texto";
import { caminho, elemento as definicaoDoElemento, propriedade as definicaoDaPropriedade, SEGUEM_O_TEXTO } from "./elementos";
import { aplicarAjustes } from "./ajustes";
import { deOndeVem, propriedadeNoTexto, valorEfetivo } from "./herdar";
import { NOME_DO_EM_BRANCO, type ModeloResolvido, type ValorNoModelo } from "./tipos";
import { COMO_NO_TEXTO, ehComoNoTexto } from "./valores";
import type { Valor } from "../perfis/tipos";

/** 3n-2a (ideia 18): o lugar da identificação e os alinhamentos da legenda valem "só esta". */
const DA_LEGENDA = ["lugar da identificação", "alinhamento da identificação", "alinhamento da fonte"];

/**
 * As propriedades que um bloco pode ter como exceção, pelo elemento de cima
 * (Parágrafo ou Títulos). São as da janelinha do ⚙; o painel completo (etapa 3)
 * vai abrir mais. Toda exceção daqui tem efeito no PDF.
 */
const PROPRIEDADES_COM_EXCECAO: Record<string, readonly string[]> = {
  // 3n-2c (ideia 15): o espaço antes e depois de um parágrafo só.
  // R6k-3: o tamanho de um parágrafo só (a letra continua a do trabalho).
  paragrafo: ["entrelinha", "alinhamento", "recuo da primeira linha", "espaço antes", "espaço depois", "tamanho"],
  // 3n-2c (ideia 16): o tamanho de um título só.
  titulos: ["destaque", "posição", "numerar sozinho", "maiúsculas sozinho", "página nova", "tamanho"],
  // Etapa 3b: a citação longa (revistas pedem outro recuo, outro tamanho...).
  citacaoLonga: ["tamanho", "entrelinha", "recuo à esquerda", "recuo dos parágrafos seguintes", "espaço antes", "espaço depois", "alinhamento"],
  // Etapa 3a: os blocos da abertura que não ocupam a folha inteira podem ficar sem página nova.
  "abertura.agradecimentos": ["página nova"],
  "abertura.resumo": ["página nova"],
  "abertura.sumario": ["página nova"],
  // Etapa 3c: cada peça da capa e da folha de rosto, "só esta peça".
  "abertura.pecas": ["posição", "afastar", "espaço antes", "destaque", "tamanho"],
  "abertura.pecas.logo": ["posição", "afastar", "espaço antes", "largura", "largura da segunda logo"],
  // A nota do autor (etapa 3h): o rótulo e os parágrafos têm a forma deles; muda o lugar e o tamanho.
  "abertura.pecas.notaDoAutor": ["posição", "afastar", "espaço antes", "tamanho"],
  // A banca (etapa 3j): o rótulo e os membros têm a forma deles; muda o lugar e o tamanho, como a nota do autor.
  "abertura.pecas.banca": ["posição", "afastar", "espaço antes", "tamanho"],
  // Etapa 3d: o que a régua do Word deixa fazer à mão numa lista, numa figura,
  // numa tabela ou numa nota só. (As bordas linha a linha da tabela são da 3f.)
  // R6k-3: e o tamanho de uma lista só (o marcador, as sub-listas e os parágrafos seguintes de um item vão junto).
  listas: ["marcador em sequência", "marcador sem sequência", "marcador da sub-lista", "recuo à esquerda", "recuo a mais da sub-lista", "entrelinha", "alinhamento", "tamanho"],
  "ilustracoes.figura": ["posição", "lugar na página", "espaço antes", "espaço depois", ...DA_LEGENDA],
  "ilustracoes.tabela": ["posição", "espaço antes", "espaço depois", "fios", "alinhamento das células", "destaque do cabeçalho", "largura", "tabela curta", "entrelinha", "tamanho", ...DA_LEGENDA],
  // Etapa 3l-1: o quadro feito como tabela aceita o mesmo "só este" da tabela.
  "ilustracoes.tabela.quadro": ["posição", "espaço antes", "espaço depois", "fios", "alinhamento das células", "destaque do cabeçalho", "largura", "tabela curta", "entrelinha", "tamanho", ...DA_LEGENDA],
  // R27d-1: o destaque é um só no trabalho.
  "ilustracoes.codigo": ["espaço antes", "espaço depois", ...DA_LEGENDA],
  "ilustracoes.algoritmo": ["espaço antes", "espaço depois", ...DA_LEGENDA],
  nota: ["tamanho", "entrelinha"],
  // Etapa 3g: a página nova das listas da abertura, da lista de referências e
  // das partes depois do texto (Delete na linha "Página nova" do editor).
  "abertura.listas.ilustracoes": ["página nova"],
  "abertura.listas.tabelas": ["página nova"],
  // Etapa 3j: as listas de siglas e de símbolos (podem ficar na mesma página da
  // lista anterior). O título repetido no começo do texto só tinha "só este" até
  // a versão 54 do arquivo: fica aqui para a conversão ler esses trabalhos (R14h).
  "abertura.listas.siglas": ["página nova"],
  "abertura.listas.simbolos": ["página nova"],
  "titulos.repetido": ["repetir no começo do texto"],
  referencias: ["página nova"],
  "depois.glossario": ["página nova"],
  "depois.indice": ["página nova"],
  "depois.apendice": ["página nova"],
  "depois.anexo": ["página nova"],
};

/** O elemento da nota de rodapé: a nota não é um bloco (fica no meio do texto), mas também aceita "só esta". */
export const ELEMENTO_DA_NOTA = "nota";

/**
 * O elemento do Quadro feito como tabela (etapa 3l-1): herda tudo da Tabela e
 * muda o que o quadro tem de próprio (os fios, que fecham as laterais).
 */
export const ELEMENTO_DO_QUADRO = "ilustracoes.tabela.quadro";

/** O elemento da árvore de um bloco do texto que aceita exceções (todos, menos a quebra). */
export function elementoDoBloco(b: Bloco): string | undefined {
  switch (b.tipo) {
    case "paragrafo":
      return "paragrafo";
    case "citacaoLonga":
      return "citacaoLonga";
    case "titulo":
      return `titulos.nivel${b.nivel}`;
    case "lista":
      return "listas";
    case "figura":
      return "ilustracoes.figura";
    case "tabela":
      return b.especie === "quadro" ? ELEMENTO_DO_QUADRO : "ilustracoes.tabela";
    case "codigo":
      return "ilustracoes.codigo";
    case "algoritmo":
      return "ilustracoes.algoritmo";
    case "referencias":
      return "referencias";
    case "glossario":
      return "depois.glossario";
    case "indice":
      return "depois.indice";
    case "apendice":
      return "depois.apendice";
    case "anexo":
      return "depois.anexo";
    default:
      return undefined;
  }
}

/** As propriedades que o elemento aceita como exceção, com o nome escrito como na árvore. */
export function propriedadesComExcecao(elemento: string): readonly string[] {
  // As peças da página de título (etapa 3h) aceitam o mesmo que as da capa.
  const peca = elemento.startsWith("abertura.paginaDeTitulo.pecas.") ? elemento.replace("abertura.paginaDeTitulo.pecas.", "abertura.pecas.") : elemento;
  const grupo = peca.startsWith("titulos.nivel")
    ? "titulos"
    : peca.startsWith("abertura.pecas.") && peca !== "abertura.pecas.logo" && peca !== "abertura.pecas.notaDoAutor" && peca !== "abertura.pecas.banca"
      ? "abertura.pecas"
      : peca;
  return PROPRIEDADES_COM_EXCECAO[grupo] ?? [];
}

/** O nome da propriedade como na árvore ("Alinhamento" → "alinhamento"), se ela aceita exceção. */
function nomeAceito(elemento: string, nome: string): string | undefined {
  const n = normalizar(nome);
  return propriedadesComExcecao(elemento).find((p) => normalizar(p) === n);
}

/** Quem diz o valor de onde vem: "este bloco", "este trabalho" ou o nome do modelo. */
export const DE_ESTE_BLOCO = "este bloco";
export const ORIGEM_DA_EXCECAO = "só este";

/**
 * R6k-3: no "só este" de um bloco, o tamanho e a entrelinha não aceitam "como no texto" (para o bloco seguir o
 * elemento, basta tirar a exceção). Os recuos continuam aceitando, como antes.
 */
const comoNoTextoRecusado = (propriedade: string, valor: Valor) => SEGUEM_O_TEXTO.has(propriedade) && ehComoNoTexto(valor);
const ERRO_DO_COMO_NO_TEXTO = (propriedade: string) => `“${COMO_NO_TEXTO}” não vale no “só este” de “${propriedade}”: para seguir o texto, tire a exceção.`;

/**
 * Confere as exceções de um bloco, como vêm do arquivo. Devolve as exceções
 * com os valores escritos do jeito do Apud ("1,5", "centralizado"), ou o
 * motivo do erro. Lista vazia vira undefined (o bloco fica sem o campo).
 */
export function conferirExcecoes(elemento: string, v: unknown): { ok: true; excecoes?: Excecoes } | { ok: false; erro: string } {
  if (typeof v !== "object" || v === null || Array.isArray(v)) return { ok: false, erro: "as exceções do bloco estão estragadas" };
  const saida: Excecoes = {};
  for (const [nome, escrito] of Object.entries(v)) {
    const aceito = nomeAceito(elemento, nome);
    if (!aceito) return { ok: false, erro: `“${nome}” não pode ser uma exceção de ${caminho(elemento)}` };
    if (typeof escrito !== "string") return { ok: false, erro: `a exceção “${nome}” está estragada` };
    const lido = definicaoDaPropriedade(elemento, aceito)!.tipo.ler(escrito, aceito);
    if (!lido.ok) return { ok: false, erro: lido.erro };
    if (comoNoTextoRecusado(aceito, lido.valor)) return { ok: false, erro: ERRO_DO_COMO_NO_TEXTO(aceito) };
    saida[aceito] = lido.texto;
  }
  return { ok: true, ...(Object.keys(saida).length ? { excecoes: saida } : {}) };
}

/**
 * As exceções de `v` que o elemento aceita, cada uma com valor certo; as
 * outras saem. Serve ao editor: um bloco que muda de tipo (parágrafo para
 * título) fica só com as exceções que o elemento novo aceita. Undefined
 * quando não sobra nenhuma.
 */
export function excecoesQueValem(elemento: string, v: unknown): Excecoes | undefined {
  if (typeof v !== "object" || v === null || Array.isArray(v)) return undefined;
  const saida: Excecoes = {};
  for (const [nome, escrito] of Object.entries(v)) {
    const c = typeof escrito === "string" ? conferirExcecoes(elemento, { [nome]: escrito }) : undefined;
    if (c?.ok && c.excecoes) Object.assign(saida, c.excecoes);
  }
  return Object.keys(saida).length ? saida : undefined;
}

/** A exceção do bloco como um valor do modelo (para a herança e para mostrar de onde vem). */
function valorDaExcecao(elemento: string, propriedade: string, escrito: string): ValorNoModelo | undefined {
  const def = definicaoDaPropriedade(elemento, propriedade);
  if (!def) return undefined;
  const lido = def.tipo.ler(escrito, propriedade);
  if (!lido.ok) return undefined;
  return { valor: lido.valor, texto: lido.texto, origem: ORIGEM_DA_EXCECAO, situacao: { tipo: "confirmada" }, de: DE_ESTE_BLOCO };
}

/** A exceção que o bloco tem para a propriedade (o nome já normalizado), se tem. */
function excecaoDe(excecoes: Excecoes | undefined, propriedade: string): string | undefined {
  if (!excecoes) return undefined;
  const n = normalizar(propriedade);
  const chave = Object.keys(excecoes).find((k) => normalizar(k) === n);
  return chave === undefined ? undefined : excecoes[chave];
}

/**
 * O valor que vale para um bloco: a exceção dele, senão o do elemento, senão o
 * de um elemento de cima. Um recuo "como no texto" vira o recuo do Texto
 * (`propriedadeNoTexto`).
 */
export function valorNoBloco(modelo: ModeloResolvido, elemento: string, propriedade: string, excecoes?: Excecoes): ValorNoModelo | undefined {
  const escrito = excecaoDe(excecoes, propriedade);
  const daExcecao = escrito === undefined ? undefined : valorDaExcecao(elemento, propriedade, escrito);
  if (!daExcecao) return valorEfetivo(modelo, elemento, propriedade);
  if (daExcecao.valor.tipo === "opcao" && daExcecao.valor.valor === COMO_NO_TEXTO) {
    const doTexto = valorEfetivo(modelo, "texto", propriedadeNoTexto(propriedade));
    return doTexto && { ...doTexto, origem: ORIGEM_DA_EXCECAO, de: DE_ESTE_BLOCO };
  }
  return daExcecao;
}

/** De onde vem o valor que vale para o bloco. */
export type Procedencia =
  | { tipo: "bloco" }
  /** `elemento`: onde o valor está na árvore (o próprio ou um de cima); `de`: o modelo, ou "este trabalho". */
  | { tipo: "elemento"; elemento: string; de: string };

export function deOndeVemNoBloco(modelo: ModeloResolvido, elemento: string, propriedade: string, excecoes?: Excecoes): Procedencia | undefined {
  if (excecaoDe(excecoes, propriedade) !== undefined) return { tipo: "bloco" };
  const onde = deOndeVem(modelo, elemento, propriedade);
  const v = onde && modelo.valores.get(onde)?.get(propriedade);
  return onde && v ? { tipo: "elemento", elemento: onde, de: v.de } : undefined;
}

/** A procedência em palavras, para a janelinha: "Só neste título", "Do modelo ABNT (Texto)". */
export function descreverProcedencia(p: Procedencia, bloco: "parágrafo" | "título" | "citação longa" | "lista" | "figura" | "tabela" | "nota" | "código" | "algoritmo" | "lista de referências" | "glossário" | "índice" | "apêndice" | "anexo"): string {
  if (p.tipo === "bloco") return `Só ${["citação longa", "lista", "figura", "tabela", "nota", "lista de referências"].includes(bloco) ? "nesta" : "neste"} ${bloco}`;
  const onde = definicaoDoElemento(p.elemento).nome;
  if (p.de === "este trabalho") return `Deste trabalho (${onde})`;
  // O modelo Em branco, de onde o da pessoa herda o que a norma não diz, não é um modelo que ela escolheu: nunca aparece (17e-A).
  return p.de === NOME_DO_EM_BRANCO ? `Do modelo (${onde})` : `Do modelo ${p.de} (${onde})`;
}

// ---------------------------------------------------------------------------
// Valor fixo pela norma

/**
 * A origem de um valor só com a norma, para os avisos (17b, item 16 da revisão):
 * “NBR 14724:2024 (UFV 2026)” vira “NBR 14724:2024”. O que vem entre parênteses
 * no fim é a anotação de quem conferiu (a faculdade, o guia), que a pessoa não
 * entende; a origem inteira continua no “O que a norma diz” e no painel.
 */
export function soANorma(origem: string): string {
  return origem.replace(/\s*\([^()]*\)\s*$/, "").trim() || origem;
}

/**
 * O aviso de quando o valor novo sai da norma: o valor que vale hoje é fixo
 * (confirmado) e foi dado por uma norma (não pelo Em branco, que é só o ponto
 * de partida). Undefined quando não há o que avisar.
 */
export function avisoDeNorma(modelo: ModeloResolvido, atual: ValorNoModelo | undefined, textoNovo: string): string | undefined {
  if (!atual || atual.situacao.tipo !== "confirmada") return undefined;
  if (atual.de === DE_ESTE_BLOCO || atual.de === "este trabalho") return undefined;
  if (atual.de === modelo.cadeia[0]?.nome) return undefined;
  if (normalizar(atual.texto) === normalizar(textoNovo)) return undefined;
  return `A ${atual.de} pede “${atual.texto}” (${soANorma(atual.origem)}). Com “${textoNovo}”, o trabalho sai da norma neste ponto.`;
}

/**
 * O aviso de quando o valor novo fica fora das opções que a norma oferece (a
 * APA põe o título curto no cabeçalho "só no modo profissional" ou "sempre").
 * Undefined quando ele é uma das opções, ou quando o valor não é uma escolha.
 */
export function avisoDeEscolha(atual: ValorNoModelo | undefined, textoNovo: string): string | undefined {
  if (!atual || atual.situacao.tipo !== "escolha") return undefined;
  if (atual.situacao.opcoes.some((o) => normalizar(o) === normalizar(textoNovo))) return undefined;
  return `A ${atual.de} oferece ${listarComE(atual.situacao.opcoes)}. Com “${textoNovo}”, o trabalho sai da norma neste ponto.`;
}

// ---------------------------------------------------------------------------
// Mudar: "só este" e "todos os iguais"

export type Mudanca<T> = { ok: true; resultado: T; aviso?: string } | { ok: false; erro: string };

/** Lê o valor que a pessoa escolheu pelo tipo da propriedade. */
function lerValorNovo(elemento: string, propriedade: string, escrito: string): { ok: true; nome: string; texto: string } | { ok: false; erro: string } {
  const def = definicaoDaPropriedade(elemento, propriedade);
  if (!def) return { ok: false, erro: `${caminho(elemento)} não tem “${propriedade}”.` };
  const lido = def.tipo.ler(escrito, def.nome);
  return lido.ok ? { ok: true, nome: def.nome, texto: lido.texto } : { ok: false, erro: lido.erro };
}

/**
 * "Só este": põe (ou troca) a exceção de um bloco. Um valor igual ao do
 * elemento não vira exceção: a que havia sai (o bloco volta a seguir o elemento).
 * `modelo` é o do trabalho, já com as escolhas dele.
 */
export function mudarSoEste(modelo: ModeloResolvido, elemento: string, excecoes: Excecoes | undefined, propriedade: string, escrito: string): Mudanca<Excecoes | undefined> {
  const aceito = nomeAceito(elemento, propriedade);
  if (!aceito) {
    const possiveis = propriedadesComExcecao(elemento);
    return { ok: false, erro: possiveis.length ? `Só este: dá para mudar ${listarComE([...possiveis])}.` : `${caminho(elemento)} ainda não aceita “só este”.` };
  }
  const lido = lerValorNovo(elemento, aceito, escrito);
  if (!lido.ok) return lido;
  if (SEGUEM_O_TEXTO.has(aceito) && normalizar(lido.texto) === COMO_NO_TEXTO) return { ok: false, erro: ERRO_DO_COMO_NO_TEXTO(aceito) };
  const doElemento = valorEfetivo(modelo, elemento, aceito);
  const novas: Excecoes = { ...(excecoes ?? {}) };
  for (const k of Object.keys(novas)) if (normalizar(k) === normalizar(aceito)) delete novas[k];
  if (!doElemento || normalizar(doElemento.texto) !== normalizar(lido.texto)) novas[aceito] = lido.texto;
  const resultado = Object.keys(novas).length ? novas : undefined;
  const aviso = resultado?.[aceito] !== undefined ? avisoDeNorma(modelo, doElemento, lido.texto) : undefined;
  return { ok: true, resultado, ...(aviso ? { aviso } : {}) };
}

/** "Voltar ao modelo": tira a exceção de uma propriedade. */
export function tirarExcecao(excecoes: Excecoes | undefined, propriedade: string): Excecoes | undefined {
  if (!excecoes) return undefined;
  const novas = Object.fromEntries(Object.entries(excecoes).filter(([k]) => normalizar(k) !== normalizar(propriedade)));
  return Object.keys(novas).length ? novas : undefined;
}

/** A chave de uma escolha do trabalho: "Parágrafo › alinhamento", "Títulos › Nível 2 › destaque"; uma regra de citação, só o nome ("estilo, prenomes"). */
export function chaveDaEscolha(elemento: string, propriedade: string): string {
  if (elemento === "citacoes") return propriedade;
  return `${caminho(elemento)} › ${propriedade}`;
}

/**
 * "Todos os iguais": muda o elemento inteiro neste trabalho, nas escolhas do
 * trabalho (até a etapa 4 trazer "Salvar como modelo"). `base` é o modelo do
 * trabalho sem as escolhas (a cópia do arquivo): um valor igual ao do modelo
 * apaga a escolha, em vez de guardar uma escolha que não muda nada.
 */
export function mudarTodos(
  base: ModeloResolvido,
  ajustes: Record<string, string>,
  elemento: string,
  propriedade: string,
  escrito: string,
): Mudanca<Record<string, string>> {
  const lido = lerValorNovo(elemento, propriedade, escrito);
  if (!lido.ok) return lido;
  const chave = chaveDaEscolha(elemento, lido.nome);
  const doModelo = valorEfetivo(base, elemento, lido.nome);
  const novos = Object.fromEntries(Object.entries(ajustes).filter(([k]) => normalizar(k) !== normalizar(chave)));
  const igual = doModelo && normalizar(doModelo.texto) === normalizar(lido.texto);
  if (!igual) novos[chave] = lido.texto;
  // O valor do modelo, com o elemento de cima mudado pela pessoa ("Trabalho todo" em 1,15 e "Iguais" em 1,5): sem a
  // escolha escrita, o elemento seguiria o de cima, e o pedido não faria nada (R17e).
  else if (Object.keys(novos).length) {
    const vale = (escolhas: Record<string, string>) => {
      const { modelo } = aplicarAjustes(base, escolhas);
      const v = modelo && valorEfetivo(modelo, elemento, lido.nome);
      return v && normalizar(v.texto);
    };
    const agora = vale(novos);
    const escrita = { ...novos, [chave]: lido.texto };
    if (agora !== undefined && agora !== normalizar(lido.texto) && vale(escrita) === normalizar(lido.texto)) novos[chave] = lido.texto;
  }
  const aviso = igual ? undefined : (avisoDeNorma(base, doModelo, lido.texto) ?? avisoDeEscolha(doModelo, lido.texto));
  return { ok: true, resultado: novos, ...(aviso ? { aviso } : {}) };
}
