// @vitest-environment jsdom
// A Abertura no texto (17e-C, item 11): o nome de cada folha sempre à vista, no alto do quadro dela, e o "Usar um PDF pronto no
// lugar…" no ⚙ da folha (e não mais num botão grande dentro de cada uma).

import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { carregarPerfil } from "../../scripts/prova-lib";
import { aberturaVazia, dadosVazios, type Abertura, type Imagem } from "../documento/modelo";
import { ImagensNoEditor } from "../editor/imagens";
import AberturaEmBlocos from "./AberturaEmBlocos";

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

const abnt = carregarPerfil("abnt.txt");
const nada = () => {};
const dados = { ...dadosVazios(), titulo: "Meu trabalho", autores: ["Maria Silva"] };
const abertura = (p: Partial<Abertura>): Abertura => ({ ...aberturaVazia(), ...p });

describe("a Abertura no texto", () => {
  let raiz: Root;
  let div: HTMLDivElement;
  beforeEach(() => {
    div = document.createElement("div");
    document.body.append(div);
    raiz = createRoot(div);
  });
  afterEach(() => {
    act(() => raiz.unmount());
    div.remove();
  });

  const montar = async (a: Abertura, imagens: Imagem[] = []) =>
    act(async () =>
      raiz.render(
        <AberturaEmBlocos abertura={a} dados={dados} nomeDaNorma="ABNT" modelo={abnt.modelo} aoMudar={nada} aoMudarDados={nada} imagens={new ImagensNoEditor(() => imagens, nada)} abertaDeInicio />,
      ),
    );
  const bloco = (nome: string) => div.querySelector<HTMLElement>(`.ab-bloco[data-etiqueta="${nome}"]`)!;
  const abrirOEngrenagem = async (nome: string) => act(async () => bloco(nome).querySelector<HTMLButtonElement>(".ab-engrenagem")!.click());

  it("cada folha tem o nome no alto do quadro, antes de tudo o mais, e o nome não é lido duas vezes (o grupo já se chama assim)", async () => {
    await montar(abertura({ blocos: [{ tipo: "capa" }, { tipo: "folhaDeRosto" }, { tipo: "sumario" }, { tipo: "paginaEmBranco" }] }));
    for (const nome of ["Capa", "Folha de rosto", "Sumário"]) {
      const nomeNoAlto = bloco(nome).firstElementChild!;
      expect(nomeNoAlto.className).toBe("ab-nome-da-folha");
      expect(nomeNoAlto.textContent).toBe(nome);
      expect(nomeNoAlto.getAttribute("aria-hidden")).toBe("true");
      expect(bloco(nome).getAttribute("aria-label")).toBe(nome);
    }
    expect(div.querySelectorAll(".ab-nome-da-folha")).toHaveLength(4);
  });

  it("o quadro da capa, da folha de rosto e da página em branco não traz mais o botão grande “Usar um PDF pronto no lugar…”", async () => {
    await montar(abertura({ blocos: [{ tipo: "capa" }, { tipo: "folhaDeRosto" }] }));
    expect(div.textContent).not.toContain("Usar um PDF pronto");
    expect(div.querySelector(".ab-ficha-botoes")).toBeNull();
    await montar(abertura({ blocos: [{ tipo: "paginaEmBranco" } as never] }));
    expect(div.textContent).not.toContain("Pôr um PDF pronto");
    // A página em branco continua dizendo o que ela é.
    expect(div.textContent).toContain("Uma página em branco, sem o número.");
  });

  it("o ⚙ da folha tem o “Usar um PDF pronto no lugar…”; o da página em branco, “Pôr um PDF pronto…”", async () => {
    await montar(abertura({ blocos: [{ tipo: "capa" }, { tipo: "folhaDeRosto" }, { tipo: "paginaEmBranco" } as never] }));
    await abrirOEngrenagem("Capa");
    const botao = Array.from(div.querySelectorAll<HTMLButtonElement>(".ab-janelinha button")).find((b) => b.textContent?.includes("PDF pronto"));
    expect(botao?.textContent).toBe("Usar um PDF pronto no lugar…");
    expect(botao?.className).toContain("ab-pdf-pronto");
    // Fecha e abre o da folha de rosto, que também tem; o ⚙ da página em branco muda o verbo.
    await abrirOEngrenagem("Capa");
    await abrirOEngrenagem("Página em branco");
    expect(Array.from(div.querySelectorAll(".ab-janelinha button")).map((b) => b.textContent)).toContain("Pôr um PDF pronto…");
  });

  it("uma folha que já usa um PDF mostra, no quadro, o PDF com “Trocar” e “Tirar”; o ⚙ não repete o “Usar…”", async () => {
    const pdf: Imagem = { id: "pdf1", formato: "png", dados: "iVBORw0KGgo=", nome: "capa-pronta.png" };
    await montar(abertura({ blocos: [{ tipo: "capa", pdf: "pdf1" } as never] }), [pdf]);
    expect(div.textContent).toContain("Sai na página inteira, no lugar das peças.");
    const botoes = Array.from(div.querySelectorAll(".ab-ficha-botoes button")).map((b) => b.textContent);
    expect(botoes).toEqual(["Trocar o PDF…", "Tirar o PDF"]);
    await abrirOEngrenagem("Capa");
    expect(Array.from(div.querySelectorAll(".ab-janelinha button")).map((b) => b.textContent)).not.toContain("Usar um PDF pronto no lugar…");
  });

  it("as outras folhas (resumo, sumário) não oferecem PDF pronto", async () => {
    await montar(abertura({ blocos: [{ tipo: "sumario" }] }));
    await abrirOEngrenagem("Sumário");
    expect(div.querySelector(".ab-janelinha")?.textContent).not.toContain("PDF pronto");
  });
});
