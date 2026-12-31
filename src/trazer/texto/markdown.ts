// O leitor do Markdown da porta de entrada (16c): mais uma peça do item 16, como o HTML e o .txt (16a).
//
// Lê o Markdown e entrega a forma comum (forma.ts); o tradutor (tradutor.ts) faz o resto, igual para todos os
// formatos. Serve para o que o próprio Apud exporta (6d, decisão 35), para o Obsidian, o Typora, o Notion e o
// Google Docs.
//
// O que ele lê:
// - o Markdown comum e o do GitHub: `#` a `#####` (e `######`, que o tradutor leva para o nível 5), `*itálico*`,
//   `**negrito**`, as listas, as citações longas (`>`), as tabelas, as notas `[^1]` e as imagens;
// - o HTML dentro do Markdown: `<sup>`, `<sub>`, `<br>`, e os blocos de HTML pelo leitor do HTML (html.ts);
// - o bloco de dados do alto (YAML, cabecalho.ts) e as seções da Abertura com o título que o Apud escreve
//   (secoes.ts);
// - as citações do Pandoc (pandoc.ts), ligadas às obras do .bib que vem ao lado;
// - as fórmulas em LaTeX entre cifrões (formulas-no-markdown.ts), que saem do texto antes de tudo;
// - o que o Obsidian acrescenta (fonte.ts): os `[[links]]`, os `![[embeds]]`, os `%%comentários%%`.
//
// As imagens vêm do caminho escrito no arquivo, pelos arquivos de apoio (apoio.ts); a que não está lá fica em
// "não veio", com o caminho. A biblioteca de leitura é a micromark/mdast (MIT), carregada só quando a pessoa
// traz um Markdown, como a citation-js.
//
// Escolhas desta parte (decisão do Claude, 09/12/2026):
// - o Markdown do Apud escreve a identificação da figura ("Figura 1 – Título") e a fonte como parágrafos; só a
//   identificação cujo título é igual ao texto alternativo da imagem entra na figura (é a marca do Apud); as
//   outras ficam parágrafos, como no HTML, para a 16f sugerir;
// - o título "Referências" antes de um `{#refs}` sai, porque a lista do Apud tem o próprio título.

import type { Blockquote, Code, Heading, List, ListItem, Nodes, Paragraph, PhrasingContent, Root, RootContent, Table } from "mdast";
import { fromMarkdown } from "mdast-util-from-markdown";
import { gfmFromMarkdown } from "mdast-util-gfm";
import { gfm } from "micromark-extension-gfm";
import type { Trecho, TrechoDoTitulo } from "../../documento/modelo";
import { comOTitulo, comoTitulo, semEspacosNasPontas } from "../../documento/titulo-com-forma";
import { linguagemDeFora } from "../../codigo/linguagens";
import { parecePdf } from "../../pdf/leitor";
import { acharNoApoio, caminhoDoEndereco, nomeDoCaminho, pastaDoCaminho, type ArquivoDeApoio } from "./apoio";
import { lerArquivoDeFora } from "../arquivo";
import { lerOCabecalho, separarOCabecalho } from "./cabecalho";
import { prepararAFonte, semOsLiterais, MARCA_DA_LISTA_DE_REFERENCIAS } from "./fonte";
import { lerHtml, linhasComoTexto } from "./html";
import { comecoDoTexto, textoCorrido, type AvisoDeFora, type CitacaoDeFora, type BlocoDeFora, type CelulaDeFora, type DadosDeFora, type DocumentoDeFora, type ImagemDeFora, type ItemDeFora, type MarcaDeFora, type ObraDeFora, type PedacoDeFora, type TextoDeFora } from "./forma";
import { MARCA_DA_FORMULA, type FormulasDoMarkdown } from "./formulas-no-markdown";
import { criarProtetor, MARCA_DA_CITACAO, temCitacaoDoPandoc } from "./pandoc";
import { ajustarAsSecoes } from "./secoes";

export interface ContextoDoMarkdown {
  /** O nome (com a pasta, quando veio de um pacote) do .md: as imagens e o .bib se procuram a partir dele. */
  nome: string;
  /** Os arquivos que vieram junto (as imagens, o .bib). */
  apoio: readonly ArquivoDeApoio[];
  /**
   * A leitura para as anotações (R15f): vêm também as tarefas, o riscado, o marca-texto, as linhas horizontais e o que há embaixo
   * de um item; o endereço de um link fica ao lado do texto; e as citações do Pandoc e as seções de um trabalho são só texto.
   * Sem ela, nada muda na leitura de um trabalho.
   */
  anotacoes?: boolean;
}

/** O rótulo do aviso de um link para outra página do Notion ou do Obsidian (o detalhe é o arquivo dela). */
export const PAGINA_DE_DENTRO = "Página de dentro";

export interface MarkdownLido {
  documento: DocumentoDeFora;
  /** O título que o arquivo declara (o dado `title`), se declarar. */
  titulo?: string;
}

/** Lê o texto de um Markdown. */
export async function lerMarkdown(texto: string, contexto: ContextoDoMarkdown): Promise<MarkdownLido> {
  const avisos: AvisoDeFora[] = [];
  const { yaml, resto } = separarOCabecalho(texto);
  let dados: DadosDeFora = {};
  let bibliografia: string[] = [];
  if (yaml !== null) {
    const c = lerOCabecalho(yaml);
    dados = comOsTitulos(c.dados);
    bibliografia = c.bibliografia;
    avisos.push(...c.avisos);
  }

  // As obras: só se o texto tem alguma citação do Pandoc (a citation-js é pesada e só carrega se faz falta).
  let obras: ObraDeFora[] | null = null;
  if (!contexto.anotacoes && temCitacaoDoPandoc(resto)) obras = await lerAsObras(contexto, bibliografia, avisos);

  const protetor = criarProtetor(obras ? new Set(obras.map((o) => o.chave)) : null);
  const preparada = prepararAFonte(resto, { comObras: obras !== null, proteger: contexto.anotacoes ? (t) => t : (t) => protetor.proteger(t), ...(contexto.anotacoes ? { anotacoes: true } : {}) });
  avisos.push(...preparada.avisos);
  if (protetor.semObras.length) {
    avisos.push({
      grupo: "simples",
      rotulo: "Citações do Pandoc sem o .bib (ficaram como texto)",
      detalhe: `${protetor.semObras.length === 1 ? "1 citação" : `${protetor.semObras.length} citações`}, como ${preparada.formulas.devolver(protetor.semObras[0])}. Abra o .zip ou escolha o .bib junto com o .md para ligá-las às obras.`,
    });
  }

  const arvore = fromMarkdown(preparada.texto, { extensions: [gfm()], mdastExtensions: [gfmFromMarkdown()] });
  const devolver = preparada.formulas.devolver;
  const citacoes = protetor.citacoes.map((c) => ({ ...c, textoOriginal: devolver(c.textoOriginal), obras: c.obras.map((o) => ({ ...o, ...(o.antes ? { antes: devolver(o.antes) } : {}), ...(o.depois ? { depois: devolver(o.depois) } : {}) })) }));
  const leitor = new LeitorDeMarkdown(arvore, citacoes, contexto, preparada.formulas);
  await leitor.ler();
  avisos.push(...leitor.avisos.map((a) => (a.detalhe ? { ...a, detalhe: devolver(a.detalhe) } : a)));

  const { blocos, abertura } = contexto.anotacoes ? { blocos: leitor.blocos, abertura: [] } : ajustarAsSecoes(leitor.blocos);
  const documento: DocumentoDeFora = {
    blocos,
    avisos,
    ...(obras ? { obras } : {}),
    ...(Object.keys(dados).length ? { dados } : {}),
    ...(abertura.length ? { abertura } : {}),
  };
  return { documento, ...(dados.titulo ? { titulo: dados.titulo } : {}) };
}

/**
 * O texto de um parágrafo, na leitura das anotações (R15f): quem escreve um Markdown confere com isto que ele se lê igual em
 * qualquer editor (`comLiterais`: e como o arquivo inteiro será lido aqui). Vazio se não é um parágrafo só.
 */
export function pedacosDoMarkdown(texto: string, comLiterais = false): PedacoDeFora[] {
  const { texto: pronto, formulas } = prepararAFonte(texto, { comObras: false, proteger: (t) => t, anotacoes: true });
  const arvore = fromMarkdown(comLiterais ? pronto : semOsLiterais(pronto), { extensions: [gfm()], mdastExtensions: [gfmFromMarkdown()] });
  return new LeitorDeMarkdown(arvore, [], { nome: "", apoio: [], anotacoes: true }, formulas).umParagrafo();
}

/** Uma marca que não é de um título: "List<T>". O programa escreve o sinal com a barra. */
const OUTRA_MARCA = /(?<!\\)<(?!\/?su[bp]>)\/?[a-z][a-z0-9-]*[\s/>]/i;
/** Um asterisco no meio de uma palavra, dos dois lados. */
const NO_MEIO = /(?<=[\p{L}\p{N}])\*(?=[\p{L}\p{N}])/gu;
/**
 * O programa escreve um título só de texto como ele é, sem barra nenhuma, e tem de o ler de volta igual: "Uso de List<T>" não tem
 * marcas, e os asteriscos de "M*A*S*H" e "5*3*2" não são de itálico.
 */
const temMarcasDeTitulo = (texto: string): boolean => !OUTRA_MARCA.test(texto) && /[$_<\\]|\*/.test(texto.replace(NO_MEIO, ""));

/**
 * O título de um cabeçalho (`title:`), que é um texto em Markdown (R27e-3): a fórmula entre cifrões, o itálico e os índices. Sem
 * nada disso, e também se ele tem o que um título não aceita, é o texto como está escrito.
 */
export function tituloDoMarkdown(texto: string): TrechoDoTitulo[] {
  const comoEsta: TrechoDoTitulo[] = [{ texto }];
  if (!/[$*_<\\]/.test(texto) || !temMarcasDeTitulo(texto)) return comoEsta;
  const { texto: pronto, formulas } = prepararAFonte(texto, { comObras: false, proteger: (t) => t });
  const arvore = fromMarkdown(`# ${pronto.replace(/#+\s*$/, "\\$&")}`, { extensions: [gfm()], mdastExtensions: [gfmFromMarkdown()] });
  const pedacos = new LeitorDeMarkdown(arvore, [], { nome: "", apoio: [] }, formulas).umTitulo();
  // Uma fórmula que o programa não entende: o código dela não se perde.
  if (!pedacos || formulas.formulas.includes(null)) return comoEsta;
  const trechos: Trecho[] = [];
  for (const p of pedacos) {
    if (p.tipo === "formula") trechos.push({ formula: p.codigo });
    else if (p.tipo === "texto") trechos.push({ texto: p.texto, ...(p.marcas ? { marcas: p.marcas } : {}) });
    else return comoEsta;
  }
  const { forma } = comoTitulo(trechos);
  return forma ? semEspacosNasPontas(forma) : comoEsta;
}

/** Os dados do cabeçalho com a aparência do título e do subtítulo. */
function comOsTitulos(dados: DadosDeFora): DadosDeFora {
  let saida = dados;
  for (const campo of ["titulo", "subtitulo"] as const) {
    const texto = dados[campo];
    if (texto) saida = comOTitulo(saida, campo, tituloDoMarkdown(texto));
  }
  return saida;
}

/** As obras do .bib (ou do CSL-JSON) do cabeçalho ou, sem ele, todos os .bib que vieram junto. Nulo se não há arquivo de obras. */
async function lerAsObras(contexto: ContextoDoMarkdown, nomes: string[], avisos: AvisoDeFora[]): Promise<ObraDeFora[] | null> {
  const pasta = pastaDoCaminho(contexto.nome);
  const doCabecalho = nomes.flatMap((n) => {
    const a = acharNoApoio(contexto.apoio, pasta, n);
    return a ? [a] : [];
  });
  for (const n of nomes) if (!acharNoApoio(contexto.apoio, pasta, n)) avisos.push({ grupo: "naoVeio", rotulo: "Arquivo de obras que o cabeçalho cita e não veio junto", detalhe: n });
  const arquivos = doCabecalho.length ? doCabecalho : contexto.apoio.filter((a) => /\.bib$/i.test(a.caminho));
  if (!arquivos.length) return null;
  const obras: ObraDeFora[] = [];
  const existentes = new Set<string>();
  const chaves = new Set<string>();
  for (const arquivo of arquivos) {
    let texto: string;
    try {
      texto = new TextDecoder("utf-8").decode(await arquivo.ler());
    } catch {
      avisos.push({ grupo: "naoVeio", rotulo: "Arquivo de obras que não deu para ler", detalhe: nomeDoCaminho(arquivo.caminho) });
      continue;
    }
    const lido = await lerArquivoDeFora(nomeDoCaminho(arquivo.caminho), texto, { existentes });
    if ("erro" in lido) {
      avisos.push({ grupo: "naoVeio", rotulo: "Arquivo de obras que não deu para ler", detalhe: `${nomeDoCaminho(arquivo.caminho)}: ${lido.erro}` });
      continue;
    }
    for (const o of lido.obras) {
      existentes.add(o.referencia.id);
      const chave = o.referencia.chave?.trim();
      if (!chave || chaves.has(chave)) continue;
      chaves.add(chave);
      obras.push({ chave, referencia: o.referencia });
    }
  }
  // Um .bib sem nenhuma obra legível vale como "sem .bib": as citações ficam como texto, e a conferência avisa.
  return obras.length ? obras : null;
}

// ---------------------------------------------------------------------------
// As imagens

const FORMATOS_DE_FORA: ImagemDeFora["formato"][] = ["png", "jpeg", "gif", "webp", "svg", "pdf"];

/** O formato pelo começo do arquivo (o nome pode mentir); nulo se não for um que o Apud abre. */
function formatoDosBytes(bytes: Uint8Array): ImagemDeFora["formato"] | null {
  const comeca = (...b: number[]) => b.every((v, i) => bytes[i] === v);
  if (comeca(0x89, 0x50, 0x4e, 0x47)) return "png";
  if (comeca(0xff, 0xd8, 0xff)) return "jpeg";
  if (comeca(0x47, 0x49, 0x46, 0x38)) return "gif";
  if (comeca(0x52, 0x49, 0x46, 0x46) && bytes[8] === 0x57 && bytes[9] === 0x45 && bytes[10] === 0x42 && bytes[11] === 0x50) return "webp";
  if (parecePdf(bytes)) return "pdf";
  if (/<svg[\s>]/i.test(new TextDecoder().decode(bytes.subarray(0, 1024)))) return "svg";
  return null;
}

/** A imagem de um endereço `data:` (o Google Docs põe as imagens assim, no fim do arquivo). */
function imagemDeDados(url: string): ImagemDeFora | null {
  const m = /^data:image\/([a-z0-9.+-]+)(;[^,]*)?,([\s\S]*)$/i.exec(url.trim());
  if (!m) return null;
  let bytes: Uint8Array;
  try {
    bytes = (m[2] ?? "").includes("base64") ? Uint8Array.from(atob(m[3].replace(/\s+/g, "")), (c) => c.charCodeAt(0)) : new TextEncoder().encode(decodeURIComponent(m[3]));
  } catch {
    return null;
  }
  const formato = formatoDosBytes(bytes);
  return formato && bytes.length ? { bytes, formato, nome: `imagem.${formato === "jpeg" ? "jpg" : formato}` } : null;
}

/** O texto alternativo diz o que a figura é (e não é o nome do arquivo)? */
function altSignificativo(alt: string, url: string): boolean {
  const t = alt.replace(/\s+/g, " ").trim();
  if (!t) return false;
  if (FORMATOS_DE_FORA.some((f) => new RegExp(`\\.${f === "jpeg" ? "jpe?g" : f}$`, "i").test(t))) return false;
  if (/^(image|imagem|img|foto|picture|pasted image|untitled|sem t[ií]tulo)[\s_-]*[\d\s-]*$/i.test(t)) return false;
  const nome = (caminhoDoEndereco(url) ?? url).split("/").pop()?.replace(/\.[^.]+$/, "") ?? "";
  return t.toLowerCase() !== nome.toLowerCase();
}

// ---------------------------------------------------------------------------
// A leitura da árvore

type Estado = { marcas: ReadonlySet<MarcaDeFora>; sup: number; sub: number; negrito: number; italico: number; sublinhado: number; riscado: number; realces: RealceDeFora[] };
type RealceDeFora = NonNullable<TextoDeFora["marcaTexto"]>;
const ESTADO_INICIAL = (): Estado => ({ marcas: new Set(), sup: 0, sub: 0, negrito: 0, italico: 0, sublinhado: 0, riscado: 0, realces: [] });

/** As propriedades que o Notion põe em toda página exportada (em inglês e em português). */
const PROPRIEDADES_DO_NOTION = new Set(["created", "created by", "created time", "last edited", "last edited by", "last edited time", "tags", "status", "criado", "criado em", "criado por", "última edição", "última edição em", "editado em", "editado por", "etiquetas"]);

/** O texto de um nó do mdast, com as quebras de linha que ele tem. */
function textoDoNo(n: Nodes): string {
  if ("value" in n && typeof n.value === "string") return n.value;
  if (n.type === "break") return "\n";
  return "children" in n ? (n.children as Nodes[]).map(textoDoNo).join("") : "";
}

/** As marcas das citações (pandoc.ts) e das fórmulas (formulas-no-markdown.ts). */
const MARCAS = new RegExp(`${MARCA_DA_CITACAO.source}|${MARCA_DA_FORMULA.source}`, "g");

class LeitorDeMarkdown {
  blocos: BlocoDeFora[] = [];
  avisos: AvisoDeFora[] = [];
  private notas = new Map<string, Extract<Nodes, { type: "footnoteDefinition" }>>();
  private usadas = new Set<string>();
  private definicoes = new Map<string, string>();
  private emAndamento = new Set<string>();
  private pasta: string;

  constructor(
    private raiz: Root,
    private citacoes: ReadonlyArray<CitacaoDeFora>,
    private contexto: ContextoDoMarkdown,
    private formulas: FormulasDoMarkdown,
  ) {
    this.pasta = pastaDoCaminho(contexto.nome);
  }

  async ler() {
    for (const n of this.raiz.children) {
      if (n.type === "footnoteDefinition") this.notas.set(n.identifier, n);
      else if (n.type === "definition") this.definicoes.set(n.identifier, n.url);
    }
    const filhos = this.raiz.children.filter((n) => n.type !== "footnoteDefinition" && n.type !== "definition");
    for (const n of this.raiz.children) {
      // As propriedades do Notion: o parágrafo logo abaixo do título da página, que abre o arquivo.
      if (n.type === "paragraph" && filhos[1] === n && filhos[0].type === "heading" && filhos[0].depth === 1 && this.propriedadesDoNotion(n)) continue;
      await this.bloco(n, this.blocos);
    }
    for (const [id, nota] of this.notas) {
      if (this.usadas.has(id)) continue;
      const texto = textoCorrido(this.paragrafosDeNo(nota.children).flat());
      this.avisos.push({ grupo: "naoVeio", rotulo: "Nota sem chamada no texto", detalhe: texto });
    }
  }

  umTitulo(): PedacoDeFora[] | null {
    const [n, ...outros] = this.raiz.children;
    return n?.type === "heading" && !outros.length ? this.pedacos(n.children, "titulo") : null;
  }

  umParagrafo(): PedacoDeFora[] {
    const [n, ...outros] = this.raiz.children;
    return n?.type === "paragraph" && !outros.length ? this.pedacos(n.children, "paragrafo") : [];
  }

  /**
   * As propriedades que o Notion escreve logo abaixo do título ao exportar uma página ("Created: 9 de dezembro…",
   * "Tags: clínica, escuta"), uma por linha. Entram como parágrafos marcados, um por linha, e o reconhecimento
   * sugere tirá-las (16f-2). Falso (e nada entra) se o parágrafo não tem esse jeito.
   */
  private propriedadesDoNotion(n: Paragraph): boolean {
    const texto = textoDoNo(n);
    const linhas = texto.split("\n").map((l) => l.trim()).filter(Boolean);
    const chaves = linhas.map((l) => /^([^\s:][^:\n]{0,39}):\s+\S/u.exec(l)?.[1]);
    if (!linhas.length || chaves.some((c) => !c || c.trim().split(/\s+/).length > 4)) return false;
    if (!chaves.some((c) => PROPRIEDADES_DO_NOTION.has(c!.trim().toLocaleLowerCase("pt-BR")))) return false;
    for (const l of linhas) this.blocos.push({ tipo: "paragrafo", conteudo: [{ tipo: "texto", texto: this.formulas.devolver(l) }], propriedades: true });
    return true;
  }

  // -------------------------------------------------------------------------
  // Os blocos

  private async bloco(n: RootContent, saida: BlocoDeFora[]) {
    switch (n.type) {
      case "heading":
        return this.titulo(n, saida);
      case "paragraph":
        return this.paragrafo(n, saida);
      case "blockquote":
        return this.citacaoLonga(n, saida);
      case "list": {
        const partes = this.contexto.anotacoes ? [n] : partirNosCodigos(n);
        if (partes.length > 1 || partes[0] !== n) {
          for (const p of partes) await this.bloco(p, saida);
          return;
        }
        const itens = await this.itens(n);
        if (itens.length) saida.push({ tipo: "lista", numerada: !!n.ordered, itens });
        return;
      }
      case "table":
        return this.tabela(n, saida);
      case "code": {
        if (!this.contexto.anotacoes) return this.codigo(n, saida);
        const linhas = this.formulas.devolver(n.value).split("\n").filter((l) => l.trim());
        if (!linhas.length) return;
        this.avisos.push({ grupo: "simples", rotulo: "Bloco de código (entrou como parágrafos)", perto: comecoDoTexto(linhas[0]) });
        saida.push({ tipo: "paragrafo", conteudo: linhas.flatMap((l, i): PedacoDeFora[] => (i ? [{ tipo: "quebra" }, { tipo: "texto", texto: l }] : [{ tipo: "texto", texto: l }])) });
        return;
      }
      case "html":
        return this.html(n.value, saida);
      case "thematicBreak":
        if (this.contexto.anotacoes) saida.push({ tipo: "paragrafo", conteudo: [], divisoria: true });
        return;
      case "definition":
      case "footnoteDefinition":
        return;
      default:
        return;
    }
  }

  /** O código entre as crases (R27d-1), com a linguagem que vem depois delas. */
  private codigo(n: Code, saida: BlocoDeFora[]) {
    const codigo = this.formulas.devolver(n.value);
    if (!codigo.trim()) return;
    const linguagem = linguagemDeFora(n.lang);
    const numerarLinhas = /\b(?:numberLines|linenos|number-lines)\b/i.test(`${n.lang ?? ""} ${n.meta ?? ""}`);
    saida.push({ tipo: "codigo", codigo, ...(linguagem ? { linguagem } : {}), ...(numerarLinhas ? { numerarLinhas: true } : {}) });
  }

  private titulo(n: Heading, saida: BlocoDeFora[]) {
    const conteudo = this.pedacos(n.children, "titulo");
    if (textoCorrido(conteudo)) saida.push({ tipo: "titulo", nivel: n.depth, conteudo });
  }

  /** Um parágrafo: o texto e, entre eles, as imagens, que viram figuras. */
  private async paragrafo(n: Paragraph, saida: BlocoDeFora[]) {
    const unico = n.children.filter((c) => !(c.type === "text" && !c.value.trim()));
    // Só a marca da lista de referências: o `{#refs}` do Pandoc.
    if (unico.length === 1 && unico[0].type === "text" && unico[0].value.trim() === MARCA_DA_LISTA_DE_REFERENCIAS) {
      saida.push({ tipo: "listaDeReferencias" });
      return;
    }
    let grupo: PhrasingContent[] = [];
    const despejar = () => {
      if (!grupo.length) return;
      const conteudo = this.pedacos(grupo, "paragrafo");
      grupo = [];
      if (textoCorrido(conteudo) || conteudo.some((p) => p.tipo === "nota" || p.tipo === "citacao" || p.tipo === "formula")) saida.push({ tipo: "paragrafo", conteudo });
    };
    for (const [i, c] of n.children.entries()) {
      const imagem = c.type === "link" && c.children.length === 1 && (c.children[0].type === "image" || c.children[0].type === "imageReference") ? c.children[0] : c;
      if (imagem.type === "image" || imagem.type === "imageReference") {
        despejar();
        const url = imagem.type === "image" ? imagem.url : (this.definicoes.get(imagem.identifier) ?? "");
        // A página de um PDF, como o Pandoc a escreve (e o "Para o Pandoc" do programa também): `![](grafico.pdf){page=2}` (R27e-2).
        const seguinte = n.children[i + 1];
        const atributos = seguinte?.type === "text" ? /^\{[^{}\n]*\bpage="?(\d+)"?[^{}\n]*\}/.exec(seguinte.value) : null;
        if (atributos && seguinte?.type === "text") seguinte.value = seguinte.value.slice(atributos[0].length);
        saida.push(await this.figura(url, imagem.alt ?? "", atributos ? Number(atributos[1]) : undefined));
      } else grupo.push(c);
    }
    despejar();
  }

  /** `pagina`: a de um PDF, dita pelo atributo do Pandoc (`{page=2}`). */
  private async figura(doEndereco: string, comMarcas: string, pagina?: number): Promise<BlocoDeFora> {
    const url = this.formulas.devolver(doEndereco);
    const alt = this.formulas.devolver(comMarcas);
    const titulo = altSignificativo(alt, url) ? this.comAsPecas(comMarcas.replace(/\s+/g, " ").trim(), (texto) => ({ tipo: "texto", texto })) : undefined;
    const nome = decodificar(nomeDoEndereco(url));
    const comTitulo = (b: Extract<BlocoDeFora, { tipo: "figura" }>): BlocoDeFora => (titulo ? { ...b, titulo } : b);
    if (!url) return comTitulo({ tipo: "figura", descricao: alt || "imagem sem endereço" });
    if (url.startsWith("data:")) {
      const imagem = imagemDeDados(url);
      return comTitulo({ tipo: "figura", ...(imagem ? { imagem } : {}), descricao: alt || (imagem ? "imagem" : "imagem que o programa não abre") });
    }
    if (caminhoDoEndereco(url) === null) return comTitulo({ tipo: "figura", descricao: `${nome || alt || url} (está na internet)` });
    const arquivo = acharNoApoio(this.contexto.apoio, this.pasta, url);
    const caminho = decodificar((caminhoDoEndereco(url) ?? url).replace(/^\.\//, ""));
    if (!arquivo) return comTitulo({ tipo: "figura", descricao: `${caminho} (não está na pasta)` });
    let bytes: Uint8Array;
    try {
      bytes = await arquivo.ler();
    } catch {
      return comTitulo({ tipo: "figura", descricao: `${caminho} (não deu para ler)` });
    }
    const formato = formatoDosBytes(bytes);
    if (!formato) {
      return comTitulo({ tipo: "figura", descricao: `${caminho} (formato que o programa não abre)` });
    }
    const qual = formato === "pdf" ? (pagina ?? (Number(/#page=(\d+)$/i.exec(url)?.[1]) || 1)) : 1;
    return comTitulo({ tipo: "figura", imagem: { bytes, formato, nome: nomeDoCaminho(arquivo.caminho), ...(qual > 1 ? { pagina: qual } : {}) }, descricao: caminho });
  }

  private async citacaoLonga(n: Blockquote, saida: BlocoDeFora[]) {
    let paragrafos: PedacoDeFora[][] = [];
    const juntar = (filhos: RootContent[]) => {
      for (const f of filhos) {
        if (f.type === "blockquote") juntar(f.children);
        // O código parte a citação: ele fica no lugar dele (R27d-1).
        else if (f.type === "code" && !this.contexto.anotacoes) {
          fechar();
          this.codigo(f, saida);
        }
        else paragrafos.push(...this.paragrafosDeNo([f], "paragrafo"));
      }
    };
    const fechar = () => {
      this.fecharCitacao(paragrafos, saida);
      paragrafos = [];
    };
    juntar(n.children);
    fechar();
  }

  private fecharCitacao(paragrafos: PedacoDeFora[][], saida: BlocoDeFora[]) {
    // O destaque do Obsidian (`> [!note] Título`): a marca não é texto.
    const primeiro = paragrafos[0]?.[0];
    if (primeiro?.tipo === "texto") {
      const m = /^\[!([\w-]+)\][+-]?[ \t]*/.exec(primeiro.texto);
      if (m) {
        primeiro.texto = primeiro.texto.slice(m[0].length);
        this.avisos.push({ grupo: "simples", rotulo: "Destaque do Obsidian (entrou como citação longa)", detalhe: m[1] });
      }
    }
    const com = paragrafos.filter((p) => textoCorrido(p));
    // Nas anotações, a citação vazia conta: o comentário que vem depois é dela.
    if (com.length || this.contexto.anotacoes) saida.push({ tipo: "citacaoLonga", paragrafos: com });
  }

  /** O texto de blocos que o Apud não tem dentro de outro (a lista dentro de uma citação, o código dentro de um item): um parágrafo por linha de texto. */
  private paragrafosDeNo(filhos: RootContent[], contexto: "paragrafo" | "nota" = "nota"): PedacoDeFora[][] {
    const saida: PedacoDeFora[][] = [];
    for (const f of filhos) {
      switch (f.type) {
        case "paragraph":
        case "heading":
          saida.push(this.pedacos(f.children, contexto));
          break;
        case "list":
          for (const item of f.children) saida.push(...this.paragrafosDeNo(item.children, contexto));
          break;
        case "blockquote":
          saida.push(...this.paragrafosDeNo(f.children, contexto));
          break;
        case "code":
          if (this.contexto.anotacoes) for (const l of this.formulas.devolver(f.value).split("\n")) if (l.trim()) saida.push([{ tipo: "texto", texto: l }]);
          if (!this.contexto.anotacoes) saida.push(...linhasComoTexto(this.formulas.devolver(f.value)));
          break;
        case "table":
          this.avisos.push({ grupo: "simples", rotulo: "Tabela dentro de outro bloco (entrou como texto)" });
          for (const linha of f.children) saida.push(linha.children.flatMap((c, i): PedacoDeFora[] => [...(i ? [{ tipo: "texto" as const, texto: " " }] : []), ...this.pedacos(c.children, contexto)]));
          break;
        case "html": {
          const lido = this.htmlComoTexto(this.formulas.devolver(f.value));
          if (lido) saida.push(lido);
          break;
        }
        default:
          break;
      }
    }
    return saida;
  }

  private htmlComoTexto(html: string): PedacoDeFora[] | null {
    const texto = html.replace(/<!--[\s\S]*?-->/g, "").replace(/<[^>]*>/g, "").replace(/\s+/g, " ").trim();
    return texto ? [{ tipo: "texto", texto }] : null;
  }

  private async itens(lista: List): Promise<ItemDeFora[]> {
    const saida: ItemDeFora[] = [];
    for (const item of lista.children as ListItem[]) {
      const paragrafos: PedacoDeFora[][] = [];
      const subitens: ItemDeFora[] = [];
      const blocos: BlocoDeFora[] = [];
      for (const [i, filho] of item.children.entries()) {
        // Nas anotações, o que vem embaixo do texto do item (o que o Notion põe dentro dele) é o que é: uma citação, uma lista.
        if (this.contexto.anotacoes && (i || filho.type !== "paragraph")) await this.bloco(filho, blocos);
        else if (filho.type === "list") subitens.push(...(await this.itens(filho)));
        else if (filho.type === "paragraph") {
          const semImagens = filho.children.filter((c) => c.type !== "image" && c.type !== "imageReference");
          if (semImagens.length !== filho.children.length) this.avisos.push({ grupo: "naoVeio", rotulo: "Imagem dentro de uma lista", detalhe: filho.children.flatMap((c) => (c.type === "image" ? [c.alt || nomeDoEndereco(c.url)] : [])).join(", ") });
          paragrafos.push(this.pedacos(semImagens, "paragrafo"));
        } else paragrafos.push(...this.paragrafosDeNo([filho], "paragrafo"));
      }
      const tarefa = this.contexto.anotacoes && typeof item.checked === "boolean" ? { tarefa: item.checked ? ("feita" as const) : ("por fazer" as const) } : {};
      saida.push({ paragrafos, ...(subitens.length ? { subitens } : {}), ...tarefa, ...(blocos.length ? { blocos } : {}) });
    }
    return saida;
  }

  private tabela(n: Table, saida: BlocoDeFora[]) {
    const celula = (c: Table["children"][number]["children"][number]): CelulaDeFora => {
      const imagens = c.children.filter((f) => f.type === "image" || f.type === "imageReference");
      for (const i of imagens) this.avisos.push({ grupo: "naoVeio", rotulo: "Imagem dentro de uma tabela", detalhe: i.type === "image" ? i.alt || nomeDoEndereco(i.url) : i.alt || i.identifier });
      return { conteudo: [this.pedacos(c.children.filter((f) => f.type !== "image" && f.type !== "imageReference"), "celula")] };
    };
    let linhas = n.children.map((l) => l.children.map(celula));
    if (!linhas.length) return;
    // O Apud escreve uma linha vazia no alto quando a tabela não tem cabeçalho: ela sai, e a tabela fica sem cabeçalho.
    const primeiraVazia = linhas.length > 1 && linhas[0].every((c) => !textoCorrido(c.conteudo[0]));
    if (primeiraVazia) linhas = linhas.slice(1);
    saida.push({ tipo: "tabela", linhas, cabecalho: primeiraVazia ? 0 : 1 });
  }

  /** O HTML que estava solto entre os blocos: as caixas, os detalhes, os comentários. O leitor do HTML o lê. */
  private html(comMarcas: string, saida: BlocoDeFora[]) {
    const valor = this.formulas.devolver(comMarcas);
    const comentario = /^<!--([\s\S]*?)-->$/.exec(valor.trim());
    if (comentario) {
      const detalhe = comentario[1].replace(/\s+/g, " ").trim();
      this.avisos.push({ grupo: "naoVeio", rotulo: "Comentário", ...(detalhe ? { detalhe } : {}) });
      return;
    }
    const lido = lerHtml(valor);
    saida.push(...lido.blocos);
    this.avisos.push(...lido.avisos);
  }

  // -------------------------------------------------------------------------
  // O texto corrido

  private pedacos(filhos: PhrasingContent[], onde: "paragrafo" | "titulo" | "celula" | "nota"): PedacoDeFora[] {
    const saida: PedacoDeFora[] = [];
    this.inline(filhos, ESTADO_INICIAL(), onde, saida);
    return saida;
  }

  /** Um texto com as citações e as fórmulas de volta no lugar das marcas. */
  private comAsPecas(t: string, comoTexto: (t: string) => PedacoDeFora): PedacoDeFora[] {
    const saida: PedacoDeFora[] = [];
    let ultimo = 0;
    for (const m of t.matchAll(MARCAS)) {
      if (m.index > ultimo) saida.push(comoTexto(t.slice(ultimo, m.index)));
      const peca = m[1] !== undefined ? this.citacoes[Number(m[1])] : this.formulas.formulas[Number(m[2])];
      if (peca) saida.push(peca);
      ultimo = m.index + m[0].length;
    }
    if (ultimo < t.length) saida.push(comoTexto(t.slice(ultimo)));
    return saida;
  }

  private inline(filhos: PhrasingContent[], estado: Estado, onde: "paragrafo" | "titulo" | "celula" | "nota", saida: PedacoDeFora[]) {
    const marcasAgora = (): MarcaDeFora[] => {
      const m = new Set(estado.marcas);
      if (estado.sup > 0) m.add("sobrescrito");
      if (estado.sub > 0) m.add("subscrito");
      if (estado.negrito > 0) m.add("negrito");
      if (estado.italico > 0) m.add("italico");
      if (estado.sublinhado > 0) m.add("sublinhado");
      return [...m];
    };
    const destaquesAgora = () => {
      const marcaTexto = estado.realces[estado.realces.length - 1];
      return { ...(estado.riscado > 0 ? { riscado: true as const } : {}), ...(marcaTexto ? { marcaTexto } : {}) };
    };
    const texto = (valor: string) => {
      // Uma quebra de linha no meio do parágrafo é um espaço; a marca de uma citação vira a citação.
      // (nas anotações ele fica: dentro de uma citação, é a linha quebrada do PDF, com o remendo dela).
      const limpo = this.contexto.anotacoes ? valor : valor.replace(/\s*\n\s*/g, " ");
      saida.push(...this.comAsPecas(limpo, (t) => pedacoDeTexto(t, marcasAgora(), destaquesAgora())));
    };
    for (const f of filhos) {
      switch (f.type) {
        case "text":
          texto(f.value);
          break;
        case "emphasis":
        case "strong": {
          const marca: MarcaDeFora = f.type === "strong" ? "negrito" : "italico";
          this.inline(f.children, { ...estado, marcas: new Set([...estado.marcas, marca]) }, onde, saida);
          break;
        }
        case "delete":
          // O tachado é aparência: num trabalho, só o texto entra.
          this.inline(f.children, this.contexto.anotacoes ? { ...estado, riscado: estado.riscado + 1 } : estado, onde, saida);
          break;
        case "inlineCode":
          // Nas anotações, o código é texto (R27d-1). Fora delas, nada dentro dele muda.
          if (this.contexto.anotacoes) texto(this.formulas.devolver(f.value));
          else saida.push(pedacoDeTexto(this.formulas.devolver(f.value), [...marcasAgora(), "codigo"], {}));
          break;
        case "break":
          saida.push({ tipo: "quebra" });
          break;
        case "link":
        case "linkReference": {
          const endereco = this.formulas.devolver(f.type === "link" ? f.url : (this.definicoes.get(f.identifier) ?? ""));
          const antes = saida.length;
          this.inline(f.children, estado, onde, saida);
          const textoDoLink = textoCorrido(saida.slice(antes));
          if (this.contexto.anotacoes) {
            if (/^[^:?#]*\.(md|markdown)(#.*)?$/i.test(endereco)) this.avisos.push({ grupo: "naoVeio", rotulo: PAGINA_DE_DENTRO, detalhe: decodificar(nomeDoEndereco(endereco)) });
            else if (/^(https?|mailto):/i.test(endereco) && !mesmoEndereco(semOsLiterais(textoDoLink), semOsLiterais(endereco))) texto(` (${semOsLiterais(endereco).replace(/^mailto:/i, "")})`);
            break;
          }
          if (endereco && !mesmoEndereco(textoDoLink, endereco) && !endereco.startsWith("#")) {
            this.avisos.push({ grupo: "naoVeio", rotulo: "Endereço de um link (o texto entrou, o endereço não)", detalhe: `${textoDoLink}: ${endereco.replace(/^mailto:/i, "")}` });
          }
          break;
        }
        case "image":
        case "imageReference": {
          const url = f.type === "image" ? f.url : (this.definicoes.get(f.identifier) ?? "");
          const nome = f.alt || nomeDoEndereco(url) || "imagem";
          const rotulos = { paragrafo: "Imagem no meio do texto", titulo: "Imagem dentro de um título", celula: "Imagem dentro de uma tabela", nota: "Imagem dentro de uma nota" } as const;
          this.avisos.push({ grupo: "naoVeio", rotulo: rotulos[onde], detalhe: nome });
          break;
        }
        case "footnoteReference": {
          const nota = this.notas.get(f.identifier);
          if (!nota) {
            texto(`[^${f.label ?? f.identifier}]`);
            this.avisos.push({ grupo: "simples", rotulo: "Chamada de nota sem o texto da nota (ficou como texto)", detalhe: `[^${f.label ?? f.identifier}]` });
            break;
          }
          if (this.emAndamento.has(f.identifier) || onde === "nota") {
            // Nota dentro de nota: o texto dela fica no lugar.
            this.usadas.add(f.identifier);
            if (!this.emAndamento.has(f.identifier)) {
              this.emAndamento.add(f.identifier);
              for (const p of this.paragrafosDeNo(nota.children)) saida.push(...p);
              this.emAndamento.delete(f.identifier);
            }
            break;
          }
          this.usadas.add(f.identifier);
          this.emAndamento.add(f.identifier);
          const conteudo = this.paragrafosDeNo(nota.children).flatMap((p, i): PedacoDeFora[] => (i ? [{ tipo: "quebra" }, ...p] : p));
          this.emAndamento.delete(f.identifier);
          saida.push({ tipo: "nota", conteudo });
          break;
        }
        case "html":
          this.htmlEmLinha(this.formulas.devolver(f.value), estado, saida);
          break;
        default:
          break;
      }
    }
  }

  /** O HTML de dentro do parágrafo: `<sup>`, `<sub>`, `<br>`, `<b>`, `<i>`, `<u>` valem; o resto (`<span>`, `<mark>`) é aparência. */
  private htmlEmLinha(valor: string, estado: Estado, saida: PedacoDeFora[]) {
    const comentario = /^<!--([\s\S]*?)-->$/.exec(valor.trim());
    if (comentario) {
      const detalhe = comentario[1].replace(/\s+/g, " ").trim();
      this.avisos.push({ grupo: "naoVeio", rotulo: "Comentário", ...(detalhe ? { detalhe } : {}) });
      return;
    }
    const m = /^<\s*(\/)?\s*([a-zA-Z][\w-]*)\b[^>]*?(\/)?>$/.exec(valor.trim());
    if (!m) return;
    const nome = m[2].toLowerCase();
    const fecha = !!m[1];
    const passo = fecha ? -1 : 1;
    if (nome === "br") {
      if (!fecha) saida.push({ tipo: "quebra" });
      return;
    }
    // As marcas abertas por HTML acompanham o texto até o HTML que as fecha (podem atravessar o itálico do Markdown).
    if (m[3]) return;
    if (nome === "sup") estado.sup = Math.max(0, estado.sup + passo);
    else if (nome === "sub") estado.sub = Math.max(0, estado.sub + passo);
    else if (nome === "b" || nome === "strong") estado.negrito = Math.max(0, estado.negrito + passo);
    else if (nome === "i" || nome === "em") estado.italico = Math.max(0, estado.italico + passo);
    else if (nome === "u") estado.sublinhado = Math.max(0, estado.sublinhado + passo);
    else if (!this.contexto.anotacoes) return;
    else if (nome === "s" || nome === "del" || nome === "strike") estado.riscado = Math.max(0, estado.riscado + passo);
    else if (nome === "mark") {
      if (fecha) estado.realces.pop();
      else estado.realces.push(/green|verde/i.test(valor) ? "verde" : /pink|rosa/i.test(valor) ? "rosa" : "mel");
    }
  }
}

/** O item tem um código dentro, em qualquer fundo. */
const temCodigo = (n: RootContent): boolean => n.type === "code" || ("children" in n && (n.type === "list" || n.type === "listItem") && (n.children as RootContent[]).some(temCodigo));

/** A lista partida nos códigos que há dentro dela (R27d-1): cada um fica no lugar dele, entre os itens. Sem nenhum, ela mesma. */
function partirNosCodigos(lista: List): RootContent[] {
  if (!temCodigo(lista)) return [lista];
  const saida: RootContent[] = [];
  let itens: ListItem[] = [];
  const fechar = () => {
    if (itens.length) saida.push({ ...lista, children: itens });
    itens = [];
  };
  for (const item of lista.children) {
    let filhos: ListItem["children"] = [];
    let partido = false;
    const porItem = () => {
      if (filhos.length) itens.push({ ...item, children: filhos });
      filhos = [];
    };
    for (const f of item.children) {
      if (!partido && !temCodigo(f)) {
        filhos.push(f);
        continue;
      }
      const partes = f.type === "list" ? partirNosCodigos(f) : [f];
      // A primeira parte da lista de dentro ainda é deste item.
      if (!partido && partes[0].type === "list") filhos.push(partes.shift() as List);
      porItem();
      fechar();
      partido = true;
      saida.push(...partes);
    }
    porItem();
  }
  fechar();
  return saida;
}

function pedacoDeTexto(texto: string, marcas: MarcaDeFora[], destaques: Pick<TextoDeFora, "riscado" | "marcaTexto">): PedacoDeFora {
  return { tipo: "texto", texto, ...(marcas.length ? { marcas } : {}), ...destaques };
}

/** O nome do arquivo de um endereço. */
function nomeDoEndereco(url: string): string {
  if (!url || url.startsWith("data:")) return "";
  return url.split(/[?#]/)[0].split(/[\\/]/).pop() ?? "";
}

function decodificar(s: string): string {
  try {
    return decodeURIComponent(s);
  } catch {
    return s;
  }
}

/** O texto do link é o próprio endereço (então nada se perde)? */
function mesmoEndereco(texto: string, endereco: string): boolean {
  const limpo = (s: string) => s.trim().replace(/^mailto:/i, "").replace(/^https?:\/\//i, "").replace(/^www\./i, "").replace(/\/$/, "").toLowerCase();
  const t = limpo(texto);
  const e = limpo(endereco);
  // O DOI escrito como link (texto "10.1000/abc", endereço "https://doi.org/10.1000/abc"): o texto é o fim do endereço, e o endereço se refaz dele.
  return t === e || (t.length >= 6 && /^10\.\d{4,}\//.test(t) && e.endsWith(`/${t}`));
}

