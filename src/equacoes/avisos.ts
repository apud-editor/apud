import { pecasDe, textoDe } from "../documento/lista";
import { formulasDosTitulos, type ComTitulo } from "../documento/titulo-com-forma";
import { tituloDoComecoDe } from "../documento/titulo-do-comeco";
import { ehFormula, ehNota, textoSimples, textosDosBlocos, type Bloco, type BlocoDaAbertura, type Documento, type Trecho } from "../documento/modelo";
import { codigoInteiro, lerFormula, type FormulaEscrita, type No } from "./ler";
import { equacaoDoWord } from "./omml";
import { codigoEmTexto, formulaEmTexto } from "./texto";

// Os avisos das equações (R27a-1): a fórmula que o programa não entende, que sai como o código; a caixa que ficou vazia (R27a-2);
// a equação larga demais, que sai menor; e a que sai diferente no Word (R27b). Nenhum impede o arquivo.

interface FormulaNoLugar {
  f: FormulaEscrita;
  /** "na seção “Método”", "no resumo", "no começo do texto". */
  lugar: string;
}

/** Quantas o aviso mostra por extenso: com mais, ele vira uma parede. */
const POR_EXTENSO = 3;

const curto = (s: string, letras = 40): string => {
  const limpo = s.replace(/\s+/g, " ").trim();
  return [...limpo].length > letras ? `${[...limpo].slice(0, letras - 1).join("")}…` : limpo;
};

/** As fórmulas de um texto, também as de dentro das notas de rodapé. */
const formulasDe = (trechos: readonly Trecho[]): FormulaEscrita[] => trechos.flatMap((t) => (ehFormula(t) ? [t] : ehNota(t) ? formulasDe(t.nota.trechos) : []));

/** Os textos de um bloco, com o título curto que só a lista mostra (R27o-3). */
const textosDe = (b: Bloco): Trecho[][] => [...textosDosBlocos([b]), ...("tituloCurto" in b && b.tituloCurto ? [b.tituloCurto] : [])];

/** As fórmulas do texto, na ordem, cada uma com o lugar. */
function doTexto(blocos: readonly Bloco[]): FormulaNoLugar[] {
  let lugar = "no começo do texto";
  return blocos.flatMap((b) => {
    if (b.tipo === "titulo" || b.tipo === "apendice" || b.tipo === "anexo") {
      const titulo = textoSimples(b.trechos);
      const nome = b.tipo === "titulo" ? "na seção" : b.tipo === "apendice" ? "no apêndice" : "no anexo";
      if (titulo.trim()) lugar = `${nome} “${curto(titulo)}”`;
    }
    return (b.tipo === "equacao" ? [b] : textosDe(b).flatMap(formulasDe)).map((f) => ({ f, lugar }));
  });
}

/** As do trabalho inteiro: as do título (R27e-3), as dos resumos, as do texto e as dos títulos das obras. O título repetido no começo do texto não conta de novo. */
function doTrabalho(doc: Documento): FormulaNoLugar[] {
  const doComeco = tituloDoComecoDe(doc);
  const repetidas = new Set(formulasDosTitulos(doc.dados).map((f) => f.formula));
  return [
    ...formulasDosTitulos(doc.dados).map((f) => ({ f, lugar: "no título do trabalho" })),
    ...pecasDe(doc).flatMap((p) => (p.tipo === "resumo" ? [...formulasDosTitulos(p).map((f) => ({ f, lugar: "no título em outro idioma" })), ...formulasDe(p.paragrafos.flat()).map((f) => ({ f, lugar: "no resumo" }))] : [])),
    ...doTexto(textoDe(doc)).filter((x) => !doComeco || !repetidas.has(x.f.formula) || !doComeco.trechos.includes(x.f as Trecho)),
    ...doc.referencias.flatMap((r) => [r, ...(r.publicacao ? [r.publicacao] : [])].flatMap(formulasDosTitulos).map((f) => ({ f, lugar: `no título da obra “${curto(r.titulo)}”` }))),
  ];
}

const asPrimeiras = (todas: string[]): string => {
  const resto = todas.length - POR_EXTENSO;
  return `${todas.slice(0, POR_EXTENSO).join("; ")}${resto > 0 ? `; e mais ${resto}` : ""}`;
};

function dasQueNaoSeEntendem(formulas: FormulaNoLugar[]): string[] {
  const erros = formulas.flatMap(({ f, lugar }) => {
    const { erro } = lerFormula(f);
    return erro ? [`“${curto(f.formula)}”, ${lugar} (${erro.motivo})`] : [];
  });
  if (!erros.length) return [];
  if (erros.length === 1) return [`Não entendi a fórmula ${erros[0]}. Ela sai como o código, do jeito que foi escrita.`];
  return [`Não entendi ${erros.length} fórmulas, que saem como o código: ${asPrimeiras(erros)}.`];
}

/** O que é uma caixa em cada peça da fórmula: sem nada dentro, ela ficou por preencher. */
const CAIXAS: Partial<Record<No["tipo"], readonly string[]>> = {
  fracao: ["cima", "baixo"],
  raiz: ["dentro"],
  acento: ["dentro"],
  traco: ["dentro"],
  chave: ["dentro"],
  riscar: ["dentro"],
  caixa: ["dentro"],
  papel: ["dentro"],
  modulo: ["dentro"],
  indices: ["desce", "sobe"],
  empilhar: ["nota", "base"],
  funcao: ["nome"],
  texto: ["pedacos"],
};

function temCaixaVazia(nos: readonly No[]): boolean {
  return nos.some((n, i) => {
    // `{}` é uma caixa, menos no começo de uma conta, onde serve para o sinal ou o índice que vem depois (`{}^{14}C`, `{} + b`).
    if (n.tipo === "grupo" && !n.nos.length) return i > 0 || nos.length === 1;
    if (CAIXAS[n.tipo]?.some((c) => (n as unknown as Record<string, No[] | undefined>)[c]?.length === 0)) return true;
    if (n.tipo === "seta" && !n.cima.length && !n.baixo.length && !n.daQuimica) return true;
    if (n.tipo === "junto" && n.falta) return true;
    if (n.tipo === "cerca" && n.partes.every((p) => !p.length)) return true;
    return Object.entries(n).some(([campo, v]) => (n.tipo === "indices" && campo === "base" ? !!v && !(v.tipo === "grupo" && !v.nos.length) && temCaixaVazia([v]) : listas(v).some(temCaixaVazia)));
  });
}

/** As listas de peças que há num campo: a do argumento, as das células. */
function listas(v: unknown): No[][] {
  if (!Array.isArray(v) || !v.length) return [];
  if (v.every((x) => typeof x === "object" && x !== null && "tipo" in x)) return [v as No[]];
  return v.flatMap(listas);
}

/** A fórmula tem uma caixa que ficou por preencher. */
export const comCaixaVazia = (f: FormulaEscrita): boolean => !!lerFormula(f).formula?.linhas.some((l) => l.celulas.some(temCaixaVazia));

/** A caixa vazia aparece no aviso: “A = □/2”. */
const comACaixaAVista = (codigo: string): string => codigo.replace(/\{\s*\}/g, "{\\square}");

function dasCaixasVazias(formulas: FormulaNoLugar[]): string[] {
  const vazias = formulas.filter(({ f }) => comCaixaVazia(f)).map(({ f, lugar }) => `“${curto(codigoEmTexto(comACaixaAVista(codigoInteiro(f)))) || curto(f.formula)}”, ${lugar}`);
  if (!vazias.length) return [];
  if (vazias.length === 1) return [`Ficou uma caixa vazia na fórmula ${vazias[0]}. Ela não sai no arquivo: preencha ou apague.`];
  return [`Ficaram caixas vazias em ${vazias.length} fórmulas: ${asPrimeiras(vazias)}. Elas não saem no arquivo: preencha ou apague.`];
}

const avisosDas = (formulas: FormulaNoLugar[]): string[] => [...dasQueNaoSeEntendem(formulas), ...dasCaixasVazias(formulas)];

/** Os avisos das fórmulas do texto, para quem escreve: as que não se entendem e as que têm uma caixa vazia. */
export const avisosDasFormulasDoTexto = (blocos: readonly Bloco[]): string[] => avisosDas(doTexto(blocos));

/** Os mesmos do trabalho inteiro, com os resumos. */
export const avisosDasFormulas = (doc: Documento): string[] => avisosDas(doTrabalho(doc));

/** As que saem diferentes no Word, por motivo: o que ele não sabe desenhar. */
export function avisosDasFormulasNoWord(doc: Documento): string[] {
  const porMotivo = new Map<string, string[]>();
  for (const { f, lugar } of doTrabalho(doc)) {
    const { formula } = lerFormula(f);
    if (!formula) continue;
    for (const motivo of equacaoDoWord(formula).mudou) porMotivo.set(motivo, [...(porMotivo.get(motivo) ?? []), `“${curto(formulaEmTexto(f))}”, ${lugar}`]);
  }
  return [...porMotivo].map(([motivo, quais]) =>
    quais.length === 1 ? `No Word, a equação ${quais[0]}, sai ${motivo}.` : `No Word, ${quais.length} equações saem ${motivo}: ${asPrimeiras(quais)}.`,
  );
}

/** Todas as fórmulas do trabalho, na ordem: do título, dos resumos e do texto. As das obras não: elas não usam os atalhos do trabalho. */
export const formulasDoTrabalho = (dados: ComTitulo, abertura: readonly BlocoDaAbertura[], texto: readonly Bloco[]): string[] => [
  ...formulasDosTitulos(dados),
  ...abertura.flatMap((p) => (p.tipo === "resumo" ? [...formulasDosTitulos(p), ...formulasDe(p.paragrafos.flat())] : [])),
  ...texto.flatMap((b) => (b.tipo === "equacao" ? [b] : textosDe(b).flatMap(formulasDe))),
].map((f) => f.formula);

/** O trabalho tem alguma fórmula (no título, no texto, numa nota, num resumo ou no título de uma obra). */
export const temFormula = (doc: Documento): boolean =>
  [doc.dados, ...pecasDe(doc).flatMap((p) => (p.tipo === "resumo" ? [p] : [])), ...doc.referencias.flatMap((r) => [r, r.publicacao ?? {}])].some((d) => formulasDosTitulos(d).length > 0) ||
  pecasDe(doc).some((p) => p.tipo === "resumo" && formulasDe(p.paragrafos.flat()).length > 0) ||
  textoDe(doc).some((b) => (b.tipo === "equacao" ? !!b.formula.trim() : textosDe(b).some((t) => formulasDe(t).length > 0)));

/** O aviso das equações que o motor encolheu para caber na linha. `blocos`: o lugar de cada uma no texto. */
export function avisoDasLargas(doc: Documento, blocos: readonly number[]): string | null {
  const texto = textoDe(doc);
  const nomes = [...new Set(blocos)].flatMap((i) => {
    const b = texto[i];
    return b?.tipo === "equacao" ? [`“${curto(formulaEmTexto(b))}”`] : [];
  });
  if (!nomes.length) return null;
  if (nomes.length === 1) return `A equação ${nomes[0]} é mais larga que a linha e saiu menor, para caber. Para ela voltar ao tamanho normal, divida-a em duas linhas.`;
  return `${nomes.length} equações são mais largas que a linha e saíram menores, para caber: ${asPrimeiras(nomes)}. Para voltarem ao tamanho normal, divida cada uma em duas linhas.`;
}
