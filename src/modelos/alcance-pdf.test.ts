// R6k-4: as barras azuis e a frase do menu contra o PDF de verdade, bloco por bloco. O que `oQueMuda` diz que muda é
// o que muda no PDF, e o que ele diz que fica, fica: nos três campos (tamanho, entrelinha e alinhamento), em cada
// alcance ("Só este", "Iguais", "Trabalho todo", "Citação longa acompanha o texto" e "Igualar"), nos modelos do Apud e
// num modelo da pessoa.
//
// Como se sabe que um bloco mudou no PDF: cada bloco do texto começa com uma marca só dele ("Kz7"), e os pedaços do PDF
// entre uma marca e a seguinte são dele. A "impressão" do bloco é o que não depende de onde ele caiu na página: o
// tamanho da letra, onde cada linha começa e acaba (o alinhamento e a quebra das linhas) e o espaço entre as linhas
// (a entrelinha). Um bloco que só desceu (porque o de cima cresceu) não mudou.

import { describe, expect, it, vi } from "vitest";
import { carregarModelo, comoNaNorma, documentoDeProva, estilosDoApud, modeloDaPessoaCom, normaDoModeloDaPessoa } from "../../scripts/prova-lib";
import { lerPdf, type Pedaco } from "../../scripts/pdf-de-teste";
import { documentoParaTypstComLista } from "../conversor/com-lista";
import { fimDaAbertura } from "../documento/lista";
import { tituloDoComecoDe } from "../documento/titulo-do-comeco";
import type { Bloco, Documento, Trecho } from "../documento/modelo";
import type { DocumentoDeAntes } from "../forma/abertura-na-lista";
import { igualar, ligarCitacaoAcompanha, mudarOTrabalhoTodo, oQueMuda, type Escolhas, type PropriedadeDoAlcance } from "./alcance";
import { mudarTodos } from "./excecoes";
import { normaDoTrabalho } from "./norma";
import { valorEfetivo } from "./herdar";
import type { ModeloResolvido } from "./tipos";
import { normalizar } from "../perfis/texto";

vi.setConfig({ testTimeout: 600_000 });

const MAIS = " Este trecho a mais existe para o bloco ocupar mais de uma linha na página, e assim mostrar a entrelinha e o alinhamento de cada linha.";

/** O título em duas linhas, para mostrar a entrelinha e o alinhamento dele. */
const TITULO_LONGO = " e um nome bem comprido, que passa da primeira linha do título e chega a ocupar mais uma linha inteira na página";

/** A marca do bloco i do texto. */
const marca = (i: number) => `Kz${i}q`;

/** O texto do bloco, com a marca na frente e o trecho a mais atrás (sem notas: elas vão para o pé da página e se misturariam). */
function marcado(trechos: Trecho[], i: number, longo = true): Trecho[] {
  const sem = trechos.filter((t) => !("nota" in t && t.nota));
  return [{ texto: `${marca(i)} ` }, ...sem, ...(longo ? [{ texto: MAIS }] : [])];
}

/** O documento de prova com as marcas. Devolve também quantos blocos do texto há. */
export function documentoMarcado(): DocumentoDeAntes {
  const d = structuredClone(documentoDeProva().documento) as DocumentoDeAntes & { blocos: any[] };
  d.blocos = d.blocos.map((b: any, i: number) => {
    switch (b.tipo) {
      case "paragrafo":
        return { ...b, trechos: marcado(b.trechos, i) };
      case "titulo":
        return { ...b, trechos: marcado(b.trechos, i, false).concat({ texto: TITULO_LONGO }) };
      case "lista":
        return { ...b, itens: b.itens.map((it: any, k: number) => ({ ...it, trechos: k === 0 ? marcado(it.trechos, i) : marcado(it.trechos, 1000 + i * 10 + k).slice(0).map((t) => ({ texto: (t as { texto: string }).texto.replace(/^Kz\d+q /, "") })) })) };
      case "citacaoLonga":
        return { ...b, paragrafos: b.paragrafos.map((p: Trecho[], k: number) => (k === 0 ? marcado(p, i) : p)) };
      case "figura":
        // Estreita: a posição só aparece assim.
        return { ...b, largura: 40, titulo: marcado(b.titulo, i, false).concat({ texto: TITULO_LONGO }) };
      case "tabela":
        return { ...b, titulo: marcado(b.titulo, i, false).concat({ texto: TITULO_LONGO }) };
      default:
        return b;
    }
  });
  return d;
}

/** As linhas de um bloco: os pedaços juntados pela altura, em cada página. */
interface LinhaDoBloco {
  pagina: number;
  y: number;
  x: number;
  fim: number;
  tamanhos: number[];
  texto: string;
}

/** A impressão do bloco, sem o lugar dele na página. */
function impressao(linhas: LinhaDoBloco[]): string {
  const tamanhos = [...new Set(linhas.flatMap((l) => l.tamanhos.map((t) => Math.round(t * 10))))].sort((a, b) => a - b);
  const vaos: number[] = [];
  for (let k = 1; k < linhas.length; k++) if (linhas[k].pagina === linhas[k - 1].pagina) vaos.push(Math.round(linhas[k].y - linhas[k - 1].y));
  // O vão mais comum entre duas linhas da mesma página (o primeiro e o último podem ser outra coisa: o título da tabela).
  const contagem = new Map<number, number>();
  for (const v of vaos) contagem.set(v, (contagem.get(v) ?? 0) + 1);
  const vao = [...contagem.entries()].sort((a, b) => b[1] - a[1] || a[0] - b[0])[0]?.[0] ?? 0;
  return JSON.stringify({ tamanhos, vao, linhas: linhas.map((l) => [Math.round(l.x), Math.round(l.fim)]) });
}

/** Os blocos do texto no PDF: a impressão de cada um, pelo índice dele em `documento.blocos`. */
async function blocosNoPdf(doc: Documento, modelo: ModeloResolvido, csl: string | undefined, propriedade?: string): Promise<Map<number, string>> {
  const typst = documentoParaTypstComLista(doc, modelo, { titulo: "Documento de prova", ...(csl ? { csl } : {}) });
  const pdf = await lerPdf({ doc, modelo, typst });
  // Os pedaços na ordem em que a página os desenha, sem o número da página.
  // Só do começo do texto em diante: o sumário, antes, repete os títulos (com as marcas).
  const todos: Array<Pedaco & { pagina: number }> = pdf.flatMap((p, pagina) => (pagina < pdf.inicio ? [] : p.pedacos).filter((x) => !/^\d+$/.test(x.texto.trim())).map((x) => ({ ...x, pagina })));
  // O título do trabalho no começo do texto (APA) não tem marca: elas contam a partir do bloco depois dele (R14h).
  const inicio = fimDaAbertura(doc.blocos) + (tituloDoComecoDe(doc) ? 1 : 0);
  const comeco = new Map<number, number>();
  /** Os títulos que vão na linha do parágrafo (APA, níveis 4 e 5): sem linha própria, ficam de fora da conta. */
  const naLinhaDoSeguinte = new Set<number>();
  const marcaEm = (x: Pedaco) => {
    const m = /Kz(\d+)q/i.exec(x.texto);
    return m && Number(m[1]) < 1000 ? Number(m[1]) + inicio : undefined;
  };
  todos.forEach((x, k) => {
    const i = marcaEm(x);
    if (i === undefined || comeco.has(i)) return;
    // O número do título vem antes da marca, na mesma linha: o bloco começa nele. Outra marca na mesma linha, antes:
    // é um título na linha do parágrafo.
    let de = k;
    while (de > 0 && todos[de - 1].pagina === x.pagina && Math.abs(todos[de - 1].y - x.y) < 1.5) {
      if (!/^\s*[\dIVXLC.]+\s*$/.test(todos[de - 1].texto)) {
        // Na linha, antes da marca, um pedaço que não é o número do título: o bloco de antes é um título na linha do parágrafo.
        const anterior = [...comeco.entries()].sort((a, b) => b[1] - a[1])[0];
        if (anterior) naLinhaDoSeguinte.add(anterior[0]);
        break;
      }
      de--;
    }
    comeco.set(i, de);
  });
  // A lista de referências não tem marca: começa no título dela, o último texto do documento.
  const ultimo = doc.blocos.length - 1;
  if (doc.blocos[ultimo]?.tipo === "referencias") {
    const k = todos.findIndex((x, n) => n > Math.max(...comeco.values()) && /^referencias$/i.test(x.texto.normalize("NFD").replace(/[\u0300-\u036f]/g, "").trim()));
    if (k >= 0) comeco.set(ultimo, k);
  }
  const ordem = [...comeco.entries()].sort((a, b) => a[1] - b[1]);
  const saida = new Map<number, string>();
  ordem.forEach(([i, de], n) => {
    if (i < inicio) return;
    const ate = n + 1 < ordem.length ? ordem[n + 1][1] : todos.length;
    const pedacos = todos.slice(de, ate);
    const porLinha = new Map<string, LinhaDoBloco>();
    for (const p of pedacos) {
      const chave = [...porLinha.keys()].find((c) => c.startsWith(`${p.pagina}:`) && Math.abs(Number(c.split(":")[1]) - p.y) < 1.5) ?? `${p.pagina}:${p.y}`;
      const l = porLinha.get(chave) ?? { pagina: p.pagina, y: p.y, x: p.x, fim: p.fim, tamanhos: [], texto: "" };
      l.texto += ` ${p.texto}`;
      l.x = Math.min(l.x, p.x);
      l.fim = Math.max(l.fim, p.fim);
      l.tamanhos.push(p.tamanho);
      porLinha.set(chave, l);
    }
    if (naLinhaDoSeguinte.has(i)) return;
    let linhas = [...porLinha.values()].sort((a, b) => a.pagina - b.pagina || a.y - b.y);
    // A tabela é o miolo dela: o título e a fonte seguem o texto, como os da figura, e não contam.
    // Numa página nova, a tabela repete o título e o cabeçalho: só a primeira vez de cada linha conta.
    if (doc.blocos[i].tipo === "tabela") {
      const vistas = new Set<string>();
      linhas = linhas.filter((l) => {
        const chave = `${Math.round(l.x)}:${Math.round(l.fim)}:${l.texto}`;
        if (vistas.has(chave) || /Tabela|página|continua|conclus|^\s*(Fonte|Nota)/i.test(l.texto)) return false;
        vistas.add(chave);
        return true;
      });
      // No alinhamento, o título da tabela segue o texto (justificado, ele ocupa a largura toda), e a largura da tabela
      // segue o título: o miolo muda de lugar, mas as células continuam com o alinhamento delas. Conta só o desenho.
      if (propriedade === "alinhamento") linhas = linhas.map((l) => ({ ...l, x: 0, fim: 0 }));
    }
    saida.set(i, impressao(linhas));
  });
  return saida;
}

interface Caso {
  nome: string;
  base: ModeloResolvido;
}

const CASOS: Caso[] = [
  { nome: "ABNT", base: carregarModelo("abnt.txt") },
  { nome: "APA", base: carregarModelo("apa.txt") },
  {
    nome: "modelo da pessoa (citação em 11 pt, referências em 10 pt e simples, títulos em 13 pt)",
    base: normaDoModeloDaPessoa(
      modeloDaPessoaCom("abnt.txt", "Modelo da revista", [
        ["citacaoLonga", "tamanho", "11 pt"],
        ["referencias", "tamanho", "10 pt"],
        ["referencias", "entrelinha", "simples"],
        ["titulos", "tamanho", "13 pt"],
      ]),
    ).modelo,
  },
];

/** O documento na norma, com o "só este" (exceções) nos blocos dados. */
function documentoNa(base: ModeloResolvido, excecoes: Record<number, Record<string, string>> = {}): Documento {
  const doc = comoNaNorma(documentoMarcado(), base);
  return { ...doc, blocos: doc.blocos.map((b, i) => (excecoes[i] ? ({ ...b, excecoes: { ...((b as { excecoes?: object }).excecoes ?? {}), ...excecoes[i] } } as Bloco) : b)) } as Documento;
}

async function pdfDe(base: ModeloResolvido, escolhas: Escolhas, doc: Documento, propriedade?: string) {
  // Sem a hifenização (R23): com ela, o leitor de PDF não devolve o hífen que começa uma linha, e o começo dela parece outro.
  const norma = normaDoTrabalho(base, estilosDoApud(), { "Texto › hifenização": "não", ...escolhas });
  if (norma.problemas.length) throw new Error(norma.problemas.map((p) => p.texto).join("\n"));
  return blocosNoPdf(doc, norma.modelo, norma.csl, propriedade);
}

/** Os blocos cuja impressão mudou. */
function mudaram(antes: Map<number, string>, depois: Map<number, string>): number[] {
  return [...antes.keys()].filter((i) => antes.get(i) !== depois.get(i)).sort((a, b) => a - b);
}

/** Um valor que muda a propriedade no texto. */
function outroValor(base: ModeloResolvido, propriedade: PropriedadeDoAlcance, de: string): string {
  const opcoes: Record<PropriedadeDoAlcance, string[]> = { tamanho: ["14 pt", "11 pt"], entrelinha: ["2", "1"], alinhamento: ["à esquerda", "justificado"] };
  void base;
  return opcoes[propriedade].find((v) => v.replace(" pt", "") !== de.replace(" pt", "") && !(v === "2" && de === "duplo") && !(v === "1" && de === "simples"))!;
}

/** Confere: o que o motor diz que muda (só os blocos que o PDF mostra) é o que mudou no PDF. */
function conferir(doc: Documento, diz: number[], antes: Map<number, string>, depois: Map<number, string>, onde: string, semTexto: (i: number) => boolean = () => false) {
  const pdf = mudaram(antes, depois);
  const t = (i: number) => `${i}:${(doc.blocos[i] as { tipo: string }).tipo}`;
  const so = diz.filter((i) => antes.has(i));
  expect({ soOMotor: so.filter((i) => !pdf.includes(i) && !semTexto(i)).map(t), soOPdf: pdf.filter((i) => !so.includes(i)).map(t) }, onde).toEqual({ soOMotor: [], soOPdf: [] });
  // A conta muda algum bloco (senão a prova não prova nada), menos quando o motor também diz que nada muda.
  if (diz.some((i) => !semTexto(i))) expect(pdf.length, onde).toBeGreaterThan(0);
}

/** O primeiro bloco do texto do tipo. */
const primeiro = (doc: Documento, tipo: string, nivel?: number) => doc.blocos.findIndex((b, i) => i >= fimDaAbertura(doc.blocos) && b !== tituloDoComecoDe(doc) && b.tipo === tipo && (nivel === undefined || (b as { nivel?: number }).nivel === nivel));

/** O valor que muda o elemento de verdade (diferente do que ele tem). */
function valorQueMuda(base: ModeloResolvido, elemento: string, propriedade: string): string {
  const agora = valorEfetivo(base, elemento, propriedade)?.texto ?? "";
  const candidatos: Record<string, string[]> = { tamanho: ["14 pt", "11 pt"], entrelinha: ["2", "1"], alinhamento: ["centralizado", "à esquerda"], posição: elemento.startsWith("ilustracoes") ? ["centralizada", "à esquerda"] : ["centralizado", "à esquerda"] };
  return candidatos[propriedade].find((v) => normalizar(v.replace(" pt", "")) !== normalizar(agora.replace(" pt", "")) && !(v === "2" && agora === "duplo") && !(v === "1" && agora === "simples"))!;
}

const IGUAIS: Array<[PropriedadeDoAlcance | "posição", string, string, number?]> = [
  ["tamanho", "paragrafo", "paragrafo"],
  ["tamanho", "titulos.nivel1", "titulo", 1],
  ["tamanho", "titulos.nivel2", "titulo", 2],
  ["tamanho", "listas", "lista"],
  ["tamanho", "citacaoLonga", "citacaoLonga"],
  ["tamanho", "ilustracoes.tabela", "tabela"],
  ["tamanho", "referencias", "referencias"],
  ["entrelinha", "paragrafo", "paragrafo"],
  ["entrelinha", "listas", "lista"],
  ["entrelinha", "citacaoLonga", "citacaoLonga"],
  ["entrelinha", "ilustracoes.tabela", "tabela"],
  ["entrelinha", "referencias", "referencias"],
  ["alinhamento", "paragrafo", "paragrafo"],
  ["alinhamento", "listas", "lista"],
  ["alinhamento", "citacaoLonga", "citacaoLonga"],
  ["alinhamento", "referencias", "referencias"],
  ["posição", "titulos.nivel1", "titulo", 1],
  ["posição", "ilustracoes.figura", "figura"],
];

describe.each(CASOS)("as barras e o PDF: $nome", ({ base }) => {
  it.each(["tamanho", "entrelinha", "alinhamento"] as const)("%s: o trabalho todo", async (propriedade) => {
    const doc = documentoNa(base);
    const antes = await pdfDe(base, {}, doc, propriedade);
    const doTexto = base.valores.get("texto")?.get(propriedade)?.texto ?? "";
    const r = mudarOTrabalhoTodo(base, {}, propriedade, outroValor(base, propriedade, doTexto));
    if (!r.ok) throw new Error(r.erro);
    conferir(doc, oQueMuda(base, {}, doc, { tipo: "trabalho todo" }, propriedade).mudam, antes, await pdfDe(base, r.resultado, doc, propriedade), propriedade);
  });

  it.each(["tamanho", "entrelinha"] as const)("%s: o trabalho todo com a citação longa acompanhando o texto", async (propriedade) => {
    const doc = documentoNa(base);
    const ligado = ligarCitacaoAcompanha(base, {}, propriedade);
    const antes = await pdfDe(base, ligado, doc, propriedade);
    const doTexto = base.valores.get("texto")?.get(propriedade)?.texto ?? "";
    const r = mudarOTrabalhoTodo(base, ligado, propriedade, outroValor(base, propriedade, doTexto));
    if (!r.ok) throw new Error(r.erro);
    const diz = oQueMuda(base, ligado, doc, { tipo: "trabalho todo" }, propriedade).mudam;
    expect(diz).toContain(primeiro(doc, "citacaoLonga"));
    conferir(doc, diz, antes, await pdfDe(base, r.resultado, doc, propriedade), propriedade);
  });

  it.each(IGUAIS)("%s: “Iguais” em %s (um bloco com “só este” fica)", async (propriedade, elemento, tipo, nivel) => {
    // O bloco com "só este": o primeiro do tipo, quando há mais de um (senão a prova não vê os outros mudarem).
    const sem = documentoNa(base);
    const doTipo = sem.blocos.map((_, i) => i).filter((i) => i >= fimDaAbertura(sem.blocos) && sem.blocos[i].tipo === tipo && (nivel === undefined || (sem.blocos[i] as { nivel?: number }).nivel === nivel));
    const comExcecao = doTipo.length > 1 && tipo !== "referencias" ? { [doTipo[0]]: { [propriedade]: valorQueMuda(base, elemento, propriedade) } } : {};
    const doc = documentoNa(base, comExcecao);
    const antes = await pdfDe(base, {}, doc, propriedade);
    const r = mudarTodos(base, {}, elemento, propriedade, valorQueMuda(base, elemento, propriedade));
    if (!r.ok) throw new Error(r.erro);
    const diz = oQueMuda(base, {}, doc, { tipo: "iguais", elemento }, propriedade);
    if (Object.keys(comExcecao).length) expect(diz.mudam).not.toContain(doTipo[0]);
    // A prova lê o texto: quando o título da figura não acompanha a imagem (APA), a figura que muda de posição pode não
    // mudar nada no texto. Ela pode ficar igual na leitura, mas nunca mudar sem o motor dizer.
    const soAImagem = (i: number) => doc.blocos[i].tipo === "figura";
    conferir(doc, diz.mudam, antes, await pdfDe(base, r.resultado, doc, propriedade), `${propriedade} › ${elemento}`, soAImagem);
  });

  it.each(["tamanho", "entrelinha", "alinhamento"] as const)("%s: “só este” em um parágrafo e uma lista", async (propriedade) => {
    const doc = documentoNa(base);
    const blocos = [primeiro(doc, "paragrafo"), primeiro(doc, "lista")];
    const antes = await pdfDe(base, {}, doc, propriedade);
    const depois = await pdfDe(base, {}, documentoNa(base, Object.fromEntries(blocos.map((i) => [i, { [propriedade]: valorQueMuda(base, "paragrafo", propriedade) }]))), propriedade);
    conferir(doc, oQueMuda(base, {}, doc, { tipo: "só este", blocos }, propriedade).mudam, antes, depois, propriedade);
  });

  it.each(["tamanho", "entrelinha"] as const)("%s: “Igualar” desfaz o “Iguais” do Parágrafo e do Título 1 e o “só este” de dois blocos", async (propriedade) => {
    const valor = valorQueMuda(base, "paragrafo", propriedade);
    let escolhas: Escolhas = {};
    for (const e of ["paragrafo", ...(propriedade === "tamanho" ? ["titulos.nivel1"] : [])]) {
      const r = mudarTodos(base, escolhas, e, propriedade, valorQueMuda(base, e, propriedade));
      if (!r.ok) throw new Error(r.erro);
      escolhas = r.resultado;
    }
    const sem = documentoNa(base);
    const doc = documentoNa(base, { [primeiro(sem, "lista")]: { [propriedade]: valor }, [primeiro(sem, "citacaoLonga")]: { [propriedade]: valor } });
    const antes = await pdfDe(base, escolhas, doc, propriedade);
    const r = igualar(base, escolhas, doc, propriedade);
    const diz = oQueMuda(base, escolhas, doc, { tipo: "igualar" }, propriedade);
    // A citação longa (do grupo dela) fica com o "só este".
    expect(diz.mudam).not.toContain(primeiro(sem, "citacaoLonga"));
    conferir(doc, diz.mudam, antes, await pdfDe(base, r.escolhas, r.documento, propriedade), propriedade);
  });
});
