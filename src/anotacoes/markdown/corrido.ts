// O texto de uma anotação em Markdown, e de volta (R15f). O negrito, o itálico, o riscado (`~~`) e o marca-texto (`==`) saem como
// o Obsidian e o Notion os escrevem; o sublinhado e as outras duas cores, que não têm sinal, em HTML, que os dois leem.
//
// Os sinais do Markdown não valem em qualquer lugar ("a**(b)**c" não é negrito). Por isso cada texto escrito é lido de volta aqui:
// se não disser o mesmo, as marcas dele saem em HTML, que vale sempre.

import { escapar, linhaSegura } from "../../markdown/inline";
import { semOsLiterais } from "../../trazer/texto/fonte";
import { textoCorrido, type PedacoDeFora } from "../../trazer/texto/forma";
import { pedacosDoMarkdown } from "../../trazer/texto/markdown";
import { MARCAS, type MarcaDaAnotacao, type TextoDaAnotacao } from "../modelo";
import { textoSemEmendas } from "../somar";

type Marca = MarcaDaAnotacao | "marca-texto";
/** De fora para dentro, quando duas marcas cobrem o mesmo pedaço. */
const ORDEM: readonly Marca[] = ["marca-texto", "sublinhado", "riscado", "negrito", "italico"];

const tem = (t: TextoDaAnotacao[number], m: Marca) => (m === "marca-texto" ? !!t.marcaTexto : !!t.marcas?.includes(m));

/**
 * O texto como um arquivo de Markdown consegue guardar: sem espaço nas pontas das linhas, e com as marcas começando e terminando
 * numa letra. Nada disso se vê.
 */
export function textoArrumado(t: TextoDaAnotacao): TextoDaAnotacao {
  let letras = t.flatMap(({ texto, marcas, marcaTexto }) => [...texto].map((c) => (c === "\n" ? { c, marcas: new Set<MarcaDaAnotacao>(), marcaTexto: undefined } : { c, marcas: new Set(marcas), marcaTexto })));
  letras = letras.filter((l, i) => {
    if (l.c === "\n" || !/[ \t]/.test(l.c)) return true;
    let [antes, depois] = [i - 1, i + 1];
    while (antes >= 0 && /[ \t]/.test(letras[antes].c)) antes--;
    while (depois < letras.length && /[ \t]/.test(letras[depois].c)) depois++;
    return antes >= 0 && letras[antes].c !== "\n" && depois < letras.length && letras[depois].c !== "\n";
  });
  while (letras[0]?.c === "\n") letras.shift();
  while (letras.at(-1)?.c === "\n") letras.pop();
  const branco = (i: number) => !letras[i].c.trim();
  const aparar = (vale: (i: number) => unknown, tirar: (i: number) => void) => {
    for (let i = 0; i < letras.length; ) {
      const cor = vale(i);
      if (!cor) {
        i++;
        continue;
      }
      let fim = i;
      while (fim < letras.length && vale(fim) === cor) fim++;
      for (let j = i; j < fim && branco(j); j++) tirar(j);
      for (let j = fim - 1; j >= i && branco(j); j--) tirar(j);
      i = fim;
    }
  };
  for (const m of MARCAS) aparar((i) => letras[i].marcas.has(m), (i) => letras[i].marcas.delete(m));
  aparar((i) => letras[i].marcaTexto, (i) => (letras[i].marcaTexto = undefined));
  return textoSemEmendas(letras.map(({ c, marcas, marcaTexto }) => ({ texto: c, marcas: MARCAS.filter((m) => marcas.has(m)), ...(marcaTexto ? { marcaTexto } : {}) })));
}

const COR_EM_HTML = { mel: "<mark>", verde: '<mark style="background: lightgreen">', rosa: '<mark style="background: pink">' } as const;
const EM_HTML: Record<MarcaDaAnotacao, string> = { negrito: "strong", italico: "em", sublinhado: "u", riscado: "s" };
const SINAL: Partial<Record<Marca, string>> = { negrito: "**", italico: "*", riscado: "~~" };

/** Cada pedaço dentro da marca que vai mais longe a partir dele. */
function comMarcas(t: TextoDaAnotacao, abertas: readonly Marca[], emHtml: boolean, dizer: (texto: string) => string): string {
  let saida = "";
  for (let i = 0; i < t.length; ) {
    let marca: Marca | null = null;
    let fim = i + 1;
    for (const m of ORDEM) {
      if (abertas.includes(m) || !tem(t[i], m)) continue;
      let j = i + 1;
      while (j < t.length && tem(t[j], m) && (m !== "marca-texto" || t[j].marcaTexto === t[i].marcaTexto)) j++;
      if (!marca || j > fim) [marca, fim] = [m, j];
    }
    if (!marca) saida += dizer(t[i].texto);
    else {
      const dentro = comMarcas(t.slice(i, fim), [...abertas, marca], emHtml, dizer);
      if (marca === "marca-texto") {
        const cor = t[i].marcaTexto!;
        saida += cor === "mel" && !emHtml ? `==${dentro}==` : `${COR_EM_HTML[cor]}${dentro}</mark>`;
      } else {
        const sinal = !emHtml && SINAL[marca];
        saida += sinal ? sinal + dentro + sinal : `<${EM_HTML[marca]}>${dentro}</${EM_HTML[marca]}>`;
      }
    }
    i = fim;
  }
  return saida;
}

const tudoComBarra = (t: string) => t.replace(/[!-/:-@[-`{-~]/g, "\\$&");

/** Como num trabalho, e o `=` da ponta não se junta ao `==` do marca-texto. */
const escaparAqui = (t: string) => escapar(t).replace(/(?<!\\)(?:^=|=$)/g, "\\=");

export interface Onde {
  /** O que vale uma quebra de linha: a barra no fim da linha ou, num título, `<br>`. */
  quebra?: string;
  /** O começo do texto não é o começo de uma linha (um título, um item). */
  noMeio?: boolean;
  /** O parágrafo começa com um rótulo daqui ("Comentário:"), mas é da pessoa: os dois-pontos levam a barra. */
  rotulo?: boolean;
}

/** O texto em Markdown, que o leitor lê igual. */
export function corridoEmMarkdown(t: TextoDaAnotacao, { quebra = "\\\n", noMeio = false, rotulo = false }: Onde = {}): string {
  const certo = textoArrumado(t);
  if (!certo.length) return "";
  const escrever = (emHtml: boolean, dizer: (texto: string) => string) => {
    const linhas = comMarcas(certo, [], emHtml, (x) => dizer(x).split("\n").join(quebra)).split("\n");
    return linhas.map((l, i) => (i || !noMeio ? linhaSegura(l) : l)).join("\n");
  };
  const comQuebras = (dizer: (x: string) => string) => (x: string) => x.split("\n").map(dizer).join("\n");
  const jeitos = [() => escrever(false, comQuebras(escaparAqui)), () => escrever(true, comQuebras(escaparAqui)), () => escrever(true, comQuebras(tudoComBarra))];
  const comORotulo = (e: string) => (rotulo ? e.replace(/\\?:/, "\\:") : e);
  const quero = JSON.stringify(certo);
  for (const jeito of jeitos) {
    const escrito = comORotulo(jeito());
    // O texto de um título ou de um item não começa uma linha: lido sozinho, ele poderia virar outra coisa.
    const lido = (comLiterais: boolean) => JSON.stringify(textoArrumado(semLiterais(textoDosPedacos(pedacosDoMarkdown(noMeio ? `x ${escrito}` : escrito, comLiterais), noMeio ? 2 : 0))));
    if (lido(false) === quero && lido(true) === quero) return escrito;
  }
  return comORotulo(jeitos[2]());
}

/** Os pedaços do leitor como texto de anotação. `pular`: quantas letras do começo não são dele. */
export function textoDosPedacos(pedacos: readonly PedacoDeFora[], pular = 0): TextoDaAnotacao {
  const saida: TextoDaAnotacao = [];
  for (const p of pedacos) {
    if (p.tipo === "quebra") saida.push({ texto: "\n" });
    else if (p.tipo === "nota") {
      const dela = textoDosPedacos(p.conteudo);
      if (dela.length) saida.push({ texto: " (nota: " }, ...dela, { texto: ")" });
    } else if (p.tipo === "texto") {
      const marcas = MARCAS.filter((m) => (m === "riscado" ? p.riscado : p.marcas?.includes(m)));
      saida.push({ texto: p.texto.replace(/[ \t]*\n[ \t]*/g, " "), ...(marcas.length ? { marcas } : {}), ...(p.marcaTexto ? { marcaTexto: p.marcaTexto } : {}) });
    } else saida.push({ texto: textoCorrido([p]) });
  }
  if (pular && saida[0]) saida[0] = { ...saida[0], texto: saida[0].texto.slice(pular) };
  return saida;
}
export const semLiterais = (t: TextoDaAnotacao): TextoDaAnotacao => t.map((x) => ({ ...x, texto: semOsLiterais(x.texto) })).filter((x) => x.texto);
