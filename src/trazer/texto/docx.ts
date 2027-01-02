// A peça do .docx da porta de entrada (16b): o Word aberto como trabalho novo.
//
// O .docx é um pacote .zip de arquivos XML. O Apud o abre com a `fflate` (a mesma que monta o .zip do
// Markdown) e lê o XML com o leitor do próprio navegador (`DOMParser`), sem biblioteca nova: a candidata
// do plano, a mammoth.js (BSD-2), lê a estrutura mas não guarda os campos do Word, e é neles que o plugin
// do Zotero e o do Mendeley põem os dados das obras (registro da 16b).
//
// O que vem (a estrutura; a aparência é do modelo):
// - os títulos pelos estilos: Título 1 a 5 (o Word guarda o nome em inglês, "heading 1", em qualquer
//   idioma), os estilos da pessoa baseados neles e os que têm o "nível de estrutura" do Word;
// - o itálico, o negrito, o sublinhado (menos o de um link), o sobrescrito e o subscrito (direto no texto ou por um estilo de caractere, como o "Forte");
// - as listas numeradas e com marcadores, uma dentro da outra (numbering.xml);
// - as citações longas pelo estilo ("Citação", "Quote", "Citação longa", "Block Text");
// - as notas de rodapé e as de fim, no lugar delas;
// - as tabelas com as junções (gridSpan e vMerge) e as linhas de cabeçalho;
// - as imagens (as do texto viram figuras), com a legenda pelo estilo de legenda ("caption", e os do
//   Apud: "Legenda da ilustração", "Legenda da tabela") e a fonte pelo estilo "Fonte da ilustração" do Apud;
// - as citações do Zotero (o campo ADDIN ZOTERO_ITEM) e do Mendeley (o campo ADDIN CSL_CITATION do
//   Mendeley Desktop e o controle MENDELEY_CITATION_v3 do Mendeley Cite), com os dados das obras;
// - as equações do Word (R27b), na frase e em linha própria, com o número que tinham do lado e os campos que o apontam;
// - os teoremas, as definições e as demonstrações (R27c) de um .docx do programa, pelos marcadores que ele escreve: o tipo, o nome,
//   se tem número e quem o aponta, também num item. O "Teorema 1." de outra pessoa é texto.
//
// O que não vem vai para a conferência: as equações do MathType, os comentários, as caixas de texto (o texto entra como
// parágrafo), as formas, os gráficos, os cabeçalhos e rodapés, a lista de referências que o
// plugin escreveu (o Apud monta a dele), o sumário (idem). O controle de alterações entra com as alterações
// aceitas (o texto que a pessoa vê em "Final"; decisão do Claude, 16b), e a conferência avisa.

import { strFromU8 } from "fflate";
import { contaDoWord, doWord, textoDoWord } from "../../equacoes/do-word";
import { especieDaPalavra } from "../../modelos/enunciados";
import { equacoesDaTabela, numeroDoLado } from "./equacoes";
import { doMarcadorDoCodigo, ESTILO_DO_CODIGO, ESTILO_DO_CODIGO_NO_TEXTO, NOMES_DO_CODIGO } from "../../word/marcadores-do-codigo";
import { ESTILO_DO_NUMERO } from "../../word/estilo-do-numero";
import { doMarcadorDoAlgoritmo, ehMarcadorDoFim, ESTILO_DO_ALGORITMO } from "../../word/marcadores-do-algoritmo";
import { ehPalavraDoFim } from "../../algoritmo/palavras";
import { autoresDasPropriedades, comecoDoTexto, formatoPelosBytes, textoCorrido, type AlgoritmoDeFora, type AvisoDeFora, type BlocoDeFora, type CelulaDeFora, type CodigoDeFora, type DocumentoDeFora, type EnunciadoDeFora, type FormulaDeFora, type ImagemDeFora, type MarcaDeFora, type NotaDeFora, type PedacoDeFora } from "./forma";
import { legendaEFonteDentroDaTabela, marcarONumero, mesmoEndereco, montar, Saida, temConteudo, type ItemDoCorpo, type Papel } from "./corpo-comum";
import { simboloDoWord } from "./simbolos-do-word";
import { comOsPrefixosDoWord } from "./prefixos-do-word";
import { abrirZip, avisoDosGrandes, COM_ENTIDADES, LIMITE_ESCRITO, PARTE_DE_TEXTO } from "./zip-com-limite";
import { avisoDaLista, itensDaCitacao, jsonDaInstrucao, ObrasDoWord, type DadosDaCitacao } from "./citacoes-do-word";

// A legenda e a fonte sem o rótulo moram em corpo-comum.ts, junto com o .odt; seguem à mão para quem as importava daqui.
export { semORotulo, semOComecoDaFonte } from "./corpo-comum";

/** O arquivo não é um .docx que dê para ler (estragado, de outro tipo ou com senha). */
export class DocxQueNaoAbre extends Error {
  name = "DocxQueNaoAbre";
}

/** Lê um .docx e entrega a forma comum; `titulo` é o do estilo "Título" ou o das propriedades do arquivo, e `autores`, o autor das propriedades. */
export function lerDocx(bytes: Uint8Array): { documento: DocumentoDeFora; titulo?: string; autores?: string[] } {
  let zip;
  try {
    zip = abrirZip(bytes);
  } catch {
    throw new DocxQueNaoAbre("não é um documento do Word (.docx): o arquivo está estragado, tem senha ou é de outro tipo");
  }
  // O pacote que se expande demais (A-D19): recusado antes de abrir, no lugar de encher a memória.
  if (zip.estourou || zip.grandes.some((g) => PARTE_DE_TEXTO.test(g))) throw new DocxQueNaoAbre(`é grande demais para abrir (mais de ${LIMITE_ESCRITO} depois de aberto)`);
  const arquivos = zip.arquivos;
  const pacote = new Pacote(arquivos);
  const principal = pacote.principal();
  const documento = principal ? pacote.xml(principal) : null;
  const corpo = documento ? primeiroDescendente(documento.documentElement, "w:body") : null;
  if (!principal || !corpo) throw new DocxQueNaoAbre("não é um documento do Word (.docx): falta o texto dentro do pacote");
  const leitor = new LeitorDoDocx(pacote, principal);
  const blocos = leitor.corpo(corpo);
  leitor.cabecalhosERodapes();
  const titulo = leitor.tituloDoDocumento ?? pacote.tituloDasPropriedades();
  const autores = autoresDasPropriedades(pacote.autorDasPropriedades());
  const obras = leitor.obrasDoWord.obras;
  return { documento: { blocos, avisos: [...leitor.avisos, ...avisoDosGrandes(zip.grandes, "Arquivos grandes demais do documento")], ...(obras.length ? { obras } : {}) }, ...(titulo ? { titulo } : {}), ...(autores.length ? { autores } : {}) };
}

// ---------------------------------------------------------------------------
// O pacote: os arquivos de dentro, as ligações (rels) e o XML

interface Ligacao {
  alvo: string;
  externa: boolean;
  tipo: string;
}

class Pacote {
  private lidos = new Map<string, Document | null>();
  private ligacoes = new Map<string, Map<string, Ligacao>>();

  constructor(private arquivos: Record<string, Uint8Array>) {}

  bytes(nome: string): Uint8Array | null {
    return this.arquivos[nome] ?? null;
  }

  xml(nome: string): Document | null {
    if (this.lidos.has(nome)) return this.lidos.get(nome)!;
    const bytes = this.arquivos[nome];
    let doc: Document | null = null;
    if (bytes) {
      const texto = strFromU8(bytes).replace(/^﻿/, "");
      // O Word não define entidades no XML; quem define quer expandi-las (a "bomba de entidades", A-S5).
      if (COM_ENTIDADES.test(texto)) throw new DocxQueNaoAbre("não é um documento do Word (.docx): o texto define entidades do XML (<!ENTITY>), que o Word não grava");
      const lido = new DOMParser().parseFromString(texto, "application/xml");
      doc = lido.getElementsByTagName("parsererror").length ? null : comOsPrefixosDoWord(lido);
    }
    this.lidos.set(nome, doc);
    return doc;
  }

  /** O documento principal, pelo _rels/.rels do pacote (quase sempre word/document.xml). */
  principal(): string | null {
    for (const l of this.rels("").values()) if (/\/officeDocument$/.test(l.tipo) && !l.externa) return l.alvo;
    return this.arquivos["word/document.xml"] ? "word/document.xml" : null;
  }

  /** As ligações de uma parte (as imagens, os links, as notas), pelo código (r:id). */
  rels(parte: string): Map<string, Ligacao> {
    const ja = this.ligacoes.get(parte);
    if (ja) return ja;
    const pasta = parte.includes("/") ? parte.slice(0, parte.lastIndexOf("/") + 1) : "";
    const nome = parte ? `${pasta}_rels/${parte.slice(pasta.length)}.rels` : "_rels/.rels";
    const mapa = new Map<string, Ligacao>();
    const doc = this.xml(nome);
    if (doc)
      for (const r of Array.from(doc.getElementsByTagName("Relationship"))) {
        const externa = r.getAttribute("TargetMode") === "External";
        const alvo = r.getAttribute("Target") ?? "";
        mapa.set(r.getAttribute("Id") ?? "", { alvo: externa ? alvo : resolver(pasta, alvo), externa, tipo: r.getAttribute("Type") ?? "" });
      }
    this.ligacoes.set(parte, mapa);
    return mapa;
  }

  /** A parte ligada à principal por um tipo ("styles", "numbering", "footnotes"…). */
  parteLigada(principal: string, tipo: string): string | null {
    for (const l of this.rels(principal).values()) if (!l.externa && l.tipo.endsWith(`/${tipo}`)) return l.alvo;
    return null;
  }

  tituloDasPropriedades(): string | undefined {
    const doc = this.xml("docProps/core.xml");
    const titulo = doc?.getElementsByTagName("dc:title")[0]?.textContent?.replace(/\s+/g, " ").trim();
    return titulo || undefined;
  }

  /** O autor que as propriedades do arquivo declaram (o "Autor" do Word), se declararem (R2d-2, M-6). */
  autorDasPropriedades(): string | undefined {
    const doc = this.xml("docProps/core.xml");
    const autor = doc?.getElementsByTagName("dc:creator")[0]?.textContent?.replace(/\s+/g, " ").trim();
    return autor || undefined;
  }
}

/** "media/image1.png" a partir de "word/" → "word/media/image1.png" (e o "../" e o caminho que começa na raiz). */
function resolver(pasta: string, alvo: string): string {
  const partes = (alvo.startsWith("/") ? alvo.slice(1) : pasta + alvo).split("/");
  const saida: string[] = [];
  for (const p of partes) {
    if (p === "..") saida.pop();
    else if (p && p !== ".") saida.push(p);
  }
  return saida.join("/");
}

// ---------------------------------------------------------------------------
// Pequenas ajudas com o XML do Word

const filhos = (el: Element): Element[] => Array.from(el.children);
const filho = (el: Element | null | undefined, nome: string): Element | null => (el ? (filhos(el).find((f) => f.nodeName === nome) ?? null) : null);
const valor = (el: Element | null | undefined, atributo = "w:val"): string | null => el?.getAttribute(atributo) ?? null;
function primeiroDescendente(el: Element, nome: string): Element | null {
  return el.getElementsByTagName(nome)[0] ?? null;
}
/** Uma propriedade de liga e desliga do Word (<w:b/>, <w:b w:val="0"/>): nula quando não está escrita. */
function ligada(el: Element | null): boolean | null {
  if (!el) return null;
  const v = valor(el);
  return v === null || !/^(0|false|off|none)$/i.test(v);
}
/** O sublinhado (<w:u w:val="single"/>), de qualquer tipo de traço; nulo quando não está escrito (ou só diz a cor). */
function sublinhadoDoRPr(rPr: Element | null): boolean | null {
  const v = valor(filho(rPr, "w:u"));
  return v === null ? null : v !== "none";
}
/** O nome do estilo de caractere dos links no Word ("Hyperlink", "FollowedHyperlink") e no LibreOffice. */
const ESTILO_DE_LINK = /hyperlink|internet link|link da internet/i;
/** O texto de dentro de um elemento: só os <w:t> (sem o apagado e sem as instruções dos campos). */
function textoDosT(el: Element): string {
  return Array.from(el.getElementsByTagName("w:t"))
    .map((t) => t.textContent ?? "")
    .join("")
    .replace(/\s+/g, " ")
    .trim();
}

// ---------------------------------------------------------------------------
// Os estilos

interface Estilo {
  id: string;
  tipo: string;
  nome: string;
  base: string | null;
  /** O nível de estrutura (0 a 8; 9 é o corpo do texto). */
  nivelDeEstrutura: number | null;
  numeracao: { numId: string; ilvl: number } | null;
  negrito: boolean | null;
  sublinhado: boolean | null;
  italico: boolean | null;
  posicao: string | null;
  /** O tamanho da letra em pontos (16f: só a pista do título feito à mão com a letra maior). */
  tamanho: number | null;
}

/** O tamanho da letra de um <w:rPr>, em pontos (o Word grava em meios pontos). */
function tamanhoDoRPr(rPr: Element | null): number | null {
  const v = Number(valor(filho(rPr, "w:sz")));
  return v > 0 ? v / 2 : null;
}

/** O que um estilo de parágrafo faz o parágrafo ser. */
interface PapelDoEstilo {
  titulo?: number;
  citacao?: boolean;
  legenda?: boolean;
  notaDaLegenda?: boolean;
  fonte?: boolean;
  tituloDoDocumento?: boolean;
  sumario?: boolean;
  numeracao?: { numId: string; ilvl: number };
}

const TITULO_PELO_NOME = /^(?:heading|título|titulo|titre|überschrift|encabezado|titolo|kop)\s*([1-9])$/i;
const TITULO_DO_DOCUMENTO = /^(?:title|título|titulo|titre|titel)$/i;
const CITACAO_PELO_NOME = /quote|cita[çc][ãa]o|block text|zitat|citaci[óo]n/i;
const LEGENDA_PELO_NOME = /^(?:caption|legenda|beschriftung|légende|leyenda|didascalia)\b/i;
/** A nota que o programa escreve na linha do título da figura ou da tabela (word/estilos.ts; R27o-7). */
const NOTA_DA_LEGENDA_PELO_NOME = /^nota na linha do título$/i;
const FONTE_PELO_NOME = /^fonte\b/i;
const SUMARIO_PELO_NOME = /^(?:toc [1-9]|table of figures|sumário [1-9]|índice de ilustrações)$/i;

class Estilos {
  private porId = new Map<string, Estilo>();
  private papeis = new Map<string, PapelDoEstilo>();
  padrao: string | null = null;
  /** O tamanho da letra dos padrões do documento (o <w:docDefaults>). */
  private tamanhoPadrao: number | null = null;

  constructor(doc: Document | null) {
    if (!doc) return;
    this.tamanhoPadrao = tamanhoDoRPr(filho(primeiroDescendente(doc.documentElement, "w:rPrDefault"), "w:rPr"));
    for (const s of Array.from(doc.getElementsByTagName("w:style"))) {
      const id = s.getAttribute("w:styleId") ?? "";
      const pPr = filho(s, "w:pPr");
      const rPr = filho(s, "w:rPr");
      const numPr = filho(pPr, "w:numPr");
      const numId = valor(filho(numPr, "w:numId"));
      const nivel = valor(filho(pPr, "w:outlineLvl"));
      const tipo = s.getAttribute("w:type") ?? "paragraph";
      this.porId.set(id, {
        id,
        tipo,
        nome: valor(filho(s, "w:name")) ?? id,
        base: valor(filho(s, "w:basedOn")),
        nivelDeEstrutura: nivel === null ? null : Number(nivel),
        numeracao: numId ? { numId, ilvl: Number(valor(filho(numPr, "w:ilvl")) ?? 0) } : null,
        negrito: ligada(filho(rPr, "w:b")),
        italico: ligada(filho(rPr, "w:i")),
        sublinhado: sublinhadoDoRPr(rPr),
        posicao: valor(filho(rPr, "w:vertAlign")),
        tamanho: tamanhoDoRPr(rPr),
      });
      if (tipo === "paragraph" && /^(1|true|on)$/i.test(s.getAttribute("w:default") ?? "")) this.padrao = id;
    }
  }

  /** O estilo e os de que ele parte (até dez, para um arquivo com estilos em círculo não travar). */
  private cadeia(id: string | null): Estilo[] {
    const saida: Estilo[] = [];
    let atual = id ? this.porId.get(id) : undefined;
    while (atual && saida.length < 10 && !saida.includes(atual)) {
      saida.push(atual);
      atual = atual.base ? this.porId.get(atual.base) : undefined;
    }
    return saida;
  }

  papel(id: string | null): PapelDoEstilo {
    const chave = id ?? "";
    const ja = this.papeis.get(chave);
    if (ja) return ja;
    const cadeia = this.cadeia(id);
    const papel: PapelDoEstilo = {};
    for (const e of cadeia) {
      const pelo = TITULO_PELO_NOME.exec(e.nome) ?? /^(?:Heading|Ttulo|Titulo)([1-9])$/.exec(e.id);
      if (pelo) {
        papel.titulo = Number(pelo[1]);
        break;
      }
      if (e.nivelDeEstrutura !== null) {
        if (e.nivelDeEstrutura < 9) papel.titulo = e.nivelDeEstrutura + 1;
        break;
      }
    }
    const nomes = cadeia.map((e) => e.nome);
    if (nomes.some((n) => TITULO_DO_DOCUMENTO.test(n))) papel.tituloDoDocumento = true;
    if (nomes.some((n) => CITACAO_PELO_NOME.test(n))) papel.citacao = true;
    if (nomes.some((n) => LEGENDA_PELO_NOME.test(n))) papel.legenda = true;
    if (nomes.some((n) => NOTA_DA_LEGENDA_PELO_NOME.test(n))) papel.notaDaLegenda = true;
    if (nomes.some((n) => FONTE_PELO_NOME.test(n))) papel.fonte = true;
    if (nomes.some((n) => SUMARIO_PELO_NOME.test(n))) papel.sumario = true;
    const numerado = cadeia.find((e) => e.numeracao);
    if (numerado?.numeracao) papel.numeracao = numerado.numeracao;
    this.papeis.set(chave, papel);
    return papel;
  }

  /** O tamanho da letra de um estilo (o primeiro da cadeia que diz) ou, de parágrafo, o dos padrões do documento. */
  tamanho(id: string | null, tipo: "paragraph" | "character"): number | null {
    for (const e of this.cadeia(id)) if (e.tipo === tipo && e.tamanho) return e.tamanho;
    return tipo === "paragraph" ? this.tamanhoPadrao : null;
  }

  /** É um dos estilos do código do programa (word/codigo.ts), o do bloco ou o da frase? */
  doCodigo(id: string | null): boolean {
    return !!id && (id === ESTILO_DO_CODIGO || id === ESTILO_DO_CODIGO_NO_TEXTO || NOMES_DO_CODIGO.has(this.porId.get(id)?.nome ?? ""));
  }

  /** O estilo põe o parágrafo inteiro em itálico? */
  emItalico(id: string | null): boolean {
    return this.cadeia(id).find((e) => e.italico !== null)?.italico ?? false;
  }

  /** As marcas que um estilo de caractere põe (o "Forte" é negrito; a "Ênfase", itálico). */
  marcasDoCaractere(id: string | null): { negrito: boolean | null; italico: boolean | null; sublinhado: boolean | null; posicao: string | null } {
    const saida = { negrito: null as boolean | null, italico: null as boolean | null, sublinhado: null as boolean | null, posicao: null as string | null };
    for (const e of this.cadeia(id)) {
      if (e.tipo !== "character") continue;
      saida.negrito ??= e.negrito;
      saida.italico ??= e.italico;
      // O estilo "Hyperlink" sublinha o link, e não a pessoa (R15a).
      if (!ESTILO_DE_LINK.test(e.nome)) saida.sublinhado ??= e.sublinhado;
      saida.posicao ??= e.posicao;
    }
    return saida;
  }
}

// ---------------------------------------------------------------------------
// A numeração das listas

class Numeracao {
  private abstratas = new Map<string, Map<number, string>>();
  private numeros = new Map<string, { abstrata: string; trocas: Map<number, string> }>();

  constructor(doc: Document | null) {
    if (!doc) return;
    for (const a of Array.from(doc.getElementsByTagName("w:abstractNum"))) {
      const niveis = new Map<number, string>();
      for (const l of filhos(a).filter((f) => f.nodeName === "w:lvl")) niveis.set(Number(l.getAttribute("w:ilvl") ?? 0), valor(filho(l, "w:numFmt")) ?? "decimal");
      this.abstratas.set(a.getAttribute("w:abstractNumId") ?? "", niveis);
    }
    for (const n of Array.from(doc.getElementsByTagName("w:num"))) {
      const trocas = new Map<number, string>();
      for (const o of filhos(n).filter((f) => f.nodeName === "w:lvlOverride")) {
        const fmt = valor(filho(filho(o, "w:lvl"), "w:numFmt"));
        if (fmt) trocas.set(Number(o.getAttribute("w:ilvl") ?? 0), fmt);
      }
      this.numeros.set(n.getAttribute("w:numId") ?? "", { abstrata: valor(filho(n, "w:abstractNumId")) ?? "", trocas });
    }
  }

  /** O formato do número de um nível ("bullet", "decimal", "lowerLetter"…); nulo quando não é lista. */
  formato(numId: string, ilvl: number): string | null {
    if (numId === "0") return null;
    const n = this.numeros.get(numId);
    if (!n) return null;
    const fmt = n.trocas.get(ilvl) ?? this.abstratas.get(n.abstrata)?.get(ilvl) ?? this.abstratas.get(n.abstrata)?.get(0) ?? null;
    return fmt === "none" ? null : fmt;
  }
}

// ---------------------------------------------------------------------------
// Os campos do Word (o que o Zotero, o Mendeley, o sumário e os links usam)

type TipoDeCampo = "citacao" | "suprimir" | "link" | "referencia" | "numero" | "comum";

interface Campo {
  instrucao: string;
  fase: "instrucao" | "resultado";
  tipo?: TipoDeCampo;
  /** O texto que o campo mostra (para a citação, que fica no lugar quando a obra não se lê). */
  resultado: string;
  /** Onde o resultado começou (para o link saber o texto dele). */
  saida?: Saida;
  inicio?: number;
}

/** O que a instrução de um campo é. */
function tipoDoCampo(instrucao: string): { tipo: TipoDeCampo; aviso?: AvisoDeFora; citacao?: DadosDaCitacao | null; endereco?: string; marcador?: string; listaDoPlugin?: true } {
  const i = instrucao.trim();
  const zotero = /^ADDIN\s+ZOTERO_ITEM\b/i.test(i);
  const mendeley = !zotero && /^ADDIN\s+CSL_CITATION\b/i.test(i);
  if (zotero || mendeley) {
    const programa = zotero ? "Zotero" : "Mendeley";
    return { tipo: "citacao", citacao: jsonDaInstrucao(i, programa) };
  }
  // A lista do plugin não entra: no lugar dela entra a lista de referências do Apud, montada pelas citações.
  if (/^ADDIN\s+ZOTERO_BIBL\b/i.test(i)) return { tipo: "suprimir", aviso: avisoDaLista("Zotero"), listaDoPlugin: true };
  if (/^ADDIN\s+(?:Mendeley\s+Bibliography|CSL_BIBLIOGRAPHY)\b/i.test(i)) return { tipo: "suprimir", aviso: avisoDaLista("Mendeley"), listaDoPlugin: true };
  // As citações do EndNote ficam como texto (o campo não traz os dados da obra): a lista dele também, para não se perder.
  if (/^ADDIN\s+EN\.REFLIST\b/i.test(i)) return { tipo: "comum", aviso: { grupo: "simples", rotulo: "Lista de referências do EndNote (ficou como texto)" } };
  if (/^ADDIN\s+EN\.CITE\b/i.test(i)) return { tipo: "comum", aviso: { grupo: "simples", rotulo: "Citação do EndNote (ficou como texto)" } };
  if (/^TOC\b/i.test(i)) return { tipo: "suprimir", aviso: AVISO_DO_SUMARIO };
  if (/^INDEX\b/i.test(i)) return { tipo: "suprimir", aviso: { grupo: "naoVeio", rotulo: "Índice remissivo (o programa monta o dele)" } };
  // O link para fora (o \l é um link para um lugar do próprio documento).
  const link = /^HYPERLINK\s+(\\l\s+)?"([^"]*)"/i.exec(i);
  if (link && !link[1]) return { tipo: "link", endereco: link[2] };
  const marcador = /^REF\s+"?([^\s"\\]+)/i.exec(i)?.[1];
  if (marcador) return { tipo: "referencia", marcador };
  return { tipo: /^SEQ\b/i.test(i) ? "numero" : "comum" };
}

const AVISO_DO_SUMARIO: AvisoDeFora = { grupo: "naoVeio", rotulo: "Sumário ou lista de ilustrações (o programa monta os dele)" };
const ROTULO_DO_LINK = "Endereço de um link (o texto entrou, o endereço não)";

/** O controle do Mendeley Cite: a etiqueta guarda o JSON da citação em base64, depois de "MENDELEY_CITATION_v3_". */
function jsonDoMendeleyCite(etiqueta: string): DadosDaCitacao | null {
  const b64 = etiqueta.replace(/^MENDELEY_CITATION_v3_/, "");
  try {
    const bin = atob(b64);
    const json = JSON.parse(new TextDecoder().decode(Uint8Array.from(bin, (c) => c.charCodeAt(0))));
    return json && typeof json === "object" ? { programa: "Mendeley", json } : null;
  } catch {
    return null;
  }
}

// ---------------------------------------------------------------------------
// A leitura

interface MarcasDoRun {
  negrito: boolean;
  italico: boolean;
  /** O itálico como está escrito no pedaço ou no estilo de caractere; nulo quando nenhum dos dois diz. */
  italicoEscrito: boolean | null;
  sublinhado: boolean;
  posicao: "sobrescrito" | "subscrito" | null;
  tamanho: number | null;
  /** O estilo de letra do código na frase (R27d-1). */
  codigo: boolean;
}

/** Os marcadores que o programa põe em cada enunciado (word/enunciados.ts): em volta dele, do rótulo, do nome, do número e do sinal do fim. */
const MARCADOR_DO_ENUNCIADO = /^_apud_enunciado_\d+(?:_(rotulo|nome|numero|fim))?$/;
const MARCADOR_DO_ITEM = /^_apud_item_\d+$/;
/** A linha de um código ou de um algoritmo. */
const MARCADOR_DA_LINHA = /^_apud_linha_\d+_\d+$/;
/** O número de um enunciado, o item de uma lista e a linha de um código: um campo que os mostra é uma referência cruzada. */
const APONTADO_DO_APUD = /^_apud_(?:enunciado_\d+_numero|item_\d+|linha_\d+_\d+)$/;

/** O enunciado que está sendo lido (R27c). */
interface EnunciadoAberto {
  /** O rótulo dele foi achado: sem isso, o que há dentro do marcador é texto comum. */
  lido: boolean;
  /** O texto dele sai em itálico, pelo estilo. */
  italico: boolean;
}

/** O rótulo que está sendo lido: onde ele começa na saída do parágrafo, e o que já se sabe dele. */
interface RotuloAberto {
  de: number;
  palavra?: string;
  numero?: string;
  nomeDe?: number;
  nome: PedacoDeFora[];
  /** Onde acaba o último pedaço conhecido (o número ou o nome). */
  ate: number;
}

class LeitorDoDocx {
  avisos: AvisoDeFora[] = [];
  /** As obras das citações do Zotero e do Mendeley, cada uma uma vez. */
  readonly obrasDoWord = new ObrasDoWord((a) => this.avisar(a));
  tituloDoDocumento?: string;
  private estilos: Estilos;
  private numeracao: Numeracao;
  private notas: Document | null;
  private notasDeFim: Document | null;
  private partesDasNotas: { rodape: string | null; fim: string | null };
  private comentarios = new Map<string, string>();
  private campos: Campo[] = [];
  /** A parte que está sendo lida (as imagens e os links são do rels dela). */
  private parte: string;
  private naCelula = 0;
  private naNota = false;
  /** A lista de referências de um plugin começou no parágrafo que está sendo lido: a do Apud entra depois dele. */
  private listaAqui = false;
  /** A lista do Apud já entrou (o arquivo do Mendeley pode ter duas, a do campo e a do controle). */
  private listaPosta = false;
  /** Os avisos do parágrafo que está sendo lido: ganham o "perto" dele no fim. */
  private doParagrafo: AvisoDeFora[] = [];
  private avisados = new Set<string>();
  /** O tamanho da letra do estilo do parágrafo que está sendo lido (16f). */
  private tamanhoDoParagrafo: number | null = null;
  // R27c: os marcadores abertos, pelo código deles no arquivo, e o que eles abriram.
  private marcadores = new Map<string, string>();
  private enunciado: EnunciadoAberto | null = null;
  private rotulo: RotuloAberto | null = null;
  /** O que o parágrafo de agora tem: o rótulo lido nele, o item que alguém aponta e se o itálico dele é o do programa. */
  private doRotulo: { bloco: EnunciadoDeFora; dono: EnunciadoAberto } | null = null;
  private itemApontado: string | undefined;
  private italicoDoParagrafo: "do estilo" | "dos pedaços" | null = null;

  constructor(
    private pacote: Pacote,
    private principal: string,
  ) {
    this.parte = principal;
    const parte = (tipo: string) => pacote.parteLigada(principal, tipo);
    this.estilos = new Estilos(pacote.xml(parte("styles") ?? "word/styles.xml"));
    this.numeracao = new Numeracao(pacote.xml(parte("numbering") ?? "word/numbering.xml"));
    this.partesDasNotas = { rodape: parte("footnotes"), fim: parte("endnotes") };
    this.notas = this.partesDasNotas.rodape ? pacote.xml(this.partesDasNotas.rodape) : null;
    this.notasDeFim = this.partesDasNotas.fim ? pacote.xml(this.partesDasNotas.fim) : null;
    const comentarios = parte("comments");
    const doc = comentarios ? pacote.xml(comentarios) : null;
    if (doc) for (const c of Array.from(doc.getElementsByTagName("w:comment"))) this.comentarios.set(c.getAttribute("w:id") ?? "", textoDosT(c));
  }

  private avisar(a: AvisoDeFora) {
    this.avisos.push(a);
    if (!a.perto) this.doParagrafo.push(a);
  }

  /** Um aviso que só aparece uma vez (o sumário, a lista de referências). */
  private avisarUmaVez(a: AvisoDeFora) {
    if (this.avisados.has(a.rotulo)) return;
    this.avisados.add(a.rotulo);
    this.avisos.push(a);
  }

  // -------------------------------------------------------------------------
  // O corpo

  corpo(corpo: Element): BlocoDeFora[] {
    this.tirarOsSinaisDoFim(corpo);
    const itens: ItemDoCorpo[] = [];
    this.blocosDe(corpo, itens);
    return this.montar(itens);
  }

  /** O sinal do fim da demonstração é do programa, e não do texto: ele sai antes de ler, também da tabela da equação. */
  private tirarOsSinaisDoFim(corpo: Element) {
    for (const comeco of Array.from(corpo.getElementsByTagName("w:bookmarkStart"))) {
      if (MARCADOR_DO_ENUNCIADO.exec(comeco.getAttribute("w:name") ?? "")?.[1] !== "fim") continue;
      const dele: Element[] = [];
      let fim = comeco.nextElementSibling;
      while (fim && !(fim.nodeName === "w:bookmarkEnd" && fim.getAttribute("w:id") === comeco.getAttribute("w:id"))) {
        dele.push(fim);
        fim = fim.nextElementSibling;
      }
      if (fim) dele.forEach((e) => e.remove());
    }
  }

  private blocosDe(el: Element, itens: ItemDoCorpo[]) {
    /** Os parágrafos que já entraram num código (R27d-1). */
    const doCodigo = new Set<Element>();
    for (const f of filhos(el)) {
      const antes = itens.length;
      if (doCodigo.has(f)) continue;
      switch (f.nodeName) {
        case "w:p": {
          const linhas = this.linhasDoCodigo(f);
          if (linhas) {
            const dono = this.enunciado;
            itens.push({ tipo: "codigo", bloco: this.codigoDosParagrafos(linhas) });
            for (const p of linhas) {
              doCodigo.add(p);
              for (const m of Array.from(p.children)) if (/^w:bookmark/.test(m.nodeName)) this.marcador(m);
            }
            if (dono?.lido) itens[antes].dono = dono;
            break;
          }
          this.paragrafo(f, itens);
          if (this.listaAqui) this.porALista(itens);
          break;
        }
        case "w:tbl": {
          const dono = this.enunciado;
          if (this.naCelula || this.naNota) this.tabelaComoTexto(f, itens);
          else itens.push(...this.tabela(f));
          for (const fim of Array.from(f.getElementsByTagName("w:bookmarkEnd"))) this.marcador(fim);
          if (dono?.lido) for (const i of itens.slice(antes)) i.dono = dono;
          break;
        }
        case "w:bookmarkStart":
        case "w:bookmarkEnd":
          this.marcador(f);
          break;
        case "w:sdt":
          if (this.controleDaLista(f)) {
            this.porALista(itens);
            break;
          }
          this.blocosDe(filho(f, "w:sdtContent") ?? f, itens);
          break;
        case "w:customXml":
        case "w:ins":
        case "w:moveTo":
          this.blocosDe(f, itens);
          break;
        case "w:altChunk":
          this.avisar({ grupo: "naoVeio", rotulo: "Conteúdo de outro arquivo dentro do Word (abra-o e copie o texto)" });
          break;
      }
    }
  }

  // -------------------------------------------------------------------------
  // O código de programação (R27d-1)

  private ehDoCodigo(p: Element | null | undefined): p is Element {
    return p?.nodeName === "w:p" && this.estilos.doCodigo(valor(filho(filho(p, "w:pPr"), "w:pStyle")));
  }

  /** Os parágrafos do código que começa neste: vão até o último seguido com o estilo dele, ou até o começo de outro código. */
  private linhasDoCodigo(p: Element): Element[] | null {
    if (this.naCelula || this.naNota || !this.ehDoCodigo(p)) return null;
    const linhas = [p];
    // Um marcador que acaba entre dois parágrafos (o Word os põe ali sozinho, como o `_GoBack`) não parte o código.
    const depoisDosMarcadores = (e: Element | null): Element | null => {
      while (e && /^w:(?:bookmark(?:Start|End)|proofErr)$/.test(e.nodeName)) e = e.nextElementSibling;
      return e;
    };
    for (let q = depoisDosMarcadores(p.nextElementSibling); this.ehDoCodigo(q) && !marcadoresDe(q).some(doMarcadorDoCodigo); q = depoisDosMarcadores(q.nextElementSibling)) linhas.push(q);
    return linhas;
  }

  private codigoDosParagrafos(linhas: readonly Element[]): CodigoDeFora {
    const doMarcador = marcadoresDe(linhas[0]).map(doMarcadorDoCodigo).find(Boolean);
    return { tipo: "codigo", codigo: linhas.map(linhaDoCodigo).join("\n"), ...doMarcador };
  }

  /** A tabela com os números das linhas numa coluna e o código na outra. */
  private codigoDaTabela(tbl: Element): CodigoDeFora | null {
    const linhas = linhasDa(tbl)
      .filter((tr) => !filho(filho(tr, "w:trPr"), "w:del"))
      .map((tr) => celulasDa(tr).map((tc) => filhos(tc).filter((f) => f.nodeName !== "w:tcPr")));
    if (!linhas.length || !linhas.every((l) => l.length === 2 && l.every((c) => c.length > 0 && c.every((p) => this.ehDoCodigo(p))))) return null;
    const codigo: string[] = [];
    const marcadores: CodigoDeFora["marcadores"] = [];
    for (const [numero, dela] of linhas) {
      for (const marcador of numero.flatMap(marcadoresDe)) if (MARCADOR_DA_LINHA.test(marcador)) marcadores.push({ linha: codigo.length, marcador });
      codigo.push(...dela.map(linhaDoCodigo));
    }
    const doMarcador = marcadoresDe(tbl).map(doMarcadorDoCodigo).find(Boolean);
    return { tipo: "codigo", codigo: codigo.join("\n"), ...doMarcador, numerarLinhas: true, ...(marcadores.length ? { marcadores } : {}) };
  }

  /**
   * O algoritmo do programa (R27d-2; word/algoritmo.ts): em cada linha, a célula do número, uma por nível e a do texto. O nível é quantas
   * células há antes do texto. O "fim" que o programa escreveu não é da pessoa; se ela o mudou no Word, é.
   */
  private algoritmoDaTabela(tbl: Element): AlgoritmoDeFora | null {
    const trs = linhasDa(tbl).filter((tr) => !filho(filho(tr, "w:trPr"), "w:del"));
    const doMarcador = marcadoresDe(tbl).map(doMarcadorDoAlgoritmo).find(Boolean);
    const doEstilo = (tc: Element) => filhos(tc).every((p) => p.nodeName !== "w:p" || valor(filho(filho(p, "w:pPr"), "w:pStyle")) === ESTILO_DO_ALGORITMO);
    // Sem a primeira linha, que tem o marcador, quem diz é o estilo de todas.
    if (!trs.length || !(doMarcador || trs.every((tr) => celulasDa(tr).every(doEstilo)))) return null;
    const numerado = !doMarcador?.semNumeros && (!!doMarcador || tbl.getElementsByTagName("w:numPr").length > 0);
    const linhas: AlgoritmoDeFora["linhas"] = [];
    this.naCelula++;
    const { doParagrafo } = this;
    try {
      for (const tr of trs) {
        const celulas = celulasDa(tr);
        const texto = celulas[celulas.length - 1];
        if (!texto) continue;
        const nivel = Math.max(0, celulas.length - 1 - (numerado ? 1 : 0));
        const marcadores = marcadoresDe(tr);
        const { conteudo } = this.celula(texto);
        if (marcadores.some(ehMarcadorDoFim) && ehPalavraDoFim(conteudo.map(textoCorrido).join(" "))) continue;
        const marcador = marcadores.find((m) => MARCADOR_DA_LINHA.test(m));
        // Um Enter dentro da célula, no Word, é uma linha a mais.
        (conteudo.length ? conteudo : [[]]).forEach((c, k) => linhas.push({ nivel, conteudo: c, ...(marcador && k === 0 ? { marcador } : {}) }));
      }
    } finally {
      this.naCelula--;
      this.doParagrafo = doParagrafo;
    }
    return { tipo: "algoritmo", linhas, ...(numerado ? {} : { semNumeros: true as const }) };
  }

  /** O controle do Mendeley Cite com a lista de referências: não entra (a do Apud entra no lugar), e a conferência avisa. */
  private controleDaLista(sdt: Element): boolean {
    const etiqueta = valor(filho(filho(sdt, "w:sdtPr"), "w:tag")) ?? "";
    if (!/^MENDELEY_BIBLIOGRAPHY/.test(etiqueta)) return false;
    this.avisarUmaVez(avisoDaLista("Mendeley"));
    return true;
  }

  /** A lista de referências do Apud, no lugar da do plugin: uma só, e só no corpo do texto. */
  private porALista(itens: ItemDoCorpo[]) {
    this.listaAqui = false;
    if (this.listaPosta || this.naCelula || this.naNota) return;
    this.listaPosta = true;
    itens.push({ tipo: "listaDeReferencias" });
  }

  private paragrafo(p: Element, itens: ItemDoCorpo[]) {
    const pPr = filho(p, "w:pPr");
    const idDoEstilo = valor(filho(pPr, "w:pStyle")) ?? this.estilos.padrao;
    const papelDoEstilo = this.estilos.papel(idDoEstilo);
    const s = new Saida();
    this.doParagrafo = [];
    const tamanhoDeFora = this.tamanhoDoParagrafo;
    this.tamanhoDoParagrafo = this.estilos.tamanho(idDoEstilo, "paragraph");
    const antesDele = this.soEquacao;
    this.soEquacao = soComEquacao(p);
    const deFora = { doRotulo: this.doRotulo, itemApontado: this.itemApontado, italicoDoParagrafo: this.italicoDoParagrafo };
    this.doRotulo = null;
    this.itemApontado = undefined;
    this.italicoDoParagrafo = this.estilos.emItalico(idDoEstilo) ? "do estilo" : filho(pPr, "w:numPr") || idDoEstilo === ESTILO_DA_LISTA || papelDoEstilo.citacao ? "dos pedaços" : null;
    let dono: EnunciadoAberto | null | undefined;
    for (const f of filhos(p)) {
      // O Word às vezes leva o fim de um marcador para o começo do parágrafo seguinte: vale o enunciado do primeiro texto.
      if (f.nodeName !== "w:pPr" && !/^w:bookmark/.test(f.nodeName)) dono ??= this.enunciado;
      this.emLinha(f, s);
    }
    this.soEquacao = antesDele;
    const { doRotulo, itemApontado } = this.lidoNoParagrafo();
    Object.assign(this, deFora);
    dono = doRotulo?.dono ?? dono;
    const primeiro = itens.length;
    this.tamanhoDoParagrafo = tamanhoDeFora;
    const pedacos = s.pedacos();
    const formulas = pedacos.filter((x) => x.tipo === "formula");
    if (formulas.length === 1 && !formulas[0].marcadores) formulas[0].marcadores = marcadoresDe(p);
    const perto = comecoDoTexto(textoCorrido(pedacos));
    for (const a of this.doParagrafo) if (perto) a.perto = perto;
    this.doParagrafo = [];

    // O sumário escrito sem o campo (o campo já não entra): o Apud monta o dele.
    if (papelDoEstilo.sumario) {
      if (textoCorrido(pedacos)) this.avisarUmaVez(AVISO_DO_SUMARIO);
      return;
    }

    // O nível de estrutura escrito no próprio parágrafo vale por cima do estilo.
    const nivelDireto = valor(filho(pPr, "w:outlineLvl"));
    const nivel = nivelDireto !== null ? (Number(nivelDireto) < 9 ? Number(nivelDireto) + 1 : undefined) : papelDoEstilo.titulo;
    const numPr = filho(pPr, "w:numPr");
    const numeracao = numPr ? { numId: valor(filho(numPr, "w:numId")) ?? "0", ilvl: Number(valor(filho(numPr, "w:ilvl")) ?? papelDoEstilo.numeracao?.ilvl ?? 0) } : papelDoEstilo.numeracao;
    const formato = numeracao ? this.numeracao.formato(numeracao.numId, numeracao.ilvl) : null;
    let papel: Papel = "comum";
    if (nivel) papel = "titulo";
    else if (papelDoEstilo.tituloDoDocumento) papel = "tituloDoDocumento";
    else if (papelDoEstilo.legenda) papel = "legenda";
    else if (papelDoEstilo.notaDaLegenda) papel = "notaDaLegenda";
    else if (papelDoEstilo.fonte) papel = "fonte";
    else if (papelDoEstilo.citacao) papel = "citacao";
    const lista = papel === "comum" && formato && numeracao ? { numerada: formato !== "bullet", nivel: numeracao.ilvl, ...(itemApontado ? { marcador: itemApontado } : {}) } : undefined;

    if (doRotulo) itens.push({ tipo: "enunciado", bloco: doRotulo.bloco });
    // As figuras e as caixas de texto partem o parágrafo: o texto de antes, a figura, o texto de depois.
    let atual: PedacoDeFora[] = [];
    const fechar = () => {
      itens.push({ tipo: "paragrafo", papel, ...(papel === "titulo" ? { nivel } : {}), ...(lista ? { lista } : {}), pedacos: atual });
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
    if (dono?.lido) for (const i of itens.slice(primeiro)) i.dono = dono;
  }

  // -------------------------------------------------------------------------
  // Os enunciados (R27c)

  /** O que o parágrafo que acabou de ser lido tinha (numa função, porque o TypeScript não vê que a leitura mudou os campos). */
  private lidoNoParagrafo() {
    return { doRotulo: this.doRotulo, itemApontado: this.itemApontado };
  }

  /** O começo ou o fim de um marcador. `s` falta quando ele está entre dois parágrafos. */
  private marcador(el: Element, s?: Saida) {
    if (this.naNota) return;
    const codigo = el.getAttribute("w:id") ?? "";
    if (el.nodeName === "w:bookmarkEnd") {
      const nome = this.marcadores.get(codigo);
      if (nome === undefined) return;
      this.marcadores.delete(codigo);
      this.fimDoMarcador(MARCADOR_DO_ENUNCIADO.exec(nome)?.[1], s);
      return;
    }
    const nome = el.getAttribute("w:name") ?? "";
    if (MARCADOR_DO_ITEM.test(nome)) this.itemApontado = nome;
    const m = MARCADOR_DO_ENUNCIADO.exec(nome);
    if (!m || this.naCelula) return;
    this.marcadores.set(codigo, nome);
    const r = this.rotulo;
    if (!m[1]) this.enunciado = { lido: false, italico: false };
    else if (!s) return;
    else if (m[1] === "rotulo") this.rotulo = { de: s.partes.length, nome: [], ate: s.partes.length };
    else if (r) {
      r.palavra ??= textoCorrido(s.pedacos(r.de)).replace(/\s*\($/, "");
      if (m[1] === "numero") r.numero = nome;
      else r.nomeDe = s.partes.length;
    }
  }

  private fimDoMarcador(parte: string | undefined, s?: Saida) {
    if (!parte) {
      this.enunciado = null;
      return;
    }
    const r = this.rotulo;
    if (!r || !s) return;
    if (parte === "numero") r.ate = s.partes.length;
    else if (parte === "nome" && r.nomeDe !== undefined) {
      r.nome = s.pedacos(r.nomeDe);
      r.nomeDe = undefined;
      r.ate = s.partes.length;
    } else if (parte === "rotulo") {
      this.rotulo = null;
      const palavra = r.palavra ?? textoCorrido(s.pedacos(r.de)).replace(/\s*[.—]$/, "");
      // O que a pessoa escreveu no Word no fim do rótulo é texto dela.
      const resto = r.palavra === undefined ? [] : s.pedacos(r.ate);
      s.partes.length = r.de;
      if (/[\p{L}\d]/u.test(textoCorrido(resto))) s.partes.push(...resto);
      if (!palavra || !this.enunciado) return;
      const especie = especieDaPalavra(palavra) ?? "outro";
      this.enunciado.lido = true;
      this.enunciado.italico = this.italicoDoParagrafo === "do estilo";
      this.doRotulo = { dono: this.enunciado, bloco: { tipo: "enunciado", especie, ...(especie === "outro" ? { outro: palavra } : {}), comNumero: !!r.numero, nome: r.nome, palavra, marcador: r.numero ?? "" } };
    }
  }

  /**
   * O itálico deste ponto é o que o programa pôs no texto do enunciado? Nele, o que a pessoa pôs em itálico sai reto, e os números e
   * os parênteses também (word/enunciados.ts, `pedacosEmItalico`). O nome da demonstração segue a mesma regra.
   */
  private get italicoDoPrograma(): boolean {
    if (this.naCelula || this.naNota) return false;
    if (this.rotulo) return this.rotulo.nomeDe !== undefined && especieDaPalavra(this.rotulo.palavra ?? "") === "demonstracao";
    return !!this.enunciado?.lido && this.enunciado.italico && this.italicoDoParagrafo !== null;
  }

  // -------------------------------------------------------------------------
  // O texto de dentro do parágrafo

  /** Um elemento de dentro do parágrafo. */
  private emLinha(el: Element, s: Saida) {
    switch (el.nodeName) {
      case "w:r":
        return this.run(el, s);
      case "w:bookmarkStart":
      case "w:bookmarkEnd":
        return this.marcador(el, s);
      case "w:hyperlink":
        return this.link(el, s);
      case "w:fldSimple":
        return this.campoSimples(el, s);
      case "w:sdt":
        return this.controleEmLinha(el, s);
      case "w:ins":
      case "w:moveTo": {
        const antes = s.partes.length;
        for (const f of filhos(el)) this.emLinha(f, s);
        if (el.nodeName === "w:ins") {
          const inserido = textoCorrido(s.partes.slice(antes).filter((p): p is PedacoDeFora => p.tipo !== "figura" && p.tipo !== "itens"));
          if (inserido) this.avisar({ grupo: "simples", rotulo: "Texto inserido com o controle de alterações (entrou aceito)", detalhe: inserido });
        }
        return;
      }
      case "w:del": {
        const apagado = Array.from(el.getElementsByTagName("w:delText"))
          .map((t) => t.textContent ?? "")
          .join("")
          .replace(/\s+/g, " ")
          .trim();
        if (apagado) this.avisar({ grupo: "naoVeio", rotulo: "Texto apagado com o controle de alterações", detalhe: apagado });
        return;
      }
      case "w:smartTag":
      case "w:customXml":
      case "w:dir":
      case "w:bdo":
        for (const f of filhos(el)) this.emLinha(f, s);
        return;
      case "m:oMathPara":
      case "m:oMath":
        return this.equacao(el, s);
      case "mc:AlternateContent":
        return this.alternativa(el, (f) => this.emLinha(f, s));
    }
  }

  /** O parágrafo de agora só tem uma equação (e talvez o número dela). */
  private soEquacao = false;
  private apontadas: ReadonlySet<string> | null = null;

  /** A equação do Word (R27b). A que não dá para ler vai para a conferência, com o texto dela. */
  private equacao(el: Element, s: Saida) {
    const onde = this.gate();
    if (onde === "nada") return;
    const propria = el.nodeName === "m:oMathPara";
    const lida = onde === "texto" ? doWord(propria ? filhos(el).filter((f) => f.nodeName === "m:oMath") : [el], { propria: propria || this.soEquacao }) : null;
    if (lida) {
      s.push({ tipo: "formula", ...lida, ...(propria ? { propria } : {}) });
      return;
    }
    const detalhe = textoDoWord(el);
    // A fórmula do Apud que não desenha nada (`{}`) sai com um espaço de largura zero: ela volta como era.
    if (onde === "texto" && !detalhe && el.textContent?.trim() === "\u200b") {
      s.push({ tipo: "formula", codigo: "{}", ...(propria ? { propria } : {}) });
      return;
    }
    if (detalhe || propria) this.avisar({ grupo: "naoVeio", rotulo: "Equação", ...(detalhe ? { detalhe } : {}) });
  }

  /** O marcador é o de uma equação? (Os das figuras, das tabelas e dos títulos ficam como texto, como sempre.) */
  private ehDeEquacao(marcador: string): boolean {
    this.apontadas ??= new Set(
      Array.from(this.pacote.xml(this.principal)?.getElementsByTagName("w:bookmarkStart") ?? []).flatMap((b) => {
        let lugar = b.parentElement;
        while (lugar && lugar.nodeName !== "w:p" && lugar.nodeName !== "w:tr") lugar = lugar.parentElement;
        // O número pode estar noutra célula da mesma linha.
        for (let l = lugar; l; l = l.parentElement) if (l.nodeName === "w:tr") lugar = l;
        return lugar?.getElementsByTagName("m:oMath").length ? [b.getAttribute("w:name") ?? ""] : [];
      }),
    );
    // Na equação do programa, o número pode estar na linha de baixo (word/equacoes.ts).
    return this.apontadas.has(marcador) || /^_apud_equacao_\d/.test(marcador);
  }

  private marcas(rPr: Element | null): MarcasDoRun {
    const doEstilo = this.estilos.marcasDoCaractere(valor(filho(rPr, "w:rStyle")));
    const negrito = ligada(filho(rPr, "w:b")) ?? doEstilo.negrito ?? false;
    const italicoEscrito = ligada(filho(rPr, "w:i")) ?? doEstilo.italico;
    const sublinhado = !this.noLink && (sublinhadoDoRPr(rPr) ?? doEstilo.sublinhado ?? false);
    const pos = valor(filho(rPr, "w:vertAlign")) ?? doEstilo.posicao;
    const tamanho = tamanhoDoRPr(rPr) ?? this.estilos.tamanho(valor(filho(rPr, "w:rStyle")), "character") ?? this.tamanhoDoParagrafo;
    return { codigo: this.estilos.doCodigo(valor(filho(rPr, "w:rStyle"))), negrito, italico: italicoEscrito ?? false, italicoEscrito, sublinhado, posicao: pos === "superscript" ? "sobrescrito" : pos === "subscript" ? "subscrito" : null, tamanho };
  }

  private run(r: Element, s: Saida) {
    const marcas = this.marcas(filho(r, "w:rPr"));
    for (const f of filhos(r)) {
      switch (f.nodeName) {
        case "w:t":
          this.texto(f.textContent ?? "", marcas, s);
          break;
        case "w:tab":
        case "w:ptab":
          // A tabulação de um código na frase é dele.
          this.texto(marcas.codigo ? "\t" : " ", marcas, s);
          break;
        case "w:sym": {
          // Inserir › Símbolo (α, °): o Word guarda o código da fonte, não a letra (A-D13).
          const fonte = f.getAttribute("w:font") ?? "";
          const char = f.getAttribute("w:char") ?? "";
          const letra = simboloDoWord(fonte, char);
          if (letra) this.texto(letra, marcas, s);
          else if (this.gate() !== "nada") this.avisar({ grupo: "naoVeio", rotulo: "Símbolo do Word que o programa não converte (escreva-o de novo)", detalhe: `${fonte || "fonte desconhecida"}, código ${char || "?"}` });
          break;
        }
        case "w:noBreakHyphen":
          this.texto("-", marcas, s);
          break;
        case "w:br": {
          const tipo = f.getAttribute("w:type");
          // A quebra de página e a de coluna são aparência.
          if (tipo !== "page" && tipo !== "column" && this.gate() === "texto") s.push({ tipo: "quebra" });
          break;
        }
        case "w:cr":
          if (this.gate() === "texto") s.push({ tipo: "quebra" });
          break;
        case "w:instrText": {
          const topo = this.campos[this.campos.length - 1];
          if (topo && topo.fase === "instrucao") topo.instrucao += f.textContent ?? "";
          break;
        }
        case "w:fldChar":
          this.marcaDeCampo(f.getAttribute("w:fldCharType"), s);
          break;
        case "w:footnoteReference":
        case "w:endnoteReference":
          if (this.gate() === "texto") {
            const nota = this.nota(f.getAttribute("w:id") ?? "", f.nodeName === "w:endnoteReference");
            if (nota) s.push(nota);
          }
          break;
        case "w:commentReference":
          if (this.gate() !== "nada") {
            const texto = this.comentarios.get(f.getAttribute("w:id") ?? "");
            this.avisar({ grupo: "naoVeio", rotulo: "Comentário", ...(texto ? { detalhe: texto } : {}) });
          }
          break;
        case "w:drawing":
          if (this.gate() !== "nada") this.desenho(f, s);
          break;
        case "w:pict":
          if (this.gate() !== "nada") this.vml(f, s);
          break;
        case "w:object":
          if (this.gate() !== "nada") this.objeto(f);
          break;
        case "mc:AlternateContent":
          this.alternativa(f, (g) => {
            // Dentro da escolha há outro run (raro) ou o desenho direto.
            if (g.nodeName === "w:drawing") this.desenho(g, s);
            else if (g.nodeName === "w:pict") this.vml(g, s);
            else if (g.nodeName === "w:r") this.run(g, s);
          });
          break;
      }
    }
  }

  /** Para onde vai o texto agora: para o parágrafo, para o texto de uma citação, ou para lugar nenhum. */
  private gate(): "texto" | "citacao" | "nada" {
    let saida: "texto" | "citacao" = "texto";
    for (const c of this.campos) {
      if (c.fase !== "resultado") continue;
      if (c.tipo === "suprimir") return "nada";
      if (c.tipo === "citacao") saida = "citacao";
    }
    return saida;
  }

  private texto(t: string, marcas: MarcasDoRun, s: Saida) {
    if (!t) return;
    const onde = this.gate();
    if (onde === "nada") return;
    // O que o Apud põe depois de uma equação na frase para o Word não a pôr em linha própria.
    if (t === "\u200b" && s.partes[s.partes.length - 1]?.tipo === "formula") return;
    if (onde === "citacao") {
      const c = [...this.campos].reverse().find((x) => x.tipo === "citacao" && x.fase === "resultado");
      if (c) c.resultado += t;
      return;
    }
    const lista: MarcaDeFora[] = [];
    if (marcas.negrito) lista.push("negrito");
    if (this.italicoDoPrograma && !marcas.codigo ? marcas.italicoEscrito === false && /\p{L}/u.test(t) : marcas.italico) lista.push("italico");
    if (marcas.sublinhado) lista.push("sublinhado");
    if (marcas.posicao) lista.push(marcas.posicao);
    if (marcas.codigo) lista.push("codigo");
    s.push({ tipo: "texto", texto: t, ...(lista.length ? { marcas: lista } : {}), ...(marcas.tamanho ? { tamanho: marcas.tamanho } : {}) });
  }

  // -------------------------------------------------------------------------
  // Os campos

  private marcaDeCampo(tipo: string | null, s: Saida) {
    if (tipo === "begin") {
      this.campos.push({ instrucao: "", fase: "instrucao", resultado: "" });
      return;
    }
    const topo = this.campos[this.campos.length - 1];
    if (!topo) return;
    if (tipo === "separate") {
      if (topo.fase === "instrucao") this.comecarResultado(topo, s);
      return;
    }
    if (tipo === "end") {
      if (topo.fase === "instrucao") this.comecarResultado(topo, s);
      this.campos.pop();
      this.terminarCampo(topo, s);
    }
  }

  private dadosDoCampo = new WeakMap<Campo, DadosDaCitacao | null>();

  private comecarResultado(c: Campo, s: Saida) {
    const fora = this.gate();
    c.fase = "resultado";
    const t = tipoDoCampo(c.instrucao);
    c.tipo = fora === "nada" ? "suprimir" : t.tipo;
    if (fora === "nada") return;
    if (t.listaDoPlugin) this.listaAqui = true;
    if (t.aviso) {
      if (t.tipo === "suprimir") this.avisarUmaVez(t.aviso);
      else this.avisar(t.aviso);
    }
    if (t.tipo === "citacao") this.dadosDoCampo.set(c, t.citacao ?? null);
    if (t.tipo === "referencia") {
      if (this.gate() !== "texto" || !(APONTADO_DO_APUD.test(t.marcador ?? "") || this.ehDeEquacao(t.marcador ?? ""))) c.tipo = "comum";
      c.saida = s;
      c.inicio = s.partes.length;
      c.instrucao = t.marcador ?? "";
    }
    if (t.tipo === "numero") {
      c.saida = s;
      c.inicio = s.partes.length;
    }
    if (t.tipo === "link") {
      c.saida = s;
      c.inicio = s.partes.length;
      c.instrucao = t.endereco ?? "";
    }
  }

  private terminarCampo(c: Campo, s: Saida) {
    if (c.tipo === "citacao") {
      const dados = this.dadosDoCampo.get(c) ?? null;
      const programa = dados?.programa ?? (/ZOTERO/i.test(c.instrucao) ? "Zotero" : "Mendeley");
      if (this.gate() !== "texto") return;
      this.citacao(dados, programa, c.resultado, s);
      return;
    }
    if (c.tipo === "referencia" && c.saida === s && c.inicio !== undefined) {
      const escrito = s.partes.slice(c.inicio);
      if (!escrito.every((p) => p.tipo === "texto")) return;
      s.partes.splice(c.inicio, escrito.length, { tipo: "referencia", marcador: c.instrucao, escrito });
    }
    if (c.tipo === "numero" && c.saida === s) marcarONumero(s.pedacos(c.inicio));
    if (c.tipo === "link" && c.saida === s && c.inicio !== undefined) this.avisoDoLink(c.instrucao, s, c.inicio);
  }

  private campoSimples(el: Element, s: Saida) {
    const c: Campo = { instrucao: el.getAttribute("w:instr") ?? "", fase: "instrucao", resultado: "" };
    this.campos.push(c);
    this.comecarResultado(c, s);
    for (const f of filhos(el)) this.emLinha(f, s);
    this.campos.pop();
    this.terminarCampo(c, s);
  }

  /** Os `w:hyperlink` em volta do texto de agora. */
  private linksAbertos = 0;

  /** O texto de agora é o de um link (o `w:hyperlink` ou o campo HYPERLINK): o sublinhado dele não é da pessoa (R15a). */
  private get noLink(): boolean {
    return this.linksAbertos > 0 || this.campos.some((c) => c.fase === "resultado" && c.tipo === "link");
  }

  /** O link: o texto entra; o endereço (de um link para fora do documento) vai para a conferência. */
  private link(el: Element, s: Saida) {
    const inicio = s.partes.length;
    this.linksAbertos++;
    for (const f of filhos(el)) this.emLinha(f, s);
    this.linksAbertos--;
    // O item de lista "a)" vai num link, e não num campo (R27c): é uma referência também.
    const lugar = el.getAttribute("w:anchor") ?? "";
    const escrito = s.partes.slice(inicio);
    if (MARCADOR_DO_ITEM.test(lugar) && this.gate() === "texto" && escrito.length && escrito.every((p) => p.tipo === "texto")) {
      s.partes.splice(inicio, escrito.length, { tipo: "referencia", marcador: lugar, escrito });
      return;
    }
    const id = el.getAttribute("r:id");
    const endereco = id ? this.pacote.rels(this.parte).get(id) : undefined;
    if (endereco?.externa) this.avisoDoLink(endereco.alvo, s, inicio);
  }

  private avisoDoLink(endereco: string, s: Saida, inicio: number) {
    if (!endereco.trim() || this.gate() === "nada") return;
    const texto = textoCorrido(s.partes.slice(inicio).filter((p): p is PedacoDeFora => p.tipo !== "figura" && p.tipo !== "itens"));
    if (mesmoEndereco(texto, endereco)) return;
    this.avisar({ grupo: "naoVeio", rotulo: ROTULO_DO_LINK, detalhe: texto ? `${texto}: ${endereco}` : endereco });
  }

  /** O controle de conteúdo no meio do texto: o do Mendeley Cite é uma citação; os outros, só o texto de dentro. */
  private controleEmLinha(sdt: Element, s: Saida) {
    if (this.controleDaLista(sdt)) {
      this.listaAqui = true;
      return;
    }
    const etiqueta = valor(filho(filho(sdt, "w:sdtPr"), "w:tag")) ?? "";
    const conteudo = filho(sdt, "w:sdtContent") ?? sdt;
    if (!/^MENDELEY_CITATION_v3_/.test(etiqueta) || this.gate() !== "texto") {
      for (const f of filhos(conteudo)) this.emLinha(f, s);
      return;
    }
    const c: Campo = { instrucao: "", fase: "resultado", tipo: "citacao", resultado: "" };
    this.campos.push(c);
    for (const f of filhos(conteudo)) this.emLinha(f, s);
    this.campos.pop();
    this.citacao(jsonDoMendeleyCite(etiqueta), "Mendeley", c.resultado, s);
  }

  /** A citação do plugin, ligada às obras do documento (ou o texto dela, quando os dados não se leem). */
  private citacao(dados: DadosDaCitacao | null, programa: string, resultado: string, s: Saida) {
    const { itens, texto } = itensDaCitacao(dados, programa, resultado);
    for (const p of this.obrasDoWord.citacao(programa, itens, texto)) s.push(p);
  }

  // -------------------------------------------------------------------------
  // As notas

  private nota(id: string, deFim: boolean): NotaDeFora | null {
    const doc = deFim ? this.notasDeFim : this.notas;
    const nome = deFim ? "w:endnote" : "w:footnote";
    const el = doc ? Array.from(doc.getElementsByTagName(nome)).find((n) => n.getAttribute("w:id") === id) : undefined;
    if (!el || /separator|continuationNotice/i.test(el.getAttribute("w:type") ?? "")) return null;
    const antes = { campos: this.campos, parte: this.parte, naNota: this.naNota, doParagrafo: this.doParagrafo };
    this.campos = [];
    this.parte = (deFim ? this.partesDasNotas.fim : this.partesDasNotas.rodape) ?? this.parte;
    this.naNota = true;
    const itens: ItemDoCorpo[] = [];
    try {
      this.blocosDe(el, itens);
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

  /** A figura de uma imagem do pacote (pelo r:embed). */
  private figura(id: string | null, descricao: string, s: Saida) {
    if (this.naCelula || this.naNota) {
      this.avisar({ grupo: "naoVeio", rotulo: this.naCelula ? "Imagem dentro de uma tabela" : "Imagem dentro de uma nota", ...(descricao ? { detalhe: descricao } : {}) });
      return;
    }
    const ligacao = id ? this.pacote.rels(this.parte).get(id) : undefined;
    const arquivo = ligacao && !ligacao.externa ? ligacao.alvo : "";
    const nomeDoArquivo = arquivo.split("/").pop() ?? "";
    const bytes = arquivo ? this.pacote.bytes(arquivo) : null;
    const formato = bytes ? formatoPelosBytes(bytes) : null;
    const imagem: ImagemDeFora | undefined = bytes && formato ? { bytes, formato, nome: descricao || nomeDoArquivo || `imagem.${formato}` } : undefined;
    // A imagem que não se lê (a ligada a um arquivo de fora, a de um formato que o Apud não abre, como o EMF): o nome diz qual.
    const qual = imagem ? descricao : [descricao, ligacao?.externa ? ligacao.alvo : nomeDoArquivo].filter(Boolean).join(" · ");
    s.push({ tipo: "figura", bloco: { tipo: "figura", ...(imagem ? { imagem } : {}), ...(qual ? { descricao: qual } : {}) } });
  }

  /** O desenho do Word (DrawingML): a imagem, a caixa de texto, a forma, o gráfico. */
  private desenho(d: Element, s: Saida) {
    const docPr = primeiroDescendente(d, "wp:docPr");
    const descricao = (docPr?.getAttribute("descr") || docPr?.getAttribute("title") || "").trim();
    const imagens = Array.from(d.getElementsByTagName("pic:pic"));
    const caixas = this.caixasDeTexto(d);
    for (const pic of imagens) {
      const blip = primeiroDescendente(pic, "a:blip");
      this.figura(blip?.getAttribute("r:embed") || blip?.getAttribute("r:link") || null, imagens.length === 1 ? descricao || nomeDoPic(pic) : nomeDoPic(pic) || descricao, s);
    }
    for (const c of caixas) this.caixaDeTexto(c, s);
    if (imagens.length || caixas.length) return;
    const uri = primeiroDescendente(d, "a:graphicData")?.getAttribute("uri") ?? "";
    const nome = descricao || (docPr?.getAttribute("name") ?? "").trim();
    if (/chart/i.test(uri)) this.avisar({ grupo: "naoVeio", rotulo: "Gráfico do Word (insira como figura)", ...(nome ? { detalhe: nome } : {}) });
    else if (/diagram/i.test(uri)) this.avisar({ grupo: "naoVeio", rotulo: "SmartArt (insira como figura)", ...(nome ? { detalhe: nome } : {}) });
    else this.avisar({ grupo: "naoVeio", rotulo: "Forma ou desenho do Word", ...(nome ? { detalhe: nome } : {}) });
  }

  /** As caixas de texto de um desenho (as de fora: uma caixa dentro de outra é lida com a de fora). */
  private caixasDeTexto(el: Element): Element[] {
    const todas = Array.from(el.getElementsByTagName("w:txbxContent"));
    return todas.filter((c) => !todas.some((o) => o !== c && o.contains(c)));
  }

  /** O texto da caixa entra como parágrafos, logo depois do parágrafo em que ela está. */
  private caixaDeTexto(conteudo: Element, s: Saida) {
    const itens: ItemDoCorpo[] = [];
    const doParagrafo = this.doParagrafo;
    const campos = this.campos;
    this.campos = [];
    try {
      this.blocosDe(conteudo, itens);
    } finally {
      this.campos = campos;
      this.doParagrafo = doParagrafo;
    }
    const comTexto = itens.filter((i) => i.tipo !== "paragrafo" || temConteudo(i.pedacos));
    if (!comTexto.length) return;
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

  /** O desenho antigo do Word (VML): a imagem, a caixa de texto, a forma. */
  private vml(el: Element, s: Saida) {
    const imagens = Array.from(el.getElementsByTagName("v:imagedata"));
    const caixas = this.caixasDeTexto(el);
    for (const i of imagens) this.figura(i.getAttribute("r:id"), (i.getAttribute("o:title") ?? "").trim(), s);
    for (const c of caixas) this.caixaDeTexto(c, s);
    if (!imagens.length && !caixas.length) this.avisar({ grupo: "naoVeio", rotulo: "Forma ou desenho do Word" });
  }

  /** Um objeto de outro programa (a equação do MathType, uma planilha do Excel). */
  private objeto(el: Element) {
    const ole = primeiroDescendente(el, "o:OLEObject");
    const programa = ole?.getAttribute("ProgID") ?? "";
    if (/equation|mathtype/i.test(programa)) this.avisar({ grupo: "naoVeio", rotulo: "Equação do MathType (escreva-a de novo aqui)" });
    else this.avisar({ grupo: "naoVeio", rotulo: "Objeto de outro programa (insira como figura)", ...(programa ? { detalhe: programa } : {}) });
  }

  /** O "mc:AlternateContent": a escolha moderna (o desenho), ou a antiga, quando a moderna não serve. */
  private alternativa(el: Element, ler: (f: Element) => void) {
    const escolha = filho(el, "mc:Choice");
    const reserva = filho(el, "mc:Fallback");
    const usar = escolha && filhos(escolha).length ? escolha : reserva;
    if (usar) for (const f of filhos(usar)) ler(f);
  }

  // -------------------------------------------------------------------------
  // As tabelas

  private tabela(tbl: Element): ItemDoCorpo[] {
    const conta = this.contaDoApud(tbl);
    if (conta) return [paragrafoCom([conta])];
    const codigo = this.codigoDaTabela(tbl);
    if (codigo) return [{ tipo: "codigo", bloco: codigo }];
    const algoritmo = this.algoritmoDaTabela(tbl);
    if (algoritmo) return [{ tipo: "algoritmo", bloco: algoritmo }];
    const linhas: CelulaDeFora[][] = [];
    const papeis: Papel[][][] = [];
    /** A célula que começou uma junção para baixo, pela coluna da grade. */
    const juntando = new Map<number, CelulaDeFora>();
    let cabecalho = 0;
    let soCabecalho = true;
    const doParagrafo = this.doParagrafo;
    this.naCelula++;
    try {
      for (const tr of linhasDa(tbl)) {
        const trPr = filho(tr, "w:trPr");
        if (filho(trPr, "w:del")) continue;
        if (soCabecalho && ligada(filho(trPr, "w:tblHeader"))) cabecalho++;
        else soCabecalho = false;
        const linha: CelulaDeFora[] = [];
        const papeisDaLinha: Papel[][] = [];
        let coluna = Number(valor(filho(trPr, "w:gridBefore")) ?? 0);
        for (let k = 0; k < coluna; k++) {
          linha.push({ conteudo: [] });
          papeisDaLinha.push([]);
        }
        for (const tc of celulasDa(tr)) {
          const tcPr = filho(tc, "w:tcPr");
          const colunas = Math.max(1, Number(valor(filho(tcPr, "w:gridSpan")) ?? 1) || 1);
          const vMerge = filho(tcPr, "w:vMerge");
          const continua = vMerge && valor(vMerge) !== "restart";
          const acima = juntando.get(coluna);
          if (continua && acima) {
            acima.linhas = (acima.linhas ?? 1) + 1;
            coluna += colunas;
            continue;
          }
          const { conteudo, papeis: deCada } = this.celula(tc);
          const pelaVirgula = filhos(tc).some((p) => p.nodeName === "w:p" && valor(filho(filho(p, "w:pPr"), "w:pStyle")) === ESTILO_DO_NUMERO);
          const celula: CelulaDeFora = { conteudo, ...(colunas > 1 ? { colunas } : {}), ...(pelaVirgula ? { pelaVirgula } : {}) };
          for (let k = 0; k < colunas; k++) {
            if (vMerge) juntando.set(coluna + k, celula);
            else juntando.delete(coluna + k);
          }
          linha.push(celula);
          papeisDaLinha.push(deCada);
          coluna += colunas;
        }
        linhas.push(linha);
        papeis.push(papeisDaLinha);
      }
    } finally {
      this.naCelula--;
      this.doParagrafo = doParagrafo;
    }
    const trs = linhasDa(tbl).filter((tr) => !filho(filho(tr, "w:trPr"), "w:del"));
    const equacoes = equacoesDaTabela(linhas)?.map(({ linha, formula }) => [{ ...formula, marcadores: marcadoresDe(trs[linha]) }]);
    const bloco: Extract<BlocoDeFora, { tipo: "tabela" }> = { tipo: "tabela", linhas, cabecalho: cabecalho || null };
    legendaEFonteDentroDaTabela(bloco, papeis);
    return [{ tipo: "tabela", bloco, ...(equacoes ? { equacoes } : {}) }];
  }

  /**
   * A conta que o Apud exportou numa tabela, uma linha em cada linha dela (word/equacoes.ts): o marcador diz que é uma equação só.
   * As colunas de antes do "=" encostam à direita, e as de depois, à esquerda.
   */
  private contaDoApud(tbl: Element): FormulaDeFora | null {
    const todas = linhasDa(tbl).map((tr) => ({
      marcas: marcadoresDe(tr),
      numero: undefined as string | undefined,
      celulas: celulasDa(tr).map((tc) => ({ mat: primeiroDescendente(tc, "m:oMathPara"), texto: textoDosT(tc).trim(), quantas: tc.getElementsByTagName("m:oMath").length })),
    }));
    if (!todas.some((l) => l.marcas.some((m) => /^_apud_(?:equacao|conta)_\d/.test(m)))) return null;
    // O número que desceu, por não caber ao lado da equação, e o sinal do fim da demonstração estão numa linha só deles, embaixo dela.
    const daTabela: typeof todas = [];
    for (const l of todas) {
      const [so, ...outras] = l.celulas;
      const acima = daTabela[daTabela.length - 1];
      const numero = so && !so.quantas ? numeroDoLado(so.texto) : undefined;
      if (acima && so && !outras.length && !so.quantas && (numero || (!so.texto && l.marcas.some((m) => /^_apud_enunciado_\d+_fim$/.test(m))))) {
        acima.marcas.push(...l.marcas);
        acima.numero = numero;
      } else daTabela.push(l);
    }
    // A equação que a pessoa pôs numa célula, no Word, não se perde: aí ela entra como tabela.
    const naConta = (mat: Element | null) => (mat ? filhos(mat).filter((f) => f.nodeName === "m:oMath").length : 0);
    if (daTabela.some((l) => l.celulas.some((c) => c.quantas !== naConta(c.mat) || (daTabela.length > 1 && c.quantas > 1)))) return null;
    const trs = daTabela;
    const marcas = daTabela.map((l) => l.marcas);
    const celulas = daTabela.map((l) => l.celulas);
    const deBaixo = daTabela.map((l) => l.numero);
    // A equação com o número ao lado é uma linha só, e quem a lê é `equacoesDaTabela`.
    if (trs.length < 2 && !deBaixo[0] && !marcas.flat().some((m) => m.startsWith("_apud_conta_"))) return null;
    // R27c: a coluna do sinal do fim da demonstração, já sem ele.
    while (celulas.every((l) => l.length > 1 && !l[l.length - 1].mat && !l[l.length - 1].texto)) celulas.forEach((l) => l.pop());
    if (trs.length === 1) {
      const comEla = celulas[0].filter((c) => c.mat);
      const lida = comEla.length === 1 && celulas[0].every((c) => !c.texto) ? doWord(filhos(comEla[0].mat!).filter((f) => f.nodeName === "m:oMath"), { propria: true }) : null;
      return lida && { tipo: "formula", propria: true, ...lida, ...(deBaixo[0] && !lida.numeros ? { numero: deBaixo[0] } : {}), marcadores: marcas[0] };
    }
    const quantas = Math.max(...celulas.map((l) => l.length));
    const doNumero = [0, quantas - 1].find((c) => celulas.some((l) => l[c] && !l[c].mat && numeroDoLado(l[c].texto)));
    // O que foi escrito na tabela depois, no Word, não se perde: aí ela entra como tabela.
    if (celulas.some((l) => l.length !== quantas || l.some((x, c) => x.texto && (c !== doNumero || !numeroDoLado(x.texto))))) return null;
    const corpo = celulas.map((l) => l.filter((_, c) => c !== doNumero).map((x) => x.mat));
    const lado = (mat: Element | null | undefined) => valor(mat ? primeiroDescendente(mat, "m:jc") : null, "m:val");
    let alinhada = false;
    let primeira = 0;
    for (const l of corpo)
      l.forEach((mat, c) => {
        const jc = lado(mat);
        if (jc === "right" || (jc === "left" && l.length > 1)) {
          alinhada = true;
          primeira = jc === "right" ? c % 2 : (c + 1) % 2;
        }
      });
    const linhas = corpo.map((l) => l.slice(alinhada ? primeira : 0).map((mat) => (mat && primeiroDescendente(mat, "m:oMath")) ?? undefined));
    const lida = contaDoWord(alinhada ? linhas.map((l) => l.slice(0, 1 + Math.max(...linhas.map((x) => x.reduce((u, mat, c) => (mat ? c : u), 0))))) : linhas.map((l) => l.filter(Boolean)), alinhada);
    if (!lida) return null;
    const numeros = celulas.map((l, i) => deBaixo[i] ?? (doNumero === undefined ? undefined : numeroDoLado(l[doNumero].texto)));
    const escritos = numeros.filter(Boolean);
    // Um número só, com o marcador da equação inteira: é o do conjunto, que a conta alta mostra na última linha.
    const doConjunto = escritos.length === 1 && !/\p{L}$/u.test(escritos[0]!) && marcas.flat().some((m) => /^_apud_equacao_\d+$/.test(m));
    const [inteira, dasLinhas] = [marcas.flat().filter((m) => !/^_apud_equacao_\d+_\d+$/.test(m)), marcas.map((ms) => ms.filter((m) => /^_apud_equacao_\d+_\d+$/.test(m)))];
    return { tipo: "formula", propria: true, ...lida, ...(doConjunto ? { numero: escritos[0] } : escritos.length ? { numeros } : {}), marcadores: inteira, marcadoresDasLinhas: dasLinhas };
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
    for (const tr of linhasDa(tbl)) for (const tc of celulasDa(tr)) this.blocosDe(tc, dentro);
    const comTexto = dentro.filter((i): i is Extract<ItemDoCorpo, { tipo: "paragrafo" }> => i.tipo === "paragrafo" && temConteudo(i.pedacos));
    if (!comTexto.length) return;
    this.avisar({ grupo: "simples", rotulo: "Tabela dentro de uma tabela (entrou como texto)", perto: comecoDoTexto(textoCorrido(comTexto[0].pedacos)) });
    itens.push(...comTexto.map((i) => ({ ...i, papel: "comum" as const, nivel: undefined, lista: undefined })));
  }

  // -------------------------------------------------------------------------
  // Os cabeçalhos e os rodapés

  /** O texto dos cabeçalhos e rodapés não entra (o modelo cuida deles): a conferência mostra o que havia. */
  cabecalhosERodapes() {
    const vistos = new Set<string>();
    for (const l of this.pacote.rels(this.principal).values()) {
      if (l.externa || !/\/(header|footer)$/.test(l.tipo)) continue;
      const doc = this.pacote.xml(l.alvo);
      if (!doc) continue;
      const texto = textoForaDosCampos(doc.documentElement);
      const temImagem = doc.getElementsByTagName("pic:pic").length + doc.getElementsByTagName("v:imagedata").length > 0;
      // O número da página sozinho não conta: o modelo numera as páginas.
      const detalhe = /[\p{L}]/u.test(texto) ? texto : temImagem ? "uma imagem" : "";
      if (!detalhe || vistos.has(detalhe)) continue;
      vistos.add(detalhe);
      this.avisos.push({ grupo: "naoVeio", rotulo: "Cabeçalho ou rodapé (o modelo cuida deles)", detalhe });
    }
  }

  // -------------------------------------------------------------------------
  // Os blocos, na ordem

  private montar(itens: ItemDoCorpo[]): BlocoDeFora[] {
    return montar(itens, {
      avisos: this.avisos,
      tituloDoDocumento: (texto) => {
        this.tituloDoDocumento ??= texto || undefined;
      },
    });
  }
}

// ---------------------------------------------------------------------------
// Funções soltas

/** As linhas de uma tabela (também as que estão dentro de um controle de conteúdo). */
function linhasDa(tbl: Element): Element[] {
  return filhos(tbl).flatMap((f) => (f.nodeName === "w:tr" ? [f] : f.nodeName === "w:sdt" || f.nodeName === "w:customXml" ? linhasDa(filho(f, "w:sdtContent") ?? f) : []));
}

function celulasDa(tr: Element): Element[] {
  return filhos(tr).flatMap((f) => (f.nodeName === "w:tc" ? [f] : f.nodeName === "w:sdt" || f.nodeName === "w:customXml" ? celulasDa(filho(f, "w:sdtContent") ?? f) : []));
}

/** Uma linha de um código, como está escrita: as tabulações são dela, e a quebra feita à mão no Word é uma linha a mais. */
function linhaDoCodigo(p: Element): string {
  let texto = "";
  const ler = (el: Element) => {
    for (const f of filhos(el)) {
      if (f.nodeName === "w:t") texto += f.textContent ?? "";
      else if (f.nodeName === "w:tab") texto += "\t";
      else if (f.nodeName === "w:br" || f.nodeName === "w:cr") texto += "\n";
      else if (f.nodeName === "w:noBreakHyphen") texto += "-";
      else if (f.nodeName !== "w:pPr" && f.nodeName !== "w:rPr" && f.nodeName !== "w:del" && f.nodeName !== "mc:Fallback") ler(f);
    }
  };
  ler(p);
  return texto;
}

/** Um parágrafo comum com estes pedaços. */
const paragrafoCom = (pedacos: PedacoDeFora[]): ItemDoCorpo => ({ tipo: "paragrafo", papel: "comum", pedacos });

/** Os marcadores de um lugar do documento, fora o que o Word põe onde a pessoa parou. */
const marcadoresDe = (el: Element): string[] => Array.from(el.getElementsByTagName("w:bookmarkStart")).map((b) => b.getAttribute("w:name") ?? "").filter((n) => n && n !== "_GoBack");

/** O estilo das listas do programa (word/estilos.ts). */
const ESTILO_DA_LISTA = "Alinea";

/** O parágrafo só tem uma equação e, no máximo, o número dela? */
const soComEquacao = (p: Element): boolean => p.getElementsByTagName("m:oMath").length === 1 && (!textoDosT(p).trim() || !!numeroDoLado(textoDosT(p)));

function nomeDoPic(pic: Element): string {
  return (primeiroDescendente(pic, "pic:cNvPr")?.getAttribute("descr") ?? "").trim();
}

/** O texto de um cabeçalho ou rodapé, sem o que os campos mostram (o número da página). */
function textoForaDosCampos(raiz: Element): string {
  let dentro = 0;
  let texto = "";
  const visitar = (el: Element) => {
    for (const f of filhos(el)) {
      if (f.nodeName === "w:fldChar") {
        const t = f.getAttribute("w:fldCharType");
        if (t === "separate") dentro++;
        else if (t === "end") dentro = Math.max(0, dentro - 1);
      } else if (f.nodeName === "w:fldSimple") continue;
      else if (f.nodeName === "w:t") {
        if (!dentro) texto += f.textContent ?? "";
      } else if (f.nodeName === "w:p") {
        visitar(f);
        texto += " ";
      } else visitar(f);
    }
  };
  visitar(raiz);
  return texto.replace(/\s+/g, " ").trim();
}
