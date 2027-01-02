// As listas de ilustrações e de tabelas no Word (6b-2a), depois de montar: as
// entradas que a biblioteca `docx` escreveu (o campo TOC pelo estilo da
// legenda, com os números de página do paginador) ficam como as do PDF
// (`listaDeIlustracoesParaTypst`, typst.ts):
//
// - cada linha é o rótulo, o número e o separador ("Figura 1 – "), numa coluna
//   da largura do mais longo (estimada pela letra; largura-do-texto.ts), e o
//   título da legenda sem as citações e as notas; as linhas seguintes do título
//   ficam sob a primeira letra dele; a ligação e a página, como no sumário;
// - a lista de uma espécie só (`\c "Fotografia"`, o "Índice de ilustrações" do
//   Word) fica só com as legendas daquele rótulo, e o campo perde o `\t`; a de
//   todas juntas diz o estilo da legenda sem o nível (R27p);
// - a lista sai do controle em volta (o `w:sdt` que a `docx` põe em todo
//   sumário): no Word, o índice de ilustrações é um campo solto, e o sumário
//   também (sumario.ts).
//
// "Atualizar apenas os números de página" no Word troca só as páginas: a
// coluna fica. "Atualizar o índice inteiro" o Word escreve de novo, pelas
// legendas, sem a coluna.

import { ehFormula, ehTexto, type Trecho, type TrechoDeTexto } from "../documento/modelo";
import { lerFormula } from "../equacoes/ler";
import { equacaoDoWord } from "../equacoes/omml";
import { codigoDaFormulaNoWord } from "./corrido";
import type { FormaResolvida } from "../forma";
import { emPontos } from "../forma/medidas";
import { ESTILO_DO_CODIGO_NO_TEXTO } from "./marcadores-do-codigo";
import { ESTILOS, NIVEL_DA_LISTA } from "./estilos";
import { larguraDoTexto } from "./largura-do-texto";
import { NOME_DA_LISTA } from "./abertura";

/** Uma legenda que pode entrar numa lista: o marcador dela e o que a linha da lista escreve. */
export interface ItemDaLista {
  /** O marcador da legenda (`_apud_ilustracao_<k>`; `marcadorDaIlustracao`, corrido.ts). */
  marcador: string;
  /** A sequência do rótulo ("Figura", "Fotografia"; o nome do campo SEQ). */
  sequencia: string;
  /** "Figura 1 – ": o rótulo, o número e o separador. */
  prefixo: string;
  /** O título, já em trechos do Word (`<w:r>`), sem citações nem notas. */
  titulo: string;
}

const PARAGRAFO = /<w:p\b[^>]*>(?:(?!<\/w:p>)[\s\S])*<\/w:p>/g;
/** Uma lista: o controle com o nome do Apud, e o conteúdo dele. */
const LISTA = new RegExp(`<w:sdt><w:sdtPr><w:alias w:val="${NOME_DA_LISTA}"/>(?:(?!</w:sdtPr>)[\\s\\S])*</w:sdtPr><w:sdtContent>([\\s\\S]*?)</w:sdtContent></w:sdt>`, "g");
/** O trecho que abre o campo TOC (na primeira entrada). */
const COMECO_DO_CAMPO = /<w:r><w:fldChar w:fldCharType="begin"\/><w:instrText[^>]*>(TOC [^<]*)<\/w:instrText><w:fldChar w:fldCharType="separate"\/><\/w:r>/;
/** A ligação e a página, no fim de cada entrada. */
const LIGACAO_E_PAGINA = /<w:r><w:tab\/><\/w:r><w:r><w:fldChar w:fldCharType="begin"\/><w:instrText[^>]*>PAGEREF [\s\S]*$/;

/** Escapa um texto para o XML. */
export const noXml = (t: string) => t.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

/** O título da legenda nos trechos do Word: o texto e as equações (sem as citações e as notas, como no PDF), com o negrito, o itálico, o sublinhado, o sobrescrito e o subscrito dele. */
export function tituloEmTrechos(trechos: Trecho[]): string {
  return trechos
    .flatMap((t): (TrechoDeTexto | string)[] => {
      if (!ehFormula(t)) return ehTexto(t) && t.texto ? [t] : [];
      const { formula } = lerFormula(t);
      return formula ? [equacaoDoWord(formula).xml] : [{ texto: codigoDaFormulaNoWord(t.formula) }];
    })
    .map((t) => {
      if (typeof t === "string") return t;
      const m = t.marcas ?? [];
      const rPr = `${m.includes("codigo") ? `<w:rStyle w:val="${ESTILO_DO_CODIGO_NO_TEXTO}"/>` : ""}${m.includes("negrito") ? "<w:b/><w:bCs/>" : ""}${m.includes("italico") ? "<w:i/><w:iCs/>" : ""}${m.includes("sublinhado") ? `<w:u w:val="single"/>` : ""}${m.includes("sobrescrito") ? `<w:vertAlign w:val="superscript"/>` : m.includes("subscrito") ? `<w:vertAlign w:val="subscript"/>` : ""}`;
      return `<w:r>${rPr ? `<w:rPr>${rPr}</w:rPr>` : ""}<w:t xml:space="preserve">${noXml(t.texto)}</w:t></w:r>`;
    })
    .join("");
}

/** O marcador da legenda (`_TocN`, o que a entrada da lista aponta) de cada item, pelo parágrafo que tem os dois. */
function itensPeloAlvo(xml: string, itens: ItemDaLista[]): Map<string, ItemDaLista> {
  const peloMarcador = new Map(itens.map((i) => [i.marcador, i]));
  const saida = new Map<string, ItemDaLista>();
  for (const [p] of xml.matchAll(PARAGRAFO)) {
    if (!p.includes("_apud_ilustracao_")) continue;
    const item = [...p.matchAll(/<w:bookmarkStart\b[^>]*w:name="(_apud_ilustracao_\d+)"/g)].map((m) => peloMarcador.get(m[1])).find(Boolean);
    if (!item) continue;
    for (const m of p.matchAll(/<w:bookmarkStart\b[^>]*w:name="(_Toc\d+)"/g)) saida.set(m[1], item);
  }
  return saida;
}

/**
 * A instrução do campo: a da lista de uma espécie só fica só com o rótulo (`\c`), sem o estilo (`\t`). A de todas juntas fica como o Word
 * escreve um índice de ilustrações feito por um estilo: `\t "Legenda da ilustração" \c`, com o nome do estilo e sem o nível (R27p). O
 * nível viria depois do separador de lista do Windows, que é vírgula num computador e ponto e vírgula em outro: com o errado, o Word não
 * acha o estilo, e "Atualizar o índice inteiro" esvazia a lista.
 */
function instrucaoDaLista(instrucao: string): { instrucao: string; sequencia?: string } {
  const sequencia = instrucao.match(/\\c &quot;([^&]*)&quot;/)?.[1] ?? instrucao.match(/\\c "([^"]*)"/)?.[1];
  if (!sequencia) return { instrucao: `${instrucao.replace(/^TOC \\h(?! \\z)/, "TOC \\h \\z").replace(new RegExp(`,${NIVEL_DA_LISTA}(?=&quot;|")`), "")} \\c` };
  return { instrucao: `TOC \\h \\z \\c &quot;${sequencia}&quot;`, sequencia };
}

/**
 * Um marcador para cada entrada de cada lista (R27q). Ao refazer uma lista, o Word apaga os marcadores que as entradas dela usavam, com
 * qualquer nome, e cria outros. Dividido com outra lista (a de ilustrações e a de fotografias), os links da outra iam para o começo do
 * documento; dividido com uma referência do texto, ela virava "Erro! Fonte de referência não encontrada". A primeira lista a mostrar uma
 * legenda fica com o `_TocN` que a `docx` pôs nela; cada uma das seguintes ganha um seu (`_TocN_2`), em volta do mesmo texto.
 */
function marcadoresDasEntradas(xml: string) {
  const usos = new Map<string, number>();
  return {
    daEntrada(alvo: string): string {
      const vez = (usos.get(alvo) ?? 0) + 1;
      usos.set(alvo, vez);
      return vez === 1 ? alvo : `${alvo}_${vez}`;
    },
    nasLegendas(arrumado: string): string {
      let id = [...xml.matchAll(/<w:bookmarkStart\b[^>]*w:id="(\d+)"/g)].reduce((maior, m) => Math.max(maior, Number(m[1])), 0);
      let saida = arrumado;
      for (const [alvo, vezes] of usos) {
        if (vezes < 2) continue;
        const abre = saida.match(new RegExp(`<w:bookmarkStart\\b[^>]*w:name="${alvo}"[^>]*>`))?.[0];
        const doAlvo = abre?.match(/w:id="(\d+)"/)?.[1];
        if (!abre || !doAlvo) continue;
        const fecha = `<w:bookmarkEnd w:id="${doAlvo}"/>`;
        let abrem = abre;
        let fecham = fecha;
        for (let vez = 2; vez <= vezes; vez++) {
          id++;
          abrem += `<w:bookmarkStart w:name="${alvo}_${vez}" w:id="${id}"/>`;
          fecham = `<w:bookmarkEnd w:id="${id}"/>${fecham}`;
        }
        saida = saida.replace(abre, abrem).replace(fecha, fecham);
      }
      return saida;
    },
  };
}

/** O trecho de uma entrada com o marcador dela no lugar do que a `docx` escreveu. */
const comOProprio = (xml: string, alvo: string, proprio: string) => xml.replace(new RegExp(`\\b${alvo}\\b`, "g"), proprio);

/** As listas do documento (document.xml) como as do PDF; sem lista, o XML volta igual. */
export function comAsListasArrumadas(xml: string, forma: FormaResolvida, itens: ItemDaLista[]): string {
  if (!xml.includes(`<w:alias w:val="${NOME_DA_LISTA}"/>`)) return xml;
  const peloAlvo = itensPeloAlvo(xml, itens);
  const fonte = forma.texto.fonte;
  const tamanho = emPontos(forma.texto.tamanho);
  const marcadores = marcadoresDasEntradas(xml);
  const arrumado = xml.replace(LISTA, (_inteira, conteudo: string) => {
    const paragrafos = [...conteudo.matchAll(PARAGRAFO)].map((m) => m[0]);
    const fim = paragrafos.pop() ?? "";
    const campo = paragrafos[0]?.match(COMECO_DO_CAMPO);
    if (!campo) return conteudo;
    const { instrucao, sequencia } = instrucaoDaLista(campo[1]);
    const comeco = campo[0].replace(campo[1], instrucao);
    const entradas = paragrafos.flatMap((p) => {
      const alvo = p.match(/w:anchor="(_Toc\d+)"/)?.[1];
      const item = alvo ? peloAlvo.get(alvo) : undefined;
      return item && (!sequencia || item.sequencia === sequencia) ? [{ p, item, alvo: alvo!, proprio: marcadores.daEntrada(alvo!) }] : [];
    });
    // A coluna do título: o prefixo mais longo, mais um quarto da letra de folga (para o tab não pular a coluna).
    const larguras = entradas.map((e) => larguraDoTexto(e.item.prefixo, fonte, tamanho));
    const coluna = larguras.length ? Math.round((Math.max(...larguras) + tamanho / 4) * 20) : 0;
    const linhas = entradas.map(({ p, item, alvo, proprio }, k) => {
      const pPr = p.match(/<w:pPr>[\s\S]*?<\/w:pPr>/)?.[0] ?? "<w:pPr></w:pPr>";
      const novoPPr = pPr
        .replace(/<w:pStyle w:val="[^"]*"\/>/, `<w:pStyle w:val="${ESTILOS.indiceDeIlustracoes}"/>`)
        .replace("<w:tabs>", `<w:tabs><w:tab w:val="left" w:pos="${coluna}"/>`)
        .replace("</w:tabs>", `</w:tabs><w:ind w:left="${coluna}" w:hanging="${coluna}"/>`);
      const link = comOProprio(p.match(/<w:hyperlink\b[^>]*>/)?.[0] ?? "", alvo, proprio);
      const pagina = comOProprio(p.match(LIGACAO_E_PAGINA)?.[0] ?? "</w:p>", alvo, proprio);
      const corpo = `<w:r><w:t xml:space="preserve">${noXml(item.prefixo.trimEnd())}</w:t><w:tab/></w:r>${item.titulo}`;
      return `<w:p>${novoPPr}${k === 0 ? comeco : ""}${link}${corpo}${pagina}`;
    });
    // Sem nenhuma entrada, o começo do campo fica no parágrafo que o fecha.
    const fimDoCampo = linhas.length ? fim : fim.replace(/^<w:p\b[^>]*>/, (p) => p + comeco);
    return linhas.join("") + fimDoCampo;
  });
  return marcadores.nasLegendas(arrumado);
}
