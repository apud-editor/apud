// Os ajustes que o Markdown pede depois de lido (16c): o que o Apud escreveu no alto do trabalho volta para
// a Abertura, a figura reaproveita a identificação que o Apud escreve, e a lista de referências do Pandoc
// perde o título repetido.
//
// Tudo isto trabalha só com a forma comum (blocos de fora), sem saber de Markdown: o que é exato (o título que
// o Apud escreve, a identificação igual ao texto da imagem) entra; o que é só parecido fica como texto, e a 16f
// o sugere (decisão da 16a: os títulos feitos à mão, as legendas e a fonte entram como sugestão).

import type { BlocoDeFora, PedacoDeFora, TextoDaAberturaDeFora } from "./forma";
import { textoCorrido } from "./forma";

/** O texto para comparar: minúsculas, sem acentos e sem pontuação. */
export const paraComparar = (t: string): string =>
  t
    .normalize("NFD")
    .replace(/\p{M}/gu, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, " ")
    .trim();

/** Os títulos que o Apud escreve na Abertura (o modelo e o idioma decidem a forma: as caixas altas e os idiomas valem). */
export const RESUMOS: Record<string, string> = { resumo: "pt-BR", abstract: "en", resumen: "es", resume: "fr", riassunto: "it", zusammenfassung: "de" };
const AGRADECIMENTOS = new Set(["agradecimentos", "acknowledgments", "acknowledgements", "agradecimientos", "remerciements", "ringraziamenti", "danksagung"]);
const SIGLAS = new Set(["lista de abreviaturas e siglas", "lista de siglas", "lista de abreviaturas", "lista de siglas e abreviaturas", "abreviaturas e siglas", "siglas e abreviaturas", "list of abbreviations", "list of acronyms"]);
const SIMBOLOS = new Set(["lista de simbolos", "list of symbols"]);
const ERRATA = new Set(["errata"]);
/** O título da lista de referências que o Apud escreve e que o `{#refs}` do Pandoc substitui. */
export const TITULOS_DAS_REFERENCIAS = new Set(["referencias", "referencias bibliograficas", "references", "bibliografia", "bibliography", "referencias consultadas"]);

type Tipo = { tipo: "resumo"; idioma: string } | { tipo: "agradecimentos" } | { tipo: "listaDeSiglas" } | { tipo: "listaDeSimbolos" } | { tipo: "errata" };

function tipoDoTitulo(texto: string): Tipo | null {
  const t = paraComparar(texto);
  if (RESUMOS[t]) return { tipo: "resumo", idioma: RESUMOS[t] };
  if (AGRADECIMENTOS.has(t)) return { tipo: "agradecimentos" };
  if (SIGLAS.has(t)) return { tipo: "listaDeSiglas" };
  if (SIMBOLOS.has(t)) return { tipo: "listaDeSimbolos" };
  if (ERRATA.has(t)) return { tipo: "errata" };
  return null;
}

export const PALAVRAS_CHAVE = /^(palavras?[- ]chave|keywords?|palabras?[- ]clave|mots?[- ]cl[eé]s|parole chiave|schl[uü]sselw[oö]rter)\s*:\s*/i;

/** Corta os primeiros `n` caracteres do texto de uns pedaços (o rótulo "Palavras-chave:"). */
function semOComeco(pedacos: PedacoDeFora[], n: number): PedacoDeFora[] {
  const saida: PedacoDeFora[] = [];
  let falta = n;
  for (const p of pedacos) {
    if (falta > 0 && p.tipo === "texto") {
      if (p.texto.length <= falta) {
        falta -= p.texto.length;
        continue;
      }
      saida.push({ ...p, texto: p.texto.slice(falta) });
      falta = 0;
    } else saida.push(p);
  }
  return saida;
}

/** Parte uns pedaços no primeiro separador (` – `): antes e depois, com as marcas de cada lado. Nulo se não há. */
function dividirNoSeparador(pedacos: PedacoDeFora[]): [PedacoDeFora[], PedacoDeFora[]] | null {
  for (let i = 0; i < pedacos.length; i++) {
    const p = pedacos[i];
    if (p.tipo !== "texto") continue;
    const m = /\s[–—-]\s/.exec(p.texto);
    if (!m) continue;
    const antes: PedacoDeFora[] = [...pedacos.slice(0, i), ...(p.texto.slice(0, m.index) ? [{ ...p, texto: p.texto.slice(0, m.index) }] : [])];
    const depois: PedacoDeFora[] = [...(p.texto.slice(m.index + m[0].length) ? [{ ...p, texto: p.texto.slice(m.index + m[0].length) }] : []), ...pedacos.slice(i + 1)];
    return textoCorrido(antes) && textoCorrido(depois) ? [antes, depois] : null;
  }
  return null;
}

/** Os nomes de costume das partes de um resumo, sozinhos na linha. */
const NOME_DE_PARTE = /^(introdução|contexto|fundamentos?|justificativa|objetivos?|materia(l|is) e métodos?|métodos?|metodologia|resultados?|resultados e discussão|discussão|conclus(ão|ões)|considerações finais|introduction|background|context|aims?|objectives?|purpose|materials? and methods?|methods?|methodology|results?|results and discussion|findings|discussion|conclusions?|introducción|antecedentes|contexto|objetivos?|métodos?|metodología|resultados?|discusión|conclusi[óo]n(es)?)\s*[:.]?$/i;

const todasMarcadasComNegrito = (pedacos: PedacoDeFora[]): boolean => {
  const comTexto = pedacos.filter((p) => p.tipo === "texto" && p.texto.trim());
  return comTexto.length > 0 && comTexto.every((p) => p.tipo === "texto" && p.marcas?.includes("negrito"));
};

/** Uma seção da Abertura (o título e os blocos até o próximo título) como o texto da Abertura; nulo se ela não tem o jeito que o Apud escreve. */
function secao(tipo: Tipo, corpo: BlocoDeFora[]): TextoDaAberturaDeFora | null {
  const paragrafos = corpo.every((b) => b.tipo === "paragrafo") ? corpo.map((b) => (b as Extract<BlocoDeFora, { tipo: "paragrafo" }>).conteudo) : null;
  switch (tipo.tipo) {
    case "agradecimentos":
      return paragrafos?.length ? { tipo: "agradecimentos", paragrafos } : null;
    case "resumo": {
      if (!paragrafos?.length) return null;
      let palavrasChave: string[] = [];
      const texto: PedacoDeFora[][] = [];
      for (const p of paragrafos) {
        const m = PALAVRAS_CHAVE.exec(textoCorrido(p));
        if (m && !palavrasChave.length) {
          palavrasChave = textoCorrido(semOComeco(p, m[0].length))
            .replace(/\.$/, "")
            .split(/\s*[;,]\s*/)
            .map((k) => k.trim())
            .filter(Boolean);
        } else texto.push(p);
      }
      // O título do trabalho naquele idioma: um parágrafo só em negrito, antes do texto do resumo.
      // R27o-8: no resumo em partes, o nome de cada uma ("Objetivo") pode ser uma linha só em negrito, e não é o título. Um nome curto
      // que não está entre os conhecidos também é de parte, se há outros e o seguinte vem depois de um texto.
      const soNegrito = texto.map(todasMarcadasComNegrito);
      const primeiro = texto.length > 1 && soNegrito[0] ? textoCorrido(texto[0]).trim() : "";
      const nomeDeParte = NOME_DE_PARTE.test(primeiro) || (!soNegrito[1] && soNegrito.slice(2).some(Boolean) && primeiro.split(/\s+/).length <= 3);
      const titulo = primeiro && !nomeDeParte ? texto.shift() : undefined;
      return { tipo: "resumo", idioma: tipo.idioma, ...(titulo ? { titulo } : {}), paragrafos: texto, palavrasChave };
    }
    case "listaDeSiglas":
    case "listaDeSimbolos": {
      if (!paragrafos?.length) return null;
      const itens = paragrafos.map(dividirNoSeparador);
      if (itens.some((i) => i === null)) return null;
      return { tipo: tipo.tipo, itens: itens.map((i) => ({ termo: i![0], significado: i![1] })) };
    }
    case "errata": {
      const tabela = corpo.find((b): b is Extract<BlocoDeFora, { tipo: "tabela" }> => b.tipo === "tabela");
      const referencia = corpo.filter((b) => b.tipo === "paragrafo").flatMap((b) => (b as Extract<BlocoDeFora, { tipo: "paragrafo" }>).conteudo);
      if (!tabela || corpo.some((b) => b.tipo !== "paragrafo" && b.tipo !== "tabela")) return null;
      const linhas = tabela.linhas.slice(tabela.cabecalho ?? 1).filter((l) => l.length >= 4);
      const texto = (c: { conteudo: PedacoDeFora[][] }) => c.conteudo.flat();
      return {
        tipo: "errata",
        referencia,
        linhas: linhas.map((l) => ({ folha: textoCorrido(texto(l[0])), linha: textoCorrido(texto(l[1])), ondeSeLe: texto(l[2]), leiaSe: texto(l[3]) })),
      };
    }
  }
}

/**
 * Tira do começo dos blocos as seções da Abertura que o Apud escreve (o título da seção é o que ele escreve): o
 * resumo, o abstract, os agradecimentos, a errata e as listas de siglas e de símbolos. Só vale enquanto os títulos
 * do começo forem esses: o primeiro título que não é (a introdução) começa o corpo, e dali em diante nada sai.
 */
export function separarAAbertura(blocos: BlocoDeFora[]): { blocos: BlocoDeFora[]; abertura: TextoDaAberturaDeFora[] } {
  const saida: BlocoDeFora[] = [];
  const abertura: TextoDaAberturaDeFora[] = [];
  let frente = true;
  const idiomasVistos = new Set<string>();
  for (let i = 0; i < blocos.length; i++) {
    const b = blocos[i];
    if (!(b.tipo === "titulo" && frente)) {
      saida.push(b);
      continue;
    }
    const tipo = b.nivel <= 2 ? tipoDoTitulo(textoCorrido(b.conteudo)) : null;
    let fim = i + 1;
    while (fim < blocos.length && blocos[fim].tipo !== "titulo") fim++;
    // O resumo termina nas palavras-chave: o que vem depois (a introdução que não tem título, como na APA) é o corpo.
    let sobra = false;
    if (tipo?.tipo === "resumo") {
      const k = blocos.slice(i + 1, fim).findIndex((x) => x.tipo === "paragrafo" && PALAVRAS_CHAVE.test(textoCorrido(x.conteudo)));
      if (k >= 0 && i + k + 2 < fim) {
        fim = i + k + 2;
        sobra = true;
      }
    }
    let corpo = blocos.slice(i + 1, fim);
    // A epígrafe vem logo depois dos agradecimentos, sem título: as citações longas do fim ficam no texto, no alto, e os agradecimentos entram.
    let citacoesDoFim: BlocoDeFora[] = [];
    if (tipo?.tipo === "agradecimentos") {
      const j = corpo.findIndex((x) => x.tipo !== "paragrafo");
      if (j > 0 && corpo.slice(j).every((x) => x.tipo === "citacaoLonga")) {
        citacoesDoFim = corpo.slice(j);
        corpo = corpo.slice(0, j);
      }
    }
    const lida = tipo ? secao(tipo, corpo) : null;
    // Um resumo por idioma e um texto de cada tipo: o segundo (que a pessoa repetiu) fica no texto.
    const chave = lida ? (lida.tipo === "resumo" ? `resumo:${lida.idioma}` : lida.tipo) : "";
    if (lida && !idiomasVistos.has(chave)) {
      idiomasVistos.add(chave);
      abertura.push(lida);
      saida.push(...citacoesDoFim);
      i = fim - 1;
      if (sobra) frente = false;
      continue;
    }
    frente = false;
    saida.push(b);
  }
  return { blocos: saida, abertura };
}

/** A lista de referências do Pandoc (`{#refs}`) tem o título do Apud: o título que vinha antes dela sai. */
export function tirarOTituloDaLista(blocos: BlocoDeFora[]): BlocoDeFora[] {
  return blocos.filter((b, i) => !(b.tipo === "titulo" && blocos[i + 1]?.tipo === "listaDeReferencias" && TITULOS_DAS_REFERENCIAS.has(paraComparar(textoCorrido(b.conteudo)))));
}

/** "Figura 1 – Título" (ou "Figura 1"): o rótulo e o número, e o título que vem depois, se vier. */
const IDENTIFICACAO = /^(\p{L}+\.?)\s+(\d+(?:\.\d+)?)\s*(?:[–—:.-]\s*)?(.*)$/su;

/**
 * A figura cujo texto alternativo é o título que o Apud escreve na identificação ("Figura 1 – Título", ou em duas
 * linhas na APA): a identificação, em cima ou embaixo da imagem, entra no título da figura e sai dos parágrafos.
 * Só vale quando o título é igual ao texto da imagem (a marca do Apud); sem isso, ela fica como parágrafo.
 * O título fica como está na identificação, com as marcas e as notas (R15a): o texto da imagem não as leva.
 */
export function juntarAsIdentificacoes(blocos: BlocoDeFora[]): BlocoDeFora[] {
  const fora = new Set<number>();
  const titulos = new Map<number, PedacoDeFora[]>();
  const doParagrafo = (i: number) => {
    const b = blocos[i];
    return b && b.tipo === "paragrafo" && !fora.has(i) ? textoCorrido(b.conteudo) : null;
  };
  blocos.forEach((b, i) => {
    if (b.tipo !== "figura" || !b.titulo) return;
    const titulo = paraComparar(textoCorrido(b.titulo));
    if (!titulo) return;
    const completa = (j: number) => {
      const m = IDENTIFICACAO.exec(doParagrafo(j) ?? "");
      return !!m && paraComparar(m[3]) === titulo;
    };
    const soRotulo = (j: number) => {
      const t = doParagrafo(j);
      return !!t && /^\p{L}+\.?\s+\d+(?:\.\d+)?$/u.test(t);
    };
    const soTitulo = (j: number) => paraComparar(doParagrafo(j) ?? "") === titulo;
    /** O título sai do parágrafo `j`, sem o rótulo; os parágrafos dados somem. */
    const juntar = (j: number, ...somem: number[]) => {
      const p = blocos[j] as Extract<BlocoDeFora, { tipo: "paragrafo" }>;
      const m = completa(j) ? IDENTIFICACAO.exec(textoCorrido(p.conteudo)) : null;
      const semRotulo = m ? semOComeco(p.conteudo, m[0].length - m[3].length) : p.conteudo;
      if (paraComparar(textoCorrido(semRotulo)) === titulo) titulos.set(i, semRotulo);
      somem.forEach((x) => fora.add(x));
    };
    // Em cima: a identificação inteira, ou o rótulo e depois o título; embaixo, igual.
    if (completa(i - 1)) juntar(i - 1, i - 1);
    else if (soTitulo(i - 1) && soRotulo(i - 2)) juntar(i - 1, i - 1, i - 2);
    else if (completa(i + 1)) juntar(i + 1, i + 1);
    else if (soRotulo(i + 1) && soTitulo(i + 2)) juntar(i + 2, i + 1, i + 2);
  });
  return blocos.map((b, i) => (b.tipo === "figura" && titulos.has(i) ? { ...b, titulo: titulos.get(i)! } : b)).filter((_, i) => !fora.has(i));
}

/** Os três ajustes, na ordem. */
export function ajustarAsSecoes(blocos: BlocoDeFora[]): { blocos: BlocoDeFora[]; abertura: TextoDaAberturaDeFora[] } {
  const separado = separarAAbertura(blocos);
  return { blocos: tirarOTituloDaLista(juntarAsIdentificacoes(separado.blocos)), abertura: separado.abertura };
}
