// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { CHAVE_DA_ESTRUTURA_RECOLHIDA, CHAVE_DO_INDICE_RECOLHIDO } from "../editor/estrutura-recolhida";
import { alternarEstrutura, alternarModoFoco, definirEstruturaTirada, definirGavetaDaEsquerda, alternarVerElementos, haAlgoAbertoNaFrente, lerExibicao, ligarOEscDoFoco, restaurarExibicao, sairDoModoFoco, zerarExibicao } from "./exibicao";

beforeEach(() => {
  localStorage.clear();
  zerarExibicao();
});
afterEach(() => localStorage.clear());

describe("o que a tela do trabalho mostra", () => {
  it("começa com a Estrutura à mostra, sem Ver elementos e fora do modo foco", () => {
    expect(lerExibicao()).toEqual({ estruturaRecolhida: false, verElementos: false, modoFoco: false, estruturaPorCima: false });
  });

  it("alterna o modo foco e o Ver elementos", () => {
    alternarModoFoco();
    alternarVerElementos();
    expect(lerExibicao()).toMatchObject({ modoFoco: true, verElementos: true });
    sairDoModoFoco();
    expect(lerExibicao().modoFoco).toBe(false);
    alternarModoFoco();
    alternarModoFoco();
    expect(lerExibicao().modoFoco).toBe(false);
  });

  it("esconder a Estrutura fica guardado neste computador; o modo foco, não", () => {
    alternarEstrutura();
    alternarModoFoco();
    expect(localStorage.getItem(CHAVE_DA_ESTRUTURA_RECOLHIDA)).toBe("sim");
    expect(localStorage.length).toBe(1);
    zerarExibicao();
    expect(lerExibicao()).toEqual({ estruturaRecolhida: true, verElementos: false, modoFoco: false, estruturaPorCima: false });
  });

  // R6m-1 (pendência 39c): o índice do Editor de modelo e a Estrutura dividiam a mesma escolha de esconder.
  it("o índice do Editor de modelo e a Estrutura guardam cada um a sua escolha de esconder", () => {
    alternarEstrutura(); // a Estrutura escondida
    expect(localStorage.getItem(CHAVE_DA_ESTRUTURA_RECOLHIDA)).toBe("sim");
    definirGavetaDaEsquerda("indice"); // o Editor de modelo: o índice começa à mostra, como se nunca tivesse sido escondido
    expect(lerExibicao().estruturaRecolhida).toBe(false);
    alternarEstrutura(); // esconde o índice
    expect(lerExibicao().estruturaRecolhida).toBe(true);
    expect(localStorage.getItem(CHAVE_DO_INDICE_RECOLHIDO)).toBe("sim");
    alternarEstrutura(); // mostra o índice de novo
    expect(localStorage.getItem(CHAVE_DO_INDICE_RECOLHIDO)).toBe("nao");
    // De volta ao trabalho, a Estrutura segue escondida (a escolha dela não mudou).
    definirGavetaDaEsquerda("estrutura");
    expect(lerExibicao().estruturaRecolhida).toBe(true);
    expect(localStorage.getItem(CHAVE_DA_ESTRUTURA_RECOLHIDA)).toBe("sim");
  });

  it("a escolha de esconder o índice também fica guardada, à parte da Estrutura", () => {
    definirGavetaDaEsquerda("indice");
    alternarEstrutura();
    zerarExibicao();
    definirGavetaDaEsquerda("indice");
    expect(lerExibicao().estruturaRecolhida).toBe(true);
    definirGavetaDaEsquerda("estrutura");
    expect(lerExibicao().estruturaRecolhida).toBe(false);
  });

  it("o modo foco não mexe na escolha da Estrutura", () => {
    alternarModoFoco();
    expect(lerExibicao().estruturaRecolhida).toBe(false);
    sairDoModoFoco();
    expect(lerExibicao().estruturaRecolhida).toBe(false);
  });

  it("pedir a Estrutura no modo foco tira do foco e a mostra, mesmo se estava escondida", () => {
    alternarEstrutura(); // escondida pela pessoa
    alternarModoFoco();
    alternarEstrutura();
    expect(lerExibicao()).toMatchObject({ modoFoco: false, estruturaRecolhida: false });
    expect(localStorage.getItem(CHAVE_DA_ESTRUTURA_RECOLHIDA)).toBe("nao");
  });

  it("pedir a Estrutura no modo foco, com ela à mostra, só sai do foco", () => {
    alternarModoFoco();
    alternarEstrutura();
    expect(lerExibicao()).toMatchObject({ modoFoco: false, estruturaRecolhida: false });
  });

  it("ao fechar o trabalho, o modo foco e o Ver elementos voltam a desligados, e a Estrutura fica como estava", () => {
    alternarEstrutura();
    alternarModoFoco();
    alternarVerElementos();
    restaurarExibicao();
    expect(lerExibicao()).toEqual({ estruturaRecolhida: true, verElementos: false, modoFoco: false, estruturaPorCima: false });
  });

  it("a foto só muda quando algo muda (a tela não se redesenha à toa)", () => {
    const a = lerExibicao();
    sairDoModoFoco();
    expect(lerExibicao()).toBe(a);
    alternarModoFoco();
    expect(lerExibicao()).not.toBe(a);
  });
});

describe("o Esc do modo foco espera o que está aberto na frente", () => {
  afterEach(() => {
    document.body.innerHTML = "";
  });

  it("sem nada aberto, o Esc é do modo foco", () => {
    document.body.innerHTML = '<main class="folha modo-foco"><div class="texto"></div></main>';
    expect(haAlgoAbertoNaFrente()).toBe(false);
  });

  it.each([
    ['<div role="listbox" aria-label="Citar uma obra"></div>', "o menu do @"],
    ['<div role="dialog" aria-label="Editar citação"></div>', "uma janelinha"],
    ['<div role="menu"></div>', "um menu"],
    ['<div role="alertdialog"></div>', "uma confirmação"],
    ['<div aria-modal="true"></div>', "uma janela"],
    ['<div class="citar-dica" role="status"></div>', "o aviso “Tab: transformar em citação” (R24)"],
    ['<div class="citar-dica citar-dica--aberta"></div>', "a dica da citação aberta (R24)"],
    ['<div class="texto"><p>(Silva<span class="citacao-aberta__fim">)</span></p></div>', "a citação aberta, sem a dica (R24)"],
  ])("com %s aberto (%s), o Esc é dele", (html) => {
    document.body.innerHTML = html;
    expect(haAlgoAbertoNaFrente()).toBe(true);
  });
});

describe("o Esc tira do modo foco mesmo com o cursor no editor", () => {
  const esc = () => new KeyboardEvent("keydown", { key: "Escape", bubbles: true, cancelable: true });
  let desligar: () => void;
  beforeEach(() => {
    // O editor (ProseMirror) marca todo Esc como usado (preventDefault) já no próprio elemento: o foco não pode esperar a fase de borbulhar.
    document.body.innerHTML = '<div class="texto" contenteditable="true"></div>';
    document.querySelector(".texto")!.addEventListener("keydown", (ev) => ev.preventDefault());
    desligar = ligarOEscDoFoco();
  });
  afterEach(() => {
    desligar();
    document.body.innerHTML = "";
  });

  it("sai do foco com o Esc dado no editor", () => {
    alternarModoFoco();
    document.querySelector(".texto")!.dispatchEvent(esc());
    expect(lerExibicao().modoFoco).toBe(false);
  });

  it("não mexe com o modo foco desligado", () => {
    document.querySelector(".texto")!.dispatchEvent(esc());
    expect(lerExibicao().modoFoco).toBe(false);
  });

  it("espera quando há um menu ou janelinha aberto (o Esc é dele)", () => {
    alternarModoFoco();
    document.body.insertAdjacentHTML("beforeend", '<div role="listbox" class="menu-arroba"></div>');
    document.querySelector(".texto")!.dispatchEvent(esc());
    expect(lerExibicao().modoFoco).toBe(true);
    document.querySelector(".menu-arroba")!.remove();
    document.querySelector(".texto")!.dispatchEvent(esc());
    expect(lerExibicao().modoFoco).toBe(false);
  });
});

describe("a Estrutura por cima do texto (R6a)", () => {
  it("com uma coluna à direita na janela estreita, pedir a Estrutura a abre por cima, sem mudar a escolha guardada", () => {
    definirEstruturaTirada(true);
    alternarEstrutura();
    expect(lerExibicao()).toMatchObject({ estruturaPorCima: true, estruturaRecolhida: false });
    expect(localStorage.getItem(CHAVE_DA_ESTRUTURA_RECOLHIDA)).toBeNull();
    alternarEstrutura();
    expect(lerExibicao().estruturaPorCima).toBe(false);
  });

  it("a camada some quando a coluna fecha, e a Estrutura volta a ser a de sempre", () => {
    definirEstruturaTirada(true);
    alternarEstrutura();
    definirEstruturaTirada(false);
    expect(lerExibicao().estruturaPorCima).toBe(false);
    alternarEstrutura();
    expect(lerExibicao().estruturaRecolhida).toBe(true);
  });
});
