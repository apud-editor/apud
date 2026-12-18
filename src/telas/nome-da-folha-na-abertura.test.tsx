// @vitest-environment jsdom
// A Abertura no texto (17e-C, item 11; R6c, o quadro da R4b-2): cada folha é um cartão com o nome no alto, em maiúsculas
// pequenas, e o "Usar um PDF…" à direita do nome (a capa e a folha de rosto); a página em branco tem o dela no ⚙.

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
  const abrirOEngrenagem = async (nome: string) => act(async () => bloco(nome).querySelector<HTMLButtonElement>(".ab-engrenagem button")!.click());

  it("cada folha tem o nome no alto do cartão, antes de tudo o mais, e o nome não é lido duas vezes (o grupo já se chama assim)", async () => {
    await montar(abertura({ blocos: [{ tipo: "capa" }, { tipo: "folhaDeRosto" }, { tipo: "sumario" }, { tipo: "paginaEmBranco" }] }));
    for (const nome of ["Capa", "Folha de rosto", "Sumário"]) {
      const nomeNoAlto = bloco(nome).querySelector(".ab-cabeca-do-cartao")!.firstElementChild!;
      expect(nomeNoAlto.className).toBe("ab-nome-da-folha");
      expect(nomeNoAlto.textContent).toBe(nome);
      expect(nomeNoAlto.getAttribute("aria-hidden")).toBe("true");
      expect(bloco(nome).getAttribute("aria-label")).toBe(nome);
    }
    expect(div.querySelectorAll(".ab-nome-da-folha")).toHaveLength(4);
  });

  it("a capa e a folha de rosto têm o “Usar um PDF…” no alto do cartão; a página em branco e as outras folhas, não", async () => {
    await montar(abertura({ blocos: [{ tipo: "capa" }, { tipo: "folhaDeRosto" }, { tipo: "sumario" }, { tipo: "paginaEmBranco" } as never] }));
    for (const nome of ["Capa", "Folha de rosto"]) {
      const botao = bloco(nome).querySelector(".ab-cabeca-do-cartao .ab-pdf-no-alto button");
      expect(botao?.textContent, nome).toBe("Usar um PDF…");
    }
    for (const nome of ["Sumário", "Página em branco"]) expect(bloco(nome).querySelector(".ab-pdf-no-alto"), nome).toBeNull();
    // Nada de explicação solta dentro do cartão (M-33): a página em branco é só o nome.
    expect(bloco("Página em branco").querySelector(".ab-corpo")!.textContent).toBe("");
  });

  it("o ⚙ da capa não repete o PDF; o da página em branco tem o “Pôr um PDF pronto…”", async () => {
    await montar(abertura({ blocos: [{ tipo: "capa" }, { tipo: "folhaDeRosto" }, { tipo: "paginaEmBranco" } as never] }));
    await abrirOEngrenagem("Capa");
    expect(document.querySelector(".ab-janelinha")?.textContent).not.toContain("PDF pronto");
    await abrirOEngrenagem("Capa");
    await abrirOEngrenagem("Página em branco");
    const botao = Array.from(document.querySelectorAll<HTMLButtonElement>(".ab-janelinha button")).find((b) => b.textContent?.includes("PDF pronto"));
    expect(botao?.textContent).toBe("Pôr um PDF pronto…");
    expect(botao?.className).toContain("ab-pdf-pronto");
  });

  it("uma folha que já usa um PDF mostra, no cartão, o PDF com “Trocar” e “Tirar”; o alto não repete o “Usar…”", async () => {
    const pdf: Imagem = { id: "pdf1", formato: "png", dados: "iVBORw0KGgo=", nome: "capa-pronta.png" };
    await montar(abertura({ blocos: [{ tipo: "capa", pdf: "pdf1" } as never] }), [pdf]);
    expect(bloco("Capa").querySelector(".ab-ficha-posta")?.getAttribute("title")).toContain("Sai na página inteira");
    const botoes = Array.from(div.querySelectorAll(".ab-ficha-botoes button")).map((b) => b.textContent);
    expect(botoes).toEqual(["Trocar o PDF…", "Tirar o PDF"]);
    expect(bloco("Capa").querySelector(".ab-pdf-no-alto")).toBeNull();
  });

  it("as outras folhas (resumo, sumário) não oferecem PDF pronto", async () => {
    await montar(abertura({ blocos: [{ tipo: "sumario" }] }));
    await abrirOEngrenagem("Sumário");
    expect(document.querySelector(".ab-janelinha")?.textContent).not.toContain("PDF pronto");
  });
});
