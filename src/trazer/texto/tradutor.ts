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
//   sublinhado, o tachado, o alinhamento, o recuo, a quebra de página feita à mão, a linha horizontal).
// - **a quebra de linha dentro do bloco** (Shift+Enter no Word, <br>) vira um parágrafo novo, como no
//   colar só o texto; no título, na célula e na nota, vira um espaço.
//
// As citações do Zotero e do Mendeley (16b) entram ligadas às obras: os dados de cada obra (CSL-JSON)
// passam pelo caminho de trazer obras (trazer/csl-json.ts) e entram nas referências do texto trazido, sem
// repetir a mesma obra citada duas vezes. Quem cria o trabalho as liga à biblioteca (ligarAsObrasTrazidas,
// trazer/biblioteca.ts), sem repetir uma obra que já está lá.

import { ORDEM_DAS_MARCAS, textosDosBlocos, textoSimples, type Bloco, type Citacao, type Imagem, type ItemDeLista, type JuncaoDeCelulas, type Localizador, type Marca, type ObraCitada, type Referencia, type Trecho, type TrechoDaNota } from "../../documento/modelo";
import { normalizar } from "../../documento/tiptap";
import { imagemDosBytes } from "../../editor/imagens";
import { deCslJson } from "../csl-json";
import { mesmaObra } from "../biblioteca";
import { comecoDoTexto, textoCorrido, type AvisoDeFora, type BlocoDeFora, type CelulaDeFora, type CitacaoDeFora, type DocumentoDeFora, type ImagemDeFora, type ItemDeFora, type ObraDeFora, type PedacoDeFora } from "./forma";

/** O que foi reconhecido, em números (a primeira parte da conferência). */
export interface Reconhecido {
  titulos: number;
  paragrafos: number;
  citacoesLongas: number;
  listas: number;
  notas: number;
  tabelas: number;
  figuras: number;
  /** As citações ligadas às obras (16b: as do Zotero e do Mendeley). */
  citacoes: number;
  /** As obras dessas citações, cada uma uma vez. */
  obras: number;
}

/** Uma linha da conferência: o que é e cada vez que aconteceu (com o conteúdo e o lugar, quando há). */
export interface LinhaDaConferencia {
  rotulo: string;
  ocorrencias: Array<{ detalhe?: string; perto?: string }>;
}

/**
 * Uma sugestão a confirmar (16f: o título feito à mão, a legenda e a fonte da ilustração). A 16a deixa
 * o lugar pronto: a lista existe, vazia, e a janela de conferência já a mostra quando houver.
 */
export interface SugestaoDaConferencia {
  rotulo: string;
  perto?: string;
}

export interface Conferencia {
  reconhecido: Reconhecido;
  /** O que veio, mas como texto simples (ou num lugar parecido). */
  simples: LinhaDaConferencia[];
  /** O que não entrou no trabalho. */
  naoVeio: LinhaDaConferencia[];
  sugestoes: SugestaoDaConferencia[];
}

/** O texto que veio de fora, pronto para o Apud: os blocos, as imagens das figuras, as obras citadas e a conferência. */
export interface TextoTrazido {
  blocos: Bloco[];
  imagens: Imagem[];
  /** As obras das citações ligadas (16b), com os códigos que as citações dos blocos usam. Ainda sem ligação com a biblioteca. */
  referencias: Referencia[];
  conferencia: Conferencia;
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
  const t = new Traducao(opcoes.prepararImagem ?? prepararComoVeio, opcoes.lerCaminho);
  for (const aviso of doc.avisos) t.avisar(aviso);
  for (const b of doc.blocos) await t.bloco(b);
  return { blocos: t.blocos, imagens: t.imagens, referencias: t.referencias, conferencia: t.conferencia() };
}

class Traducao {
  blocos: Bloco[] = [];
  imagens: Imagem[] = [];
  referencias: Referencia[] = [];
  /** O código da obra já trazida, pelo que identifica a obra no programa (o endereço do Zotero). */
  private porUri = new Map<string, string>();
  private contagem: Reconhecido = { titulos: 0, paragrafos: 0, citacoesLongas: 0, listas: 0, notas: 0, tabelas: 0, figuras: 0, citacoes: 0, obras: 0 };
  private simples = new Map<string, LinhaDaConferencia>();
  private naoVeio = new Map<string, LinhaDaConferencia>();
  /** O começo do bloco que está sendo traduzido, para os avisos de dentro dele. */
  private perto = "";

  constructor(
    private preparar: (i: ImagemDeFora) => Promise<Imagem | null>,
    private lerCaminho?: (caminho: string) => Promise<ImagemDeFora | null>,
  ) {}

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
        for (const parte of this.partes(b.conteudo)) {
          this.blocos.push({ tipo: "paragrafo", trechos: parte });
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
      case "tabela":
        return this.tabela(b);
      case "figura":
        return this.figura(b);
      case "listaDeReferencias":
        if (!this.blocos.some((x) => x.tipo === "referencias")) this.blocos.push({ tipo: "referencias" });
        return;
    }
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
  private trechos(conteudo: PedacoDeFora[], dentroDaNota = false): Trecho[] {
    const saida: Trecho[] = [];
    for (const p of conteudo) {
      if (p.tipo === "quebra") saida.push({ texto: " " });
      else if (p.tipo === "citacao") saida.push(...this.citacao(p));
      else if (p.tipo === "nota") {
        if (dentroDaNota) {
          // Nota dentro de nota não existe no Apud: o texto dela fica no lugar.
          saida.push(...this.trechos(p.conteudo, true));
          continue;
        }
        const trechos = aparar(normalizar(this.trechos(p.conteudo, true))) as TrechoDaNota[];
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
    const juntos = normalizar(saida).map((t) => ("texto" in t ? { ...t, texto: t.texto.replace(/[ \t\r\n]+/g, " ").replace(/[ \u00a0]{2,}/g, " ") } : t));
    return aparar(juntos);
  }

  /**
   * A citação do Zotero ou do Mendeley: cada obra lida entra nas referências (uma vez só), e a citação fica
   * ligada a elas. Uma só obra com o "Suprimir autor" vira a citação com só o ano, como no Zotero. Sem
   * nenhuma obra que se leia, o texto que o programa escreveu fica no lugar, e a conferência avisa.
   */
  private citacao(c: CitacaoDeFora): Trecho[] {
    const obras: ObraCitada[] = [];
    let semObra = 0;
    for (const o of c.obras) {
      const referencia = this.obra(o, c.programa);
      if (!referencia) {
        semObra++;
        continue;
      }
      const localizador = localizadorDoCsl(o.localizador);
      obras.push({ referencia, ...(localizador ? { localizador } : {}), ...(o.antes?.trim() ? { antes: o.antes.trim() } : {}), ...(o.depois?.trim() ? { depois: o.depois.trim().replace(/^,\s*/, "") } : {}) });
    }
    if (!obras.length) {
      this.avisar({ grupo: "simples", rotulo: `Citação do ${c.programa} sem os dados da obra (ficou como texto)`, ...(c.texto.trim() ? { detalhe: c.texto.trim() } : {}) });
      return c.texto.trim() ? [{ texto: c.texto }] : [];
    }
    if (semObra) this.avisar({ grupo: "naoVeio", rotulo: `Obra de uma citação do ${c.programa} sem os dados (a citação ficou sem ela)`, ...(c.texto.trim() ? { detalhe: c.texto.trim() } : {}) });
    const citacao: Citacao = obras.length === 1 && c.obras.length === 1 && c.obras[0].soOAno ? { tipo: "narrativa", obra: obras[0], autor: "só o ano" } : { tipo: "parenteses", obras };
    this.contagem.citacoes++;
    return [{ citacao }];
  }

  /** O código da obra de uma citação: a que já veio (pelo endereço do programa ou pelos dados) ou uma nova. */
  private obra(o: ObraDeFora, programa: string): string | null {
    const ja = o.uri ? this.porUri.get(o.uri) : undefined;
    if (ja) return ja;
    const trazida = deCslJson(o.item, { existentes: this.referencias.map((r) => r.id) });
    if ("erro" in trazida) return null;
    const igual = this.referencias.find((r) => mesmaObra(r, trazida.referencia));
    let id = igual?.id;
    if (!id) {
      id = trazida.referencia.id;
      this.referencias.push(trazida.referencia);
      this.contagem.obras++;
      const titulo = trazida.referencia.titulo?.trim();
      for (const perda of trazida.perdas) this.avisar({ grupo: "simples", rotulo: `Obra do ${programa} com um dado que mudou ao entrar`, detalhe: titulo ? `${titulo}: ${perda}` : perda });
    }
    if (o.uri) this.porUri.set(o.uri, id);
    return id;
  }
}

/**
 * Os rótulos do CSL para os outros lugares da obra (o Apud guarda o rótulo como a pessoa o lê: "cap. 3").
 * A página fica só com o número (o rótulo vem do modelo); o tempo de um vídeo também.
 */
const ROTULOS_DO_CSL: Record<string, string> = {
  act: "ato",
  appendix: "apêndice",
  article: "art.",
  book: "liv.",
  canon: "cân.",
  chapter: "cap.",
  column: "col.",
  elocation: "local.",
  equation: "eq.",
  figure: "fig.",
  folio: "f.",
  issue: "n.",
  line: "l.",
  note: "nota",
  number: "n.",
  opus: "op.",
  paragraph: "par.",
  part: "pt.",
  rule: "regra",
  scene: "cena",
  section: "seç.",
  "sub verbo": "s.v.",
  "sub-verbo": "s.v.",
  table: "tab.",
  title: "tít.",
  verse: "v.",
  volume: "v.",
};

function localizadorDoCsl(l: ObraDeFora["localizador"]): Localizador | undefined {
  const valor = l?.valor.trim();
  if (!l || !valor) return undefined;
  const rotulo = l.rotulo.trim().toLowerCase();
  if (!rotulo || rotulo === "page") return { tipo: "pagina", valor };
  if (rotulo === "timestamp") return { tipo: "outro", rotulo: "", valor };
  return { tipo: "outro", rotulo: ROTULOS_DO_CSL[rotulo] ?? rotulo, valor };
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
