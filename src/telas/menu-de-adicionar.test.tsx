// @vitest-environment jsdom
// O "+ Adicionar" da Abertura na peça `Menu` (R6m-1): a lista das peças, a segunda lista ao lado (os idiomas do Resumo e as
// listas de ilustrações), "já na abertura" que leva até o resumo, e "Outro idioma…" na janelinha.

import { act, Fragment, StrictMode } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { IDIOMA_OUTRO, type RotulosDoResumo } from "../documento/modelo";
import MenuDeAdicionar from "./MenuDeAdicionar";
import type { opcoesDeAdicionar } from "./abertura";

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

type Opcoes = ReturnType<typeof opcoesDeAdicionar>;

const OPCOES = [
  { tipo: "dedicatoria", rotulo: "Dedicatória", guardado: true, naoPedido: false, dica: "uma frase" },
  { tipo: "epigrafe", rotulo: "Epígrafe", guardado: false, naoPedido: true },
  {
    tipo: "resumo",
    rotulo: "Resumo",
    guardado: false,
    naoPedido: false,
    idiomas: [
      { idioma: "pt-BR", rotulo: "Resumo (Português)", naAbertura: true, indice: 3, guardado: false },
      { idioma: "en", rotulo: "Resumo (Inglês)", naAbertura: false, guardado: true },
      { idioma: "es", rotulo: "Resumo (Espanhol)", naAbertura: false, guardado: false },
      { idioma: IDIOMA_OUTRO, rotulo: "Outro idioma…", naAbertura: false, guardado: false, pedeRotulos: true },
    ],
  },
  {
    tipo: "listaDeIlustracoes",
    rotulo: "Lista de ilustrações",
    guardado: false,
    naoPedido: false,
    listas: [
      { rotulo: "Todas as ilustrações", naAbertura: false },
      { rotulo: "Lista de gráficos", especie: "grafico", naAbertura: true, indice: 5 },
    ],
  },
] as unknown as Opcoes;

describe("o + Adicionar da Abertura", () => {
  let raiz: Root;
  let div: HTMLDivElement;
  let aberto: boolean;
  let escolhas: unknown[][];
  let foiA: number[];
  let norma = "ABNT";

  /** Na prévia do navegador (`npm run dev`) o React roda cada efeito duas vezes (StrictMode): R8h, linha 79. */
  let estrito = false;
  const desenhar = async (problema: (r: RotulosDoResumo) => string | null = () => null) => {
    const Embrulho = estrito ? StrictMode : Fragment;
    await act(async () =>
      raiz.render(
        <Embrulho>
        <MenuDeAdicionar
          aberto={aberto}
          aoAlternar={(a) => (aberto = a)}
          opcoes={OPCOES}
          nomeDaNorma={norma}
          aoEscolher={(...args) => escolhas.push(args)}
          aoIrA={(i) => foiA.push(i)}
          problemaDoOutro={problema}
        />
        </Embrulho>,
      ),
    );
  };
  const abrir = async () => {
    await desenhar();
    await act(async () => document.querySelector<HTMLButtonElement>(".ab-adicionar")!.click());
    await desenhar();
    await act(async () => {
      await new Promise((r) => setTimeout(r, 5));
    });
  };
  const linha = (texto: string) => Array.from(document.querySelectorAll<HTMLElement>("[data-linha]")).find((l) => l.textContent?.includes(texto))!;
  const clicar = (el: HTMLElement) => act(async () => el.click());

  beforeEach(() => {
    estrito = false;
    norma = "ABNT";
    aberto = false;
    escolhas = [];
    foiA = [];
    div = document.createElement("div");
    document.body.appendChild(div);
    raiz = createRoot(div);
  });
  afterEach(() => {
    act(() => raiz.unmount());
    div.remove();
    document.body.innerHTML = "";
  });

  it("abre a lista das peças com as notas de cada uma, sem a segunda lista", async () => {
    await desenhar();
    expect(document.querySelector(".ab-listas")).toBeNull();
    await abrir();
    expect(document.querySelector(".ab-listas__a")).not.toBeNull();
    expect(document.querySelector(".ab-listas__b")).toBeNull();
    expect(linha("Dedicatória").textContent).toContain("texto guardado");
    expect(linha("Epígrafe").textContent).not.toContain("não pede");
    expect(titulosDeGrupo()).toEqual(["A ABNT não pede"]);
    expect(document.querySelector(".ab-adicionar")!.getAttribute("aria-expanded")).toBe("true");
  });

  it("escrever filtra a lista, como na “/” (R8c, linha 30): a busca recebe o cursor ao abrir", async () => {
    await abrir();
    const busca = document.querySelector<HTMLInputElement>(".ab-listas__a input")!;
    expect(busca).not.toBeNull();
    expect(document.activeElement).toBe(busca);
    const escrever = async (texto: string) =>
      act(async () => {
        const set = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value")!.set!;
        set.call(busca, texto);
        busca.dispatchEvent(new Event("input", { bubbles: true }));
      });
    await escrever("epig");
    expect(Array.from(document.querySelectorAll(".ab-listas__a [data-linha]")).map((l) => l.textContent)).toEqual([expect.stringContaining("Epígrafe")]);
    await escrever("zzz");
    expect(document.querySelector(".ab-listas__a")!.textContent).toContain("Nada encontrado");
    // Enter na busca escolhe a primeira que sobrou
    await escrever("dedic");
    await act(async () => {
      busca.dispatchEvent(new KeyboardEvent("keydown", { key: "Enter", bubbles: true }));
    });
    expect(escolhas).toEqual([["dedicatoria"]]);
  });

  it("no navegador de desenvolvimento (efeitos em dobro) a busca também recebe o cursor ao abrir (R8h, linha 79)", async () => {
    estrito = true;
    await abrir();
    expect(document.activeElement).toBe(document.querySelector(".ab-listas__a input"));
  });

  const titulosDeGrupo = () => Array.from(document.querySelectorAll(".ab-listas__a .ap-menu__grupo")).map((g) => g.textContent);
  const nomesDasLinhas = () => Array.from(document.querySelectorAll(".ab-listas__a [data-linha]")).map((l) => l.querySelector(".ap-menu__rotulo")?.textContent);

  it("“A ABNT não pede” é o título de um grupo embaixo, e não impede de adicionar (R11c)", async () => {
    await abrir();
    expect(titulosDeGrupo()).toEqual(["A ABNT não pede"]);
    expect(linha("Epígrafe").querySelector(".ap-etiqueta")).toBeNull();
    // em cima o que o modelo pede, embaixo o que não pede, cada parte na ordem da lista
    expect(nomesDasLinhas()).toEqual(["Dedicatória", "Resumo", "Lista de ilustrações", "Epígrafe"]);
    await clicar(linha("Epígrafe"));
    expect(escolhas).toEqual([["epigrafe"]]);
  });

  it("na APA o título diz “A APA não pede”", async () => {
    norma = "APA";
    await abrir();
    expect(titulosDeGrupo()).toEqual(["A APA não pede"]);
  });

  it("com um modelo de nome comprido nenhuma linha traz o nome dele, e o título diz “O modelo não pede” uma vez só (R11c)", async () => {
    norma = "[APA] Revista Psicologia Política";
    await abrir();
    expect(titulosDeGrupo()).toEqual(["O modelo não pede"]);
    expect(document.querySelector(".ab-listas__a")!.textContent).not.toContain("Revista");
    expect(document.querySelector(".ab-listas__a")!.textContent).not.toContain("não pede.");
  });

  it("sem nada fora do modelo não há título de grupo", async () => {
    const todas = OPCOES.map((o) => ({ ...o, naoPedido: false }));
    await desenhar();
    await act(async () =>
      raiz.render(<MenuDeAdicionar aberto={true} aoAlternar={() => {}} opcoes={todas as unknown as Opcoes} nomeDaNorma="ABNT" aoEscolher={() => {}} aoIrA={() => {}} problemaDoOutro={() => null} />),
    );
    await act(async () => {
      await new Promise((r) => setTimeout(r, 5));
    });
    expect(titulosDeGrupo()).toEqual([]);
  });

  it("a busca por “epig” acha a linha do grupo de baixo com o título dele, e o Enter a adiciona", async () => {
    await abrir();
    const busca = document.querySelector<HTMLInputElement>(".ab-listas__a input")!;
    await act(async () => {
      Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value")!.set!.call(busca, "epig");
      busca.dispatchEvent(new Event("input", { bubbles: true }));
    });
    expect(titulosDeGrupo()).toEqual(["A ABNT não pede"]);
    expect(nomesDasLinhas()).toEqual(["Epígrafe"]);
    await act(async () => {
      busca.dispatchEvent(new KeyboardEvent("keydown", { key: "Enter", bubbles: true }));
    });
    expect(escolhas).toEqual([["epigrafe"]]);
  });

  it("“texto guardado” continua na linha", async () => {
    await abrir();
    expect(linha("Dedicatória").querySelector(".ap-etiqueta")?.textContent).toBe("texto guardado");
  });

  it("a segunda lista diz “Resumo em…”, o que já está na abertura (✓ Na abertura, com “Ir até” ao passar o mouse) e o que se pode pôr (+)", async () => {
    await abrir();
    await clicar(linha("Resumo"));
    expect(document.querySelector(".ab-listas__b")!.textContent).toContain("Resumo em…");
    expect(linha("Português").querySelector(".ap-menu__estado")?.textContent).toBe("Na abertura");
    expect(linha("Português").querySelector(".ap-menu__ir-ate")?.textContent).toBe("Ir até");
    expect(linha("Inglês").querySelector(".ap-menu__estado")?.textContent).toBe("");
    expect(linha("Inglês").querySelector(".ap-menu__ir-ate")).toBeNull();
  });

  it("uma peça simples entra na abertura e fecha a lista", async () => {
    await abrir();
    await clicar(linha("Dedicatória"));
    expect(escolhas).toEqual([["dedicatoria"]]);
    expect(aberto).toBe(false);
  });

  it("o Resumo abre a segunda lista com os idiomas; escolher um idioma põe o resumo nele", async () => {
    await abrir();
    await clicar(linha("Resumo"));
    expect(document.querySelector(".ab-listas__b")).not.toBeNull();
    expect(linha("Inglês").textContent).toContain("texto guardado");
    await clicar(linha("Inglês"));
    expect(escolhas[0]!.slice(0, 2)).toEqual(["resumo", "en"]);
    expect(aberto).toBe(false);
  });

  it("um resumo que já está na abertura leva até ele em vez de pôr outro", async () => {
    await abrir();
    await clicar(linha("Resumo"));
    await clicar(linha("Português"));
    expect(foiA).toEqual([3]);
    expect(escolhas).toEqual([]);
  });

  it("a Lista de ilustrações abre as listas; escolher uma põe a lista daquela espécie", async () => {
    await abrir();
    await clicar(linha("Lista de ilustrações"));
    expect(document.querySelector(".ab-listas__b")).not.toBeNull();
    await clicar(linha("Todas as ilustrações"));
    expect(escolhas[0]).toEqual(["listaDeIlustracoes", undefined, undefined, undefined]);
  });

  it("ArrowLeft na segunda lista volta à primeira sem fechar tudo", async () => {
    await abrir();
    await clicar(linha("Resumo"));
    const naSegunda = linha("Espanhol");
    await act(async () => {
      naSegunda.dispatchEvent(new KeyboardEvent("keydown", { key: "ArrowLeft", bubbles: true }));
    });
    expect(document.querySelector(".ab-listas__b")).toBeNull();
    expect(document.querySelector(".ab-listas__a")).not.toBeNull();
    expect(aberto).toBe(true);
  });

  it("“Outro idioma…” abre a janelinha: sem título mostra o que falta; com título põe o resumo com os rótulos", async () => {
    await abrir();
    await clicar(linha("Resumo"));
    await clicar(linha("Outro idioma"));
    await desenhar((r) => (r.rotulo ? null : "Escreva o título do resumo."));
    const formulario = document.querySelector<HTMLFormElement>("form.jx-corpo")!;
    await act(async () => {
      formulario.dispatchEvent(new Event("submit", { bubbles: true, cancelable: true }));
    });
    expect(document.querySelector(".jx-erro")?.textContent).toContain("Escreva o título");
    const titulo = document.querySelector<HTMLInputElement>('input[aria-label="Título do resumo"]')!;
    await act(async () => {
      Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value")!.set!.call(titulo, "Резюме");
      titulo.dispatchEvent(new Event("input", { bubbles: true }));
    });
    await act(async () => {
      formulario.dispatchEvent(new Event("submit", { bubbles: true, cancelable: true }));
    });
    expect(escolhas[0]).toEqual(["resumo", IDIOMA_OUTRO, { rotulo: "Резюме" }]);
  });
});
