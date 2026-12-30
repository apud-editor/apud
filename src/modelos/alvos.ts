// O que a referência cruzada escreve (R23): "Tabela 2", "seção 2.1", "“Método”", "Apêndice A".
//
// Uma conta só, para a tela, a lista do "#", o PDF, o Word, o Markdown, o Localizar e a contagem de palavras. Ela junta
// as contas que já existiam: o número da figura e da tabela (ilustracoes.ts), o do título (titulos.ts), a letra do
// apêndice (documento/partes.ts).
//
// - O título com número, do Apud ou escrito à mão pela pessoa: "seção 2.1", sem o ponto que o modelo põe no fim.
// - O título sem número: o texto dele entre aspas curvas. Só o texto: uma nota, uma citação ou outra referência dentro
//   do título não vem junto (a nota sairia duas vezes, e duas referências que se apontam não acabariam nunca).
// - O apêndice e o anexo: o rótulo do modelo e a letra, como no texto, mas nunca todo em maiúsculas.
// - A parte de uma figura (R26b): o número da figura e a letra, sem parênteses: "Figura 3.1b". A letra é maiúscula ou
//   minúscula como o modelo a põe na figura.
// - A equação em linha própria com número (R27a-1): "equação 3" ou "equação (3)", como o modelo diz; com um número em cada
//   linha, ou letras, cada linha também ("equação 3b"). A que ficou sem número continua sendo achada, para a referência dizer
//   isso em vez de dizer que ela foi apagada.
// - "Só o número" (`soNumero`): o número ou a letra, quando o alvo tem; sem número, o texto de sempre.

import { CODIGO_DA_EQUACAO, linhasDoCodigo } from "../documento/equacao";
import { ehReferenciaCruzada, textosDosBlocos, textoSimples, trechosNaOrdemDeLeitura, type Bloco, type Documento, type Equacao, type Figura, type ParteDepoisDoTexto, type ReferenciaCruzada, type Tabela, type TipoDeTrabalho, type Titulo, type Trecho } from "../documento/modelo";
import { textoDe } from "../documento/lista";
import { letrasDasPartes, parteDeCadaBloco } from "../documento/partes";
import { tituloDoComeco, tituloPorExtenso } from "../documento/titulo-do-comeco";
import { nomeEntreAspas } from "../percurso/aspas";
import { formulaEmTexto } from "../equacoes/texto";
import { formaDasEquacoes, numerarEquacoes, numeroNaEquacao } from "./equacoes";
import { valorEfetivo } from "./herdar";
import { numerarIlustracoes, REFERENCIA_SEM_ALVO } from "./ilustracoes";
import { formaDasPartes, letraDaParte } from "./partes-da-figura";
import { formaDosTitulos, numeraSozinho, numeroEscritoNoTitulo } from "./titulos";
import type { ModeloResolvido } from "./tipos";

/** Os blocos que uma referência cruzada pode apontar. */
export type BlocoApontado = Figura | Tabela | Titulo | ParteDepoisDoTexto | Equacao;

export interface Alvo {
  /** O bloco apontado. Uma parte de figura (R26b) diz a figura dela, e qual parte é em `parte`. */
  bloco: BlocoApontado;
  /** O código do bloco ou da parte; ausente enquanto ninguém aponta para ele. */
  id?: string;
  /** A parte de uma figura: a posição dela (a partir de 0) e a letra que vai depois do número da figura ("b"). */
  parte?: { posicao: number; letra: string };
  /** Uma equação (R27a-1): qual linha é o alvo (a partir de 0; sem ela, o conjunto) e se ela ficou sem número. */
  equacao?: { linha?: number; semNumero?: true };
  /** A posição do bloco no texto. */
  indice: number;
  /** "Tabela 2", "seção 2.1", "“Método”", "Apêndice A". */
  texto: string;
  /** O número (ou a letra) sozinho; ausente quando o alvo não tem. */
  numero?: string;
  /** O número é posto pelo Apud: no Word, um campo que se atualiza. */
  numeroDoApud?: true;
  /** O título escrito no alvo, sem o número: só o texto. */
  titulo: string;
  /** O mesmo alvo de outro, achado por outro código (a linha de uma equação que passou a ter um número só). */
  outroCodigo?: true;
  /** O título do trabalho no começo do texto (R14h): não é uma seção, e a lista do "#" não o oferece. */
  doComeco?: true;
}

/** O que a conta precisa saber do trabalho, além do texto e do modelo. */
export interface TrabalhoDosAlvos {
  tipo: TipoDeTrabalho;
  /** O título do trabalho, por extenso (`tituloPorExtenso`): o bloco dele no começo do texto não é uma seção. */
  titulo: string;
}

/** A palavra "seção" no meio de uma frase, em cada idioma do Apud. */
const SECAO: Record<string, string> = { "pt-BR": "seção", en: "Section", es: "sección", fr: "section", it: "sezione", de: "Abschnitt" };

/** A palavra "equação" no meio de uma frase, em cada idioma do Apud. */
const EQUACAO: Record<string, string> = { "pt-BR": "equação", en: "Equation", es: "ecuación", fr: "équation", it: "equazione", de: "Gleichung" };
const EQUACAO_APAGADA = "[equação apagada]";
const EQUACAO_SEM_NUMERO = "[equação sem número]";

/** O começo do código dos títulos, dos apêndices e dos anexos: por ele, a referência sabe dizer o que foi apagado. */
export const CODIGO_DA_SECAO = "sec-";
const SECAO_APAGADA = "[seção apagada]";

const simNao = (modelo: ModeloResolvido, elemento: string, propriedade: string) => {
  const v = valorEfetivo(modelo, elemento, propriedade)?.valor;
  return v?.tipo === "simnao" && v.valor;
};

/** "APÊNDICE", no meio de uma frase, é "Apêndice"; um rótulo que não é todo em maiúsculas fica como está. */
const semGritar = (s: string) => (s === s.toLocaleUpperCase() ? s.charAt(0) + s.slice(1).toLocaleLowerCase() : s);

const umaLinha = (trechos: Trecho[]) => textoSimples(trechos).replace(/\s+/g, " ").trim();
const soOTexto = (b: Titulo | ParteDepoisDoTexto | Figura | Tabela) => umaLinha("trechos" in b ? b.trechos : b.titulo);
const comId = (id: string | undefined) => (id ? { id } : {});

/** O texto do título entre aspas: as que já estavam nele, retas ou curvas, viram as de dentro. */
const entreAspas = (titulo: string) => nomeEntreAspas(titulo.replace(/[“”]/g, '"'));

/** Se o título sai no trabalho: um texto, uma citação ou uma nota. O vazio não sai, não conta e não é alvo. */
const temAlgo = (b: Titulo) => b.trechos.some((t) => !("texto" in t) || t.texto.trim());

/**
 * O número de seção que a pessoa escreveu em cada título. O que tem ponto ("2.1", "2.") é um número. O sozinho ("2") só é
 * quando a palavra seguinte começa em maiúscula e ele é o 1 ou tem vizinho (outro título começa em 1 ou em 3): o "10" de
 * "10 anos de estágio" é do título, e a referência não pode mandar o leitor para uma seção 10 que não existe.
 */
function numerosEscritos(titulos: string[]): ReturnType<typeof numeroEscritoNoTitulo>[] {
  const lidos = titulos.map(numeroEscritoNoTitulo).map((n) => (n && !n.numero.includes(".") && !/^[^\p{L}]*\p{Lu}/u.test(n.resto) ? undefined : n));
  const primeiros = new Set(lidos.flatMap((n) => (n ? [Number.parseInt(n.numero, 10)] : [])));
  return lidos.map((n) => {
    if (!n || n.numero.includes(".")) return n;
    const k = Number(n.numero);
    return k === 1 || primeiros.has(k - 1) || primeiros.has(k + 1) ? n : undefined;
  });
}

/** Cada bloco que uma referência pode apontar, na ordem do texto, com o que ela escreve. */
export function alvosDasReferencias(blocos: Bloco[], modelo: ModeloResolvido, trabalho: TrabalhoDosAlvos): Alvo[] {
  const dasPartes = formaDasPartes(modelo);
  const alvos: Alvo[] = numerarIlustracoes(blocos, modelo).flatMap((n) => {
    const { bloco, indice } = n;
    const daFigura: Alvo = { bloco, ...comId(bloco.id), indice, texto: `${n.rotulo} ${n.numeroEscrito}`, numero: n.numeroEscrito, numeroDoApud: true, titulo: soOTexto(bloco) };
    const partes = (bloco.tipo === "figura" && bloco.partes) || [];
    return [
      daFigura,
      ...partes.map((p, posicao): Alvo => {
        const letra = letraDaParte(dasPartes, posicao);
        return { bloco, ...comId(p.id), parte: { posicao, letra }, indice, texto: daFigura.texto + letra, numero: n.numeroEscrito + letra, numeroDoApud: true, titulo: umaLinha(p.legenda ?? []) };
      }),
    ];
  });

  const partes = parteDeCadaBloco(blocos);
  const titulos = blocos.flatMap((bloco, indice) => (bloco.tipo === "titulo" && temAlgo(bloco) ? [{ bloco, indice }] : []));
  const formas = formaDosTitulos(
    modelo,
    titulos.map(({ bloco, indice }) => ({ nivel: bloco.nivel, excecoes: bloco.excecoes, numaParte: !!partes[indice] })),
    trabalho.tipo,
  );
  const doComeco = tituloDoComeco(blocos, trabalho.titulo);
  const idioma = modelo.traducao?.idioma.codigo ?? "pt-BR";
  const secao = SECAO[idioma] ?? SECAO["pt-BR"];
  // O número escrito à mão, onde o modelo não numera (num apêndice, nenhum numera). O título do trabalho não é uma seção.
  const escritos = numerosEscritos(titulos.map(({ bloco, indice }) => (bloco !== doComeco && (partes[indice] || !numeraSozinho(modelo, bloco.nivel)) ? soOTexto(bloco) : "")));
  titulos.forEach(({ bloco, indice }, i) => {
    const inteiro = soOTexto(bloco);
    const escrito = escritos[i];
    const doApud = formas[i].numero;
    const numero = (doApud ?? escrito?.numero)?.replace(/\.$/, "");
    const titulo = escrito?.resto ?? inteiro;
    if (!numero && !titulo) return;
    alvos.push({
      bloco,
      ...comId(bloco.id),
      indice,
      texto: numero ? `${secao} ${numero}` : entreAspas(titulo),
      ...(numero ? { numero } : {}),
      ...(doApud ? { numeroDoApud: true as const } : {}),
      titulo,
      ...(bloco === doComeco ? { doComeco: true as const } : {}),
    });
  });

  for (const [bloco, { letra, quantas }] of letrasDasPartes(blocos)) {
    if (bloco.tipo !== "apendice" && bloco.tipo !== "anexo") continue;
    const elemento = `depois.${bloco.tipo}`;
    const rotulo = semGritar(valorEfetivo(modelo, elemento, "rótulo")?.texto ?? (bloco.tipo === "anexo" ? "Anexo" : "Apêndice"));
    const comLetra = quantas > 1 || simNao(modelo, elemento, "letra quando há um só");
    alvos.push({
      bloco,
      ...comId(bloco.id),
      indice: blocos.indexOf(bloco),
      texto: comLetra ? `${rotulo} ${letra}` : rotulo,
      ...(comLetra ? { numero: letra } : {}),
      titulo: soOTexto(bloco),
    });
  }
  alvos.push(...alvosDasEquacoes(blocos, modelo, EQUACAO[idioma] ?? EQUACAO["pt-BR"]));
  return alvos.sort((a, b) => a.indice - b.indice);
}

/**
 * As equações em linha própria: o conjunto, quando ele tem um número, e cada linha que tem o seu. O código do conjunto e o de cada
 * linha sempre levam a algum lugar enquanto a equação existe: quem apontava o conjunto, e agora cada linha tem o seu número, chega
 * à primeira; quem apontava uma linha, e agora o conjunto tem um só, chega a ele.
 */
function alvosDasEquacoes(blocos: Bloco[], modelo: ModeloResolvido, palavra: string): Alvo[] {
  const saida: Alvo[] = [];
  const forma = formaDasEquacoes(modelo);
  const numeros = new Map(numerarEquacoes(blocos, modelo).map((n) => [n.bloco as Bloco, n]));
  blocos.forEach((bloco, indice) => {
    if (bloco.tipo !== "equacao") return;
    const n = numeros.get(bloco);
    const comNumero = (numero: string, titulo: string, id?: string, linha?: number): Alvo => {
      const escrito = forma.parentesesNaReferencia ? numeroNaEquacao(numero, forma) : numero;
      return { bloco, ...comId(id), equacao: linha === undefined ? {} : { linha }, indice, texto: `${palavra} ${escrito}`, numero: escrito, titulo: formulaEmTexto(titulo) };
    };
    const semNumero = (id: string, linha?: number): Alvo => ({ bloco, id, equacao: { ...(linha === undefined ? {} : { linha }), semNumero: true }, indice, texto: EQUACAO_SEM_NUMERO, titulo: formulaEmTexto(bloco.formula) });

    const doConjunto = n?.numero !== undefined ? comNumero(n.numero, bloco.formula, bloco.id) : undefined;
    if (doConjunto) saida.push(doConjunto);
    const codigos = n?.linhas ? linhasDoCodigo(bloco.formula) : [];
    const dasLinhas = (n?.linhas ?? []).map((l, i) => (l.numero !== undefined ? comNumero(l.numero, codigos[i], bloco.linhas?.[i]?.id, i) : undefined));
    saida.push(...dasLinhas.filter((a) => a !== undefined));

    // Os códigos que o arquivo guarda e que ainda não levam a lugar nenhum.
    if (bloco.id && !doConjunto) {
      const primeira = dasLinhas.find((a) => a !== undefined);
      saida.push(primeira ? { ...primeira, id: bloco.id, outroCodigo: true } : semNumero(bloco.id));
    }
    (bloco.linhas ?? []).forEach(({ id }, i) => {
      if (!id || dasLinhas[i]) return;
      saida.push(doConjunto && !n?.linhas ? { ...doConjunto, id, outroCodigo: true } : semNumero(id, i));
    });
  });
  return saida;
}

/** O que se oferece a quem procura um alvo: sem o título do trabalho, sem a equação sem número e sem o que já está na lista por outro código. */
export const alvoSeOferece = (a: Alvo) => !a.doComeco && !a.equacao?.semNumero && !a.outroCodigo;

/** Os alvos que alguém pode apontar pelo código, para a referência achar o dela. */
export function alvosPeloId(alvos: readonly Alvo[]): Map<string, Alvo> {
  const saida = new Map<string, Alvo>();
  for (const a of alvos) if (a.id && !saida.has(a.id)) saida.set(a.id, a);
  return saida;
}

/** O que a referência escreve quando o alvo não está mais no trabalho. */
export const semOAlvo = (id: string): string => (id.startsWith(CODIGO_DA_SECAO) ? SECAO_APAGADA : id.startsWith(CODIGO_DA_EQUACAO) ? EQUACAO_APAGADA : REFERENCIA_SEM_ALVO);

/** O texto de uma referência cruzada. */
export function textoDaReferenciaCruzada(alvos: ReadonlyMap<string, Pick<Alvo, "texto" | "numero">>, r: ReferenciaCruzada): string {
  const alvo = alvos.get(r.alvo);
  if (!alvo) return semOAlvo(r.alvo);
  return (r.soNumero && alvo.numero) || alvo.texto;
}

/** O que o texto tem para apontar e o que ele aponta: a conta das três saídas (PDF, Word e Markdown). */
export interface AlvosDoTrabalho {
  /** O texto de uma referência e o alvo dela (sem ele, o alvo foi apagado). */
  daReferencia(r: ReferenciaCruzada): { texto: string; alvo?: Alvo };
  /** Os títulos, apêndices e anexos que alguém aponta, também de dentro de uma nota, com a posição de cada um (a partir de 1). */
  secoesApontadas: Map<BlocoApontado, number>;
  /** As figuras e tabelas de que alguém quer "só o número". */
  soPeloNumero: Set<BlocoApontado>;
  /** Se há alguma referência cruzada no texto. */
  temReferencias: boolean;
}

export function alvosDoTrabalho(doc: Documento, modelo: ModeloResolvido): AlvosDoTrabalho {
  const blocos = textoDe(doc);
  const referencias = textosDosBlocos(blocos).flatMap((ts) => trechosNaOrdemDeLeitura(ts).flatMap(({ trecho }) => (ehReferenciaCruzada(trecho) ? [trecho.referenciaCruzada] : [])));
  const alvos = alvosDasReferencias(blocos, modelo, { tipo: doc.dados.tipo, titulo: tituloPorExtenso(doc.dados) });
  const pelosIds = alvosPeloId(alvos);
  const ehIlustracao = (b: BlocoApontado) => b.tipo === "figura" || b.tipo === "tabela";
  const ehSecao = (b: BlocoApontado) => !ehIlustracao(b) && b.tipo !== "equacao";
  const apontados = new Set(referencias.flatMap((r) => pelosIds.get(r.alvo)?.bloco ?? []));
  return {
    daReferencia: (r) => ({ texto: textoDaReferenciaCruzada(pelosIds, r), alvo: pelosIds.get(r.alvo) }),
    secoesApontadas: new Map(alvos.filter((a) => apontados.has(a.bloco) && ehSecao(a.bloco)).map((a, i) => [a.bloco, i + 1])),
    soPeloNumero: new Set(referencias.flatMap((r) => (r.soNumero ? (pelosIds.get(r.alvo)?.bloco ?? []) : [])).filter(ehIlustracao)),
    temReferencias: referencias.length > 0,
  };
}
