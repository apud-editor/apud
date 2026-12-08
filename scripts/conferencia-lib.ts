// A conferência ABNT ↔ APA (5g-1): um trabalho com todas as formas de citação
// que o Apud tem, trocado de norma pelo mesmo caminho da tela (trocarOModelo,
// src/modelos/norma.ts), e conferido em três coisas:
//   - a ida e volta: ABNT → APA → ABNT dá o mesmo código Typst e o mesmo .apud;
//   - cada norma por si: cada caso sai como o gabarito (testes/conferencia/gabarito.txt);
//   - nada vaza de uma norma para a outra (o "apud" da ABNT na APA, o "&" da APA na ABNT…).
//
// Os casos ficam em scripts/conferencia-casos.ts. Como acrescentar um caso:
// documentos/estado/5g-1.md.
//
// Uso:
//   npm run conferencia              confere com o gabarito e mostra o que mudou
//   npm run conferencia -- --gravar  grava a saída de agora como gabarito. Use só
//                                    depois de conferir a mudança contra a norma.

import { readFileSync } from "node:fs";
import { join } from "node:path";
import { documentoParaTypstComLista } from "../src/conversor/com-lista";
import { escreverArquivo, lerArquivo, type Trabalho } from "../src/arquivos/formato";
import { documentoVazio, type Bloco, type Documento } from "../src/documento/modelo";
import { montarTodas } from "../src/citacoes/todas";
import { trocarOModelo, type Estilo, type NormaDoTrabalho } from "../src/modelos/norma";
import type { ModeloResolvido } from "../src/modelos/tipos";
import { carregarModelo, estilosDoApud, modeloComEstiloDoZotero, modeloComEstiloPronto, PASTA_TESTES } from "./prova-lib";
import { normaDoTrabalho } from "../src/modelos/norma";
import { CASOS, OBRAS, type CasoDaConferencia } from "./conferencia-casos";

export { CASOS, OBRAS, type CasoDaConferencia };

export const PASTA_DA_CONFERENCIA = join(PASTA_TESTES, "conferencia");
export const ARQUIVO_DO_GABARITO = join(PASTA_DA_CONFERENCIA, "gabarito.txt");

/** Os dois modelos que a conferência troca. Os testes os pegam da lista da tela (opcoesDeModelo). */
export interface ModelosDaConferencia {
  abnt: ModeloResolvido;
  apa: ModeloResolvido;
  estilos: Estilo[];
}

/** Os modelos da pasta modelos/ (fora do Vite, num script). */
export function modelosDaPasta(): ModelosDaConferencia {
  return { abnt: carregarModelo("abnt.txt"), apa: carregarModelo("apa.txt"), estilos: estilosDoApud() };
}

/** Marca o começo do texto do caso no código Typst (o que vem antes é o preâmbulo do modelo). */
const COMECO = "Caso da conferência";

/** O trabalho de um caso: as obras de prova, os blocos do caso e a lista de referências no fim. */
export function documentoDoCaso(caso: CasoDaConferencia): Documento {
  const vazio = documentoVazio();
  return {
    ...vazio,
    ...(caso.idioma ? { dados: { ...vazio.dados, idioma: caso.idioma } } : {}),
    ...caso.documento,
    referencias: structuredClone(OBRAS),
    blocos: [{ tipo: "paragrafo", trechos: [{ texto: COMECO }] }, ...structuredClone(caso.blocos), { tipo: "referencias", ...structuredClone(caso.lista ?? {}) }],
  };
}

/** Todos os casos num trabalho só, um depois do outro (como num trabalho de verdade, eles se influenciam: 2020a). */
export function documentoComTodos(): Documento {
  const blocos: Bloco[] = CASOS.flatMap((c) => [{ tipo: "titulo", nivel: 1, trechos: [{ texto: c.nome }] } as Bloco, ...structuredClone(c.blocos)]);
  const extras = CASOS.reduce<Partial<Documento>>((d, c) => ({ ...d, ...c.documento, foraDaLista: [...new Set([...(d.foraDaLista ?? []), ...(c.documento?.foraDaLista ?? [])])] }), {});
  const aMao = Object.assign({}, ...CASOS.map((c) => structuredClone(c.lista?.aMao ?? {})));
  return { ...documentoVazio(), ...extras, referencias: structuredClone(OBRAS), blocos: [...blocos, { tipo: "referencias", ...(Object.keys(aMao).length ? { aMao } : {}) }] };
}

/** Um trabalho começado na ABNT, como o Assistente o cria (telas/trabalho.ts): o modelo e as escolhas. */
export function trabalhoNaAbnt(documento: Documento, modelos: ModelosDaConferencia, ajustes: Trabalho["ajustes"] = {}): Trabalho {
  return { nome: "Conferência ABNT ↔ APA", modelo: modelos.abnt, ajustes, criadoEm: "2026-12-06T00:00:00.000Z", modificadoEm: "2026-12-06T00:00:00.000Z", documento };
}

/**
 * Troca a norma do trabalho pelo caminho da tela e, como quem fecha e abre o
 * programa, grava o .apud e o lê de novo.
 */
export function trocarEReabrir(t: Trabalho, novo: ModeloResolvido, modelos: ModelosDaConferencia): { trabalho: Trabalho; norma: NormaDoTrabalho } {
  const { trabalho } = trocarOModelo(t, novo, modelos.estilos);
  const lido = lerArquivo(escreverArquivo(trabalho), (nome) => [modelos.abnt, modelos.apa].find((m) => m.identificacao.nome === nome));
  if (!lido.ok) throw new Error(`o .apud não abriu depois da troca: ${lido.erro}`);
  // A norma do trabalho reaberto, como a tela a monta ao abrir (lerNorma).
  return trocarOModelo(lido.trabalho, lido.trabalho.modelo, modelos.estilos);
}

/** O código Typst do trabalho na norma (o que vai para o PDF). */
export function codigoDoTrabalho(documento: Documento, norma: NormaDoTrabalho): string {
  return documentoParaTypstComLista(documento, norma.modelo, { csl: norma.csl });
}

/**
 * O texto de um caso como sai no PDF, legível: o código Typst do texto do caso
 * (sem o preâmbulo), com o itálico entre *asteriscos*, o negrito entre
 * **asteriscos**, a citação longa com "> " e a lista de referências no fim.
 */
export function textoDoPdf(codigo: string): string {
  const inicio = codigo.indexOf(COMECO);
  if (inicio < 0) throw new Error("o código não tem o começo do caso");
  let s = codigo.slice(inicio + COMECO.length);
  // A tabela (14c): a identificação, cada linha com as células entre "|" e a fonte.
  s = s.replace(/#block\(above:[^\n]*\n(?:[^\n]*\n)??let grade\(colunas[\s\S]*?\n\}\)+\]?(?=\n|$)/g, (tabela) => tabelaLegivel(tabela).join("\n"));
  // A lista: o título e cada referência.
  s = s.replace(/#pagebreak\(weak: true\)\n#align\(center, heading\([^)]*\)\[([^\]]*)\]\)/g, "\n== $1 ==");
  s = s.replace(/#\{\n(?:\s*(?:set|show) [^\n]*\n)*/g, "");
  s = s.replace(/^\s*block\(par\[(.*)\]\)\s*$/gm, (_, dentro: string) => "- " + dentro);
  s = s.replace(/^\}\s*$/gm, "");
  // A citação longa: o bloco com recuo.
  s = s.replace(/#block\([^\n]*\[\n(?:#set [^\n]*\n)*([\s\S]*?)\n\]\)/g, (_, dentro: string) => dentro.split("\n").map((l) => `> ${l}`).join("\n"));
  s = s.replace(/#metadata\("[^"]*"\)/g, "");
  // As expressões latinas, a numeração e as notas de fim (14d-2): a latina com a forma de outra página,
  // "[nota: Ibid., p. 5. | em outra página: SILVA, 2020, p. 5.]"; a numeração que recomeça; o bloco das notas.
  s = s.replace(/#metadata\(none\)<apud-nota-\d+>/g, "");
  s = s.replace(/#context counter\(footnote\)\.at\(<apud-nota-(\d+)>\)\.first\(\)/g, "{o número da nota $1}");
  s = s.replace(/#counter\(footnote\)\.update\(0\)/g, "(a numeração das notas recomeça)");
  s = s.replace(/#align\(center, heading\(level: 1, numbering: none, outlined: (true|false)\)\[([^\]]*)\]\)/g, (_, noSumario: string, t: string) => `\n== ${t}${noSumario === "true" ? "" : " (fora do sumário)"} ==`);
  s = comAsChamadasLegiveis(s, "apud-latina-nota", ([, , sim, nao]) => `[nota: ${sim} | em outra página: ${nao}]`);
  s = comAsChamadasLegiveis(s, "apud-latina", ([, , sim, nao]) => `${sim} | em outra página: ${nao}`);
  s = comAsChamadasLegiveis(s, "apud-nota-de-fim", ([n, , corpo]) => `nota ${n.replace(/"/g, "")}: ${corpo}`);
  // A nota de rodapé (14c): [nota: o texto dela], no ponto do número.
  s = comAsNotasLegiveis(s);
  // O sobrescrito da chamada numérica (14a): ^{1, p. 15}.
  s = s.replace(/\s*#h\(0pt, weak: true\)/g, "").replace(/#super\[((?:[^\[\]]|\[[^\]]*\])*)\]/g, "^{$1}");
  // O trecho em outro idioma (3n-3b): {fr: o trecho}, com a região quando há ({pt-BR: …}).
  s = s.replace(/#text\(lang: "([a-z]+)"(?:, region: "([A-Z]+)")?\)\[((?:[^\[\]]|\[[^\]]*\])*)\]/g, (_, lang: string, regiao: string | undefined, dentro: string) => `{${lang}${regiao ? "-" + regiao : ""}: ${dentro}}`);
  s = s.replace(/#emph\[((?:[^\[\]]|\[[^\]]*\])*)\]/g, "*$1*").replace(/#strong\[((?:[^\[\]]|\[[^\]]*\])*)\]/g, "**$1**");
  s = s.replace(/#"((?:[^"\\]|\\.)*)"/g, (_, t: string) => t.replace(/\\(.)/g, "$1"));
  s = s.replace(/\*#"/g, "*");
  s = s.replace(/\\(.)/g, "$1");
  return s
    .split("\n")
    .map((l) => l.trimEnd())
    .filter((l) => l.trim())
    .join("\n");
}

/**
 * Cada chamada de uma função do Typst ("#nome(a, (b), [c])") trocada pelo que
 * `legivel` faz com os argumentos (o conteúdo entre colchetes, sem eles). Conta
 * os parênteses e os colchetes de dentro e pula os textos entre aspas (#"…").
 */
export function comAsChamadasLegiveis(codigo: string, nome: string, legivel: (argumentos: string[]) => string): string {
  const ABRE = `#${nome}(`;
  let saida = "";
  let de = 0;
  for (let i = codigo.indexOf(ABRE); i >= 0; i = codigo.indexOf(ABRE, de)) {
    let j = i + ABRE.length;
    let fundo = 1;
    let inicio = j;
    const argumentos: string[] = [];
    while (j < codigo.length && fundo > 0) {
      const c = codigo[j];
      if (c === "\\") j += 2;
      else if (c === '"') {
        j++;
        while (j < codigo.length && codigo[j] !== '"') j += codigo[j] === "\\" ? 2 : 1;
        j++;
      } else {
        if (c === "[" || c === "(") fundo++;
        else if (c === "]" || c === ")") fundo--;
        if ((c === "," && fundo === 1) || fundo === 0) {
          argumentos.push(codigo.slice(inicio, j).trim());
          inicio = j + 1;
        }
        j++;
      }
    }
    if (fundo > 0) break;
    saida += codigo.slice(de, i) + legivel(argumentos.map((a) => (a.startsWith("[") && a.endsWith("]") ? a.slice(1, -1) : a)));
    de = j;
  }
  return saida + codigo.slice(de);
}

/**
 * Cada nota de rodapé do código ("#footnote[…]") como "[nota: …]". Conta os
 * colchetes de dentro (o negrito, o itálico) e pula os textos entre aspas
 * (#"[S. l.]") e os escapados (\[), que podem ter colchetes soltos: a nota do
 * Apud (14d) traz a referência completa, como na lista.
 */
export function comAsNotasLegiveis(codigo: string): string {
  const ABRE = "#footnote[";
  let saida = "";
  let de = 0;
  for (let i = codigo.indexOf(ABRE); i >= 0; i = codigo.indexOf(ABRE, de)) {
    let j = i + ABRE.length;
    let fundo = 1;
    while (j < codigo.length && fundo > 0) {
      const c = codigo[j];
      if (c === "\\") j += 2;
      else if (c === "#" && codigo[j + 1] === '"') {
        j += 2;
        while (j < codigo.length && codigo[j] !== '"') j += codigo[j] === "\\" ? 2 : 1;
        j++;
      } else {
        if (c === "[") fundo++;
        else if (c === "]") fundo--;
        j++;
      }
    }
    if (fundo > 0) break;
    saida += `${codigo.slice(de, i)}[nota: ${codigo.slice(i + ABRE.length, j - 1)}]`;
    de = j;
  }
  return saida + codigo.slice(de);
}

/**
 * O código de uma tabela (conversor/typst.ts, tabelaParaTypst) como se lê no
 * PDF: a identificação ("Tabela 1 – Título", ou o número e o título em duas
 * linhas, na APA), cada linha da grade com as células entre "|" e o rodapé
 * (a fonte e a nota). O resto (as medidas, os fios, a continuação) fica de fora.
 * Com células juntadas, o conversor escreve a grade toda numa linha: as células
 * saem todas numa linha "|" só.
 */
function tabelaLegivel(codigo: string): string[] {
  const medida = codigo.match(/measure\(\[(.*?)\], width: espaco\.width\)/);
  const identificacao = medida ? [medida[1]] : [...codigo.matchAll(/^#block\(above: 0pt, below: [^,]+, sticky: true\)\[(.*)\]$/gm)].map((m) => m[1]);
  const inicio = codigo.indexOf("table(columns:");
  const grade = codigo
    .slice(codigo.indexOf("\n", inicio) + 1, codigo.indexOf("\n  )\n", inicio))
    .replace(/\.\.if topo \{[\s\S]*?\} else \{ \(\) \},/g, "")
    .replace(/table\.cell\(colspan: \d+, inset: 0pt, breakable: false\)\[\],/g, "")
    .replace(/table\.hline\([^)]*\),/g, "")
    .replace(/#metadata\(none\)\s*<[^>]*>/g, "");
  const linhas = grade
    .split("\n")
    .map(celulasDaLinha)
    .filter((cs) => cs.length)
    .map((cs) => `| ${cs.join(" | ")} |`);
  const rodape = [...codigo.matchAll(/^#block\(above: [^)]*\+ 0\.3em, below: 0pt\)\[#set text\([^)]*\); #set par\([^)]*\); (.*)\]$/gm)].map((m) => m[1]);
  return [...identificacao, ...linhas, ...rodape];
}

/** As células de uma linha da grade: cada "[…]" de fora (também o de "table.cell(…)[…]"), com os colchetes de dentro. */
function celulasDaLinha(linha: string): string[] {
  const celulas: string[] = [];
  let fundo = 0;
  let comeco = 0;
  for (let i = 0; i < linha.length; i++) {
    // Um colchete escrito no texto vem escapado pelo Typst (\[ ou #"[").
    if (linha[i] === "\\") {
      i++;
      continue;
    }
    if (linha[i] === '"') {
      i = linha.indexOf('"', i + 1);
      if (i < 0) break;
      continue;
    }
    if (linha[i] === "[") {
      if (fundo === 0) comeco = i + 1;
      fundo++;
    } else if (linha[i] === "]") {
      fundo--;
      if (fundo === 0) celulas.push(linha.slice(comeco, i).trim());
    }
  }
  return celulas;
}

/** Os avisos das citações do trabalho na norma (o PDF sai mesmo assim), com "! " na frente. */
export function avisosDoCaso(documento: Documento, norma: NormaDoTrabalho): string[] {
  return montarTodas(documento, norma.perfil).flatMap((m) => m.avisos.map((a) => `! ${a.tipo}: ${a.mensagem}`));
}

/**
 * As variantes numéricas da ABNT (14a): o mesmo modelo, com o sistema de
 * chamada trocado nas Escolhas do autor (os ajustes do trabalho), em cada forma
 * do número. Vêm depois da ABNT e da APA em cada caso: as seções de antes ficam
 * como estavam.
 */
export const VARIANTES_NUMERICAS: Array<{ nome: string; ajustes: Record<string, string> }> = (["entre parênteses", "entre colchetes", "sobrescrito"] as const).map((forma) => ({
  nome: `ABNT numérica (${forma})`,
  ajustes: { "sistema de chamada": "numérico", "citação, forma do número": forma },
}));

/** A norma da ABNT com as escolhas de uma variante, como a tela a monta. */
export function normaDaVariante(modelos: ModelosDaConferencia, ajustes: Record<string, string>, idioma?: string): NormaDoTrabalho {
  const nome = modelos.abnt.identificacao.nome;
  return trocarOModelo(trabalhoNaAbnt(documentoNoIdioma(idioma), modelos, { [nome]: ajustes }), modelos.abnt, modelos.estilos).norma;
}

/** Um trabalho vazio no idioma dado (3n-3a; sem ele, o português de sempre). */
export function documentoNoIdioma(idioma?: string): Documento {
  const d = documentoVazio();
  return idioma ? { ...d, dados: { ...d.dados, idioma } } : d;
}

/**
 * Os estilos prontos (14a-2): a ABNT com o Vancouver e com o IEEE, como a 14b
 * vai fazer pela tela (um modelo da pessoa feito da ABNT, que guarda o estilo).
 * O processador do Zotero monta a citação e a lista; o Apud acrescenta o que é
 * dele (o apud, o grifo, a obra fora da lista). Vêm depois das numéricas.
 */
export const VARIANTES_DE_ESTILO: Array<{ nome: string; estilo: string }> = [
  { nome: "ABNT com o Vancouver", estilo: "vancouver-nlm.csl" },
  { nome: "ABNT com o IEEE", estilo: "ieee.csl" },
];

/** O modelo da ABNT com um estilo pronto, com o nome da variante. */
export const modeloDoEstiloPronto = (v: { nome: string; estilo: string }): ModeloResolvido => modeloComEstiloPronto("abnt.txt", v.estilo, v.nome).modelo;

/** A norma da ABNT com um estilo pronto, como a tela a monta. */
export function normaDoEstiloPronto(modelos: ModelosDaConferencia, v: { nome: string; estilo: string }, idioma?: string): NormaDoTrabalho {
  return normaDoTrabalho(modeloDoEstiloPronto(v), modelos.estilos, {}, idioma);
}

/**
 * As variantes das notas (14d-1), depois dos estilos prontos: a ABNT em notas,
 * em todos os casos; com as outras formas das notas seguintes, só nos casos das
 * notas; e a obra original em nota de rodapé (no autor e data e nas notas), só
 * nos casos com a original cadastrada.
 */
const EM_NOTAS = { "sistema de chamada": "notas" };
const ORIGINAL_EM_NOTA = { "citação de citação, nas referências": "a obra original em nota de rodapé" };
export const VARIANTES_DAS_NOTAS: Array<{ nome: string; ajustes: Record<string, string>; doCaso?: (c: CasoDaConferencia) => boolean }> = [
  { nome: "ABNT em notas", ajustes: EM_NOTAS },
  { nome: "ABNT em notas (referência completa nas seguintes)", ajustes: { ...EM_NOTAS, "notas, forma das seguintes": "referência completa" }, doCaso: (c) => !!c.notas },
  { nome: "ABNT em notas (ref. e o número da nota)", ajustes: { ...EM_NOTAS, "notas, forma das seguintes": "ref. e o número da nota" }, doCaso: (c) => !!c.notas },
  { nome: "ABNT com a obra original em nota", ajustes: ORIGINAL_EM_NOTA, doCaso: (c) => !!c.originalEmNota },
  { nome: "ABNT em notas, com a obra original em nota", ajustes: { ...EM_NOTAS, ...ORIGINAL_EM_NOTA }, doCaso: (c) => !!c.originalEmNota },
  // 14d-2: as expressões latinas nos casos das notas; a numeração por capítulo e as notas de fim nos casos com capítulos.
  { nome: "ABNT em notas, com as expressões latinas", ajustes: { ...EM_NOTAS, "expressões latinas": "só em notas de referência" }, doCaso: (c) => !!c.notas },
  { nome: "ABNT em notas, a numeração por capítulo", ajustes: { ...EM_NOTAS, "Nota de rodapé › numeração das notas": "recomeça a cada capítulo", "notas, forma das seguintes": "ref. e o número da nota" }, doCaso: (c) => !!c.capitulos },
  { nome: "ABNT em notas, no fim de cada capítulo", ajustes: { ...EM_NOTAS, "Nota de rodapé › lugar das notas": "no fim de cada capítulo" }, doCaso: (c) => !!c.capitulos },
  { nome: "ABNT em notas, no fim do trabalho", ajustes: { ...EM_NOTAS, "Nota de rodapé › lugar das notas": "no fim do trabalho" }, doCaso: (c) => !!c.capitulos },
];

/**
 * Os estilos de notas importados (14d-3), depois das notas do Apud, só nos
 * casos das notas: a ABNT com o Chicago de notas (testes/estilos), como um
 * modelo da pessoa feito da ABNT que guarda o estilo. O processador monta a
 * nota; o Apud, a numeração.
 */
export const VARIANTES_DE_ESTILO_DE_NOTAS: Array<{ nome: string; estilo: string }> = [{ nome: "ABNT com o Chicago de notas", estilo: "chicago-notes-bibliography.csl" }];

/** A norma da ABNT com um estilo importado de testes/estilos, como a tela a monta. */
export function normaDoEstiloImportado(modelos: ModelosDaConferencia, v: { nome: string; estilo: string }, idioma?: string): NormaDoTrabalho {
  return normaDoTrabalho(modeloComEstiloDoZotero("abnt.txt", v.estilo, undefined, v.nome).modelo, modelos.estilos, {}, idioma);
}

/** A saída de cada caso nas duas normas (e nas variantes numéricas da ABNT, 14a, e nos estilos prontos, 14a-2), no formato do gabarito. */
/** As normas da conferência num idioma do trabalho (3n-3a): a ABNT, a APA e as variantes. */
export function normasDaConferencia(modelos: ModelosDaConferencia, idioma?: string) {
  const abnt = trocarOModelo(trabalhoNaAbnt(documentoNoIdioma(idioma), modelos), modelos.abnt, modelos.estilos).norma;
  const apa = trocarOModelo(trabalhoNaAbnt(documentoNoIdioma(idioma), modelos), modelos.apa, modelos.estilos).norma;
  const variantes: Array<{ nome: string; norma: NormaDoTrabalho; doCaso?: (c: CasoDaConferencia) => boolean }> = [
    ...VARIANTES_NUMERICAS.map((v) => ({ nome: v.nome, norma: normaDaVariante(modelos, v.ajustes, idioma) })),
    ...VARIANTES_DE_ESTILO.map((v) => ({ nome: v.nome, norma: normaDoEstiloPronto(modelos, v, idioma) })),
    ...VARIANTES_DAS_NOTAS.map((v) => ({ nome: v.nome, norma: normaDaVariante(modelos, v.ajustes, idioma), ...(v.doCaso ? { doCaso: v.doCaso } : {}) })),
    ...VARIANTES_DE_ESTILO_DE_NOTAS.map((v) => ({ nome: v.nome, norma: normaDoEstiloImportado(modelos, v, idioma), doCaso: (c: CasoDaConferencia) => !!c.notas })),
  ];
  return { abnt, apa, variantes };
}

export function gabaritoDeAgora(modelos: ModelosDaConferencia): string {
  const porIdioma = new Map<string, ReturnType<typeof normasDaConferencia>>();
  const normas = (idioma?: string) => {
    const chave = idioma ?? "";
    if (!porIdioma.has(chave)) porIdioma.set(chave, normasDaConferencia(modelos, idioma));
    return porIdioma.get(chave)!;
  };
  const partes = [
    "# Gabarito da conferência ABNT ↔ APA (5g-1)",
    "#",
    "# Cada caso de scripts/conferencia-casos.ts como sai no PDF, nas duas normas: o texto",
    "# do caso e a lista de referências. Itálico entre * *, negrito entre ** **, a citação",
    "# longa com \"> \", os avisos com \"! \". O comando \"npm run conferencia\" compara a saída com este arquivo.",
    "# Desde a 14a, cada caso traz também a ABNT numérica, nas três formas do número",
    "# (o sobrescrito entre ^{ }), depois da ABNT e da APA. Desde a 14a-2, também a ABNT com os",
    "# estilos prontos (o Vancouver e o IEEE), em que o processador do Zotero monta a citação e a lista.",
    "# Desde a 14d-1, também a ABNT em notas (a nota entre [nota: ]) e, nos casos das notas, as outras",
    "# formas das notas seguintes e a obra original em nota de rodapé. Desde a 14d-2, também as",
    "# expressões latinas ([nota: Ibid. | em outra página: a forma de sempre]), a numeração por capítulo",
    "# e as notas de fim. Desde a 14d-3, também a ABNT com o Chicago de notas, um estilo de notas importado,",
    "# nos casos das notas. Desde a 3n-3a, um caso pode ser de um trabalho em outro idioma (o “em-ingles”):",
    "# as normas são as do idioma do caso.",
    "# Só mude este arquivo depois de conferir a mudança contra a norma.",
  ];
  for (const caso of CASOS) {
    const { abnt, apa, variantes } = normas(caso.idioma);
    const d = documentoDoCaso(caso);
    const naNorma = (n: NormaDoTrabalho) => [textoDoPdf(codigoDoTrabalho(d, n)), ...avisosDoCaso(d, n)];
    partes.push("", `=== ${caso.nome}: ${caso.descricao}`, "--- ABNT", ...naNorma(abnt), "--- APA", ...naNorma(apa));
    for (const v of variantes) if (!v.doCaso || v.doCaso(caso)) partes.push(`--- ${v.nome}`, ...naNorma(v.norma));
  }
  return partes.join("\n") + "\n";
}

export function lerGabaritoGravado(): string | undefined {
  try {
    return readFileSync(ARQUIVO_DO_GABARITO, "utf8");
  } catch {
    return undefined;
  }
}

/** Os casos cujo trecho do gabarito mudou, com as duas versões. */
export function casosQueMudaram(gravado: string, atual: string): Array<{ caso: string; antes: string; agora: string }> {
  const porCaso = (s: string) => new Map(s.split(/\n(?==== )/).slice(1).map((b) => [b.slice(4, b.indexOf(":")), b.trim()]));
  const a = porCaso(gravado);
  const b = porCaso(atual);
  const nomes = [...new Set([...a.keys(), ...b.keys()])];
  return nomes.filter((n) => a.get(n) !== b.get(n)).map((n) => ({ caso: n, antes: a.get(n) ?? "(não havia)", agora: b.get(n) ?? "(saiu)" }));
}
