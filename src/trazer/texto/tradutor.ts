// O tradutor da porta de entrada (16a): da forma comum (forma.ts) para os blocos do Apud.
//
// É um só para o colar e para todos os formatos. Ele decide o que fazer com o que não tem lugar no
// .apud e junta, para a conferência, o que foi reconhecido, o que ficou como texto simples e o que não
// veio: nada se perde em silêncio.
//
// O que não tem lugar no .apud (decisão do Claude, 09/12/2026; registrada no plano, item 16):
// - **tem um lugar parecido:** vai para ele e entra em "ficou como texto simples". O título de nível 6
//   vira nível 5; a célula com vários parágrafos fica com eles numa linha
//   só (a célula do Apud tem um parágrafo); a tabela ou a lista dentro de uma célula vira o texto dela;
//   a caixa de texto vira parágrafos no lugar dela.
// - **não tem texto nem lugar:** não entra e fica em "não veio", com o conteúdo à vista para a pessoa
//   refazer à mão: o comentário (com o texto dele), o endereço de um link (com o texto e o endereço), a
//   imagem que não foi achada, a equação que não deu para ler, o texto apagado no controle de alterações.
// - **é aparência:** não entra e não é listado, porque o modelo decide (a fonte, o tamanho, a cor, o
//   tachado, o alinhamento, o recuo, a quebra de página feita à mão, a linha horizontal).
// - **a quebra de linha dentro do bloco** (Shift+Enter no Word, <br>) vira um parágrafo novo, como no
//   colar só o texto; no título, na célula e na nota, vira um espaço.

import { ehFormula, ORDEM_DAS_MARCAS, textosDosBlocos, textoSimples, type Algoritmo, type Bloco, type BlocoDaAbertura, type Citacao, type Codigo, type Enunciado, type Equacao, type Imagem, type ItemDeLista, type JuncaoDeCelulas, type Marca, type ObraCitada, type Referencia, type Trecho, type TrechoDaNota, type TrechoDeTexto, type TrechoDoResumo } from "../../documento/modelo";
import { comNiveisCertos, semOItalicoDoComentario } from "../../algoritmo/trechos";
import { CODIGO_DA_LINHA, codigoDeFora, linhasCitadasQueValem } from "../../documento/codigo";
import { codigoNovo } from "../../documento/codigo-novo";
import { CODIGO_DO_ENUNCIADO, CODIGO_DO_ITEM, comOsEnunciadosCertos, outroNomeValido } from "../../documento/enunciados";
import { CODIGO_DA_EQUACAO, semLinhasVazias } from "../../documento/equacao";
import { normalizar } from "../../documento/tiptap";
import { comOTitulo, semEspacosNasPontas, type ComTitulo } from "../../documento/titulo-com-forma";
import { semControles } from "../../documento/texto-limpo";
import { imagemDosBytes } from "../../editor/imagens";
import { numeracaoDeFora } from "../../equacoes/de-fora";
import { codigoEmTexto, formulaEmTexto } from "../../equacoes/texto";
import { LIGACOES_DA_LINHA, LIGACOES_DO_ITEM, PALAVRAS_DA_LINHA, noMeioDaFrase, PALAVRAS_DO_ITEM } from "../../modelos/alvos";
import { COM_MAIUSCULA_NA_FRASE, SEM_NUMERO_NO_INICIO } from "../../modelos/enunciados";
import { separarEquacoes, type EquacaoAchada } from "./equacoes";
import type { SugestaoDaConferencia } from "./reconhecer";
import { comecoDoTexto, textoCorrido, type AlgoritmoDeFora, type AvisoDeFora, type BlocoDeFora, type CelulaDeFora, type CitacaoDeFora, type CodigoDeFora, type DadosDeFora, type DocumentoDeFora, type EnunciadoDeFora, type FormulaDeFora, type ImagemDeFora, type ItemDeFora, type PedacoDeFora, type ReferenciaDeFora, type TextoDeFora, type TextoDaAberturaDeFora } from "./forma";

/** O que foi reconhecido, em números (a primeira parte da conferência). */
export interface Reconhecido {
  titulos: number;
  paragrafos: number;
  citacoesLongas: number;
  listas: number;
  notas: number;
  tabelas: number;
  figuras: number;
  /** Os blocos de código (R27d-1). */
  codigos?: number;
  algoritmos?: number;
  /** As fórmulas na frase e as equações em linha própria (R27b). */
  equacoes?: number;
  /** Os teoremas, as definições e as demonstrações (R27c). */
  enunciados?: number;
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
  imagemDosBytes(i.bytes, i.formato, i.nome ?? "imagem", i.largura && i.altura ? { largura: i.largura, altura: i.altura } : undefined, i.pagina);

/** Quantas coisas a conferência tem para mostrar além dos números (o colar só avisa quando há). */
export const quantosAvisos = (c: Conferencia) => c.simples.reduce((n, l) => n + l.ocorrencias.length, 0) + c.naoVeio.reduce((n, l) => n + l.ocorrencias.length, 0);

/** Traduz a forma comum para os blocos do Apud, com a conferência. */
export async function traduzir(doc: DocumentoDeFora, opcoes: OpcoesDoTradutor = {}): Promise<TextoTrazido> {
  const t = new Traducao(opcoes.prepararImagem ?? prepararComoVeio, new Map((doc.obras ?? []).map((o) => [o.chave, o.referencia])), opcoes.lerCaminho);
  for (const aviso of doc.avisos) t.avisar(aviso);
  t.acharAsEquacoes(doc.blocos);
  t.acharOsEnunciados(doc.blocos);
  for (const b of doc.blocos) {
    const antes = t.blocos.length;
    await t.bloco(b);
    if (b.noEnunciado) for (const novo of t.blocos.slice(antes)) novo.noEnunciado = true;
  }
  for (const a of doc.abertura ?? []) t.textoDaAbertura(a);
  t.ligarAsReferencias();
  const blocos = comOsEnunciadosCertos(t.blocos);
  return {
    blocos,
    imagens: t.imagens,
    referencias: t.referencias(),
    abertura: t.abertura,
    ...(doc.dados && Object.keys(doc.dados).length ? { dados: doc.dados } : {}),
    conferencia: t.conferencia(),
    ...(t.pistas.some(Boolean) && blocos.length === t.blocos.length ? { pistas: t.pistas } : {}),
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
  /** As equações com número que algum campo pode apontar, pelos marcadores delas (R27b); `linha`: a de cada linha com número próprio. */
  private apontaveis = new Map<string, { de: FormulaDeFora; linha?: number }>();
  /** Os códigos de quem foi apontado: o da equação e os das linhas. */
  private codigos = new Map<FormulaDeFora, { id?: string; linhas: Map<number, string> }>();
  private equacoes: { de: FormulaDeFora; bloco: Equacao }[] = [];
  /** As linhas dos códigos que algum campo pode apontar, e o identificador das que foram mesmo apontadas (R27d-1). */
  private linhasApontadas = new Map<string, { de: CodigoDeFora | AlgoritmoDeFora; linha: number }>();
  private codigosDasLinhas = new Map<CodigoDeFora | AlgoritmoDeFora, Map<number, string>>();
  private codigosLidos: { de: CodigoDeFora; bloco: Codigo }[] = [];
  private algoritmosLidos: { de: AlgoritmoDeFora; bloco: Algoritmo }[] = [];
  /** Os enunciados e os itens de lista que algum campo aponta, pelo marcador deles (R27c). */
  private lugares = new Map<string, LugarApontado>();
  /** O código de cada um que foi mesmo apontado, e o que ele virou no trabalho. */
  private codigosDosLugares = new Map<EnunciadoDeFora | ItemDeFora, string>();
  private viraram = new Map<EnunciadoDeFora | ItemDeFora, Enunciado | ItemDeLista>();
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
        for (const parte of linhasDe(b.conteudo).flatMap(separarEquacoes)) {
          if ("equacao" in parte) {
            this.equacao(parte.equacao);
            continue;
          }
          const trechos = this.trechos(parte.pedacos);
          if (!temTexto(trechos)) continue;
          this.blocos.push({ tipo: "paragrafo", trechos });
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
      case "enunciado": {
        // O número se guarda só quando ele não é o do costume do tipo (uma Observação com número, um Teorema sem).
        const comNumero = b.comNumero === !SEM_NUMERO_NO_INICIO.has(b.especie) ? undefined : b.comNumero;
        const outro = b.outro && outroNomeValido(b.outro);
        const bloco: Enunciado = { tipo: "enunciado", especie: b.especie, ...(outro ? { outro } : {}), ...(comNumero === undefined ? {} : { comNumero }), trechos: this.trechos(b.nome) };
        this.blocos.push(bloco);
        this.viraram.set(b, bloco);
        this.contagem.enunciados = (this.contagem.enunciados ?? 0) + 1;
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
      case "codigo":
        return this.codigo(b);
      case "algoritmo":
        return this.algoritmo(b);
    }
  }

  /** Um texto da Abertura (16c): o bloco dela, com só o que a Abertura aceita (texto com marcas). */
  textoDaAbertura(a: TextoDaAberturaDeFora) {
    const paragrafos = (ps: PedacoDeFora[][]): TrechoDeTexto[][] => ps.map((p) => this.soTexto(p)).filter(temTexto);
    this.perto = "";
    switch (a.tipo) {
      case "resumo": {
        const ps = a.paragrafos.map((p) => this.comFormulas(p)).filter(temTexto);
        if (ps.length > 1) this.avisar({ grupo: "simples", rotulo: "Resumo com mais de um parágrafo (ficou num só)", perto: comecoDoTexto(textoSimples(ps[0])) });
        const titulo = comOTitulo<ComTitulo>({}, "titulo", semEspacosNasPontas(a.titulo ? this.comFormulas(a.titulo) : []));
        const trechos = normalizar(ps.flatMap((p, i) => (i ? [{ texto: " " }, ...p] : p))) as TrechoDoResumo[];
        this.abertura.push({ tipo: "resumo", idioma: a.idioma, ...(titulo.titulo ? titulo : {}), trechos, palavrasChave: a.palavrasChave });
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
    return this.comFormulas(conteudo).map((t) => {
      if (!ehFormula(t)) return t;
      const texto = formulaEmTexto(t);
      this.avisar({ grupo: "simples", rotulo: "Fórmula num texto da Abertura (ficou como texto)", detalhe: texto });
      return { texto };
    });
  }

  /** O mesmo, com as fórmulas: o resumo as aceita. */
  private comFormulas(conteudo: PedacoDeFora[]): TrechoDoResumo[] {
    return this.trechos(conteudo, "texto").filter((t): t is TrechoDoResumo => "texto" in t || ehFormula(t));
  }

  /** Os parágrafos de um conteúdo: cada quebra de linha começa um, e os vazios saem. */
  private partes(conteudo: PedacoDeFora[]): Trecho[][] {
    return linhasDe(conteudo).map((p) => this.trechos(p)).filter(temTexto);
  }

  // -------------------------------------------------------------------------
  // As equações (R27b)

  /** Antes de traduzir: a referência pode vir antes da equação que ela aponta. */
  acharAsEquacoes(blocos: readonly BlocoDeFora[]) {
    for (const b of blocos) {
      if (b.tipo !== "paragrafo") continue;
      for (const parte of linhasDe(b.conteudo).flatMap(separarEquacoes)) {
        if (!("equacao" in parte) || !(parte.equacao.numero || parte.equacao.numeros)) continue;
        const { de } = parte.equacao;
        for (const m of de.marcadores ?? []) this.apontaveis.set(m, { de });
        de.marcadoresDasLinhas?.forEach((ms, linha) => ms.forEach((m) => this.apontaveis.set(m, { de, linha })));
      }
    }
  }

  // -------------------------------------------------------------------------
  // Os enunciados (R27c)

  /** Antes de traduzir, como nas equações: o que os campos podem apontar. */
  acharOsEnunciados(blocos: readonly BlocoDeFora[]) {
    let enunciado: EnunciadoDeFora | undefined;
    for (const b of blocos) {
      if (b.tipo === "enunciado") enunciado = b;
      else if (!b.noEnunciado) enunciado = undefined;
      if (b.tipo === "codigo") for (const { linha, marcador } of b.marcadores ?? []) this.linhasApontadas.set(marcador, { de: b, linha });
      if (b.tipo === "algoritmo") b.linhas.forEach((l, linha) => l.marcador && this.linhasApontadas.set(l.marcador, { de: b, linha }));
      if (b.tipo === "enunciado" && b.marcador) this.lugares.set(b.marcador, { de: b });
      if (b.tipo === "lista") for (const i of b.itens) if (i.marcador) this.lugares.set(i.marcador, { de: i, ...(enunciado ? { enunciado } : {}) });
    }
  }

  private codigoDoLugar({ de }: LugarApontado): string {
    const id = this.codigosDosLugares.get(de) ?? codigoNovo("tipo" in de ? CODIGO_DO_ENUNCIADO : CODIGO_DO_ITEM);
    this.codigosDosLugares.set(de, id);
    return id;
  }

  /**
   * O campo que mostra o número de um enunciado, ou o de um item, com as palavras que o programa escreve em volta: "teorema 2.1" e
   * "item (iii) do teorema 2.1" voltam inteiros; com outra palavra antes, é a referência "só o número", e a palavra é da pessoa.
   * Devolve quantos pedaços depois deste ela levou, ou -1 quando não é uma referência que se conheça.
   */
  private referenciaALugar(pedacos: PedacoDeFora[], i: number, saida: Trecho[]): number {
    const p = pedacos[i] as ReferenciaDeFora;
    const lugar = this.lugares.get(p.marcador);
    if (!lugar) return -1;
    const [escrito, depois] = partirNoNumero(textoCorrido(p.escrito));
    if (!escrito) return -1;
    const por = (alvo: LugarApontado, soNumero: boolean) => {
      saida.push({ referenciaCruzada: { alvo: this.codigoDoLugar(alvo), ...(soNumero ? { soNumero: true as const } : {}) } });
      if (depois) saida.push({ texto: depois });
    };
    if (lugar.de.tipo === "enunciado") {
      const palavra = nomesNaFrase(lugar.de.palavra).find((n) => terminaCom(saida, `${n} `));
      // "conjectura 2.1, item (i)": o enunciado vem antes do item dele.
      const doItem = palavra && this.lugarAdiante(pedacos, i, PALAVRAS_DO_ITEM.map((x) => `, ${x} `));
      if (palavra) tirarDoFim(saida, palavra.length + 1);
      if (!doItem || doItem.lugar.enunciado !== lugar.de) {
        por(lugar, !palavra);
        return 0;
      }
      por(doItem.lugar, false);
      return doItem.quantos;
    }
    const palavra = PALAVRAS_DO_ITEM.find((n) => terminaCom(saida, `${n} `));
    const { enunciado } = lugar;
    if (!enunciado) {
      if (palavra) tirarDoFim(saida, palavra.length + 1);
      por(lugar, !palavra);
      return 0;
    }
    const emVolta = nomesNaFrase(enunciado.palavra).flatMap((n) => LIGACOES_DO_ITEM.map((l) => ` ${l}${n}`));
    if (palavra && enunciado.comNumero) {
      const adiante = this.lugarAdiante(pedacos, i, emVolta.map((x) => `${x} `));
      if (adiante?.lugar.de === enunciado) {
        tirarDoFim(saida, palavra.length + 1);
        por(lugar, false);
        return adiante.quantos;
      }
    } else if (palavra) {
      // O enunciado sem número não tem campo: "item (i) da demonstração" acaba em texto.
      const proximo = pedacos[i + 1];
      const achado = proximo?.tipo === "texto" ? emVolta.find((x) => proximo.texto.startsWith(x)) : undefined;
      if (achado && proximo?.tipo === "texto") {
        tirarDoFim(saida, palavra.length + 1);
        por(lugar, false);
        proximo.texto = proximo.texto.slice(achado.length);
        return 0;
      }
    }
    por(lugar, true);
    return 0;
  }

  /** "linha 7 do Código 1" (R27d-1): o 7 é um campo; a palavra antes e o código depois são da referência, se estão escritos assim. */
  private referenciaALinha(pedacos: PedacoDeFora[], i: number, saida: Trecho[]): number {
    const p = pedacos[i] as ReferenciaDeFora;
    const lugar = this.linhasApontadas.get(p.marcador);
    if (!lugar) return -1;
    const [escrito, resto] = partirNoNumero(textoCorrido(p.escrito));
    if (!escrito) return -1;
    const palavra = PALAVRAS_DA_LINHA.find((n) => terminaCom(saida, `${n} `));
    let j = i + 1;
    let depois = resto;
    for (; pedacos[j]?.tipo === "texto"; j++) depois += (pedacos[j] as TextoDeFora).texto;
    const doCodigo = palavra && !resto ? DO_CODIGO.exec(depois)?.[0].length : undefined;
    const ids = this.codigosDasLinhas.get(lugar.de) ?? new Map<number, string>();
    this.codigosDasLinhas.set(lugar.de, ids);
    const id = ids.get(lugar.linha) ?? codigoNovo(CODIGO_DA_LINHA);
    ids.set(lugar.linha, id);
    if (palavra && doCodigo) tirarDoFim(saida, palavra.length + 1);
    saida.push({ referenciaCruzada: { alvo: id, ...(doCodigo ? {} : { soNumero: true as const }) } });
    if (resto) saida.push({ texto: resto });
    if (!doCodigo) return 0;
    // O que se escreveu depois do código volta para o texto.
    let falta = doCodigo;
    for (let k = i + 1; k < j && falta > 0; k++) {
      const t = pedacos[k] as TextoDeFora;
      const tira = Math.min(falta, t.texto.length);
      t.texto = t.texto.slice(tira);
      falta -= tira;
    }
    return 0;
  }

  /** O próximo campo, se entre ele e o pedaço `i` só há um destes textos, e quantos pedaços vão até ele. */
  private lugarAdiante(pedacos: PedacoDeFora[], i: number, entre: readonly string[]): { lugar: LugarApontado; quantos: number } | undefined {
    let j = i + 1;
    let texto = "";
    for (; pedacos[j]?.tipo === "texto"; j++) texto += (pedacos[j] as TextoDeFora).texto;
    const p = pedacos[j];
    const lugar = p?.tipo === "referencia" && entre.includes(texto) ? this.lugares.get(p.marcador) : undefined;
    return lugar && { lugar, quantos: j - i };
  }

  private equacao({ de, ...lida }: EquacaoAchada) {
    const bloco: Equacao = { tipo: "equacao", formula: lida.codigo, ...numeracaoDeFora(lida) };
    this.blocos.push(bloco);
    this.equacoes.push({ de, bloco });
    this.contarEquacao(de);
  }

  private contarEquacao(de: FormulaDeFora) {
    this.contagem.equacoes = (this.contagem.equacoes ?? 0) + 1;
    if (de.mudou) this.avisar({ grupo: "simples", rotulo: "Equação com um desenho de letra que não tem aqui (a letra veio, com outro desenho)", detalhe: codigoEmTexto(de.codigo) });
  }

  /** O código de uma equação (ou de uma linha dela) que alguém aponta. */
  private codigoDaEquacao({ de, linha }: { de: FormulaDeFora; linha?: number }): string {
    const c = this.codigos.get(de) ?? { linhas: new Map<number, string>() };
    this.codigos.set(de, c);
    const id = (linha === undefined ? c.id : c.linhas.get(linha)) ?? codigoNovo(CODIGO_DA_EQUACAO);
    if (linha === undefined) c.id = id;
    else c.linhas.set(linha, id);
    return id;
  }

  /** Depois de traduzir: o que foi apontado (a equação, o enunciado, o item) ganha o código que a referência usa. */
  ligarAsReferencias() {
    for (const [de, id] of this.codigosDosLugares) {
      const virou = this.viraram.get(de);
      if (virou) virou.id = id;
    }
    for (const { de, bloco } of this.codigosLidos) {
      const ids = this.codigosDasLinhas.get(de);
      if (ids) bloco.linhasCitadas = linhasCitadasQueValem([...ids].map(([linha, id]) => ({ id, linha })), bloco.codigo);
    }
    for (const { de, bloco } of this.algoritmosLidos) for (const [linha, id] of this.codigosDasLinhas.get(de) ?? []) bloco.linhas[linha].id = id;
    for (const { de, bloco } of this.equacoes) {
      const c = this.codigos.get(de);
      if (!c) continue;
      if (c.id) bloco.id = c.id;
      if (!c.linhas.size) continue;
      const linhas = Array.from({ length: Math.max(bloco.linhas?.length ?? 0, ...[...c.linhas.keys()].map((k) => k + 1)) }, (_, k) => ({ ...bloco.linhas?.[k], ...(c.linhas.has(k) ? { id: c.linhas.get(k) } : {}) }));
      bloco.linhas = semLinhasVazias(linhas);
    }
  }

  /**
   * O campo que mostra o número de uma equação vira a referência "só o número": a palavra de antes fica como a pessoa escreveu. Os
   * parênteses em volta saem, porque quem os põe é o modelo.
   */
  private referencia(p: ReferenciaDeFora, saida: Trecho[], proximo: TextoDeFora | undefined): boolean {
    const alvo = this.apontaveis.get(p.marcador);
    const escrito = /^([^\d([]*?\s*)([([]?)\s*(?:(?<!\p{L})(?:\p{L}|[IVXLC]{2,})[.\-–]?)?\d[\p{L}\d.\-–]*\s*[)\]]?$/u.exec(textoCorrido(p.escrito));
    if (!alvo || !escrito) return false;
    if (escrito[1]) saida.push({ texto: escrito[1] });
    let linha = alvo.linha;
    // "(3b)": o campo mostra o 3, e a letra vem escrita depois dele.
    const letra = /^(\p{Ll}+)(?=[)\]\s.,;]|$)/u.exec(proximo?.texto ?? "")?.[1];
    if (letra && linha === undefined) {
      const k = alvo.de.numeros?.findIndex((n) => n?.endsWith(letra)) ?? -1;
      if (k >= 0) {
        linha = k;
        proximo!.texto = proximo!.texto.slice(letra.length);
      }
    }
    const antes = saida[saida.length - 1];
    if (!escrito[2] && antes && "texto" in antes && /[([]$/.test(antes.texto) && /^[)\]]/.test(proximo?.texto ?? "")) {
      antes.texto = antes.texto.slice(0, -1);
      proximo!.texto = proximo!.texto.slice(1);
    }
    saida.push({ referenciaCruzada: { alvo: this.codigoDaEquacao({ de: alvo.de, ...(linha === undefined ? {} : { linha }) }), soNumero: true } });
    return true;
  }

  private itens(itens: ItemDeFora[]): ItemDeLista[] {
    const saida: ItemDeLista[] = [];
    for (const item of itens) {
      const paragrafos = item.paragrafos.flatMap((p) => this.partes(p));
      const subitens = item.subitens?.length ? this.itens(item.subitens) : [];
      if (!paragrafos.length && !subitens.length) continue;
      const [primeiro = [], ...resto] = paragrafos;
      const virou: ItemDeLista = { trechos: primeiro, ...(resto.length ? { maisParagrafos: resto } : {}), ...(subitens.length ? { subitens } : {}) };
      saida.push(virou);
      this.viraram.set(item, virou);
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
    const alinhamentos = grade.celulas.flatMap((linha, l) => linha.flatMap((celula, coluna) => (celula?.pelaVirgula && l >= cabecalho ? [{ linha: l, coluna, alinhamento: "pela vírgula" as const }] : [])));
    this.blocos.push({
      tipo: "tabela",
      linhas,
      cabecalho,
      ...(grade.juncoes.length ? { juncoes: grade.juncoes } : {}),
      ...(alinhamentos.length ? { alinhamentos } : {}),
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

  /** O código entra como estava: nada dele passa pelas arrumações do texto. */
  private codigo(b: CodigoDeFora) {
    if (!b.codigo.trim() && !b.titulo?.length && !b.fonte?.length) return;
    const bloco: Codigo = {
      tipo: "codigo",
      codigo: codigoDeFora(b.codigo),
      ...(b.linguagem ? { linguagem: b.linguagem } : {}),
      ...(b.numerarLinhas ? { numerarLinhas: true } : {}),
      titulo: b.titulo ? this.trechos(b.titulo) : [],
      fonte: b.fonte ? this.trechos(b.fonte) : [],
    };
    this.blocos.push(bloco);
    this.codigosLidos.push({ de: b, bloco });
    this.contagem.codigos = (this.contagem.codigos ?? 0) + 1;
  }

  private algoritmo(b: AlgoritmoDeFora) {
    const bloco: Algoritmo = {
      tipo: "algoritmo",
      // O itálico do comentário é do programa: ele não fica guardado.
      linhas: comNiveisCertos(b.linhas.map((l) => ({ nivel: l.nivel, trechos: semOItalicoDoComentario(this.trechos(l.conteudo)) }))),
      ...(b.semNumeros ? { semNumeros: true as const } : {}),
      titulo: b.titulo ? this.trechos(b.titulo) : [],
      fonte: b.fonte ? this.trechos(b.fonte) : [],
    };
    this.blocos.push(bloco);
    this.algoritmosLidos.push({ de: b, bloco });
    this.contagem.algoritmos = (this.contagem.algoritmos ?? 0) + 1;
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
    const pedacos = conteudo.map((p) => (p.tipo === "texto" ? { ...p } : p));
    for (let i = 0; i < pedacos.length; i++) {
      const p = pedacos[i];
      if (p.tipo === "quebra") saida.push({ texto: " " });
      else if (p.tipo === "formula") {
        saida.push({ formula: p.codigo });
        const numero = p.numero ?? p.numeros?.find(Boolean);
        if (numero) saida.push({ texto: ` (${numero})` });
        this.contarEquacao(p);
      } else if (p.tipo === "referencia") {
        const levou = modo === "texto" ? -1 : Math.max(this.referenciaALinha(pedacos, i, saida), this.referenciaALugar(pedacos, i, saida));
        if (levou >= 0) {
          i += levou;
          continue;
        }
        const proximo = pedacos[i + 1];
        if (modo === "texto" || !this.referencia(p, saida, proximo?.tipo === "texto" ? proximo : undefined)) saida.push(...this.comMarcas(p.escrito));
      }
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
      } else saida.push(...this.comMarcas([p]));
    }
    // Vários espaços seguidos (o Word os escreve com o espaço que não quebra) viram um; um espaço que não quebra sozinho fica.
    // Os caracteres de controle somem, e a quebra manual do Word (`\v`) vira espaço, como a quebra (R0c-1).
    const juntos = normalizar(saida).map((t) => ("texto" in t ? { ...t, texto: t.marcas?.includes("codigo") ? semControles(t.texto).replace(/[\r\n]/g, " ") : semControles(t.texto).replace(/[ \t\r\n]+/g, " ").replace(/[ \u00a0]{2,}/g, " ") } : t));
    return aparar(juntos);
  }

  private comMarcas(pedacos: readonly PedacoDeFora[]): TrechoDeTexto[] {
    return pedacos.flatMap((p) => {
      if (p.tipo !== "texto") return [];
      const marcas = new Set<Marca>();
      for (const m of p.marcas ?? []) marcas.add(m);
      // Um exclui o outro (R23): o arquivo de fora que traz os dois no mesmo trecho fica com o sobrescrito.
      if (marcas.has("sobrescrito")) marcas.delete("subscrito");
      const ordenadas = ORDEM_DAS_MARCAS.filter((m) => marcas.has(m));
      return [{ texto: p.texto, ...(ordenadas.length ? { marcas: ordenadas } : {}) }];
    });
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

/** " do Código 1", como o programa o escreve depois do número da linha, em qualquer idioma. */
const DO_CODIGO = new RegExp(`^ (?:${LIGACOES_DA_LINHA.join("|")})\\p{L}+(?:[ -]\\p{L}+)? (?:\\p{Lu}[.\\-–]?)?\\d+(?:[.\\-–]\\d+)*`, "u");

/** O que um campo pode apontar (R27c): um enunciado ou um item de lista, com o enunciado em que ele está. */
type LugarApontado = { de: EnunciadoDeFora & { marcador: string }; enunciado?: undefined } | { de: ItemDeFora & { tipo?: undefined }; enunciado?: EnunciadoDeFora };

/** O nome do tipo como o programa o escreve no meio da frase: "teorema" e, nos idiomas em que ele leva maiúscula, "Theorem". */
const nomesNaFrase = (palavra: string): string[] => [...new Set([noMeioDaFrase(palavra, "pt-BR"), ...(COM_MAIUSCULA_NA_FRASE.has(palavra) ? [palavra] : [])])];

/** "(iii)" ou "2.1", e o que a pessoa escreveu colado nele no Word. */
function partirNoNumero(texto: string): [string, string] {
  const m = /^(\([^()\s]+\)|[\p{L}\d]+(?:[.\-–][\p{L}\d]+)*[).]?)(.*)$/u.exec(texto);
  return m ? [m[1], m[2]] : ["", ""];
}

/** Os textos do fim da saída, juntos, acabam neste texto? */
function terminaCom(saida: readonly Trecho[], fim: string): boolean {
  let texto = "";
  for (let i = saida.length - 1; i >= 0 && texto.length <= fim.length; i--) {
    const t = saida[i];
    if (!("texto" in t)) break;
    texto = t.texto + texto;
  }
  // "subitem " não é "item ".
  return texto.endsWith(fim) && !/[\p{L}\p{N}]$/u.test(texto.slice(0, -fim.length));
}

function tirarDoFim(saida: Trecho[], n: number) {
  while (n > 0) {
    const t = saida[saida.length - 1] as TrechoDeTexto;
    if (t.texto.length > n) {
      saida[saida.length - 1] = { ...t, texto: t.texto.slice(0, -n) };
      return;
    }
    n -= t.texto.length;
    saida.pop();
  }
}

/** O conteúdo partido nas quebras de linha. */
function linhasDe(conteudo: readonly PedacoDeFora[]): PedacoDeFora[][] {
  const linhas: PedacoDeFora[][] = [[]];
  for (const p of conteudo) {
    if (p.tipo === "quebra") linhas.push([]);
    else linhas[linhas.length - 1].push(p);
  }
  return linhas;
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

/** O trecho de código na frase: os espaços dele são dele. */
const ehCodigo = (t: TrechoDeTexto): boolean => !!t.marcas?.includes("codigo");

/** Tira os espaços do começo e do fim (e os duplos entre pedaços vizinhos). */
function aparar(trechos: Trecho[]): Trecho[] {
  const saida = trechos.map((t) => ({ ...t }));
  // Espaço duplo na emenda de dois pedaços ("negrito " + " normal").
  for (let i = 1; i < saida.length; i++) {
    const a = saida[i - 1];
    const b = saida[i];
    if ("texto" in a && "texto" in b && !ehCodigo(a) && !ehCodigo(b) && a.texto.endsWith(" ") && b.texto.startsWith(" ")) b.texto = b.texto.slice(1);
  }
  const primeiro = saida[0];
  if (primeiro && "texto" in primeiro && !ehCodigo(primeiro)) primeiro.texto = primeiro.texto.replace(/^ +/, "");
  const ultimo = saida[saida.length - 1];
  if (ultimo && "texto" in ultimo && !ehCodigo(ultimo)) ultimo.texto = ultimo.texto.replace(/ +$/, "");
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
    case "codigo":
      return b.titulo ? textoCorrido(b.titulo) || b.codigo : b.codigo;
    case "algoritmo":
      return textoCorrido(b.titulo ?? []) || b.linhas.map((l) => textoCorrido(l.conteudo)).join(" ");
    case "listaDeReferencias":
      return "";
    case "enunciado":
      return textoCorrido(b.nome);
  }
}

/** Como a citação que virou citação do programa estava escrita no arquivo: o reconhecimento precisa do texto quando ela vai para a Abertura, que não aceita citações. */
const comoEstavaEscrita = new WeakMap<Citacao, string>();

/** O texto com as marcas, sem citação nem nota (a Abertura não as aceita): elas ficam como texto, no lugar (R17c). As fórmulas também. */
export const soOTexto = (trechos: readonly Trecho[], aoTirarCitacao?: (escrita: string) => void): TrechoDeTexto[] =>
  normalizar(textoComFormulas(trechos, aoTirarCitacao).map((t) => (ehFormula(t) ? { texto: formulaEmTexto(t) } : t))) as TrechoDeTexto[];

/** O mesmo, com as fórmulas: o resumo as aceita. */
export function textoComFormulas(trechos: readonly Trecho[], aoTirarCitacao?: (escrita: string) => void): TrechoDoResumo[] {
  const saida: TrechoDoResumo[] = [];
  for (const t of trechos) {
    if ("texto" in t || ehFormula(t)) saida.push({ ...t });
    else if ("nota" in t) {
      const nota = textoComFormulas(t.nota.trechos, aoTirarCitacao);
      if (!nota.length) continue;
      // A nota vem colada à palavra: no meio do texto, um espaço as separa.
      const antes = saida[saida.length - 1];
      if (antes && !("texto" in antes && /\s$/.test(antes.texto))) saida.push({ texto: " " });
      saida.push(...nota);
    } else {
      const escrita = "citacao" in t ? comoEstavaEscrita.get(t.citacao) : undefined;
      if (!escrita) continue;
      aoTirarCitacao?.(escrita);
      saida.push({ texto: escrita });
    }
  }
  return normalizar(saida) as TrechoDoResumo[];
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
