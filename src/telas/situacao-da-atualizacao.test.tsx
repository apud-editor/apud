// @vitest-environment jsdom
// A atualização na tela (R12c): ao lado da versão na janela "Sobre" e o interruptor das Preferências.
import { act } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { Atualizador, EstadoDaAtualizacao } from "../atualizacao/atualizador";
import { CHAVE_DAS_VERSOES_DE_TESTE, escolherVersoesDeTeste } from "../atualizacao/canal";
import { montagem } from "../pecas/montar-no-teste";
import { JanelaSobre } from "./Sobre";
import { JanelaPreferencias } from "./preferencias/JanelaPreferencias";

function deMentira(inicial: EstadoDaAtualizacao) {
  let estado = inicial;
  const ouvintes = new Set<() => void>();
  return {
    estado: () => estado,
    ouvir: (f: () => void) => (ouvintes.add(f), () => void ouvintes.delete(f)),
    procurar: vi.fn(async () => {}),
    esquecerAResposta: vi.fn(),
    trocouDeCanal: vi.fn(async () => {}),
    atualizar: vi.fn(async () => {}),
    ligar: () => () => {},
    mudar(e: EstadoDaAtualizacao) {
      estado = e;
      ouvintes.forEach((f) => f());
    },
  } satisfies Atualizador & { mudar(e: EstadoDaAtualizacao): void };
}

describe("na janela Sobre, ao lado da versão", () => {
  const m = montagem();
  const lugar = () => document.querySelector(".sb-atualizacao");
  const abrir = async (e: EstadoDaAtualizacao) => {
    const a = deMentira(e);
    await m.desenhar(<JanelaSobre aoFechar={() => {}} atualizador={a} />);
    return a;
  };

  it("“Procurar atualização” procura", async () => {
    const a = await abrir({ tipo: "parado" });
    expect(lugar()!.textContent).toBe("Procurar atualização");
    await m.clicar(lugar()!.querySelector("button")!);
    expect(a.procurar).toHaveBeenCalledExactlyOnceWith();
    expect(a.esquecerAResposta).toHaveBeenCalledOnce();
  });

  it("cada resposta, com a frase dela", async () => {
    const a = await abrir({ tipo: "em-dia" });
    expect(lugar()!.textContent).toBe("Você tem a versão mais nova");
    await act(async () => a.mudar({ tipo: "falhou" }));
    expect(lugar()!.textContent).toBe("Não consegui procurar: confira a internetProcurar de novo");
    await act(async () => a.mudar({ tipo: "procurando" }));
    expect(lugar()!.textContent).toBe("Procurando…");
    await act(async () => a.mudar({ tipo: "baixando", versao: "0.1.700", porcento: 42 }));
    expect(lugar()!.textContent).toBe("Baixando a 0.1.700: 42%…");
    await act(async () => a.mudar({ tipo: "fechando", versao: "0.1.700" }));
    expect(lugar()!.textContent).toBe("Salvando para atualizar…");
  });

  it("“Atualizar para a 0.1.N” atualiza", async () => {
    const a = await abrir({ tipo: "nova", versao: "0.1.700" });
    await m.clicar(Array.from(lugar()!.querySelectorAll("button")).find((b) => b.textContent === "Atualizar para a 0.1.700")!);
    expect(a.atualizar).toHaveBeenCalledOnce();
  });

  it("fora do programa instalado, nada", async () => {
    await m.desenhar(<JanelaSobre aoFechar={() => {}} atualizador={null} />);
    expect(lugar()).toBeNull();
  });
});

describe("nas Preferências", () => {
  const m = montagem();
  beforeEach(() => {
    localStorage.clear();
    escolherVersoesDeTeste(false);
  });
  afterEach(() => escolherVersoesDeTeste(false));
  const abrir = (atualiza: boolean) => m.desenhar(<JanelaPreferencias temaEscolhido="sistema" aoEscolherTema={() => {}} pasta="" aoMostrarAPasta={() => {}} aoAbrirSobre={() => {}} aoFechar={() => {}} troca={null} atualiza={atualiza} />);
  const assuntos = () => Array.from(document.querySelectorAll(".pf-assunto__titulo")).map((t) => t.textContent);

  it("“Atualizações” é o último assunto, com o interruptor desligado e o “?”", async () => {
    await abrir(true);
    expect(assuntos().at(-1)).toBe("Atualizações");
    const chave = document.querySelector<HTMLInputElement>(".pf-assunto:last-child input[role='switch']")!;
    expect(chave.closest("label")!.textContent).toBe("Receber versões de teste");
    expect(chave.checked).toBe(false);
    await m.clicar(chave);
    expect(localStorage.getItem(CHAVE_DAS_VERSOES_DE_TESTE)).toBe("ligado");
    await m.clicar(document.querySelector(".pf-assunto:last-child .ap-ajuda")!);
    expect(document.querySelector(".ap-ajuda-cartao")!.textContent).toBe("Versões que ainda estão sendo testadas. Podem ter defeitos.");
  });

  it("fora do programa instalado, o assunto não aparece", async () => {
    await abrir(false);
    expect(assuntos()).not.toContain("Atualizações");
  });
});
