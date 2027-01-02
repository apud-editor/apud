// As figuras, as tabelas e as listas no Word (6b-2a), conferidas no XML do
// .docx: a legenda com o campo SEQ do rótulo dentro do marcador da referência
// cruzada, cada espécie com a sua sequência, a identificação embaixo, a fonte,
// os fios e as junções da tabela, a largura das colunas, a nota numa célula,
// e as listas de ilustrações e de tabelas (listas.ts).

import { strFromU8, unzipSync } from "fflate";
import { describe, expect, it } from "vitest";
import { comAsListas, pedidoDaProva, pedidoDoCaso, type Pedido } from "../../scripts/word-lib";
import { aberturaDe, comAbertura, ehFimDaAbertura } from "../documento/lista";
import type { Tabela } from "../documento/modelo";
import { formaResolvida } from "../forma";
import { carregarNorma } from "../../scripts/prova-lib";
import { trabalhoComListas } from "../../scripts/prova-das-listas-do-word";
import { documentoParaWordComLista } from "./com-lista";
import { comAsListasArrumadas, tituloEmTrechos } from "./listas";
import { sequenciaDoRotulo } from "./ilustracoes";
import { larguraDoTexto } from "./largura-do-texto";

async function montar(p: Pedido) {
  const arquivos = unzipSync(await documentoParaWordComLista(p.doc, p.modelo, { csl: p.opcoes.csl }));
  const ler = (nome: string) => (arquivos[nome] ? strFromU8(arquivos[nome]) : "");
  return { documento: ler("word/document.xml"), estilos: ler("word/styles.xml"), notas: ler("word/footnotes.xml"), arquivos };
}

const PARAGRAFO = /<w:p\b[^>]*>(?:(?!<\/w:p>)[\s\S])*<\/w:p>/g;
const paragrafos = (xml: string) => [...xml.matchAll(PARAGRAFO)].map((m) => m[0]);
/** O texto de um pedaço do XML (os `w:t`). */
const texto = (xml: string) => [...xml.matchAll(/<w:t[^>]*>([^<]*)<\/w:t>/g)].map((m) => m[1]).join("");
/** As legendas do documento, pelo estilo. */
const legendas = (xml: string) => paragrafos(xml).filter((p) => /<w:pStyle w:val="Legenda(?:DaIlustracao|DaTabela)"\/>/.test(p));
/** As tabelas do documento (a de fora; o Apud não põe tabela dentro de tabela). */
const tabelas = (xml: string) => [...xml.matchAll(/<w:tbl>[\s\S]*?<\/w:tbl>/g)].map((m) => m[0]);

describe("a legenda no Word", () => {
  it("o rótulo e o número dentro do marcador da referência cruzada, o número num campo SEQ do rótulo, já escrito", async () => {
    const { documento } = await montar(pedidoDoCaso("prova-abnt"));
    const [figura, tabela] = legendas(documento);
    expect(figura).toContain(`<w:pStyle w:val="LegendaDaIlustracao"/>`);
    expect(figura).toMatch(
      /<w:bookmarkStart w:name="_apud_ilustracao_1" w:id="(\d+)"\/><w:r><w:t xml:space="preserve">Figura <\/w:t><\/w:r><w:fldSimple w:instr="SEQ Figura \\\* ARABIC"><w:r><w:t xml:space="preserve">1<\/w:t><\/w:r><\/w:fldSimple><w:bookmarkEnd w:id="\1"\/>/,
    );
    expect(texto(figura)).toBe("Figura 1 – Fluxo do acolhimento no serviço");
    expect(tabela).toContain(`<w:pStyle w:val="LegendaDaTabela"/>`);
    expect(tabela).toContain(`SEQ Tabela \\* ARABIC`);
    // Toda referência cruzada ("a Tabela 2") aponta para um marcador que existe (sem "Erro! Indicador não definido" ao atualizar).
    const comReferencia = (await montar(pedidoDoCaso("tabelas-por-dentro-abnt"))).documento;
    const alvos = [...comReferencia.matchAll(/REF (_apud_ilustracao_\d+)/g)].map((m) => m[1]);
    expect(alvos.length).toBeGreaterThan(0);
    for (const alvo of alvos) expect(comReferencia).toContain(`<w:bookmarkStart w:name="${alvo}"`);
  });

  it("cada espécie do modelo com a sua sequência: Fotografia 1, Mapa 1, Fotografia 2, e a figura sem espécie continua Figura 1", async () => {
    const { documento } = await montar(pedidoDoCaso("especies-do-modelo-abnt"));
    const campos = legendas(documento).map((p) => `${p.match(/SEQ (\S+) /)![1]} ${texto(p).split(" – ")[0]}`);
    expect(campos.slice(0, 4)).toEqual(["Figura Figura 1", "Fotografia Fotografia 1", "Mapa Mapa 1", "Fotografia Fotografia 2"]);
  });

  it("o nome da sequência sem espaço nem sinal (o campo SEQ não os aceita)", () => {
    expect(sequenciaDoRotulo("Figura")).toBe("Figura");
    expect(sequenciaDoRotulo("Gráfico de barras")).toBe("Gráfico_de_barras");
    expect(sequenciaDoRotulo("  ")).toBe("Figura");
  });

  it("por capítulo: o número do capítulo pelo campo STYLEREF do título 1, e o SEQ que recomeça a cada capítulo", async () => {
    const { documento } = await montar(pedidoDoCaso("titulos-romanos-e-figuras-por-capitulo-abnt"));
    const [figura] = legendas(documento);
    expect(figura).toContain(`<w:fldSimple w:instr="STYLEREF 1 \\s">`);
    expect(figura).toContain(`<w:fldSimple w:instr="SEQ Figura \\* ARABIC \\s 1">`);
    expect(texto(figura).startsWith("Figura III.1 – ")).toBe(true);
  });

  it("por capítulo: a lista de referências não recomeça a conta, e o número depois de um apêndice sai escrito até o capítulo seguinte (R17c)", async () => {
    const p = pedidoDoCaso("titulos-romanos-e-figuras-por-capitulo-abnt");
    const figura = p.doc.blocos.find((b) => b.tipo === "figura")!;
    const outra = () => structuredClone({ ...figura, id: undefined }) as typeof figura;
    p.doc.blocos = [
      { tipo: "titulo", nivel: 1, trechos: [{ texto: "Um" }] },
      outra(),
      { tipo: "referencias" },
      { tipo: "titulo", nivel: 1, trechos: [{ texto: "Dois" }] },
      outra(),
      { tipo: "apendice", trechos: [{ texto: "Roteiro" }] },
      outra(),
      { tipo: "referencias" },
      outra(),
    ];
    const { documento } = await montar(p);
    const ls = legendas(documento);
    expect(ls.map((l) => texto(l).split(" – ")[0])).toEqual(["Figura I.1", "Figura II.1", "Figura A.1", "Figura II.2"]);
    expect(ls.map((l) => l.includes("STYLEREF"))).toEqual([true, true, false, false]);
  });

  it("a identificação embaixo e centralizada: a imagem, a identificação e a fonte, nessa ordem", async () => {
    const { documento } = await montar(pedidoDoCaso("ilustracoes-identificacao-embaixo-abnt"));
    const ps = paragrafos(documento);
    const legenda = ps.findIndex((p) => p.includes("_apud_ilustracao_1"));
    expect(ps[legenda - 1]).toContain(`<w:pStyle w:val="ImagemDaFigura"/>`);
    expect(ps[legenda]).toContain(`<w:jc w:val="center"/>`);
    expect(ps[legenda + 1]).toContain(`<w:pStyle w:val="FonteDaIlustracao"/>`);
    expect(texto(ps[legenda + 1]).startsWith("Fonte:")).toBe(true);
  });

  it("APA: o título na linha de baixo (uma quebra no mesmo parágrafo) e a fonte dentro da nota", async () => {
    const { documento } = await montar(pedidoDoCaso("prova-apa"));
    const [figura] = legendas(documento);
    expect(figura).toMatch(/<w:bookmarkEnd w:id="\d+"\/><w:r><w:br\/><\/w:r>/);
    const ps = paragrafos(documento);
    const depois = ps.slice(ps.indexOf(figura) + 1).find((p) => p.includes(`<w:pStyle w:val="FonteDaIlustracao"/>`))!;
    expect(texto(depois).startsWith("Nota.")).toBe(true);
  });
});

describe("a figura no Word", () => {
  it("a imagem na largura do Apud e a fonte embaixo, presas à legenda (manter com o próximo)", async () => {
    const { documento, arquivos } = await montar(pedidoDoCaso("prova-abnt"));
    expect(Object.keys(arquivos).some((n) => n.startsWith("word/media/"))).toBe(true);
    const ps = paragrafos(documento);
    const legenda = ps.findIndex((p) => p.includes("_apud_ilustracao_1"));
    expect(ps[legenda]).toContain("<w:keepNext/>");
    expect(ps[legenda + 1]).toContain("<w:drawing>");
    expect(ps[legenda + 1]).toContain("<w:keepNext/>");
    expect(ps[legenda + 2]).not.toContain("<w:keepNext/>");
  });
});

describe("o espaço embaixo da ilustração (R0d-1)", () => {
  /** O espaço depois (twips) da fonte da primeira figura. */
  const depoisDaFonte = async (caso: string) => {
    const ps = paragrafos((await montar(pedidoDoCaso(caso))).documento);
    const legenda = ps.findIndex((p) => p.includes("_apud_ilustracao_1"));
    const fonte = ps.slice(legenda).find((p) => p.includes(`<w:pStyle w:val="FonteDaIlustracao"/>`))!;
    return Number(fonte.match(/<w:spacing [^>]*w:after="(\d+)"/)?.[1] ?? 0);
  };

  it("ABNT: a fonte em linha simples leva, além da linha em branco (20,7 pt), o espaço que o PDF põe embaixo como se ela fosse do texto (6,9 pt)", async () => {
    expect(await depoisDaFonte("prova-abnt")).toBe(414 + 138);
  });

  it("APA: a nota na entrelinha dupla também; o PDF põe a entrelinha em cima dela e embaixo da ilustração, e o Word só embaixo dela (falta 13,8 pt)", async () => {
    expect(await depoisDaFonte("prova-apa")).toBe(552 + 276);
  });

  it("APA: a figura sem nota acaba na imagem, que não deixa nada embaixo, e leva o mesmo espaço", async () => {
    const ps = paragrafos((await montar(pedidoDoCaso("prova-apa"))).documento);
    const legenda = ps.findIndex((p) => p.includes("_apud_ilustracao_1"));
    const imagem = ps.slice(legenda).find((p) => p.includes(`<w:pStyle w:val="ImagemDaFigura"/>`))!;
    expect(Number(imagem.match(/<w:spacing [^>]*w:after="(\d+)"/)?.[1])).toBe(552 + 276);
  });
});

describe("a figura e a tabela numa coluna, no texto em duas colunas (6c)", () => {
  // A porcentagem da figura e as larguras da tabela valem sobre a coluna, como no PDF (o bloco fica dentro dela);
  // antes, o Word as media sobre o texto inteiro, e a figura saía com quase o dobro da largura.
  const emDuasColunas = (ocupaAsDuas: boolean): Pedido => {
    const p = pedidoDoCaso("duas-colunas-artigo-abnt");
    const blocos = p.doc.blocos.map((b) =>
      b.tipo === "figura"
        ? { ...b, largura: 100, duasColunas: ocupaAsDuas || undefined }
        : b.tipo === "tabela"
          ? { ...b, larguras: [30, 70], duasColunas: ocupaAsDuas || undefined }
          : b,
    );
    return { ...p, doc: { ...p.doc, blocos } };
  };
  const EMU_POR_CM = 360000;
  const larguraDaImagem = (xml: string) => Number(xml.match(/<wp:extent cx="(\d+)"/)![1]) / EMU_POR_CM;

  it("a figura de 100% numa coluna tem a largura da coluna; a que ocupa as duas, a do texto", async () => {
    // ABNT: 16 cm de texto e 0,8 cm entre as colunas: 7,6 cm cada uma.
    expect(larguraDaImagem((await montar(emDuasColunas(false))).documento)).toBeCloseTo(7.6, 1);
    expect(larguraDaImagem((await montar(emDuasColunas(true))).documento)).toBeCloseTo(16, 1);
  });

  it("as larguras escolhidas da tabela (30% e 70%) dividem a coluna", async () => {
    const { documento } = await montar(emDuasColunas(false));
    const tabela = tabelas(documento).find((t) => t.includes("SEQ Tabela"))!;
    const grade = [...tabela.matchAll(/<w:gridCol w:w="(\d+)"\/>/g)].map((m) => Number(m[1]));
    expect(grade).toHaveLength(2);
    expect(grade[0] + grade[1]).toBeCloseTo((7.6 * 1440) / 2.54, -1);
  });
});

describe("a tabela no Word", () => {
  it("ABNT (IBGE): o título e a fonte dentro da tabela, o título repetido com o cabeçalho em cada página, fios só no topo, embaixo do cabeçalho e no fim", async () => {
    const { documento } = await montar(pedidoDoCaso("prova-abnt"));
    const tabela = tabelas(documento).find((t) => t.includes("SEQ Tabela"))!;
    const linhas = [...tabela.matchAll(/<w:tr>[\s\S]*?<\/w:tr>/g)].map((m) => m[0]);
    // A linha do título e a do cabeçalho se repetem; nenhuma linha se parte entre duas páginas.
    expect(linhas.map((l) => l.includes("<w:tblHeader/>"))).toEqual([true, true, false, false, false]);
    expect(linhas.every((l) => l.includes("<w:cantSplit/>"))).toBe(true);
    expect(texto(linhas[0]).startsWith("Tabela 1 – ")).toBe(true);
    expect(texto(linhas.at(-1)!).startsWith("Fonte:")).toBe(true);
    // Sem fios nas laterais.
    expect(tabela).not.toMatch(/<w:(?:left|right) w:val="single"/);
  });

  it("as junções (gridSpan e vMerge), o alinhamento de cada célula e o quadro com todos os fios", async () => {
    const { documento } = await montar(pedidoDoCaso("tabelas-por-dentro-abnt"));
    const [primeira] = tabelas(documento);
    expect(legendas(documento).some((p) => p.includes("SEQ Quadro \\* ARABIC"))).toBe(true);
    expect(primeira).toMatch(/<w:gridSpan w:val="2"\/>/);
    expect(primeira).toContain(`<w:vMerge w:val="restart"/>`);
    expect(primeira).toMatch(/<w:vMerge\/>|<w:vMerge w:val="continue"\/>/);
    const quadro = tabelas(documento).find((t) => t.includes("SEQ Quadro"))!;
    expect(quadro).toMatch(/<w:left w:val="single"/);
  });

  it("“pela vírgula” guardado numa célula que virou cabeçalho não muda o cabeçalho, como no PDF (R27e-2)", async () => {
    const p = pedidoDoCaso("prova-abnt");
    const tabela: Tabela = { tipo: "tabela", especie: "quadro", titulo: [{ texto: "Medidas" }], fonte: [], cabecalho: 1, linhas: [[[{ texto: "Ensaio" }], [{ texto: "2024" }]], [[{ texto: "A" }], [{ texto: "0,5" }]]] };
    const doc = (mais: Partial<Tabela>) => ({ ...p, doc: { ...p.doc, blocos: [{ ...tabela, ...mais }] } });
    const cabecalho = async (mais: Partial<Tabela>) => paragrafos(tabelas((await montar(doc(mais))).documento)[0]).find((x) => texto(x) === "2024");
    const corpo = { linha: 1, coluna: 1, alinhamento: "pela vírgula" as const };
    expect(await cabecalho({ alinhamentos: [{ linha: 0, coluna: 1, alinhamento: "pela vírgula" }, corpo] })).toBe(await cabecalho({ alinhamentos: [corpo] }));
  });

  it("a largura das colunas: em centímetros, a tabela fixa; na largura do conteúdo, o AutoAjuste do Word com a grade estimada", async () => {
    const { documento } = await montar(pedidoDoCaso("tabelas-por-dentro-abnt"));
    const larguras = tabelas(documento).map((t) => t.match(/<w:tblW [^>]*\/>/)![0]);
    expect(larguras).toContain(`<w:tblW w:type="auto" w:w="0"/>`);
    expect(larguras.some((l) => /w:type="dxa"/.test(l))).toBe(true);
    expect(tabelas(documento).some((t) => t.includes(`<w:tblLayout w:type="fixed"/>`))).toBe(true);
    expect(tabelas(documento).some((t) => t.includes(`<w:tblLayout w:type="autofit"/>`))).toBe(true);
  });

  it("na largura do conteúdo, com o título mais largo que as colunas, as colunas iguais até a largura do título, como no PDF (6c)", async () => {
    // O documento de prova: "Tabela 1 – Atendimentos de acolhimento por mês" é mais largo que "Mês" e "Atendimentos".
    // Antes da 6c, a grade era só a das células, e o título quebrava em duas linhas dentro da tabela.
    const p = pedidoDaProva("abnt.txt", {});
    const { documento } = await montar(p);
    const tabela = tabelas(documento).find((t) => t.includes("SEQ Tabela"))!;
    const grade = [...tabela.matchAll(/<w:gridCol w:w="(\d+)"\/>/g)].map((m) => Number(m[1]));
    const forma = formaResolvida(p.modelo);
    const doTitulo = larguraDoTexto("Tabela 1 – Atendimentos de acolhimento por mês", forma.texto.fonte, 12) * 20;
    expect(grade).toHaveLength(2);
    expect(Math.abs(grade[0] - grade[1])).toBeLessThanOrEqual(1);
    expect(grade[0] + grade[1]).toBeGreaterThanOrEqual(Math.floor(doTitulo));
    // A célula do título ocupa a tabela toda.
    expect(tabela).toContain(`<w:tcW w:type="dxa" w:w="${grade[0] + grade[1]}"/>`);
  });

  it("a nota numa célula entra na conta das notas do Word, na ordem da leitura", async () => {
    const p = pedidoDaProva("abnt.txt", {});
    const tabela = p.doc.blocos.find((b): b is Tabela => b.tipo === "tabela")!;
    tabela.linhas[tabela.cabecalho][0].push({ nota: { trechos: [{ texto: "Nota da célula." }] } });
    const { documento, notas } = await montar(p);
    const celula = tabelas(documento).find((t) => t.includes("SEQ Tabela"))!;
    const id = celula.match(/<w:footnoteReference w:id="(\d+)"\/>/)![1];
    expect(notas).toMatch(new RegExp(`<w:footnote w:id="${id}">[\\s\\S]*?Nota da célula\\.`));
    // As notas do texto antes da tabela vêm antes dela; as de depois, depois.
    const ids = [...documento.matchAll(/<w:footnoteReference w:id="(\d+)"\/>/g)].map((m) => Number(m[1]));
    expect(ids).toEqual([...ids].sort((a, b) => a - b));
  });
});

describe("as listas de ilustrações e de tabelas no Word", () => {
  /** Os campos TOC das listas e as entradas de cada um (texto, com "→" no lugar do tab, e página). */
  function listas(documento: string) {
    const ps = paragrafos(documento);
    const saida: { instrucao: string; estilos: string[]; entradas: string[]; xml: string[] }[] = [];
    let atual: (typeof saida)[number] | undefined;
    for (const p of ps) {
      const instrucao = p.match(/<w:instrText[^>]*>(TOC [^<]*)</)?.[1];
      if (instrucao && !instrucao.includes("\\o")) saida.push((atual = { instrucao, estilos: [], entradas: [], xml: [] }));
      else if (instrucao) atual = undefined;
      if (!atual) continue;
      const pagina = p.match(/PAGEREF _Toc[\d_]+ \\h<\/w:instrText><w:fldChar w:fldCharType="separate"\/><w:t xml:space="preserve">([^<]*)</)?.[1];
      if (pagina) {
        const corpo = p.slice(p.indexOf("</w:pPr>"), p.lastIndexOf(`<w:fldChar w:fldCharType="begin"/>`)).replace(/<w:instrText[^>]*>[^<]*<\/w:instrText>/g, "");
        atual.entradas.push(`${[...corpo.matchAll(/<w:t[^>]*>([^<]*)<\/w:t>|<w:tab\/>/g)].map((m) => m[1] ?? "→").join("")} ${pagina}`);
        atual.estilos.push(p.match(/<w:pStyle w:val="([^"]+)"/)![1]);
        atual.xml.push(p);
      }
      if (p.includes(`<w:fldChar w:fldCharType="end"/>`) && !p.includes("PAGEREF")) atual = undefined;
    }
    return saida;
  }

  it("R27q: nenhum marcador se divide entre duas entradas, nem entre uma entrada e uma referência do texto: o Word o apaga ao refazer a lista", async () => {
    const doc = trabalhoComListas();
    for (const arquivo of ["abnt.txt", "apa.txt"]) {
      const { modelo, csl } = carregarNorma(arquivo);
      const { documento } = await montar({ doc, modelo, opcoes: { csl } } as Pedido);
      const entradas = paragrafos(documento).filter((p) => p.includes("PAGEREF "));
      const dasEntradas = entradas.map((p) => p.match(/PAGEREF (\S+) /)![1]);
      expect(entradas.map((p) => p.match(/<w:hyperlink\b[^>]*w:anchor="([^"]+)"/)![1])).toEqual(dasEntradas);
      expect(new Set(dasEntradas).size).toBe(dasEntradas.length);
      const abertos = [...documento.matchAll(/<w:bookmarkStart\b[^>]*w:name="([^"]+)" w:id="(\d+)"/g)];
      for (const de of [1, 2]) expect(new Set(abertos.map((m) => m[de])).size).toBe(abertos.length);
      for (const m of abertos) expect(documento.split(`<w:bookmarkEnd w:id="${m[2]}"/>`)).toHaveLength(2);
      const nomes = new Set(abertos.map((m) => m[1]));
      for (const alvo of dasEntradas) expect(nomes).toContain(alvo);
      // As referências do texto: a uma figura, a uma fotografia, a uma tabela e a uma seção.
      const semListas = paragrafos(documento).filter((p) => !p.includes("PAGEREF ")).join("");
      const dasReferencias = [...semListas.matchAll(/(?:\bREF |w:anchor=")(_apud_\w+)/g)].map((m) => m[1]);
      expect(dasReferencias.filter((x) => x.startsWith("_apud_ilustracao_")).length).toBeGreaterThan(3);
      expect(dasReferencias.some((x) => x.startsWith("_apud_secao_"))).toBe(true);
      for (const x of dasReferencias) {
        expect(nomes).toContain(x);
        expect(dasEntradas).not.toContain(x);
      }
    }
  });

  it("a de todas, pelo estilo da legenda (junta Figura, Fotografia e Mapa); a de uma espécie, o índice de ilustrações do rótulo dela (\\c)", async () => {
    const { documento } = await montar(pedidoDoCaso("listas-por-especie-abnt"));
    const [todas, fotografias, mapas] = listas(documento);
    expect(todas.instrucao).toBe(`TOC \\h \\z \\t &quot;Legenda da ilustração&quot; \\c`);
    expect(fotografias.instrucao).toBe(`TOC \\h \\z \\c &quot;Fotografia&quot;`);
    expect(mapas.instrucao).toBe(`TOC \\h \\z \\c &quot;Mapa&quot;`);
    expect(todas.entradas.map((e) => e.replace(/ \d+$/, ""))).toEqual([
      "Figura 1 –→Fluxo do acolhimento no serviço→",
      "Fotografia 1 –→Fachada do serviço→",
      "Mapa 1 –→Território atendido→",
      "Fotografia 2 –→Sala de espera→",
    ]);
    expect(fotografias.entradas.map((e) => e.split("→")[0])).toEqual(["Fotografia 1 –", "Fotografia 2 –"]);
    expect(mapas.entradas.map((e) => e.split("→")[0])).toEqual(["Mapa 1 –"]);
    // No estilo do índice de ilustrações, o que o Word usa ao refazer qualquer uma delas.
    expect(new Set(todas.estilos)).toEqual(new Set(["TableofFigures"]));
    expect(new Set(fotografias.estilos)).toEqual(new Set(["TableofFigures"]));
    // A lista é um campo solto, sem o controle em volta, e o sumário também (R27j).
    expect(documento).not.toContain("Lista do Apud");
    expect(documento).not.toContain("<w:sdt>");
  });

  it("nenhum campo depende do separador de lista do Windows, vírgula ou ponto e vírgula: com o errado, atualizar esvaziava a lista (R27p)", async () => {
    for (const pedido of [pedidoDoCaso("listas-por-especie-abnt"), comAsListas(pedidoDaProva("abnt.txt", {})), comAsListas(pedidoDaProva("apa.txt", {}))]) {
      const arquivos = unzipSync(await documentoParaWordComLista(pedido.doc, pedido.modelo, { csl: pedido.opcoes.csl }));
      const campos = [...strFromU8(arquivos["word/document.xml"]).matchAll(/<w:instrText[^>]*>\s*(TOC [^<]*)</g)].map((m) => m[1].replaceAll("&quot;", '"'));
      expect(campos.length).toBeGreaterThan(1);
      for (const campo of campos) {
        expect(campo).not.toMatch(/[,;]/);
        // O estilo que o campo procura existe, com esse nome.
        const estilo = campo.match(/\\t "([^"]*)"/)?.[1];
        if (estilo) expect(strFromU8(arquivos["word/styles.xml"])).toContain(`<w:name w:val="${estilo}"/>`);
      }
    }
  });

  it("as páginas da lista são as da legenda, como o paginador as estima", async () => {
    const { documento } = await montar(pedidoDoCaso("listas-por-especie-abnt"));
    const [todas] = listas(documento);
    const paginas = todas.entradas.map((e) => Number(e.match(/ (\d+)$/)![1]));
    expect(paginas).toEqual([...paginas].sort((a, b) => a - b));
    expect(paginas[0]).toBeGreaterThan(1);
  });

  it("o título numa coluna, depois do prefixo mais longo e um quarto da letra; as linhas seguintes sob a primeira letra", async () => {
    const { documento } = await montar(pedidoDoCaso("listas-por-especie-abnt"));
    const [todas] = listas(documento);
    const coluna = Math.round((larguraDoTexto("Fotografia 1 – ", "Times New Roman", 12) + 3) * 20);
    for (const e of todas.xml) {
      expect(e).toContain(`<w:tab w:val="left" w:pos="${coluna}"/><w:tab w:val="right" w:pos="9071" w:leader="dot"/>`);
      expect(e).toContain(`<w:ind w:left="${coluna}" w:hanging="${coluna}"/>`);
    }
  });

  it("a lista de tabelas, pelo estilo da legenda da tabela; a figura fica na de ilustrações", async () => {
    const p = pedidoDoCaso("prova-abnt");
    const abertura = aberturaDe(p.doc);
    const fim = abertura.findIndex(ehFimDaAbertura);
    abertura.splice(fim < 0 ? abertura.length : fim, 0, { tipo: "quebra" }, { tipo: "listaDeIlustracoes" }, { tipo: "quebra" }, { tipo: "listaDeTabelas" });
    p.doc = comAbertura(p.doc, abertura);
    const { documento } = await montar(p);
    const [ilustracoes, tabelasDaLista] = listas(documento);
    expect(tabelasDaLista.instrucao).toBe(`TOC \\h \\z \\t &quot;Legenda da tabela&quot; \\c`);
    expect(tabelasDaLista.entradas.map((e) => e.split("→")[0])).toEqual(["Tabela 1 –"]);
    expect(ilustracoes.entradas.map((e) => e.split("→")[0])).toEqual(["Figura 1 –"]);
  });

  it("o título da lista só com o texto: sem a citação e a nota, com o itálico", () => {
    expect(
      tituloEmTrechos([{ texto: "Casos de " }, { texto: "Aedes", marcas: ["italico"] }, { citacao: { id: "x", referencias: [] } } as never, { nota: { trechos: [] } }]),
    ).toBe(`<w:r><w:t xml:space="preserve">Casos de </w:t></w:r><w:r><w:rPr><w:i/><w:iCs/></w:rPr><w:t xml:space="preserve">Aedes</w:t></w:r>`);
  });

  it("sem lista, o documento volta igual", () => {
    const forma = formaResolvida(carregarNorma("abnt.txt", {}).modelo, undefined);
    const xml = "<w:body><w:p><w:r><w:t>Texto</w:t></w:r></w:p></w:body>";
    expect(comAsListasArrumadas(xml, forma, [])).toBe(xml);
  });
});
