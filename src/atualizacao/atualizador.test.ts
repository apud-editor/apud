// A atualização do programa (R12c), com uma peça de mentira no lugar do plugin: quando procura, quando avisa, quando se
// cala e, o mais importante, que nada é instalado antes de tudo estar gravado.
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { DEPOIS_DE_ABRIR_MS, UM_DIA_MS, criarAtualizador, type MeiosDaAtualizacao } from "./atualizador";

function meios(mais: Partial<MeiosDaAtualizacao> = {}) {
  const passos: string[] = [];
  const base = {
    peca: {
      procurar: vi.fn(async (_canal: "normal" | "teste") => "0.1.700" as string | null),
      baixar: vi.fn(async (_v: string, aoAndar: (p: number) => void) => { passos.push("baixar"); aoAndar(50); }),
      instalar: vi.fn(async (_v: string) => void passos.push("instalar")),
    },
    canal: vi.fn(() => "normal" as "normal" | "teste"),
    esperarOQueAnda: vi.fn(async () => void passos.push("esperar")),
    parar: vi.fn(() => { passos.push("parar"); return () => void passos.push("soltar"); }),
    impedimento: vi.fn(() => null as string | null),
    gravarTudo: vi.fn(async () => { passos.push("gravar"); return null as string | null; }),
    podeMostrar: vi.fn(() => true),
    ouvirPodeMostrar: vi.fn((_f: () => void) => () => {}),
    avisarQueHa: vi.fn((_atualizar: () => void) => () => {}),
    avisarQueBaixa: vi.fn(() => () => {}),
    avisarErro: vi.fn((_texto: string, _tentar?: () => void) => {}),
  } satisfies MeiosDaAtualizacao;
  const m = { ...base, ...(mais as Partial<typeof base>) };
  return { m, passos };
}

describe("quando procura", () => {
  beforeEach(() => void vi.useFakeTimers());
  afterEach(() => void vi.useRealTimers());

  it("alguns segundos depois de abrir, e não na hora", async () => {
    const { m } = meios();
    const parar = criarAtualizador(m).ligar();
    expect(m.peca.procurar).not.toHaveBeenCalled();
    await vi.advanceTimersByTimeAsync(DEPOIS_DE_ABRIR_MS);
    expect(m.peca.procurar).toHaveBeenCalledExactlyOnceWith("normal");
    parar();
  });

  it("com o programa aberto, uma vez por dia; o aviso, uma vez por abertura", async () => {
    const { m } = meios();
    const parar = criarAtualizador(m).ligar();
    await vi.advanceTimersByTimeAsync(DEPOIS_DE_ABRIR_MS + UM_DIA_MS * 3 + 60_000);
    expect(m.peca.procurar.mock.calls.length).toBeGreaterThanOrEqual(3);
    expect(m.peca.procurar.mock.calls.length).toBeLessThanOrEqual(4);
    expect(m.avisarQueHa).toHaveBeenCalledTimes(1);
    parar();
    m.peca.procurar.mockClear();
    await vi.advanceTimersByTimeAsync(UM_DIA_MS * 2);
    expect(m.peca.procurar).not.toHaveBeenCalled();
  });
});

describe("o aviso e o silêncio", () => {
  it("há versão nova: avisa; sem novidade: nada", async () => {
    const com = meios();
    await criarAtualizador(com.m).procurar(true);
    expect(com.m.avisarQueHa).toHaveBeenCalledTimes(1);
    const sem = meios();
    sem.m.peca.procurar.mockResolvedValue(null);
    const a = criarAtualizador(sem.m);
    await a.procurar(true);
    expect(sem.m.avisarQueHa).not.toHaveBeenCalled();
    expect(a.estado()).toEqual({ tipo: "parado" });
  });

  it("uma falha (sem internet, GitHub fora do ar, latest.json estragado) ao abrir: silêncio; na janela Sobre: a falha", async () => {
    const { m } = meios();
    m.peca.procurar.mockRejectedValue(new Error("sem internet"));
    const a = criarAtualizador(m);
    await a.procurar(true);
    expect(m.avisarErro).not.toHaveBeenCalled();
    expect(a.estado()).toEqual({ tipo: "parado" });
    await a.procurar();
    expect(a.estado()).toEqual({ tipo: "falhou" });
    expect(m.avisarErro).not.toHaveBeenCalled();
  });

  it("pela janela Sobre: “você tem a versão mais nova”, e achar não mostra o aviso por cima", async () => {
    const { m } = meios();
    const a = criarAtualizador(m);
    await a.procurar();
    expect(a.estado()).toEqual({ tipo: "nova", versao: "0.1.700" });
    expect(m.avisarQueHa).not.toHaveBeenCalled();
    m.peca.procurar.mockResolvedValue(null);
    await a.procurar();
    expect(a.estado()).toEqual({ tipo: "em-dia" });
    a.esquecerAResposta();
    expect(a.estado()).toEqual({ tipo: "parado" });
  });

  it("com um erro ou o modo foco na tela, o aviso espera", async () => {
    let livre = false;
    let mudou = () => {};
    const { m } = meios({ podeMostrar: vi.fn(() => livre), ouvirPodeMostrar: vi.fn((f: () => void) => ((mudou = f), () => {})) });
    await criarAtualizador(m).procurar(true);
    expect(m.avisarQueHa).not.toHaveBeenCalled();
    mudou();
    expect(m.avisarQueHa).not.toHaveBeenCalled();
    livre = true;
    mudou();
    mudou();
    expect(m.avisarQueHa).toHaveBeenCalledTimes(1);
  });

  it("uma procura que falha não apaga a versão que já tinha achado", async () => {
    const { m } = meios();
    const a = criarAtualizador(m);
    await a.procurar(true);
    m.peca.procurar.mockRejectedValue(new Error("x"));
    await a.procurar(true);
    expect(a.estado()).toEqual({ tipo: "nova", versao: "0.1.700" });
  });
});

describe("trocar de canal", () => {
  it("ligar procura na hora, no canal de teste, e pode avisar de novo", async () => {
    const { m } = meios();
    const a = criarAtualizador(m);
    await a.procurar(true);
    m.canal.mockReturnValue("teste");
    await a.trocouDeCanal();
    expect(m.peca.procurar).toHaveBeenLastCalledWith("teste");
    expect(m.avisarQueHa).toHaveBeenCalledTimes(2);
  });

  it("desligar tira o aviso e esquece a versão de teste: fica na que tem", async () => {
    const tirar = vi.fn();
    const { m } = meios({ canal: vi.fn(() => "teste" as const), avisarQueHa: vi.fn(() => tirar) } as never);
    const a = criarAtualizador(m);
    await a.procurar(true);
    m.canal.mockReturnValue("normal" as never);
    m.peca.procurar.mockResolvedValue(null);
    await a.trocouDeCanal();
    expect(tirar).toHaveBeenCalled();
    expect(a.estado()).toEqual({ tipo: "parado" });
  });

  it("a resposta do canal de antes, que chega atrasada, não vale", async () => {
    const { m } = meios();
    m.canal.mockReturnValue("teste");
    let responder: (v: string) => void = () => {};
    m.peca.procurar.mockImplementationOnce(() => new Promise((r) => (responder = r)));
    m.peca.procurar.mockResolvedValue(null);
    const a = criarAtualizador(m);
    const antiga = a.procurar(true);
    await vi.waitFor(() => expect(m.peca.procurar).toHaveBeenCalled());
    m.canal.mockReturnValue("normal");
    const nova = a.trocouDeCanal();
    await Promise.resolve();
    responder("0.1.900");
    await Promise.all([antiga, nova]);
    expect(m.avisarQueHa).not.toHaveBeenCalled();
    expect(a.estado()).toEqual({ tipo: "parado" });
  });
});

describe("não perder nada", () => {
  const pronto = async (mais: Partial<MeiosDaAtualizacao> = {}) => {
    const x = meios(mais);
    const a = criarAtualizador(x.m);
    await a.procurar(true);
    return { ...x, a };
  };

  it("baixa, espera o que anda, para a tela, grava e só então instala", async () => {
    const { m, passos, a } = await pronto();
    await a.atualizar();
    expect(passos).toEqual(["baixar", "esperar", "parar", "gravar", "instalar"]);
    expect(m.peca.instalar).toHaveBeenCalledWith("0.1.700");
  });

  it("nada é baixado nem instalado sem o clique", async () => {
    const { passos } = await pronto();
    expect(passos).toEqual([]);
  });

  it("a instalação espera a gravação terminar", async () => {
    let gravou: (v: string | null) => void = () => {};
    const { m, a } = await pronto({ gravarTudo: vi.fn(() => new Promise<string | null>((r) => (gravou = r))) });
    const fim = a.atualizar();
    await vi.waitFor(() => expect(m.gravarTudo).toHaveBeenCalled());
    await new Promise((r) => setTimeout(r, 20));
    expect(m.peca.instalar).not.toHaveBeenCalled();
    gravou(null);
    await fim;
    expect(m.peca.instalar).toHaveBeenCalledTimes(1);
  });

  it.each([
    ["algo não gravou", { gravarTudo: vi.fn(async () => "o disco está cheio") }],
    ["a gravação caiu", { gravarTudo: vi.fn(async () => { throw new Error("o disco está cheio"); }) }],
    ["há algo por terminar na tela", { impedimento: vi.fn(() => "o disco está cheio") }],
  ])("%s: não instala, solta a tela, diz o motivo e deixa tentar de novo", async (_nome, mais) => {
    const { m, passos, a } = await pronto(mais as Partial<MeiosDaAtualizacao>);
    await a.atualizar();
    expect(m.peca.instalar).not.toHaveBeenCalled();
    expect(passos.at(-1)).toBe("soltar");
    expect(m.avisarErro.mock.calls[0][0]).toContain("o disco está cheio");
    expect(a.estado()).toEqual({ tipo: "nova", versao: "0.1.700" });
  });

  it("um segundo clique tenta de novo, e continua sem instalar se ainda não gravou (não vale o “sair mesmo assim”)", async () => {
    const { m, a } = await pronto({ gravarTudo: vi.fn(async () => "o disco está cheio") });
    await a.atualizar();
    await a.atualizar();
    await a.atualizar();
    expect(m.gravarTudo).toHaveBeenCalledTimes(3);
    expect(m.peca.instalar).not.toHaveBeenCalled();
  });

  it("falhou ao baixar, ou a assinatura não confere: nem grava nem instala, e avisa", async () => {
    const { m, a } = await pronto();
    m.peca.baixar.mockRejectedValue(new Error("o arquivo que veio não passou na conferência de segurança"));
    await a.atualizar();
    expect(m.gravarTudo).not.toHaveBeenCalled();
    expect(m.peca.instalar).not.toHaveBeenCalled();
    expect(m.avisarErro.mock.calls[0][0]).toContain("conferência de segurança");
    expect(a.estado()).toEqual({ tipo: "nova", versao: "0.1.700" });
  });

  it("o instalador não abriu: a tela volta e o programa segue", async () => {
    const { m, passos, a } = await pronto();
    m.peca.instalar.mockRejectedValue(new Error("o Windows não deixou o instalador abrir"));
    await a.atualizar();
    expect(passos.at(-1)).toBe("soltar");
    expect(m.avisarErro).toHaveBeenCalledTimes(1);
  });

  it("dois cliques seguidos são um pedido só", async () => {
    const { m, a } = await pronto();
    await Promise.all([a.atualizar(), a.atualizar()]);
    expect(m.peca.baixar).toHaveBeenCalledTimes(1);
    expect(m.peca.instalar).toHaveBeenCalledTimes(1);
  });

  it("enquanto baixa, a procura do dia não atrapalha", async () => {
    let baixou = () => {};
    const { m, a } = await pronto();
    m.peca.baixar.mockImplementation(() => new Promise<void>((r) => (baixou = r)));
    const fim = a.atualizar();
    await vi.waitFor(() => expect(m.peca.baixar).toHaveBeenCalled());
    m.peca.procurar.mockClear();
    await a.procurar(true);
    expect(m.peca.procurar).not.toHaveBeenCalled();
    baixou();
    await fim;
  });
});
