// As partes depois do texto no Word (6b-2b), conferidas pelo sentido: o
// apêndice, o anexo e o glossário, a folha que separa, a nota no apêndice
// (pendência 17) e o índice remissivo (os XE, os INDEX e as páginas).

import { strFromU8, unzipSync } from "fflate";
import { layoutDocument } from "docx/layout";
import { describe, expect, it } from "vitest";
import { comNotaNoApendice, comTituloNoApendice, NOTA_NO_APENDICE, pedidoDaProva, pedidoDoCaso, type Pedido } from "../../scripts/word-lib";
import { comIndiceRemissivo } from "../../scripts/indice-de-prova";
import { comTexto, textoDe } from "../documento/lista";
import type { Documento } from "../documento/modelo";
import { documentoDoWordComLista, documentoParaWordComLista } from "./com-lista";
import { instrucaoDoIndice, paginasEscritas, TermosDoWord } from "./indice";

async function documentoDo(p: Pedido): Promise<string> {
  const arquivos = unzipSync(await documentoParaWordComLista(p.doc, p.modelo, { csl: p.opcoes.csl }));
  return strFromU8(arquivos["word/document.xml"]);
}

/** Os parágrafos do document.xml: o estilo, o texto, as instruções dos campos e o XML. */
function paragrafos(xml: string) {
  return [...xml.matchAll(/<w:p>([\s\S]*?)<\/w:p>/g)].map(([, p]) => ({
    estilo: p.match(/<w:pStyle w:val="([^"]+)"\/>/)?.[1],
    texto: [...p.matchAll(/<w:t[^>]*>([^<]*)<\/w:t>/g)].map((m) => m[1]).join(""),
    instrucoes: [...p.matchAll(/<w:instrText[^>]*>([^<]*)<\/w:instrText>/g)].map((m) => m[1].replace(/&quot;/g, '"')).join(""),
    xml: p,
  }));
}

/** As seções do document.xml: o sectPr e o que vem antes dele (o sectPr de um parágrafo fecha a seção desse parágrafo). */
function secoes(xml: string) {
  const fim = /<w:sectPr>([\s\S]*?)<\/w:sectPr>/g;
  const saida: { sectPr: string; conteudo: string }[] = [];
  let desde = 0;
  for (const m of xml.matchAll(fim)) {
    // O fim do parágrafo que leva o sectPr (ou o do corpo).
    const fimDoParagrafo = xml.indexOf("</w:p>", m.index!);
    const ate = fimDoParagrafo < 0 ? m.index! : fimDoParagrafo + "</w:p>".length;
    saida.push({ sectPr: m[1], conteudo: xml.slice(desde, ate) });
    desde = ate;
  }
  return saida;
}

/** As páginas pelo paginador da `docx`: o número e o texto do corpo. */
function paginas(p: Pedido) {
  const layout = layoutDocument(documentoDoWordComLista(p.doc, p.modelo, { csl: p.opcoes.csl }), { guess: true });
  return layout.pages.map((x) => ({
    numero: x.pageNumber,
    cabecalho: JSON.stringify(x.header ?? null),
    texto: JSON.stringify(x.body).match(/"text":"([^"]*)"/g)?.map((m) => m.slice(8, -1)).join("") ?? "",
  }));
}

/**
 * Se o cabeçalho de cada seção mostra o número da página: o da própria seção
 * (pela ligação do document.xml.rels) ou, sem um, o da seção de antes, como o Word faz.
 */
function cabecalhosComONumero(arquivos: Record<string, Uint8Array>, s: { sectPr: string }[]): boolean[] {
  const rels = strFromU8(arquivos["word/_rels/document.xml.rels"]);
  const alvo = (id: string) => rels.match(new RegExp(`Id="${id}"[^>]*Target="([^"]+)"|Target="([^"]+)"[^>]*Id="${id}"`))!.slice(1).find(Boolean)!;
  let antes = false;
  return s.map((x) => {
    const id = x.sectPr.match(/<w:headerReference w:type="default" r:id="(\w+)"\/>/)?.[1];
    if (id) antes = strFromU8(arquivos[`word/${alvo(id)}`]).includes("PAGE");
    return antes;
  });
}

const comBlocos = (p: Pedido, mudar: (d: Documento) => Documento): Pedido => ({ ...p, doc: mudar(p.doc) });

describe("o apêndice e o anexo", () => {
  it("ABNT: o rótulo, a letra, o travessão e o título num parágrafo só do estilo do título sem número (as maiúsculas, do estilo)", async () => {
    const ps = paragrafos(await documentoDo(pedidoDoCaso("folha-dos-apendices-abnt")));
    const titulos = ps.filter((x) => x.estilo === "TituloSemNumero" && /^(APÊNDICE|ANEXO) [A-Z] — /.test(x.texto));
    expect(titulos.map((x) => x.texto)).toEqual([
      "APÊNDICE A — Roteiro da entrevista",
      "APÊNDICE B — Termo de consentimento",
      "ANEXO A — Parecer do comitê",
    ]);
    expect(titulos.some((x) => x.xml.includes("<w:caps"))).toBe(false);
    // O sumário traz os três, com a página.
    const sumario = ps.filter((x) => x.estilo !== "TituloSemNumero" && /^(APÊNDICE|ANEXO) [A-Z] — .*\d+$/.test(x.texto));
    expect(sumario.map((x) => x.texto)).toEqual(["APÊNDICE A — Roteiro da entrevista15", "APÊNDICE B — Termo de consentimento16", "ANEXO A — Parecer do comitê18"]);
  });

  it("“só no rótulo”: o título em minúsculas e maiúsculas, no texto e no sumário (as maiúsculas do estilo desligadas)", async () => {
    const ps = paragrafos(await documentoDo(pedidoDoCaso("apendice-so-no-rotulo-abnt")));
    const titulo = ps.find((x) => x.estilo === "TituloSemNumero" && x.texto.startsWith("APÊNDICE A"))!;
    expect(titulo.texto).toBe("APÊNDICE A — Roteiro da entrevista");
    expect(titulo.xml).toContain('<w:caps w:val="false"/>');
    const noSumario = ps.find((x) => x.estilo !== "TituloSemNumero" && x.texto.startsWith("APÊNDICE A — Roteiro da entrevista"))!;
    expect(noSumario).toBeDefined();
    // O anexo continua no título todo.
    expect(noSumario.xml).toContain('<w:caps w:val="false"/>');
    const anexo = ps.find((x) => x.estilo === "TituloSemNumero" && x.texto === "ANEXO A — Parecer do comitê")!;
    expect(anexo.xml).not.toContain("<w:caps");
  });

  it("APA: “Apêndice A” e o título na linha de baixo, no mesmo parágrafo; “Anexo” sem letra quando é um só", async () => {
    const ps = paragrafos(await documentoDo(pedidoDoCaso("partes-do-trabalho-apa")));
    const a = ps.find((x) => x.texto.startsWith("Apêndice A"))!;
    expect(a.texto).toBe("Apêndice ARoteiro da entrevista de acolhimento");
    expect(a.xml).toMatch(/<w:t[^>]*>Apêndice A<\/w:t><\/w:r><w:r><w:br\/>/);
    expect(ps.some((x) => x.texto === "AnexoTermo de consentimento livre e esclarecido")).toBe(true);
  });

  it("o título dentro do apêndice fica fora do sumário (nível 9 do sumário) e o sumário continua certo", async () => {
    const xml = await documentoDo(comTituloNoApendice(pedidoDaProva("abnt.txt", {})));
    const ps = paragrafos(xml);
    const dentro = ps.filter((x) => x.texto.includes("Perguntas iniciais"));
    // Só o título no texto: nenhuma linha do sumário.
    expect(dentro).toHaveLength(1);
    // O estilo irmão do título 2, sem o número e no nível 9 (o sumário do Word vai até o nível 3).
    expect(dentro[0].estilo).toBe("Titulo2ForaDoSumario");
    expect(dentro[0].xml).toContain('<w:numId w:val="0"/>');
    expect(dentro[0].xml).toContain('<w:outlineLvl w:val="9"/>');
  });

  it("em todos os níveis, o título de dentro do apêndice tem o nível 9 no próprio estilo: num “Título 1” a 5, o Word ignora o do parágrafo e o põe no sumário ao atualizar (R27p)", async () => {
    for (const arquivo of ["abnt.txt", "apa.txt"]) {
      const niveis = [1, 2, 3, 4, 5] as const;
      const p = comBlocos(pedidoDaProva(arquivo, {}), (d) => ({
        ...d,
        blocos: [...d.blocos, { tipo: "apendice", trechos: [{ texto: "Roteiro" }] }, ...niveis.flatMap((nivel) => [{ tipo: "titulo" as const, nivel, trechos: [{ texto: `Dentro ${nivel}` }] }, { tipo: "paragrafo" as const, trechos: [{ texto: "Texto." }] }])],
      }));
      const arquivos = unzipSync(await documentoParaWordComLista(p.doc, p.modelo, { csl: p.opcoes.csl }));
      const xml = strFromU8(arquivos["word/document.xml"]);
      const estilos = strFromU8(arquivos["word/styles.xml"]);
      for (const nivel of niveis) {
        const [dentro] = paragrafos(xml).filter((x) => x.texto.startsWith(`Dentro ${nivel}`));
        expect(dentro.estilo, arquivo).toBe(`Titulo${nivel}ForaDoSumario`);
        const estilo = estilos.match(new RegExp(`<w:style [^>]*w:styleId="${dentro.estilo}">[\\s\\S]*?</w:style>`))![0];
        expect(estilo).toContain(`<w:basedOn w:val="Heading${nivel}"/>`);
        expect(estilo).toContain('<w:outlineLvl w:val="9"/>');
        // Sem numeração para desligar, nada a mais: um numId 0 tiraria o recuo que os níveis 4 e 5 da APA herdam do texto.
        expect(estilo.includes("<w:numPr>"), `${arquivo}, nível ${nivel}`).toBe(arquivo === "abnt.txt");
      }
      // Nenhum parágrafo num “Título 1” a 5 pede outro nível: o Word não o ouviria.
      for (const x of paragrafos(xml)) if (/^Heading/.test(x.estilo ?? "")) expect(x.xml).not.toContain("<w:outlineLvl");
    }
  });
});

describe("o glossário", () => {
  it("os termos em ordem alfabética, cada um com o separador escrito e a definição, no estilo do glossário", async () => {
    const p = pedidoDaProva("abnt.txt", {});
    const xml = await documentoDo(
      comBlocos(p, (d) => ({
        ...d,
        blocos: [
          ...d.blocos,
          {
            tipo: "glossario",
            termos: [
              { termo: [{ texto: "Vínculo" }], definicao: [{ texto: "laço de confiança." }] },
              { termo: [{ texto: "Acolhimento" }], definicao: [{ texto: "primeira escuta." }] },
            ],
          } as never,
        ],
      })),
    );
    const ps = paragrafos(xml).filter((x) => x.estilo === "Glossario");
    expect(ps.map((x) => x.texto)).toEqual(["Acolhimento: primeira escuta.", "Vínculo: laço de confiança."]);
    expect(paragrafos(xml).some((x) => x.texto === "GLOSSÁRIO")).toBe(true);
  });
});

describe("a folha que separa", () => {
  it("uma seção própria com a palavra no meio da página (na vertical e na horizontal), fora do sumário; a dos anexos sem o número", async () => {
    const p = pedidoDoCaso("folha-dos-apendices-abnt");
    const arquivos = unzipSync(await documentoParaWordComLista(p.doc, p.modelo, { csl: p.opcoes.csl }));
    const xml = strFromU8(arquivos["word/document.xml"]);
    const s = secoes(xml);
    const folha = (palavra: string) => s.find((x) => paragrafos(x.conteudo).some((y) => y.texto === palavra))!;
    for (const palavra of ["APÊNDICES", "ANEXOS"]) {
      const f = folha(palavra);
      expect(f.sectPr).toContain('<w:vAlign w:val="center"/>');
      // Só a palavra na seção.
      expect(paragrafos(f.conteudo).filter((y) => y.texto)).toHaveLength(1);
      const ps = paragrafos(f.conteudo).find((y) => y.texto === palavra)!;
      expect(ps.estilo).toBe("TituloForaDoSumario");
      expect(ps.xml).toContain('<w:jc w:val="center"/>');
    }
    // Fora do sumário: nenhuma linha "APÊNDICES" com página.
    expect(paragrafos(xml).some((x) => /^APÊNDICES.*\d$/.test(x.texto))).toBe(false);
    // O apêndice A começa numa seção nova, sem o alinhamento no meio.
    const depois = s[s.indexOf(folha("APÊNDICES")) + 1];
    expect(paragrafos(depois.conteudo).some((y) => y.texto.startsWith("APÊNDICE A"))).toBe(true);
    expect(depois.sectPr).not.toContain("vAlign");
    // O número: a seção da folha dos apêndices herda o cabeçalho do texto (com o número); a dos anexos tem um cabeçalho sem ele, e o anexo volta ao do texto.
    const numerada = cabecalhosComONumero(arquivos, s);
    const indice = (palavra: string) => s.indexOf(folha(palavra));
    expect(numerada[indice("APÊNDICES")]).toBe(true);
    expect(numerada[indice("ANEXOS")]).toBe(false);
    expect(numerada[indice("ANEXOS") + 1]).toBe(true);
  });
});

describe("a nota no apêndice (pendência 17)", () => {
  it("com as notas recomeçando a cada capítulo, a seção do apêndice continua a conta do último capítulo; só os capítulos recomeçam", async () => {
    const xml = await documentoDo(comNotaNoApendice(pedidoDaProva("abnt.txt", NOTA_NO_APENDICE)));
    const s = secoes(xml);
    const doApendice = s.find((x) => x.conteudo.includes(">APÊNDICE A<"))!;
    expect(doApendice.conteudo).toContain("footnoteReference");
    expect(doApendice.sectPr).toContain('<w:numRestart w:val="continuous"/>');
    // A folha que separa fica entre o último capítulo e o apêndice: também continua.
    expect(s.find((x) => x.conteudo.includes(">APÊNDICES<"))!.sectPr).toContain('<w:numRestart w:val="continuous"/>');
    for (const x of s.filter((y) => y.conteudo.includes('<w:pStyle w:val="Heading1"/>'))) {
      expect(x.sectPr).toContain('<w:numRestart w:val="eachSect"/>');
    }
  });
});

describe("o índice remissivo", () => {
  it("um XE em cada termo marcado (com o subcabeçalho e o tipo dos nomes), um INDEX por grupo, e as páginas já escritas", async () => {
    const xml = await documentoDo(pedidoDoCaso("indice-remissivo-abnt"));
    const instrucoes = [...xml.matchAll(/<w:instrText[^>]*>([^<]*)<\/w:instrText>/g)].map((m) => m[1].replace(/&quot;/g, '"'));
    expect(instrucoes).toContain(' XE "Escuta:inicial" \\f "a" ');
    expect(instrucoes).toContain(' XE "Freud, Sigmund" \\f "n" ');
    expect(instrucoes.filter((i) => i.startsWith(" INDEX"))).toEqual([instrucaoDoIndice(false), instrucaoDoIndice(true)]);
    // As remissivas, no título do índice.
    expect(instrucoes.join("")).toContain(' XE "Acolhida" \\t "ver Acolhimento" \\f "a" ');
    expect(instrucoes.join("")).toContain(' XE "Vínculo" \\t "Ver também Transferência" \\f "a" ');
    // As linhas, como o PDF as escreve, com as páginas do paginador.
    const linhas = paragrafos(xml)
      .filter((x) => ["Index1", "Index2", "SubtituloDoIndice"].includes(x.estilo ?? ""))
      .map((x) => x.texto);
    expect(linhas).toEqual([
      "Assuntos",
      "Acolhida ver Acolhimento",
      "Acolhimento, 8, 10-11",
      "Escuta",
      "inicial, 9",
      "qualificada, 9",
      "Pulsão, 10",
      "Reforma psiquiátrica, 8, 10",
      "Saúde mental, 8-9",
      "Sofrimento psíquico, 9-10",
      "Transferência, 10",
      "Vínculo, 9-10. Ver também Transferência",
      "Nomes",
      "Freud, Sigmund, 10",
    ]);
  });

  it("as páginas de cada termo batem com as que o paginador dá ao marcador dele", async () => {
    const p = pedidoDoCaso("indice-remissivo-abnt");
    const pp = paginas(p);
    // "Freud" aparece só no texto da página 10.
    const comFreud = pp.filter((x) => x.texto.includes("Freud") && !x.texto.includes("ÍNDICE"));
    expect(comFreud.map((x) => x.numero)).toEqual(["10"]);
  });

  it("sem XE nos títulos do sumário, nas legendas nem na Abertura: só no texto, nas notas e nas células", async () => {
    const p = pedidoDoCaso("indice-remissivo-abnt");
    const arquivos = unzipSync(await documentoParaWordComLista(p.doc, p.modelo, { csl: p.opcoes.csl }));
    const xml = strFromU8(arquivos["word/document.xml"]);
    const ps = paragrafos(xml);
    // O sumário (as linhas com a ligação) e as legendas não têm XE.
    expect(ps.filter((x) => x.xml.includes("w:anchor=") || x.estilo === "LegendaDaIlustracao" || x.estilo === "LegendaDaTabela").some((x) => x.instrucoes.includes(" XE "))).toBe(false);
    // A Abertura (o resumo traz "acolhimento" nas palavras-chave) também não.
    const resumo = ps.findIndex((x) => x.texto === "RESUMO");
    const sumario = ps.findIndex((x) => x.texto === "SUMÁRIO");
    expect(ps.slice(resumo, sumario).some((x) => x.instrucoes.includes(" XE "))).toBe(false);
  });

  it("só os nomes: o índice onomástico com o INDEX dos nomes, e os assuntos continuam com o XE deles", async () => {
    const p = pedidoDaProva("abnt.txt", {});
    const xml = await documentoDo({ ...p, doc: comIndiceRemissivo("nomes")(p.doc) });
    const ps = paragrafos(xml);
    expect(ps.some((x) => x.texto === "ÍNDICE ONOMÁSTICO")).toBe(true);
    expect(ps.filter((x) => x.estilo === "Index1").map((x) => x.texto)).toEqual(["Freud, Sigmund, 10"]);
    expect(ps.some((x) => x.estilo === "SubtituloDoIndice")).toBe(false);
    expect(xml).toContain("INDEX \\e &quot;, &quot; \\k &quot; &quot; \\f &quot;n&quot;");
    expect(xml).not.toContain("\\f &quot;a&quot; </w:instrText></w:r><w:r><w:fldChar w:fldCharType=\"separate\"/>");
  });
});

describe("o termo marcado no título do apêndice e do anexo (R0c-11, B-D18)", () => {
  /** O documento de prova com o índice e um termo no título de um apêndice (antes do índice). */
  const comTermoNoApendice = (d: Documento): Documento => {
    const c = comIndiceRemissivo()(d);
    const apendice: Documento["blocos"] = [
      { tipo: "apendice", trechos: [{ texto: "Roteiro da " }, { texto: "entrevista", indice: { forma: "Entrevista" } }] },
      { tipo: "paragrafo", trechos: [{ texto: "Primeira pergunta do roteiro." }] },
    ];
    return { ...c, blocos: [...c.blocos.slice(0, -1), ...apendice, c.blocos.at(-1)!] };
  };

  it("o título do apêndice leva o XE, a linha do sumário não, e o índice traz o termo", async () => {
    const p = pedidoDaProva("abnt.txt", {});
    const xml = await documentoDo({ ...p, doc: comTermoNoApendice(p.doc) });
    const ps = paragrafos(xml);
    const titulo = ps.find((x) => x.texto.startsWith("APÊNDICE") && !x.xml.includes("w:anchor="))!;
    expect(titulo.instrucoes).toContain(' XE "Entrevista" \\f "a" ');
    expect(ps.filter((x) => x.xml.includes("w:anchor=")).some((x) => x.instrucoes.includes(" XE "))).toBe(false);
    expect(ps.filter((x) => x.estilo === "Index1").map((x) => x.texto)).toContainEqual(expect.stringMatching(/^Entrevista, \d+$/));
  });
});

describe("as aspas no índice remissivo do Word (R0c-11; ficou da R0c-6, A-D12)", () => {
  /** O documento de prova com o índice, um termo com aspas e apóstrofo, e uma remissiva com aspas. */
  const comAspas = (d: Documento): Documento => {
    const c = comIndiceRemissivo()(d);
    const texto = textoDe(c);
    const indice = texto.at(-1)!;
    if (indice.tipo !== "indice") throw new Error("o índice não está no fim");
    const pulsao = texto.findIndex((b) => b.tipo === "paragrafo" && b.trechos.some((t) => "texto" in t && t.texto.startsWith("O conceito de pulsão")));
    const termo: Documento["blocos"][number] = {
      tipo: "paragrafo",
      trechos: [{ texto: "A " }, { texto: "Lei Áurea", indice: { forma: 'Lei "Áurea"', sub: "d'Ávila" } }, { texto: " de 1888." }],
    };
    return comTexto(c, [...texto.slice(0, pulsao + 1), termo, ...texto.slice(pulsao + 1, -1), { ...indice, remissivas: [...(indice.remissivas ?? []), { de: "Abolição", para: 'Lei "Áurea"' }] }]);
  };

  it("os termos, os subcabeçalhos, as remissivas e os XE com as aspas curvas, como o PDF", async () => {
    const p = pedidoDaProva("abnt.txt", {});
    const xml = await documentoDo({ ...p, doc: comAspas(p.doc) });
    const ps = paragrafos(xml);
    const linhas = ps.filter((x) => x.estilo === "Index1" || x.estilo === "Index2").map((x) => x.texto);
    expect(linhas).toContainEqual(expect.stringMatching(/^Lei “Áurea”$/));
    expect(linhas).toContainEqual(expect.stringMatching(/^d’Ávila, \d+$/));
    expect(linhas).toContain("Abolição ver Lei “Áurea”");
    expect(linhas.join("")).not.toMatch(/["']/);
    const instrucoes = ps.map((x) => x.instrucoes).join("");
    expect(instrucoes).toContain(' XE "Lei “Áurea”:d’Ávila" \\f "a" ');
    expect(instrucoes).toContain(' XE "Abolição" \\t "ver Lei “Áurea”" \\f "a" ');
  });
});

describe("as páginas do índice e os argumentos dos campos", () => {
  const pg = (n: number, texto = String(n)) => ({ texto, numero: n });

  it("as seguidas juntas (“8-10”) quando o modelo pede; separadas, quando não", () => {
    const ps = [pg(8), pg(9), pg(10), pg(12), pg(14), pg(15)];
    expect(paginasEscritas(ps, true)).toBe("8-10, 12, 14-15");
    expect(paginasEscritas(ps, false)).toBe("8, 9, 10, 12, 14, 15");
    // Pela conta da página, não pelo texto: os romanos.
    expect(paginasEscritas([pg(3, "iii"), pg(4, "iv")], true)).toBe("iii-iv");
    expect(paginasEscritas([], true)).toBe("");
  });

  it("o XE com a barra e os dois-pontos de um termo escapados (os dois-pontos separam o subcabeçalho), e as aspas curvas (R0c-11)", () => {
    const t = new TermosDoWord(new Map());
    const filhos = t.ocorrencia("x", 'Lei "Áurea": 1888', "C:\\dir", false);
    const xml = JSON.stringify(filhos);
    expect(xml).toContain(String.raw`XE \"Lei “Áurea”\\: 1888:C\\:\\\\dir\" \\f \"a\"`);
    expect(t.marcadores.get("x")).toEqual(["_apud_termo_1"]);
    expect(t.algum).toBe(true);
  });
});
