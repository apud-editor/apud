// @vitest-environment jsdom
// A dica do mouse de todas as telas (R6n-2): `data-dica` em quem explica e um ouvinte só (`DicasDoApp`).
import { act } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { Botao, BotaoDeIcone } from "./Botao";
import { ATRASO_DA_DICA_MS, DicasDoApp } from "./DicaDoMouse";
import { BotaoDeMenu } from "./Menu";
import { montagem } from "./montar-no-teste";

const dica = () => document.body.querySelector<HTMLElement>(".ap-dica");
const avancar = (ms: number) => act(async () => void vi.advanceTimersByTime(ms));
const sobre = (el: Element, tipo = "mouseover", buttons = 0) => act(async () => void el.dispatchEvent(new MouseEvent(tipo, { bubbles: true, buttons })));
const teclar = (key: string) => act(async () => void document.dispatchEvent(new KeyboardEvent("keydown", { key, bubbles: true, cancelable: true })));
const botao = (m: { div: HTMLElement }, nome: string) => Array.from(m.div.querySelectorAll<HTMLButtonElement>("button")).find((b) => b.textContent?.includes(nome) || b.getAttribute("aria-label") === nome)!;

describe("a dica de todas as telas (data-dica)", () => {
  const m = montagem();
  beforeEach(() => vi.useFakeTimers());
  afterEach(() => vi.useRealTimers());

  it("o botão de ícone leva o nome na dica, e o leitor de tela não ouve o nome duas vezes", async () => {
    await m.desenhar(
      <>
        <BotaoDeIcone nome="Negrito (Ctrl+B)" icone="negrito" />
        <DicasDoApp />
      </>,
    );
    const b = botao(m, "Negrito (Ctrl+B)");
    expect(b.getAttribute("data-dica")).toBe("Negrito (Ctrl+B)");
    expect(b.hasAttribute("title")).toBe(false);
    await sobre(b);
    expect(dica()).toBeNull();
    await avancar(ATRASO_DA_DICA_MS);
    expect(dica()!.textContent).toBe("Negrito (Ctrl+B)");
    expect(dica()!.getAttribute("role")).toBe("tooltip");
    expect(b.hasAttribute("aria-describedby")).toBe(false);
  });

  it("uma dica que diz algo além do nome vira a descrição do botão, só enquanto aparece", async () => {
    await m.desenhar(
      <>
        <Botao data-dica="Refaz a prévia agora, com o texto como está">Atualizar</Botao>
        <DicasDoApp />
      </>,
    );
    const b = botao(m, "Atualizar");
    await sobre(b);
    await avancar(ATRASO_DA_DICA_MS);
    expect(b.getAttribute("aria-describedby")).toBe(dica()!.id);
    await sobre(document.body);
    expect(dica()).toBeNull();
    expect(b.hasAttribute("aria-describedby")).toBe(false);
  });

  it("um botão apagado também mostra a dica: é onde ela diz por que está apagado", async () => {
    await m.desenhar(
      <>
        <Botao disabled data-dica="Escolha uma imagem primeiro">
          Aplicar
        </Botao>
        <DicasDoApp />
      </>,
    );
    await sobre(botao(m, "Aplicar"));
    await avancar(ATRASO_DA_DICA_MS);
    expect(dica()!.textContent).toBe("Escolha uma imagem primeiro");
  });

  it("some ao apertar o botão e só volta depois de o mouse sair dele; com o Esc também some", async () => {
    await m.desenhar(
      <>
        <Botao data-dica="Uma explicação">Ação</Botao>
        <DicasDoApp />
      </>,
    );
    const b = botao(m, "Ação");
    await sobre(b);
    await avancar(ATRASO_DA_DICA_MS);
    await sobre(b, "mousedown");
    expect(dica()).toBeNull();
    // o mouse anda dentro do botão (para o texto dele): a dica não volta
    await sobre(b.querySelector("span")!);
    await avancar(2000);
    expect(dica()).toBeNull();
    await sobre(document.body);
    await sobre(b);
    await avancar(ATRASO_DA_DICA_MS);
    expect(dica()).not.toBeNull();
    await teclar("Escape");
    expect(dica()).toBeNull();
  });

  it("qualquer tecla que escreve ou apaga fecha a dica, e ela só volta quando o mouse sai e entra de novo (R8a, linha 9)", async () => {
    await m.desenhar(
      <>
        <Botao data-dica="Número posto pelo modelo">1</Botao>
        <DicasDoApp />
      </>,
    );
    const b = botao(m, "1");
    for (const tecla of ["a", " ", "Backspace", "Delete", "Enter"]) {
      await sobre(b);
      await avancar(ATRASO_DA_DICA_MS);
      expect(dica(), `antes de ${JSON.stringify(tecla)}`).not.toBeNull();
      await teclar(tecla);
      expect(dica(), `depois de ${JSON.stringify(tecla)}`).toBeNull();
      // o mouse parado (ou andando dentro do mesmo lugar) não a traz de volta
      await sobre(b.querySelector("span")!);
      await avancar(2000);
      expect(dica()).toBeNull();
      await sobre(document.body);
    }
    // sair e entrar de novo: volta
    await sobre(b);
    await avancar(ATRASO_DA_DICA_MS);
    expect(dica()).not.toBeNull();
  });

  it("uma tecla que não escreve (Shift, as setas fora do foco, Alt+R) não fecha a dica", async () => {
    await m.desenhar(
      <>
        <Botao data-dica="Uma explicação">Ação</Botao>
        <DicasDoApp />
      </>,
    );
    await sobre(botao(m, "Ação"));
    await avancar(ATRASO_DA_DICA_MS);
    await teclar("Shift");
    await act(async () => void document.dispatchEvent(new KeyboardEvent("keydown", { key: "r", altKey: true, bubbles: true })));
    expect(dica()).not.toBeNull();
  });

  it("com um botão do mouse apertado (um arrasto) a dica não abre", async () => {
    await m.desenhar(
      <>
        <Botao data-dica="Uma explicação">Ação</Botao>
        <DicasDoApp />
      </>,
    );
    await sobre(botao(m, "Ação"), "mouseover", 1);
    await avancar(2000);
    expect(dica()).toBeNull();
  });

  it("não repete o que já está escrito na tela: a dica igual ao texto, sem estar cortado, não aparece", async () => {
    await m.desenhar(
      <>
        <span data-dica="Trabalho de teste">Trabalho de teste</span>
        <DicasDoApp />
      </>,
    );
    await sobre(m.div.querySelector("span")!);
    await avancar(2000);
    expect(dica()).toBeNull();
  });

  it("com o foco andando pelo teclado (Tab) aparece já, sem atraso; com o foco de um clique ou do Enter, não", async () => {
    await m.desenhar(
      <>
        <Botao data-dica="Uma explicação">Ação</Botao>
        <Botao data-dica="Outra explicação">Outra</Botao>
        <DicasDoApp />
      </>,
    );
    await teclar("Enter");
    await act(async () => botao(m, "Ação").focus());
    expect(dica()).toBeNull();
    await act(async () => botao(m, "Ação").blur());
    await teclar("Tab");
    await act(async () => botao(m, "Outra").focus());
    expect(dica()!.textContent).toBe("Outra explicação");
    await act(async () => botao(m, "Outra").blur());
    expect(dica()).toBeNull();
  });

  it("um menu aberto: a dica do que está fora dele não abre; a de uma linha de dentro vai para o lado, e o menu continua aberto", async () => {
    await m.desenhar(
      <>
        <Botao data-dica="Uma explicação">Fora</Botao>
        <BotaoDeMenu
          texto="Tabela"
          nome="Tabela"
          itens={[
            { tipo: "item", id: "a", rotulo: "Juntar células", desativado: true, dica: "Selecione duas células", aoEscolher() {} },
            { tipo: "item", id: "b", rotulo: "Outra", aoEscolher() {} },
          ]}
        />
        <DicasDoApp />
      </>,
    );
    await m.clicar(botao(m, "Tabela"));
    expect(document.body.querySelector(".ap-menu")).not.toBeNull();
    await sobre(botao(m, "Fora"));
    await avancar(2000);
    expect(dica()).toBeNull();
    await sobre(document.body);
    const linha = document.body.querySelector<HTMLElement>(".ap-menu__linha")!;
    expect(linha.getAttribute("data-dica")).toBe("Selecione duas células");
    await sobre(linha);
    await avancar(ATRASO_DA_DICA_MS);
    expect(dica()!.textContent).toBe("Selecione duas células");
    expect(document.body.querySelector(".ap-menu")).not.toBeNull();
    // ao lado, não por cima: o cartão não é filho do menu e a dica não recebe o foco nem fecha o menu
    expect(document.body.querySelector(".ap-menu")!.contains(dica())).toBe(false);
    expect(dica()!.hasAttribute("data-lado")).toBe(false);
  });

  it("quem abriu a dica sai da tela: ela some sozinha", async () => {
    await m.desenhar(
      <>
        <Botao data-dica="Uma explicação">Ação</Botao>
        <DicasDoApp />
      </>,
    );
    await sobre(botao(m, "Ação"));
    await avancar(ATRASO_DA_DICA_MS);
    expect(dica()).not.toBeNull();
    await m.desenhar(<DicasDoApp />);
    await avancar(500);
    expect(dica()).toBeNull();
  });

  it("na tira da direita, a dica abre à esquerda do ícone, na altura dele, a 8 px (R19a)", async () => {
    await m.desenhar(
      <>
        <div data-dica-a-esquerda="">
          <BotaoDeIcone nome="Prévia (Alt+P)" icone="previa" />
        </div>
        <DicasDoApp />
      </>,
    );
    const b = botao(m, "Prévia (Alt+P)");
    const medida = vi.spyOn(HTMLElement.prototype, "getBoundingClientRect").mockImplementation(function (this: HTMLElement) {
      return (this === b ? { left: 960, top: 100, right: 992, bottom: 132, width: 32, height: 32 } : { left: 0, top: 0, right: 100, bottom: 30, width: 100, height: 30 }) as DOMRect;
    });
    await sobre(b);
    await avancar(ATRASO_DA_DICA_MS);
    expect(dica()!.style.left).toBe("852px"); // 960 - 8 - 100
    expect(dica()!.style.top).toBe("101px"); // o meio do ícone (116) menos meia dica (15)
    medida.mockRestore();
  });
});
