// A conferência ABNT ↔ APA (5g-1): um trabalho com todas as formas de citação
// que o Apud tem, trocado de norma pelo mesmo caminho da tela (trocarOModelo,
// src/modelos/norma.ts), e conferido em três coisas:
//   - a ida e volta: ABNT → APA → ABNT dá o mesmo código Typst e o mesmo .apud;
//   - cada norma por si: cada caso sai como o gabarito (testes/conferencia/gabarito.txt);
//   - nada vaza de uma norma para a outra (o "apud" da ABNT na APA, o "&" da APA na ABNT…);
//   - no Word (6c): o .docx de cada caso tem o mesmo texto do PDF (textoDoWord, wordConfereComOPdf).
//
// Os casos ficam em scripts/conferencia-casos.ts. Como acrescentar um caso:
// documentos/estado/5g-1.md.
//
// Uso:
//   npm run conferencia              confere com o gabarito e mostra o que mudou
//   npm run conferencia -- --gravar  grava a saída de agora como gabarito. Use só
//                                    depois de conferir a mudança contra a norma.

import { readFileSync } from "node:fs";
import { strFromU8, unzipSync } from "fflate";
import { join } from "node:path";
import { documentoParaTypstComLista } from "../src/conversor/com-lista";
import { documentoParaWordComLista } from "../src/word/com-lista";
import { escreverArquivo, lerArquivo, type Trabalho } from "../src/arquivos/formato";
import { documentoVazio, FIM_DA_ABERTURA, type Bloco, type Documento } from "../src/documento/modelo";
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
    // R3g-1: todo trabalho tem a marca do fim da Abertura (aqui, vazia).
    blocos: [{ ...FIM_DA_ABERTURA }, { tipo: "paragrafo", trechos: [{ texto: COMECO }] }, ...structuredClone(caso.blocos), { tipo: "referencias", ...structuredClone(caso.lista ?? {}) }],
  };
}

/** Todos os casos num trabalho só, um depois do outro (como num trabalho de verdade, eles se influenciam: 2020a). */
export function documentoComTodos(): Documento {
  const blocos: Bloco[] = CASOS.flatMap((c) => [{ tipo: "titulo", nivel: 1, trechos: [{ texto: c.nome }] } as Bloco, ...structuredClone(c.blocos)]);
  const extras = CASOS.reduce<Partial<Documento>>((d, c) => ({ ...d, ...c.documento, foraDaLista: [...new Set([...(d.foraDaLista ?? []), ...(c.documento?.foraDaLista ?? [])])] }), {});
  const aMao = Object.assign({}, ...CASOS.map((c) => structuredClone(c.lista?.aMao ?? {})));
  return { ...documentoVazio(), ...extras, referencias: structuredClone(OBRAS), blocos: [{ ...FIM_DA_ABERTURA }, ...blocos, { tipo: "referencias", ...(Object.keys(aMao).length ? { aMao } : {}) }] };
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
  // A legenda e a tabela ficam inteiras no trabalho com hifenização (R23): a caixa que diz isso não é texto.
  s = s.replace(/#\[\n#set text\(hyphenate: false\)\n([\s\S]*?)\n\]\n/g, "$1\n");
  // A tabela curta (R27o-7) vem com a conta de caber na página em volta, que não é texto; a nota dela se escreve de duas formas iguais.
  s = s.replace(/#context \{\n  let largura = [^\n]*\n  let tabela\(partir\) = block\(breakable: partir, ([\s\S]*?)\n  let altura = measure\(width: largura, tabela\(false\)\)\.height[\s\S]*?\n  tabela\(not [^\n]*\n\}/g, (_, tabela: string) =>
    "#block(" + tabela.replace(/#if partir \[(#footnote\[[^\n]*?\])\] else \[\1<apud-junta-[\d-]+>\]/g, "$1"));
  // A tabela (14c): a identificação, cada linha com as células entre "|" e a fonte.
  s = s.replace(/#block\(above:[^\n]*\n(?:[^\n]*\n)??let grade\(colunas(?:[^\n]*layout\(lugar =>[\s\S]*?\n\}\)(?=\n))?[\s\S]*?\n\}\)+\]?(?=\n|$)/g, (tabela) => tabelaLegivel(tabela).join("\n"));
  // A lista: o título e cada referência.
  s = s.replace(/#pagebreak\(weak: true\)\n#align\(center, heading\([^)]*\)\[([^\]]*)\]\)/g, "\n== $1 ==");
  s = s.replace(/#\{\n(?:\s*(?:set|show) [^\n]*\n)*/g, "");
  s = s.replace(/^\s*block\(par\[(.*)\]\)\s*$/gm, (_, dentro: string) => "- " + dentro);
  s = s.replace(/^\}\s*$/gm, "");
  // A citação longa: o bloco com recuo.
  s = s.replace(/#block\([^\n]*\[\n(?:#set [^\n]*\n)*([\s\S]*?)\n\]\)/g, (_, dentro: string) => dentro.split("\n").map((l) => `> ${l}`).join("\n"));
  s = s.replace(/#metadata\("[^"]*"\)/g, "");
  // R0d-5: o endereço vai em caixas que não se partem, e a emenda de um endereço em dois pedaços leva o "word joiner";
  // nada disso muda o texto.
  s = s.replace(/#sym\.wj/g, "").replace(/#box\[((?:\\.|[^\]\\])*)\]/g, "$1");
  // Os títulos do texto e o endereço (6c, para comparar com o Word): "== Introdução ==" e o endereço como se lê.
  s = s.replace(/^#pagebreak\(weak: true\)$/gm, "");
  s = s.replace(/^#heading\(level: \d+(?:, [^\[\n]*)?\)\[(.*)\]$/gm, "== $1 ==");
  s = s.replace(/#link\("(?:[^"\\]|\\.)*"\)\[((?:[^\[\]]|\[[^\]]*\])*)\]/g, "$1");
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
  // A aspa do Typst na lista de referências (R0c-6): como a aspa reta do texto, que o Typst curva.
  s = s.replace(/#smartquote\(double: true\)/g, '\\"').replace(/#smartquote\(double: false\)/g, "'");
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
  // Com a fonte presa à última linha (R27e-2), há antes uma tabela de uma linha só, para medir: vale a de verdade.
  const inicio = codigo.search(/table\(columns:(?! colunas, stroke: none)/);
  const grade = codigo
    .slice(codigo.indexOf("\n", inicio) + 1, codigo.indexOf("\n  )\n", inicio))
    .replace(/\.\.if topo \{[\s\S]*?\} else \{ \(\) \},/g, "")
    .replace(/table\.cell\(colspan: \d+, inset: 0pt, breakable: false\)\[\],/g, "")
    // A coluna a mais, sem largura, e a linha da fonte, que se lê no rodapé.
    .replace(/^[^\n]*\bembaixo\)+\][^\n]*$/gm, "")
    .replace(/table\.cell\(inset: 0pt[^[\]]*\)\[\],/g, "")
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

export async function gabaritoDeAgora(modelos: ModelosDaConferencia): Promise<string> {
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
    "# as normas são as do idioma do caso. Desde a 6c, cada seção do PDF vem seguida da do Word (\"--- <norma>, no",
    "# Word\"): o texto do .docx lido na mesma forma (textoDoWord). Quando ele é igual ao do PDF, a seção diz só",
    "# \"(o mesmo texto do PDF)\"; quando não, traz o texto do Word, que tem de conferir com o do PDF (wordConfereComOPdf:",
    "# o Word escolhe uma das formas da expressão latina e escreve o número do \"ref.\" e as aspas do outro idioma).",
    "# Só mude este arquivo depois de conferir a mudança contra a norma.",
  ];
  for (const caso of CASOS) {
    const { abnt, apa, variantes } = normas(caso.idioma);
    const d = documentoDoCaso(caso);
    partes.push("", `=== ${caso.nome}: ${caso.descricao}`);
    for (const v of [{ nome: "ABNT", norma: abnt }, { nome: "APA", norma: apa }, ...variantes]) {
      if ("doCaso" in v && v.doCaso && !v.doCaso(caso)) continue;
      const pdf = textoDoPdf(codigoDoTrabalho(d, v.norma));
      const word = textoDoWord(await partesDoWord(d, v.norma), d.dados.idioma);
      partes.push(`--- ${v.nome}`, pdf, ...avisosDoCaso(d, v.norma), `--- ${v.nome}, no Word`, word === pdf ? MESMO_TEXTO : word);
    }
  }
  return partes.join("\n") + "\n";
}

/** A seção do Word no gabarito quando o texto é o mesmo do PDF. */
export const MESMO_TEXTO = "(o mesmo texto do PDF)";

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

// ---------------------------------------------------------------------------
// A conferência também no Word (6c): o .docx de cada caso, lido na mesma forma
// do textoDoPdf, para que o texto do Word e o do PDF se comparem linha a linha.

/** Os arquivos de dentro do .docx que o texto do caso usa: o corpo, as notas e os estilos. */
export interface PartesDoDocx {
  documento: string;
  rodape: string;
  fim: string;
  estilos: string;
}

/** O .docx do trabalho na norma, aberto (o mesmo caminho da exportação: o conversor com a lista). */
export async function partesDoWord(documento: Documento, norma: NormaDoTrabalho): Promise<PartesDoDocx> {
  const arquivos = unzipSync(await documentoParaWordComLista(documento, norma.modelo, { csl: norma.csl }));
  const ler = (nome: string) => (arquivos[nome] ? strFromU8(arquivos[nome]) : "");
  return { documento: ler("word/document.xml"), rodape: ler("word/footnotes.xml"), fim: ler("word/endnotes.xml"), estilos: ler("word/styles.xml") };
}

const desescapar = (t: string) => t.replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&quot;/g, '"').replace(/&apos;/g, "'").replace(/&amp;/g, "&");

/** Os elementos de primeiro nível de um trecho do corpo: cada parágrafo e cada tabela, inteiros. */
function elementosDoCorpo(xml: string): string[] {
  const saida: string[] = [];
  const abre = /<w:(p|tbl)(?=[\s>])/g;
  let m: RegExpExecArray | null;
  while ((m = abre.exec(xml))) {
    const re = new RegExp(`<(/?)w:${m[1]}(?=[\\s>/])[^>]*?(/?)>`, "g");
    re.lastIndex = m.index;
    let fundo = 0;
    let fim = xml.length;
    let t: RegExpExecArray | null;
    while ((t = re.exec(xml))) {
      if (!t[2]) fundo += t[1] ? -1 : 1;
      if (fundo === 0) {
        fim = re.lastIndex;
        break;
      }
    }
    saida.push(xml.slice(m.index, fim));
    abre.lastIndex = fim;
  }
  return saida;
}

type Destaque = { i?: boolean; b?: boolean };

/** O itálico e o negrito de cada estilo do .docx (o de parágrafo e o de caractere), com o que herda do estilo de base. */
function destaquesDosEstilos(xml: string): Map<string, Destaque> {
  const proprios = new Map<string, { base?: string; d: Destaque }>();
  for (const [, id, corpo] of xml.matchAll(/<w:style [^>]*w:styleId="([^"]+)"[^>]*>([\s\S]*?)<\/w:style>/g)) {
    const rpr = corpo.match(/<w:rPr>([\s\S]*?)<\/w:rPr>/)?.[1] ?? "";
    proprios.set(id, { base: corpo.match(/<w:basedOn w:val="([^"]+)"/)?.[1], d: { i: marcaDoRun(rpr, "i"), b: marcaDoRun(rpr, "b") } });
  }
  const resolver = (id: string | undefined, visto = 0): Destaque => {
    const e = id ? proprios.get(id) : undefined;
    if (!e || visto > 20) return {};
    const base = resolver(e.base, visto + 1);
    return { i: e.d.i ?? base.i, b: e.d.b ?? base.b };
  };
  return new Map([...proprios.keys()].map((id) => [id, resolver(id)]));
}

/** Se as propriedades de um trecho ligam (true), desligam (false) ou não dizem (undefined) o itálico ou o negrito. */
function marcaDoRun(props: string, nome: "i" | "b"): boolean | undefined {
  const m = props.match(new RegExp(`<w:${nome}(?: w:val="([^"]*)")?\\s*/>`));
  return m ? !m[1] || ["true", "1", "on"].includes(m[1]) : undefined;
}

const ehTitulo = (estilo: string) => /^Titulo|^Heading/.test(estilo);

interface Contexto {
  rodape: Map<string, string>;
  fim: Map<string, string>;
  estilos: Map<string, Destaque>;
  /** As notas de fim chamadas e ainda não escritas (o Word as escreve no fim da seção), com o número. */
  pendentes: Array<{ numero: number; texto: string }>;
  numeroDaNotaDeFim: number;
}

/**
 * O texto de um parágrafo do Word, como o textoDoPdf o escreve: o itálico entre
 * *asteriscos*, o negrito entre **asteriscos** (do trecho ou do estilo), o
 * sobrescrito entre ^{ }, o trecho em outro idioma entre {fr: …}, a nota de
 * rodapé no ponto da chamada, [nota: …], e a chamada da nota de fim, ^{1}. O
 * código dos campos (o NOTEREF, a página) fica de fora; o resultado, dentro.
 */
function textoDoParagrafo(p: string, c: Contexto, idioma: string): string {
  // O destaque do estilo do título não conta: no PDF, ele vem da regra do título, não do texto.
  const estilo = p.match(/<w:pStyle w:val="([^"]+)"\/>/)?.[1] ?? "Normal";
  const doParagrafo = ehTitulo(estilo) ? {} : (c.estilos.get(estilo) ?? {});
  const pedacos: Array<{ texto: string; i: boolean; b: boolean; sup: boolean; lang: string; nota?: boolean }> = [];
  let noCodigo = false;
  for (const [r] of p.matchAll(/<w:r(?=[\s>])[\s\S]*?<\/w:r>/g)) {
    const props = r.match(/<w:rPr>([\s\S]*?)<\/w:rPr>/)?.[1] ?? "";
    const doTrecho = c.estilos.get(props.match(/<w:rStyle w:val="([^"]+)"\/>/)?.[1] ?? "") ?? {};
    const lang = (props.match(/<w:lang w:val="([^"]+)"/)?.[1] ?? "").split("-")[0];
    const fmt = {
      i: marcaDoRun(props, "i") ?? doTrecho.i ?? doParagrafo.i ?? false,
      b: marcaDoRun(props, "b") ?? doTrecho.b ?? doParagrafo.b ?? false,
      sup: /<w:vertAlign w:val="superscript"\/>/.test(props),
      lang: lang && lang !== idioma.split("-")[0] ? lang : "",
    };
    for (const [peca, tipoDoCampo, texto, nota, notaDeFim] of r.matchAll(/<w:fldChar w:fldCharType="(begin|separate|end)"\/>|<w:t(?:\s[^>]*)?>([^<]*)<\/w:t>|<w:tab\/>|<w:footnoteReference w:id="(\d+)"\/>|<w:endnoteReference w:id="(\d+)"\/>|<w:br\/>/g)) {
      if (tipoDoCampo) {
        noCodigo = tipoDoCampo === "begin";
        continue;
      }
      if (noCodigo) continue;
      if (nota !== undefined) pedacos.push({ texto: `[nota: ${c.rodape.get(nota) ?? "?"}]`, i: false, b: false, sup: false, lang: "", nota: true });
      else if (notaDeFim !== undefined) {
        const numero = ++c.numeroDaNotaDeFim;
        c.pendentes.push({ numero, texto: c.fim.get(notaDeFim) ?? "?" });
        pedacos.push({ texto: String(numero), i: false, b: false, sup: true, lang: "" });
      } else if (texto !== undefined) pedacos.push({ texto: desescapar(texto), ...fmt });
      else pedacos.push({ texto: peca === "<w:tab/>" ? " " : "\n", ...fmt });
    }
  }
  // Os pedaços seguidos com a mesma forma juntos (o Word parte o texto em vários).
  const juntos: typeof pedacos = [];
  for (const x of pedacos) {
    const u = juntos[juntos.length - 1];
    if (u && !u.nota && !x.nota && u.i === x.i && u.b === x.b && u.sup === x.sup && u.lang === x.lang) u.texto += x.texto;
    else juntos.push({ ...x });
  }
  return juntos
    .map((x) => {
      if (x.nota || !x.texto.trim()) return x.texto;
      const [, antes, meio, depois] = x.texto.match(/^(\s*)([\s\S]*?)(\s*)$/)!;
      let t = meio;
      if (x.i) t = `*${t}*`;
      if (x.b) t = `**${t}**`;
      if (x.sup) t = `^{${t}}`;
      if (x.lang) t = `{${x.lang}: ${t}}`;
      return antes + t + depois;
    })
    .join("");
}

/** O texto de cada nota (de rodapé ou de fim) do .docx, sem o número dela. */
function textoDasNotas(xml: string, estilos: Map<string, Destaque>, idioma: string): Map<string, string> {
  const c: Contexto = { rodape: new Map(), fim: new Map(), estilos, pendentes: [], numeroDaNotaDeFim: 0 };
  return new Map(
    [...xml.matchAll(/<w:(footnote|endnote) w:id="(\d+)"(?:\s[^>]*)?>([\s\S]*?)<\/w:\1>/g)].map(([, , id, corpo]) => {
      const semMarca = corpo.replace(/<w:r>(?:(?!<\/w:r>)[\s\S])*?<w:(?:footnoteRef|endnoteRef)\/>[\s\S]*?<\/w:r>/g, "");
      return [id, elementosDoCorpo(semMarca).map((p) => textoDoParagrafo(p, c, idioma).trim()).filter(Boolean).join(" ")];
    }),
  );
}

/** O texto de um caso como sai no Word, na mesma forma do textoDoPdf. */
export function textoDoWord(partes: PartesDoDocx, idioma = "pt-BR"): string {
  const estilos = destaquesDosEstilos(partes.estilos);
  const c: Contexto = { rodape: textoDasNotas(partes.rodape, estilos, idioma), fim: textoDasNotas(partes.fim, estilos, idioma), estilos, pendentes: [], numeroDaNotaDeFim: 0 };
  const corpo = partes.documento.slice(partes.documento.indexOf("<w:body>") + 8, partes.documento.lastIndexOf("<w:sectPr"));
  const elementos = elementosDoCorpo(corpo);
  const inicio = elementos.findIndex((e) => e.includes(COMECO));
  if (inicio < 0) throw new Error("o .docx não tem o começo do caso");
  const linhas: string[] = [];
  // As notas de fim saem no fim da seção (a posição "sectEnd" do .docx), depois do parágrafo que a fecha.
  const notasDeFim = () => linhas.push(...c.pendentes.splice(0).map((n) => `nota ${n.numero}: ${n.texto}`));
  // A seção que recomeça a numeração das notas de rodapé (por capítulo): a marca do textoDoPdf no começo dela.
  const final = partes.documento.slice(partes.documento.lastIndexOf("<w:sectPr"));
  const recomeca = (k: number) => /<w:footnotePr>(?:(?!<\/w:footnotePr>)[\s\S])*<w:numRestart w:val="eachSect"\/>/.test(elementos.slice(k).find((e) => e.includes("<w:sectPr")) ?? final);
  let citacaoAntes = false;
  for (const [k, e] of elementos.entries()) {
    if (k <= inicio) continue;
    if (elementos[k - 1].includes("<w:sectPr") && recomeca(k)) linhas.push("(a numeração das notas recomeça)");
    const citacao = !e.startsWith("<w:tbl") && /<w:pStyle w:val="[^"]*Citac/.test(e);
    if (e.startsWith("<w:tbl")) {
      for (const [linha] of e.matchAll(/<w:tr(?=[\s>])[\s\S]*?<\/w:tr>/g)) {
        const celulas = [...linha.matchAll(/<w:tc(?=[\s>])[\s\S]*?<\/w:tc>/g)].map(([x]) => elementosDoCorpo(x).map((p) => textoDoParagrafo(p, c, idioma).trim()).filter(Boolean));
        // A legenda e a fonte que o Word põe numa linha da tabela (para terem a largura dela) saem como no PDF, sem "|".
        const deFora = celulas.length === 1 && /<w:pStyle w:val="(?:Legenda|Fonte)/.test(linha);
        if (deFora) linhas.push(...celulas[0]);
        else if (celulas.some((x) => x.length)) linhas.push(`| ${celulas.map((x) => x.join(" ")).join(" | ")} |`);
      }
    } else {
      const estilo = e.match(/<w:pStyle w:val="([^"]+)"\/>/)?.[1] ?? "";
      const texto = textoDoParagrafo(e, c, idioma).replace(/[ \t]+$/gm, "");
      if (texto.trim()) {
        if (ehTitulo(estilo)) linhas.push(`== ${texto.trim()}${estilo === "TituloForaDoSumario" ? " (fora do sumário)" : ""} ==`);
        else if (estilo === "Bibliography") linhas.push(`- ${texto.trim()}`);
        else if (citacao) linhas.push(...(citacaoAntes ? [">"] : []), ...texto.split("\n").map((l) => `> ${l}`));
        else linhas.push(...texto.split("\n"));
      }
      if (e.includes("<w:sectPr")) notasDeFim();
    }
    citacaoAntes = citacao;
  }
  notasDeFim();
  return linhas
    .map((l) => l.trimEnd())
    .filter((l) => l.trim())
    .join("\n");
}

/**
 * O que o texto do PDF deixa em aberto e o Word fecha (6c), e por isso não é
 * diferença:
 * - a expressão latina ("[nota: Ibid. | em outra página: SILVA, 2019.]"): o
 *   PDF escolhe pela página na hora de compor; o Word escreve uma das duas,
 *   pela página que o paginador estima (6a-2b);
 * - o número de outra nota no "ref." ("{o número da nota 1}"): no Word, o
 *   resultado do campo NOTEREF;
 * - as aspas do trecho em outro idioma (o "…" do Typst, que sai nas aspas da
 *   língua): o Word as escreve (« … »); e o apóstrofo, que o Word escreve curvo.
 */
export function wordConfereComOPdf(pdf: string, word: string): boolean {
  const escapar = (t: string) => t.replace(/[.*+?^${}()|[\]\\]/g, "\\$&").replace(/"/g, `(?:["“”]|«\\s?|\\s?»)`).replace(/'/g, "['‘’]");
  const partes = pdf.split(/(\[nota: (?:(?!\| em outra página: )[^\]])*? \| em outra página: [^\]]*\]|\{o número da nota \d+\})/);
  const regra = partes
    .map((t, i) => {
      if (i % 2 === 0) return escapar(t);
      if (t.startsWith("{")) return "\\d+";
      const [, sim, nao] = t.match(/^\[nota: ([\s\S]*?) \| em outra página: ([\s\S]*)\]$/)!;
      return `\\[nota: (?:${escapar(sim)}|${escapar(nao)})\\]`;
    })
    .join("");
  return new RegExp(`^${regra}$`).test(word);
}
