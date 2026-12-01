// O catálogo de estilos do Zotero dentro do Apud (parte 4b-4, escolha do
// Francisco, 01/12/2026): ele procura a revista pelo nome, sem internet, e o
// estilo escolhido vira o estilo do modelo (importarEstilo). Os estilos são do
// repositório citation-style-language/styles (CC BY-SA 3.0).
//
// Como ele vem no programa (o gerador é scripts/catalogo-do-zotero.ts):
//   - `public/catalogo/indice.json`: uma linha por estilo (nome, nome curto,
//     tipo, ISSN, idioma, o estilo pai e onde está o texto). A busca lê só ele;
//   - `public/catalogo/estilos.bin`: os textos dos estilos, em blocos
//     compactados (brotli). Um estilo é aberto descompactando o bloco dele
//     (cerca de 1 MB de texto), e não o catálogo todo.
// O pacote não é lido até alguém escolher um estilo.

import { importarEstilo, type EstiloImportado } from "./estilo-importado";

/** Um estilo no índice. As chaves são curtas porque o índice tem mais de 10 mil linhas. */
export interface EstiloNoIndice {
  /** O nome do estilo no repositório, sem ".csl" ("apa"). */
  a: string;
  /** O nome para a pessoa. */
  t: string;
  /** O nome curto, quando o estilo tem. */
  c?: string;
  /** O estilo de que este depende (o `a` dele), num estilo dependente. */
  p?: string;
  /** O tipo da citação: "author-date", "numeric", "note", "author", "label". */
  f?: string;
  /** Os ISSN da revista. */
  i?: string[];
  /** O idioma do estilo ("pt-BR"). */
  l?: string;
  /** O bloco do pacote, o começo do texto dentro dele e o tamanho (em bytes). */
  b: number;
  o: number;
  n: number;
}

export interface IndiceDoCatalogo {
  versao: 1;
  /** De onde vêm os estilos e quando o catálogo foi gerado. */
  fonte: { repositorio: string; commit: string; data: string };
  /** Cada bloco do pacote: onde começa, o tamanho compactado e o descompactado. */
  blocos: Array<[number, number, number]>;
  estilos: EstiloNoIndice[];
}

/** De onde o Apud lê o catálogo: no programa, dos arquivos dele; nos testes, de uma pasta. */
export interface FonteDoCatalogo {
  indice(): Promise<string>;
  pacote(): Promise<Uint8Array>;
  descomprimir(bytes: Uint8Array): Promise<Uint8Array>;
}

/** Um estilo achado pela busca. */
export interface EstiloAchado {
  estilo: EstiloNoIndice;
  /** O estilo de notas: o Apud ainda não monta (chega na parte Sistemas). */
  deNotas: boolean;
}

export interface OpcoesDaBusca {
  /** Só os estilos em português (pt-BR ou pt-PT). */
  soPortugues?: boolean;
  limite?: number;
}

/** O texto sem acento, em minúsculas e com um espaço só entre as palavras: para comparar na busca. */
export function paraBusca(texto: string): string {
  return texto
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/[^\p{L}\p{N}-]+/gu, " ")
    .trim();
}

export const ehEstiloDeNotas = (e: Pick<EstiloNoIndice, "f">) => e.f === "note";

interface Linha {
  estilo: EstiloNoIndice;
  titulo: string;
  curto: string;
  chave: string;
}

export class CatalogoDoZotero {
  private linhas: Linha[];
  private porNome = new Map<string, EstiloNoIndice>();
  private bytes: Promise<Uint8Array> | null = null;
  private blocos = new Map<number, Promise<Uint8Array>>();

  constructor(
    readonly indice: IndiceDoCatalogo,
    private fonte: Pick<FonteDoCatalogo, "pacote" | "descomprimir">,
  ) {
    this.linhas = indice.estilos.map((estilo) => {
      const titulo = paraBusca(estilo.t);
      const curto = paraBusca(estilo.c ?? "");
      const issn = (estilo.i ?? []).map((i) => i.toLowerCase()).join(" ");
      this.porNome.set(estilo.a, estilo);
      return { estilo, titulo, curto, chave: `${titulo} ${curto} ${paraBusca(estilo.a)} ${issn}` };
    });
  }

  static async abrir(fonte: FonteDoCatalogo): Promise<CatalogoDoZotero> {
    const indice = JSON.parse(await fonte.indice()) as IndiceDoCatalogo;
    if (indice.versao !== 1) throw new Error("o catálogo de estilos é de uma versão que este Apud não conhece");
    return new CatalogoDoZotero(indice, fonte);
  }

  get quantos(): number {
    return this.linhas.length;
  }

  /** O estilo pelo nome do repositório ("apa"), ou undefined. */
  porId(nome: string): EstiloNoIndice | undefined {
    return this.porNome.get(nome);
  }

  /**
   * Procura pelo nome da revista, pelo nome curto, pelo nome do estilo ou pelo
   * ISSN. Todas as palavras digitadas precisam aparecer. Quem começa pelo que
   * foi digitado vem primeiro, depois o nome curto igual, depois o estilo que
   * não é dependente e o de nome mais curto.
   */
  buscar(texto: string, { soPortugues = false, limite = 40 }: OpcoesDaBusca = {}): { achados: EstiloAchado[]; total: number } {
    const palavras = paraBusca(texto).split(" ").filter(Boolean);
    if (!palavras.length) return { achados: [], total: 0 };
    const inteira = palavras.join(" ");
    const pontuados: Array<{ linha: Linha; pontos: number }> = [];
    for (const linha of this.linhas) {
      if (soPortugues && !/^pt\b/i.test(linha.estilo.l ?? "")) continue;
      if (!palavras.every((p) => linha.chave.includes(p))) continue;
      let pontos = 0;
      if (linha.titulo === inteira || linha.curto === inteira) pontos += 120;
      else if (linha.titulo.startsWith(inteira)) pontos += 80;
      else if (linha.curto === palavras[0]) pontos += 60;
      else if (palavras.every((p) => linha.titulo.split(" ").some((w) => w.startsWith(p)))) pontos += 30;
      if (!linha.estilo.p) pontos += 6;
      pontos -= Math.min(linha.titulo.length, 100) / 20;
      pontuados.push({ linha, pontos });
    }
    pontuados.sort((a, b) => b.pontos - a.pontos || a.linha.titulo.localeCompare(b.linha.titulo));
    return { total: pontuados.length, achados: pontuados.slice(0, limite).map(({ linha }) => ({ estilo: linha.estilo, deNotas: ehEstiloDeNotas(linha.estilo) })) };
  }

  /** O texto de um estilo: descompacta o bloco dele (e guarda, para o pai e os vizinhos). */
  async texto(estilo: EstiloNoIndice): Promise<string> {
    const bloco = await this.bloco(estilo.b);
    return new TextDecoder("utf-8").decode(bloco.subarray(estilo.o, estilo.o + estilo.n));
  }

  private bloco(i: number): Promise<Uint8Array> {
    let pronto = this.blocos.get(i);
    if (!pronto) {
      const info = this.indice.blocos[i];
      if (!info) return Promise.reject(new Error("o catálogo de estilos está incompleto (falta um bloco)"));
      pronto = (async () => {
        if (!this.bytes) this.bytes = this.fonte.pacote();
        const todos = await this.bytes;
        const dado = await this.fonte.descomprimir(todos.subarray(info[0], info[0] + info[1]));
        if (dado.length !== info[2]) throw new Error("o catálogo de estilos está estragado (um bloco saiu com o tamanho errado)");
        return dado;
      })();
      // Um erro não fica guardado: a pessoa pode tentar de novo.
      pronto.catch(() => this.blocos.delete(i));
      this.blocos.set(i, pronto);
      // Só os últimos blocos ficam na memória (cada um tem cerca de 1 MB descompactado).
      while (this.blocos.size > 4) this.blocos.delete(this.blocos.keys().next().value!);
    }
    return pronto;
  }

  /**
   * O estilo do catálogo pronto para virar o estilo de um modelo: confere o
   * estilo e, num dependente, traz o pai do próprio catálogo.
   */
  async paraImportar(estilo: EstiloNoIndice): Promise<{ ok: true; estilo: EstiloImportado } | { ok: false; erro: string }> {
    const texto = await this.texto(estilo);
    if (!estilo.p) return importarEstilo(texto);
    const pai = this.porNome.get(estilo.p);
    if (!pai) return { ok: false, erro: `“${estilo.t}” depende do estilo “${estilo.p}”, que não está no catálogo` };
    return importarEstilo(texto, await this.texto(pai));
  }

  /**
   * Um estilo dependente que veio num arquivo: o pai é procurado no catálogo
   * pelo endereço que o estilo dá ("http://www.zotero.org/styles/apa").
   */
  async paiPeloEndereco(endereco: string): Promise<string | undefined> {
    const nome = endereco.replace(/[/#?]+$/, "").split(/[/#?]/).pop();
    const pai = nome ? this.porNome.get(nome) : undefined;
    return pai && !pai.p ? this.texto(pai) : undefined;
  }
}
