// O documento de prova: monta as chamadas e as referências com o motor de
// citações do Apud e compara com o gabarito da norma. Usado pelo comando
// "npm run prova" e pelos testes.
//
// O texto do documento de prova está em documento-de-prova.md, com as citações
// escritas numa forma curta ([@silva2019, p. 15]); as referências estão em
// referencias.json, no formato do .apud. Aqui os dois viram um trabalho do
// Apud (o mesmo modelo que o editor grava), que passa pelo motor de citações e
// pelo conversor de verdade.

import { aberturaDe, comAbertura, comTexto, ehFimDaAbertura } from "../src/documento/lista";
import type { BlocoDaAbertura, TipoDaAbertura } from "../src/documento/modelo";
import { naListaDoTrabalho } from "../src/forma/abertura-na-lista";
import { comOTituloQueSaia } from "../src/forma/titulo-do-comeco";
import { textoDe } from "../src/documento/lista";
import type { Documento } from "../src/documento/modelo";
import type { DocumentoDeAntes } from "../src/forma/abertura-na-lista";
import { createHash } from "node:crypto";
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import type { NodeCompiler } from "@myriaddreamin/typst-ts-node-compiler";
import { criarCompiladorDeTeste } from "./compilador-de-teste";
import { criarMotor, citacoesDoTexto, origemDasCitacoes } from "../src/citacoes/motor";
import { doProcessador } from "../src/conversor/com-lista";
import { escaparTexto, pedacosParaTypst, referenciaParaTypst } from "../src/conversor/typst";
import { montarLista, type PedacoDaLista, type ReferenciaPronta } from "../src/citacoes/lista";
import { arquivosDasImagens } from "../src/conversor/elementos";
import { pedidoNoModelo } from "../src/forma/abertura";
import { formatarMensagem, type PerfilResolvido } from "../src/perfis";
import { conferirModelos, type Arquivo } from "../src/modelos/conferir";
import { valorEfetivo } from "../src/modelos/herdar";
import { normaDoTrabalho, type NormaDoTrabalho } from "../src/modelos/norma";
import type { ModeloResolvido, ValorNoModelo } from "../src/modelos/tipos";
import { regraDeCitacao } from "../src/modelos/citacoes";
import {
  aberturaVazia,
  documentoVazio,
  ehBlocoSolto,
  especieDaFigura,
  type Bloco,
  type Citacao,
  type Imagem,
  type ItemDeLista,
  type Localizador,
  type ObraCitada,
  type Referencia,
  type Trecho,
} from "../src/documento/modelo";
import type { AlinhamentoDaCelula, TamanhoDoEspaco } from "../src/documento/modelo";
import { conferirGrade, type GradeDaTabela } from "../src/documento/tabela";
import { estiloPronto, importarEstilo, type EstiloImportado } from "../src/citacoes/estilo-importado";
import { comDadosDaInstituicao, comEstiloImportado, escreverArquivoDeModelo, modeloAPartirDe } from "../src/modelos/arquivo-de-modelo";
import { propriedade } from "../src/modelos/elementos";
import type { Modelo } from "../src/modelos/tipos";

export const PASTA_TESTES = join(import.meta.dirname, "..", "testes");
export const PASTA_PROVA = join(PASTA_TESTES, "prova");

function lerPasta(pasta: string, extensao: string): Arquivo[] {
  return readdirSync(pasta)
    .filter((n) => n.endsWith(extensao))
    .map((nome) => ({ nome, conteudo: readFileSync(join(pasta, nome), "utf8") }));
}

export const PASTA_MODELOS = join(import.meta.dirname, "..", "modelos");

const estilos = () => lerPasta(join(PASTA_MODELOS, "estilos"), ".csl");

/**
 * Lê e confere os modelos da pasta modelos/ (e os exemplos); devolve o modelo
 * do arquivo pedido ("abnt.txt", "apa.txt" ou o exemplo da universidade).
 */
export function carregarModelo(arquivo: string): ModeloResolvido {
  const exemplos = lerPasta(join(PASTA_MODELOS, "exemplos"), ".txt");
  const resultados = conferirModelos([...lerPasta(PASTA_MODELOS, ".txt"), ...exemplos]);
  const r = resultados.find((x) => x.arquivo === arquivo);
  if (!r?.resolvido) {
    const erros = r?.mensagens.map(formatarMensagem).join("\n") ?? "arquivo não encontrado";
    throw new Error(`o modelo ${arquivo} tem erros:\n${erros}`);
  }
  return r.resolvido;
}

/** O modelo, as regras de citação (na forma que o motor lê) e o CSL ajustado. */
export function carregarPerfil(arquivo: string): { modelo: ModeloResolvido; perfil: PerfilResolvido; csl: string } {
  const { modelo, perfil, csl } = carregarNorma(arquivo);
  return { modelo, perfil, csl };
}

// ---------------------------------------------------------------------------
// Os estilos reais do Zotero (testes/estilos, 4a-3)

export const PASTA_DOS_ESTILOS_DO_ZOTERO = join(PASTA_TESTES, "estilos");

/** O texto de um estilo do Zotero guardado em testes/estilos ("apa.csl", "dependentes/…"). */
export const estiloDoZotero = (arquivo: string) => readFileSync(join(PASTA_DOS_ESTILOS_DO_ZOTERO, arquivo), "utf8");

/** Os estilos do Apud (modelos/estilos), para montar a norma. */
export const estilosDoApud = () => estilos();

/**
 * Um modelo da pessoa feito a partir de um modelo do Apud ("apa.txt"), com um
 * estilo do Zotero importado (e o pai, num dependente), como a 4b vai fazer:
 * o arquivo .apudmodelo e o modelo conferido e somado.
 */
export function modeloComEstiloDoZotero(base: string, estilo: string, pai?: string, nome = "Revista de teste", regras: Record<string, string> = {}): { arquivo: string; modelo: ModeloResolvido } {
  const importado = importarEstilo(estiloDoZotero(estilo), pai ? estiloDoZotero(pai) : undefined);
  if (!importado.ok) throw new Error(importado.erro);
  return modeloComEstilo(base, importado.estilo, nome, regras);
}

/**
 * Um modelo da pessoa feito a partir de um modelo do Apud ("abnt.txt"), com um
 * estilo pronto (14a-2: "vancouver-nlm.csl", "ieee.csl"), como a 14b vai fazer
 * pela tela: o modelo guarda uma cópia do estilo (e do pai), como guarda o
 * estilo de uma revista.
 */
export function modeloComEstiloPronto(base: string, estilo: string, nome = "ABNT com estilo pronto", regras: Record<string, string> = {}): { arquivo: string; modelo: ModeloResolvido } {
  const pronto = estiloPronto(estilo, estilos());
  if (typeof pronto === "string") throw new Error(pronto);
  return modeloComEstilo(base, pronto, nome, regras);
}

function modeloComEstilo(base: string, importado: EstiloImportado, nome: string, regras: Record<string, string>): { arquivo: string; modelo: ModeloResolvido } {
  // As regras de Citações e referências que o modelo escreve (as mudanças por cima do estilo).
  const citacoes = new Map<string, ValorNoModelo>();
  for (const [regra, texto] of Object.entries(regras)) {
    const lido = regraDeCitacao(regra)?.tipo.ler(texto, regra);
    if (!lido?.ok) throw new Error(`a regra “${regra}” não aceita “${texto}”`);
    citacoes.set(regra, { valor: lido.valor, texto: lido.texto, origem: "teste", situacao: { tipo: "confirmada" }, de: nome });
  }
  const diferencas = citacoes.size ? new Map([["citacoes", citacoes]]) : undefined;
  const m = comEstiloImportado(modeloAPartirDe(carregarModelo(base), nome, { codigo: "m-0e0e0e0e0e0e", data: "01/12/2026", diferencas }), importado);
  const arquivo = escreverArquivoDeModelo(m);
  const exemplos = lerPasta(join(PASTA_MODELOS, "exemplos"), ".txt");
  const r = conferirModelos([...lerPasta(PASTA_MODELOS, ".txt"), ...exemplos], [{ nome: `${nome}.apudmodelo`, conteudo: arquivo }]).find((x) => x.arquivo === `${nome}.apudmodelo`)!;
  if (!r.resolvido) throw new Error(`o modelo com o estilo ${importado.nome} tem erros:\n${r.mensagens.map(formatarMensagem).join("\n")}`);
  return { arquivo, modelo: r.resolvido };
}

/**
 * Um modelo da pessoa (em .apudmodelo) conferido e somado sobre os modelos
 * desta pasta, pronto para um trabalho: a norma, com as escolhas dele.
 */
export function normaDoModeloDaPessoa(m: Modelo, ajustes: Record<string, string> = {}): NormaDoTrabalho {
  const nome = `${m.identificacao.nome}.apudmodelo`;
  const r = conferirModelos(lerPasta(PASTA_MODELOS, ".txt"), [{ nome, conteudo: escreverArquivoDeModelo(m) }]).find((x) => x.arquivo === nome)!;
  if (!r.resolvido) throw new Error(`o modelo ${m.identificacao.nome} tem erros:\n${r.mensagens.map(formatarMensagem).join("\n")}`);
  const norma = normaDoTrabalho(r.resolvido, estilos(), ajustes);
  if (norma.problemas.length) throw new Error(norma.problemas.map(formatarMensagem).join("\n"));
  return norma;
}

/**
 * O modelo de uma universidade feito a partir da ABNT (4a-4, decisão 5): a
 * logo (a de testes/trabalho-de-teste) no alto da capa e os dados da
 * instituição, como a 4b vai fazer pelas telas.
 */
export function modeloDaUniversidadeComLogo(): Modelo {
  const nome = "ABNT – Universidade com logo";
  const lido = propriedade("abertura.capa", "peças do topo")!.tipo.ler("logo, instituição, curso, autor", "peças do topo");
  if (!lido.ok) throw new Error(lido.erro);
  const topo: ValorNoModelo = { valor: lido.valor, texto: lido.texto, origem: "Manual da universidade (teste)", situacao: { tipo: "confirmada" }, de: nome };
  const m = modeloAPartirDe(carregarModelo("abnt.txt"), nome, { codigo: "m-10a010a010a0", data: "01/12/2026", diferencas: new Map([["abertura.capa", new Map([["peças do topo", topo]])]]) });
  const logo = imagemDoDisco(join(PASTA_TESTES, "trabalho-de-teste", "logo-universidade.png"), "logo-universidade.png");
  return comDadosDaInstituicao(m, { instituicao: "Universidade com Logo", cidade: "Itajaí", logo });
}

/**
 * 3n-2a: um modelo da pessoa feito a partir de uma norma, com regras próprias
 * (o elemento, a propriedade e o valor escrito, como no Editor de modelo). É o
 * jeito de testar o valor de uma regra que a norma fixa.
 */
export function modeloDaPessoaCom(base: string, nome: string, regras: [elemento: string, propriedade: string, valor: string][]): Modelo {
  const diferencas = new Map<string, Map<string, ValorNoModelo>>();
  for (const [el, nomeDaRegra, texto] of regras) {
    const lido = propriedade(el, nomeDaRegra)!.tipo.ler(texto, nomeDaRegra);
    if (!lido.ok) throw new Error(lido.erro);
    const valor: ValorNoModelo = { valor: lido.valor, texto: lido.texto, origem: "Manual da faculdade (teste)", situacao: { tipo: "confirmada" }, de: nome };
    diferencas.set(el, (diferencas.get(el) ?? new Map()).set(nomeDaRegra, valor));
  }
  return modeloAPartirDe(carregarModelo(base), nome, { codigo: "m-3a2a3a2a3a2a", data: "08/12/2026", diferencas });
}

/**
 * 3n-1a: um modelo da pessoa feito a partir da ABNT com a imagem de fundo (o
 * papel timbrado), como o Editor de modelo faz. A imagem é a logo de
 * testes/trabalho-de-teste (o desenho não importa: só o lugar dela na página).
 */
export function modeloComImagemDeFundo(): Modelo {
  const m = modeloAPartirDe(carregarModelo("abnt.txt"), "ABNT – Papel timbrado", { codigo: "m-3a1a3a1a3a1a", data: "07/12/2026", diferencas: new Map() });
  const imagemDeFundo = imagemDoDisco(join(PASTA_TESTES, "trabalho-de-teste", "logo-universidade.png"), "papel-timbrado.png");
  return comDadosDaInstituicao(m, { imagemDeFundo });
}

/** A norma de um modelo com um estilo do Zotero importado, com as escolhas de um trabalho. */
export function normaComEstiloDoZotero(base: string, estilo: string, pai?: string, regras: Record<string, string> = {}, ajustes: Record<string, string> = {}): NormaDoTrabalho {
  const norma = normaDoTrabalho(modeloComEstiloDoZotero(base, estilo, pai, undefined, regras).modelo, estilos(), ajustes);
  if (norma.problemas.length) throw new Error(norma.problemas.map(formatarMensagem).join("\n"));
  return norma;
}

/** A norma com as escolhas de um trabalho (escolhas do autor). Escolha com erro para o teste. */
export function carregarNorma(arquivo: string, ajustes: Record<string, string> = {}, idioma?: string): NormaDoTrabalho {
  const norma = normaDoTrabalho(carregarModelo(arquivo), estilos(), ajustes, idioma);
  if (norma.problemas.length) throw new Error(norma.problemas.map(formatarMensagem).join("\n"));
  return norma;
}

/** O que o trabalho.json de um artigo de teste (testes/artigos) diz sobre a norma. */
export interface NormaDoArtigo {
  /** O modelo da pasta modelos ("abnt.txt", "apa.txt"). */
  norma: string;
  /** Desde a 14a-2: um estilo pronto ("vancouver-nlm.csl"); o trabalho usa um modelo da pessoa feito do modelo acima, com o estilo. */
  estilo?: string;
  /** O nome desse modelo da pessoa. */
  modelo?: string;
  /** As escolhas do autor. */
  ajustes?: Record<string, string>;
}

/** A norma de um artigo de teste e o modelo que o .apud guarda (sem as escolhas, que ficam em ajustes). */
export function normaDoArtigo(t: NormaDoArtigo): { norma: NormaDoTrabalho; modelo: ModeloResolvido } {
  if (!t.estilo) return { norma: carregarNorma(t.norma, t.ajustes ?? {}), modelo: carregarNorma(t.norma).modelo };
  const { modelo } = modeloComEstiloPronto(t.norma, t.estilo, t.modelo ?? `${t.norma} com ${t.estilo}`);
  const norma = normaDoTrabalho(modelo, estilos(), t.ajustes ?? {});
  if (norma.problemas.length) throw new Error(norma.problemas.map(formatarMensagem).join("\n"));
  return { norma, modelo };
}

// ---------------------------------------------------------------------------
// O texto do documento de prova: da forma curta para o modelo do Apud

const CHAVE = "[\\p{L}\\p{N}_-]+";

/** "p. 15" vira página 15; "local. 7" vira outro localizador. */
function lerLocalizador(texto: string): Localizador {
  const m = texto.trim().match(/^(\S+)\s+(.+)$/);
  if (!m) return { tipo: "outro", rotulo: "", valor: texto.trim() };
  return m[1] === "p." ? { tipo: "pagina", valor: m[2] } : { tipo: "outro", rotulo: m[1], valor: m[2] };
}

function lerObra(trecho: string): ObraCitada | undefined {
  const partes = trecho.trim().match(new RegExp(`^@(${CHAVE})(?:\\s*,\\s*(.*))?$`, "u"));
  if (!partes) return undefined;
  const obra: ObraCitada = { referencia: partes[1] };
  const localizador: string[] = [];
  for (const pedaco of (partes[2] ?? "").split(/,\s*/).filter(Boolean)) {
    if (pedaco === "+grifo") obra.grifo = true;
    else if (pedaco === "+tradução") obra.traducao = true;
    else localizador.push(pedaco);
  }
  if (localizador.length) obra.localizador = lerLocalizador(localizador.join(", "));
  return obra;
}

/** Tira o "+direta" (citação direta) de dentro da forma curta. */
function tirarDireta(texto: string): { resto: string; direta: boolean } {
  const partes = texto.split(/\s*,\s*/);
  const resto = partes.filter((p) => p.trim() !== "+direta");
  return { resto: resto.join(", "), direta: resto.length < partes.length };
}

/**
 * Lê um parágrafo com citações na forma curta e devolve os trechos do modelo,
 * com a escrita original de cada citação (a chave do gabarito):
 *   [@chave, p. 15]  [@a; @b]  @chave  @chave [p. 4]  [@chave, p. 15, +grifo]
 *   [Autor, ano apud @chave, p. 3]  [sem referência: texto]
 * "+direta" marca a citação direta: [@chave, p. 15, +direta], @chave [+direta].
 */
export function lerTextoComCitacoes(texto: string): { trechos: Trecho[]; escritas: string[] } {
  const achadas: Array<{ inicio: number; fim: number; citacao: Citacao }> = [];
  for (const m of texto.matchAll(/\[([^\[\]]+)\]/g)) {
    const { resto: dentro, direta } = tirarDireta(m[1]);
    let citacao: Citacao | undefined;
    const semReferencia = dentro.match(/^sem referência:\s*(.+)$/);
    const apud = dentro.match(new RegExp(`^(.+?)\\s+apud\\s+(@${CHAVE}(?:\\s*,.*)?)$`, "u"));
    if (semReferencia) {
      citacao = { tipo: "sem-referencia", texto: semReferencia[1].trim() };
    } else if (apud) {
      const obra = lerObra(apud[2]);
      if (obra) citacao = { tipo: "apud", original: apud[1].trim(), obra };
    } else if (dentro.trim().startsWith("@")) {
      const obras = dentro.split(";").map(lerObra);
      if (obras.every((o): o is ObraCitada => o !== undefined)) citacao = { tipo: "parenteses", obras };
    }
    if (citacao && direta && citacao.tipo !== "sem-referencia") citacao.direta = true;
    if (citacao) achadas.push({ inicio: m.index!, fim: m.index! + m[0].length, citacao });
  }
  for (const m of texto.matchAll(new RegExp(`(?<![\\w@])@(${CHAVE})(?: \\[([^\\[\\]]+)\\])?`, "gu"))) {
    if (achadas.some((a) => m.index! >= a.inicio && m.index! < a.fim)) continue;
    const obra: ObraCitada = { referencia: m[1] };
    const { resto, direta } = tirarDireta(m[2] ?? "");
    if (resto) obra.localizador = lerLocalizador(resto);
    achadas.push({ inicio: m.index!, fim: m.index! + m[0].length, citacao: { tipo: "narrativa", obra, ...(direta && { direta }) } });
  }
  achadas.sort((a, b) => a.inicio - b.inicio);
  const trechos: Trecho[] = [];
  const escritas: string[] = [];
  let cursor = 0;
  for (const a of achadas) {
    if (a.inicio > cursor) trechos.push({ texto: texto.slice(cursor, a.inicio) });
    trechos.push({ citacao: a.citacao });
    escritas.push(texto.slice(a.inicio, a.fim));
    cursor = a.fim;
  }
  if (cursor < texto.length) trechos.push({ texto: texto.slice(cursor) });
  return { trechos, escritas };
}

/**
 * O documento de prova como trabalho do Apud, com a citação longa, a nota de
 * rodapé, a figura e a tabela (fase 3, parte 2) e os dados do trabalho e a
 * abertura (capa, folha de rosto, página de título, resumos, sumário...) de
 * abertura.json (fase 3, parte 4).
 */
export function documentoDeProva(): { documento: DocumentoDeAntes; escritas: string[] } {
  const r = documentoDoTexto(
    readFileSync(join(PASTA_PROVA, "documento-de-prova.md"), "utf8"),
    JSON.parse(readFileSync(join(PASTA_PROVA, "referencias.json"), "utf8")) as Referencia[],
    PASTA_PROVA,
  );
  const { dados, abertura } = JSON.parse(readFileSync(join(PASTA_PROVA, "abertura.json"), "utf8")) as Pick<DocumentoDeAntes, "dados" | "abertura">;
  return { ...r, documento: { ...r.documento, dados, abertura } };
}

/**
 * Um trabalho de testes/artigos como documento do Apud: o texto e as fontes
 * da pasta, as imagens dela e, quando houver um abertura.json (6c), os dados
 * do trabalho e a Abertura. O tipo do trabalho.json vale por último.
 */
export function documentoDoArtigo(dir: string): { documento: DocumentoDeAntes; escritas: string[] } {
  const trabalho = JSON.parse(readFileSync(join(dir, "trabalho.json"), "utf8")) as { tipo?: DocumentoDeAntes["dados"]["tipo"] };
  const r = documentoDoTexto(
    readFileSync(join(dir, "artigo.md"), "utf8"),
    JSON.parse(readFileSync(join(dir, "referencias.json"), "utf8")) as Referencia[],
    dir,
  );
  let documento = r.documento;
  if (existsSync(join(dir, "abertura.json"))) {
    const { dados, abertura } = JSON.parse(readFileSync(join(dir, "abertura.json"), "utf8")) as Pick<DocumentoDeAntes, "dados" | "abertura">;
    documento = { ...documento, dados, abertura };
  }
  if (trabalho.tipo) documento.dados = { ...documento.dados, tipo: trabalho.tipo };
  return { ...r, documento };
}

/**
 * O documento com a Abertura que um trabalho começado nesta norma teria: só
 * os elementos que o modelo pede ("existe: sim"). O documento de prova e o
 * trabalho de teste têm na Abertura os elementos das duas normas (capa e
 * página de título); desde a paridade entre as normas (29/11/2026), tudo o
 * que está na Abertura sai em qualquer norma, então cada caso fica só com os
 * da sua norma, como antes. O caso da paridade não passa por aqui. O título no
 * começo do texto (R14h) também é o da norma: entra na APA e sai na ABNT.
 */
export function comoNaNorma(doc: DocumentoDeAntes | Documento, modelo: ModeloResolvido): Documento {
  const pede = pedidoNoModelo(modelo);
  // Já na lista (um trabalho lido de um .apud): sai cada peça que a norma não pede, com a quebra de antes dela.
  if (!("abertura" in doc)) {
    const abertura = aberturaDe(doc);
    const fica = abertura.map((b) => b.tipo === "quebra" || ehFimDaAbertura(b) || ehBlocoSolto(b as BlocoDaAbertura) || pede(b.tipo as TipoDaAbertura));
    const lista = abertura.filter((b, i) => fica[i] && !(b.tipo === "quebra" && !fica[i + 1]));
    while (lista[0]?.tipo === "quebra") lista.shift();
    const semTitulo = comTexto(comAbertura(doc, lista), textoDe(doc).filter((b) => !(b.tipo === "titulo" && b.doTrabalho)));
    return comOTituloQueSaia(semTitulo, modelo, undefined);
  }
  return naLista(comoNaNormaDeAntes(doc, modelo), modelo);
}

/** O mesmo que comoNaNorma, sem passar para a lista: o documento fica na forma de antes, com a Abertura à parte. */
export function comoNaNormaDeAntes(doc: DocumentoDeAntes, modelo: ModeloResolvido): DocumentoDeAntes {
  const pede = pedidoNoModelo(modelo);
  // Os blocos soltos (a página em branco, 3n-1b) são da pessoa: nenhuma norma os pede, e eles ficam.
  return { ...doc, abertura: { ...doc.abertura, blocos: doc.abertura.blocos.filter((b) => ehBlocoSolto(b) || pede(b.tipo)) } };
}

/**
 * O documento de prova (escrito na forma de antes da R3g-1: a Abertura à
 * parte) na lista do trabalho, pela mesma conversão dos arquivos até a 48. Os
 * gabaritos que saem iguais mostram que a conversão e o motor novo dão o mesmo
 * PDF, o mesmo Word e o mesmo Markdown.
 */
export const naLista = (doc: DocumentoDeAntes, modelo: ModeloResolvido): Documento => naListaDoTrabalho(doc, modelo);

/** Uma imagem do disco no formato do .apud: o código vem do conteúdo, e a largura e a altura do cabeçalho do PNG. */
export function imagemDoDisco(caminho: string, nome: string): Imagem {
  const dados = readFileSync(caminho);
  const formato = nome.endsWith(".png") ? "png" : nome.match(/\.jpe?g$/) ? "jpeg" : nome.endsWith(".svg") ? "svg" : nome.endsWith(".gif") ? "gif" : "webp";
  const png = formato === "png" && dados.length > 24 ? { largura: dados.readUInt32BE(16), altura: dados.readUInt32BE(20) } : {};
  return { id: createHash("sha256").update(dados).digest("hex").slice(0, 16), formato, dados: dados.toString("base64"), ...png, nome };
}

/**
 * Entrega as imagens das figuras ao compilador do Typst (em node). O motor
 * procura cada imagem na pasta de trabalho do compilador (raiz).
 */
export function mapearImagens(compilador: NodeCompiler, doc: Documento, raiz = process.cwd(), modelo?: ModeloResolvido) {
  for (const a of arquivosDasImagens(doc, modelo)) compilador.mapShadow(join(raiz, a.caminho), Buffer.from(a.dados));
}

/** O tamanho do "::: espaço": "2", "meia", "1,5" ou "6 pt" (sem nada, 1 linha). */
function tamanhoEscrito(argumento: string | undefined): TamanhoDoEspaco {
  const a = (argumento ?? "").trim().toLowerCase();
  if (a.endsWith("pt")) return { pontos: Number(a.replace(/\s*pt$/, "").replace(",", ".")) };
  if (a === "meia") return { linhas: 0.5 };
  return { linhas: Number(a.replace(",", ".")) || 1 };
}

/**
 * Um texto na forma curta (como o documento de prova) e as referências viram
 * um trabalho do Apud. Figuras pedem a pasta onde estão as imagens.
 *   ^[texto]                          nota de rodapé
 *   ::: citação-longa ... :::         citação longa (desde a 3m-1, uma linha em branco separa os parágrafos)
 *   ::: espaço 2 / :::                o Espaço entre blocos, em linhas (de 1 a 5; desde a 3m-1);
 *                                     desde a 4a-1, também "::: espaço meia /", "1,5" e "6 pt"
 *   ::: figura                        com "título:", "imagem:", "fonte:" e, se quiser,
 *                                     "nota:", "largura:" (60%) e "espécie:" (gráfico, quadro)
 *   ::: tabela                        com "título:", "dados:" (| a | b | ; | c | d |, a
 *                                     primeira linha é o cabeçalho), "fonte:" e "nota:" e, se quiser,
 *                                     "espécie: quadro" e "larguras:" (30, 70: % da largura do texto)
 *   ::: quebra / :::                  quebra de página posta pela pessoa
 *   1. item                           lista em sequência (a lista com "- " não é)
 *     + texto                         embaixo de um item: o parágrafo seguinte do mesmo item (desde a 3m-1)
 * A fonte "Elaborado pelo próprio autor" vira a caixa "fonte própria".
 */
/**
 * A grade de uma tabela na forma curta: | a | b | ; | c | d |, uma linha por
 * ";". Desde a 3f, dentro da célula: {2 colunas} e {3 linhas} (a célula junta
 * as de lado e as de baixo, que se escrevem vazias), {à direita} e
 * {centralizado} e {pela vírgula} (o alinhamento só dela); {fio embaixo} depois da linha põe um
 * fio embaixo dela. **negrito** e *itálico* valem dentro da célula.
 */
export function gradeDaFormaCurta(dados: string, cabecalho = 1, celula: (texto: string) => Trecho[] = textoComMarcas): GradeDaTabela {
  const juncoes: NonNullable<GradeDaTabela["juncoes"]> = [];
  const alinhamentos: NonNullable<GradeDaTabela["alinhamentos"]> = [];
  const fios: number[] = [];
  const linhas = dados
    .split(";")
    .map((l) => l.trim())
    .filter(Boolean)
    .map((l, i) => {
      const fio = /\{fio embaixo\}\s*$/.test(l);
      if (fio) fios.push(i);
      return l.replace(/\{fio embaixo\}\s*$/, "").trim().replace(/^\|/, "").replace(/\|$/, "").split("|").map((x, k) => {
        let resto = x.trim();
        let colunas = 1;
        let quantas = 1;
        for (const m of resto.matchAll(/\{(\d+) (colunas|linhas)\}/g)) {
          if (m[2] === "colunas") colunas = Number(m[1]);
          else quantas = Number(m[1]);
        }
        const alinhamento = resto.match(/\{(à direita|centralizado|à esquerda|pela vírgula)\}/)?.[1] as AlinhamentoDaCelula | undefined;
        resto = resto.replace(/\{[^}]*\}/g, "").trim();
        if (colunas * quantas > 1) juncoes.push({ linha: i, coluna: k, linhas: quantas, colunas });
        if (alinhamento) alinhamentos.push({ linha: i, coluna: k, alinhamento });
        return celula(resto);
      });
    });
  // O ";" separa as linhas: um ";" dentro da célula (uma citação de duas obras) quebraria a linha sem aviso.
  if (linhas.some((l) => l.length !== linhas[0].length)) throw new Error(`a tabela “${dados.slice(0, 40)}…” tem linhas com números diferentes de células (um “;” dentro de uma célula?)`);
  const grade: GradeDaTabela = { linhas, cabecalho, ...(juncoes.length ? { juncoes } : {}), ...(alinhamentos.length ? { alinhamentos } : {}), ...(fios.length ? { fios } : {}) };
  const erro = conferirGrade(grade);
  if (erro) throw new Error(`a tabela “${dados.slice(0, 40)}…” está errada: ${erro}`);
  return grade;
}

/** **negrito** e *itálico* num texto simples (a célula da forma curta). */
function textoComMarcas(t: string): Trecho[] {
  const partes: Trecho[] = [];
  let resto = t;
  for (let m = resto.match(/\*\*([^*]+)\*\*|\*([^*]+)\*/); m; m = resto.match(/\*\*([^*]+)\*\*|\*([^*]+)\*/)) {
    if (m.index) partes.push({ texto: resto.slice(0, m.index) });
    partes.push({ texto: m[1] ?? m[2], marcas: [m[1] ? "negrito" : "italico"] });
    resto = resto.slice(m.index! + m[0].length);
  }
  if (resto) partes.push({ texto: resto });
  return partes;
}

export function documentoDoTexto(
  textoCompleto: string,
  referencias: Referencia[],
  pastaDasImagens?: string,
): { documento: DocumentoDeAntes; escritas: string[] } {
  const md = textoCompleto.replace(/<!--[\s\S]*?-->/g, "").replace(/^\s*---\n[\s\S]*?\n---\n/, "");
  const blocos: Bloco[] = [];
  const imagens: Imagem[] = [];
  const escritas: string[] = [];
  const citacoes = (s: string): Trecho[] => {
    const r = lerTextoComCitacoes(s);
    escritas.push(...r.escritas);
    return r.trechos;
  };
  // As notas ^[...] viram trechos de nota, e [[ref:código]] a referência cruzada
  // à figura ou tabela com esse código (etapa 3g); o resto passa pelas citações.
  const texto = (s: string): Trecho[] => {
    const trechos: Trecho[] = [];
    let cursor = 0;
    const limpo = s.trim();
    for (const m of limpo.matchAll(/\^\[([^\]]*)\]|\[\[ref:([A-Za-z0-9_-]+)\]\]/g)) {
      trechos.push(...citacoes(limpo.slice(cursor, m.index)));
      if (m[2]) trechos.push({ referenciaCruzada: { alvo: m[2] } });
      else trechos.push({ nota: { trechos: [{ texto: m[1].trim() }] } });
      cursor = m.index! + m[0].length;
    }
    trechos.push(...citacoes(limpo.slice(cursor)));
    return trechos.filter((t) => !("texto" in t) || t.texto);
  };
  const campos = (linhas: string[]) =>
    Object.fromEntries(linhas.map((l) => l.match(/^([^:]+):\s*(.*)$/)).filter((m): m is RegExpMatchArray => !!m).map((m) => [m[1].trim(), m[2].trim()]));
  const identificacao = (c: Record<string, string>) => {
    const propria = /^elaborad[ao] pel[ao] próprio autor/i.test(c["fonte"] ?? "");
    return {
      titulo: texto(c["título"] ?? ""),
      fonte: propria ? [] : texto(c["fonte"] ?? ""),
      ...(propria ? { fontePropria: true as const } : {}),
      ...(c["nota"] ? { nota: texto(c["nota"]) } : {}),
    };
  };
  let paragrafo: string[] = [];
  let lista: ItemDeLista[] | null = null;
  let sequencia = false;
  let bloco: { tipo: string; argumento?: string; linhas: string[] } | null = null;
  const fechar = () => {
    if (paragrafo.length) blocos.push({ tipo: "paragrafo", trechos: texto(paragrafo.join(" ")) });
    if (lista) blocos.push({ tipo: "lista", sequencia, itens: lista });
    paragrafo = [];
    lista = null;
  };
  const fecharBloco = (b: { tipo: string; argumento?: string; linhas: string[] }) => {
    // Desde a 3m-1: uma linha em branco dentro do bloco separa os parágrafos da citação (uma lei, com o artigo e os parágrafos).
    if (b.tipo === "citação-longa") {
      const paragrafos = b.linhas.join("\n").split(/\n\s*\n/).map((p) => texto(p.split("\n").join(" ")));
      blocos.push({ tipo: "citacaoLonga", paragrafos });
    }
    if (b.tipo === "referências") blocos.push({ tipo: "referencias" });
    if (b.tipo === "quebra") blocos.push({ tipo: "quebra" });
    if (b.tipo === "espaço") blocos.push({ tipo: "espaco", ...tamanhoEscrito(b.argumento) });
    if (b.tipo === "figura") {
      const c = campos(b.linhas);
      if (!pastaDasImagens) throw new Error("a figura precisa da pasta das imagens");
      const imagem = imagemDoDisco(join(pastaDasImagens, c["imagem"]), c["imagem"]);
      if (!imagens.some((i) => i.id === imagem.id)) imagens.push(imagem);
      // Gráfico e quadro como os arquivos antigos guardam; as outras espécies pelo nome do modelo (3n-2a).
      const especie = c["espécie"] === "gráfico" ? "grafico" : c["espécie"] === "quadro" ? "quadro" : especieDaFigura(c["espécie"]);
      const largura = c["largura"] ? parseFloat(c["largura"]) : undefined;
      blocos.push({ tipo: "figura", ...(c["id"] ? { id: c["id"] } : {}), imagem: imagem.id, ...(especie ? { especie } : {}), ...(largura ? { largura } : {}), ...identificacao(c) });
    }
    if (b.tipo === "tabela") {
      const c = campos(b.linhas);
      // As células passam pelas citações e notas, como antes, e depois pelo **negrito** e *itálico* (3f).
      const celula = (x: string) => texto(x).flatMap((t) => ("texto" in t && !t.marcas ? textoComMarcas(t.texto) : [t]));
      // Desde a 3l-1: "espécie: quadro" (o Quadro feito como tabela) e "larguras: 30, 70" (em % da largura do texto).
      const grade = gradeDaFormaCurta(c["dados"] ?? "", Number(c["cabeçalho"] ?? 1), celula);
      const larguras = c["larguras"] ? c["larguras"].split(",").map((x) => parseFloat(x.replace("%", "").trim())) : undefined;
      if (larguras) {
        const erro = conferirGrade({ ...grade, larguras });
        if (erro) throw new Error(`as larguras da tabela “${c["título"] ?? ""}” estão erradas: ${erro}`);
      }
      const especie = c["espécie"] === "quadro" ? ("quadro" as const) : undefined;
      blocos.push({ tipo: "tabela", ...(c["id"] ? { id: c["id"] } : {}), ...grade, ...(larguras ? { larguras } : {}), ...(especie ? { especie } : {}), ...identificacao(c) });
    }
    // Etapa 3g: o começo de um apêndice ou anexo ("título: ...") e o glossário (uma linha "Termo: definição" por termo).
    if (b.tipo === "apêndice" || b.tipo === "anexo") {
      blocos.push({ tipo: b.tipo === "apêndice" ? "apendice" : "anexo", trechos: texto(campos(b.linhas)["título"] ?? "") });
    }
    if (b.tipo === "glossário") {
      const termos = b.linhas
        .filter((l) => l.trim())
        .map((l) => {
          const i = l.indexOf(":");
          return { termo: [{ texto: (i < 0 ? l : l.slice(0, i)).trim() }], definicao: i < 0 ? [] : texto(l.slice(i + 1)) };
        });
      blocos.push({ tipo: "glossario", termos });
    }
  };
  for (const linha of md.split("\n")) {
    if (bloco) {
      if (linha.trim() === ":::") {
        fecharBloco(bloco);
        bloco = null;
      } else bloco.linhas.push(linha.trim());
      continue;
    }
    const abertura = linha.match(/^:::\s*(\S+)(?:\s+(\S+))?/);
    const titulo = linha.match(/^(#{1,5})\s+(.*)$/);
    const item = linha.match(/^(\s*)(-|\d+\.)\s+(.*)$/);
    const maisDoItem = lista?.length ? linha.match(/^\s+\+\s+(.*)$/) : null;
    if (abertura) {
      fechar();
      bloco = { tipo: abertura[1], ...(abertura[2] ? { argumento: abertura[2] } : {}), linhas: [] };
    } else if (titulo) {
      fechar();
      blocos.push({ tipo: "titulo", nivel: titulo[1].length as 1 | 2 | 3 | 4 | 5, trechos: texto(titulo[2]) });
    } else if (maisDoItem) {
      // O parágrafo seguinte do último item (do último subitem, se houver), etapa 3m-1.
      let alvo = lista![lista!.length - 1];
      while (alvo.subitens?.length) alvo = alvo.subitens[alvo.subitens.length - 1];
      (alvo.maisParagrafos ??= []).push(texto(maisDoItem[1]));
    } else if (item) {
      if (paragrafo.length) {
        blocos.push({ tipo: "paragrafo", trechos: texto(paragrafo.join(" ")) });
        paragrafo = [];
      }
      if (!lista) sequencia = item[2] !== "-";
      lista ??= [];
      const novo: ItemDeLista = { trechos: texto(item[3]) };
      if (item[1].length >= 2 && lista.length) (lista[lista.length - 1].subitens ??= []).push(novo);
      else lista.push(novo);
    } else if (!linha.trim()) {
      fechar();
    } else {
      paragrafo.push(linha.trim());
    }
  }
  fechar();
  return { documento: { ...documentoVazio(), abertura: aberturaVazia(), blocos, referencias, imagens }, escritas };
}

// ---------------------------------------------------------------------------

export interface ResultadoDaProva {
  /** Cada chamada do documento, como está escrita, e como saiu. */
  chamadas: Array<{ escrita: string; saida: string }>;
  referencias: string[];
  /** O código Typst das chamadas e da lista, para gerar o PDF. */
  typst: string;
}

/** HTML do Typst para texto com marcas: **negrito**, *itálico*, __sublinhado__. */
export function htmlParaTexto(html: string): string {
  return html
    .replace(/<strong>([\s\S]*?)<\/strong>/g, "**$1**")
    .replace(/<em>([\s\S]*?)<\/em>/g, "*$1*")
    .replace(/<span style="text-decoration: underline">([\s\S]*?)<\/span>/g, "__$1__")
    .replace(/<[^>]+>/g, "")
    .replace(/&#x([0-9a-f]+);/gi, (_, h: string) => String.fromCodePoint(parseInt(h, 16)))
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&amp;/g, "&")
    .replace(/\s+/g, " ")
    .trim();
}

/**
 * Uma referência da lista pronta (parte 5a) como texto com as mesmas marcas do
 * gabarito: **negrito**, *itálico*, __sublinhado__. Passa pelo mesmo caminho do
 * HTML do Typst, para o gabarito de antes continuar valendo letra por letra.
 */
export function referenciaComoTexto(r: ReferenciaPronta): string {
  const html = (p: PedacoDaLista) => {
    let t = p.texto.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
    if (p.italico) t = `<em>${t}</em>`;
    if (p.negrito) t = `<strong>${t}</strong>`;
    if (p.sublinhado) t = `<span style="text-decoration: underline">${t}</span>`;
    return t;
  };
  return htmlParaTexto(r.pedacos.map(html).join(""));
}

/**
 * Monta as chamadas e a lista do documento de prova com o motor do Apud, no
 * Typst, com o modelo (e as escolhas do trabalho, se houver), e devolve como saíram.
 */
export function rodarProva(arquivoDoPerfil: string, ajustes: Record<string, string> = {}): ResultadoDaProva {
  return rodarTrabalho(documentoDeProva(), carregarNorma(arquivoDoPerfil, ajustes));
}

/**
 * O mesmo que rodarProva, para qualquer trabalho (os artigos de teste, por
 * exemplo). As chamadas saem do Typst, em HTML; a lista sai pronta do
 * citeproc-js (parte 5a), como no conversor.
 */
export function rodarTrabalho({ documento, escritas }: { documento: DocumentoDeAntes; escritas: string[] }, norma: NormaDoTrabalho): ResultadoDaProva & { avisos: string[] } {
  const { perfil, csl, modelo } = norma;
  const doc = naLista(documento, modelo);
  const motor = criarMotor(doc, perfil);
  const titulo = valorEfetivo(modelo, "referencias", "título")?.texto ?? "Referências";
  // Num estilo importado (um estilo do Zotero ou um estilo pronto, 14a-2), o processador monta as
  // chamadas e a lista, como no PDF; o Apud só dá os avisos.
  const doEstilo = origemDasCitacoes(perfil) === "estilo" ? doProcessador(doc, modelo, csl) : undefined;
  const lista = doEstilo?.listas?.porBloco[0]?.lista ?? montarLista(csl, motor.itens);
  // Na ordem do texto, para o motor saber qual é a primeira citação de cada obra.
  const avisos: string[] = [];
  const chamadas = citacoesDoTexto(textoDe(doc)).map((c, i) => {
    const m = motor.montar(c);
    for (const a of m.avisos) avisos.push(`${escritas[i]}: ${a.mensagem}`);
    return `#block[C${i + 1}: ${pedacosParaTypst((doEstilo?.citacoes?.[i] ?? m).pedacos)}]`;
  });
  const typst = [
    `#set text(lang: "pt", region: "BR")`,
    ...chamadas,
    `#heading(numbering: none)[${escaparTexto(titulo)}]`,
    `#{`,
    ...lista.referencias.map((r) => `  ${referenciaParaTypst(r)}`),
    `}`,
  ].join("\n");

  const compilador = criarCompiladorDeTeste(PASTA_PROVA);
  const saida = compilador.tryHtml({ mainFileContent: typst });
  if (!saida.result) {
    saida.printDiagnostics();
    throw new Error("o Typst não conseguiu montar o documento de prova");
  }
  const html = saida.result.html();
  const blocos = [...html.matchAll(/<(?:div|p)>C(\d+): ([\s\S]*?)<\/(?:div|p)>/g)];
  return {
    chamadas: blocos.map((b) => ({ escrita: escritas[Number(b[1]) - 1], saida: htmlParaTexto(b[2]) })),
    referencias: lista.referencias.map(referenciaComoTexto),
    typst,
    avisos,
  };
}

/** Gera o PDF do documento de prova (só chamadas e referências). */
export function gerarPdf(typst: string): Uint8Array {
  const compilador = criarCompiladorDeTeste(PASTA_PROVA);
  const r = compilador.compile({ mainFileContent: typst.replace(/#block\[C(\d+): /g, "#block[*$1.* ") });
  if (!r.result) throw new Error("o Typst não conseguiu gerar o PDF");
  return compilador.pdf(r.result);
}

// ---------------------------------------------------------------------------
// Gabarito

export interface Gabarito {
  chamadas: Map<string, string>;
  referencias: string[];
}

/** Escreve o gabarito a partir de um resultado conferido. */
export function escreverGabarito(resultado: ResultadoDaProva, nomeDoPerfil: string): string {
  const vistas = new Set<string>();
  const chamadas = resultado.chamadas.filter((c) => !vistas.has(c.escrita) && vistas.add(c.escrita));
  return [
    `# Gabarito do documento de prova: ${nomeDoPerfil}`,
    "#",
    "# Como cada chamada do documento de prova deve sair, e a lista de referências",
    "# completa, na ordem. O comando “npm run prova” compara a saída com este arquivo.",
    "# Negrito entre ** **, itálico entre * *, sublinhado entre __ __.",
    "# Só mude este arquivo depois de conferir a mudança contra a norma.",
    "",
    "== Chamadas ==",
    ...chamadas.map((c) => `${c.escrita}  →  ${c.saida}`),
    "",
    "== Referências ==",
    ...resultado.referencias,
    "",
  ].join("\n");
}

/** Lê o gabarito: "escrita  →  saída" para chamadas e uma referência por linha. */
export function lerGabarito(arquivo: string, pasta = PASTA_PROVA): Gabarito {
  const chamadas = new Map<string, string>();
  const referencias: string[] = [];
  let secao = "";
  for (const linha of readFileSync(join(pasta, arquivo), "utf8").split(/\r?\n/)) {
    const t = linha.trim();
    if (!t || t.startsWith("#")) continue;
    if (t.startsWith("==")) {
      secao = t;
      continue;
    }
    if (secao.includes("Chamadas")) {
      const [escrita, saida] = t.split(/\s+→\s+/);
      chamadas.set(escrita.trim(), saida.trim());
    } else if (secao.includes("Referências")) {
      referencias.push(t);
    }
  }
  return { chamadas, referencias };
}

/** Compara o resultado com o gabarito; devolve as diferenças em português. */
export function compararComGabarito(resultado: ResultadoDaProva, gabarito: Gabarito): string[] {
  const diferencas: string[] = [];
  const vistas = new Set<string>();
  for (const { escrita, saida } of resultado.chamadas) {
    vistas.add(escrita);
    const esperado = gabarito.chamadas.get(escrita);
    if (esperado === undefined) diferencas.push(`chamada fora do gabarito: ${escrita} saiu ${saida}`);
    else if (esperado !== saida) diferencas.push(`chamada ${escrita}\n    esperado: ${esperado}\n    saiu:     ${saida}`);
  }
  for (const escrita of gabarito.chamadas.keys()) {
    if (!vistas.has(escrita)) diferencas.push(`chamada do gabarito que não está no documento: ${escrita}`);
  }
  const n = Math.max(resultado.referencias.length, gabarito.referencias.length);
  for (let i = 0; i < n; i++) {
    const esperado = gabarito.referencias[i];
    const saiu = resultado.referencias[i];
    if (esperado !== saiu) {
      diferencas.push(`referência ${i + 1}\n    esperado: ${esperado ?? "(nenhuma)"}\n    saiu:     ${saiu ?? "(nenhuma)"}`);
    }
  }
  return diferencas;
}
