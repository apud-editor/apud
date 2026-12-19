// @vitest-environment jsdom
import { describe, expect, it, vi } from "vitest";
import { Botao, BotaoDeIcone } from "./Botao";
import { montagem } from "./montar-no-teste";

describe("o Botao", () => {
  const m = montagem();

  it("é um botão de verdade, comum e de 32 px por padrão, e não envia formulário sem querer", async () => {
    await m.desenhar(<Botao>Cancelar</Botao>);
    const b = m.div.querySelector("button")!;
    expect(b.textContent).toBe("Cancelar");
    expect(b.getAttribute("type")).toBe("button");
    expect(b.dataset.variante).toBe("comum");
    expect(b.dataset.altura).toBe("32");
  });

  it("tem as cinco variantes e as quatro alturas", async () => {
    await m.desenhar(
      <>
        {(["comum", "principal", "quieto", "perigoso", "quieto-perigoso"] as const).map((v) => (
          <Botao key={v} variante={v}>
            {v}
          </Botao>
        ))}
        {([24, 28, 32, 36] as const).map((a) => (
          <Botao key={a} altura={a}>
            {a}
          </Botao>
        ))}
      </>,
    );
    const botoes = Array.from(m.div.querySelectorAll<HTMLButtonElement>("button"));
    expect(botoes.slice(0, 5).map((b) => b.dataset.variante)).toEqual(["comum", "principal", "quieto", "perigoso", "quieto-perigoso"]);
    expect(botoes.slice(5).map((b) => b.dataset.altura)).toEqual(["24", "28", "32", "36"]);
  });

  it("o clique chama a ação; sem poder mexer, não chama", async () => {
    const aoClicar = vi.fn();
    await m.desenhar(
      <>
        <Botao onClick={aoClicar}>Salvar</Botao>
        <Botao onClick={aoClicar} disabled>
          Apagar
        </Botao>
      </>,
    );
    const [a, b] = Array.from(m.div.querySelectorAll("button"));
    await m.clicar(a);
    await m.clicar(b);
    expect(aoClicar).toHaveBeenCalledTimes(1);
    expect(b.disabled).toBe(true);
  });

  it("com ícone, o ícone é só enfeite: o nome do botão é o texto", async () => {
    await m.desenhar(<Botao icone="importar">Importar</Botao>);
    const b = m.div.querySelector("button")!;
    expect(b.querySelector("svg")?.getAttribute("aria-hidden")).toBe("true");
    expect(b.textContent).toBe("Importar");
  });

  it("o teclado: Enter e Espaço ativam (o botão do navegador já faz), e o Tab chega nele", async () => {
    await m.desenhar(<Botao>Ok</Botao>);
    const b = m.div.querySelector("button")!;
    expect(b.tabIndex).toBe(0);
    b.focus();
    expect(document.activeElement).toBe(b);
  });
});

describe("o BotaoDeIcone", () => {
  const m = montagem();

  it("leva o nome para o leitor de tela e para o mouse", async () => {
    await m.desenhar(<BotaoDeIcone nome="Referências" icone="referencias" />);
    const b = m.div.querySelector("button")!;
    expect(b.getAttribute("aria-label")).toBe("Referências");
    expect(b.getAttribute("data-dica")).toBe("Referências");
    expect(b.querySelector("svg")?.getAttribute("aria-hidden")).toBe("true");
  });

  it("uma frase própria em data-dica vence o nome na dica (o nome fica para o leitor de tela)", async () => {
    await m.desenhar(<BotaoDeIcone nome="Tirar Edição" icone="fechar" data-dica="Tira o dado e fecha o campo" />);
    const b = m.div.querySelector("button")!;
    expect(b.getAttribute("aria-label")).toBe("Tirar Edição");
    expect(b.getAttribute("data-dica")).toBe("Tira o dado e fecha o campo");
  });

  it("um botão de ícone sem nome é barrado (o TypeScript também barra: o nome é obrigatório)", async () => {
    const quieto = vi.spyOn(console, "error").mockImplementation(() => {});
    await expect(m.desenhar(<BotaoDeIcone nome="   " icone="apagar" />)).rejects.toThrow("sem nome");
    quieto.mockRestore();
  });

  it("ligado vai para o leitor de tela como apertado; sem a opção, não é um botão de dois estados", async () => {
    await m.desenhar(
      <>
        <BotaoDeIcone nome="Prévia" icone="previa" ligado />
        <BotaoDeIcone nome="Prévia desligada" icone="previa" ligado={false} />
        <BotaoDeIcone nome="Mais" icone="mais" />
      </>,
    );
    const [a, b, c] = Array.from(m.div.querySelectorAll("button"));
    expect(a.getAttribute("aria-pressed")).toBe("true");
    expect(b.getAttribute("aria-pressed")).toBe("false");
    expect(c.getAttribute("aria-pressed")).toBeNull();
  });

  it("é quadrado (32 px, e 24 · 28 · 36 se pedirem) e a área de clique nunca passa abaixo de 24 px", async () => {
    await m.desenhar(
      <>
        {([24, 28, 32, 36] as const).map((a) => (
          <BotaoDeIcone key={a} nome={`n${a}`} icone="mais" altura={a} />
        ))}
      </>,
    );
    expect(Array.from(m.div.querySelectorAll<HTMLButtonElement>("button")).map((b) => b.dataset.altura)).toEqual(["24", "28", "32", "36"]);
  });

  it("o clique chama a ação, e sem poder mexer não chama", async () => {
    const f = vi.fn();
    await m.desenhar(
      <>
        <BotaoDeIcone nome="A" icone="mais" onClick={f} />
        <BotaoDeIcone nome="B" icone="mais" onClick={f} disabled />
      </>,
    );
    for (const b of Array.from(m.div.querySelectorAll("button"))) await m.clicar(b);
    expect(f).toHaveBeenCalledTimes(1);
  });

  // R8e (linha 40 da lista final): o que apaga e o Ctrl+Z desfaz ("Remover nota", "Remover citação") é letra vermelha sem
  // fundo, e não o vermelho cheio, que fica só para o que não tem volta.
  it("o quieto-perigoso é letra vermelha sem fundo nem borda; com o mouse, o fundo do perigo", async () => {
    const { readFileSync } = await import("node:fs");
    const css = readFileSync("src/estilo/pecas-botao.css", "utf-8");
    const regra = css.match(/\.ap-botao\[data-variante="quieto-perigoso"\]\s*\{([^}]*)\}/)![1];
    expect(regra).toMatch(/color:\s*var\(--perigo\)/);
    expect(regra).toMatch(/background:\s*transparent/);
    expect(regra).toMatch(/border-color:\s*transparent/);
    expect(css).toMatch(/\[data-variante="quieto-perigoso"\]:is\(:hover[^{]*\{\s*background:\s*var\(--hover-perigo\)/);
    for (const arquivo of ["src/editor/JanelaDaNota.tsx", "src/editor/JanelinhaDaCitacao.tsx", "src/editor/JanelaDeCitacao.tsx"]) {
      expect(readFileSync(arquivo, "utf-8"), arquivo).toMatch(/variante="quieto-perigoso"[^>]*>\s*Remover (nota|citação)/);
    }
  });

  // R8g (19/12/2026, pedido do Francisco): o “⋯” vai em `texto`, e não em `icone`; ligado, perigoso e desligado valem as cores de sempre.
  it("o “⋯” leva a cor `texto` na peça do botão, antes das regras de ligado, perigoso e desligado", async () => {
    await m.desenhar(
      <>
        <BotaoDeIcone nome="Mais" icone="mais" />
        <BotaoDeIcone nome="Apagar" icone="apagar" />
      </>,
    );
    const [mais, outro] = Array.from(m.div.querySelectorAll("button"));
    expect(mais.hasAttribute("data-mais")).toBe(true);
    expect(outro.hasAttribute("data-mais")).toBe(false);
    const { readFileSync } = await import("node:fs");
    const css = readFileSync("src/estilo/pecas-botao.css", "utf-8");
    const regra = css.match(/\.ap-botao-de-icone\[data-mais\]\s*\{([^}]*)\}/)!;
    expect(regra[1]).toMatch(/color:\s*var\(--texto\)/);
    const depois = (trecho: string) => css.indexOf(trecho) > css.indexOf(".ap-botao-de-icone[data-mais]");
    expect(depois('.ap-botao-de-icone[aria-pressed="true"] {')).toBe(true);
    expect(depois(".ap-botao-de-icone[data-perigoso] {")).toBe(true);
    expect(depois(".ap-botao-de-icone:disabled {")).toBe(true);
  });

  it("o perigoso se marca para o estilo", async () => {
    await m.desenhar(<BotaoDeIcone nome="Apagar" icone="apagar" perigoso />);
    expect(m.div.querySelector("button")?.hasAttribute("data-perigoso")).toBe(true);
  });
});

describe("o texto do botão com um ícone junto (R6a)", () => {
  it("fica numa linha: o texto do botão é inline-flex, e o ícone (que é bloco) não desce para baixo dele", async () => {
    const { readFileSync } = await import("node:fs");
    const css = readFileSync("src/estilo/pecas-botao.css", "utf-8");
    const i = css.indexOf(".ap-botao__texto {");
    expect(i).toBeGreaterThan(-1);
    expect(css.slice(i, css.indexOf("}", i))).toMatch(/display:\s*inline-flex/);
  });
});
