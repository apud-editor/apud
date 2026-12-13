// R0d-5: no PDF, os endereços partiam no meio de uma palavra ("https://www.exem"
// numa linha e "plodarevista.com.br/…" na outra). Dentro de um link, o Typst
// usa uma regra própria: parte depois da pontuação e, num pedaço de 16 letras
// ou mais, em qualquer letra; num endereço escrito como texto, em português,
// ainda repete o hífen na linha de baixo. O Apud passa ao Typst só os pontos
// que a APA 7 aceita (antes da maioria das pontuações; depois de ":" e de "//";
// nunca no meio de letras e números, nunca com um hífen a mais): cada pedaço
// entre dois pontos vai numa caixa que não se parte.
//
// Os endereços daqui são inventados.

import { describe, expect, it } from "vitest";
import { compilador } from "../../scripts/pdf-de-teste";
import type { Pdfjs } from "../pdf/leitor";
import { enderecosNoTexto, pedacosDoEndereco, pontosDeQuebra } from "./enderecos";
import { referenciaParaTypst } from "./typst";

const carregarPdfjs = () => import("pdfjs-dist/legacy/build/pdf.mjs") as unknown as Promise<Pdfjs>;

describe("os pontos em que um endereço pode partir (APA 7)", () => {
  it("antes da pontuação, depois de \":\" e de \"//\", nunca no meio das letras e números", () => {
    expect(pedacosDoEndereco("https://www.exemplodarevista.com.br/index.php/revista/article/view/1234/5678")).toEqual([
      "https:",
      "//",
      "www",
      ".exemplodarevista",
      ".com",
      ".br",
      "/index",
      ".php",
      "/revista",
      "/article",
      "/view",
      "/1234",
      "/5678",
    ]);
    expect(pedacosDoEndereco("https://doi.org/10.1234/abcd.2025.0012")).toEqual(["https:", "//", "doi", ".org", "/10", ".1234", "/abcd", ".2025", ".0012"]);
    // O hífen, o sublinhado, o "?", o "=", o "&", o "#", o "%" e o "~" ficam no começo da linha de baixo.
    expect(pedacosDoEndereco("https://site.org/a-b_c?d=e&f#g%20h~i")).toEqual(["https:", "//", "site", ".org", "/a", "-b", "_c", "?d", "=e", "&f", "#g", "%20h", "~i"]);
    // As letras e os números juntos (o código de um vídeo) não se partem.
    expect(pedacosDoEndereco("https://www.videos.com/reel/AbC12dEf34Gh/")).toEqual(["https:", "//", "www", ".videos", ".com", "/reel", "/AbC12dEf34Gh", "/"]);
  });

  it("as duas barras ficam juntas", () => {
    expect(pontosDeQuebra("http://a.b")).toEqual([5, 7, 8]);
  });

  it("acha o endereço no texto, sem a pontuação que vem depois dele", () => {
    expect(enderecosNoTexto("Disponível em: https://site.org/a.html. Acesso em: 3 jan. 2025.")).toEqual([[15, 38]]);
    expect(enderecosNoTexto("Veja www.site.org/a, e (https://b.org/c).")).toEqual([[5, 19], [24, 39]]);
    expect(enderecosNoTexto("Sem endereço nenhum.")).toEqual([]);
  });
});

describe("o endereço da referência no PDF (R0d-5)", () => {
  it("o Typst recebe um pedaço por caixa; na emenda do DOI (texto e link), nenhuma quebra", () => {
    const codigo = referenciaParaTypst({
      id: "x",
      pedacos: [{ texto: "Silva, A. (2025). Um artigo. " }, { texto: "https://doi.org/" }, { texto: "10.1234/ab", endereco: "https://doi.org/10.1234/ab" }],
    });
    expect(codigo).toContain('#box[#"https:"]#box[#"//"]#box[#"doi"]#box[#".org"]#box[#"/"]');
    // Depois de "doi.org/", o "10" não pode ir para a linha de baixo: o "word joiner" (U+2060) segura a emenda.
    expect(codigo).toContain('#sym.wj#link("https://doi.org/10.1234/ab")[#box[#"10"]#box[#".1234"]#box[#"/ab"]]');
  });

  it("em qualquer largura, cada linha que corta o endereço o corta num ponto que a APA aceita, sem hífen a mais", async () => {
    const endereco = "https://www.exemplodarevista.com.br/index.php/revista/article/view/1234/tipificacao-dos-servicos-de-saude.pdf";
    const ref = referenciaParaTypst({
      id: "x",
      pedacos: [{ texto: "MINISTÉRIO DA SAÚDE. Um documento inventado para o teste. Brasília, 2025. Disponível em: " }, { texto: endereco, endereco }, { texto: ". Acesso em: 3 jan. 2025." }],
    });
    const pontos = new Set(pontosDeQuebra(endereco));
    const pdfjs = await carregarPdfjs();
    let cortes = 0;
    for (let largura = 60; largura <= 160; largura += 7) {
      const codigo = `#set page(width: ${largura / 10}cm, height: auto, margin: 1cm)\n#set text(lang: "pt", font: "Gelasio", size: 12pt)\n#show link: set text(lang: "en")\n#${ref}`;
      const r = compilador.compile({ mainFileContent: codigo });
      if (!r.result) throw new Error("o Typst não compilou");
      const pagina = await (await pdfjs.getDocument({ data: new Uint8Array(compilador.pdf(r.result)) }).promise).getPage(1);
      const { items } = await pagina.getTextContent();
      const altura = pagina.view[3];
      // As linhas: os pedaços pela altura, da esquerda para a direita, juntos sem nada no meio (os espaços vêm neles).
      const porAltura = new Map<number, { x: number; texto: string }[]>();
      for (const it of items) {
        if (!("str" in it) || !it.str) continue;
        const y = altura - it.transform[5];
        const chave = [...porAltura.keys()].find((k) => Math.abs(k - y) < 1.5) ?? y;
        porAltura.set(chave, [...(porAltura.get(chave) ?? []), { x: it.transform[4], texto: it.str }]);
      }
      const ls = [...porAltura.entries()].sort(([a], [b]) => a - b).map(([, ps]) => ps.sort((a, b) => a.x - b.x).map((p) => p.texto).join("").trim());
      const tudo = ls.join("\n");
      const comeco = tudo.replace(/\n/g, "").indexOf(endereco);
      expect(comeco, `largura ${largura / 10} cm: o endereço inteiro, sem letra a mais nem a menos\n${tudo}`).toBeGreaterThan(0);
      // A posição, no endereço, de cada fim de linha que cai dentro dele.
      let feito = 0;
      for (const l of ls.slice(0, -1)) {
        feito += l.length;
        const i = feito - comeco;
        if (i > 0 && i < endereco.length) {
          cortes++;
          expect(pontos.has(i), `largura ${largura / 10} cm: cortou "${endereco.slice(0, i)}" | "${endereco.slice(i)}"`).toBe(true);
        }
      }
    }
    expect(cortes).toBeGreaterThan(5);
  }, 60_000);
});
