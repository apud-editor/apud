// O que sai ao exportar em Markdown (6d): o .md sozinho, o .zip ou a pasta ao lado,
// o .bib só com as obras citadas e a lista de arquivos que a janela anuncia.

import { strFromU8, unzipSync } from "fflate";
import { describe, expect, it } from "vitest";
import { carregarNorma, comoNaNorma, documentoDeProva } from "../../scripts/prova-lib";
import type { Citacao, Documento, Imagem } from "../documento/modelo";
import { arquivosDoMarkdown, markdownTemCitacoes, markdownTemImagens, markdownTemObras } from "../exportar/do-markdown";
import { empacotarArquivos } from "./empacotar";
import { pacoteDoMarkdownComLista } from "./com-lista";

const abnt = carregarNorma("abnt.txt");
const citacao: Citacao = { tipo: "parenteses", obras: [{ referencia: "silva2019" }] };
const png: Imagem = { id: "a", formato: "png", dados: Buffer.from([137, 80, 78, 71]).toString("base64"), nome: "a.png" };

function trabalho(o: { citar?: boolean; figura?: boolean } = {}): Documento {
  const base = comoNaNorma(documentoDeProva().documento, abnt.modelo);
  const blocos: Documento["blocos"] = [{ tipo: "paragrafo", trechos: [{ texto: "Texto " }, ...(o.citar ? [{ citacao }] : [])] }];
  if (o.figura) blocos.push({ tipo: "figura", imagem: "a", titulo: [{ texto: "Fluxo" }], fonte: [{ texto: "IBGE" }] } as never);
  return { ...base, blocos, abertura: { ...base.abertura, blocos: [] }, imagens: o.figura ? [png] : [] };
}

const gerar = (doc: Documento, extra: object = {}) => pacoteDoMarkdownComLista(doc, abnt.modelo, { nomeBase: "Meu trabalho", csl: abnt.csl, ...extra });

describe("o pacote do Markdown", () => {
  it("sem imagem e sem .bib, sai só o .md, qualquer que seja a escolha dos arquivos", async () => {
    for (const arquivos of ["zip", "pasta"] as const) {
      const p = await gerar(trabalho({ citar: true }), { arquivos });
      expect(p.tipo).toBe("md");
    }
  });

  it("com imagem, o .zip leva uma pasta com o nome do trabalho, o .md e a pasta imagens (o padrão)", async () => {
    const p = await gerar(trabalho({ figura: true }));
    if (p.tipo !== "zip") throw new Error(`saiu ${p.tipo}`);
    const dentro = unzipSync(p.bytes);
    expect(Object.keys(dentro).sort()).toEqual(["Meu trabalho/Meu trabalho.md", "Meu trabalho/imagens/figura-1.png"]);
    expect(strFromU8(dentro["Meu trabalho/Meu trabalho.md"])).toContain("![Fluxo](imagens/figura-1.png)");
    expect([...dentro["Meu trabalho/imagens/figura-1.png"]]).toEqual([137, 80, 78, 71]);
  });

  it("no jeito do Pandoc, o .bib vai junto, só com as obras citadas, e o .md aponta para ele", async () => {
    const p = await gerar(trabalho({ citar: true, figura: true }), { citacoesComo: "pandoc" });
    if (p.tipo !== "zip") throw new Error(`saiu ${p.tipo}`);
    const dentro = unzipSync(p.bytes);
    expect(Object.keys(dentro).sort()).toEqual(["Meu trabalho/Meu trabalho.bib", "Meu trabalho/Meu trabalho.md", "Meu trabalho/imagens/figura-1.png"]);
    const bib = strFromU8(dentro["Meu trabalho/Meu trabalho.bib"]);
    expect(bib).toMatch(/@\w+\{silva2019,/);
    expect(bib.match(/^@/gm)).toHaveLength(1);
    expect(strFromU8(dentro["Meu trabalho/Meu trabalho.md"])).toContain('bibliography: "Meu trabalho.bib"');
  });

  it("só o .bib também pede o pacote (sem imagem)", async () => {
    const p = await gerar(trabalho({ citar: true }), { citacoesComo: "pandoc" });
    expect(p.tipo).toBe("zip");
  });

  it("na pasta ao lado, o .md vem primeiro e a pasta das imagens leva o nome do trabalho", async () => {
    const p = await gerar(trabalho({ citar: true, figura: true }), { citacoesComo: "pandoc", arquivos: "pasta" });
    if (p.tipo !== "pasta") throw new Error(`saiu ${p.tipo}`);
    expect(p.arquivos.map((a) => a.caminho)).toEqual(["Meu trabalho.md", "Meu trabalho.bib", "Meu trabalho-imagens/figura-1.png"]);
    expect(strFromU8(p.arquivos[0].dados)).toContain("![Fluxo](Meu%20trabalho-imagens/figura-1.png)");
  });
});

describe("o que a janela anuncia", () => {
  it("as citações e as imagens do trabalho", () => {
    expect(markdownTemCitacoes(trabalho())).toBe(false);
    expect(markdownTemCitacoes(trabalho({ citar: true }))).toBe(true);
    expect(markdownTemImagens(trabalho())).toBe(false);
    expect(markdownTemImagens(trabalho({ figura: true }))).toBe(true);
  });

  it("o .bib também vai quando o texto não cita ninguém mas a lista de referências tem obras (B-S4): a janela anuncia e a escolha entre .zip e pasta aparece", async () => {
    const base = trabalho();
    const sem = { ...base, blocos: [...base.blocos, { tipo: "referencias" as const }] };
    expect(markdownTemObras(sem)).toBe(false);
    const doc = { ...sem, obrasSemCitacao: { silva2019: "nas referências" as const } };
    expect(markdownTemCitacoes(doc)).toBe(false);
    expect(markdownTemObras(doc)).toBe(true);
    expect(arquivosDoMarkdown(doc, "pandoc")).toBe("o .bib");
    expect(arquivosDoMarkdown(doc, "pronto")).toBeNull();
    // É o que o pacote faz: o .zip leva o .bib.
    const p = await gerar(doc, { citacoesComo: "pandoc" });
    expect(p.tipo).toBe("zip");
    // A obra só “consultada” também entra no .bib; a lista sem bloco de referências, não.
    expect(markdownTemObras({ ...doc, obrasSemCitacao: { silva2019: "consultada" } })).toBe(true);
    expect(markdownTemObras({ ...base, obrasSemCitacao: { silva2019: "consultada" } })).toBe(false);
    // O bloco “Referência da obra” de uma obra do trabalho também.
    expect(markdownTemObras({ ...base, blocos: [...base.blocos, { tipo: "referenciaDaObra" as const, obra: "silva2019" }] })).toBe(true);
    expect(markdownTemObras({ ...base, blocos: [...base.blocos, { tipo: "referenciaDaObra" as const, obra: "nao-existe" }] })).toBe(false);
  });

  it("os arquivos que vão junto: o .bib só no jeito do Pandoc", () => {
    const doc = trabalho({ citar: true, figura: true });
    expect(arquivosDoMarkdown(doc, "pronto")).toBe("as imagens");
    expect(arquivosDoMarkdown(doc, "pandoc")).toBe("as imagens e o .bib");
    expect(arquivosDoMarkdown(trabalho({ citar: true }), "pandoc")).toBe("o .bib");
    expect(arquivosDoMarkdown(trabalho({ citar: true }), "pronto")).toBeNull();
    expect(arquivosDoMarkdown(trabalho(), "pandoc")).toBeNull();
  });
});

describe("a embalagem para o Rust gravar a pasta", () => {
  it("o número de arquivos e, de cada um, o tamanho do caminho, o caminho, o tamanho dos dados e os dados (4 bytes, little-endian)", () => {
    const bytes = empacotarArquivos([
      { caminho: "a.md", dados: new Uint8Array([1, 2, 3]) },
      { caminho: "ç/b.png", dados: new Uint8Array([]) },
    ]);
    const v = new DataView(bytes.buffer);
    expect(v.getUint32(0, true)).toBe(2);
    expect(v.getUint32(4, true)).toBe(4);
    expect(strFromU8(bytes.slice(8, 12))).toBe("a.md");
    expect(v.getUint32(12, true)).toBe(3);
    expect([...bytes.slice(16, 19)]).toEqual([1, 2, 3]);
    expect(v.getUint32(19, true)).toBe(8); // "ç/b.png": o ç tem 2 bytes
    expect(strFromU8(bytes.slice(23, 31))).toBe("ç/b.png");
    expect(v.getUint32(31, true)).toBe(0);
    expect(bytes.length).toBe(35);
  });
});
