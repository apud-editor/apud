// @vitest-environment jsdom
import { describe, expect, it, vi } from "vitest";
import { EscolhaComDescricao, EscolhaEntrePoucas } from "./Escolha";
import { montagem } from "./montar-no-teste";

const tres = [
  { valor: "a", rotulo: "Esquerda" },
  { valor: "b", rotulo: "Justificado" },
  { valor: "c", rotulo: "Direita" },
];

describe("a EscolhaEntrePoucas", () => {
  const m = montagem();
  const radios = () => Array.from(m.div.querySelectorAll<HTMLButtonElement>('[role="radio"]'));

  it("é um grupo de escolha única com nome, e só o escolhido está marcado", async () => {
    await m.desenhar(<EscolhaEntrePoucas rotulo="Alinhamento" opcoes={tres} valor="b" aoMudar={() => {}} />);
    const grupo = m.div.querySelector('[role="radiogroup"]')!;
    expect(grupo.getAttribute("aria-label")).toBe("Alinhamento");
    expect(radios().map((r) => r.getAttribute("aria-checked"))).toEqual(["false", "true", "false"]);
  });

  it("o clique escolhe", async () => {
    const f = vi.fn();
    await m.desenhar(<EscolhaEntrePoucas rotulo="Alinhamento" opcoes={tres} valor="a" aoMudar={f} />);
    await m.clicar(radios()[2]);
    expect(f).toHaveBeenCalledWith("c");
  });

  it("só o escolhido entra no Tab; as setas andam e escolhem, e voltam ao começo no fim", async () => {
    const f = vi.fn();
    await m.desenhar(<EscolhaEntrePoucas rotulo="Alinhamento" opcoes={tres} valor="c" aoMudar={f} />);
    expect(radios().map((r) => r.tabIndex)).toEqual([-1, -1, 0]);
    await m.tecla(radios()[2], "ArrowRight");
    expect(f).toHaveBeenLastCalledWith("a");
    await m.tecla(radios()[2], "ArrowLeft");
    expect(f).toHaveBeenLastCalledWith("b");
    await m.tecla(radios()[2], "Home");
    expect(f).toHaveBeenLastCalledWith("a");
    await m.tecla(radios()[0], "End");
    expect(f).toHaveBeenLastCalledWith("c");
  });

  it("a seta pula a opção sem poder mexer, e a opção sem poder mexer não escolhe", async () => {
    const f = vi.fn();
    const opcoes = [tres[0], { ...tres[1], desabilitada: true }, tres[2]];
    await m.desenhar(<EscolhaEntrePoucas rotulo="Alinhamento" opcoes={opcoes} valor="a" aoMudar={f} />);
    await m.tecla(radios()[0], "ArrowRight");
    expect(f).toHaveBeenLastCalledWith("c");
    await m.clicar(radios()[1]);
    expect(f).toHaveBeenCalledTimes(1);
    expect(radios()[1].disabled).toBe(true);
  });

  it("sem nenhum escolhido, o Tab entra na primeira opção", async () => {
    await m.desenhar(<EscolhaEntrePoucas rotulo="Alinhamento" opcoes={tres} valor={undefined} aoMudar={() => {}} />);
    expect(radios().map((r) => r.tabIndex)).toEqual([0, -1, -1]);
  });

  it("de duas a quatro opções: com cinco ou com uma, é erro de quem monta a tela", async () => {
    const muitas = ["a", "b", "c", "d", "e"].map((v) => ({ valor: v, rotulo: v }));
    const quieto = vi.spyOn(console, "error").mockImplementation(() => {});
    await expect(m.desenhar(<EscolhaEntrePoucas rotulo="x" opcoes={muitas} valor="a" aoMudar={() => {}} />)).rejects.toThrow("de duas a quatro");
    await expect(m.desenhar(<EscolhaEntrePoucas rotulo="x" opcoes={[muitas[0]]} valor="a" aoMudar={() => {}} />)).rejects.toThrow("de duas a quatro");
    quieto.mockRestore();
  });
});

describe("a EscolhaComDescricao", () => {
  const m = montagem();
  const opcoes = [
    { valor: "pdf", rotulo: "PDF", descricao: "Pronto para imprimir." },
    { valor: "word", rotulo: "Word", descricao: "Para editar depois." },
    { valor: "md", rotulo: "Markdown" },
  ];
  const radios = () => Array.from(m.div.querySelectorAll<HTMLButtonElement>('[role="radio"]'));

  it("o nome de cada opção é o título, e a descrição vai como descrição para o leitor de tela", async () => {
    await m.desenhar(<EscolhaComDescricao rotulo="Formato" opcoes={opcoes} valor="pdf" aoMudar={() => {}} />);
    const [pdf, , md] = radios();
    const nome = m.div.querySelector(`[id="${pdf.getAttribute("aria-labelledby")}"]`)!;
    const descricao = m.div.querySelector(`[id="${pdf.getAttribute("aria-describedby")}"]`)!;
    expect(nome.textContent).toBe("PDF");
    expect(descricao.textContent).toBe("Pronto para imprimir.");
    expect(md.getAttribute("aria-describedby")).toBeNull();
    expect(pdf.getAttribute("aria-checked")).toBe("true");
  });

  it("a linha inteira escolhe, e as setas andam", async () => {
    const f = vi.fn();
    await m.desenhar(<EscolhaComDescricao rotulo="Formato" opcoes={opcoes} valor="pdf" aoMudar={f} />);
    await m.clicar(radios()[1]);
    expect(f).toHaveBeenLastCalledWith("word");
    await m.tecla(radios()[0], "ArrowDown");
    expect(f).toHaveBeenLastCalledWith("word");
    await m.tecla(radios()[0], "ArrowUp");
    expect(f).toHaveBeenLastCalledWith("md");
  });

  it("o círculo é só desenho (o leitor de tela ouve o nome e o estado)", async () => {
    await m.desenhar(<EscolhaComDescricao rotulo="Formato" opcoes={opcoes} valor="pdf" aoMudar={() => {}} />);
    expect(m.div.querySelector(".ap-escolha-descrita__circulo")!.getAttribute("aria-hidden")).toBe("true");
  });
});
