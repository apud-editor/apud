// @vitest-environment jsdom
// A ida e volta dos enunciados pelo .docx (R27c): os trabalhos de prova, exportados e abertos de novo, com o tipo, o nome, o número,
// o itálico da pessoa, os limites e quem aponta cada um. E o que não é um enunciado do programa: um "Teorema 1." escrito à mão.

import { describe, expect, it } from "vitest";
import { unzipSync, strFromU8, strToU8, zipSync } from "fflate";
import { enunciado, eq, lista, normaDosTeoremas, p, h, semNumero, t, trabalhoDosTeoremas, type ProvaDosTeoremas } from "../../../scripts/prova-de-teoremas";
import { textoDe } from "../../documento/lista";
import { comOsEnunciadosCertos, enunciadosDoTexto, todosOsItens } from "../../documento/enunciados";
import type { Bloco, Documento, Trecho } from "../../documento/modelo";
import { documentoParaWordComLista } from "../../word/com-lista";
import { abrirArquivo } from "./abrir";
import { numerosDoReconhecido } from "./conferencia";

type Ajustes = [string, string, string][];

/** O código de uma fórmula sem o que o Word não guarda (as fórmulas têm o teste delas, em equacoes-ida-e-volta.test.ts). */
const formulaEscrita = (codigo: string) => codigo.replace(/\\le(?![a-z])/g, "\\leq").replace(/\\(?:left|right|cdot|[,;:! ])|\\(?:begin|end)\{aligned\}|[\s{}]/g, "");

/** O texto em poucas letras, com o itálico entre asteriscos e cada código trocado pela posição de quem ele aponta. */
function escrito(blocos: readonly Bloco[]): string[] {
  const lugares = new Map<string, string>();
  blocos.forEach((b, i) => {
    if ("id" in b && b.id) lugares.set(b.id, `${i}`);
    if (b.tipo === "lista") todosOsItens(b.itens).forEach((item, k) => item.id && lugares.set(item.id, `${i}.${k}`));
  });
  const emTexto = (trechos: readonly Trecho[]): string =>
    trechos
      .map((x) => {
        if ("texto" in x) return x.marcas?.includes("italico") ? `*${x.texto}*` : x.texto;
        if ("formula" in x) return `$${formulaEscrita(x.formula)}$`;
        if ("citacao" in x) return "Banach, 1922";
        if ("referenciaCruzada" in x) return `@${lugares.get(x.referenciaCruzada.alvo) ?? "?"}${x.referenciaCruzada.soNumero ? "#" : ""}`;
        return "nota" in x ? `[${emTexto(x.nota.trechos)}]` : "?";
      })
      .join("")
      .replace(/\*\*/g, "");
  return blocos.map((b) => {
    const dentro = b.noEnunciado ? "| " : "";
    if (b.tipo === "enunciado") return `${b.especie}${b.outro ? `:${b.outro}` : ""}${b.comNumero === undefined ? "" : b.comNumero ? " com" : " sem"} (${emTexto(b.trechos)})`;
    if (b.tipo === "paragrafo" || b.tipo === "titulo") return `${dentro}${emTexto(b.trechos)}`;
    if (b.tipo === "lista") return `${dentro}${b.itens.map((i) => `- ${emTexto(i.trechos)}`).join(" ")}`;
    if (b.tipo === "citacaoLonga") return `${dentro}> ${b.paragrafos.map(emTexto).join(" / ")}`;
    if (b.tipo === "equacao") return `${dentro}eq ${b.numeracao ?? "uma"} ${formulaEscrita(b.formula)}`;
    return `${dentro}${b.tipo}`;
  });
}

const exportar = async (blocos: Bloco[], ajustes: Ajustes = []) => {
  const norma = normaDosTeoremas("Times New Roman", ajustes);
  const base = trabalhoDosTeoremas(norma, "beiradas", "png");
  return documentoParaWordComLista({ ...base, blocos: comOsEnunciadosCertos(blocos) } as Documento, norma.modelo, { csl: norma.csl });
};
const abrir = async (bytes: Uint8Array) => {
  const r = await abrirArquivo("t.docx", bytes, { apoio: [] });
  if ("erro" in r) throw new Error(r.erro);
  return r.trazido;
};
const volta = async (blocos: Bloco[], ajustes: Ajustes = []) => escrito((await abrir(await exportar(blocos, ajustes))).blocos);
/** O document.xml mudado, como o Word o gravaria. */
const comOXml = (bytes: Uint8Array, mudar: (xml: string) => string) => {
  const arquivos = unzipSync(bytes);
  arquivos["word/document.xml"] = strToU8(mudar(strFromU8(arquivos["word/document.xml"])));
  return zipSync(arquivos);
};

describe("os trabalhos de prova", () => {
  const casos: [ProvaDosTeoremas, Ajustes][] = [
    ["do LaTeX", []],
    ["do LaTeX", [["enunciados", "texto do teorema", "normal"], ["enunciados", "depois do número", "travessão"]]],
    ["beiradas", []],
    ["beiradas", [["equacoes", "lado do número", "esquerdo"], ["enunciados", "fim da demonstração", "■"], ["enunciados", "depois do número", "nada"]]],
  ];
  it.each(casos)("%s, %j: voltam iguais", async (qual, ajustes) => {
    const norma = normaDosTeoremas("Times New Roman", ajustes);
    const doc = trabalhoDosTeoremas(norma, qual, "png");
    const saiu = await documentoParaWordComLista(doc, norma.modelo, { csl: norma.csl });
    const veio = await abrir(saiu);
    // O Espaço e a quebra são aparência: nenhum .docx os traz de volta. A citação volta como texto, com os parênteses dela.
    const antes = escrito(textoDe(doc).filter((b) => b.tipo !== "espaco" && b.tipo !== "quebra")).map((x) => x.replace(/^definicao \(Banach, 1922\)$/, "definicao ((Banach, 1922))").replace("ver Banach, 1922", "ver (Banach, 1922)"));
    expect(escrito(veio.blocos)).toEqual(antes);
    expect(veio.conferencia.reconhecido.enunciados).toBe(enunciadosDoTexto(textoDe(doc)).length);
    expect(numerosDoReconhecido(veio.conferencia.reconhecido).join()).toMatch(/\d+ teoremas e definições/);
    expect(veio.conferencia.sugestoes.filter((s) => s.tipo === "titulo")).toEqual([]);
  }, 60_000);
});

describe("o que não pode mudar na volta", () => {
  const casos: [string, Bloco[], Ajustes?][] = [
    ["dois enunciados seguidos, e o parágrafo comum logo depois", [...enunciado("lema", {}, p("Um.")), ...enunciado("lema", {}, p("Dois."), p("Ainda dele.")), p("Fora.")]],
    ["a lista de dentro e a de fora, encostadas", [...enunciado("teorema", {}, p("Vale:"), lista("a;", "b.")), lista("fora;", "também.")]],
    ["o número contra o costume do tipo", [...enunciado("teorema", { comNumero: false }, p("Sem.")), ...enunciado("observacao", { comNumero: true }, p("Com.")), ...enunciado("demonstracao", {}, p("Como sempre."))]],
    ["o outro nome, com maiúsculas e palavras", [...enunciado({ outro: "Hipótese H1" }, { nome: "a primeira", id: "enu-h" }, p("Texto.")), p("Pela @{enu-h}, e pela H @{enu-h#}.")]],
    ["o itálico da pessoa, com números e parênteses em volta", [...enunciado("teorema", { nome: "de *Banach* (1922)" }, p("Uma *palavra* em 25 (vinte e cinco) *partes*."), lista("Um *item* 3;")), ...enunciado("demonstracao", { nome: "do caso *geral*" }, p("Com *itálico* de verdade."))]],
    ["a nota e a figura não entram na conta do itálico", [...enunciado("teorema", {}, { tipo: "paragrafo", trechos: [{ texto: "Com nota" }, { nota: { trechos: [{ texto: "Uma " }, { texto: "nota", marcas: ["italico"] }, { texto: " de rodapé." }] } }, { texto: " no meio." }] } as Bloco)]],
    ["a palavra que é da pessoa fica, e a referência é só o número", [...enunciado("teorema", { id: "enu-a" }, p("A.")), p("Teorema @{enu-a#}, o @{enu-a} e os teoremas @{enu-a#} e @{enu-a#}.")]],
    [
      "o item, com e sem as palavras",
      [...enunciado("proposicao", { id: "enu-p" }, p("Vale:"), lista({ trechos: t("um;") }, { id: "item-b", trechos: t("dois.") })), p("Pelo @{item-b}, pelo caso @{item-b#} e pela @{enu-p}, item a item.")],
    ],
    ["o item de uma demonstração, que não tem número", [...enunciado("demonstracao", {}, p("Por partes:"), lista({ id: "item-c", trechos: t("a ida;") }, "a volta.")), p("Como no @{item-c}, vale.")]],
    ["o item do outro nome", [...enunciado({ outro: "Conjectura" }, {}, lista({ id: "item-d", trechos: t("um;") }, "dois.")), p("Pela @{item-d}, vale.")]],
    ["o item com parêntese no marcador, que vai num link", [...enunciado("teorema", {}, lista({ id: "item-e", trechos: t("um;") }, "dois.")), p("Pelo @{item-e}, vale.")], [["listas", "marcador em sequência", "a)"]]],
    ["a demonstração que acaba numa equação sem número, sozinha e em linhas", [...enunciado("demonstracao", {}, semNumero("E=mc^2.")), ...enunciado("demonstracao", {}, p("Conta:"), semNumero("\\begin{aligned}a&=b\\\\&=c\\end{aligned}")), eq("x=1")]],
  ];
  it.each(casos)("%s", async (_, blocos, ajustes) => {
    expect(await volta(blocos, ajustes)).toEqual(escrito(comOsEnunciadosCertos(blocos)));
  });

  it("um título posto no meio, no Word, encerra o enunciado", async () => {
    const saiu = await exportar([...enunciado("teorema", {}, p("Um."), p("Dois."), p("Três."))]);
    const veio = await abrir(comOXml(saiu, (xml) => xml.replace(/<w:pStyle w:val="Teorema"\/>(?=(?:(?!<\/w:p>).)*Dois\.)(?!(?:(?!<\/w:p>).)*Um\.)/, '<w:pStyle w:val="Heading1"/>')));
    expect(escrito(veio.blocos)).toEqual(["teorema ()", "| Um.", "Dois.", "Três."]);
  });

  it("o fim do marcador que o Word leva para o parágrafo seguinte não o traz para dentro", async () => {
    const saiu = await exportar([...enunciado("teorema", {}, p("Um.")), p("Fora.")]);
    const mudado = comOXml(saiu, (xml) => {
      const id = /<w:bookmarkStart w:name="_apud_enunciado_1" w:id="(\d+)"/.exec(xml)?.[1] ?? /w:id="(\d+)" w:name="_apud_enunciado_1"/.exec(xml)![1];
      const fim = `<w:bookmarkEnd w:id="${id}"/>`;
      expect(xml).toContain(fim);
      const sem = xml.replace(fim, "");
      const onde = sem.lastIndexOf("<w:r>", sem.indexOf("Fora."));
      return sem.slice(0, onde) + fim + sem.slice(onde);
    });
    expect(escrito((await abrir(mudado)).blocos)).toEqual(["teorema ()", "| Um.", "Fora."]);
  });

  it("sem o rótulo, apagado no Word, o texto fica e é comum", async () => {
    const saiu = await exportar([...enunciado("teorema", {}, p("Um."))]);
    const veio = await abrir(comOXml(saiu, (xml) => xml.replace(/<w:bookmarkStart[^>]*_apud_enunciado_1_rotulo[^>]*\/>.*?(?=<w:r><w:t[^>]*> <)/, "")));
    expect(escrito(veio.blocos)).toEqual(["Um."]);
  });
});

it("o “Teorema 1.” escrito à mão no Word continua texto", async () => {
  expect(await volta([p("Teorema 1. Todo espaço é bom."), h(1, "Título"), p("Demonstração. Óbvio. □")])).toEqual(["Teorema 1. Todo espaço é bom.", "Título", "Demonstração. Óbvio. □"]);
});
