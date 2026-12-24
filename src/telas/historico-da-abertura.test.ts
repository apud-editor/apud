// O Ctrl+Z e o Ctrl+Y da Abertura inteira (correção de 02/12/2026).

import { describe, expect, it } from "vitest";
import type { Abertura, DadosDoTrabalho } from "../documento/modelo";
import { HistoricoDaAbertura, PAUSA_ENTRE_PASSOS, teclaDoHistorico, type EstadoDaAbertura } from "./historico-da-abertura";

const abertura = (dedicatoria: string): Abertura => ({ blocos: [{ tipo: "capa" }, { tipo: "dedicatoria", paragrafos: [[{ texto: dedicatoria }]] }] }) as unknown as Abertura;
const dados = (titulo: string) => ({ titulo }) as unknown as DadosDoTrabalho;
const estado = (d: string, t = "Título"): EstadoDaAbertura => ({ abertura: abertura(d), dados: dados(t) });

/** Um relógio que a gente adianta à mão. */
function relogio() {
  let t = 0;
  return { agora: () => t, passar: (ms: number) => (t += ms) };
}

describe("o histórico da Abertura", () => {
  it("desfaz e refaz a Abertura e os dados juntos (o título da capa é um dado do trabalho)", () => {
    const h = new HistoricoDaAbertura();
    const a = estado("A minha mãe", "Velho");
    const b = estado("A minha mãe", "Novo");
    h.guardar(a, undefined, b.dados);
    expect(h.desfazer(b)).toEqual(a);
    expect(h.refazer(a)).toEqual(b);
    expect(h.refazer(b)).toBeNull();
  });

  it("uma rajada de digitação no mesmo campo é um passo só; a pausa, ou outro campo, começa outro", () => {
    const r = relogio();
    const h = new HistoricoDaAbertura(100, r.agora);
    const passos = ["", "A", "A m", "A minha"].map((t) => estado(t));
    h.guardar(passos[0], "bloco:1");
    r.passar(200);
    h.guardar(passos[1], "bloco:1");
    r.passar(200);
    h.guardar(passos[2], "bloco:1");
    // Um passo só: desfazer volta ao começo da rajada.
    expect(h.desfazer(passos[3])).toEqual(passos[0]);
    expect(h.podeDesfazer).toBe(false);

    const h2 = new HistoricoDaAbertura(100, r.agora);
    h2.guardar(passos[0], "bloco:1");
    r.passar(PAUSA_ENTRE_PASSOS + 1);
    h2.guardar(passos[1], "bloco:1");
    h2.guardar(passos[2], "bloco:2");
    expect(h2.desfazer(passos[3])).toEqual(passos[2]);
    expect(h2.desfazer(passos[2])).toEqual(passos[1]);
    expect(h2.desfazer(passos[1])).toEqual(passos[0]);
  });

  it("o dado mudado por outro lugar não é desfeito junto (R17b, nº 44)", () => {
    const h = new HistoricoDaAbertura();
    const d = (titulo: string, cidade?: string) => ({ titulo, ...(cidade ? { cidade } : {}) }) as unknown as DadosDoTrabalho;
    h.guardar({ abertura: abertura("a"), dados: d("T") });
    h.guardar({ abertura: abertura("b"), dados: d("T") }, "dados", d("T2"));
    // As Configurações mudam a cidade, sem passar por aqui.
    const um = h.desfazer({ abertura: abertura("b"), dados: d("T2", "Natal") })!;
    expect(um).toEqual({ abertura: abertura("b"), dados: d("T", "Natal") });
    const dois = h.desfazer(um)!;
    expect(dois).toEqual({ abertura: abertura("a"), dados: d("T", "Natal") });
    expect(dois.dados).toBe(um.dados);
    expect(h.refazer({ ...dois, dados: d("T", "Recife") })).toEqual({ abertura: abertura("b"), dados: d("T", "Recife") });
    expect(h.refazer({ ...um, dados: d("T", "Recife") })).toEqual({ abertura: abertura("b"), dados: d("T2", "Recife") });
  });

  it("numa rajada nos dados, cada campo volta ao que era antes dela; o que não existia deixa de existir", () => {
    const h = new HistoricoDaAbertura();
    const d = (o: object) => o as unknown as DadosDoTrabalho;
    h.guardar({ abertura: abertura("a"), dados: d({ titulo: "A" }) }, "dados", d({ titulo: "AB" }));
    h.guardar({ abertura: abertura("a"), dados: d({ titulo: "AB" }) }, "dados", d({ titulo: "ABC", cidade: "Natal" }));
    expect(h.desfazer({ abertura: abertura("a"), dados: d({ titulo: "ABC", cidade: "Natal" }) })!.dados).toEqual({ titulo: "A" });
    expect(h.podeDesfazer).toBe(false);
  });

  it("uma mudança nova apaga o que dava para refazer; o limite guarda só as últimas", () => {
    const h = new HistoricoDaAbertura(2);
    h.guardar(estado("1"));
    h.guardar(estado("2"));
    h.guardar(estado("3"));
    let atual: EstadoDaAbertura | null = estado("4");
    let vezes = 0;
    while ((atual = h.desfazer(atual!))) vezes++;
    expect(vezes).toBe(2);
    h.guardar(estado("x"));
    expect(h.podeRefazer).toBe(false);
  });

  it("depois de desfazer, a digitação seguinte começa um passo novo", () => {
    const r = relogio();
    const h = new HistoricoDaAbertura(100, r.agora);
    h.guardar(estado(""), "bloco:1");
    h.desfazer(estado("A"));
    h.guardar(estado(""), "bloco:1");
    expect(h.podeDesfazer).toBe(true);
  });
});

describe("as teclas", () => {
  const t = (key: string, mod: Partial<{ ctrlKey: boolean; metaKey: boolean; altKey: boolean; shiftKey: boolean }> = {}) =>
    teclaDoHistorico({ key, ctrlKey: false, metaKey: false, altKey: false, shiftKey: false, ...mod });
  it("Ctrl+Z desfaz; Ctrl+Y e Ctrl+Shift+Z refazem; sem Ctrl, ou com Alt, nada", () => {
    expect(t("z", { ctrlKey: true })).toBe("desfazer");
    expect(t("Z", { ctrlKey: true, shiftKey: true })).toBe("refazer");
    expect(t("y", { ctrlKey: true })).toBe("refazer");
    expect(t("z", { metaKey: true })).toBe("desfazer");
    expect(t("z")).toBeNull();
    expect(t("z", { ctrlKey: true, altKey: true })).toBeNull();
    expect(t("b", { ctrlKey: true })).toBeNull();
  });
});
