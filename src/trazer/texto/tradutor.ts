// O tradutor da porta de entrada (16a): da forma comum (forma.ts) para os blocos do Apud.
//
// É um só para o colar e para todos os formatos. Ele decide o que fazer com o que não tem lugar no
// .apud e junta, para a conferência, o que foi reconhecido, o que ficou como texto simples e o que não
// veio: nada se perde em silêncio.
//
// O que não tem lugar no .apud (decisão do Claude, 09/12/2026; registrada no plano, item 16):
// - **tem um lugar parecido:** vai para ele e entra em "ficou como texto simples". O título de nível 6
//   vira nível 5; o subscrito vira texto comum; a célula com vários parágrafos fica com eles numa linha
//   só (a célula do Apud tem um parágrafo); a tabela ou a lista dentro de uma célula vira o texto dela;
//   a caixa de texto vira parágrafos no lugar dela.
// - **não tem texto nem lugar:** não entra e fica em "não veio", com o conteúdo à vista para a pessoa
//   refazer à mão: o comentário (com o texto dele), o endereço de um link (com o texto e o endereço), a
//   imagem que não foi achada, a equação, o texto apagado no controle de alterações.
// - **é aparência:** não entra e não é listado, porque o modelo decide (a fonte, o tamanho, a cor, o
//   tachado, o alinhamento, o recuo, a quebra de página feita à mão, a linha horizontal).
// - **a quebra de linha dentro do bloco** (Shift+Enter no Word, <br>) vira um parágrafo novo, como no
//   colar só o texto; no título, na célula e na nota, vira um espaço.

import { ORDEM_DAS_MARCAS, textosDosBlocos, textoSimples, type Bloco, type BlocoDaAbertura, type Citacao, type Imagem, type ItemDeLista, type JuncaoDeCelulas, type Marca, type ObraCitada, type Referencia, type Trecho, type TrechoDaNota, type TrechoDeTexto } from "../../documento/modelo";
import { normalizar } from "../../documento/tiptap";
import { semControles } from "../../documento/texto-limpo";
import { imagemDosBytes } from "../../editor/imagens";
import type { SugestaoDaConferencia } from "./reconhecer";
import { comecoDoTexto, textoCorrido, type AvisoDeFora, type BlocoDeFora, type CelulaDeFora, type CitacaoDeFora, type DadosDeFora, type DocumentoDeFora, type ImagemDeFora, type ItemDeFora, type PedacoDeFora, type TextoDaAberturaDeFora } from "./forma";

/** O que foi reconhecido, em números (a primeira parte da conferência). */
export interface Reconhecido {
  titulos: number;
  paragrafos: number;
  citacoesLongas: number;
  listas: number;
  notas: number;
  tabelas: number;
  figuras: number;
  /** As citações que ficaram ligadas a uma obra (as do Pandoc com o .bib; 16c). */
  citacoes?: number;
  /** As listas de referências que o Apud monta das citações (o `{#refs}` do Pandoc; 16c). */
  listasDeReferencias?: number;
  /** Os textos que foram para a Abertura (o resumo, os agradecimentos…; 16c). */
  textosDaAbertura?: number;
}

/** Uma linha da conferência: o que é e cada vez que aconteceu (com o conteúdo e o lugar, quando há). */
export interface LinhaDaConferencia {
  rotulo: string;
  ocorrencias: Array<{ detalhe?: string; perto?: string }>;
}

export interface Conferencia {
  reconhecido: Reconhecido;
  /** O que veio, mas como texto simples (ou num lugar parecido). */
  simples: LinhaDaConferencia[];
  /** O que não entrou no trabalho. */
  naoVeio: LinhaDaConferencia[];
  /** As sugestões que a pessoa confirma (16f: reconhecer.ts); o tradutor sozinho não sugere nada. */
  sugestoes: SugestaoDaConferencia[];
}

/** O texto que veio de fora, pronto para o Apud: os blocos, as imagens das figuras e a conferência. */
export interface TextoTrazido {
  blocos: Bloco[];
  imagens: Imagem[];
  /** As obras que as citações ligadas usam, na ordem em que aparecem (16c); o trabalho novo as leva. */
  referencias: Referencia[];
  /** Os textos da Abertura que o arquivo trouxe (o resumo, os agradecimentos…; 16c). */
  abertura: BlocoDaAbertura[];
  /** Os dados do trabalho que o arquivo declara (16c): preenchem o assistente. */
  dados?: DadosDeFora;
  conferencia: Conferencia;
  /**
   * As pistas de cada bloco, na mesma ordem de `blocos` (16f: o tamanho da letra de um parágrafo, quando o
   * arquivo diz). Só servem ao reconhecimento, logo depois da tradução; nunca entram no trabalho.
   */
  pistas?: Array<PistaDoBloco | undefined>;
}

/** O que o arquivo dizia de um bloco e o .apud não guarda (16f). */
export interface PistaDoBloco {
  /** O tamanho da letra do parágrafo inteiro, em pontos (nulo quando muda no meio ou o arquivo não diz). */
  tamanho?: number;
  /** Uma linha das propriedades do Notion (16f-2: o reconhecimento sugere tirá-las do texto). */
  propriedades?: true;
}

export interface OpcoesDoTradutor {
  /**
   * Prepara a imagem de uma figura (a tela reduz a foto grande ao tamanho de impressão, como ao inserir
   * uma figura). Sem isto, a imagem entra como veio. Nulo: a imagem não serve, e a figura vai para "não veio".
   */
  prepararImagem?: (imagem: ImagemDeFora) => Promise<Imagem | null>;
  /**
   * Lê a imagem de uma figura que veio só com o caminho de um arquivo do computador (16b: o colar do Word,
   * no programa instalado). Sem isto, ou com nulo, a figura vai para "não veio".
   */
  lerCaminho?: (caminho: string) => Promise<ImagemDeFora | null>;
}

const prepararComoVeio = (i: ImagemDeFora) =>
  imagemDosBytes(i.bytes, i.formato, i.nome ?? "imagem", i.largura && i.altura ? { largura: i.largura, altura: i.altura } : undefined);

/** Quantas coisas a conferência tem para mostrar além dos números (o colar só avisa quando há). */
export const quantosAvisos = (c: Conferencia) => c.simples.reduce((n, l) => n + l.ocorrencias.length, 0) + c.naoVeio.reduce((n, l) => n + l.ocorrencias.length, 0);

/** Traduz a forma comum para os blocos do Apud, com a conferência. */
export async function traduzir(doc: DocumentoDeFora, opcoes: OpcoesDoTradutor = {}): Promise<TextoTrazido> {
  const t = new Traducao(opcoes.prepararImagem ?? prepararComoVeio, new Map((doc.obras ?? []).map((o) => [o.chave, o.referencia])), opcoes.lerCaminho);
  for (const aviso of doc.avisos) t.avisar(aviso);
  for (const b of doc.blocos) await t.bloco(b);
  for (const a of doc.abertura ?? []) t.textoDaAbertura(a);
  return {
    blocos: t.blocos,
    imagens: t.imagens,
    referencias: t.referencias(),
    abertura: t.abertura,
    ...(doc.dados && Object.keys(doc.dados).length ? { dados: doc.dados } : {}),
    conferencia: t.conferencia(),
    ...(t.pistas.some(Boolean) ? { pistas: t.pistas } : {}),
  };
}

class Traducao {
  blocos: Bloco[] = [];
  imagens: Imagem[] = [];
  abertura: BlocoDaAbertura[] = [];
  /** As pistas de cada bloco, na ordem de `blocos` (16f). */
  pistas: Array<PistaDoBloco | undefined> = [];
  private contagem: Reconhecido = { titulos: 0, paragrafos: 0, citacoesLongas: 0, listas: 0, notas: 0, tabelas: 0, figuras: 0 };
  /** As obras que alguma citação usou, na ordem do primeiro uso. */
  private usadas = new Map<string, Referencia>();
  private simples = new Map<string, LinhaDaConferencia>();
  private naoVeio = new Map<string, LinhaDaConferencia>();
  /** O começo do bloco que está sendo traduzido, para os avisos de dentro dele. */
  private perto = "";

  constructor(
    private preparar: (i: ImagemDeFora) => Promise<Imagem | null>,
    private obras: ReadonlyMap<string, Referencia> = new Map(),
    private lerCaminho?: (caminho: string) => Promise<ImagemDeFora | null>,
  ) {}

  referencias(): Referencia[] {
    return [...this.usadas.values()];
  }

  avisar(a: AvisoDeFora) {
    const grupo = a.grupo === "simples" ? this.simples : this.naoVeio;
    const linha = grupo.get(a.rotulo) ?? { rotulo: a.rotulo, ocorrencias: [] };
    grupo.set(a.rotulo, linha);
    const perto = a.perto ?? (this.perto || undefined);
    linha.ocorrencias.push({ ...(a.detalhe ? { detalhe: a.detalhe } : {}), ...(perto ? { perto } : {}) });
  }

  conferencia(): Conferencia {
    return { reconhecido: this.contagem, simples: [...this.simples.values()], naoVeio: [...this.naoVeio.values()], sugestoes: [] };
  }

  async bloco(b: BlocoDeFora) {
    this.perto = comecoDoTexto(textoDoBloco(b));
    switch (b.tipo) {
      case "titulo": {
        const trechos = this.trechos(b.conteudo);
        if (!temTexto(trechos)) return;
        let nivel = Math.max(1, Math.round(b.nivel) || 1);
        if (nivel > 5) {
          this.avisar({ grupo: "simples", rotulo: `Título de nível ${nivel} (entrou como nível 5)` });
          nivel = 5;
        }
        this.blocos.push({ tipo: "titulo", nivel: nivel as 1 | 2 | 3 | 4 | 5, trechos });
        this.contagem.titulos++;
        return;
      }
      case "paragrafo": {
        const tamanho = tamanhoDoConteudo(b.conteudo);
        for (const parte of this.partes(b.conteudo)) {
          this.blocos.push({ tipo: "paragrafo", trechos: parte });
          if (tamanho || b.propriedades) this.pistas[this.blocos.length - 1] = { ...(tamanho ? { tamanho } : {}), ...(b.propriedades ? { propriedades: true } : {}) };
          this.contagem.paragrafos++;
        }
        return;
      }
      case "citacaoLonga": {
        const paragrafos = b.paragrafos.flatMap((p) => this.partes(p));
        if (!paragrafos.length) return;
        this.blocos.push({ tipo: "citacaoLonga", paragrafos });
        this.contagem.citacoesLongas++;
        return;
      }
      case "lista": {
        const itens = this.itens(b.itens);
        if (!itens.length) return;
        this.blocos.push({ tipo: "lista", sequencia: b.numerada, itens });
        this.contagem.listas++;
        return;
      }
      case "listaDeReferencias":
        this.blocos.push({ tipo: "referencias" });
        this.contagem.listasDeReferencias = (this.contagem.listasDeReferencias ?? 0) + 1;
        return;
      case "tabela":
        return this.tabela(b);
      case "figura":
        return this.figura(b);
    }
  }

  /** Um texto da Abertura (16c): o bloco dela, com só o que a Abertura aceita (texto com marcas). */
  textoDaAbertura(a: TextoDaAberturaDeFora) {
    const paragrafos = (ps: PedacoDeFora[][]): TrechoDeTexto[][] => ps.map((p) => this.soTexto(p)).filter(temTexto);
    this.perto = "";
    switch (a.tipo) {
      case "resumo": {
        const ps = paragrafos(a.paragrafos);
        if (ps.length > 1) this.avisar({ grupo: "simples", rotulo: "Resumo com mais de um parágrafo (ficou num só)", perto: comecoDoTexto(textoSimples(ps[0])) });
        const titulo = a.titulo ? textoSimples(this.soTexto(a.titulo)).trim() : "";
        const trechos = normalizar(ps.flatMap((p, i) => (i ? [{ texto: " " }, ...p] : p))) as TrechoDeTexto[];
        this.abertura.push({ tipo: "resumo", idioma: a.idioma, ...(titulo ? { titulo } : {}), trechos, palavrasChave: a.palavrasChave });
        break;
      }
      case "agradecimentos":
        this.abertura.push({ tipo: "agradecimentos", paragrafos: paragrafos(a.paragrafos) });
        break;
      case "errata":
        this.abertura.push({
          tipo: "errata",
          referencia: this.soTexto(a.referencia),
          linhas: a.linhas.map((l) => ({ folha: l.folha, linha: l.linha, ondeSeLe: this.soTexto(l.ondeSeLe), leiaSe: this.soTexto(l.leiaSe) })),
        });
        break;
      case "listaDeSiglas":
      case "listaDeSimbolos":
        this.abertura.push({ tipo: a.tipo, itens: a.itens.map((i) => ({ termo: this.soTexto(i.termo), significado: this.soTexto(i.significado) })) });
        break;
    }
    this.contagem.textosDaAbertura = (this.contagem.textosDaAbertura ?? 0) + 1;
  }

  /** O conteúdo como texto com marcas, sem citação nem nota (a Abertura não as aceita): elas ficam como texto. */
  private soTexto(conteudo: PedacoDeFora[]): TrechoDeTexto[] {
    return this.trechos(conteudo, "texto").filter((t): t is TrechoDeTexto => "texto" in t);
  }

  /** Os parágrafos de um conteúdo: cada quebra de linha começa um, e os vazios saem. */
  private partes(conteudo: PedacoDeFora[]): Trecho[][] {
    const partes: PedacoDeFora[][] = [[]];
    for (const p of conteudo) {
      if (p.tipo === "quebra") partes.push([]);
      else partes[partes.length - 1].push(p);
    }
    return partes.map((p) => this.trechos(p)).filter(temTexto);
  }

  private itens(itens: ItemDeFora[]): ItemDeLista[] {
    const saida: ItemDeLista[] = [];
    for (const item of itens) {
      const paragrafos = item.paragrafos.flatMap((p) => this.partes(p));
      const subitens = item.subitens?.length ? this.itens(item.subitens) : [];
      if (!paragrafos.length && !subitens.length) continue;
      const [primeiro = [], ...resto] = paragrafos;
      saida.push({ trechos: primeiro, ...(resto.length ? { maisParagrafos: resto } : {}), ...(subitens.length ? { subitens } : {}) });
    }
    return saida;
  }

  private tabela(b: Extract<BlocoDeFora, { tipo: "tabela" }>) {
    const grade = gradeDaTabela(b.linhas);
    if (!grade) return;
    const linhas = grade.celulas.map((linha) =>
      linha.map((celula) => {
        if (!celula) return [];
        const paragrafos = celula.conteudo.map((p) => this.trechos(p)).filter(temTexto);
        if (paragrafos.length > 1) this.avisar({ grupo: "simples", rotulo: "Célula com mais de um parágrafo (ficaram numa linha só)", perto: comecoDoTexto(celula.conteudo.map(textoCorrido).join(" ")) });
        return normalizar(paragrafos.flatMap((p, i) => (i ? [{ texto: " " }, ...p] : p)));
      }),
    );
    const cabecalho = Math.min(linhas.length, Math.max(0, b.cabecalho ?? (linhas.length > 1 ? 1 : 0)));
    this.blocos.push({
      tipo: "tabela",
      linhas,
      cabecalho,
      ...(grade.juncoes.length ? { juncoes: grade.juncoes } : {}),
      titulo: b.titulo ? this.trechos(b.titulo) : [],
      fonte: b.fonte ? this.trechos(b.fonte) : [],
    });
    this.contagem.tabelas++;
  }

  private async figura(b: Extract<BlocoDeFora, { tipo: "figura" }>) {
    const lida = b.imagem ?? (b.caminho && this.lerCaminho ? await this.lerCaminho(b.caminho).catch(() => null) : null);
    const imagem = lida ? await this.preparar(lida).catch(() => null) : null;
    if (!imagem) {
      this.avisar({ grupo: "naoVeio", rotulo: "Imagem (insira pela Figura)", ...(b.descricao ? { detalhe: b.descricao } : {}), perto: this.pertoDoAnterior() });
      return;
    }
    if (!this.imagens.some((i) => i.id === imagem.id)) this.imagens.push(imagem);
    this.blocos.push({ tipo: "figura", imagem: imagem.id, titulo: b.titulo ? this.trechos(b.titulo) : [], fonte: b.fonte ? this.trechos(b.fonte) : [] });
    this.contagem.figuras++;
  }

  /** Onde estava a figura que não veio: depois do bloco de antes. */
  private pertoDoAnterior(): string | undefined {
    for (let i = this.blocos.length - 1; i >= 0; i--) {
      const texto = textosDosBlocos([this.blocos[i]]).map(textoSimples).join(" ");
      if (texto.trim()) return `depois de “${comecoDoTexto(texto)}”`;
    }
    return undefined;
  }

  /** Os trechos do Apud de um conteúdo de uma linha (título, célula, nota): a quebra vira espaço. */
  private trechos(conteudo: PedacoDeFora[], modo: "texto" | "nota" | "corrido" = "corrido"): Trecho[] {
    const saida: Trecho[] = [];
    for (const p of conteudo) {
      if (p.tipo === "quebra") saida.push({ texto: " " });
      else if (p.tipo === "citacao") {
        const ligada = modo === "texto" ? null : this.citacao(p);
        if (ligada) {
          saida.push(ligada);
          this.contagem.citacoes = (this.contagem.citacoes ?? 0) + 1;
        } else {
          if (modo === "texto") this.avisar({ grupo: "simples", rotulo: "Citação num texto da Abertura (ficou como texto)", detalhe: p.textoOriginal });
          else this.avisar({ grupo: "simples", rotulo: "Citação cuja obra não está no .bib (ficou como texto)", detalhe: p.textoOriginal });
          saida.push({ texto: p.textoOriginal });
        }
      } else if (p.tipo === "nota") {
        if (modo !== "corrido") {
          // Nota dentro de nota não existe no Apud (nem nos textos da Abertura): o texto dela fica no lugar.
          saida.push(...this.trechos(p.conteudo, modo));
          continue;
        }
        const trechos = aparar(normalizar(this.trechos(p.conteudo, "nota"))) as TrechoDaNota[];
        if (!temTexto(trechos)) continue;
        saida.push({ nota: { trechos } });
        this.contagem.notas++;
      } else {
        const marcas = new Set<Marca>();
        for (const m of p.marcas ?? []) {
          if (m === "subscrito") this.avisar({ grupo: "simples", rotulo: "Subscrito (ficou como texto comum)", detalhe: p.texto.trim() });
          else marcas.add(m);
        }
        const ordenadas = ORDEM_DAS_MARCAS.filter((m) => marcas.has(m));
        saida.push({ texto: p.texto, ...(ordenadas.length ? { marcas: ordenadas } : {}) });
      }
    }
    // Vários espaços seguidos (o Word os escreve com o espaço que não quebra) viram um; um espaço que não quebra sozinho fica.
    // Os caracteres de controle somem, e a quebra manual do Word (`\v`) vira espaço, como a quebra (R0c-1).
    const juntos = normalizar(saida).map((t) => ("texto" in t ? { ...t, texto: semControles(t.texto).replace(/[ \t\r\n]+/g, " ").replace(/[ \u00a0]{2,}/g, " ") } : t));
    return aparar(juntos);
  }

  /** A citação ligada às obras do Apud; nula quando alguma obra dela não veio com o arquivo. */
  private citacao(c: CitacaoDeFora): Trecho | null {
    const achadas = c.obras.map((o) => ({ o, referencia: this.obras.get(o.chave) }));
    if (!achadas.length || achadas.some((a) => !a.referencia)) return null;
    const obraCitada = ({ o, referencia }: (typeof achadas)[number]): ObraCitada => ({
      referencia: referencia!.id,
      ...(o.localizador ? { localizador: o.localizador } : {}),
      ...(o.antes ? { antes: o.antes } : {}),
      ...(o.depois ? { depois: o.depois } : {}),
    });
    const obras = achadas.map(obraCitada);
    let citacao: Citacao;
    if (c.forma === "apud" && c.original?.trim() && obras.length === 1) citacao = { tipo: "apud", original: c.original.trim(), obra: obras[0] };
    else if (c.forma === "narrativa" && obras.length === 1) citacao = { tipo: "narrativa", obra: obras[0] };
    else if (c.forma === "soAno" && obras.length === 1) citacao = { tipo: "narrativa", autor: "só o ano", obra: obras[0] };
    else citacao = { tipo: "parenteses", obras };
    for (const a of achadas) if (!this.usadas.has(a.referencia!.id)) this.usadas.set(a.referencia!.id, a.referencia!);
    comoEstavaEscrita.set(citacao, c.textoOriginal);
    return { citacao };
  }
}

/** O tamanho da letra de um parágrafo inteiro (16f): o mesmo em todo o texto, ou nulo. */
function tamanhoDoConteudo(conteudo: readonly PedacoDeFora[]): number | undefined {
  let tamanho: number | undefined;
  for (const p of conteudo) {
    if (p.tipo !== "texto" || !p.texto.trim()) continue;
    if (!p.tamanho) return undefined;
    if (tamanho !== undefined && Math.abs(tamanho - p.tamanho) > 0.1) return undefined;
    tamanho = p.tamanho;
  }
  return tamanho;
}

/** Tira os espaços do começo e do fim (e os duplos entre pedaços vizinhos). */
function aparar(trechos: Trecho[]): Trecho[] {
  const saida = trechos.map((t) => ({ ...t }));
  // Espaço duplo na emenda de dois pedaços ("negrito " + " normal").
  for (let i = 1; i < saida.length; i++) {
    const a = saida[i - 1];
    const b = saida[i];
    if ("texto" in a && "texto" in b && a.texto.endsWith(" ") && b.texto.startsWith(" ")) b.texto = b.texto.slice(1);
  }
  const primeiro = saida[0];
  if (primeiro && "texto" in primeiro) primeiro.texto = primeiro.texto.replace(/^ +/, "");
  const ultimo = saida[saida.length - 1];
  if (ultimo && "texto" in ultimo) ultimo.texto = ultimo.texto.replace(/ +$/, "");
  return saida.filter((t) => !("texto" in t) || t.texto);
}

/** Tem texto de verdade (ou uma nota)? Um bloco só de espaços sai. */
function temTexto(trechos: Trecho[]): boolean {
  return trechos.some((t) => ("texto" in t ? t.texto.trim() !== "" : true));
}

function textoDoBloco(b: BlocoDeFora): string {
  switch (b.tipo) {
    case "titulo":
    case "paragrafo":
      return textoCorrido(b.conteudo);
    case "citacaoLonga":
      return b.paragrafos.map(textoCorrido).join(" ");
    case "lista":
      return b.itens.map((i) => i.paragrafos.map(textoCorrido).join(" ")).join(" ");
    case "tabela":
      return b.linhas.map((l) => l.map((c) => c.conteudo.map(textoCorrido).join(" ")).join(" ")).join(" ");
    case "figura":
      return b.titulo ? textoCorrido(b.titulo) : "";
    case "listaDeReferencias":
      return "";
  }
}

/** Como a citação que virou citação do programa estava escrita no arquivo: o reconhecimento precisa do texto quando ela vai para a Abertura, que não aceita citações. */
const comoEstavaEscrita = new WeakMap<Citacao, string>();

/** O texto com as marcas, sem citação nem nota (a Abertura não as aceita): elas ficam como texto, no lugar (R17c). */
export function soOTexto(trechos: readonly Trecho[], aoTirarCitacao?: (escrita: string) => void): TrechoDeTexto[] {
  const saida: TrechoDeTexto[] = [];
  for (const t of trechos) {
    if ("texto" in t) saida.push({ ...t });
    else if ("nota" in t) {
      const nota = soOTexto(t.nota.trechos, aoTirarCitacao);
      if (!nota.length) continue;
      // A nota vem colada à palavra: no meio do texto, um espaço as separa.
      if (saida.length && !/\s$/.test(saida[saida.length - 1].texto)) saida.push({ texto: " " });
      saida.push(...nota);
    } else {
      const escrita = "citacao" in t ? comoEstavaEscrita.get(t.citacao) : undefined;
      if (!escrita) continue;
      aoTirarCitacao?.(escrita);
      saida.push({ texto: escrita });
    }
  }
  return normalizar(saida) as TrechoDeTexto[];
}

/**
 * A grade retangular da tabela, como o Apud guarda (documento/modelo.ts, Tabela): a célula de cima e à
 * esquerda de cada junção fica com o texto, e as outras cobertas ficam vazias. As linhas mais curtas
 * ganham células vazias no fim. Nula se a tabela não tem nenhuma célula.
 */
export function gradeDaTabela(linhas: CelulaDeFora[][]): { celulas: Array<Array<CelulaDeFora | null>>; juncoes: JuncaoDeCelulas[] } | null {
  const ocupada: boolean[][] = linhas.map(() => []);
  const celulas: Array<Array<CelulaDeFora | null>> = linhas.map(() => []);
  const juncoes: JuncaoDeCelulas[] = [];
  let largura = 0;
  linhas.forEach((linha, r) => {
    let c = 0;
    for (const celula of linha) {
      while (ocupada[r][c]) c++;
      const colunas = Math.max(1, Math.min(celula.colunas ?? 1, 1000));
      const altura = Math.max(1, Math.min(celula.linhas ?? 1, linhas.length - r));
      for (let i = 0; i < altura; i++) for (let j = 0; j < colunas; j++) ocupada[r + i][c + j] = true;
      celulas[r][c] = celula;
      if (colunas > 1 || altura > 1) juncoes.push({ linha: r, coluna: c, linhas: altura, colunas });
      c += colunas;
      largura = Math.max(largura, c);
    }
    largura = Math.max(largura, ocupada[r].length);
  });
  if (largura === 0) return null;
  for (const linha of celulas) for (let c = 0; c < largura; c++) linha[c] = linha[c] ?? null;
  juncoes.sort((a, b) => a.linha - b.linha || a.coluna - b.coluna);
  return { celulas, juncoes };
}
