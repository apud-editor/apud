// 17e-A (as palavras e os avisos): um nome por coisa, o "?" das explicações longas, a faixa "No PDF" curta e o
// menu de estilo numa célula. Os itens 5 e 7 da revisão de usabilidade e as pendências 7c e 7d do Polimento.

import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import { carregarModelo, carregarPerfil } from "../../scripts/prova-lib";
import { escolhasDoAutor } from "../referencias/escolhas";
import EscolhasDoAutor from "../telas/EscolhasDoAutor";
import { rotuloDaTabela } from "../telas/moldura/BarraDeFerramentas";
import { linhasDaJanelinha } from "./janelinha";

/** Acima disto, a explicação não cabe numa linha: vai para o “?” do nome (a peça Ajuda). */
const EXPLICACAO_CURTA = 90;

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
  // R6m-1, polimento: nenhuma explicação fica escrita embaixo da escolha; todas moram no “?” do nome (a peça Ajuda).
  it("nas Escolhas do autor, toda explicação, curta ou longa, mora no “?” do nome e não fica escrita embaixo", () => {
    const escolhas = escolhasDoAutor(carregarPerfil("abnt.txt").perfil);
    const longa = escolhas.find((e) => e.explicacao.length > EXPLICACAO_CURTA)!;
    const curta = escolhas.find((e) => e.explicacao && e.explicacao.length <= EXPLICACAO_CURTA)!;
    expect(longa).toBeDefined();
    const html = renderToStaticMarkup(<EscolhasDoAutor escolhas={escolhas} nomeDaNorma="ABNT" aoEscolher={() => {}} />);
    for (const e of [longa, curta].filter(Boolean)) {
      expect(html).toContain(`aria-label="Sobre ${e.nome}"`);
      expect(html).not.toContain(`<p class="pc-nota">${e.explicacao}`);
      expect(html).not.toContain(e.explicacao.slice(0, 40));
    }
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
