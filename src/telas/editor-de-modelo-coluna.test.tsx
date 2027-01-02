// R8h (linhas 68, 69 e 70): a coluna "Regras do elemento" do Editor de modelo usa as mesmas linhas das Configurações (a mesma
// peça, `Linha`, e a mesma conta, `cartoesDoPainel`): o nome à esquerda, o controle à direita, o alinhamento em quatro ícones.
// Nenhuma regra se perde: a lista do que a coluna mostrava antes (gerada com o código da R8e, editor-de-modelo-coluna-antes.json)
// continua inteira, elemento por elemento. A R22b pôs nela o tamanho do Texto da APA, que antes ia junto da fonte, e a R26b, as duas da figura com partes. A R27o-2, o espaço depois das palavras-chave. A R27o-3, as opções do PDF como o do LaTeX. A R27o-4, as da capa, da folha de rosto, da banca, da epígrafe e do lugar da figura. A R27o-5, as onze da forma das referências, no lugar da do destaque do título.
// A R27o-8, onde começa a numeração das linhas e o lugar das obras citadas só em tabelas e figuras.

import { readFileSync } from "node:fs";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { carregarModelo } from "../../scripts/prova-lib";
import PainelCompleto from "../editor/PainelCompleto";
import { EdicaoDoModeloContexto } from "../editor/edicao-do-modelo";
import { modeloAPartirDe } from "../modelos/arquivo-de-modelo";
import { mudarNoModelo } from "../modelos/editar";
import { porCimaDe } from "../modelos/herdar";
import { ASSUNTOS, alvoDoElemento } from "./editor-de-modelo";
import { ehTabelaDeIdioma } from "./idiomas-do-modelo";

const antes: Record<string, string[]> = JSON.parse(readFileSync("src/telas/editor-de-modelo-coluna-antes.json", "utf-8"));
const abnt = carregarModelo("abnt.txt");

/** As linhas da coluna, sem o "O que a norma diz" do fim (que tem a origem das regras da norma, e não as linhas). */
const soAsLinhas = (html: string) => html.replace(/<details[\s\S]*<\/details>/, "");

function colunaDe(id: string, modelo = abnt, base = abnt, nome = "Meu", nomeDeCima = "ABNT") {
  const alvo = { chave: id, ...alvoDoElemento(id), escreverExcecoes: () => {} };
  return renderToStaticMarkup(
    <EdicaoDoModeloContexto.Provider value={{ nome, nomeDeCima }}>
      <PainelCompleto alvo={alvo} base={base} modelo={modelo} aoMudarTodos={() => ({ ok: true, avisos: [] })} aoFechar={() => {}} aoAbrirPrevia={() => {}} />
    </EdicaoDoModeloContexto.Provider>,
  );
}

describe("a coluna de regras do Editor de modelo, na linha das Configurações", () => {
  for (const [nome, arquivo] of [
    ["ABNT", "abnt.txt"],
    ["APA", "apa.txt"],
  ] as const) {
    it(`${nome}: as ${antes[nome].length} linhas de antes continuam, em cada elemento do índice, na mesma ordem`, () => {
      const m = carregarModelo(arquivo);
      const agora: string[] = [];
      for (const a of ASSUNTOS)
        for (const i of a.itens) {
          if (ehTabelaDeIdioma(i.id)) continue;
          for (const x of colunaDe(i.id, m, m, "Meu", nome).matchAll(/data-propriedade="([^"]+)"/g)) agora.push(`${i.id}/${x[1]}`);
        }
      expect(agora).toEqual(antes[nome]);
    });
  }

  it("o Destaque são os botões B, I e U numa faixa só (a mesma do ⚙), e não um interruptor por linha (R8h, a pedido do Francisco)", () => {
    const html = soAsLinhas(colunaDe("titulos.nivel1"));
    const linha = /<div class="pc-linha[^>]*data-propriedade="destaque"[\s\S]*?<\/div><\/div><\/div>/.exec(html)?.[0] ?? "";
    expect(linha).toContain("ap-grupo-de-ligados");
    expect(linha.match(/ap-grupo-de-ligados__botao/g)).toHaveLength(3);
    expect(linha).toContain('aria-pressed="true"');
    expect(linha).not.toContain("ap-interruptor");
  });

  it("o alinhamento vem em quatro ícones, e a medida e a entrelinha são campos, como nas Configurações", () => {
    const html = colunaDe("paragrafo");
    const linha = /<div class="pc-linha[^>]*data-propriedade="alinhamento"[\s\S]*?<\/div><\/div>/.exec(html)?.[0] ?? "";
    expect(linha.match(/<svg/g)?.length).toBe(4);
    expect(linha).not.toContain("<input");
    expect(html).toContain('data-escrevivel=""');
  });

  it("sem a frase fixa do alto (“Muda o modelo …”)", () => {
    expect(colunaDe("paragrafo")).not.toContain("Muda o modelo");
    expect(colunaDe("paragrafo")).not.toContain("pc-dica");
  });

  it("a origem só aparece na linha que difere do modelo de cima, com “na ABNT: 2 cm”; as outras ficam sem “Da ABNT”", () => {
    const r = mudarNoModelo(abnt, modeloAPartirDe(abnt, "Faculdade X", { codigo: "m-1a2b3c4d" }), "citacaoLonga", [["recuo à esquerda", "2 cm"]]);
    if (!r.ok) throw new Error(r.erro);
    const html = soAsLinhas(colunaDe("citacaoLonga", porCimaDe(abnt, r.modelo), abnt, "Faculdade X", "ABNT"));
    expect(html.match(/pc-fora-na-norma/g)).toHaveLength(1);
    expect(html).toMatch(/pc-fora-na-norma[^>]*>na ABNT: 4 cm</);
    expect(html).not.toContain("pc-origem");
    expect(html).not.toContain("pc-alterado");
    expect(html).not.toMatch(/>Da ABNT</i);
    // só a linha que difere está em destaque e tem “Voltar ao da ABNT”
    expect(html.match(/data-diferente/g)).toHaveLength(2);
    expect(html.match(/Voltar ao da ABNT/g)).toHaveLength(1);
  });

  it("sem mudança nenhuma, nenhuma linha leva origem, sinal ou “Voltar”", () => {
    const html = soAsLinhas(colunaDe("citacaoLonga"));
    expect(html).not.toContain("pc-fora-na-norma");
    expect(html).not.toContain("pc-origem");
    expect(html).not.toContain("Voltar ao da");
  });

  it("os títulos dos cartões são de nível 3: logo depois do título da coluna (nível 2) não pula o nível (axe, heading-order)", () => {
    const html = colunaDe("paragrafo");
    expect(html).toMatch(/aria-level="2"/);
    expect(html).not.toContain("<h4");
    expect(html).toContain("<h3");
  });
});

describe("o caminho do modelo no índice (R8h, linha 70)", () => {
  it("o Em branco só aparece quando o modelo vem direto dele", async () => {
    const { caminhoDoModelo } = await import("./editor-de-modelo/IndiceDasRegras");
    expect(caminhoDoModelo(["Em branco", "ABNT", "Minha cópia"])).toEqual(["ABNT"]);
    expect(caminhoDoModelo(["Em branco", "APA", "Revista X", "Minha cópia"])).toEqual(["APA", "Revista X"]);
    expect(caminhoDoModelo(["Em branco", "Meu modelo"])).toEqual(["Em branco"]);
  });
});
