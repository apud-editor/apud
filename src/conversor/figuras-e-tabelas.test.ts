// R27o-7: a tabela curta inteira numa página, as figuras e as tabelas no fim do trabalho, a legenda corrida e o número em romanos,
// no PDF. Os testes leem o PDF que o Typst monta.

import { describe, expect, it } from "vitest";
import { enunciado } from "../../scripts/prova-de-teoremas";
import { compilador, lerPdf, linhas, textoDa, type PaginaDoPdf } from "../../scripts/pdf-de-teste";
import { artigoDeProva, citar, CURTA, fig, FIGURAS, h, lista, NO_FIM, nota, p, QUALQUER, ref, tab, TABELAS, trabalhoCom } from "../../scripts/figuras-e-tabelas-de-prova";
import { carregarNorma, mapearImagens } from "../../scripts/prova-lib";
import type { Bloco, Trecho } from "../documento/modelo";
import { documentoParaTypstComLista as documentoParaTypst } from "./com-lista";

function montar(...a: Parameters<typeof trabalhoCom>) {
  const { doc, modelo, csl } = trabalhoCom(...a);
  return { doc, modelo, typst: documentoParaTypst(doc, modelo, { titulo: "Teste", csl }) };
}
const ler = async (...a: Parameters<typeof montar>) => await lerPdf(montar(...a));
/** Em que páginas (de 1 em diante) um texto aparece. */
const em = (paginas: PaginaDoPdf[], texto: string) => paginas.flatMap((x, i) => (textoDa(x).includes(texto) ? [i + 1] : []));

/** Em que páginas está o sinal do fim da demonstração, que é um desenho. */
function sinais({ typst }: ReturnType<typeof montar>): number[] {
  const r = compilador.compile({ mainFileContent: typst.replace(/#apud-fim(?![-\w])/g, "#apud-fim#metadata(none)<sinal>") + "\n#context [#metadata(query(<sinal>).map(m => m.location().page())) <sonda>]\n" });
  return (compilador.query(r.result!, { selector: "<sonda>", field: "value" }) as number[][])[0];
}

describe("a tabela curta (item 55)", () => {
  // O parágrafo deixa a tabela no pé da página.
  const noPe = (t: Bloco, vezes = 27) => [h("CAP"), p("antes", vezes), t, p("depois", 2)];

  it("inteira numa página: vai para a seguinte com o título, a fonte e a nota, sem “(continua)”; antes, ela se partia", async () => {
    for (const arquivo of ["abnt.txt", "apa.txt"]) {
      const vezes = arquivo === "apa.txt" ? 17 : 27;
      const t = tab("1", 8, { nota: [{ texto: "Explicação1" }] });
      const partida = await ler(noPe(t, vezes), { [CURTA]: "pode se partir" }, arquivo);
      expect(em(partida, "Lin01"), arquivo).not.toEqual(em(partida, "Lin08"));
      const inteira = await ler(noPe(t, vezes), {}, arquivo);
      for (const x of ["Dados1", "Lin01", "Lin08", "Origem1", "Explicação1"]) expect(em(inteira, x), `${arquivo} ${x}`).toEqual([2]);
      expect(inteira.map(textoDa).join(" ")).not.toContain("(continua)");
    }
  });

  it("“só esta” vale para uma só, nos dois sentidos", async () => {
    const solta = await ler(noPe(tab("1", 8, { excecoes: { "tabela curta": "pode se partir" } })));
    expect(em(solta, "Lin01")).not.toEqual(em(solta, "Lin08"));
    const presa = await ler(noPe(tab("1", 8, { excecoes: { "tabela curta": "inteira numa página" } })), { [CURTA]: "pode se partir" });
    expect(em(presa, "Lin01")).toEqual(em(presa, "Lin08"));
  });

  it("a que não cabe numa página se parte como sempre", async () => {
    const longa = [h("CAP"), p("antes", 10), tab("1", 60), p("depois", 2)];
    expect(montar(longa).typst).toBe(montar(longa, { [CURTA]: "pode se partir" }).typst);
    // Poucas linhas, mas altas: só a medida sabe.
    const alta = tab("1", 12);
    (alta as unknown as { linhas: Trecho[][][] }).linhas.forEach((l, i) => i && (l[1] = [{ texto: QUALQUER.repeat(6) }]));
    const [antes, agora] = [await ler([p("antes", 10), alta], { [CURTA]: "pode se partir" }), await ler([p("antes", 10), alta])];
    expect(agora.map((x) => linhas(x).map((l) => l.texto))).toEqual(antes.map((x) => linhas(x).map((l) => l.texto)));
    expect(em(agora, "Lin01")).toEqual([1]);
  });

  it("o título de seção logo acima vai com ela, e não fica sozinho no pé da página", async () => {
    const paginas = await ler([h("CAP"), p("antes", 26), h("SECAO", 2), tab("1", 8), p("depois", 2)]);
    expect([em(paginas, "SECAO"), em(paginas, "Lin01"), em(paginas, "Lin08")]).toEqual([[2], [2], [2]]);
  });

  it("as notas de rodapé dela ficam na mesma página", async () => {
    const notas = ["Rodapé1", "Rodapé2", "Rodapé3", "Rodapé4"];
    for (let vezes = 14; vezes <= 27; vezes++) {
      const paginas = await ler(noPe(tab("1", 8, {}, notas), vezes));
      const dela = em(paginas, "Lin01");
      expect(dela).toHaveLength(1);
      for (const x of ["Lin08", "Origem1", ...notas]) expect(em(paginas, x), `${vezes} ${x}`).toEqual(dela);
    }
  });

  it("também com a nota no título, na última linha ou numa nota só e comprida, na página e em duas colunas", async () => {
    const longa = (n: number) => `Rodapé${n} ${QUALQUER.repeat(3)}Fecho${n}`;
    const comNota = (t: Bloco, onde: "titulo" | "ultima", n: number): Bloco => {
      const copia = structuredClone(t) as unknown as { titulo: Trecho[]; linhas: Trecho[][][] };
      (onde === "titulo" ? copia.titulo : copia.linhas.at(-1)![0]).push(nota(longa(n)));
      return copia as unknown as Bloco;
    };
    const casos: [string, Bloco, number, number[], Record<string, string>][] = [
      ["no título", comNota(tab("1", 8, {}, [longa(1), longa(2)]), "titulo", 3), 3, [15, 16, 17, 18, 19], {}],
      ["na última", comNota(tab("1", 8, {}, [longa(1)]), "ultima", 2), 2, [17, 18, 19, 20], {}],
      ["uma só", tab("1", 8, {}, [`Rodapé1 ${QUALQUER.repeat(10)}Fecho1`]), 1, [15, 17, 19, 20], {}],
      ["em duas colunas", comNota(tab("1", 8, {}, [longa(1), longa(2)]), "titulo", 3), 3, [21, 22, 23, 24, 25, 26], { "Página › colunas": "duas" }],
    ];
    for (const [nome, t, quantas, vezes, ajustes] of casos)
      for (const v of vezes) {
        const paginas = await ler(noPe(t, v), ajustes);
        const dela = em(paginas, "Lin01");
        expect(dela).toHaveLength(1);
        for (const x of ["Lin08", ...Array.from({ length: quantas }, (_, i) => [`Rodapé${i + 1}`, `Fecho${i + 1}`]).flat()]) expect(em(paginas, x), `${nome}, ${v}: ${x}`).toEqual(dela);
      }
  });

  it("o sinal do fim da demonstração não se solta da tabela", async () => {
    for (const vezes of [22, 23, 24, 25]) {
      const montado = montar([h("CAP"), p("antes", vezes), ...enunciado("demonstracao", {}, tab("1", 5))]);
      expect(sinais(montado), String(vezes)).toEqual(em(await lerPdf(montado), "Origem1"));
    }
  });

  it("com as notas, a que não cabe se parte; e o que cabe não deixa um vão embaixo dela", async () => {
    const comprida = Array.from({ length: 6 }, (_, i) => `Rodapé${i + 1} ${QUALQUER.repeat(9)}`);
    const paginas = await ler([p("antes", 3), tab("1", 30, {}, comprida), p("depois", 2)]);
    expect(em(paginas, "Lin01")).toEqual([1]);
    const curta = await ler([p("antes", 3), tab("1", 3, {}, ["Rodapé1"]), p("depois", 1)]);
    const y = (x: string) => linhas(curta[0]).find((l) => l.texto.includes(x))!.y;
    const semNota = await ler([p("antes", 3), tab("1", 3), p("depois", 1)]);
    const ySem = (x: string) => linhas(semNota[0]).find((l) => l.texto.includes(x))!.y;
    for (const x of ["Dados1", "Lin03", "Origem1", "depois"]) expect(y(x), x).toBeCloseTo(ySem(x), 1);
  });

  it("em duas colunas, fica inteira na coluna; na folha deitada, na folha", async () => {
    const duas = { "Página › colunas": "duas" };
    const colunas = await ler([h("CAP"), p("antes", 22), tab("1", 8), p("depois", 2)], duas);
    const xs = linhas(colunas[0]).filter((l) => /Lin\d/.test(l.texto));
    expect(em(colunas, "Lin01")).toEqual(em(colunas, "Lin08"));
    const pedacos = colunas.flatMap((x) => x.pedacos).filter((q) => /^Lin\d/.test(q.texto));
    expect(pedacos).toHaveLength(8);
    expect(new Set(pedacos.map((q) => Math.round(q.x))).size, String(xs.length)).toBe(1);
    const deitada = await ler([p("antes", 3), { ...p("na folha", 19), deitada: true } as Bloco, { ...tab("1", 9), deitada: true } as Bloco, p("depois", 2)]);
    expect(em(deitada, "Lin01")).toEqual(em(deitada, "Lin09"));
    const solta = await ler([p("antes", 3), { ...p("na folha", 19), deitada: true } as Bloco, { ...tab("1", 9), deitada: true } as Bloco, p("depois", 2)], { [CURTA]: "pode se partir" });
    expect(em(solta, "Lin01")).not.toEqual(em(solta, "Lin09"));
  });

  it("o quadro também", async () => {
    const q = (ajustes: Record<string, string>) => ler(noPe(tab("1", 8, { especie: "quadro" })), ajustes);
    const [solto, preso] = [await q({ [CURTA]: "pode se partir" }), await q({})];
    expect(em(solto, "Lin01")).not.toEqual(em(solto, "Lin08"));
    expect(em(preso, "Lin01")).toEqual(em(preso, "Lin08"));
  });

  it("quando a tabela e as notas cabem onde estão, a página é a mesma de antes, com os mesmos números", async () => {
    const corpo = [p("antes", 3, nota("Rodapé0")), tab("1", 3, {}, ["Rodapé1", `Rodapé2 ${QUALQUER.repeat(3)}`, "Rodapé3"]), p("depois", 1, nota("Rodapé4"))];
    for (const arquivo of ["abnt.txt", "apa.txt"]) {
      const tudo = (ps: PaginaDoPdf[]) => ps.map((x) => linhas(x).map((l) => `${l.texto} ${l.x.toFixed(1)} ${l.y.toFixed(1)}`));
      const [antes, agora] = [await ler(corpo, { [CURTA]: "pode se partir" }, arquivo), await ler(corpo, {}, arquivo)];
      expect(tudo(agora), arquivo).toEqual(tudo(antes));
    }
  });
});

describe("as figuras e as tabelas no fim (item 56)", () => {
  const ordem = (ps: PaginaDoPdf[]) =>
    ps.map((x) => [...textoDa(x).matchAll(/INTRO|METODO|fecha|REFERÊNCIAS|Figura \d(?= –)|Tabela \d(?= –)|ROTEIRO|noapendice/g)].map((a) => a[0]).filter((a, i, t) => t.indexOf(a) === i).join(", "));

  it("depois das referências e antes dos apêndices: as tabelas e depois as figuras, uma por página, com o número do texto", async () => {
    const paginas = await ler(artigoDeProva(), NO_FIM);
    expect(ordem(paginas)).toEqual(["INTRO, METODO, fecha, REFERÊNCIAS", "Tabela 1", "Tabela 2", "Figura 1", "Figura 2", "Figura 3", "ROTEIRO, noapendice, Figura 4"]);
    expect(paginas.map((x) => x.largura > x.altura)).toEqual([false, false, true, false, true, false, false]);
    for (const [pagina, x] of [[2, "Origemt1"], [3, "Origemt2"], [4, "Autoriaf1"], [5, "Autoriaf2"]] as const) expect(em(paginas, x), x).toEqual([pagina]);
  });

  it("cada uma tem a opção dela", async () => {
    expect(ordem(await ler(artigoDeProva(), { [TABELAS]: "no fim do trabalho" })).slice(-3)).toEqual(["Tabela 1", "Tabela 2", "ROTEIRO, noapendice, Figura 4"]);
    expect(ordem(await ler(artigoDeProva(), { [FIGURAS]: "no fim do trabalho" })).slice(-4)).toEqual(["Figura 1", "Figura 2", "Figura 3", "ROTEIRO, noapendice, Figura 4"]);
  });

  it("só as legendas: uma lista numa página, sem as imagens", async () => {
    const comPartes = { tipo: "figura", id: "f5", partes: [{ id: "a", imagem: "img", legenda: [{ texto: "Parte um" }] }, { imagem: "img" }], titulo: [], fonte: [], nota: [{ texto: "Explicação5" }] } as unknown as Bloco;
    const corpo = artigoDeProva();
    corpo.splice(9, 0, comPartes);
    const paginas = await ler(corpo, { [FIGURAS]: "só as legendas no fim" });
    const daLista = paginas[paginas.length - 2];
    expect(linhas(daLista).map((l) => l.texto).filter((l) => !/^\d+$/.test(l))).toEqual(["Figura 1 – Primeira", "Fonte: Autoriaf1", "Figura 2 – Segunda", "Fonte: Autoriaf2", "Figura 3 – Terceira", "Fonte: Autoriaf3", "Figura 4", "(a) Parte um", "Explicação5"]);
    expect(paginas.map((x) => x.imagens)).toEqual([...paginas.slice(1).map(() => 0), 1]);
  });

  it("sem lista de referências, no fim do texto, depois das notas de fim; e o apêndice continua depois", async () => {
    const sem = artigoDeProva().filter((b) => b.tipo !== "referencias");
    expect(ordem(await ler(sem, NO_FIM)).slice(1)).toEqual(["Tabela 1", "Tabela 2", "Figura 1", "Figura 2", "Figura 3", "ROTEIRO, noapendice, Figura 4"]);
    const soOTexto = sem.slice(0, 10);
    const notas = await ler([...soOTexto, p("x", 0, nota("Anota1"))], { ...NO_FIM, "Nota de rodapé › lugar das notas": "no fim do trabalho" });
    expect(ordem(notas).slice(-5)).toEqual(["Tabela 1", "Tabela 2", "Figura 1", "Figura 2", "Figura 3"]);
    expect(em(notas, "Anota1").every((n) => n < em(notas, "Origemt1")[0])).toBe(true);
  });

  it("a referência cruzada leva até lá, e as listas trazem a página em que elas saíram", async () => {
    const { typst } = montar(artigoDeProva(), NO_FIM);
    expect(typst).toMatch(/#page\(columns: 1\)\[[^]*<apud-ilustracao-2>/);
    const n = carregarNorma("abnt.txt", NO_FIM);
    const doc = montar(artigoDeProva(), NO_FIM).doc;
    doc.blocos = [{ tipo: "listaDeIlustracoes" } as unknown as Bloco, { tipo: "listaDeTabelas" } as unknown as Bloco, ...doc.blocos];
    const paginas = await lerPdf({ doc, modelo: n.modelo, typst: documentoParaTypst(doc, n.modelo, { titulo: "Teste", csl: n.csl }) });
    const daLista = (x: string) => Number(linhas(paginas[em(paginas, x)[0] - 1]).find((l) => l.texto.includes(x))!.texto.match(/(\d+)$/)![1]);
    const numeroNa = (x: string) => em(paginas, x).slice(-1)[0];
    // O número impresso e a folha andam juntos: a diferença é a mesma para todas.
    const diferencas = ["Dadost1", "Dadost2", "Primeira", "Segunda", "Terceira"].map((x) => numeroNa(x) - daLista(x));
    expect(new Set(diferencas).size, String(diferencas)).toBe(1);
  });

  it("em duas colunas, cada uma ocupa a página inteira, numa coluna só; e o que vem depois volta às duas", async () => {
    const paginas = await ler(artigoDeProva(), { ...NO_FIM, "Página › colunas": "duas" });
    const t1 = paginas[em(paginas, "Origemt1")[0] - 1];
    expect(ordem([t1])).toEqual(["Tabela 1"]);
    const meio = t1.largura / 2;
    // A tabela fica no meio da folha, e não da coluna.
    const daTabela = linhas(t1).filter((l) => /Lin\d/.test(l.texto));
    expect(Math.abs((daTabela[0].x + daTabela[0].fim) / 2 - meio)).toBeLessThan(40);
    const ultima = paginas[paginas.length - 1];
    expect(linhas(ultima).every((l) => /Anexada|ROTEIRO|APÊNDICE|Autoria|^\d+$/.test(l.texto) || l.x < meio)).toBe(true);
  });

  it("as citações continuam na ordem do texto, e a primeira vez de cada obra também", async () => {
    const corpo = [h("Um"), tab("t1", 2, { fonte: [{ texto: "Dados " }, citar("silva2019")] }), p("depois", 1, citar("silva2019"), citar("lima2018")), lista];
    const citacoes = (t: string) => [...t.matchAll(/\(Silva[^)]*\)|\(Lima[^)]*\)|\[\d\]/gi)].map((x) => x[0]);
    for (const ajustes of [{}, { "sistema de chamada": "numérico" }] as Record<string, string>[]) {
      const [no, fim] = [montar(corpo, ajustes).typst, montar(corpo, { ...ajustes, ...NO_FIM }).typst];
      expect(citacoes(fim).sort()).toEqual(citacoes(no).sort());
    }
  });

  const EM_NOTAS = { "sistema de chamada": "notas", "notas, forma das seguintes": "ref. e o número da nota", ...NO_FIM };
  /** As notas de cada página, pelo número delas no PDF. */
  const notasDe = (paginas: PaginaDoPdf[]) => paginas.flatMap((x) => [...textoDa(x).replace(/ +([,;.])/g, "$1").matchAll(/(\d+) ?((?:SILVA|LIMA)\D*?(?:, ref\. \d+|, \p{Lu}\p{Ll}))/gu)].map((m) => `${m[1]}: ${m[2].includes("ref.") ? m[2].trim() : "completa"}`));

  it("no “ref.” das notas, o número é o que a nota tem na página, também quando a primeira vez da obra foi para o fim", async () => {
    const paginas = await ler([h("Um"), p("a", 0, citar("silva2019")), tab("t1", 2, {}, ["Rodapé"]), p("b", 0, citar("lima2018"), { texto: " e " }, citar("silva2019")), p("c", 0, citar("lima2018"))], EM_NOTAS);
    expect(notasDe(paginas)).toEqual(["1: completa", "2: completa", "3: SILVA, ref. 1", "4: LIMA; COSTA; REIS, ref. 2"]);
    const doTitulo = await ler([h("Um"), tab("t1", 2, { titulo: [{ texto: "ver " }, nota("x")], fonte: [{ texto: "Dados" }, citar("silva2019")] }), p("b", 0, citar("silva2019")), p("c", 0, citar("silva2019"))], EM_NOTAS);
    expect(notasDe(doTitulo)).toEqual(["1: completa", "2: SILVA, ref. 1"]);
    // O título que corre no parágrafo, com a tabela entre os dois: a primeira vez da obra continua a da tabela.
    const corrido = [h("Um"), h("Corrido", 3), tab("t1", 2, { linhas: [[[{ texto: "Item" }]], [[{ texto: "Lin" }, citar("silva2019")]]] }), p("depois", 0, citar("silva2019"))];
    expect(notasDe(await ler(corrido, { ...EM_NOTAS, "Títulos › nível 3 › texto depois": "na mesma linha" }))).toEqual(["1: SILVA, ref. 2", "2: completa"]);
  });

  it("as notas de fim delas saem depois delas, com o número seguinte aos do texto, como no Word", async () => {
    for (const [lugar, numeracao] of [["no fim do trabalho", "contínua no trabalho todo"], ["no fim de cada capítulo", "recomeça a cada capítulo"]]) {
      const ajustes = { ...NO_FIM, "Nota de rodapé › lugar das notas": lugar, "Nota de rodapé › numeração das notas": numeracao };
      const paginas = await ler([h("Um"), p("a", 0, nota("PRIMEIRA")), tab("t1", 2, {}, ["DATABELA"]), fig("f1", { nota: [{ texto: "x" }, nota("DAFIGURA")] }), p("b", 0, nota("SEGUNDA")), lista], ajustes);
      const tudo = paginas.map(textoDa).join(" ");
      const numero = (x: string) => tudo.match(new RegExp(`(\\d+) *${x}`))?.[1];
      expect(["PRIMEIRA", "SEGUNDA", "DATABELA", "DAFIGURA"].map(numero), lugar).toEqual(["1", "2", "3", "4"]);
      expect(em(paginas, "DATABELA"), lugar).toEqual(em(paginas, "Desenhof1"));
      expect(tudo.match(/notas/gi), lugar).toHaveLength(2);
    }
  });

  it("o sinal do fim da demonstração fica no texto quando ela só tem uma figura, e a figura vai para o fim", async () => {
    const montado = montar([h("Um"), p("a"), ...enunciado("demonstracao", {}, fig("f1")), p("b"), lista], NO_FIM);
    mapearImagens(compilador, montado.doc);
    expect([sinais(montado), em(await lerPdf(montado), "Desenhof1")]).toEqual([[1], [2]]);
  });

  it("o texto em volta fica como se elas não estivessem ali, e “onde couber melhor” não conta", async () => {
    const com = [h("Um"), p("a", 3), fig("f1"), p("b", 3), lista];
    const sem = com.filter((b) => b.tipo !== "figura");
    const texto = (ps: PaginaDoPdf[]) => linhas(ps[0]).map((l) => `${l.texto} ${l.y.toFixed(1)}`);
    expect(texto(await ler(com, NO_FIM))).toEqual(texto(await ler(sem)));
    expect(montar(com, { ...NO_FIM, "Ilustrações › Figura › lugar na página": "onde couber melhor" }).typst).toBe(montar(com, NO_FIM).typst);
  });
});

describe("a legenda corrida (item 57)", () => {
  const NA_LINHA = { "Ilustrações › Fonte e nota › lugar da nota": "na linha do título", "Ilustrações › Identificação › separador": "barra" };
  const comNota = fig("f1", { titulo: [{ texto: "Visão geral" }], nota: [{ texto: "A explicação segue." }], largura: 90 });
  const todas = (ps: PaginaDoPdf[]) => ps.flatMap((x) => linhas(x).map((l) => l.texto)).filter((l) => !/^\d+$/.test(l));

  it("a nota segue o título, depois do ponto dele; a fonte da ABNT continua embaixo", async () => {
    expect(todas(await ler([comNota], NA_LINHA))).toEqual(["Figura 1 | Visão geral. A explicação segue.", "Fonte: Autoriaf1"]);
    expect(todas(await ler([comNota], { ...NA_LINHA, "Ilustrações › Figura › lugar da identificação": "embaixo" }))).toEqual(["Figura 1 | Visão geral. A explicação segue.", "Fonte: Autoriaf1"]);
  });

  it("o título em negrito fecha com o ponto em negrito, e a nota sai sem ele", () => {
    const { typst } = montar([comNota], { ...NA_LINHA, "Ilustrações › Identificação › destaque do título": "negrito", "Ilustrações › Identificação › destaque do número": "negrito" });
    expect(typst).toContain("#strong[Figura 1] \\| #strong[Visão geral\\.] A explicação segue");
  });

  it("o título que já termina em pontuação não ganha outro ponto, e sem título a nota vem depois da barra", async () => {
    const t = (titulo: string) => fig("f1", { titulo: titulo ? [{ texto: titulo }] : [], nota: [{ texto: "Explica." }], fonte: [], largura: 90 });
    expect(todas(await ler([t("Por quê?")], NA_LINHA))).toEqual(["Figura 1 | Por quê? Explica."]);
    expect(todas(await ler([t("Geral ")], NA_LINHA))).toEqual(["Figura 1 | Geral. Explica."]);
    expect(todas(await ler([t("")], NA_LINHA))).toEqual(["Figura 1 | Explica."]);
  });

  it("o rótulo da nota pode ser nenhum, embaixo ou na linha do título", async () => {
    const SEM = { "Ilustrações › Fonte e nota › rótulo da nota": "nenhum" };
    const apa = (a: Record<string, string>) => ler([comNota], a, "apa.txt");
    expect(todas(await apa({}))).toEqual(["Figura 1", "Visão geral", "Nota. A explicação segue. Autoriaf1"]);
    expect(todas(await apa(SEM))).toEqual(["Figura 1", "Visão geral", "A explicação segue. Autoriaf1"]);
    expect(todas(await apa({ ...SEM, ...NA_LINHA }))).toEqual(["Figura 1", "Visão geral. A explicação segue. Autoriaf1"]);
    expect(todas(await apa({ ...NA_LINHA, "Ilustrações › Identificação › título na linha de baixo": "não" }))).toEqual(["Figura 1 | Visão geral. Nota. A explicação segue. Autoriaf1"]);
  });

  it("na tabela, a nota não estica a tabela nem entra na lista de tabelas", async () => {
    const t = tab("1", 2, { nota: [{ texto: `Nota comprida ${QUALQUER.repeat(2)}` }] });
    const x = (ps: PaginaDoPdf[]) => linhas(ps[0]).find((l) => l.texto.includes("Lin01"))!.x;
    expect(x(await ler([t], NA_LINHA))).toBeCloseTo(x(await ler([t], { "Ilustrações › Identificação › separador": "barra" })), -1);
    const m = montar([t], NA_LINHA);
    m.doc.blocos = [{ tipo: "listaDeTabelas" } as unknown as Bloco, ...m.doc.blocos];
    const paginas = await lerPdf({ ...m, typst: documentoParaTypst(m.doc, m.modelo, { titulo: "Teste" }) });
    const daLista = linhas(paginas[0]).filter((l) => l.texto.includes("Dados1")).map((l) => l.texto);
    expect(daLista[0]).toMatch(/^Tabela 1 \| Dados1[ .\u2060]*\d*$/);
  });
});

describe("o número em romanos (item 58)", () => {
  it("na tabela, na lista de tabelas e na referência cruzada", async () => {
    const m = montar([h("Um"), p("ver", 0, ref("t2")), tab("t1", 2), tab("t2", 2)], { "Ilustrações › Tabela › forma do número": "romanos", "Ilustrações › numeração": "por capítulo" });
    m.doc.blocos = [{ tipo: "listaDeTabelas" } as unknown as Bloco, ...m.doc.blocos];
    const paginas = await lerPdf({ ...m, typst: documentoParaTypst(m.doc, m.modelo, { titulo: "Teste" }) });
    expect(textoDa(paginas[0])).toContain("Tabela 1.II – Dadost2");
    const tudo = paginas.map(textoDa).join(" ");
    expect(tudo).toMatch(/ver.{0,3}Tabela.1\. ?II\b/);
    expect(tudo.match(/Tabela 1\.I – Dadost1/g)).toHaveLength(2);
  });
});
