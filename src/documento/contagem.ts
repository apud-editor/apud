// A contagem de palavras e de caracteres por parte (17c; decisão 37, ideia 12; decisão 11: só informação, o Apud
// não confere limites).
//
// Função pura: recebe o documento e três perguntas que só a tela sabe responder (o texto que cada citação mostra
// na norma, o texto de cada referência cruzada e o rótulo de cada resumo). As revistas contam de jeitos
// diferentes; com tudo separado, a pessoa soma o que a revista pede.
//
// O que conta em cada linha:
//   - Resumo e abstract: o texto do resumo (sem o título e sem as palavras-chave);
//   - Texto: tudo o que não é das outras linhas, na ordem do texto: títulos, parágrafos, listas, citações longas,
//     epígrafes, legendas e células de tabela. Blocos soltos antes do primeiro título também. A citação conta pelo
//     texto que mostra ("(SILVA, 2020)"), como o Word; a referência cruzada, pelo rótulo ("Tabela 2");
//   - Capítulos: cada título de nível 1 e o que vem até o próximo. É uma divisão do Texto: não entra na soma. O título
//     do trabalho no começo do texto (R14h) não é um capítulo, e as palavras dele não contam, como na capa;
//   - Notas: o texto de todas as notas de rodapé (as da pessoa e as que o Apud monta), que não entram no Texto;
//   - Glossário, Referências e cada Apêndice e Anexo: linhas à parte (o Glossário só quando existe);
//   - Total: a soma de tudo, sem repetir os capítulos.
// A numeração dos títulos é automática e não é texto escrito, então não conta. A Abertura
// tem uma linha só dela (R27o-6), com o que se lê nas folhas e nos textos dela, sem os resumos (que já têm a deles) e
// sem o sumário e as listas, montados sozinhos; os textos que saíram dela e ficam guardados não contam.
// Um título sem nada escrito embaixo dele ainda é só o esqueleto que o trabalho novo traz: não conta (R27o-6, item 54).

import { ehCitacao, ehFormula, ehNota, ehReferenciaCruzada, ehTexto, textoSimples, textosDosBlocos, type Abertura, type Bloco, type Citacao, type ReferenciaCruzada, type Resumo, type Trecho } from "./modelo";
import { formulaComoPalavra } from "../equacoes/texto";
import { ehCapitulo, tituloDoComeco } from "./titulo-do-comeco";
import { letrasDasPartes, parteDeCadaBloco } from "./partes";

/** Quanto tem um trecho de texto. Os caracteres não contam o fim de parágrafo. */
export interface Medida {
  palavras: number;
  caracteres: number;
  /** Os caracteres sem os espaços. */
  semEspacos: number;
}

export interface LinhaDaContagem extends Medida {
  id: string;
  rotulo: string;
  /** Um capítulo: parte do Texto, mostrado embaixo dele. */
  recuada?: true;
  /** A linha existe, mas não há de onde contar (as Referências, sem lista no texto). */
  semDados?: true;
}

export interface Contagem {
  linhas: LinhaDaContagem[];
  /** O Texto: o número da barra de status. */
  texto: Medida;
  total: Medida;
}

/** O que a citação mostra: no texto e, no sistema de notas, na nota de rodapé (a que o Apud monta). */
export interface TextoDaCitacao {
  corpo: string;
  nota?: string;
}

export interface EntradaDaContagem {
  abertura: Pick<Abertura, "blocos">;
  blocos: Bloco[];
  /** O título do trabalho, por extenso (`tituloPorExtenso`), para achar o bloco dele no começo do texto. */
  titulo: string;
  /** O texto de cada citação do trabalho, na norma. */
  citacao: (c: Citacao) => TextoDaCitacao;
  /** O texto da referência cruzada ("Tabela 2", "seção 2.1"). */
  referenciaCruzada: (r: ReferenciaCruzada) => string;
  /** O rótulo de um resumo ("Resumo", "Abstract"). */
  rotuloDoResumo: (r: Resumo) => string;
  /** O texto de cada referência da lista (as consultadas também); null: o texto não tem bloco de lista. */
  referencias: string[] | null;
  /** O texto das folhas da Abertura, sem os resumos. Ausente: a linha não aparece. */
  daAbertura?: string[];
}

class Soma implements Medida {
  palavras = 0;
  caracteres = 0;
  semEspacos = 0;

  add(texto: string) {
    const t = texto.replace(/\s+/g, " ").trim();
    if (!t) return;
    const letras = Array.from(t);
    this.palavras += t.split(" ").length;
    this.caracteres += letras.length;
    this.semEspacos += letras.filter((l) => l !== " ").length;
  }

  medida(): Medida {
    return { palavras: this.palavras, caracteres: this.caracteres, semEspacos: this.semEspacos };
  }
}

/** "RESUMO" (como o modelo o escreve na folha) vira "Resumo" na lista; um rótulo que já tem minúsculas fica como está. */
const rotuloLegivel = (rotulo: string): string => (rotulo === rotulo.toUpperCase() && rotulo !== rotulo.toLowerCase() ? rotulo.charAt(0) + rotulo.slice(1).toLowerCase() : rotulo);

const mais = (a: Medida, b: Medida): Medida => ({ palavras: a.palavras + b.palavras, caracteres: a.caracteres + b.caracteres, semEspacos: a.semEspacos + b.semEspacos });
const ZERO: Medida = { palavras: 0, caracteres: 0, semEspacos: 0 };

/** As medidas de um texto qualquer (a seleção do editor). */
export function contarTexto(texto: string): Medida {
  const s = new Soma();
  s.add(texto);
  return s.medida();
}

/** As citações do trabalho na ordem do texto (a ordem em que o editor as lê), com as de dentro das notas logo depois do número da nota. */
export function citacoesNaOrdem(blocos: Bloco[]): Citacao[] {
  const saida: Citacao[] = [];
  for (const trechos of textosDosBlocos(blocos)) {
    for (const t of trechos) {
      if (ehCitacao(t)) saida.push(t.citacao);
      else if (ehNota(t)) for (const dentro of t.nota.trechos) if (ehCitacao(dentro)) saida.push(dentro.citacao);
    }
  }
  return saida;
}

/** Um parágrafo: o texto que aparece nele e o texto de cada nota que sai dele. */
function lerTrechos(trechos: Trecho[], e: EntradaDaContagem): { corpo: string; notas: string[] } {
  let corpo = "";
  const notas: string[] = [];
  const umTrecho = (t: Trecho): string => {
    if (ehTexto(t)) return t.texto;
    if (ehReferenciaCruzada(t)) return e.referenciaCruzada(t.referenciaCruzada);
    if (ehFormula(t)) return formulaComoPalavra(t);
    if (ehCitacao(t)) {
      const c = e.citacao(t.citacao);
      if (c.nota) notas.push(c.nota);
      return c.corpo;
    }
    return "";
  };
  for (const t of trechos) {
    if (ehNota(t)) {
      // A citação de dentro de uma nota conta como texto da nota; a nota que o Apud monta para ela não abre outra.
      notas.push(t.nota.trechos.map((d) => (ehCitacao(d) ? e.citacao(d.citacao).corpo : umTrecho(d))).join(""));
    } else corpo += umTrecho(t);
  }
  return { corpo, notas };
}

/** O texto de cada parágrafo de um bloco, na ordem, e o das notas dele. */
function textosDoBloco(b: Bloco, e: EntradaDaContagem): { paragrafos: string[]; notas: string[] } {
  const paragrafos: string[] = [];
  const notas: string[] = [];
  for (const trechos of textosDosBlocos([b])) {
    const { corpo, notas: dele } = lerTrechos(trechos, e);
    paragrafos.push(corpo);
    notas.push(...dele);
  }
  if (b.tipo === "epigrafe" && b.autoria) paragrafos.push(b.autoria);
  return { paragrafos, notas };
}

const tituloDe = (b: Bloco): string => (b.tipo === "titulo" || b.tipo === "apendice" || b.tipo === "anexo" ? textoSimples(b.trechos).trim() : "");

/** Os títulos que já têm algo escrito embaixo, até o próximo do mesmo nível ou de um nível acima. */
function titulosComTexto(blocos: readonly Bloco[], textos: readonly { paragrafos: string[] }[]): Set<Bloco> {
  const saida = new Set<Bloco>();
  let abertos: { bloco: Bloco; nivel: number }[] = [];
  blocos.forEach((b, i) => {
    if (b.tipo === "titulo") {
      abertos = [...abertos.filter((t) => t.nivel < b.nivel), { bloco: b, nivel: b.nivel }];
    } else if (b.tipo === "apendice" || b.tipo === "anexo" || b.tipo === "glossario") {
      abertos = [];
    } else if (textos[i].paragrafos.some((p) => p.trim())) {
      for (const t of abertos) saida.add(t.bloco);
    }
  });
  return saida;
}

export function contarTrabalho(e: EntradaDaContagem): Contagem {
  const resumos = e.abertura.blocos.flatMap((b) => (b.tipo === "resumo" ? [b] : []));
  const linhasDosResumos = resumos.map((r, i): LinhaDaContagem => {
    const s = new Soma();
    for (const p of r.paragrafos) s.add(p.map((t) => (ehFormula(t) ? formulaComoPalavra(t) : t.texto)).join(""));
    return { id: `resumo-${i}`, rotulo: rotuloLegivel(e.rotuloDoResumo(r)), ...s.medida() };
  });

  const texto = new Soma();
  const notas = new Soma();
  const glossario = new Soma();
  let temGlossario = false;
  const capitulos: { rotulo: string; soma: Soma }[] = [];
  const partes = new Map<Bloco, { rotulo: string; soma: Soma }>();
  const letras = letrasDasPartes(e.blocos);
  const daParte = parteDeCadaBloco(e.blocos);
  const doComeco = tituloDoComeco(e.blocos, e.titulo);
  let capitulo: { rotulo: string; soma: Soma } | null = null;

  const textos = e.blocos.map((b) => textosDoBloco(b, e));
  const comTexto = titulosComTexto(e.blocos, textos);
  e.blocos.forEach((b, i) => {
    const { paragrafos, notas: dasNotas } = textos[i];
    dasNotas.forEach((n) => notas.add(n));
    const parte = daParte[i];
    if (parte) {
      let alvo = partes.get(parte);
      if (!alvo) {
        const nome = parte.tipo === "apendice" ? "Apêndice" : "Anexo";
        const titulo = tituloDe(parte);
        alvo = { rotulo: `${nome} ${letras.get(parte)?.letra ?? ""}`.trim() + (titulo ? `: ${titulo}` : ""), soma: new Soma() };
        partes.set(parte, alvo);
      }
      paragrafos.forEach((p) => alvo.soma.add(p));
      capitulo = null;
      return;
    }
    if (b.tipo === "glossario") {
      temGlossario = true;
      paragrafos.forEach((p) => glossario.add(p));
      capitulo = null;
      return;
    }
    if (b === doComeco) return;
    if (ehCapitulo(b, doComeco)) {
      capitulo = { rotulo: tituloDe(b) || "Capítulo sem título", soma: new Soma() };
      capitulos.push(capitulo);
    }
    if (b.tipo === "titulo" && !comTexto.has(b)) return;
    paragrafos.forEach((p) => {
      texto.add(p);
      capitulo?.soma.add(p);
    });
  });

  const referencias = new Soma();
  e.referencias?.forEach((r) => referencias.add(r));

  const abertura = new Soma();
  // Uma linha só de traços (a data da aprovação por preencher) não é palavra.
  e.daAbertura?.forEach((t) => /[\p{L}\p{N}]/u.test(t) && abertura.add(t));
  const daAbertura: LinhaDaContagem[] = e.daAbertura ? [{ id: "abertura", rotulo: linhasDosResumos.length ? "Abertura, sem os resumos" : "Abertura", ...abertura.medida() }] : [];

  const linhas: LinhaDaContagem[] = [...daAbertura, ...linhasDosResumos, { id: "texto", rotulo: "Texto", ...texto.medida() }];
  capitulos.forEach((c, i) => linhas.push({ id: `capitulo-${i}`, rotulo: c.rotulo, recuada: true, ...c.soma.medida() }));
  linhas.push({ id: "notas", rotulo: "Notas", ...notas.medida() });
  if (temGlossario) linhas.push({ id: "glossario", rotulo: "Glossário", ...glossario.medida() });
  linhas.push({ id: "referencias", rotulo: "Referências", ...referencias.medida(), ...(e.referencias === null ? { semDados: true as const } : {}) });
  let n = 0;
  for (const p of partes.values()) linhas.push({ id: `parte-${n++}`, rotulo: p.rotulo, ...p.soma.medida() });

  const total = linhas.filter((l) => !l.recuada).reduce<Medida>((soma, l) => mais(soma, l), ZERO);
  linhas.push({ id: "total", rotulo: "Total", ...total });
  return { linhas, texto: texto.medida(), total };
}
