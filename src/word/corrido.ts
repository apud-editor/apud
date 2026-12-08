// O texto corrido no Word (6a-2): os trechos de um parágrafo (o texto com as
// marcas, as citações montadas, as notas e as referências cruzadas) viram os
// pedaços de um parágrafo do Word ("runs").
//
// - As marcas: itálico, negrito, sobrescrito; nas citações e nas referências,
//   também o subscrito, o versalete e o sublinhado; o endereço vira um
//   hiperlink, sem a cor nem o sublinhado do Word (como no PDF).
// - O trecho em outro idioma (3n-3b): o idioma do pedaço (`w:lang`), para o
//   corretor e a hifenização do Word.
// - A chamada que começa sobrescrita (a ABNT numérica, 14a) e a nota do Apud
//   colam na palavra de antes: o espaço que a pessoa deixou sai, como no PDF.
// - O "[ênfase adicionada]" da APA, logo depois do trecho em itálico (5g-1;
//   citacoes/enfase.ts, a mesma conta do PDF).
// - A referência cruzada (decisão da 6a-2): um campo REF do Word, com o texto
//   pronto ("Tabela 2") como resultado. O marcador fica na legenda da figura ou
//   da tabela, que a 6b-2 escreve (`marcadorDaIlustracao`).
// - A nota da pessoa e a nota do Apud (o sistema de notas, 14d): uma nota de
//   rodapé do Word, com o conteúdo dela.

import { TrocaDeAspas } from "../percurso/aspas";
import { ExternalHyperlink, FootnoteReferenceRun, Paragraph, SimpleField, TextRun, UnderlineType, type IRunOptions, type ParagraphChild } from "docx";
import { ehCitacao, ehNota, ehReferenciaCruzada, ehTexto, type Trecho } from "../documento/modelo";
import type { Pedaco } from "../citacoes/motor";
import type { PedacoDaLista } from "../citacoes/lista";
import { pedacosDaNota, type NotaMontada, type ReferenciasDasNotas } from "../citacoes/notas";
import { posicionarEnfase } from "../citacoes/enfase";
import type { CitacoesDoTrabalho } from "../percurso/citacoes";
import { ESTILOS, idiomaNoWord } from "./estilos";

/** O que o corrido precisa saber do trabalho. */
export interface Escrita {
  citacoes: CitacoesDoTrabalho;
  /** A expressão do destaque seu (APA), quando vai depois do trecho em itálico. */
  enfase?: string;
  /** O texto de uma referência cruzada e o marcador da ilustração (undefined: a ilustração foi apagada). */
  referencia(alvo: string): { texto: string; marcador?: string };
  /** As referências completas das notas do Apud (14d). */
  referenciasDasNotas?: ReferenciasDasNotas;
  /** O idioma do trabalho (o do trecho só muda quando é outro). */
  idioma: string | undefined;
}

/** Um pedaço do corrido antes de virar Word. */
type Peca =
  | { tipo: "texto"; texto: string; marcas: Marcas; idioma?: string; endereco?: string }
  | { tipo: "referencia"; texto: string; marcador?: string }
  | { tipo: "nota"; conteudo: Peca[] };

interface Marcas {
  negrito?: boolean;
  italico?: boolean;
  sobrescrito?: boolean;
  subscrito?: boolean;
  versalete?: boolean;
  sublinhado?: boolean;
}

/** O marcador (bookmark) da figura ou tabela de número `k` (a partir de 1), na ordem do texto: o alvo do campo REF. */
export const marcadorDaIlustracao = (k: number): string => `_apud_ilustracao_${k}`;

const deUmPedaco = (p: Pedaco | PedacoDaLista): Peca => ({
  tipo: "texto",
  texto: p.texto,
  marcas: {
    ...(p.negrito ? { negrito: true } : {}),
    ...(p.italico ? { italico: true } : {}),
    ...(p.sobrescrito ? { sobrescrito: true } : {}),
    ...(p.subscrito ? { subscrito: true } : {}),
    ...(p.versalete ? { versalete: true } : {}),
    ...("sublinhado" in p && p.sublinhado ? { sublinhado: true } : {}),
  },
  ...("endereco" in p && p.endereco ? { endereco: p.endereco } : {}),
});

/** Tira o espaço do fim do texto de antes (a chamada sobrescrita e a nota do Apud colam na palavra de antes). */
function colar(pecas: Peca[]): void {
  while (pecas.length) {
    const ultima = pecas[pecas.length - 1];
    if (ultima.tipo !== "texto") return;
    ultima.texto = ultima.texto.replace(/\s+$/, "");
    if (ultima.texto) return;
    pecas.pop();
  }
}

/** Os pedaços de uma referência pronta ou do conteúdo de uma nota (as marcas e os endereços das listas prontas). */
export const pecasDaLista = (pedacos: PedacoDaLista[]): Peca[] => pedacos.map(deUmPedaco);

/** O conteúdo de uma nota do Apud: numerada, uma nota de rodapé colada na palavra de antes; sem número, no lugar (num título, numa nota da pessoa). */
function notaDoApud(nota: NotaMontada, e: Escrita, pecas: Peca[]): void {
  const conteudo = pecasDaLista(pedacosDaNota(nota, e.referenciasDasNotas, (n) => ({ texto: String(n) })));
  if (nota.numero === undefined) {
    pecas.push(...conteudo);
    return;
  }
  colar(pecas);
  pecas.push({ tipo: "nota", conteudo });
}

/** Os pedaços de um texto (parágrafo, título, item), com as citações montadas na norma. */
export function pecasDosTrechos(trechos: Trecho[], e: Escrita): Peca[] {
  const pecas: Peca[] = [];
  for (const t of posicionarEnfase(trechos, e.enfase)) {
    if (ehCitacao(t)) {
      const c = e.citacoes.montada(t.citacao);
      c.pedacos.forEach((p, i) => {
        if (i === 0 && p.sobrescrito) colar(pecas);
        pecas.push(deUmPedaco(p));
      });
      if (c.nota) notaDoApud(c.nota, e, pecas);
    } else if (ehNota(t)) {
      e.citacoes.numeroDaNota(t.nota);
      pecas.push({ tipo: "nota", conteudo: pecasDosTrechos(t.nota.trechos, e) });
    } else if (ehReferenciaCruzada(t)) {
      pecas.push({ tipo: "referencia", ...e.referencia(t.referenciaCruzada.alvo) });
    } else if (ehTexto(t)) {
      const m = t.marcas ?? [];
      pecas.push({
        tipo: "texto",
        texto: t.texto,
        marcas: { ...(m.includes("negrito") ? { negrito: true } : {}), ...(m.includes("italico") ? { italico: true } : {}), ...(m.includes("sobrescrito") ? { sobrescrito: true } : {}) },
        ...(t.idioma ? { idioma: t.idioma } : {}),
      });
    }
  }
  return pecas;
}

/** As marcas de um pedaço como as do Word, por cima das de fora (`extra`: o destaque de um título que corre no parágrafo, por exemplo). */
function marcasDoWord(m: Marcas, extra: IRunOptions): IRunOptions {
  return {
    ...extra,
    ...(m.negrito ? { bold: true } : {}),
    ...(m.italico ? { italics: true } : {}),
    ...(m.sobrescrito ? { superScript: true } : {}),
    ...(m.subscrito ? { subScript: true } : {}),
    ...(m.versalete ? { smallCaps: true } : {}),
    ...(m.sublinhado ? { underline: { type: UnderlineType.SINGLE } } : {}),
  };
}

/** Os pedaços como filhos de um parágrafo do Word. */
export function filhosDoWord(pecas: Peca[], e: Escrita, extra: IRunOptions = {}, aspas = new TrocaDeAspas()): ParagraphChild[] {
  const filhos: ParagraphChild[] = [];
  for (const p of pecas) {
    if (p.tipo === "nota") {
      filhos.push(new FootnoteReferenceRun({ children: [new Paragraph({ style: ESTILOS.nota, children: filhosDoWord(p.conteudo, e) })] }));
    } else if (p.tipo === "referencia") {
      filhos.push(p.marcador ? new SimpleField(`REF ${p.marcador} \\h`, p.texto) : new TextRun({ text: p.texto, ...extra }));
    } else {
      if (!p.texto) continue;
      const idioma = p.idioma && idiomaNoWord(p.idioma) !== idiomaNoWord(e.idioma) ? { language: { value: idiomaNoWord(p.idioma) } } : {};
      const run = new TextRun({ text: aspas.trocar(p.texto, p.idioma ?? e.idioma), ...marcasDoWord(p.marcas, extra), ...idioma });
      filhos.push(p.endereco ? new ExternalHyperlink({ link: p.endereco, children: [run] }) : run);
    }
  }
  return filhos;
}

/** Os trechos de um texto como filhos de um parágrafo do Word. */
export const corrido = (trechos: Trecho[], e: Escrita, extra: IRunOptions = {}, aspas?: TrocaDeAspas): ParagraphChild[] => filhosDoWord(pecasDosTrechos(trechos, e), e, extra, aspas);
