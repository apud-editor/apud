// O estilo CSL importado de uma revista ou universidade (parte 4a-3, decisões
// 9, 10, 16 e 17 da V2).
//
// Os estilos do Apud (modelos/estilos/abnt.csl e apa.csl) vêm no programa. Um
// estilo importado (um dos cerca de 10 mil do Zotero, ou o arquivo .csl que a
// revista manda) vem com o modelo: o modelo da pessoa guarda o estilo e, se ele
// for dependente, o estilo "pai" (arquivo .apudmodelo); o trabalho guarda uma
// cópia dos dois junto com a cópia do modelo (.apud), para abrir igual mesmo
// sem o modelo.
//
// Um estilo dependente (cerca de 8 mil dos do Zotero) não tem a forma: só o
// nome da revista e o endereço do estilo pai (`<link rel="independent-parent">`).
// Quem monta é o pai, achado pelo código dele (`<id>`).
//
// Aceitam-se os estilos com a citação no texto (autor e data, numérico, autor e
// página) e, desde a 14d-3, os estilos de notas (class="note": o Chicago de
// notas, a ABNT de notas): neles a citação vai numa nota de rodapé montada pelo
// processador, com a numeração das notas do Apud (`ehEstiloDeNotas`).
//
// Este módulo é só leitura de texto, sem o citeproc-js: a conferência dos
// modelos roda na tela, e o processador fica no worker.

/** Um estilo CSL que um modelo leva consigo: o nome do arquivo e o texto, como veio. */
export interface EstiloDoModelo {
  /** O nome do arquivo, como "revista-brasileira-de-ciencias-do-esporte.csl". */
  nome: string;
  conteudo: string;
}

/**
 * Os estilos que vêm no Apud (modelos/estilos/). Um importado não pode ter o
 * nome de um deles. É a única lista (R0c-7, A-M7): a forma dos dados
 * (citacoes/preparar.ts) e as ligações das regras (citacoes/estilos.ts) têm um
 * para cada, e o compilador cobra um estilo novo nas duas.
 */
export const ESTILOS_DO_APUD = ["abnt.csl", "apa.csl"] as const;

/** O nome do arquivo de um estilo do Apud. */
export type EstiloDoApud = (typeof ESTILOS_DO_APUD)[number];

/** É um dos estilos do Apud (e não um importado). */
export const ehEstiloDoApud = (nome: string): nome is EstiloDoApud => (ESTILOS_DO_APUD as readonly string[]).includes(nome);

/** Um estilo pronto: um estilo do Zotero que vem no Apud (14a-2, decisão 16 da V2). */
export interface EstiloPronto {
  /** O nome do arquivo em modelos/estilos/, o mesmo que o estilo ganha ao ser importado do catálogo. */
  nome: string;
  /** O nome para a pessoa. */
  titulo: string;
  /** Num estilo dependente, o arquivo do pai, que também vem no Apud. */
  pai?: string;
}

/**
 * Os estilos prontos (14a-2, escolha do Francisco de 06/12/2026): o Vancouver e
 * o IEEE vêm no Apud e servem a qualquer modelo, sem importar nada. São cópias
 * sem mudança do repositório de estilos do CSL (modelos/LEIA-ME.md) e contam
 * como estilos importados: o processador do Zotero monta a citação e a lista, e
 * o modelo que usa um deles leva uma cópia (`estiloPronto`), como leva o estilo
 * de uma revista. O MLA e o Chicago vão pelo mesmo caminho, depois da V2.
 *
 * O "Vancouver" é o dependente vancouver-nlm.csl (as recomendações do ICMJE)
 * com o pai nlm-citation-sequence.csl: desde jan/2026 o repositório do CSL não
 * tem mais o vancouver.csl independente. Os nomes dos arquivos são os que o
 * estilo ganha ao ser importado do catálogo (`nomeDoEstiloImportado`), para que
 * importar o mesmo estilo dê o mesmo nome.
 */
export const ESTILOS_PRONTOS: readonly EstiloPronto[] = [
  { nome: "vancouver-nlm.csl", titulo: "Vancouver", pai: "nlm-citation-sequence.csl" },
  { nome: "ieee.csl", titulo: "IEEE" },
];

/**
 * Um estilo pronto, pronto para o modelo guardar (`comEstiloImportado`): o
 * estilo e, num dependente, o pai, achados entre os estilos que vêm no Apud.
 */
export function estiloPronto(nome: string, doApud: readonly EstiloDoModelo[]): EstiloImportado | string {
  const pronto = ESTILOS_PRONTOS.find((e) => e.nome === nome);
  if (!pronto) return `${nome} não é um estilo pronto do programa`;
  const texto = (arquivo: string) => doApud.find((e) => e.nome === arquivo)?.conteudo;
  const conteudo = texto(pronto.nome);
  const pai = pronto.pai ? texto(pronto.pai) : undefined;
  if (conteudo === undefined || (pronto.pai && pai === undefined)) return `não achei o estilo ${nome}, que vem no programa`;
  const r = importarEstilo(conteudo, pai);
  return r.ok ? r.estilo : r.erro;
}

/**
 * O Vancouver em português e em espanhol (R27o-5, item 43): o arquivo só diz como escrever a data em inglês ("2016 Mar 23"), e
 * nas outras línguas o processador usava a data por extenso do idioma ("23 de março de 2016;47(4)"). Aqui entra a mesma
 * forma nas duas: o ano, o mês abreviado sem ponto e o dia. É ao montar, e não no arquivo, porque os trabalhos levam uma cópia
 * dele; em inglês, e em outro estilo, nada muda.
 */
export function comAsDatasDoVancouver(csl: string, idioma: string): string {
  const lingua = idioma.slice(0, 2);
  if (!["pt", "es"].includes(lingua) || !/<id>http:\/\/www\.zotero\.org\/styles\/nlm-citation-sequence<\/id>/.test(csl)) return csl;
  if (new RegExp(`<locale\\b[^>]*\\bxml:lang="${lingua}`).test(csl)) return csl;
  const data = `<date form="text" delimiter=" "><date-part name="year"/><date-part name="month" form="short" strip-periods="true"/><date-part name="day"/></date>`;
  return csl.replace("</info>", () => `</info>\n  <locale xml:lang="${lingua}">\n    ${data}\n  </locale>`);
}

/** O nome de um arquivo de estilo: letras, números, ponto, hífen e sublinhado, terminado em .csl. */
export const NOME_DE_ESTILO = /^[\w.-]+\.csl$/i;

/** O que o Apud lê de um estilo CSL. */
export interface FichaDoEstilo {
  /** O código do estilo (`<id>`), como "http://www.zotero.org/styles/apa". */
  id: string;
  /** O nome para a pessoa (`<title>`), como "American Psychological Association 7th edition". */
  titulo: string;
  /** Num estilo dependente: o código do estilo pai. */
  pai?: string;
  /** "in-text" (citação no texto) ou "note" (citação em nota). Num dependente, vem do pai. */
  classe?: string;
  /** O tipo da citação, pela categoria: "author-date", "numeric", "author", "note", "label". */
  formato?: string;
}

const tirarComentarios = (xml: string) => xml.replace(/^﻿/, "").replace(/<!--[\s\S]*?-->/g, "");

const atributo = (etiqueta: string, nome: string) => etiqueta.match(new RegExp(`\\s${nome}="([^"]*)"`))?.[1];

function desfazerEntidades(texto: string): string {
  return texto
    .replace(/&#(\d+);/g, (_, n: string) => String.fromCodePoint(Number(n)))
    .replace(/&#x([0-9a-f]+);/gi, (_, n: string) => String.fromCodePoint(parseInt(n, 16)))
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&apos;/g, "'")
    .replace(/&amp;/g, "&");
}

/**
 * Lê a ficha de um estilo CSL e confere o mínimo para o citeproc-js conseguir
 * usá-lo: a raiz `<style>` do CSL, o código, e a citação e a lista (num
 * independente) ou o endereço do pai (num dependente). Devolve o motivo
 * quando o arquivo não serve.
 */
export function fichaDoEstilo(conteudo: string): FichaDoEstilo | string {
  const xml = tirarComentarios(conteudo);
  const raiz = xml.match(/<style\b[^>]*>/)?.[0];
  if (!raiz || !/xmlns="http:\/\/purl\.org\/net\/xbiblio\/csl"/.test(raiz)) {
    return "o arquivo não é um estilo CSL (o formato de estilos do Zotero e do Mendeley)";
  }
  const info = xml.match(/<info>([\s\S]*?)<\/info>/)?.[1];
  const id = info?.match(/<id>\s*([^<]*?)\s*<\/id>/)?.[1];
  if (!info || !id) return "o estilo está incompleto: falta o código dele (<id>)";
  const titulo = desfazerEntidades(info.match(/<title>\s*([^<]*?)\s*<\/title>/)?.[1] ?? "") || id;
  const formato = info.match(/<category\b[^>]*\bcitation-format="([^"]*)"/)?.[1];
  const ligacaoAoPai = [...info.matchAll(/<link\b[^>]*>/g)].map((m) => m[0]).find((l) => atributo(l, "rel") === "independent-parent");
  if (ligacaoAoPai) {
    const pai = atributo(ligacaoAoPai, "href");
    if (!pai) return "o estilo é dependente, mas não diz de qual estilo ele depende";
    return { id: desfazerEntidades(id), titulo, pai: desfazerEntidades(pai), ...(formato ? { formato } : {}) };
  }
  const classe = atributo(raiz, "class");
  if (classe !== "in-text" && classe !== "note") return "o estilo está incompleto: não diz se a citação vai no texto ou em nota (class)";
  if (!/<citation\b/.test(xml)) return "o estilo está incompleto: falta a forma da citação (<citation>)";
  if (!/<bibliography\b/.test(xml)) return "o estilo não monta lista de referências (só a citação), e o programa precisa dela";
  return { id: desfazerEntidades(id), titulo, classe, ...(formato ? { formato } : {}) };
}

/**
 * O nome do arquivo de um estilo importado, tirado do código: o fim do
 * endereço ("http://www.zotero.org/styles/apa" vira "apa.csl"). Se ele for o
 * nome de um estilo do Apud, ganha "-importado" ("apa-importado.csl"): a APA
 * do Zotero e a do Apud não são o mesmo estilo (os dados vão em formas
 * diferentes, e só a do Apud tem as marcas das regras).
 */
export function nomeDoEstiloImportado(ficha: Pick<FichaDoEstilo, "id">): string {
  const fim = ficha.id.replace(/[/#?]+$/, "").split(/[/#?]/).pop() ?? "";
  const base =
    fim
      .normalize("NFD")
      .replace(/[̀-ͯ]/g, "")
      .toLowerCase()
      .replace(/\.csl$/, "")
      .replace(/[^a-z0-9._-]+/g, "-")
      .replace(/^[-.]+|[-.]+$/g, "") || "estilo";
  const nome = `${base}.csl`;
  return ehEstiloDoApud(nome) ? `${base}-importado.csl` : nome;
}

/**
 * O estilo que monta é de notas (class="note", 14d-3): a citação vai numa nota
 * de rodapé. `csl` é o estilo que monta (num dependente, o pai).
 */
export function ehEstiloDeNotas(csl: string): boolean {
  const raiz = tirarComentarios(csl).match(/<style\b[^>]*>/)?.[0];
  return !!raiz && atributo(raiz, "class") === "note";
}

/** O estilo importado e, num dependente, o pai: o que o modelo guarda. */
export interface EstiloImportado {
  /** O nome do arquivo do estilo, que vai na regra "estilo csl". */
  nome: string;
  ficha: FichaDoEstilo;
  /** O estilo e, se ele for dependente, o pai (nessa ordem). */
  estilos: EstiloDoModelo[];
}

/**
 * Importa um estilo CSL (o arquivo que a revista manda, ou um do catálogo do
 * Zotero, 4b): confere o estilo e, se ele for dependente, o pai, e recusa,
 * explicando, o arquivo que não serve.
 */
export function importarEstilo(conteudo: string, pai?: string): { ok: true; estilo: EstiloImportado } | { ok: false; erro: string } {
  const ficha = fichaDoEstilo(conteudo);
  if (typeof ficha === "string") return { ok: false, erro: ficha };
  const nome = nomeDoEstiloImportado(ficha);
  if (!ficha.pai) return { ok: true, estilo: { nome, ficha, estilos: [{ nome, conteudo }] } };
  if (pai === undefined) return { ok: false, erro: `“${ficha.titulo}” depende de outro estilo (${ficha.pai}), que precisa vir junto` };
  const doPai = fichaDoEstilo(pai);
  if (typeof doPai === "string") return { ok: false, erro: `o estilo de que “${ficha.titulo}” depende não serve: ${doPai}` };
  if (doPai.id !== ficha.pai) return { ok: false, erro: `“${ficha.titulo}” depende de ${ficha.pai}, e não de ${doPai.id}` };
  if (doPai.pai) return { ok: false, erro: `o estilo de que “${ficha.titulo}” depende também é dependente: precisa ser um estilo completo` };
  let nomeDoPai = nomeDoEstiloImportado(doPai);
  if (nomeDoPai === nome) nomeDoPai = nomeDoPai.replace(/\.csl$/, "-pai.csl");
  return { ok: true, estilo: { nome, ficha, estilos: [{ nome, conteudo }, { nome: nomeDoPai, conteudo: pai }] } };
}

// ---------------------------------------------------------------------------
// O estilo que monta a lista

/** O estilo de um modelo, pronto para o citeproc-js: o próprio, ou o pai, num dependente. */
export interface EstiloParaMontar {
  /** O nome do estilo que o modelo escolheu (a regra "estilo csl"). */
  nome: string;
  /** O estilo que monta (num dependente, o texto do pai). */
  conteudo: string;
  /** O estilo é importado (não é um dos do Apud): sem marcas nem ligações. */
  importado: boolean;
}

/**
 * Acha o estilo que o modelo escolheu: entre os que o modelo leva (os
 * importados) e os do Apud. Num dependente, quem monta é o pai, achado pelo
 * código entre os estilos do modelo. Devolve o motivo quando falta algum.
 */
export function estiloParaMontar(nome: string, doModelo: readonly EstiloDoModelo[], doApud: readonly EstiloDoModelo[]): EstiloParaMontar | string {
  if (ehEstiloDoApud(nome)) {
    const estilo = doApud.find((e) => e.nome === nome);
    return estilo ? { nome, conteudo: estilo.conteudo, importado: false } : `não achei o estilo ${nome}, que vem no programa`;
  }
  const estilo = doModelo.find((e) => e.nome === nome) ?? doApud.find((e) => e.nome === nome);
  if (!estilo) return `o estilo ${nome} não está guardado no modelo`;
  const ficha = fichaDoEstilo(estilo.conteudo);
  if (typeof ficha === "string") return `o estilo ${nome} não serve: ${ficha}`;
  if (!ficha.pai) return { nome, conteudo: estilo.conteudo, importado: true };
  // O pai, primeiro entre os do modelo (a cópia guardada vence) e depois entre
  // os do Apud: um modelo escrito à mão pode usar um estilo pronto dependente
  // sem levar a cópia (14a-2).
  const ehOPai = (e: EstiloDoModelo) => {
    const f = fichaDoEstilo(e.conteudo);
    return typeof f !== "string" && f.id === ficha.pai && !f.pai;
  };
  const pai = doModelo.find(ehOPai) ?? doApud.find(ehOPai);
  if (!pai) return `o estilo ${nome} depende de outro (${ficha.pai}), que não está guardado no modelo`;
  return { nome, conteudo: pai.conteudo, importado: true };
}

/**
 * Só os estilos de que o modelo precisa: o escolhido e, num dependente, o pai.
 * Na lista, o último com o mesmo nome vale (o modelo de baixo, por cima dos de
 * cima). Os estilos do Apud não entram: vêm no programa.
 */
export function estilosNecessarios(todos: readonly EstiloDoModelo[], nome: string | undefined): EstiloDoModelo[] {
  if (!nome || ehEstiloDoApud(nome)) return [];
  const porNome = new Map<string, EstiloDoModelo>();
  for (const e of todos) porNome.set(e.nome, e);
  const estilo = porNome.get(nome);
  if (!estilo) return [];
  const ficha = fichaDoEstilo(estilo.conteudo);
  if (typeof ficha === "string" || !ficha.pai) return [estilo];
  const pai = [...porNome.values()].find((e) => {
    const f = fichaDoEstilo(e.conteudo);
    return typeof f !== "string" && f.id === ficha.pai;
  });
  return pai ? [estilo, pai] : [estilo];
}

/**
 * Confere os estilos que um modelo leva (no .apudmodelo e na cópia do .apud):
 * cada um com um nome de arquivo, um texto de estilo CSL e um nome que não é
 * de um estilo do Apud nem se repete. Devolve o motivo do primeiro problema.
 */
export function lerEstilosDoArquivo(v: unknown): EstiloDoModelo[] | string {
  if (!Array.isArray(v)) return "os estilos estão estragados";
  const vistos = new Set<string>();
  const estilos: EstiloDoModelo[] = [];
  for (const e of v) {
    if (typeof e !== "object" || e === null || typeof (e as EstiloDoModelo).nome !== "string" || typeof (e as EstiloDoModelo).conteudo !== "string") {
      return "um dos estilos está estragado";
    }
    const { nome, conteudo } = e as EstiloDoModelo;
    if (!NOME_DE_ESTILO.test(nome)) return `o nome do estilo “${nome}” precisa terminar em .csl`;
    if (ehEstiloDoApud(nome)) return `o estilo “${nome}” tem o nome de um estilo que vem no programa`;
    if (vistos.has(nome)) return `o estilo “${nome}” aparece duas vezes`;
    const ficha = fichaDoEstilo(conteudo);
    if (typeof ficha === "string") return `o estilo “${nome}” está estragado: ${ficha}`;
    vistos.add(nome);
    estilos.push({ nome, conteudo });
  }
  return estilos;
}
