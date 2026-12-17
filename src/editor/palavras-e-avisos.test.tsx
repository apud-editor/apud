// 17e-A (as palavras e os avisos): um nome por coisa, o "?" das explicações longas, a faixa "No PDF" curta e o
// menu de estilo numa célula. Os itens 5 e 7 da revisão de usabilidade e as pendências 7c e 7d do Polimento.

import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import { carregarModelo, carregarPerfil } from "../../scripts/prova-lib";
import { escolhasDoAutor } from "../referencias/escolhas";
import EscolhasDoAutor from "../telas/EscolhasDoAutor";
import { Ajuda, AjudaSeLonga, EXPLICACAO_CURTA } from "./Ajuda";
import { rotuloDaTabela } from "../telas/moldura/BarraDeFerramentas";
import { linhasDaJanelinha } from "./janelinha";

const abnt = carregarModelo("abnt.txt");

describe("um nome por coisa (item 5)", () => {
  it("o ⚙ do parágrafo usa os nomes do painel: Entrelinha, À esquerda, Centralizado, À direita, Fonte, Tamanho", () => {
    const linhas = linhasDaJanelinha(abnt, "tcc", { elemento: "paragrafo", tipo: "parágrafo" }, "todos");
    const rotulos = linhas.map((l) => l.rotulo);
    expect(rotulos).toEqual(expect.arrayContaining(["Entrelinha", "Alinhamento", "Fonte", "Tamanho"]));
    expect(rotulos).not.toContain("Espaçamento entre linhas");
    expect(rotulos).not.toContain("Fonte do trabalho");
    expect(rotulos).not.toContain("Tamanho da letra");
    const alinhamento = linhas.find((l) => l.rotulo === "Alinhamento")!;
    expect(alinhamento.opcoes.map((o) => o.rotulo)).toEqual(["À esquerda", "Justificado", "Centralizado", "À direita"]);
  });

  it("a interface diz “obra”, e não “fonte”, para o que se cadastra (“fonte” fica para a fonte da ilustração)", () => {
    const proibidas = [/Salvar fonte/, /Nova fonte/, /Editar fonte/, /Editar essa fonte/, /Nenhuma fonte/, /Fontes cadastradas/, /Tipo de fonte/, /Cadastrar uma referência/, /Apagar a fonte/, /Esta fonte (é|está)/, /\d fontes/];
    const pastas = ["src/telas", "src/editor", "src/referencias", "src/biblioteca"];
    const achados: string[] = [];
    for (const pasta of pastas) {
      for (const arquivo of readdirSync(pasta)) {
        if (!/\.(ts|tsx)$/.test(arquivo) || /\.test\./.test(arquivo)) continue;
        const linhas = readFileSync(join(pasta, arquivo), "utf8").split("\n");
        linhas.forEach((l, i) => {
          if (/^\s*(\/\/|\*|\/\*)/.test(l)) return;
          for (const p of proibidas) if (p.test(l)) achados.push(`${pasta}/${arquivo}:${i + 1}: ${l.trim().slice(0, 90)}`);
        });
      }
    }
    expect(achados).toEqual([]);
  });
});

describe("o “?” das explicações longas (item 7)", () => {
  it("a explicação curta fica escrita; a longa vira um “?” com o texto ao passar o mouse", () => {
    const curta = "Cabe numa linha.";
    const longa = "x".repeat(EXPLICACAO_CURTA + 1);
    expect(renderToStaticMarkup(<AjudaSeLonga texto={curta} />)).toBe("");
    const html = renderToStaticMarkup(<AjudaSeLonga texto={longa} />);
    expect(html).toContain('class="ajuda"');
    expect(html).toContain(`title="${longa}"`);
    expect(renderToStaticMarkup(<Ajuda texto="Ajuda" />)).toContain('aria-label="Ajuda"');
  });

  it("nas Escolhas do autor, a explicação de duas a quatro linhas vira “?”; as de uma linha seguem escritas", () => {
    const escolhas = escolhasDoAutor(carregarPerfil("abnt.txt").perfil);
    const longa = escolhas.find((e) => e.explicacao.length > EXPLICACAO_CURTA)!;
    expect(longa).toBeDefined();
    const html = renderToStaticMarkup(<EscolhasDoAutor escolhas={escolhas} nomeDaNorma="ABNT" aoEscolher={() => {}} />);
    expect(html).toContain(`title="${longa.explicacao.replace(/&/g, "&amp;").replace(/"/g, "&quot;")}"`);
    // A explicação longa não está escrita embaixo da escolha (só no “?”): o texto aparece uma vez, dentro do atributo.
    expect(html.split(longa.explicacao.slice(0, 40)).length - 1).toBe(2); // title + aria-label
    expect(html).not.toContain(`<p class="dica-form">${longa.explicacao}`);
  });
});

describe("o menu de estilo numa célula (pendência 7c)", () => {
  const no = (nome: string, attrs: Record<string, unknown> = {}) => ({ type: { name: nome }, attrs });
  it("numa tabela mostra “Célula da tabela”; num quadro, “Quadro”; fora de tabela, nada", () => {
    expect(rotuloDaTabela(no("tabela"))).toBe("Célula da tabela");
    expect(rotuloDaTabela(no("tabela", { especie: "quadro" }))).toBe("Quadro");
    expect(rotuloDaTabela(no("paragraph"))).toBeNull();
    // R6c: na figura, o campo diz "Figura" (antes dizia "Parágrafo", o tipo da legenda).
    expect(rotuloDaTabela(no("figura"))).toBe("Figura");
    expect(rotuloDaTabela(null)).toBeNull();
  });
});
