// As equações do que vem de fora (R27b): o que é uma equação em linha própria, e com que número.
//
// Cada leitor entrega as fórmulas no meio do texto (`FormulaDeFora`), e as contas daqui valem para todos os formatos:
// - a fórmula sozinha no parágrafo com o número do lado ("E = mc²    (3)") é uma equação com número, e o número escrito sai: no
//   trabalho, quem numera é o Apud. A sozinha e sem número só é equação quando o arquivo diz que ela tem uma linha dela;
// - a que tem uma linha dela no meio do parágrafo parte o parágrafo em dois, e a vírgula ou o ponto que vinha logo depois fica
//   com ela, como se escreve;
// - a tabela que só serve para pôr o número no lugar (uma equação e um número por linha, e mais nada) não é uma tabela.

import { comPontuacao, numeroEscrito, type EquacaoDeFora } from "../../equacoes/de-fora";
import { textoCorrido, type CelulaDeFora, type FormulaDeFora, type PedacoDeFora } from "./forma";

/** Uma equação achada, com o número que ela leva. */
export interface EquacaoAchada extends EquacaoDeFora {
  /** O pedaço de onde ela veio. */
  de: FormulaDeFora;
}

type Parte = { pedacos: PedacoDeFora[] } | { equacao: EquacaoAchada };

const vazio = (pedacos: readonly PedacoDeFora[]) => pedacos.every((p) => p.tipo === "texto" && !p.texto.trim());
/** Um ano, como o de uma citação ("(2019)", "(1905a)"): nenhum trabalho chega a tantas equações. */
const ANO = /^(?:1[5-9]|20)\d\d\p{L}?$/u;
/**
 * O número do lado da equação: entre parênteses ou colchetes, com algum algarismo, e não uma medida nem um ano ("(3)", "[2.1]",
 * "(A.4b)"). O "(0.1)" é o da equação que vem antes do primeiro capítulo.
 */
export function numeroDoLado(texto: string): string | undefined {
  const numero = /^\s*[([]\s*(?!0(?![.\-–][1-9]))[^\d]*\d.*[)\]]\s*$/.test(texto) ? numeroEscrito(texto) : undefined;
  return numero && !ANO.test(numero) ? numero : undefined;
}
/** Um número vem logo depois do outro ("(2.1)" e "(2.2)", "(3a)" e "(3b)")? */
function segue(antes: string, depois: string): boolean {
  const partir = (n: string) => /^(.*?)(\d+)(\p{L}*)$/u.exec(n);
  const [a, d] = [partir(antes), partir(depois)];
  if (!a || !d) return false;
  if (a[1] !== d[1]) return d[2] === "1";
  return Number(d[2]) - Number(a[2]) === 1 || (a[2] === d[2] && a[3] < d[3]);
}

const semTipo = ({ codigo, numero, numeros, mudou }: FormulaDeFora): EquacaoDeFora => ({ codigo, ...(numero ? { numero } : {}), ...(numeros ? { numeros } : {}), ...(mudou ? { mudou } : {}) });

/** Um parágrafo sem quebras de linha, partido nas equações dele. */
export function separarEquacoes(pedacos: readonly PedacoDeFora[]): Parte[] {
  const formulas = pedacos.filter((p) => p.tipo === "formula");
  if (!formulas.length) return [{ pedacos: [...pedacos] }];
  if (formulas.length === 1) {
    const [de] = formulas;
    const i = pedacos.indexOf(de);
    const [antes, depois] = [pedacos.slice(0, i), pedacos.slice(i + 1)];
    if ([...antes, ...depois].every((p) => p.tipo === "texto" || p.tipo === "referencia")) {
      const [a, d] = [textoCorrido(antes), textoCorrido(depois)];
      const sinal = /^[.,;:]/.exec(d)?.[0] ?? "";
      const numero = !a ? numeroDoLado(d.slice(sinal.length)) : d === sinal ? numeroDoLado(a) : undefined;
      if (numero) return [{ equacao: { ...semTipo(de), codigo: comPontuacao(de.codigo, sinal), ...(de.numeros ? {} : { numero }), de } }];
    }
  }
  const saida: Parte[] = [];
  let atual: PedacoDeFora[] = [];
  const fechar = () => {
    if (!vazio(atual)) saida.push({ pedacos: atual });
    atual = [];
  };
  let ultima: EquacaoAchada | null = null;
  for (const p of pedacos) {
    if (p.tipo === "formula" && p.propria) {
      fechar();
      ultima = { ...semTipo(p), de: p };
      saida.push({ equacao: ultima });
      continue;
    }
    if (ultima && p.tipo === "texto" && p.texto.trim()) {
      // O que vem colado na equação é dela: o número e a pontuação.
      const m = /^\s*([([]\s*[\p{L}\d.\-–]+\s*[)\]])?\s*([.,;:](?!\S))?\s*/u.exec(p.texto);
      // Seguido de mais texto, ele é da frase ("(5) mostrou que…"): tirá-lo comeria uma parte dela.
      const numero = m?.[1] && (m[2] || m[0].length === p.texto.length) ? numeroDoLado(m[1]) : undefined;
      if (numero && !ultima.numeros) ultima.numero = numero;
      if (m && (numero || !m[1])) {
        ultima.codigo = comPontuacao(ultima.codigo, m[2] ?? "");
        ultima = null;
        const texto = p.texto.slice(m[0].length);
        if (texto) atual.push({ ...p, texto });
        continue;
      }
    }
    if (!(p.tipo === "texto" && !p.texto.trim())) ultima = null;
    atual.push(p);
  }
  fechar();
  return saida;
}

/** O texto de uma legenda que é mesmo de uma tabela, e não o rótulo de uma equação ("Equação 3"). */
export const legendaDeTabela = (legenda: readonly PedacoDeFora[]): boolean => !/^\s*(?:equa|eq\.|f[oó]rmula)/i.test(textoCorrido(legenda));

/** O rótulo de uma tabela escrito à mão, sem o estilo de legenda: "Tabela 1 – Valores", ou só "Tabela 1", com o título na linha de baixo. */
export const rotuloDeTabela = (p: readonly PedacoDeFora[], { sozinho = false } = {}): boolean => (sozinho ? /^\s*(?:tabela|quadro|table|tabla|cuadro)\s+\d[\d.]*\s*$/i : /^\s*(?:tabela|quadro|table|tabla|cuadro)\s+\d[\d.]*\s*(?:[-–—:|]|$)/i).test(textoCorrido(p));
export const fonteDeTabela = (p: readonly PedacoDeFora[]): boolean => /^\s*(?:fonte|source|fuente)\s*:/i.test(textoCorrido(p));

/** A equação de cada linha da tabela que só põe o número no lugar; null quando ela é uma tabela de verdade. */
export function equacoesDaTabela(linhas: readonly CelulaDeFora[][]): { linha: number; formula: FormulaDeFora }[] | null {
  const saida: { linha: number; formula: FormulaDeFora }[] = [];
  let anterior: string | undefined;
  for (const [k, linha] of linhas.entries()) {
    const cheias = linha.map((c) => c.conteudo.filter((p) => !vazio(p))).filter((c) => c.length);
    if (!cheias.length) continue;
    if (cheias.length !== 2 || cheias.some((c) => c.length !== 1)) return null;
    const qual = cheias.findIndex(([p]) => p.some((x) => x.tipo === "formula"));
    if (qual < 0) return null;
    const [deEquacao, doNumero] = [cheias[qual][0], cheias[1 - qual][0]];
    if (doNumero.some((p) => p.tipo !== "texto")) return null;
    const numero = numeroDoLado(textoCorrido(doNumero));
    const partes = separarEquacoes(deEquacao.map((p) => (p.tipo === "formula" ? { ...p, propria: true as const } : p)));
    // Uma tabela de dados também pode ter uma fórmula e um valor entre parênteses em cada linha: os números de equação se seguem.
    if (!numero || (anterior && !segue(anterior, numero)) || partes.length !== 1 || !("equacao" in partes[0])) return null;
    anterior = numero;
    const { de, ...equacao } = partes[0].equacao;
    saida.push({ linha: k, formula: { ...de, ...equacao, ...(equacao.numeros ? {} : { numero }), propria: true } });
  }
  return saida.length ? saida : null;
}
