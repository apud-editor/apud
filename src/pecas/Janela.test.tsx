// @vitest-environment jsdom
import { readFileSync } from "node:fs";
import { useState } from "react";
import { act } from "react";
import { describe, expect, it, vi } from "vitest";
import { Botao } from "./Botao";
import { BotaoDeMenu } from "./Menu";
import { ConfirmacaoDePerda, Janela } from "./Janela";
import { Janelinha } from "./Janelinha";
import { noPonto } from "./posicao";
import { montagem } from "./montar-no-teste";

const foco = () => document.activeElement as HTMLElement | null;
const janela = () => document.body.querySelector<HTMLElement>(".ap-janela");
const tab = (shift = false) =>
  act(async () => {
    (document.activeElement ?? document.body).dispatchEvent(new KeyboardEvent("keydown", { key: "Tab", shiftKey: shift, bubbles: true, cancelable: true }));
  });

function Exemplo({ aoFechar = () => {} }: { aoFechar?: () => void }) {
  const [aberta, setAberta] = useState(false);
  return (
    <>
      <Botao onClick={() => setAberta(true)}>Juntar…</Botao>
      <Botao>Outro botão atrás</Botao>
      {aberta ? (
        <Janela
          titulo="Juntar obras"
          largura={680}
          aoFechar={() => {
            aoFechar();
            setAberta(false);
          }}
          frase="Os 3 trabalhos passam a usar esta obra. Não dá para desfazer."
          acoes={
            <>
              <Botao altura={36}>Cancelar</Botao>
              <Botao altura={36} variante="principal">
                Juntar
              </Botao>
            </>
          }
        >
          <input aria-label="Campo do miolo" />
          <BotaoDeMenu texto="Campo" nome="Campo" itens={[{ tipo: "item", id: "a", rotulo: "Autor", aoEscolher() {} }]} />
        </Janela>
      ) : null}
    </>
  );
}

describe("a Janela", () => {
  const m = montagem();
  const abrir = async () => {
    await m.desenhar(<Exemplo />);
    const gatilho = m.div.querySelector<HTMLButtonElement>("button")!;
    gatilho.focus();
    await m.clicar(gatilho);
    return gatilho;
  };

  it("é um diálogo modal com título, faixa do título com o ✕, miolo e pé com a frase e os botões", async () => {
    await abrir();
    const j = janela()!;
    expect(j.getAttribute("role")).toBe("dialog");
    expect(j.getAttribute("aria-modal")).toBe("true");
    expect(j.getAttribute("aria-labelledby")).toBe(j.querySelector("h2")!.id);
    expect(j.querySelector(".ap-janela__topo button")?.getAttribute("aria-label")).toBe("Fechar");
    expect(j.querySelector(".ap-janela__miolo")).not.toBeNull();
    expect(j.querySelector(".ap-janela__frase")?.textContent).toContain("Não dá para desfazer");
    expect(Array.from(j.querySelectorAll(".ap-janela__pe button")).map((b) => b.textContent)).toEqual(["Cancelar", "Juntar"]);
    expect(j.style.width).toBe("680px");
    // o véu está atrás dela, cobrindo a tela
    expect(document.body.querySelector(".ap-janela-veu")?.contains(j)).toBe(true);
  });

  it("o foco entra no primeiro controle do miolo", async () => {
    await abrir();
    expect(foco()?.getAttribute("aria-label")).toBe("Campo do miolo");
  });

  it("clicar fora (no véu) não fecha", async () => {
    const aoFechar = vi.fn();
    await m.desenhar(<Exemplo aoFechar={aoFechar} />);
    await m.clicar(m.div.querySelector("button")!);
    const veu = document.body.querySelector(".ap-janela-veu")!;
    await act(async () => {
      veu.dispatchEvent(new MouseEvent("mousedown", { bubbles: true, cancelable: true }));
      (veu as HTMLElement).click();
    });
    expect(aoFechar).not.toHaveBeenCalled();
    expect(janela()).not.toBeNull();
  });

  it("o foco fica preso: Tab na última parada volta à primeira, Shift+Tab na primeira vai à última", async () => {
    await abrir();
    const paradas = Array.from(janela()!.querySelectorAll<HTMLElement>("button, input")).filter((e) => !e.closest(".ap-menu"));
    // a ordem do Tab: ✕, campo, botão do menu, Cancelar, Juntar
    const ultima = paradas[paradas.length - 1];
    ultima.focus();
    await tab();
    expect(foco()).toBe(paradas[0]);
    await tab(true);
    expect(foco()).toBe(ultima);
  });

  it("com o foco no corpo da página (depois de clicar num texto), o Tab traz o foco de volta para dentro", async () => {
    await abrir();
    (document.activeElement as HTMLElement).blur();
    expect(foco()).toBe(document.body);
    await tab();
    expect(janela()!.contains(foco())).toBe(true);
  });

  it("o Esc fecha e o foco volta para onde estava", async () => {
    const aoFechar = vi.fn();
    await m.desenhar(<Exemplo aoFechar={aoFechar} />);
    const gatilho = m.div.querySelector<HTMLButtonElement>("button")!;
    gatilho.focus();
    await m.clicar(gatilho);
    await m.tecla(foco()!, "Escape");
    expect(aoFechar).toHaveBeenCalledTimes(1);
    expect(janela()).toBeNull();
    expect(foco()).toBe(gatilho);
  });

  it("sem fechar (uma espera que não se interrompe, R6h): sem o ✕, e o Esc não faz nada", async () => {
    const aoFechar = vi.fn();
    await m.desenhar(
      <Janela titulo="Trocando a pasta" aoFechar={aoFechar} semFechar>
        <p>Levando…</p>
      </Janela>,
    );
    const j = document.querySelector<HTMLElement>('[role="dialog"]')!;
    expect(j.querySelector(".ap-janela__fechar")).toBeNull();
    await m.tecla(j, "Escape");
    document.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true }));
    expect(aoFechar).not.toHaveBeenCalled();
  });

  it("o ✕ fecha", async () => {
    await abrir();
    await m.clicar(janela()!.querySelector(".ap-janela__topo button")!);
    expect(janela()).toBeNull();
  });

  it("com um menu aberto dentro da janela, o Esc fecha só o menu; o seguinte fecha a janela", async () => {
    await abrir();
    const botaoDoMenu = Array.from(janela()!.querySelectorAll<HTMLButtonElement>("button")).find((b) => b.textContent === "Campo")!;
    botaoDoMenu.focus();
    await m.clicar(botaoDoMenu);
    expect(document.body.querySelector(".ap-menu")).not.toBeNull();
    await m.tecla(foco()!, "Escape");
    expect(document.body.querySelector(".ap-menu")).toBeNull();
    expect(janela()).not.toBeNull();
    expect(foco()).toBe(botaoDoMenu);
    await m.tecla(foco()!, "Escape");
    expect(janela()).toBeNull();
  });

  it("o Tab dentro do menu de uma janela fecha o menu e não é roubado pelo foco preso", async () => {
    await abrir();
    const botaoDoMenu = Array.from(janela()!.querySelectorAll<HTMLButtonElement>("button")).find((b) => b.textContent === "Campo")!;
    botaoDoMenu.focus();
    await m.clicar(botaoDoMenu);
    const linha = document.body.querySelector<HTMLElement>("[data-linha]")!;
    expect(foco()).toBe(linha);
    await tab();
    expect(document.body.querySelector(".ap-menu")).toBeNull();
    expect(janela()).not.toBeNull();
  });

  it("só o miolo rola (CSS): o miolo tem overflow-y auto, e a faixa do título e o pé ficam parados", () => {
    const css = readFileSync("src/estilo/pecas-janela.css", "utf-8").replace(/\/\*[\s\S]*?\*\//g, "");
    const regra = (sel: string) => new RegExp(`${sel.replace(/[.]/g, "\\.")}\\s*\\{([^}]*)\\}`).exec(css)?.[1] ?? "";
    expect(regra(".ap-janela__miolo")).toMatch(/overflow-y:\s*auto/);
    expect(regra(".ap-janela__miolo")).toMatch(/overflow-x:\s*hidden/);
    expect(regra(".ap-janela__topo")).toMatch(/flex:\s*none/);
    expect(regra(".ap-janela__pe")).toMatch(/flex:\s*none/);
    // a janela nunca passa da tela: o miolo maior que ela rola por dentro
    expect(regra(".ap-janela")).toMatch(/max-height:\s*100%/);
  });
});

describe("a confirmação de perda", () => {
  const m = montagem();

  it("a confirmação diz a consequência no miolo, na largura toda, e o leitor de tela a lê ao abrir (R19a)", async () => {
    await m.desenhar(<ConfirmacaoDePerda titulo="Apagar a pasta?" frase="Nenhum trabalho é apagado." rotuloDoPerigo="Apagar" aoConfirmar={() => {}} aoCancelar={() => {}} />);
    const j = janela()!;
    const frase = j.querySelector(".ap-janela__miolo .ap-janela__consequencia")!;
    expect(frase.textContent).toBe("Nenhum trabalho é apagado.");
    expect(j.querySelector(".ap-janela__pe")!.textContent).toBe("CancelarApagar");
    expect(j.getAttribute("aria-describedby")).toBe(frase.id);
  });

  it("o foco começa em 'Cancelar', e só o botão perigoso age", async () => {
    const aoConfirmar = vi.fn();
    const aoCancelar = vi.fn();
    await m.desenhar(<ConfirmacaoDePerda titulo="Juntar estas obras?" frase="Os 3 trabalhos passam a usar esta obra. Não dá para desfazer." rotuloDoPerigo="Juntar" aoConfirmar={aoConfirmar} aoCancelar={aoCancelar} />);
    expect(foco()?.textContent).toBe("Cancelar");
    const perigoso = document.body.querySelector<HTMLElement>('.ap-botao[data-variante="perigoso"]')!;
    expect(perigoso.textContent).toBe("Juntar");
    // o Enter no foco inicial é o clique em "Cancelar": nada é confirmado
    await m.clicar(foco()!);
    expect(aoCancelar).toHaveBeenCalledTimes(1);
    expect(aoConfirmar).not.toHaveBeenCalled();
    await m.clicar(perigoso);
    expect(aoConfirmar).toHaveBeenCalledTimes(1);
  });

  it("o Esc cancela, e o ✕ também; só um botão da janela é perigoso", async () => {
    const aoConfirmar = vi.fn();
    const aoCancelar = vi.fn();
    await m.desenhar(<ConfirmacaoDePerda titulo="Apagar?" frase="Não dá para desfazer." rotuloDoPerigo="Apagar" aoConfirmar={aoConfirmar} aoCancelar={aoCancelar} />);
    expect(document.body.querySelectorAll('.ap-botao[data-variante="perigoso"]').length).toBe(1);
    await m.tecla(foco()!, "Escape");
    expect(aoCancelar).toHaveBeenCalledTimes(1);
    await m.clicar(document.body.querySelector(".ap-janela__topo button")!);
    expect(aoCancelar).toHaveBeenCalledTimes(2);
    expect(aoConfirmar).not.toHaveBeenCalled();
  });
});

describe("o primeiro foco e a rolagem da Janela (R8a, linhas 12 e 15)", () => {
  const m = montagem();

  it("com um grupo de escolha no alto, o primeiro foco é o item marcado (e não um botão que o Tab não visita)", async () => {
    await m.desenhar(
      <Janela titulo="Preferências" aoFechar={() => {}}>
        <div role="radiogroup" aria-label="Tema">
          <button role="radio" aria-checked="false" tabIndex={-1}>
            Sistema
          </button>
          <button role="radio" aria-checked="true" tabIndex={0}>
            Claro
          </button>
          <button role="radio" aria-checked="false" tabIndex={-1}>
            Escuro
          </button>
        </div>
      </Janela>,
    );
    expect(foco()?.textContent).toBe("Claro");
  });

  it("um botão com tabindex -1 (qualquer um, fora de um grupo) também não recebe o primeiro foco", async () => {
    await m.desenhar(
      <Janela titulo="Janela" aoFechar={() => {}}>
        <button tabIndex={-1}>Fora do Tab</button>
        <button>No Tab</button>
      </Janela>,
    );
    expect(foco()?.textContent).toBe("No Tab");
  });

  it("o Tab da última parada volta à primeira, sem passar por quem o Tab não visita", async () => {
    await m.desenhar(
      <Janela titulo="Janela" aoFechar={() => {}} acoes={<Botao altura={36}>OK</Botao>}>
        <button tabIndex={-1}>Fora do Tab</button>
        <button>No Tab</button>
      </Janela>,
    );
    foco()!.focus();
    (document.body.querySelector(".ap-janela__pe button") as HTMLElement).focus();
    await tab();
    expect(document.activeElement).toBe(document.body.querySelector(".ap-janela__fechar button"));
  });

  it("o miolo que rola recebe o foco do Tab (as setas o rolam); o que cabe inteiro não ganha parada a mais", async () => {
    const medidas = (alto: number) => {
      Object.defineProperty(HTMLElement.prototype, "scrollHeight", { configurable: true, get: () => alto });
      Object.defineProperty(HTMLElement.prototype, "clientHeight", { configurable: true, get: () => 200 });
    };
    try {
      medidas(200);
      await m.desenhar(
        <Janela titulo="Cabe" aoFechar={() => {}}>
          <p>Pouco texto</p>
        </Janela>,
      );
      await act(async () => void (await new Promise((r) => setTimeout(r, 50))));
      expect(document.body.querySelector(".ap-janela__miolo")?.hasAttribute("tabindex")).toBe(false);
      await m.desenhar(<div />);
      medidas(900);
      await m.desenhar(
        <Janela titulo="Rola" aoFechar={() => {}}>
          <p>Muito texto</p>
        </Janela>,
      );
      await act(async () => void (await new Promise((r) => setTimeout(r, 50))));
      const miolo = document.body.querySelector<HTMLElement>(".ap-janela__miolo")!;
      expect(miolo.tabIndex).toBe(0);
      expect(miolo.getAttribute("role")).toBe("region");
      expect(miolo.getAttribute("aria-labelledby")).toBe(document.body.querySelector(".ap-janela__titulo")?.id);
    } finally {
      delete (HTMLElement.prototype as unknown as Record<string, unknown>).scrollHeight;
      delete (HTMLElement.prototype as unknown as Record<string, unknown>).clientHeight;
    }
  });
});

// R9a (W7): abrir uma janela fecha a peça leve aberta no texto (a janelinha da citação, da nota, da tabela), que ficava por
// cima dela. A janela aberta de dentro da própria janelinha (a confirmação de um "Remover…") não a fecha.
describe("a janela e as peças leves (W7)", () => {
  const m = montagem();
  const ancora = { x: 10, y: 10, acima: 4 };
  function Tela({ janelaDentro = false }: { janelaDentro?: boolean }) {
    const [leve, setLeve] = useState(true);
    const [aberta, setAberta] = useState(false);
    const janela = aberta ? (
      <Janela titulo="Exportar" aoFechar={() => setAberta(false)}>
        <p>miolo</p>
      </Janela>
    ) : null;
    return (
      <>
        <Botao onClick={() => setAberta(true)}>Abrir a janela</Botao>
        {leve ? (
          <Janelinha nome="Citação" ancora={noPonto(ancora.x, ancora.y)} aoFechar={() => setLeve(false)}>
            <Botao onClick={() => setAberta(true)}>De dentro</Botao>
            {janelaDentro ? janela : null}
          </Janelinha>
        ) : null}
        {janelaDentro ? null : janela}
      </>
    );
  }
  const botao = (t: string) => Array.from(document.querySelectorAll("button")).find((b) => b.textContent === t)!;

  it("a janela que abre fecha a janelinha aberta", async () => {
    await m.desenhar(<Tela />);
    expect(document.querySelector(".ap-janelinha")).not.toBeNull();
    // Como o Alt+X: a janela abre sem clique fora.
    await act(async () => void botao("De dentro").click());
    expect(janela()).not.toBeNull();
    expect(document.querySelector(".ap-janelinha")).toBeNull();
  });

  it("a janela de dentro da janelinha não a fecha", async () => {
    await m.desenhar(<Tela janelaDentro />);
    await act(async () => void botao("De dentro").click());
    expect(janela()).not.toBeNull();
    expect(document.querySelector(".ap-janelinha")).not.toBeNull();
  });
});
