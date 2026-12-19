import { describe, expect, it } from "vitest";
import type { Referencia } from "../documento/modelo";
import { apagarDaBiblioteca, BIBLIOTECA_VAZIA, gravarNaBiblioteca, impressaoDosDados, juntarNaBiblioteca, ligarAoAbrir, mudarNaBiblioteca } from "./biblioteca";
import { destravarObras, obraTravada, oQueMostrarAoDestravar, porNaBiblioteca, travarObra } from "./trava";

const silva: Referencia = { id: "silva2019", tipo: "livro", autores: [{ sobrenome: "Silva", prenomes: "João" }], titulo: "Clínica e cuidado", cidade: "São Paulo", editora: "Ática", data: { ano: 2019 } };
const costa: Referencia = { id: "costa2021", tipo: "artigo", autores: [{ sobrenome: "Costa", prenomes: "Ana" }], titulo: "Escuta no CAPS", publicacao: { titulo: "Psicologia & Sociedade", volume: "33" }, data: { ano: 2021 } };
const T = "2026-11-20T18:40:00.000Z";
const AGORA = "2026-12-02T12:00:00.000Z";
const DEPOIS = "2026-12-03T12:00:00.000Z";

/** A biblioteca com o Silva e o Costa, e o trabalho com as cópias ligadas. */
function comDuas() {
  const a = gravarNaBiblioteca(BIBLIOTECA_VAZIA, silva, { trabalho: T, doTrabalho: [], agora: AGORA, sorteio: () => 0.1 });
  const c = gravarNaBiblioteca(a.biblioteca, costa, { trabalho: T, doTrabalho: [a.obra], agora: AGORA, sorteio: () => 0.2 });
  return { b: c.biblioteca, silva: a.obra, costa: c.obra };
}

describe("travar", () => {
  it("trava a obra ligada; a sem ligação e a só neste trabalho ficam como estão", () => {
    const { silva: s } = comDuas();
    expect(travarObra(s).biblioteca).toEqual({ ...s.biblioteca, travada: true });
    expect(travarObra(silva)).toBe(silva);
    const so = { ...s, biblioteca: { ...s.biblioteca!, soNesteTrabalho: true as const } };
    expect(travarObra(so)).toBe(so);
    expect(obraTravada(s, false)).toBe(false);
    expect(obraTravada(s, true)).toBe(true);
    expect(obraTravada(travarObra(s), false)).toBe(true);
  });
});

describe("destravar", () => {
  it("mostra só as obras diferentes na Biblioteca; Atualizar traz os dados, Continuar travada põe a base de novo", () => {
    const { b, silva: s, costa: c } = comDuas();
    const travadas = [travarObra(s), travarObra(c)];
    // Outro trabalho corrige o Silva na biblioteca.
    const b2 = mudarNaBiblioteca(b, s.biblioteca!.codigo, { ...s, editora: "Vozes" }, DEPOIS);
    const mostrar = oQueMostrarAoDestravar(b2, travadas);
    expect(mostrar.map((m) => m.obra)).toEqual(["silva2019"]);
    expect(mostrar[0].campos).toEqual(["editora"]);

    const atualizada = destravarObras(b2, travadas, { silva2019: "atualizar" });
    expect(atualizada[0]).toMatchObject({ id: "silva2019", editora: "Vozes", biblioteca: { codigo: s.biblioteca!.codigo, revisao: 2 } });
    expect(atualizada[0].biblioteca?.travada).toBeUndefined();
    expect(atualizada[1].biblioteca?.travada).toBeUndefined();
    // Abrir de novo não muda nada: a base é a da Biblioteca.
    expect(ligarAoAbrir(b2, { criadoEm: T, referencias: atualizada }, DEPOIS).referencias).toBe(atualizada);

    const mantida = destravarObras(b2, travadas, { silva2019: "continuar travada" });
    expect(mantida[0]).toMatchObject({ editora: "Ática", biblioteca: { travada: true } });
    expect(mantida[0].biblioteca?.dados).toBe(impressaoDosDados(b2.obras[0].obra));
    expect(mantida[1].biblioteca?.travada).toBeUndefined();
  });

  it("só as obras pedidas (o cadeado de uma obra)", () => {
    const { b, silva: s, costa: c } = comDuas();
    const travadas = [travarObra(s), travarObra(c)];
    const so = destravarObras(b, travadas, {}, new Set(["costa2021"]));
    expect(so[0]).toBe(travadas[0]);
    expect(so[1].biblioteca?.travada).toBeUndefined();
    expect(oQueMostrarAoDestravar(b, travadas, new Set(["costa2021"]))).toEqual([]);
  });

  it("a obra juntada que esperava a trava sair: depois de destravar, ligar de novo faz a troca (R6j, caso b)", () => {
    const { b, silva: s } = comDuas();
    const outra = gravarNaBiblioteca(b, { ...silva, id: "silva2019b", editora: "Vozes" }, { trabalho: T, doTrabalho: [s], agora: AGORA, sorteio: () => 0.3 });
    const j = juntarNaBiblioteca(outra.biblioteca, outra.obra.biblioteca!.codigo, s.biblioteca!.codigo, DEPOIS);
    const trabalho = [s, outra.obra];
    expect(ligarAoAbrir(j, { criadoEm: T, referencias: trabalho, travado: true }, DEPOIS).trocas).toEqual({});
    const livres = destravarObras(j, trabalho, {});
    expect(ligarAoAbrir(j, { criadoEm: T, referencias: livres }, DEPOIS).trocas).toEqual({ silva2019b: "silva2019" });
  });
});

describe("pôr na biblioteca", () => {
  it("a obra só neste trabalho volta com o código de antes e sai da lista das apagadas", () => {
    const { b, silva: s } = comDuas();
    const codigo = s.biblioteca!.codigo;
    const apagada = apagarDaBiblioteca(b, codigo);
    const so = ligarAoAbrir(apagada, { criadoEm: T, referencias: [s] }, DEPOIS).referencias[0];
    expect(so.biblioteca?.soNesteTrabalho).toBe(true);
    const { biblioteca, obra } = porNaBiblioteca(apagada, so, DEPOIS);
    expect(obra.id).toBe("silva2019");
    expect(obra.biblioteca).toMatchObject({ codigo });
    expect(obra.biblioteca?.soNesteTrabalho).toBeUndefined();
    expect(biblioteca.apagadas).toBeUndefined();
    // As origens que a biblioteca lembrava da obra apagada (R8b) também saem.
    expect(apagada.origensApagadas?.[codigo]).toHaveLength(1);
    expect(biblioteca.origensApagadas).toBeUndefined();
    expect(biblioteca.obras.find((o) => o.codigo === codigo)?.obra).toMatchObject({ titulo: "Clínica e cuidado", id: codigo });
    // Abrir de novo: continua ligada, sem mudar nada.
    expect(ligarAoAbrir(biblioteca, { criadoEm: T, referencias: [obra] }, DEPOIS).referencias[0]).toBe(obra);
  });

  it("outro trabalho já pôs de volta: com os mesmos dados, liga; com outros, entra com um código novo", () => {
    const { b, silva: s } = comDuas();
    const apagada = apagarDaBiblioteca(b, s.biblioteca!.codigo);
    const so = { ...s, biblioteca: { ...s.biblioteca!, soNesteTrabalho: true as const } };
    const primeira = porNaBiblioteca(apagada, so, DEPOIS);
    const igual = porNaBiblioteca(primeira.biblioteca, so, DEPOIS);
    expect(igual.biblioteca).toBe(primeira.biblioteca);
    expect(igual.obra.biblioteca?.codigo).toBe(s.biblioteca!.codigo);
    const diferente = porNaBiblioteca(primeira.biblioteca, { ...so, editora: "Vozes" }, DEPOIS, () => 0.9);
    expect(diferente.obra.biblioteca?.codigo).not.toBe(s.biblioteca!.codigo);
    expect(diferente.biblioteca.obras).toHaveLength(primeira.biblioteca.obras.length + 1);
  });

  it("a obra que não é só deste trabalho volta como está", () => {
    const { b, silva: s } = comDuas();
    expect(porNaBiblioteca(b, s, DEPOIS)).toEqual({ biblioteca: b, obra: s });
  });
});
