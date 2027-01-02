// O sumário no Word (6b-1c), depois de montar: as entradas que a biblioteca
// `docx` escreveu (o campo TOC, com os números de página do paginador) ficam
// como as do PDF (`sumarioParaTypst`, typst.ts):
//
// - o número numa coluna: o título começa depois do número mais largo, mais
//   meia letra (NBR 6027), e as linhas seguintes do título ficam sob a
//   primeira letra; as entradas sem número (REFERÊNCIAS) começam na coluna;
// - a ligação (o pontilhado) e o número da página sem o destaque do nível;
// - sem o ponto que fecha os títulos que correm no parágrafo (APA, níveis 4 e 5);
// - sem os títulos de dentro do apêndice e do anexo (o Apud os marca com o
//   nível de estrutura 9, `w:outlineLvl`, que a `docx` não olha);
// - (6b-2a) o título com destaque "só este" com o destaque dele, o número e o
//   título (etapa 3d), menos no nível a que o sumário dá um destaque próprio
//   (3n-2b): as marcas que o título leva escritas (word.ts) vão para a entrada;
// - (R27j) o sumário sai do controle em volta (o `w:sdt` com a galeria "Table of
//   Contents"): com ele, o Word fecha sozinho ao gerar o PDF pela segunda vez.
//   Perde-se a aba "Atualizar sumário"; o F9 e o botão direito continuam.
//
// O Word mede a coluna com a fonte; aqui ela é estimada pela largura dos
// algarismos, do ponto e das letras dos números romanos nas fontes do Apud
// (medidas nas fontes de `public/fontes`, que têm as medidas da Times New
// Roman, da Arial e da Calibri). "Atualizar apenas os números de página" no
// Word troca só os números: a coluna fica.

import type { FormaResolvida } from "../forma";
import { letraDoApud, nomeNoWord } from "../forma/letras";
import { emPontos } from "../forma/medidas";
import { larguraDoTexto } from "./largura-do-texto";
import { ESTILOS, espacoEmTwips } from "./estilos";
import { ESTILO_DO_CODIGO_NO_TEXTO } from "./marcadores-do-codigo";
import { twips } from "./medidas";

/** A largura de cada letra de um número de título, em milésimos da letra (o maior entre o normal e o negrito). */
const LARGURAS = {
  serifada: { algarismo: 500, ".": 250, I: 389, V: 722, X: 722, L: 667, C: 722, D: 722, M: 944, outra: 722 },
  semSerifa: { algarismo: 556, ".": 278, I: 278, V: 667, X: 667, L: 611, C: 722, D: 722, M: 833, outra: 722 },
} as const;

/** As fontes sem serifa que o Apud conhece; as outras medem como a Times New Roman. */
const SEM_SERIFA = /arial|helvetica|liberation sans|calibri|carlito|verdana|tahoma|segoe|open sans|sans/i;

/** A largura estimada de um número de título ("2.1.1", "IV"), em pontos. */
export function larguraDoNumero(numero: string, fonte: string, tamanho: number): number {
  // A Latin Modern tem o negrito mais largo que o normal até nos algarismos (R22).
  if (letraDoApud(fonte)) return Math.max(larguraDoTexto(numero, fonte, tamanho), larguraDoTexto(numero, fonte, tamanho, true));
  const t = SEM_SERIFA.test(fonte) ? LARGURAS.semSerifa : LARGURAS.serifada;
  let milesimos = 0;
  for (const c of numero) milesimos += /\d/.test(c) ? t.algarismo : ((t as Record<string, number>)[c] ?? t.outra);
  return (milesimos / 1000) * tamanho;
}

const PARAGRAFO = /<w:p\b[^>]*>(?:(?!<\/w:p>)[\s\S])*<\/w:p>/g;
/** O sumário no controle (`w:sdt`) que a `docx` põe em volta dele; o conteúdo é o que fica. */
const SUMARIO = /<w:sdt>(?:(?!<\/w:sdtPr>)[\s\S])*<w:docPartGallery w:val="Table of Contents"\/>[\s\S]*?<w:sdtContent>([\s\S]*?)<\/w:sdtContent>[\s\S]*?<\/w:sdt>/g;
/** O trecho que abre o campo TOC (na primeira entrada). */
const COMECO_DO_CAMPO = /<w:r><w:fldChar w:fldCharType="begin"\/><w:instrText[^>]*>TOC [\s\S]*?<w:fldChar w:fldCharType="separate"\/><\/w:r>/;
/**
 * O estilo com o nível ("Título sem número,1"), que a `docx` precisa para achar os títulos sem número. No arquivo ele vira `\u`, o nível de
 * estrutura do parágrafo, como no sumário que o próprio Word faz (R27p): entre o estilo e o nível vai o separador de lista do Windows, que
 * muda de um computador para outro, e com o errado as REFERÊNCIAS saíam do sumário ao atualizar.
 */
const ESTILO_COM_O_NIVEL = / \\t (?:&quot;|")[^<"&]*(?:&quot;|")/;
/** O número no começo da entrada: um trecho com o número e um espaço, seguido do trecho do título. */
const NUMERO = /^(<w:hyperlink\b[^>]*>)?<w:r><w:t xml:space="preserve">([^<]*?) <\/w:t><\/w:r>(?=<w:r><w:t\b)/;

/** Os marcadores (`_TocN`) dos títulos que não entram no sumário: os de nível de estrutura 9 (dentro do apêndice e do anexo). */
function marcadoresDeFora(xml: string): Set<string> {
  const fora = new Set<string>();
  for (const [p] of xml.matchAll(PARAGRAFO)) {
    if (!p.includes(`<w:outlineLvl w:val="9"/>`)) continue;
    for (const m of p.matchAll(/<w:bookmarkStart\b[^>]*w:name="(_Toc\d+)"/g)) fora.add(m[1]);
  }
  return fora;
}

/** Os títulos sem número (o estilo deles), pelo marcador `_TocN` (R27o-3). */
function marcadoresSemNumero(xml: string): Set<string> {
  const saida = new Set<string>();
  for (const [p] of xml.matchAll(PARAGRAFO)) {
    if (p.includes(`<w:pStyle w:val="${ESTILOS.semNumero}"/>`)) for (const m of p.matchAll(/<w:bookmarkStart\b[^>]*w:name="(_Toc\d+)"/g)) saida.add(m[1]);
  }
  return saida;
}

/** A entrada inteira na letra dada: escrita em cada trecho, antes das outras marcas dele. */
function naLetra(xml: string, letra: string): string {
  const rFonts = `<w:rFonts w:ascii="${letra}" w:cs="${letra}" w:eastAsia="${letra}" w:hAnsi="${letra}"/>`;
  const pPr = xml.indexOf("</w:pPr>") + "</w:pPr>".length;
  return xml.slice(0, pPr) + xml.slice(pPr).replace(/<w:r>(?:<w:rPr>)?(?!<w:rPr>|<w:rStyle)/g, (x) => (x.endsWith("<w:rPr>") ? `${x}${rFonts}` : `${x}<w:rPr>${rFonts}</w:rPr>`));
}

interface Entrada {
  xml: string;
  nivel: number;
  numero?: string;
  /** O marcador do título que a entrada aponta (`_TocN`). */
  alvo?: string;
}

/** As marcas do destaque que um título com "só este" leva escritas (no `w:rPr` do parágrafo; word.ts). */
const MARCA_DO_DESTAQUE = /<w:(?:b|bCs|i|iCs|caps|u)\b[^>]*\/>/g;

/** O destaque próprio de cada título (pelo marcador `_TocN`): as marcas escritas no parágrafo dele. */
function destaquesProprios(xml: string): Map<string, string> {
  const saida = new Map<string, string>();
  for (const [p] of xml.matchAll(PARAGRAFO)) {
    const marcador = p.match(/<w:bookmarkStart\b[^>]*w:name="(_Toc\d+)"/)?.[1];
    if (!marcador) continue;
    const rPr = p.match(/<w:pPr>(?:(?!<\/w:pPr>)[\s\S])*?<w:rPr>((?:(?!<\/w:rPr>)[\s\S])*)<\/w:rPr>/)?.[1];
    const marcas = rPr?.match(MARCA_DO_DESTAQUE)?.join("");
    if (marcas) saida.set(marcador, marcas);
  }
  return saida;
}

const ehCodigo = (trecho: string) => trecho.includes(`<w:rStyle w:val="${ESTILO_DO_CODIGO_NO_TEXTO}"/>`);

/** Os títulos com um código no meio (R27d-1), pelo marcador `_TocN`: os pedaços do texto, e quais são código. */
function titulosComCodigo(xml: string): Map<string, { texto: string; codigo: boolean }[]> {
  const saida = new Map<string, { texto: string; codigo: boolean }[]>();
  for (const [p] of ehCodigo(xml) ? xml.matchAll(PARAGRAFO) : []) {
    const marcador = p.match(/<w:bookmarkStart\b[^>]*w:name="(_Toc\d+)"/)?.[1];
    if (!marcador || !ehCodigo(p)) continue;
    saida.set(marcador, [...p.matchAll(/<w:r>(?:(?!<\/w:r>)[\s\S])*<\/w:r>/g)].map(([r]) => ({ texto: [...r.matchAll(/<w:t(?: [^>]*)?>([^<]*)<\/w:t>/g)].map((t) => t[1]).join(""), codigo: ehCodigo(r) })));
  }
  return saida;
}

/** A entrada com o código na letra dele, e fora das maiúsculas do nível: um comando em maiúsculas é outro comando. */
function comOCodigo(entrada: string, pedacos: { texto: string; codigo: boolean }[]): string {
  const titulo = pedacos.map((p) => p.texto).join("");
  return entrada.replace(/<w:r>(<w:rPr>(?:(?!<\/w:rPr>)[\s\S])*<\/w:rPr>)?<w:t xml:space="preserve">([^<]+)<\/w:t><\/w:r>/g, (inteiro, rPr: string | undefined, escrito: string) => {
    // Num nível que corre no parágrafo, o ponto do fim já saiu da entrada.
    if (!titulo.startsWith(escrito) || titulo.length - escrito.length > 3) return inteiro;
    let resta = escrito.length;
    return pedacos
      .map(({ texto, codigo }) => {
        const parte = texto.slice(0, resta);
        resta -= parte.length;
        const como = codigo ? `<w:rPr><w:rStyle w:val="${ESTILO_DO_CODIGO_NO_TEXTO}"/><w:caps w:val="0"/></w:rPr>` : (rPr ?? "");
        return parte ? `<w:r>${como}<w:t xml:space="preserve">${parte}</w:t></w:r>` : "";
      })
      .join("");
  });
}

/** A entrada com o destaque do título: as marcas em cada trecho do número e do título (a ligação e a página ficam sem). */
function comODestaque(xml: string, marcas: string): string {
  const pPr = xml.indexOf("</w:pPr>") + "</w:pPr>".length;
  const pagina = xml.search(/<w:r><w:rPr><w:b w:val="0"\/>[\s\S]*?<\/w:rPr><w:tab\/><\/w:r>/);
  if (pagina < 0) return xml;
  const meio = xml
    .slice(pPr, pagina)
    // O tab depois do número, num trecho só dele (sem sublinhado no espaço até o título).
    .replace(/<\/w:t><w:tab\/><\/w:r>/g, "</w:t></w:r><w:r><w:tab/></w:r>")
    .replace(/<w:r><w:t\b/g, `<w:r><w:rPr>${marcas}</w:rPr><w:t`);
  return xml.slice(0, pPr) + meio + xml.slice(pagina);
}

/** As entradas do sumário, sem as de fora; o começo do campo passa para a primeira que fica. */
function entradasQueFicam(conteudo: string, fora: Set<string>): { entradas: Entrada[]; fim: string } {
  const paragrafos = [...conteudo.matchAll(PARAGRAFO)].map((m) => m[0]);
  const fim = paragrafos.pop() ?? "";
  let comeco = "";
  const entradas: Entrada[] = [];
  for (const p of paragrafos) {
    const alvo = p.match(/PAGEREF (_Toc\d+)/)?.[1] ?? p.match(/w:anchor="(_Toc\d+)"/)?.[1];
    const daBiblioteca = p.match(COMECO_DO_CAMPO)?.[0] ?? "";
    const campo = daBiblioteca.replace(ESTILO_COM_O_NIVEL, " \\u");
    let xml = campo ? p.replace(daBiblioteca, "") : p;
    comeco ||= campo;
    if (alvo && fora.has(alvo)) continue;
    if (comeco) {
      xml = xml.includes("</w:pPr>") ? xml.replace("</w:pPr>", `</w:pPr>${comeco}`) : xml.replace(/^<w:p\b[^>]*>/, (p) => p + comeco);
      comeco = "";
    }
    const nivel = Number(xml.match(/<w:pStyle w:val="TOC(\d)"\/>/)?.[1] ?? 1);
    const corpo = xml.slice(xml.indexOf("</w:pPr>") + "</w:pPr>".length).replace(COMECO_DO_CAMPO, "");
    entradas.push({ xml, nivel, numero: corpo.match(NUMERO)?.[2], ...(alvo ? { alvo } : {}) });
  }
  // Sem nenhuma entrada, o começo do campo fica no parágrafo que o fecha.
  return { entradas, fim: comeco ? fim.replace(/^<w:p\b[^>]*>/, (p) => p + comeco) : fim };
}

/** O título sem o ponto que o fecha, nos níveis que correm no parágrafo. */
function semOFinal(xml: string, final: string): string {
  return xml.replace(/(<w:r><w:t xml:space="preserve">)([^<]*)(<\/w:t><\/w:r><w:r><w:tab\/><\/w:r>)/, (inteira, a: string, t: string, b: string) =>
    t.trimEnd().endsWith(final) ? `${a}${t.trimEnd().slice(0, -final.length)}${b}` : inteira,
  );
}

/** Sem destaque: a ligação (o pontilhado é o do tab) e o número da página saem como o texto, como no PDF. */
const SEM_DESTAQUE = `<w:rPr><w:b w:val="0"/><w:bCs w:val="0"/><w:i w:val="0"/><w:iCs w:val="0"/><w:caps w:val="0"/><w:u w:val="none"/></w:rPr>`;

/** A ligação e o número da página sem o destaque do nível. */
function semDestaqueNaPagina(xml: string): string {
  return xml
    .replace(/<w:r><w:tab\/><\/w:r>(?=<w:r><w:fldChar w:fldCharType="begin"\/><w:instrText[^>]*>PAGEREF )/, `<w:r>${SEM_DESTAQUE}<w:tab/></w:r>`)
    .replace(/<w:r>(?=<w:fldChar w:fldCharType="begin"\/><w:instrText[^>]*>PAGEREF )/, `<w:r>${SEM_DESTAQUE}`);
}

/** O número de uma seção de nível 1 dentro de um apêndice ou anexo. */
const SECAO_DE_UMA_PARTE = /^[A-Z]+\.\d/;

/** O sumário do documento (document.xml) como o do PDF; sem sumário, o XML volta igual. */
export function comOSumarioArrumado(xml: string, forma: FormaResolvida): string {
  if (!xml.includes(`<w:docPartGallery w:val="Table of Contents"/>`)) return xml;
  const f = forma.abertura.sumario;
  const { niveis, semNumero } = forma.titulos;
  const tamanho = emPontos(forma.texto.tamanho);
  // R27o-3: a entrada tem a letra do nível 1 (o estilo dela); a do título sem número, quando é outra, vai escrita.
  const comLetraPropria = semNumero.fonte === niveis[0].fonte ? undefined : marcadoresSemNumero(xml);
  const fora = marcadoresDeFora(xml);
  const final = forma.titulos.finalNaMesmaLinha;
  const proprios = destaquesProprios(xml);
  const comCodigo = titulosComCodigo(xml);
  return xml.replace(SUMARIO, (_inteiro, conteudo: string) => {
    const { entradas, fim } = entradasQueFicam(conteudo, fora);
    const larguras = entradas.flatMap((e) => (e.numero ? [larguraDoNumero(e.numero, niveis[e.nivel - 1].fonte, tamanho)] : []));
    const coluna = larguras.length ? Math.round((Math.max(...larguras) + tamanho / 2) * 20) : 0;
    // O espaço antes do nível 1 (R27o-3) é do estilo; a primeira entrada e as seções de um apêndice ("A.1") não o têm.
    const comEspaco = espacoEmTwips(f.espacoAntesDoNivel1, forma) > 0;
    const semOEspaco = ({ nivel, numero }: Entrada, k: number) => comEspaco && nivel === 1 && (k === 0 || SECAO_DE_UMA_PARTE.test(numero ?? ""));
    const paragrafos = entradas.map((e, k) => {
      const pedacos = e.alvo ? comCodigo.get(e.alvo) : undefined;
      const pronta = pedacos ? comOCodigo(arrumada(e), pedacos) : arrumada(e);
      const entrada = e.alvo && comLetraPropria?.has(e.alvo) ? naLetra(pronta, nomeNoWord(semNumero.fonte)) : pronta;
      return semOEspaco(e, k) ? entrada.replace("</w:tabs>", `</w:tabs><w:spacing w:before="0"/>`) : entrada;
    });
    function arrumada({ xml: p, nivel, numero, alvo }: Entrada): string {
      let novo = semDestaqueNaPagina(final && forma.titulos.niveis[nivel - 1]?.naMesmaLinha ? semOFinal(p, final) : p);
      const marcas = alvo && !f.destaquesPorNivel.has(nivel) ? proprios.get(alvo) : undefined;
      if (!coluna) return marcas ? comODestaque(novo, marcas) : novo;
      const recuo = f.entradasRecuadas ? (nivel - 1) * twips(f.recuoDeCadaNivel) : 0;
      const onde = recuo + coluna;
      novo = novo
        .replace("<w:tabs>", `<w:tabs><w:tab w:val="left" w:pos="${onde}"/>`)
        .replace("</w:tabs>", `</w:tabs><w:ind w:left="${onde}" w:hanging="${coluna}"/>`);
      const pPr = novo.indexOf("</w:pPr>") + "</w:pPr>".length;
      const [antes, depois] = [novo.slice(0, pPr), novo.slice(pPr)];
      const campo = depois.match(COMECO_DO_CAMPO)?.[0] ?? "";
      const resto = depois.slice(campo.length);
      const comColuna = numero
        ? resto.replace(NUMERO, (_n, link: string | undefined, n: string) => `${link ?? ""}<w:r><w:t xml:space="preserve">${n}</w:t><w:tab/></w:r>`)
        : resto.replace(/^(<w:hyperlink\b[^>]*>)?/, `$1<w:r><w:tab/></w:r>`);
      const pronta = antes + campo + comColuna;
      return marcas ? comODestaque(pronta, marcas) : pronta;
    }
    return paragrafos.join("") + fim;
  });
}
