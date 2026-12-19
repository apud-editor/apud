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

  it("só o ícone: o botão não escreve o nome, mas o nome fica no leitor de tela e na dica do mouse", async () => {
    const f = vi.fn();
    const comIcone = [
      { valor: "sistema", rotulo: "Sistema", icone: "tema-do-sistema" as const },
      { valor: "claro", rotulo: "Claro", icone: "tema-claro" as const },
      { valor: "escuro", rotulo: "Escuro", icone: "tema-escuro" as const },
    ];
    await m.desenhar(<EscolhaEntrePoucas soIcone rotulo="Tema" opcoes={comIcone} valor="claro" aoMudar={f} />);
    expect(radios().map((r) => r.textContent)).toEqual(["", "", ""]);
    expect(radios().map((r) => r.getAttribute("aria-label"))).toEqual(["Sistema", "Claro", "Escuro"]);
    expect(radios().map((r) => r.getAttribute("data-dica"))).toEqual(["Sistema", "Claro", "Escuro"]);
    expect(radios().map((r) => r.querySelector("svg")?.getAttribute("data-icone"))).toEqual(["tema-do-sistema", "tema-claro", "tema-escuro"]);
    expect(radios().map((r) => r.getAttribute("aria-checked"))).toEqual(["false", "true", "false"]);
    await m.clicar(radios()[2]);
    expect(f).toHaveBeenCalledWith("escuro");
  });

  it("sem pedir só o ícone, nada muda: o nome continua escrito, sem aria-label nem dica", async () => {
    await m.desenhar(<EscolhaEntrePoucas rotulo="Alinhar" opcoes={[{ valor: "a", rotulo: "Esquerda", icone: "alinhar-esquerda" }, { valor: "b", rotulo: "Direita", icone: "alinhar-direita" }]} valor="a" aoMudar={() => {}} />);
    expect(radios().map((r) => r.textContent)).toEqual(["Esquerda", "Direita"]);
    expect(radios().every((r) => !r.hasAttribute("aria-label") && !r.hasAttribute("data-dica") && !r.hasAttribute("data-so-icone"))).toBe(true);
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
  it("as ações da linha (R6g) ficam fora do botão da opção: apertá-las não escolhe, e as setas nelas não andam na escolha", async () => {
    const f = vi.fn();
    const acao = vi.fn();
    const comAcao = [{ valor: "pdf", rotulo: "PDF" }, { valor: "pdfa", rotulo: "PDF/A", acoes: <button type="button" onClick={acao}>Ajuda</button> }];
    await m.desenhar(<EscolhaComDescricao rotulo="Formato" opcoes={comAcao} valor="pdf" aoMudar={f} />);
    const ajuda = Array.from(m.div.querySelectorAll("button")).find((b) => b.textContent === "Ajuda")!;
    expect(ajuda.closest('[role="radio"]')).toBeNull();
    await m.clicar(ajuda);
    expect(acao).toHaveBeenCalledTimes(1);
    expect(f).not.toHaveBeenCalled();
    await m.tecla(ajuda, "ArrowDown");
    expect(f).not.toHaveBeenCalled();
    // só a linha que tem ação reserva espaço para ela
    const linhas = Array.from(m.div.querySelectorAll(".ap-escolha-descrita__linha"));
    expect(linhas.map((l) => l.hasAttribute("data-acoes"))).toEqual([false, true]);
  });
  it("o que fica junto do nome (o “?”) também fica fora do botão que escolhe, e não escolhe ao ser apertado", async () => {
    const f = vi.fn();
    const acao = vi.fn();
    await m.desenhar(<EscolhaComDescricao rotulo="Formato" opcoes={[{ valor: "pdf", rotulo: "PDF" }, { valor: "pdfa", rotulo: "PDF/A", junto: <button type="button" onClick={acao}>Ajuda</button> }]} valor="pdf" aoMudar={f} />);
    const ajuda = Array.from(m.div.querySelectorAll("button")).find((b) => b.textContent === "Ajuda")!;
    expect(ajuda.closest('[role="radio"]')).toBeNull();
    expect(ajuda.closest(".ap-escolha-descrita__junto")).toBeTruthy();
    await m.clicar(ajuda);
    expect(acao).toHaveBeenCalledTimes(1);
    expect(f).not.toHaveBeenCalled();
  });
});
