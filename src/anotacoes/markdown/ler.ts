// Um arquivo de Markdown como uma página de anotações (R15f): o que o Notion e o Obsidian exportam, e o que sai de "Exportar em
// Markdown…" (escrever.ts), que volta igual. Quem lê o Markdown é o leitor do programa (trazer/texto/markdown.ts); aqui, cada
// pedaço dele vira um bloco: o que tem `>` é uma citação, com o remendo das linhas quebradas e a página no lugar dela; títulos,
// listas e tarefas, os blocos de mesmo nome; o resto, texto. O que as anotações não guardam (imagens, tabelas, páginas de dentro)
// é contado, e o texto dele fica.

import { separarOCabecalho } from "../../trazer/texto/cabecalho";
import { LITERAL } from "../../trazer/texto/fonte";
import { textoCorrido, type BlocoDeFora, type ItemDeFora, type PedacoDeFora } from "../../trazer/texto/forma";
import { lerMarkdown, PAGINA_DE_DENTRO } from "../../trazer/texto/markdown";
import { remendar } from "../editor/remendar";
import type { ConteudoDoBloco, ObraDaAnotacao, TextoDaAnotacao, TipoDeTexto, TrechoDaAnotacao } from "../modelo";
import { semLetra } from "../mudancas";
import { textoSemEmendas } from "../somar";
import { semLiterais, textoDosPedacos } from "./corrido";
import { acharDeOndeE, lerDeOndeVem, type ObrasPeloTitulo, type OndeEscrito } from "./de-quem";
import { COMENTARIO, REFERENCIA } from "./escrever";

/** Um bloco lido. A citação ainda não tem a obra: ela depende da página para onde vai e da Biblioteca. */
export type BlocoLido = ConteudoDoBloco | { tipo: "divisoria" } | { tipo: "citacao-lida"; trecho: TextoDaAnotacao; onde?: OndeEscrito; comentario?: TextoDaAnotacao };

/** O que não veio, para a frase única da janela. */
export interface OQueNaoVeio {
  imagens: number;
  tabelas: number;
  /** Os arquivos das páginas de dentro que o texto cita. */
  paginas: string[];
}

export interface PaginaLida {
  titulo: string;
  /** A linha "Referência: …" que "Exportar em Markdown…" escreve embaixo do título. */
  referencia?: TextoDaAnotacao;
  blocos: BlocoLido[];
  naoVeio: OQueNaoVeio;
}

const letras = (t: TextoDaAnotacao) => t.map((x) => x.texto).join("");
const limpo = (t: TextoDaAnotacao): TextoDaAnotacao => textoSemEmendas(semLiterais(t));

/** O texto sem espaço nem quebra nas pontas. */
function aparado(t: TextoDaAnotacao): TextoDaAnotacao {
  const saida = t.map((x) => ({ ...x }));
  while (saida.length && !(saida[0].texto = saida[0].texto.trimStart())) saida.shift();
  while (saida.length && !(saida[saida.length - 1].texto = saida[saida.length - 1].texto.trimEnd())) saida.pop();
  return saida;
}
const corrido = (p: readonly PedacoDeFora[]) => aparado(limpo(textoDosPedacos(p)));

export async function lerPagina(arquivo: string, tituloDoArquivo: string): Promise<PaginaLida> {
  const { yaml, resto } = separarOCabecalho(arquivo);
  const lido = await lerMarkdown(resto, { nome: "", apoio: [], anotacoes: true });
  const { blocos: deFora, avisos } = lido.documento;
  const leitor = new Leitor();
  const tituloDoCabecalho = /^t[ií]t(?:le|ulo):[ \t]*(["']?)(.+)\1[ \t]*$/im.exec(yaml ?? "")?.[2];

  // O primeiro título de nível 1, se nada vem antes dele, é o da página.
  const [primeiro, ...depois] = deFora;
  const temTitulo = primeiro?.tipo === "titulo" && primeiro.nivel === 1;
  const titulo = temTitulo ? letras(corrido(primeiro.conteudo)).replace(/\s+/g, " ") : (tituloDoCabecalho ?? tituloDoArquivo);
  const corpo = temTitulo ? depois : deFora;
  leitor.temNivelUm = corpo.some((b) => b.tipo === "titulo" && b.nivel === 1);

  // Os dados do alto de um arquivo do Obsidian não têm lugar nas anotações: ficam como texto.
  const dados = (yaml ?? "").split("\n").filter((l) => l.trim() && !(tituloDoCabecalho && /^t[ií]t(?:le|ulo):/i.test(l)));
  if (dados.length) leitor.blocos.push({ tipo: "texto", texto: [{ texto: dados.join("\n") }] });

  let referencia: TextoDaAnotacao | undefined;
  const abre = corpo[0];
  if (temTitulo && abre?.tipo === "paragrafo") {
    const semRotulo = depoisDoRotulo(REFERENCIA, textoDosPedacos(abre.conteudo));
    if (semRotulo) referencia = aparado(limpo(semRotulo));
  }
  for (const b of referencia ? corpo.slice(1) : corpo) leitor.bloco(b);

  return {
    titulo,
    ...(referencia ? { referencia } : {}),
    blocos: leitor.blocos,
    naoVeio: {
      imagens: leitor.imagens + avisos.filter((a) => /^Imagem/.test(a.rotulo)).length,
      tabelas: leitor.tabelas + avisos.filter((a) => /^Tabela/.test(a.rotulo)).length,
      paginas: avisos.flatMap((a) => (a.rotulo === PAGINA_DE_DENTRO && a.detalhe ? [a.detalhe] : [])),
    },
  };
}

/** O texto depois de "Comentário:", ou nulo se ele não começa assim. Com a barra nos dois-pontos (`\:`), é da pessoa. */
function depoisDoRotulo(rotulo: string, t: TextoDaAnotacao): TextoDaAnotacao | null {
  const [abre, ...resto] = t;
  if (!abre || abre.marcas?.length || abre.marcaTexto || !abre.texto.startsWith(rotulo) || abre.texto[rotulo.length] === LITERAL) return null;
  return [{ texto: abre.texto.slice(rotulo.length) }, ...resto];
}

class Leitor {
  readonly blocos: BlocoLido[] = [];
  temNivelUm = false;
  imagens = 0;
  tabelas = 0;

  private texto(tipo: TipoDeTexto, conteudo: readonly PedacoDeFora[]) {
    const texto = corrido(conteudo);
    if (!semLetra(texto)) this.blocos.push({ tipo, texto });
  }

  bloco(b: BlocoDeFora): void {
    switch (b.tipo) {
      case "titulo":
        return this.texto(b.nivel === 1 || (b.nivel === 2 && !this.temNivelUm) ? "titulo" : "subtitulo", b.conteudo);
      case "paragrafo": {
        if (b.divisoria) return void this.blocos.push({ tipo: "divisoria" });
        const antes = this.blocos[this.blocos.length - 1];
        if (antes?.tipo === "citacao-lida" && !antes.comentario) {
          const comentario = depoisDoRotulo(COMENTARIO, textoDosPedacos(b.conteudo));
          if (comentario) {
            const dito = aparado(limpo(comentario));
            if (!semLetra(dito)) antes.comentario = dito;
            return;
          }
        }
        return this.texto("texto", b.conteudo);
      }
      case "citacaoLonga":
        return void this.blocos.push(citacaoLida(b.paragrafos));
      case "lista":
        for (const i of b.itens) this.item(i, b.numerada);
        return;
      case "tabela": {
        this.tabelas++;
        if (b.titulo) this.texto("texto", b.titulo);
        for (const linha of b.linhas) {
          const celulas = linha.map((c) => c.conteudo.map((p) => textoCorrido(p)).join(" ").trim());
          if (celulas.some(Boolean)) this.blocos.push({ tipo: "texto", texto: limpo([{ texto: celulas.join(" | ") }]) });
        }
        if (b.fonte) this.texto("texto", b.fonte);
        return;
      }
      case "figura":
        this.imagens++;
        if (b.titulo) this.texto("texto", b.titulo);
        if (b.fonte) this.texto("texto", b.fonte);
        return;
      default:
        return;
    }
  }

  private item({ paragrafos, subitens, tarefa, blocos }: ItemDeFora, numerada: boolean) {
    const [primeiro = [], ...outros] = paragrafos;
    const texto = corrido(primeiro);
    if (!semLetra(texto)) this.blocos.push(tarefa ? { tipo: "tarefa", feita: tarefa === "feita", texto } : { tipo: numerada ? "item-numerado" : "item", texto });
    for (const p of outros) this.texto("texto", p);
    for (const s of subitens ?? []) this.item(s, numerada);
    for (const b of blocos ?? []) this.bloco(b);
  }
}

/** Uma citação: cada linha que a pessoa quebrou é um parágrafo do trecho; a que o PDF quebrou se emenda. */
function citacaoLida(paragrafos: readonly PedacoDeFora[][]): BlocoLido {
  const linhas: TextoDaAnotacao[] = [];
  for (const p of paragrafos) {
    let daLinha: PedacoDeFora[] = [];
    const fechar = () => {
      linhas.push(comQuebrasDoArquivo(daLinha));
      daLinha = [];
    };
    for (const x of p) {
      if (x.tipo === "quebra") fechar();
      else daLinha.push(x);
    }
    fechar();
  }
  const vazia = (t: TextoDaAnotacao) => semLetra(semLiterais(t));
  while (linhas.length && vazia(linhas[linhas.length - 1])) linhas.pop();
  while (linhas.length && vazia(linhas[0])) linhas.shift();
  const ultima = linhas.pop();
  const { trecho: fim, onde } = ultima ? lerDeOndeVem(ultima, linhas.length > 0) : { trecho: [], onde: undefined };
  // Sem nada além do lugar, a linha era só dele.
  if (fim.length || !onde) linhas.push(fim);
  const trecho = linhas.flatMap((l, i) => [...(i ? [{ texto: "\n" }] : []), ...remendado(semLiterais(l))]);
  return { tipo: "citacao-lida", trecho: aparado(textoSemEmendas(trecho)), ...(onde ? { onde: { ...onde, ...(onde.escrito ? { escrito: remendado(onde.escrito) } : {}) } } : {}) };
}

/** Como `textoDosPedacos`, mas o fim de linha do arquivo fica, para o remendo. */
const comQuebrasDoArquivo = (p: readonly PedacoDeFora[]): TextoDaAnotacao => p.flatMap((x) => (x.tipo === "texto" && x.texto.includes("\n") ? x.texto.split(/(\n)/).flatMap((t) => (t === "\n" ? [{ ...textoDosPedacos([{ ...x, texto: "x" }])[0], texto: t }] : textoDosPedacos([{ ...x, texto: t }]))) : textoDosPedacos([x])));

/** O remendo da R15c (editor/remendar.ts) num texto com marcas: cada letra que fica leva a marca que tinha. */
function remendado(t: TextoDaAnotacao): TextoDaAnotacao {
  const antes = letras(t);
  if (!antes.includes("\n")) return t;
  const deQuem: TrechoDaAnotacao[] = t.flatMap((x) => Array.from({ length: x.texto.length }, () => x));
  const saida: TextoDaAnotacao = [];
  let i = 0;
  for (const c of remendar(antes)) {
    // O remendo só tira hífens e troca espaços: a letra seguinte é a próxima igual.
    let de: number;
    if (c.trim()) {
      while (i < antes.length && antes[i] !== c[0]) i++;
      de = i;
      i += c.length;
    } else {
      de = i;
      while (i < antes.length && !antes[i].trim()) i++;
    }
    const dono = deQuem[Math.min(de, deQuem.length - 1)];
    saida.push({ ...dono, texto: c });
  }
  return textoSemEmendas(saida);
}

/** Os blocos da página lida, na página de uma obra (ou em outra). Sem os códigos, que são de quem os guarda. */
export function blocosPara(pagina: PaginaLida, obras: ObrasPeloTitulo, daPagina: ObraDaAnotacao | null): Array<(ConteudoDoBloco & { obra?: ObraDaAnotacao }) | { tipo: "divisoria" }> {
  // A referência da obra é dela; numa página sem obra, é o que se sabe de onde veio.
  const abre: BlocoLido[] = pagina.referencia && !daPagina ? [{ tipo: "texto", texto: pagina.referencia }] : [];
  return [...abre, ...pagina.blocos].flatMap((b) => {
    if (b.tipo !== "citacao-lida") return [b];
    const { onde, comentario } = b;
    const achado = onde && acharDeOndeE(onde, obras, daPagina);
    // O que não se achou com certeza na Biblioteca continua escrito no fim do trecho.
    const trecho = onde && !achado && onde.escrito ? textoSemEmendas([...b.trecho, ...(b.trecho.length ? [{ texto: " " }] : []), ...onde.escrito]) : b.trecho;
    if (semLetra(trecho) && !comentario && !achado) return [];
    const { obra, ...dados } = achado ?? {};
    return [{ tipo: "citacao" as const, trecho, ...dados, ...(comentario ? { comentario } : {}), ...(obra ? { obra } : {}) }];
  });
}
