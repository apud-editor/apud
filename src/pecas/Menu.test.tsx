// @vitest-environment jsdom
import { useState } from "react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { act } from "react";
import { CampoComLista } from "./Campo";
import { BotaoDeMenu, Menu, filtrarItens, type ItemDoMenu } from "./Menu";
import { montagem } from "./montar-no-teste";
import { noPonto } from "./posicao";

const itens = (aoEscolher = () => {}): ItemDoMenu[] => [
  { tipo: "grupo", id: "g1", rotulo: "No texto" },
  { tipo: "item", id: "lista", rotulo: "Lista", icone: "lista", aoEscolher },
  { tipo: "item", id: "tabela", rotulo: "Tabela", icone: "tabela", atalho: "Alt+T", aoEscolher },
  { tipo: "item", id: "desativado", rotulo: "Figura", icone: "figura", desativado: true, aoEscolher },
  { tipo: "separador", id: "s1" },
  { tipo: "grupo", id: "g2", rotulo: "Partes do trabalho" },
  { tipo: "item", id: "sumario", rotulo: "Sumário", icone: "sumario", irAte: true, aoEscolher },
  { tipo: "item", id: "apagar", rotulo: "Apagar", icone: "apagar", perigoso: true, aoEscolher },
];

const linhas = () => Array.from(document.body.querySelectorAll<HTMLElement>("[data-linha]"));
const menu = () => document.body.querySelector<HTMLElement>(".ap-menu");
const foco = () => document.activeElement as HTMLElement | null;

/** Põe medidas no jsdom (que não desenha): o menu mede 200 × 300; o resto vem do `ancora`. */
function medidas(ancora: { left: number; top: number; width: number; height: number }, peca = { width: 200, height: 300 }) {
  return vi.spyOn(HTMLElement.prototype, "getBoundingClientRect").mockImplementation(function (this: HTMLElement) {
    const m = this.classList.contains("ap-menu") ? { left: 0, top: 0, ...peca } : ancora;
    return { ...m, x: m.left, y: m.top, right: m.left + m.width, bottom: m.top + m.height, toJSON: () => ({}) } as DOMRect;
  });
}

describe("o Menu", () => {
  const m = montagem();
  afterEach(() => vi.restoreAllMocks());

  async function abrir(props: Partial<React.ComponentProps<typeof BotaoDeMenu>> = {}) {
    await m.desenhar(<BotaoDeMenu texto="Inserir" nome="Inserir" itens={itens()} {...props} />);
    const botao = m.div.querySelector<HTMLButtonElement>("button")!;
    await m.clicar(botao);
    return botao;
  }

  it("abre ao clicar, com o nome para o leitor de tela, e o botão fica aceso e anuncia que abriu", async () => {
    const botao = await abrir();
    expect(menu()).not.toBeNull();
    expect(document.body.querySelector('[role="menu"]')?.getAttribute("aria-label")).toBe("Inserir");
    expect(botao.getAttribute("aria-haspopup")).toBe("menu");
    expect(botao.getAttribute("aria-expanded")).toBe("true");
    expect(botao.hasAttribute("data-aceso")).toBe(true);
  });

  it("o foco entra na primeira linha que pode ser escolhida; cada linha é um botão de verdade (Enter e Espaço escolhem)", async () => {
    await abrir();
    expect(foco()).toBe(linhas()[0]);
    for (const l of linhas()) expect(l.tagName).toBe("BUTTON");
    expect(linhas()[0].getAttribute("role")).toBe("menuitem");
  });

  it("o que é só da busca aparece quando se escreve, e sempre depois do resto (R15d)", () => {
    const lista: ItemDoMenu[] = [
      { tipo: "grupo", id: "t", rotulo: "Trechos" },
      { tipo: "item", id: "trecho", rotulo: "Praça cheia", soNaBusca: true, aoEscolher: () => {} },
      { tipo: "grupo", id: "o", rotulo: "Obras" },
      { tipo: "item", id: "obra", rotulo: "O relatório da praça", aoEscolher: () => {} },
    ];
    const ids = (busca: string) => filtrarItens(lista, busca).map((i) => i.id);
    expect(ids("")).toEqual(["o", "obra"]);
    expect(ids("praça")).toEqual(["o", "obra", "t", "trecho"]);
    expect(ids("cheia")).toEqual(["t", "trecho"]);
  });

  it("as setas andam entre as linhas, pulam a desativada e dão a volta; Home e End vão às pontas", async () => {
    await abrir();
    const nomes = () => foco()?.textContent;
    await m.tecla(foco()!, "ArrowDown");
    expect(nomes()).toContain("Tabela");
    await m.tecla(foco()!, "ArrowDown"); // pulou "Figura" (desativada)
    expect(nomes()).toContain("Sumário");
    await m.tecla(foco()!, "End");
    expect(nomes()).toContain("Apagar");
    await m.tecla(foco()!, "ArrowDown"); // volta ao começo
    expect(nomes()).toContain("Lista");
    await m.tecla(foco()!, "ArrowUp"); // e do começo vai ao fim
    expect(nomes()).toContain("Apagar");
    await m.tecla(foco()!, "Home");
    expect(nomes()).toContain("Lista");
  });

  it("escolher uma linha fecha o menu, devolve o foco ao botão e faz a ação", async () => {
    const aoEscolher = vi.fn();
    const botao = await abrir({ itens: itens(aoEscolher) });
    await m.clicar(linhas()[1]);
    expect(aoEscolher).toHaveBeenCalledTimes(1);
    expect(menu()).toBeNull();
    expect(foco()).toBe(botao);
  });

  it("a linha desativada não escolhe, e a perigosa leva a marca de perigo", async () => {
    const aoEscolher = vi.fn();
    await abrir({ itens: itens(aoEscolher) });
    const desativada = linhas().find((l) => l.textContent?.includes("Figura"))!;
    expect(desativada.getAttribute("aria-disabled")).toBe("true");
    await m.clicar(desativada);
    expect(aoEscolher).not.toHaveBeenCalled();
    expect(menu()).not.toBeNull();
    expect(linhas().find((l) => l.textContent?.includes("Apagar"))!.hasAttribute("data-perigoso")).toBe(true);
  });

  it("o atalho fica à direita, e o 'ir até' no lugar dele", async () => {
    await abrir();
    expect(document.body.querySelector(".ap-menu__atalho")?.textContent).toBe("Alt+T");
    expect(document.body.querySelector(".ap-menu__ir-ate")?.textContent).toBe("ir até");
  });

  it("o menu aberto fica numa área com nome (R8a, linha 19)", async () => {
    await abrir();
    const cartao = menu()!;
    expect(cartao.getAttribute("role")).toBe("region");
    expect(cartao.getAttribute("aria-label")).toBeTruthy();
  });

  it("os nomes de grupo e a linha fina aparecem", async () => {
    await abrir();
    expect(Array.from(document.body.querySelectorAll(".ap-menu__grupo")).map((e) => e.textContent)).toEqual(["No texto", "Partes do trabalho"]);
    expect(document.body.querySelectorAll('[role="separator"]').length).toBe(1);
  });

  it("a linha marcada leva o ✓ e o aria-checked", async () => {
    await abrir({
      itens: [
        { tipo: "item", id: "a", rotulo: "Tabela", marcado: true, aoEscolher() {} },
        { tipo: "item", id: "b", rotulo: "Quadro", marcado: false, aoEscolher() {} },
      ],
    });
    const [a, b] = linhas();
    expect(a.getAttribute("role")).toBe("menuitemradio");
    expect(a.getAttribute("aria-checked")).toBe("true");
    expect(a.querySelector(".ap-menu__marca")).not.toBeNull();
    expect(b.getAttribute("aria-checked")).toBe("false");
    expect(b.querySelector(".ap-menu__marca")).toBeNull();
  });

  it("Esc fecha só o menu, devolve o foco ao botão e não passa para a peça de trás", async () => {
    const atras = vi.fn();
    document.addEventListener("keydown", atras);
    const botao = await abrir();
    await m.tecla(foco()!, "Escape");
    expect(menu()).toBeNull();
    expect(foco()).toBe(botao);
    expect(atras).not.toHaveBeenCalled(); // o Esc parou no menu: quem está atrás (o documento) não o vê
    document.removeEventListener("keydown", atras);
  });

  it("o Esc com o foco fora do menu (no corpo da página) também o fecha", async () => {
    await abrir();
    (document.activeElement as HTMLElement).blur();
    await act(async () => {
      document.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true, cancelable: true }));
    });
    expect(menu()).toBeNull();
  });

  it("clicar fora fecha; clicar no botão de onde abriu o fecha (alterna), sem reabrir", async () => {
    const botao = await abrir();
    await act(async () => {
      document.body.dispatchEvent(new MouseEvent("mousedown", { bubbles: true }));
    });
    expect(menu()).toBeNull();
    await m.clicar(botao);
    expect(menu()).not.toBeNull();
    await act(async () => {
      botao.dispatchEvent(new MouseEvent("mousedown", { bubbles: true })); // o mousedown no botão não conta como "fora"
    });
    expect(menu()).not.toBeNull();
    await m.clicar(botao);
    expect(menu()).toBeNull();
  });

  it("o botão abre com a seta para baixo", async () => {
    await m.desenhar(<BotaoDeMenu texto="Inserir" nome="Inserir" itens={itens()} />);
    await m.tecla(m.div.querySelector("button")!, "ArrowDown");
    expect(menu()).not.toBeNull();
  });

  it("Tab sai do menu e o fecha", async () => {
    await abrir();
    await m.tecla(foco()!, "Tab");
    expect(menu()).toBeNull();
  });

  describe("a busca", () => {
    const busca = { rotulo: "Buscar o que inserir" };

    it("o foco entra na busca; ↓ vai à primeira linha e ↑ na primeira volta à busca", async () => {
      await abrir({ busca });
      const campo = document.body.querySelector<HTMLInputElement>("input")!;
      expect(foco()).toBe(campo);
      await m.tecla(campo, "ArrowDown");
      expect(foco()).toBe(linhas()[0]);
      await m.tecla(foco()!, "ArrowUp");
      expect(foco()).toBe(campo);
    });

    it("filtra sem ligar para acento nem maiúscula e tira os grupos que ficam vazios", () => {
      const f = filtrarItens(itens(), "SUMARIO");
      expect(f.map((i) => i.id)).toEqual(["g2", "sumario"]);
      expect(filtrarItens(itens(), "tabe").map((i) => i.id)).toEqual(["g1", "tabela"]);
      expect(filtrarItens(itens(), "")).toHaveLength(itens().length);
      expect(filtrarItens(itens(), "zzz")).toEqual([]);
    });

    it("W32: o item que começa pelo digitado vem antes do que só o contém, também de outro grupo", () => {
      const lista: ItemDoMenu[] = [
        { tipo: "grupo", id: "g1", rotulo: "Abertura" },
        { tipo: "item", id: "resumo", rotulo: "Resumo…", textoDeBusca: "Resumo… resumo abstract", aoEscolher() {} },
        { tipo: "item", id: "assumir", rotulo: "Assumir", aoEscolher() {} },
        { tipo: "item", id: "sumario", rotulo: "Sumário", aoEscolher() {} },
        { tipo: "grupo", id: "g2", rotulo: "Outros" },
        { tipo: "item", id: "consumo", rotulo: "Consumo", aoEscolher() {} },
        { tipo: "item", id: "suma", rotulo: "Uma suma", aoEscolher() {} },
      ];
      expect(filtrarItens(lista, "sum").map((i) => i.id)).toEqual(["g1", "sumario", "resumo", "assumir", "g2", "suma", "consumo"]);
      // Um grupo só com o que contém fica depois do grupo que tem o que começa pelo digitado.
      const outra: ItemDoMenu[] = [
        { tipo: "grupo", id: "g1", rotulo: "Texto" },
        { tipo: "item", id: "resumo", rotulo: "Resumo…", aoEscolher() {} },
        { tipo: "separador", id: "s" },
        { tipo: "item", id: "sumario", rotulo: "Sumário", aoEscolher() {} },
      ];
      expect(filtrarItens(outra, "sum").map((i) => i.id)).toEqual(["sumario", "g1", "resumo"]);
    });

    it("a linha fina só aparece entre dois grupos que sobraram", () => {
      const f = filtrarItens([...itens().slice(0, 3), { tipo: "separador", id: "x" }, { tipo: "item", id: "y", rotulo: "Tabelinha", aoEscolher() {} }], "tabel");
      expect(f.map((i) => i.id)).toEqual(["g1", "tabela", "x", "y"]);
    });

    it("a linha do pé (R15c) fica à vista com qualquer busca, depois da lista, e as setas chegam nela", async () => {
      const aoEscolher = vi.fn();
      await abrir({ busca, itens: [...itens(), { tipo: "item", id: "nova", rotulo: "Nova obra", noPe: true, aoEscolher }] });
      expect(document.body.querySelector(".ap-menu__fixas")?.textContent).toBe("Nova obra");
      const campo = document.body.querySelector<HTMLInputElement>("input")!;
      await act(async () => {
        const set = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value")!.set!;
        set.call(campo, "sumário");
        campo.dispatchEvent(new Event("input", { bubbles: true }));
      });
      expect(linhas().map((l) => l.textContent)).toEqual(["Sumárioir até", "Nova obra"]);
      await m.tecla(campo, "ArrowDown");
      await m.tecla(foco()!, "ArrowDown");
      expect(foco()?.textContent).toBe("Nova obra");
      await m.clicar(foco()!);
      expect(aoEscolher).toHaveBeenCalledTimes(1);
      expect(menu()).toBeNull();
    });

    it("Enter na busca escolhe a primeira linha que sobrou; sem nada, mostra que não achou", async () => {
      const aoEscolher = vi.fn();
      await abrir({ busca, itens: itens(aoEscolher) });
      const campo = document.body.querySelector<HTMLInputElement>("input")!;
      // o React controla o valor: escreve pelo jeito do próprio navegador
      await act(async () => {
        const set = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value")!.set!;
        set.call(campo, "sumário");
        campo.dispatchEvent(new Event("input", { bubbles: true }));
      });
      expect(linhas().map((l) => l.textContent)).toEqual(["Sumárioir até"]);
      await m.tecla(campo, "Enter");
      expect(aoEscolher).toHaveBeenCalledTimes(1);
      expect(menu()).toBeNull();
    });
  });

  describe("o alcance no alto do menu de um campo da barra (R6k-4; o alto de “Todos os iguais · Só este” saiu na R6n-1)", () => {
    const noPalco = (props: Partial<React.ComponentProps<typeof Menu>>) => m.desenhar(<Menu rotulo="Tamanho" itens={itens()} ancora={{ current: null }} aoFechar={() => {}} emPalco {...props} />);
    it("com as opções: a escolha entre poucas, e escolher chama aoMudar", async () => {
      const aoMudar = vi.fn();
      await noPalco({
        alcance: { opcoes: [{ valor: "este", rotulo: "Só este" }, { valor: "iguais", rotulo: "Iguais" }, { valor: "todos", rotulo: "Trabalho todo" }], valor: "todos", aoMudar },
        frase: "Muda o trabalho todo.",
      });
      const radios = Array.from(document.body.querySelectorAll<HTMLElement>('[data-alcance] [role="radio"]'));
      expect(radios.map((r) => r.textContent)).toEqual(["Só este", "Iguais", "Trabalho todo"]);
      expect(radios[2].getAttribute("aria-checked")).toBe("true");
      await m.clicar(radios[0]);
      expect(aoMudar).toHaveBeenCalledWith("este");
    });
    it("só o título (a letra, que só vale para o trabalho todo): o alto diz o que vale, sem escolha", async () => {
      await noPalco({ alcance: { titulo: "Trabalho todo" } });
      expect(document.body.querySelectorAll('[data-alcance] [role="radio"]')).toHaveLength(0);
      expect(document.body.querySelector(".ap-menu__escopo--so")?.textContent).toBe("Trabalho todo");
    });
  });

  describe("a posição", () => {
    it("abre embaixo do botão, alinhada pela esquerda dele", async () => {
      medidas({ left: 100, top: 40, width: 80, height: 32 });
      await abrir();
      const caixa = menu()!;
      expect(caixa.style.left).toBe("100px");
      expect(caixa.style.top).toBe("76px"); // embaixo do botão, com a folga de 4 px
      expect(caixa.dataset.lado).toBe("baixo");
    });

    it("perto da borda direita da janela, alinha pela borda direita do botão", async () => {
      medidas({ left: window.innerWidth - 90, top: 40, width: 80, height: 32 });
      await abrir();
      expect(menu()!.dataset.alinhamento).toBe("direita");
      expect(menu()!.style.left).toBe(`${window.innerWidth - 10 - 200}px`);
    });

    it("perto do pé da janela, abre para cima", async () => {
      medidas({ left: 100, top: window.innerHeight - 60, width: 80, height: 32 });
      await abrir();
      expect(menu()!.dataset.lado).toBe("cima");
      expect(menu()!.style.top).toBe(`${window.innerHeight - 60 - 4 - 300}px`);
    });

    it("um menu mais alto que a janela fica com a altura máxima do lado maior, e a lista rola por dentro", async () => {
      medidas({ left: 100, top: 200, width: 80, height: 32 }, { width: 200, height: 2000 });
      await abrir();
      expect(menu()!.style.maxHeight).toBe(`${window.innerHeight - 8 - 236}px`);
    });

    it("a altura máxima pedida (420 px no Inserir) limita a lista, e nunca passa do que a janela dá (R8c)", async () => {
      medidas({ left: 100, top: 200, width: 80, height: 32 }, { width: 200, height: 2000 });
      await abrir({ alturaMaxima: 420 });
      expect(menu()!.style.maxHeight).toBe("420px");
    });

    it("rolar a lista de dentro do menu não o recoloca (a lista voltava ao topo); rolar a tela, sim (R8c)", async () => {
      medidas({ left: 100, top: 200, width: 80, height: 32 }, { width: 200, height: 2000 });
      await abrir({ alturaMaxima: 420 });
      const caixa = menu()!;
      caixa.style.maxHeight = "123px"; // um valor de marca: recolocar o troca por 420 px
      const lista = caixa.querySelector(".ap-menu__lista")!;
      lista.dispatchEvent(new Event("scroll"));
      expect(caixa.style.maxHeight).toBe("123px");
      document.dispatchEvent(new Event("scroll"));
      expect(caixa.style.maxHeight).toBe("420px");
    });

    it("a altura máxima pedida maior que o espaço da janela não vale: vale o espaço (R8c)", async () => {
      medidas({ left: 100, top: 200, width: 80, height: 32 }, { width: 200, height: 2000 });
      await abrir({ alturaMaxima: 100000 });
      expect(menu()!.style.maxHeight).toBe(`${window.innerHeight - 8 - 236}px`);
    });

    it("a largura pedida vale (272 px no Inserir), mas nunca passa da janela", async () => {
      medidas({ left: 100, top: 40, width: 80, height: 32 });
      await abrir({ largura: 272 });
      expect(menu()!.style.width).toBe("272px");
    });
  });

  describe("uma peça leve por vez", () => {
    it("abrir um segundo menu fecha o primeiro", async () => {
      await m.desenhar(
        <>
          <BotaoDeMenu texto="Inserir" nome="Inserir" itens={itens()} />
          <BotaoDeMenu texto="Tabela" nome="Tabela" itens={[{ tipo: "item", id: "x", rotulo: "Quadro", aoEscolher() {} }]} />
        </>,
      );
      const [a, b] = Array.from(m.div.querySelectorAll<HTMLButtonElement>("button"));
      await m.clicar(a);
      expect(document.body.querySelectorAll(".ap-menu").length).toBe(1);
      expect(a.getAttribute("aria-expanded")).toBe("true");
      await m.clicar(b);
      expect(document.body.querySelectorAll(".ap-menu").length).toBe(1);
      expect(a.getAttribute("aria-expanded")).toBe("false");
      expect(b.getAttribute("aria-expanded")).toBe("true");
    });
  });

  it("o botão só com ícone tem nome para o leitor de tela", async () => {
    await m.desenhar(<BotaoDeMenu nome="Mais opções" itens={itens()} />);
    const b = m.div.querySelector("button")!;
    expect(b.getAttribute("aria-label")).toBe("Mais opções");
  });

  it("o menu parado no palco (galeria) não rouba o foco nem registra Esc", async () => {
    await m.desenhar(<Menu rotulo="Parado" itens={itens()} ancora={{ left: 0, top: 0, right: 10, bottom: 10 }} aoFechar={() => {}} emPalco />);
    expect(m.div.querySelector(".ap-menu")).not.toBeNull(); // no lugar, não no body
    expect(foco()).toBe(document.body);
  });
});

describe("o Menu como a lista do campo com lista", () => {
  const m = montagem();

  function Exemplo({ aoEsc }: { aoEsc?: (ev: KeyboardEvent) => void }) {
    const [aberta, setAberta] = useState(false);
    const [valor, setValor] = useState("1,5");
    return (
      <CampoComLista
        rotulo="Entrelinha"
        value={valor}
        onChange={setValor}
        aberta={aberta}
        aoAlternar={(a) => {
          setAberta(a);
          if (aoEsc) document.addEventListener("keydown", aoEsc);
        }}
        lista={(id, ancora) => (
          <Menu
            papel="lista"
            id={id}
            rotulo="Entrelinha"
            ancora={ancora}
            aoFechar={() => setAberta(false)}
            itens={["1", "1,5", "2"].map((v) => ({ tipo: "item", id: v, rotulo: v, marcado: v === valor, aoEscolher: () => setValor(v) }))}
          />
        )}
      />
    );
  }
  const campo = () => m.div.querySelector<HTMLInputElement>('input[role="combobox"]')!;

  it("o traço e o título de grupo não entram na contagem da lista: o traço sai da árvore de leitura (R8a, linha 22)", async () => {
    function ComTraco() {
      return (
        <CampoComLista
          rotulo="Obra"
          value=""
          onChange={() => {}}
          aberta
          aoAlternar={() => {}}
          lista={(id, ancora) => (
            <Menu
              papel="lista"
              id={id}
              rotulo="Obra"
              ancora={ancora}
              aoFechar={() => {}}
              itens={[
                { tipo: "item", id: "a", rotulo: "Silva", aoEscolher() {} },
                { tipo: "separador", id: "s" },
                { tipo: "item", id: "n", rotulo: "Nova obra", aoEscolher() {} },
              ]}
            />
          )}
        />
      );
    }
    await m.desenhar(<ComTraco />);
    const lista = document.body.querySelector('[role="listbox"]')!;
    expect(lista.querySelector('[role="separator"]')).toBeNull();
    const traco = lista.querySelector<HTMLElement>(".ap-menu__separador")!;
    expect(traco.getAttribute("aria-hidden")).toBe("true");
    expect(Array.from(lista.children).filter((c) => !c.hasAttribute("aria-hidden")).every((c) => c.getAttribute("role") === "option")).toBe(true);
  });

  it("a seta para baixo abre; o foco fica no campo; outra seta entra na lista; Esc fecha e volta ao campo", async () => {
    await m.desenhar(<Exemplo />);
    await m.tecla(campo(), "ArrowDown");
    expect(menu()).not.toBeNull();
    expect(foco()).toBe(campo()); // o foco não saiu do campo
    expect(campo().getAttribute("aria-controls")).toBe(document.body.querySelector('[role="listbox"]')!.id);
    expect(linhas().map((l) => l.getAttribute("role"))).toEqual(["option", "option", "option"]);
    expect(linhas()[1].getAttribute("aria-selected")).toBe("true");
    await m.tecla(campo(), "ArrowDown");
    expect(foco()).toBe(linhas()[0]);
    await m.tecla(foco()!, "ArrowUp"); // na primeira linha, a seta para cima volta ao campo
    expect(foco()).toBe(campo());
    await m.tecla(campo(), "ArrowDown");
    await m.tecla(foco()!, "Escape");
    expect(menu()).toBeNull();
    expect(foco()).toBe(campo());
  });

  it("Esc no campo fecha só a lista e não passa para a peça de trás", async () => {
    const atras = vi.fn();
    await m.desenhar(<Exemplo />);
    await m.tecla(campo(), "ArrowDown");
    document.addEventListener("keydown", atras);
    await m.tecla(campo(), "Escape");
    document.removeEventListener("keydown", atras);
    expect(menu()).toBeNull();
    expect(atras).not.toHaveBeenCalled(); // o Esc parou no campo
  });

  it("escolher uma linha põe o valor no campo, fecha a lista e o foco volta ao campo", async () => {
    await m.desenhar(<Exemplo />);
    await m.tecla(campo(), "ArrowDown");
    await m.clicar(linhas()[2]);
    expect(campo().value).toBe("2");
    expect(menu()).toBeNull();
    expect(foco()).toBe(campo());
  });

  it("clicar no próprio campo não fecha a lista", async () => {
    await m.desenhar(<Exemplo />);
    await m.tecla(campo(), "ArrowDown");
    await act(async () => {
      campo().dispatchEvent(new MouseEvent("mousedown", { bubbles: true }));
    });
    expect(menu()).not.toBeNull();
  });
});

describe("o Menu com linhas de duas linhas, marca, busca por outro texto e rodapé (R6i)", () => {
  const m = montagem();
  const obras = (): ItemDoMenu[] => [
    { tipo: "item", id: "a", forte: "Silva", rotulo: "(2019)", detalhe: "A escrita científica", textoDeBusca: "Silva 2019 A escrita científica", marca: "biblioteca", marcaDica: "Está na biblioteca", aoEscolher: () => {} },
    { tipo: "item", id: "b", forte: "Pavan", rotulo: "(2025)", detalhe: "Quando o texto muda", textoDeBusca: "Pavan 2025 Quando o texto muda", aoEscolher: () => {} },
  ];

  it("a linha mostra o nome em negrito, o detalhe embaixo e a marca à direita com a dica", async () => {
    await m.desenhar(<Menu rotulo="Obras" itens={obras()} ancora={{ left: 10, top: 10, right: 20, bottom: 20 }} aoFechar={() => {}} emPalco />);
    const primeira = document.body.querySelector<HTMLElement>("[data-linha]")!;
    expect(primeira.querySelector(".ap-menu__forte")?.textContent).toBe("Silva");
    expect(primeira.querySelector(".ap-menu__detalhe")?.textContent).toBe("A escrita científica");
    expect(primeira.querySelector(".ap-menu__marca-da-linha")?.getAttribute("data-dica")).toBe("Está na biblioteca");
  });

  it("a busca procura no textoDeBusca da linha, e não só no nome", () => {
    expect(filtrarItens(obras(), "científica").map((i) => i.id)).toEqual(["a"]);
    expect(filtrarItens(obras(), "pavan 2025").map((i) => i.id)).toEqual(["b"]);
    expect(filtrarItens(obras(), "").length).toBe(2);
  });

  it("o rodapé fica embaixo da lista, fora das linhas", async () => {
    await m.desenhar(<Menu rotulo="Obras" itens={obras()} ancora={{ left: 10, top: 10, right: 20, bottom: 20 }} aoFechar={() => {}} rodape={<span id="r">Teclas</span>} emPalco />);
    const rodape = document.body.querySelector(".ap-menu__rodape");
    expect(rodape?.textContent).toBe("Teclas");
    expect(rodape?.closest("[data-linha]")).toBeNull();
  });

  // R9b, W14: a lista do "@" (e a da "/" e do "#") abre no cursor, um âncora sem largura. Ela pedia a largura do âncora
  // (zero), e a largura pedida (452) se perdia: a lista crescia com o título mais comprido, e, sem caber à direita do
  // cursor, ia para a borda esquerda da janela, mudando de lugar a cada letra digitada.
  it("a lista que abre no cursor tem a largura pedida, e não a do cursor", async () => {
    medidas({ left: 0, top: 0, width: 0, height: 0 }, { width: 452, height: 200 });
    await m.desenhar(<Menu papel="lista" id="l" rotulo="Citar uma obra" ancora={noPonto(300, 300)} aoFechar={() => {}} largura={452} escolhaNoTexto itens={itens()} />);
    expect(menu()?.style.width).toBe("452px");
    expect(menu()?.style.left).toBe("300px");
  });
});

// R15g: as opções do menu "Etiquetas".
describe("o Menu que fica aberto, com ações na linha e “Criar”", () => {
  const m = montagem();
  const linha = (texto: string) => linhas().find((l) => l.textContent === texto)!;
  async function abrir(itens: ItemDoMenu[], criar?: (t: string) => ItemDoMenu | null) {
    await m.desenhar(<BotaoDeMenu texto="Etiquetas" nome="Etiquetas" itens={itens} {...(criar ? { busca: { rotulo: "Buscar ou criar", criar } } : {})} />);
    await m.clicar(m.div.querySelector("button")!);
  }

  it("a linha que mantém aberto não fecha o menu; a “só algumas” diz isso ao leitor de tela", async () => {
    const aoEscolher = vi.fn();
    await abrir([{ tipo: "item", id: "a", rotulo: "método", marcado: "mixed", manterAberto: true, aoEscolher }]);
    expect(linha("método").getAttribute("aria-checked")).toBe("mixed");
    await m.clicar(linha("método"));
    expect(aoEscolher).toHaveBeenCalled();
    expect(menu()).not.toBeNull();
  });

  it("F2 troca a linha por um campo (Esc desiste, sem fechar o menu) e Delete apaga", async () => {
    const renomear = vi.fn();
    const apagar = vi.fn();
    await abrir([{ tipo: "item", id: "a", rotulo: "método", marcado: false, manterAberto: true, renomear, apagar, aoEscolher: () => {} }]);
    await m.tecla(linha("método"), "F2");
    await m.tecla(document.querySelector(".ap-menu__renomear input")!, "Escape");
    expect(renomear).not.toHaveBeenCalled();
    expect(menu()).not.toBeNull();
    await m.tecla(linha("método"), "Delete");
    expect(apagar).toHaveBeenCalled();
  });

  it("a linha “Criar” aparece conforme o que se escreveu, depois das achadas", async () => {
    const criar = (t: string): ItemDoMenu | null => (t.trim() ? { tipo: "item", id: "criar", rotulo: `Criar “${t}”`, aoEscolher: () => {} } : null);
    await abrir([{ tipo: "item", id: "a", rotulo: "método", aoEscolher: () => {} }], criar);
    expect(linhas()).toHaveLength(1);
    const busca = menu()!.querySelector("input")!;
    await act(async () => {
      Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value")!.set!.call(busca, "mét");
      busca.dispatchEvent(new Event("input", { bubbles: true }));
    });
    expect(linhas().map((l) => l.textContent)).toEqual(["método", "Criar “mét”"]);
  });
});
