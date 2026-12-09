import { describe, expect, it } from "vitest";
import { BIBLIOTECA_VAZIA } from "../biblioteca/biblioteca";
import type { Referencia } from "../documento/modelo";
import { ligarAsObrasDoTrabalhoNovo, paraOTrabalhoDasTrazidas, trazerParaABiblioteca, trazerParaALoja } from "./biblioteca";
import type { Biblioteca } from "../biblioteca/biblioteca";

const obra = (id: string, sobrenome: string, titulo: string): Referencia =>
  ({ id, tipo: "livro", autores: [{ sobrenome, prenomes: "A." }], titulo, data: { ano: 2020 } }) as unknown as Referencia;

describe("trazer pela gaveta: as obras que entram também no trabalho", () => {
  it("cada obra nova do arquivo vira uma cópia ligada à da biblioteca, com código livre no trabalho", () => {
    let n = 0;
    const sorteio = () => (n++ % 997) / 997;
    const { biblioteca, novas } = trazerParaABiblioteca(BIBLIOTECA_VAZIA, [obra("x", "Silva", "Um"), obra("x", "Costa", "Dois")], "2026-12-06T10:00:00Z", { sorteio });
    expect(novas).toHaveLength(2);
    const doTrabalho = [obra("silva", "Silva", "Outro")];
    const entram = paraOTrabalhoDasTrazidas(novas, doTrabalho);
    expect(entram).toHaveLength(2);
    expect(entram.map((r) => r.biblioteca?.codigo)).toEqual(novas.map((o) => o.codigo));
    const ids = [...doTrabalho, ...entram].map((r) => r.id);
    expect(new Set(ids).size).toBe(3);
    expect(biblioteca.obras).toHaveLength(2);
  });
  it("a obra que o trabalho já tem não entra duas vezes", () => {
    const { novas } = trazerParaABiblioteca(BIBLIOTECA_VAZIA, [obra("a", "Silva", "Um")], "2026-12-06T10:00:00Z");
    const primeira = paraOTrabalhoDasTrazidas(novas, []);
    expect(paraOTrabalhoDasTrazidas(novas, primeira)).toEqual([]);
  });
});

describe("trazer pela loja da biblioteca", () => {
  /** Uma loja de mentira: guarda a biblioteca e conta as gravações. */
  const loja = (inicial: Biblioteca | null) => {
    let atual = inicial;
    let gravacoes = 0;
    return {
      mudar<T>(f: (b: Biblioteca) => { biblioteca: Biblioteca; valor: T }) {
        if (!atual) return null;
        const r = f(atual);
        if (r.biblioteca !== atual) gravacoes++;
        atual = r.biblioteca;
        return { valor: r.valor };
      },
      atual: () => atual,
      gravacoes: () => gravacoes,
    };
  };

  it("pelo Painel (sem trabalho): só a biblioteca muda, e as repetidas ficam de fora", () => {
    const l = loja(BIBLIOTECA_VAZIA);
    const a = obra("a", "Silva", "Um");
    expect(trazerParaALoja(l, [a, obra("b", "Costa", "Dois")], new Set())).toMatchObject({ entraram: 2, jaEstavam: 0, noTrabalho: [] });
    const de_novo = trazerParaALoja(l, [a], new Set());
    expect(de_novo).toMatchObject({ entraram: 0, jaEstavam: 1 });
    expect(l.atual()?.obras).toHaveLength(2);
  });

  it("a repetida que a pessoa quer assim mesmo entra como obra nova", () => {
    const l = loja(BIBLIOTECA_VAZIA);
    const a = obra("a", "Silva", "Um");
    trazerParaALoja(l, [a], new Set());
    expect(trazerParaALoja(l, [a], new Set([0]))).toMatchObject({ entraram: 1, jaEstavam: 0 });
    expect(l.atual()?.obras).toHaveLength(2);
  });

  it("pela gaveta (com trabalho): as que entram também chegam ao trabalho", () => {
    const l = loja(BIBLIOTECA_VAZIA);
    const r = trazerParaALoja(l, [obra("a", "Silva", "Um")], new Set(), []);
    expect(r?.noTrabalho).toHaveLength(1);
    expect(r?.noTrabalho[0].biblioteca?.codigo).toBe(l.atual()?.obras[0].codigo);
  });

  it("com a biblioteca fechada (não abriu), nada entra e devolve nulo", () => {
    expect(trazerParaALoja(loja(null), [obra("a", "Silva", "Um")], new Set(), [])).toBeNull();
  });
});

describe("as obras de um arquivo aberto como trabalho novo (16c)", () => {
  const lojaDe = (inicial: Biblioteca | null) => {
    let atual = inicial;
    return {
      mudar<T>(f: (b: Biblioteca) => { biblioteca: Biblioteca; valor: T }) {
        if (!atual) return null;
        const r = f(atual);
        atual = r.biblioteca;
        return { valor: r.valor };
      },
      atual: () => atual,
    };
  };

  it("entram na biblioteca e voltam ligadas a ela, com o código que as citações do arquivo já usam", () => {
    const l = lojaDe(BIBLIOTECA_VAZIA);
    const doArquivo = [obra("silva2020", "Silva", "Um"), obra("lima2018", "Lima", "Dois")];
    const ligadas = ligarAsObrasDoTrabalhoNovo(l, doArquivo, "2026-12-09T10:00:00Z");
    expect(ligadas?.map((r) => r.id)).toEqual(["silva2020", "lima2018"]);
    expect(ligadas?.every((r) => !!r.biblioteca?.codigo)).toBe(true);
    expect(l.atual()?.obras).toHaveLength(2);
  });

  it("a obra que a biblioteca já tem não se repete: a cópia do trabalho se liga à que existe", () => {
    const l = lojaDe(BIBLIOTECA_VAZIA);
    const primeira = ligarAsObrasDoTrabalhoNovo(l, [obra("silva2020", "Silva", "Um")], "2026-12-09T10:00:00Z");
    const segunda = ligarAsObrasDoTrabalhoNovo(l, [obra("outra", "Silva", "Um")], "2026-12-09T11:00:00Z");
    expect(l.atual()?.obras).toHaveLength(1);
    expect(segunda?.[0].id).toBe("outra");
    expect(segunda?.[0].biblioteca?.codigo).toBe(primeira?.[0].biblioteca?.codigo);
  });

  it("sem biblioteca pronta, devolve nulo (o trabalho leva as obras como vieram)", () => {
    expect(ligarAsObrasDoTrabalhoNovo(lojaDe(null), [obra("a", "Silva", "Um")])).toBeNull();
  });
});
