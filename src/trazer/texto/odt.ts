// A peça do .odt da porta de entrada (16e): o texto do LibreOffice aberto como trabalho novo.
//
// O .odt é um pacote .zip de arquivos XML, como o .docx. O Apud o abre do mesmo jeito que abre o .docx (a
// `fflate`, sem biblioteca nova, e o leitor de XML do próprio navegador, o `DOMParser`), ao lado dele, e entrega
// a mesma forma comum: o tradutor de sempre faz o resto. A montagem dos blocos (a legenda e a fonte ligadas à
// tabela e à figura, a citação longa, as listas) é a de corpo-comum.ts, a mesma do .docx.
//
// O que vem (a estrutura; a aparência é do modelo):
// - os títulos: o `<text:h>` com o nível, os estilos "Heading 1" a "Heading 5" (o LibreOffice guarda o nome em
//   inglês, "Heading_20_1", em qualquer idioma; o Word e outros guardam os deles, que também valem), os estilos da
//   pessoa baseados neles e os que têm o "nível de estrutura" (`default-outline-level`);
// - o itálico, o negrito, o sublinhado (menos o de um link), o sobrescrito e o subscrito (direto no texto ou por um estilo de caractere, como o "Strong Emphasis");
// - as listas numeradas e com marcadores, uma dentro da outra (o tipo vem do estilo de lista);
// - as citações longas pelo estilo ("Quotations", "Quote", "Citação");
// - as notas de rodapé e as de fim, no lugar delas;
// - as tabelas com as células juntas e as linhas de cabeçalho;
// - as citações do Zotero (a marca de referência ZOTERO_ITEM do plugin do LibreOffice), ligadas às obras, como as do .docx;
// - as equações do LibreOffice e do Pandoc, pelo MathML que os dois gravam (R27b);
// - as imagens, que viram figuras, com a legenda pelo estilo de legenda ("Caption", "Illustration", "Table",
//   "Legenda da ilustração") ou pela numeração do LibreOffice (`<text:sequence>`), e a fonte pelo estilo "Fonte da
//   ilustração" do Apud.
//
// O que não vem vai para a conferência: os comentários, as caixas de texto (o texto entra como parágrafo), as
// formas, os gráficos, os cabeçalhos e rodapés, o sumário e os índices (o Apud monta os dele). O
// controle de alterações entra com as alterações aceitas (o texto que a pessoa vê com as mudanças aplicadas), e a
// conferência avisa o que foi inserido e o que foi apagado.

import { strFromU8 } from "fflate";
import { doMathml, textoDoMathml } from "../../equacoes/do-mathml";
import { equacoesDaTabela, numeroDoLado } from "./equacoes";
import { autoresDasPropriedades, comecoDoTexto, formatoPelosBytes, textoCorrido, type AvisoDeFora, type BlocoDeFora, type CelulaDeFora, type DocumentoDeFora, type ImagemDeFora, type MarcaDeFora, type NotaDeFora, type PedacoDeFora } from "./forma";
import { avisoDaLista, itensDaCitacao, jsonDaInstrucao, ObrasDoWord, type DadosDaCitacao } from "./citacoes-do-word";
import { abrirZip, avisoDosGrandes, COM_ENTIDADES, LIMITE_ESCRITO, PARTE_DE_TEXTO } from "./zip-com-limite";
import { legendaEFonteDentroDaTabela, mesmoEndereco, montar, Saida, temConteudo, type FiguraDeFora, type ItemDoCorpo, type Papel } from "./corpo-comum";

/** O arquivo não é um .odt que dê para ler (estragado, de outro tipo ou com senha). */
export class OdtQueNaoAbre extends Error {
  name = "OdtQueNaoAbre";
}

const NAO_ABRE = "não é um documento do LibreOffice (.odt): o arquivo está estragado, tem senha ou é de outro tipo";

/** Lê um .odt e entrega a forma comum; `titulo` é o do estilo "Título" ou o das propriedades do arquivo. */
export function lerOdt(bytes: Uint8Array): { documento: DocumentoDeFora; titulo?: string; autores?: string[] } {
  let zip;
  try {
    zip = abrirZip(bytes);
  } catch {
    throw new OdtQueNaoAbre(NAO_ABRE);
  }
  // O pacote que se expande demais (A-D19): recusado antes de abrir, no lugar de encher a memória.
  if (zip.estourou || zip.grandes.some((g) => PARTE_DE_TEXTO.test(g))) throw new OdtQueNaoAbre(`é grande demais para abrir (mais de ${LIMITE_ESCRITO} depois de aberto)`);
  const arquivos = zip.arquivos;
  const tipo = arquivos["mimetype"] ? strFromU8(arquivos["mimetype"]).trim() : "";
  // O .ods, o .odp e os outros têm o tipo deles; o arquivo com senha guarda o texto cifrado e diz isso no manifesto.
  if ((tipo && !tipo.startsWith("application/vnd.oasis.opendocument.text")) || /encryption-data/.test(arquivos["META-INF/manifest.xml"] ? strFromU8(arquivos["META-INF/manifest.xml"]) : "")) {
    throw new OdtQueNaoAbre(NAO_ABRE);
  }
  const conteudo = xml(arquivos["content.xml"]);
  const corpo = conteudo ? filhoDe(filhoDe(conteudo.documentElement, "office:body"), "office:text") : null;
  if (!conteudo || !corpo) throw new OdtQueNaoAbre(NAO_ABRE);
  const estilos = xml(arquivos["styles.xml"]);
  const leitor = new LeitorDoOdt(arquivos, conteudo, estilos);
  const blocos = leitor.corpo(corpo);
  leitor.cabecalhosERodapes(estilos);
  const meta = xml(arquivos["meta.xml"]);
  const dasPropriedades = meta?.getElementsByTagNameNS(NS.dc, "title")[0]?.textContent?.replace(/\s+/g, " ").trim();
  const titulo = leitor.tituloDoDocumento ?? (dasPropriedades || undefined);
  // O autor das propriedades: o "Autor" (dc:creator) ou, sem ele, o criador do arquivo (R2d-2, M-6).
  const limpo = (el: Element | undefined) => el?.textContent?.replace(/\s+/g, " ").trim() || undefined;
  const autores = autoresDasPropriedades(limpo(meta?.getElementsByTagNameNS(NS.dc, "creator")[0]) ?? limpo(meta?.getElementsByTagName("meta:initial-creator")[0]));
  const obras = leitor.obrasDoZotero.obras;
  return { documento: { blocos, avisos: [...leitor.avisos, ...avisoDosGrandes(zip.grandes, "Arquivos grandes demais do documento")], ...(obras.length ? { obras } : {}) }, ...(titulo ? { titulo } : {}), ...(autores.length ? { autores } : {}) };
}

// ---------------------------------------------------------------------------
// O XML do OpenDocument

const NS: Record<string, string> = {
  office: "urn:oasis:names:tc:opendocument:xmlns:office:1.0",
  text: "urn:oasis:names:tc:opendocument:xmlns:text:1.0",
  table: "urn:oasis:names:tc:opendocument:xmlns:table:1.0",
  draw: "urn:oasis:names:tc:opendocument:xmlns:drawing:1.0",
  style: "urn:oasis:names:tc:opendocument:xmlns:style:1.0",
  fo: "urn:oasis:names:tc:opendocument:xmlns:xsl-fo-compatible:1.0",
  svg: "urn:oasis:names:tc:opendocument:xmlns:svg-compatible:1.0",
  xlink: "http://www.w3.org/1999/xlink",
  dc: "http://purl.org/dc/elements/1.1/",
  math: "http://www.w3.org/1998/Math/MathML",
  chart: "urn:oasis:names:tc:opendocument:xmlns:chart:1.0",
};
const PREFIXO = new Map(Object.entries(NS).map(([prefixo, uri]) => [uri, prefixo]));

function xml(bytes: Uint8Array | undefined): Document | null {
  if (!bytes) return null;
  const texto = strFromU8(bytes).replace(/^﻿/, "");
  // O LibreOffice não define entidades no XML; quem define quer expandi-las (a "bomba de entidades", A-S5).
  if (COM_ENTIDADES.test(texto)) throw new OdtQueNaoAbre("não é um documento do LibreOffice (.odt): o texto define entidades do XML (<!ENTITY>), que o LibreOffice não grava");
  const lido = new DOMParser().parseFromString(texto, "application/xml");
  return lido.getElementsByTagName("parsererror").length ? null : lido;
}

/** O nome do elemento com o prefixo de sempre ("text:p"), qualquer que seja o prefixo que o arquivo usa. */
function nome(el: Element): string {
  const prefixo = el.namespaceURI ? PREFIXO.get(el.namespaceURI) : undefined;
  return prefixo ? `${prefixo}:${el.localName}` : el.nodeName;
}

/** Um atributo pelo nome de sempre ("text:style-name"). */
function atributo(el: Element, qualificado: string): string | null {
  const [prefixo, local] = qualificado.split(":");
  return el.getAttributeNS(NS[prefixo], local) ?? el.getAttribute(qualificado);
}

const filhos = (el: Element): Element[] => Array.from(el.children);
const filhosDe = (el: Element | null | undefined, qualificado: string): Element[] => (el ? filhos(el).filter((f) => nome(f) === qualificado) : []);
const filhoDe = (el: Element | null | undefined, qualificado: string): Element | null => filhosDe(el, qualificado)[0] ?? null;
const numero = (el: Element, qualificado: string, padrao: number, maximo: number): number => Math.min(maximo, Math.max(1, Math.floor(Number(atributo(el, qualificado) ?? padrao)) || padrao));

/** O texto de um elemento, com os espaços juntos. */
function textoDe(el: Element | null | undefined): string {
  return (el?.textContent ?? "").replace(/\s+/g, " ").trim();
}

/** "Heading_20_1" → "Heading 1": o ODF guarda o espaço (e outros caracteres) como `_20_`. */
function decodificar(nomeDoEstilo: string): string {
  return nomeDoEstilo.replace(/_([0-9a-f]{2,4})_/gi, (_, hex: string) => String.fromCharCode(parseInt(hex, 16)));
}

// ---------------------------------------------------------------------------
// Os estilos

/** As marcas do texto num ponto do parágrafo. */
interface Marcas {
  negrito: boolean;
  italico: boolean;
  sublinhado: boolean;
  posicao: "sobrescrito" | "subscrito" | null;
  /** O tamanho da letra em pontos (16f-2: só a pista do título feito à mão com a letra maior, como no .docx). */
  tamanho?: number | null;
}
const SEM_MARCAS: Marcas = { negrito: false, italico: false, sublinhado: false, posicao: null };

interface Estilo {
  familia: string;
  nome: string;
  /** Os nomes pelos quais o estilo se reconhece: o da tela (display-name) e o de dentro. */
  nomes: string[];
  pai: string | null;
  /** O nível de estrutura (`default-outline-level`; 1 a 10). */
  nivelDeEstrutura: number | null;
  negrito: boolean | null;
  italico: boolean | null;
  sublinhado: boolean | null;
  /** Nulo quando o estilo põe o texto na linha de base; indefinido quando não diz. */
  posicao: "sobrescrito" | "subscrito" | null | undefined;
  /** O tamanho da letra (`fo:font-size`), em pontos; nulo quando o estilo não diz (ou diz em porcentagem). */
  tamanho: number | null;
}

/** O que um estilo de parágrafo faz o parágrafo ser. */
interface PapelDoEstilo {
  titulo?: number;
  citacao?: boolean;
  legenda?: boolean;
  fonte?: boolean;
  tituloDoDocumento?: boolean;
  sumario?: boolean;
}

const TITULO_PELO_NOME = /^(?:heading|título|titulo|titre|überschrift|encabezado|titolo|kop)\s*([1-9])$/i;
const TITULO_DO_DOCUMENTO = /^(?:title|título|titulo|titre|titel)$/i;
const CITACAO_PELO_NOME = /quot|cita[çc][ãa]o|block text|zitat|citaci[óo]n/i;
// O LibreOffice dá ao texto da legenda o estilo "Illustration", "Table", "Figure" ou "Drawing" (o do tipo de legenda), ou "Caption".
const LEGENDA_PELO_NOME = /^(?:(?:caption|legenda|beschriftung|légende|leyenda|didascalia)\b|(?:illustration|table|figure|drawing)$|(?:illustration|table|figure|drawing)[ _-]?caption$)/i;
const FONTE_PELO_NOME = /^fonte\b/i;
const SUMARIO_PELO_NOME = /^(?:(?:contents|toc|sumário|illustration index|table index|object index|user index|index) [1-9]|table of figures|índice de ilustrações)$/i;

class Estilos {
  private porChave = new Map<string, Estilo>();
  private papeis = new Map<string, PapelDoEstilo>();
  /** O tamanho da letra do estilo padrão dos parágrafos (o `<style:default-style>`). */
  private tamanhoPadrao: number | null = null;

  /** Os documentos em ordem: o dos estilos primeiro, para o do texto (com os estilos automáticos) valer mais. */
  constructor(docs: Array<Document | null>) {
    for (const doc of docs) {
      if (!doc) continue;
      for (const s of Array.from(doc.getElementsByTagNameNS(NS.style, "default-style"))) {
        if (atributo(s, "style:family") !== "paragraph") continue;
        const props = filhoDe(s, "style:text-properties");
        const t = props ? tamanhoEmPontos(atributo(props, "fo:font-size")) : null;
        if (t) this.tamanhoPadrao = t;
      }
      for (const s of Array.from(doc.getElementsByTagNameNS(NS.style, "style"))) {
        const familia = atributo(s, "style:family") ?? "paragraph";
        const dentro = atributo(s, "style:name") ?? "";
        const texto = filhoDe(s, "style:text-properties");
        const nivel = Number(atributo(s, "style:default-outline-level"));
        const exibicao = atributo(s, "style:display-name");
        this.porChave.set(`${familia}:${dentro}`, {
          familia,
          nome: dentro,
          nomes: [...new Set([exibicao, decodificar(dentro)].filter((n): n is string => !!n))],
          pai: atributo(s, "style:parent-style-name"),
          nivelDeEstrutura: nivel >= 1 ? nivel : null,
          negrito: texto ? pesoLigado(atributo(texto, "fo:font-weight")) : null,
          italico: texto ? italicoLigado(atributo(texto, "fo:font-style")) : null,
          sublinhado: texto ? sublinhadoLigado(atributo(texto, "style:text-underline-style")) : null,
          posicao: texto ? posicaoDoTexto(atributo(texto, "style:text-position")) : undefined,
          tamanho: texto ? tamanhoEmPontos(atributo(texto, "fo:font-size")) : null,
        });
      }
    }
  }

  /**
   * O estilo e os de que ele parte (até dez, para um arquivo com estilos em círculo não travar). O estilo que o
   * arquivo usa e não define (o Pandoc faz isso com o "TableCaption") vale só pelo nome.
   */
  private cadeia(familia: string, nomeDoEstilo: string | null): Estilo[] {
    const saida: Estilo[] = [];
    let atual = nomeDoEstilo ? (this.porChave.get(`${familia}:${nomeDoEstilo}`) ?? semDefinicao(familia, nomeDoEstilo)) : undefined;
    while (atual && saida.length < 10 && !saida.some((e) => e.nome === atual!.nome)) {
      saida.push(atual);
      atual = atual.pai ? (this.porChave.get(`${familia}:${atual.pai}`) ?? semDefinicao(familia, atual.pai)) : undefined;
    }
    return saida;
  }

  papel(nomeDoEstilo: string | null): PapelDoEstilo {
    const chave = nomeDoEstilo ?? "";
    const ja = this.papeis.get(chave);
    if (ja) return ja;
    const cadeia = this.cadeia("paragraph", nomeDoEstilo);
    const papel: PapelDoEstilo = {};
    for (const e of cadeia) {
      const pelo = e.nomes.map((n) => TITULO_PELO_NOME.exec(n)).find((m) => m);
      if (pelo) {
        papel.titulo = Number(pelo[1]);
        break;
      }
      if (e.nivelDeEstrutura !== null) {
        papel.titulo = e.nivelDeEstrutura;
        break;
      }
    }
    const nomes = cadeia.flatMap((e) => e.nomes);
    if (nomes.some((n) => TITULO_DO_DOCUMENTO.test(n))) papel.tituloDoDocumento = true;
    if (nomes.some((n) => CITACAO_PELO_NOME.test(n))) papel.citacao = true;
    if (nomes.some((n) => LEGENDA_PELO_NOME.test(n))) papel.legenda = true;
    if (nomes.some((n) => FONTE_PELO_NOME.test(n))) papel.fonte = true;
    if (nomes.some((n) => SUMARIO_PELO_NOME.test(n))) papel.sumario = true;
    this.papeis.set(chave, papel);
    return papel;
  }

  /** As marcas depois de um estilo de caractere (o "Strong Emphasis" é negrito; o "Emphasis", itálico): o que o estilo diz vale mais que o de fora. */
  marcas(nomeDoEstilo: string | null, de: Marcas): Marcas {
    if (!nomeDoEstilo) return de;
    const cadeia = this.cadeia("text", nomeDoEstilo);
    if (!cadeia.length) return de;
    const negrito = cadeia.find((e) => e.negrito !== null)?.negrito;
    const italico = cadeia.find((e) => e.italico !== null)?.italico;
    // O estilo do link ("Internet Link") sublinha o link, e não a pessoa (R15a).
    const sublinhado = cadeia.find((e) => e.sublinhado !== null && !e.nomes.some((n) => ESTILO_DE_LINK.test(n)))?.sublinhado;
    const posicao = cadeia.find((e) => e.posicao !== undefined)?.posicao;
    const tamanho = cadeia.find((e) => e.tamanho)?.tamanho;
    return { negrito: negrito ?? de.negrito, italico: italico ?? de.italico, sublinhado: sublinhado ?? de.sublinhado, posicao: posicao === undefined ? de.posicao : posicao, tamanho: tamanho ?? de.tamanho };
  }

  /** O tamanho da letra de um estilo de parágrafo (o primeiro da cadeia que diz) ou, sem ele, o do estilo padrão (16f-2). */
  tamanho(nomeDoEstilo: string | null): number | null {
    return this.cadeia("paragraph", nomeDoEstilo).find((e) => e.tamanho)?.tamanho ?? this.tamanhoPadrao;
  }
}

/** `fo:font-size` em pontos ("14pt", "0.5cm", "18.67px"); nulo em porcentagem (relativo ao de fora) ou sem valor. */
function tamanhoEmPontos(v: string | null): number | null {
  const m = v ? /^([\d.]+)(pt|px|cm|mm|in|pc)$/.exec(v.trim()) : null;
  if (!m) return null;
  const n = Number(m[1]);
  const fator = { pt: 1, px: 0.75, cm: 72 / 2.54, mm: 72 / 25.4, in: 72, pc: 12 }[m[2] as "pt"];
  const pt = Math.round(n * fator * 10) / 10;
  return pt > 0 ? pt : null;
}

/** Um estilo que o arquivo usa e não define: só o nome. */
function semDefinicao(familia: string, nomeDoEstilo: string): Estilo {
  return { familia, nome: nomeDoEstilo, nomes: [decodificar(nomeDoEstilo)], pai: null, nivelDeEstrutura: null, negrito: null, italico: null, sublinhado: null, posicao: undefined, tamanho: null };
}

/** `fo:font-weight`: "bold" ou um número de 100 a 900. */
function pesoLigado(v: string | null): boolean | null {
  if (!v) return null;
  if (v === "normal") return false;
  if (v === "bold") return true;
  const n = Number(v);
  return Number.isFinite(n) ? n >= 600 : null;
}

function italicoLigado(v: string | null): boolean | null {
  if (!v) return null;
  if (v === "normal") return false;
  return v === "italic" || v === "oblique" ? true : null;
}

/** `style:text-underline-style`: "none" ou o tipo do traço ("solid", "dotted", "wave"…): no Apud, todos são o mesmo. */
function sublinhadoLigado(v: string | null): boolean | null {
  return v ? v !== "none" : null;
}
/** O nome do estilo de caractere dos links ("Internet Link", "Visited Internet Link") e o do Word salvo como .odt. */
const ESTILO_DE_LINK = /hyperlink|internet link|link da internet/i;

/** `style:text-position`: "super 58%", "sub 58%", "33% 58%" (sobe), "-33% 58%" (desce), "0% 100%" (linha de base). */
function posicaoDoTexto(v: string | null): Estilo["posicao"] {
  if (!v) return undefined;
  const primeiro = v.trim().split(/\s+/)[0];
  if (primeiro === "super") return "sobrescrito";
  if (primeiro === "sub") return "subscrito";
  const n = parseFloat(primeiro);
  if (!Number.isFinite(n)) return undefined;
  return n > 0 ? "sobrescrito" : n < 0 ? "subscrito" : null;
}

// ---------------------------------------------------------------------------
// Os estilos de lista

type FormatoDoNivel = "marcador" | "numero" | "nenhum";

class EstilosDeLista {
  private porNome = new Map<string, Map<number, FormatoDoNivel>>();

  constructor(docs: Array<Document | null>) {
    for (const doc of docs) {
      if (!doc) continue;
      for (const l of Array.from(doc.getElementsByTagNameNS(NS.text, "list-style"))) {
        const niveis = new Map<number, FormatoDoNivel>();
        for (const n of filhos(l)) {
          const tipo = nome(n);
          const nivel = Number(atributo(n, "text:level") ?? 1) || 1;
          if (tipo === "text:list-level-style-number") niveis.set(nivel, (atributo(n, "style:num-format") ?? "") === "" ? "nenhum" : "numero");
          else if (tipo === "text:list-level-style-bullet" || tipo === "text:list-level-style-image") niveis.set(nivel, "marcador");
        }
        this.porNome.set(atributo(l, "style:name") ?? "", niveis);
      }
    }
  }

  /** O tipo do número de um nível (de 1 em diante). A lista sem estilo conhecido é de marcadores. */
  formato(estilo: string | null, nivel: number): FormatoDoNivel {
    const niveis = estilo ? this.porNome.get(estilo) : undefined;
    if (!niveis?.size) return "marcador";
    const exato = niveis.get(nivel);
    if (exato) return exato;
    // O estilo que não chega ao nível: vale o último que ele tem.
    return niveis.get(Math.max(...[...niveis.keys()].filter((k) => k <= nivel), 1)) ?? [...niveis.values()][0];
  }
}

// ---------------------------------------------------------------------------
// A leitura

/** Um parágrafo vai juntando o texto e sabe se o último caractere foi um espaço que se junta ao próximo (o ODF junta os espaços seguidos). */
class SaidaDoOdt extends Saida {
  branco = true;
}

/** O controle de alterações: o que cada alteração é e, nas apagadas, o texto que saiu. */
interface Alteracao {
  tipo: "insercao" | "remocao" | "formato";
  texto: string;
}

const INDICES = new Set(["text:table-of-content", "text:illustration-index", "text:table-index", "text:object-index", "text:user-index", "text:alphabetical-index"]);
const SEM_TEXTO = new Set(["text:tracked-changes", "text:sequence-decls", "text:variable-decls", "text:user-field-decls", "text:dde-connection-decls", "text:alphabetical-index-auto-mark-file", "text:soft-page-break", "office:forms", "office:annotation-end"]);

/** Uma citação do Zotero aberta (da marca de começo à de fim): o texto que o plugin escreveu fica guardado até o fim. */
interface CitacaoAberta {
  nome: string;
  dados: DadosDaCitacao | null;
  resultado: string;
}

class LeitorDoOdt {
  avisos: AvisoDeFora[] = [];
  /** As obras das citações do Zotero, cada uma uma vez. */
  readonly obrasDoZotero = new ObrasDoWord((a) => this.avisar(a));
  tituloDoDocumento?: string;
  private estilos: Estilos;
  private listas: EstilosDeLista;
  private alteracoes = new Map<string, Alteracao>();
  /** As inserções abertas (de `change-start` a `change-end`) e o texto que entrou nelas. */
  private insercoes = new Map<string, string>();
  private jaAvisadas = new Set<string>();
  private naCelula = 0;
  private naNota = false;
  /** Os avisos do parágrafo que está sendo lido: ganham o "perto" dele no fim. */
  private doParagrafo: AvisoDeFora[] = [];
  private avisados = new Set<string>();
  private citacoesAbertas: CitacaoAberta[] = [];
  /** A lista de referências do Apud já entrou no lugar da do Zotero. */
  private listaPosta = false;
  /** O parágrafo que está sendo lido tem uma numeração do LibreOffice (`<text:sequence>`): é uma legenda. */
  private sequencia = false;

  constructor(
    private arquivos: Record<string, Uint8Array>,
    conteudo: Document,
    estilos: Document | null,
  ) {
    this.estilos = new Estilos([estilos, conteudo]);
    this.listas = new EstilosDeLista([estilos, conteudo]);
    for (const r of Array.from(conteudo.getElementsByTagNameNS(NS.text, "changed-region"))) {
      const id = atributo(r, "text:id") ?? r.getAttribute("xml:id") ?? "";
      const insercao = filhoDe(r, "text:insertion");
      const remocao = filhoDe(r, "text:deletion");
      this.alteracoes.set(id, { tipo: insercao ? "insercao" : remocao ? "remocao" : "formato", texto: remocao ? filhosDe(remocao, "text:p").map(textoDe).filter(Boolean).join(" ") : "" });
    }
  }

  private avisar(a: AvisoDeFora) {
    this.avisos.push(a);
    if (!a.perto) this.doParagrafo.push(a);
  }

  /** Um aviso que só aparece uma vez (o sumário, o índice). */
  private avisarUmaVez(a: AvisoDeFora) {
    if (this.avisados.has(a.rotulo)) return;
    this.avisados.add(a.rotulo);
    this.avisos.push(a);
  }

  // -------------------------------------------------------------------------
  // O corpo

  corpo(corpo: Element): BlocoDeFora[] {
    const itens: ItemDoCorpo[] = [];
    this.blocosDe(corpo, itens);
    return montar(itens, {
      avisos: this.avisos,
      tituloDoDocumento: (texto) => {
        this.tituloDoDocumento ??= texto || undefined;
      },
    });
  }

  private blocosDe(el: Element, itens: ItemDoCorpo[]) {
    for (const f of filhos(el)) this.bloco(f, itens);
  }

  /** Um elemento no nível dos blocos: o parágrafo, a lista, a tabela, a seção. */
  private bloco(f: Element, itens: ItemDoCorpo[]) {
    const n = nome(f);
    if (SEM_TEXTO.has(n)) return;
    if (INDICES.has(n)) {
      this.avisarUmaVez(n === "text:alphabetical-index" ? { grupo: "naoVeio", rotulo: "Índice remissivo (o programa monta o dele)" } : AVISO_DO_SUMARIO);
      return;
    }
    switch (n) {
      case "text:p":
      case "text:h":
        this.paragrafo(f, itens);
        return;
      case "text:list":
        this.lista(f, itens, 0, null);
        return;
      case "table:table":
        if (this.naCelula || this.naNota) this.tabelaComoTexto(f, itens);
        else itens.push(...this.tabela(f));
        return;
      case "text:section":
        // A lista do Zotero não entra: no lugar dela entra a lista de referências do Apud, montada pelas citações.
        if (/^ZOTERO_BIBL\b/.test(atributo(f, "text:name") ?? "")) {
          this.avisarUmaVez(avisoDaLista("Zotero"));
          if (!this.listaPosta && !this.naCelula && !this.naNota) {
            this.listaPosta = true;
            itens.push({ tipo: "listaDeReferencias" });
          }
          return;
        }
        if (atributo(f, "text:display") === "none") {
          this.avisarUmaVez({ grupo: "naoVeio", rotulo: "Seção oculta do LibreOffice" });
          return;
        }
        this.blocosDe(f, itens);
        return;
      case "text:bibliography":
        // A lista de referências do LibreOffice não tem os dados das obras que o Apud entenda: o texto entra como parágrafos.
        this.avisarUmaVez({ grupo: "simples", rotulo: "Lista de referências do LibreOffice (ficou como texto)" });
        this.blocosDe(filhoDe(f, "text:index-body") ?? f, itens);
        return;
      case "text:index-body":
      case "text:numbered-paragraph":
        this.blocosDe(f, itens);
        return;
      case "text:change":
      case "text:change-start":
      case "text:change-end":
        this.mudanca(f);
        return;
    }
    // Um desenho no meio dos blocos (uma forma ou uma imagem fora de um parágrafo).
    if (n.startsWith("draw:")) {
      const s = new SaidaDoOdt();
      this.desenho(f, s);
      this.soltarPartes(s, itens);
    }
  }

  /** As partes de uma saída que não é um parágrafo (as figuras e as caixas de texto) viram itens do corpo. */
  private soltarPartes(s: Saida, itens: ItemDoCorpo[]) {
    for (const parte of s.partes) {
      if (parte.tipo === "figura") itens.push(parte);
      else if (parte.tipo === "itens") itens.push(...parte.itens);
    }
  }

  private paragrafo(p: Element, itens: ItemDoCorpo[], lista?: { numerada: boolean; nivel: number; continuacao: boolean }) {
    const idDoEstilo = atributo(p, "text:style-name");
    const papelDoEstilo = this.estilos.papel(idDoEstilo);
    const s = new SaidaDoOdt();
    this.doParagrafo = [];
    const sequenciaDeFora = this.sequencia;
    this.sequencia = false;
    const doEstilo: Marcas = { ...SEM_MARCAS, tamanho: this.estilos.tamanho(idDoEstilo) };
    const antesDele = this.soEquacao;
    this.soEquacao = soComEquacao(p);
    for (const c of Array.from(p.childNodes)) this.emLinha(c, s, doEstilo);
    this.soEquacao = antesDele;
    // A numeração da legenda ("Tabela 1", "Figura 2") é do LibreOffice: um parágrafo com ela é uma legenda.
    const temSequencia = this.sequencia;
    this.sequencia = sequenciaDeFora;
    // Uma citação que não fechou no parágrafo (a marca de fim se perdeu): o texto dela fica como texto.
    for (const aberta of this.citacoesAbertas.splice(0)) if (aberta.resultado.trim()) s.push({ tipo: "texto", texto: aberta.resultado });
    // O que ficou aberto num parágrafo (as inserções que seguem no próximo) leva um espaço para o texto do outro não colar.
    for (const [id, t] of this.insercoes) this.insercoes.set(id, `${t} `);
    aparar(s);
    const pedacos = s.pedacos();
    const perto = comecoDoTexto(textoCorrido(pedacos));
    for (const a of this.doParagrafo) if (perto) a.perto = perto;
    this.doParagrafo = [];

    // O sumário escrito sem o índice (os estilos "Contents 1"): o Apud monta o dele.
    if (papelDoEstilo.sumario) {
      if (textoCorrido(pedacos)) this.avisarUmaVez(AVISO_DO_SUMARIO);
      return;
    }

    const nivelDoTitulo = nome(p) === "text:h" ? numero(p, "text:outline-level", papelDoEstilo.titulo ?? 1, 10) : papelDoEstilo.titulo;
    let papel: Papel = "comum";
    if (nivelDoTitulo) papel = "titulo";
    else if (papelDoEstilo.tituloDoDocumento) papel = "tituloDoDocumento";
    else if (papelDoEstilo.legenda || (temSequencia && !papelDoEstilo.citacao && !papelDoEstilo.fonte)) papel = "legenda";
    else if (papelDoEstilo.fonte) papel = "fonte";
    else if (papelDoEstilo.citacao) papel = "citacao";

    // As figuras e as caixas de texto partem o parágrafo: o texto de antes, a figura, o texto de depois.
    let atual: PedacoDeFora[] = [];
    const fechar = () => {
      itens.push({ tipo: "paragrafo", papel, ...(papel === "titulo" ? { nivel: nivelDoTitulo } : {}), ...(lista && papel === "comum" ? { lista } : {}), pedacos: atual });
      atual = [];
    };
    for (const parte of s.partes) {
      if (parte.tipo === "figura") {
        if (temConteudo(atual)) fechar();
        else atual = [];
        itens.push(parte);
      } else if (parte.tipo === "itens") {
        if (temConteudo(atual)) fechar();
        else atual = [];
        itens.push(...parte.itens);
      } else atual.push(parte);
    }
    fechar();
  }

  // -------------------------------------------------------------------------
  // As listas

  /** Uma lista: cada `<text:list-item>` é um item, e a lista dentro dele é de um nível mais fundo. */
  private lista(el: Element, itens: ItemDoCorpo[], profundidade: number, herdado: string | null) {
    const estilo = atributo(el, "text:style-name") ?? herdado;
    const formato = this.listas.formato(estilo, profundidade + 1);
    for (const item of filhos(el)) {
      const n = nome(item);
      if (n !== "text:list-item" && n !== "text:list-header") continue;
      let primeiro = true;
      for (const c of filhos(item)) {
        switch (nome(c)) {
          case "text:p":
            // Um item sem número (o cabeçalho da lista, o nível "nenhum") é um parágrafo comum.
            this.paragrafo(c, itens, n === "text:list-item" && formato !== "nenhum" ? { numerada: formato === "numero", nivel: profundidade, continuacao: !primeiro } : undefined);
            primeiro = false;
            break;
          case "text:list":
            this.lista(c, itens, profundidade + 1, estilo);
            break;
          default:
            // Um título (a numeração de capítulos usa uma lista), uma tabela ou uma seção dentro do item.
            this.bloco(c, itens);
            primeiro = false;
        }
      }
    }
  }

  // -------------------------------------------------------------------------
  // O texto de dentro do parágrafo

  /** Um pedaço do parágrafo: texto, ou um elemento (o destaque, o link, a nota, a imagem). */
  private emLinha(no: Node, s: SaidaDoOdt, marcas: Marcas) {
    if (no.nodeType === 3) {
      this.texto(no.nodeValue ?? "", marcas, s);
      return;
    }
    if (no.nodeType !== 1) return;
    const el = no as Element;
    const n = nome(el);
    switch (n) {
      case "text:span": {
        const dentro = this.estilos.marcas(atributo(el, "text:style-name"), marcas);
        for (const c of Array.from(el.childNodes)) this.emLinha(c, s, dentro);
        return;
      }
      case "text:a": {
        const inicio = s.partes.length;
        this.linksAbertos++;
        for (const c of Array.from(el.childNodes)) this.emLinha(c, s, marcas);
        this.linksAbertos--;
        const endereco = atributo(el, "xlink:href");
        // O link para um lugar do próprio documento (#…) não tem endereço para a conferência mostrar.
        if (endereco && !endereco.startsWith("#")) this.avisoDoLink(endereco, s, inicio);
        return;
      }
      case "text:s":
        this.texto(" ".repeat(numero(el, "text:c", 1, 200)), marcas, s, true);
        return;
      case "text:tab":
        this.texto(" ", marcas, s, true);
        return;
      case "text:line-break":
        s.push({ tipo: "quebra" });
        s.branco = true;
        return;
      case "text:note": {
        const nota = this.nota(el);
        if (nota) s.push(nota);
        return;
      }
      case "office:annotation": {
        // O comentário não entra: a conferência mostra o texto dele e onde estava.
        const texto = Array.from(el.children)
          .filter((c) => nome(c) !== "dc:creator" && nome(c) !== "dc:date" && nome(c) !== "meta:creator-initials")
          .map(textoDe)
          .filter(Boolean)
          .join(" ");
        this.avisar({ grupo: "naoVeio", rotulo: "Comentário", ...(texto ? { detalhe: texto } : {}) });
        return;
      }
      case "text:change":
      case "text:change-start":
      case "text:change-end":
        this.mudanca(el);
        return;
      case "text:bibliography-mark":
        this.avisar({ grupo: "simples", rotulo: "Citação da bibliografia do LibreOffice (ficou como texto)", detalhe: textoDe(el) });
        break;
      case "text:sequence":
        this.sequencia = true;
        break;
      case "text:reference-mark-start":
        this.comecoDaCitacao(el);
        return;
      case "text:reference-mark-end":
        this.fimDaCitacao(el, s);
        return;
      case "text:bookmark":
      case "text:bookmark-start":
      case "text:bookmark-end":
      case "text:reference-mark":
      case "text:alphabetical-index-mark":
      case "text:alphabetical-index-mark-start":
      case "text:alphabetical-index-mark-end":
      case "text:toc-mark":
      case "text:toc-mark-start":
      case "text:toc-mark-end":
      case "text:soft-page-break":
      case "text:ruby-text":
        return;
      case "text:ruby":
        for (const c of filhosDe(el, "text:ruby-base")) for (const d of Array.from(c.childNodes)) this.emLinha(d, s, marcas);
        return;
    }
    if (n.startsWith("draw:")) {
      this.desenho(el, s);
      return;
    }
    // O resto (os campos: o número da página, a data, a referência cruzada) mostra o texto que tem.
    for (const c of Array.from(el.childNodes)) this.emLinha(c, s, marcas);
  }

  /** O texto: os espaços seguidos viram um (o ODF junta), e `<text:s>` e `<text:tab>` são espaços que ficam. */
  private texto(t: string, marcas: Marcas, s: SaidaDoOdt, explicito = false) {
    if (!t) return;
    let x = t;
    if (explicito) s.branco = false;
    else {
      x = t.replace(/[ \t\r\n]+/g, " ");
      if (s.branco && x.startsWith(" ")) x = x.slice(1);
      if (!x) return;
      s.branco = x.endsWith(" ");
    }
    // O texto de uma citação do Zotero fica guardado: se a obra se lê, a citação entra no lugar dele.
    const aberta = this.citacoesAbertas[this.citacoesAbertas.length - 1];
    if (aberta) {
      aberta.resultado += x;
      return;
    }
    for (const [id, dentro] of this.insercoes) this.insercoes.set(id, dentro + x);
    const lista: MarcaDeFora[] = [];
    if (marcas.negrito) lista.push("negrito");
    if (marcas.italico) lista.push("italico");
    if (marcas.sublinhado && !this.linksAbertos) lista.push("sublinhado");
    if (marcas.posicao) lista.push(marcas.posicao);
    s.push({ tipo: "texto", texto: x, ...(lista.length ? { marcas: lista } : {}), ...(marcas.tamanho && x.trim() ? { tamanho: marcas.tamanho } : {}) });
  }

  /** Os links em volta do texto de agora: o sublinhado deles não é da pessoa (R15a). */
  private linksAbertos = 0;

  /** O link: o texto entra; o endereço (de um link para fora do documento) vai para a conferência. */
  private avisoDoLink(endereco: string, s: Saida, inicio: number) {
    if (!endereco.trim()) return;
    const texto = textoCorrido(s.partes.slice(inicio).filter((p): p is PedacoDeFora => p.tipo !== "figura" && p.tipo !== "itens"));
    if (mesmoEndereco(texto, endereco)) return;
    this.avisar({ grupo: "naoVeio", rotulo: ROTULO_DO_LINK, detalhe: texto ? `${texto}: ${endereco}` : endereco });
  }

  // -------------------------------------------------------------------------
  // O controle de alterações

  /**
   * O texto do arquivo já está com as alterações aceitas: o inserido está no corpo, e o apagado só está na lista
   * das alterações (`<text:tracked-changes>`). A conferência mostra o que foi inserido e o que foi apagado.
   */
  private mudanca(el: Element) {
    const id = atributo(el, "text:change-id") ?? "";
    const alteracao = this.alteracoes.get(id);
    const n = nome(el);
    if (!alteracao) return;
    if (alteracao.tipo === "insercao") {
      if (n === "text:change-start") this.insercoes.set(id, "");
      else if (n === "text:change-end" && this.insercoes.has(id)) {
        const inserido = (this.insercoes.get(id) ?? "").replace(/\s+/g, " ").trim();
        this.insercoes.delete(id);
        if (inserido) this.avisar({ grupo: "simples", rotulo: "Texto inserido com o controle de alterações (entrou aceito)", detalhe: inserido });
      }
      return;
    }
    if (alteracao.tipo === "remocao" && !this.jaAvisadas.has(id)) {
      this.jaAvisadas.add(id);
      if (alteracao.texto) this.avisar({ grupo: "naoVeio", rotulo: "Texto apagado com o controle de alterações", detalhe: alteracao.texto });
    }
  }

  // -------------------------------------------------------------------------
  // As citações do Zotero

  /** O plugin do Zotero no LibreOffice guarda cada citação numa marca de referência: o nome dela é "ZOTERO_ITEM CSL_CITATION {dados} código". */
  private comecoDaCitacao(el: Element) {
    const nomeDaMarca = atributo(el, "text:name") ?? "";
    if (!/^ZOTERO_ITEM\b/.test(nomeDaMarca)) return;
    this.citacoesAbertas.push({ nome: nomeDaMarca, dados: jsonDaInstrucao(nomeDaMarca, "Zotero"), resultado: "" });
  }

  /** O fim da marca: a citação entra ligada às obras (ou como o texto que o plugin escreveu, quando os dados não se leem). */
  private fimDaCitacao(el: Element, s: Saida) {
    const nomeDaMarca = atributo(el, "text:name") ?? "";
    const i = this.citacoesAbertas.map((c) => c.nome).lastIndexOf(nomeDaMarca);
    if (i < 0) return;
    const [aberta] = this.citacoesAbertas.splice(i, 1);
    const { itens, texto } = itensDaCitacao(aberta.dados, "Zotero", aberta.resultado);
    for (const p of this.obrasDoZotero.citacao("Zotero", itens, texto)) s.push(p);
  }

  // -------------------------------------------------------------------------
  // As notas

  private nota(el: Element): NotaDeFora | null {
    const corpo = filhoDe(el, "text:note-body");
    if (!corpo) return null;
    const antes = { naNota: this.naNota, doParagrafo: this.doParagrafo };
    this.naNota = true;
    const itens: ItemDoCorpo[] = [];
    try {
      this.blocosDe(corpo, itens);
    } finally {
      Object.assign(this, antes);
    }
    const conteudo: PedacoDeFora[] = [];
    for (const item of itens) {
      if (item.tipo !== "paragrafo" || !temConteudo(item.pedacos)) continue;
      if (conteudo.length) conteudo.push({ tipo: "quebra" });
      conteudo.push(...item.pedacos.filter((p) => p.tipo !== "nota"));
    }
    return { tipo: "nota", conteudo };
  }

  // -------------------------------------------------------------------------
  // As imagens, os desenhos e as caixas de texto

  /** A figura de uma imagem do pacote (`<draw:image>`). */
  private figura(img: Element, descricao: string, s: Saida) {
    if (this.naCelula || this.naNota) {
      this.avisar({ grupo: "naoVeio", rotulo: this.naCelula ? "Imagem dentro de uma tabela" : "Imagem dentro de uma nota", ...(descricao ? { detalhe: descricao } : {}) });
      return;
    }
    const endereco = (atributo(img, "xlink:href") ?? "").trim();
    // O endereço de fora (http:, file:, um caminho do computador) não se lê daqui.
    const externa = /^(?:[a-z][a-z0-9+.-]*:|\/)/i.test(endereco);
    const nomeDoArquivo = decodificarEndereco(endereco).split("/").pop() ?? "";
    let bytes: Uint8Array | null = null;
    const binario = filhoDe(img, "office:binary-data");
    if (binario) bytes = deBase64(binario.textContent ?? "");
    else if (endereco && !externa) bytes = this.arquivos[decodificarEndereco(endereco).replace(/^\.\//, "")] ?? this.arquivos[endereco.replace(/^\.\//, "")] ?? null;
    const formato = bytes ? formatoPelosBytes(bytes) : null;
    const imagem: ImagemDeFora | undefined = bytes && formato ? { bytes, formato, nome: descricao || nomeDoArquivo || `imagem.${formato}` } : undefined;
    // A imagem que não se lê (a ligada a um arquivo de fora, a de um formato que o Apud não abre, como o EMF): o nome diz qual.
    const qual = imagem ? descricao : [descricao, externa ? endereco : nomeDoArquivo].filter(Boolean).join(" · ");
    const bloco: FiguraDeFora = { tipo: "figura", ...(imagem ? { imagem } : {}), ...(qual ? { descricao: qual } : {}) };
    s.push({ tipo: "figura", bloco });
  }

  /** O desenho: o quadro (a imagem, a caixa de texto, o objeto) ou a forma. */
  private desenho(el: Element, s: Saida) {
    const n = nome(el);
    if (n === "draw:frame") return this.quadro(el, s);
    // O link em volta de um quadro, e o grupo de formas: o que há dentro.
    if (n === "draw:a" || n === "draw:g") {
      for (const c of filhos(el)) if (nome(c).startsWith("draw:")) this.desenho(c, s);
      return;
    }
    if (n === "draw:custom-shape" || n === "draw:rect" || n === "draw:ellipse" || n === "draw:caption" || n === "draw:polygon" || n === "draw:path" || n === "draw:line" || n === "draw:polyline" || n === "draw:connector" || n === "draw:regular-polygon" || n === "draw:control" || n === "draw:measure") {
      // A forma com texto dentro (a caixa de texto do Word, depois de passar pelo LibreOffice) entra como parágrafo.
      if (filhosDe(el, "text:p").some((p) => textoDe(p))) this.caixaDeTexto(el, s);
      else this.avisar({ grupo: "naoVeio", rotulo: "Forma ou desenho do LibreOffice", ...(textoDe(filhoDe(el, "svg:title")) ? { detalhe: textoDe(filhoDe(el, "svg:title")) } : {}) });
    }
  }

  /** O quadro: a imagem (vira figura), o texto, o objeto de outro programa. */
  private quadro(frame: Element, s: Saida) {
    const descricao = textoDe(filhoDe(frame, "svg:desc")) || textoDe(filhoDe(frame, "svg:title"));
    const objeto = filhos(frame).find((f) => nome(f) === "draw:object" || nome(f) === "draw:object-ole");
    if (objeto) return this.objeto(objeto, descricao, s);
    const imagem = filhoDe(frame, "draw:image");
    const caixa = filhoDe(frame, "draw:text-box");
    if (imagem) this.figura(imagem, descricao, s);
    if (caixa) this.caixaDeTexto(caixa, s);
    if (!imagem && !caixa) this.avisar({ grupo: "naoVeio", rotulo: "Objeto de outro programa (insira como figura)", ...(descricao ? { detalhe: descricao } : {}) });
  }

  /** O texto da caixa entra como parágrafos, logo depois do parágrafo em que ela está. */
  private caixaDeTexto(conteudo: Element, s: Saida) {
    const itens: ItemDoCorpo[] = [];
    const doParagrafo = this.doParagrafo;
    try {
      this.blocosDe(conteudo, itens);
    } finally {
      this.doParagrafo = doParagrafo;
    }
    const comTexto = itens.filter((i) => i.tipo !== "paragrafo" || temConteudo(i.pedacos));
    if (!comTexto.length) return;
    // A imagem com a legenda no mesmo quadro (o LibreOffice põe a legenda da figura num quadro com ela): a legenda e a fonte seguem como são.
    if (comTexto.some((i) => i.tipo === "figura")) {
      s.push({ tipo: "itens", itens: comTexto });
      return;
    }
    const primeiro = comTexto.find((i): i is Extract<ItemDoCorpo, { tipo: "paragrafo" }> => i.tipo === "paragrafo");
    this.avisar({ grupo: "simples", rotulo: "Caixa de texto (o texto entrou como parágrafo)", ...(primeiro ? { detalhe: comecoDoTexto(textoCorrido(primeiro.pedacos)) } : {}) });
    if (this.naCelula || this.naNota) {
      for (const i of comTexto) {
        if (i.tipo !== "paragrafo") continue;
        s.push({ tipo: "quebra" });
        for (const p of i.pedacos) s.push(p);
      }
      return;
    }
    // Na caixa, tudo é parágrafo comum: o estilo dela não faz título.
    s.push({ tipo: "itens", itens: comTexto.map((i) => (i.tipo === "paragrafo" ? { ...i, papel: "comum" as const, nivel: undefined, lista: undefined } : i)) });
  }

  /** O parágrafo de agora só tem um objeto (e talvez um número): se for uma equação, ela está em linha própria. */
  private soEquacao = false;

  /** O objeto embutido: a equação, o gráfico, ou outro programa. */
  private objeto(objeto: Element, descricao: string, s: Saida) {
    const pasta = decodificarEndereco(atributo(objeto, "xlink:href") ?? "").replace(/^\.\//, "").replace(/\/$/, "");
    const dentro = pasta && this.arquivos[`${pasta}/content.xml`] ? strFromU8(this.arquivos[`${pasta}/content.xml`]) : "";
    const formula = filhos(objeto).find((f) => nome(f) === "math:math") ?? (/<(?:math:)?math[\s>/]/.test(dentro) ? xml(this.arquivos[`${pasta}/content.xml`])?.getElementsByTagNameNS(NS.math, "math")[0] : undefined);
    if (formula) {
      const propria = this.soEquacao;
      const lida = doMathml(formula, { propria });
      if (lida) {
        s.push({ tipo: "formula", ...lida, ...(propria ? { propria } : {}) });
        // O espaço depois dela conta.
        if (s instanceof SaidaDoOdt) s.branco = false;
        return;
      }
      const anotacao = Array.from(formula.getElementsByTagNameNS(NS.math, "annotation")).map(textoDe).find(Boolean) ?? textoDoMathml(formula);
      if (anotacao) this.avisar({ grupo: "naoVeio", rotulo: "Equação", detalhe: anotacao });
    } else if (/<chart:chart[\s>/]/.test(dentro)) this.avisar({ grupo: "naoVeio", rotulo: "Gráfico do LibreOffice (insira como figura)", ...(descricao ? { detalhe: descricao } : {}) });
    else this.avisar({ grupo: "naoVeio", rotulo: "Objeto de outro programa (insira como figura)", ...(descricao ? { detalhe: descricao } : {}) });
  }

  // -------------------------------------------------------------------------
  // As tabelas

  /** As linhas de uma tabela, com a marca de quais são de cabeçalho (`<table:table-header-rows>`). */
  private linhasDa(el: Element, cabecalho = false): Array<{ tr: Element; cabecalho: boolean }> {
    return filhos(el).flatMap((f) => {
      const n = nome(f);
      if (n === "table:table-row") return [{ tr: f, cabecalho }];
      if (n === "table:table-header-rows") return this.linhasDa(f, true);
      if (n === "table:table-rows" || n === "table:table-row-group") return this.linhasDa(f, cabecalho);
      return [];
    });
  }

  private tabela(tbl: Element): ItemDoCorpo[] {
    const linhas: CelulaDeFora[][] = [];
    const papeis: Papel[][][] = [];
    let cabecalho = 0;
    let soCabecalho = true;
    const doParagrafo = this.doParagrafo;
    this.naCelula++;
    try {
      for (const { tr, cabecalho: deCabecalho } of this.linhasDa(tbl)) {
        if (soCabecalho && deCabecalho) cabecalho++;
        else soCabecalho = false;
        const linha: CelulaDeFora[] = [];
        const papeisDaLinha: Papel[][] = [];
        // Só as células que aparecem: as cobertas por uma junção (`<table:covered-table-cell>`) ficam de fora.
        for (const tc of filhosDe(tr, "table:table-cell")) {
          const colunas = numero(tc, "table:number-columns-spanned", 1, 1000);
          const cobre = numero(tc, "table:number-rows-spanned", 1, 1000);
          const { conteudo, papeis: deCada } = this.celula(tc);
          for (let k = 0; k < numero(tc, "table:number-columns-repeated", 1, 50); k++) {
            linha.push({ conteudo, ...(colunas > 1 ? { colunas } : {}), ...(cobre > 1 ? { linhas: cobre } : {}) });
            papeisDaLinha.push(deCada);
          }
        }
        // A linha toda coberta por junções das de cima não tem célula sua, mas conta: sem ela, as de baixo subiriam (R17c).
        if (!linha.length && !filhosDe(tr, "table:covered-table-cell").length) continue;
        for (let k = 0; k < numero(tr, "table:number-rows-repeated", 1, 100); k++) {
          linhas.push(linha);
          papeis.push(papeisDaLinha);
        }
      }
    } finally {
      this.naCelula--;
      this.doParagrafo = doParagrafo;
    }
    const equacoes = equacoesDaTabela(linhas);
    if (equacoes) return equacoes.map(({ formula }) => ({ tipo: "paragrafo", papel: "comum", pedacos: [formula] }));
    const bloco: Extract<BlocoDeFora, { tipo: "tabela" }> = { tipo: "tabela", linhas, cabecalho: cabecalho || null };
    legendaEFonteDentroDaTabela(bloco, papeis);
    return [{ tipo: "tabela", bloco }];
  }

  /** Os parágrafos de uma célula (e o papel de cada, para achar a legenda e a fonte dentro da tabela). */
  private celula(tc: Element): { conteudo: PedacoDeFora[][]; papeis: Papel[] } {
    const itens: ItemDoCorpo[] = [];
    this.blocosDe(tc, itens);
    const conteudo: PedacoDeFora[][] = [];
    const papeis: Papel[] = [];
    let avisouLista = false;
    for (const i of itens) {
      if (i.tipo !== "paragrafo" || !temConteudo(i.pedacos)) continue;
      if (i.lista && !avisouLista) {
        avisouLista = true;
        this.avisar({ grupo: "simples", rotulo: "Lista dentro de uma tabela (entrou como texto)", perto: comecoDoTexto(textoCorrido(i.pedacos)) });
      }
      conteudo.push(i.pedacos);
      papeis.push(i.papel);
    }
    return { conteudo, papeis };
  }

  /** A tabela dentro de uma célula (ou de uma nota): o texto dela entra como parágrafos. */
  private tabelaComoTexto(tbl: Element, itens: ItemDoCorpo[]) {
    const dentro: ItemDoCorpo[] = [];
    for (const { tr } of this.linhasDa(tbl)) for (const tc of filhosDe(tr, "table:table-cell")) this.blocosDe(tc, dentro);
    const comTexto = dentro.filter((i): i is Extract<ItemDoCorpo, { tipo: "paragrafo" }> => i.tipo === "paragrafo" && temConteudo(i.pedacos));
    if (!comTexto.length) return;
    this.avisar({ grupo: "simples", rotulo: "Tabela dentro de uma tabela (entrou como texto)", perto: comecoDoTexto(textoCorrido(comTexto[0].pedacos)) });
    itens.push(...comTexto.map((i) => ({ ...i, papel: "comum" as const, nivel: undefined, lista: undefined })));
  }

  // -------------------------------------------------------------------------
  // Os cabeçalhos e os rodapés

  /** O texto dos cabeçalhos e rodapés não entra (o modelo cuida deles): a conferência mostra o que havia. */
  cabecalhosERodapes(estilos: Document | null) {
    const vistos = new Set<string>();
    const paginas = estilos ? Array.from(estilos.getElementsByTagNameNS(NS.style, "master-page")) : [];
    for (const pagina of paginas) {
      for (const parte of filhos(pagina)) {
        if (!/^style:(?:header|footer)(?:-left|-first)?$/.test(nome(parte))) continue;
        const texto = textoForaDosCampos(parte);
        const temImagem = parte.getElementsByTagNameNS(NS.draw, "image").length > 0;
        // O número da página sozinho não conta: o modelo numera as páginas.
        const detalhe = /[\p{L}]/u.test(texto) ? texto : temImagem ? "uma imagem" : "";
        if (!detalhe || vistos.has(detalhe)) continue;
        vistos.add(detalhe);
        this.avisos.push({ grupo: "naoVeio", rotulo: "Cabeçalho ou rodapé (o modelo cuida deles)", detalhe });
      }
    }
  }
}

// ---------------------------------------------------------------------------
// Funções soltas

const AVISO_DO_SUMARIO: AvisoDeFora = { grupo: "naoVeio", rotulo: "Sumário ou lista de ilustrações (o programa monta os dele)" };
const ROTULO_DO_LINK = "Endereço de um link (o texto entrou, o endereço não)";

/** O parágrafo só tem um objeto e, no máximo, o número dele? */
function soComEquacao(p: Element): boolean {
  let texto = "";
  let objetos = 0;
  const andar = (no: Node) => {
    if (no.nodeType === 3) texto += no.nodeValue ?? "";
    else if (no.nodeType === 1 && nome(no as Element) === "draw:frame") objetos++;
    else for (const c of Array.from(no.childNodes)) andar(c);
  };
  andar(p);
  return objetos === 1 && (!texto.trim() || !!numeroDoLado(texto));
}

/** O fim do parágrafo sem espaços sobrando (o `<text:s/>` no começo ou no fim, o espaço antes da quebra). */
function aparar(s: Saida) {
  const pedacos = s.partes;
  const primeiro = pedacos.findIndex((p) => p.tipo !== "quebra" && !(p.tipo === "texto" && !p.texto.trim()));
  if (primeiro > 0) pedacos.splice(0, primeiro);
  const primeiroTexto = pedacos[0];
  if (primeiroTexto?.tipo === "texto") primeiroTexto.texto = primeiroTexto.texto.replace(/^\s+/, "");
  for (let i = pedacos.length - 1; i >= 0; i--) {
    const p = pedacos[i];
    if (p.tipo === "texto") {
      p.texto = p.texto.replace(/\s+$/, "");
      if (p.texto) break;
      pedacos.splice(i, 1);
    } else if (p.tipo === "quebra") pedacos.splice(i, 1);
    else break;
  }
}

/** "Pictures/a%20b.png" → "Pictures/a b.png" (o endereço que não se decodifica fica como está). */
function decodificarEndereco(endereco: string): string {
  try {
    return decodeURIComponent(endereco);
  } catch {
    return endereco;
  }
}

function deBase64(texto: string): Uint8Array | null {
  try {
    return Uint8Array.from(atob(texto.replace(/\s+/g, "")), (c) => c.charCodeAt(0));
  } catch {
    return null;
  }
}

/** O texto de um cabeçalho ou rodapé, sem o que os campos mostram (o número da página, a data). */
function textoForaDosCampos(raiz: Element): string {
  let texto = "";
  const visitar = (el: Element) => {
    for (const no of Array.from(el.childNodes)) {
      if (no.nodeType === 3) texto += no.nodeValue ?? "";
      else if (no.nodeType === 1) {
        const f = no as Element;
        const n = nome(f);
        if (n === "text:page-number" || n === "text:page-count" || n === "text:date" || n === "text:time") continue;
        visitar(f);
        if (n === "text:p") texto += " ";
      }
    }
  };
  visitar(raiz);
  return texto.replace(/\s+/g, " ").trim();
}
