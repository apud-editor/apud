import { describe, expect, it } from "vitest";
import { BIBLIOTECA_VAZIA, gravarNaBiblioteca, type Biblioteca } from "../../biblioteca/biblioteca";
import type { Referencia } from "../../documento/modelo";
import { aQueFica, dadosJuntados, filtrarAsObras, fraseDaJuntada, fraseDeApagar, gruposDeRepetidas, nomeDoFiltro, repetidaDe, trabalhosDaJuntada, usadaEmNaLista, usoDasObras } from "./lista-da-biblioteca";

const T1 = "2026-12-01T10:00:00.000Z";
const T2 = "2026-12-02T10:00:00.000Z";
const AGORA = "2026-12-03T10:00:00.000Z";
const livro = (id: string, titulo: string, mais: Partial<Referencia> = {}): Referencia => ({ id, tipo: "livro", autores: [{ sobrenome: "Silva", prenomes: "João" }], titulo, data: { ano: 2019 }, ...mais }) as Referencia;

let sorteio = 0.05;
const proximo = () => (sorteio = (sorteio + 0.137) % 1);

/** A biblioteca com as obras, cada uma gravada por um trabalho (ou nenhum), e as cópias de cada trabalho. */
function montar(obras: Array<{ r: Referencia; trabalho: string }>) {
  let b: Biblioteca = BIBLIOTECA_VAZIA;
  const copias: Record<string, Referencia[]> = {};
  for (const { r, trabalho } of obras) {
    const g = gravarNaBiblioteca(b, r, { trabalho, doTrabalho: copias[trabalho] ?? [], agora: AGORA, sorteio: proximo, cadastro: true });
    b = g.biblioteca;
    copias[trabalho] = [...(copias[trabalho] ?? []), g.obra];
  }
  return { b, copias };
}

describe("onde cada obra é usada", () => {
  it("com o arquivo e o nome de cada trabalho, em ordem de nome; “Usada em” diz o nome ou quantos", () => {
    const { b, copias } = montar([
      { r: livro("a", "Clínica e cuidado"), trabalho: T1 },
      { r: livro("b", "Outro livro", { autores: [{ sobrenome: "Costa", prenomes: "Ana" }] }), trabalho: T2 },
    ]);
    const trabalhos = [
      { arquivo: "Relatório.apud", nome: "Relatório", criadoEm: T1, referencias: copias[T1] },
      { arquivo: "Artigo.apud", nome: "Artigo", criadoEm: T2, referencias: [...copias[T2], { ...copias[T1][0], id: "outro-id" }] },
    ];
    const uso = usoDasObras(b, trabalhos);
    const [a, outro] = b.obras;
    expect(uso.get(a.codigo)?.map((u) => u.nome)).toEqual(["Artigo", "Relatório"]);
    expect(uso.get(outro.codigo)).toEqual([{ arquivo: "Artigo.apud", nome: "Artigo" }]);
    expect(usadaEmNaLista(uso.get(a.codigo))).toBe("2 trabalhos");
    expect(usadaEmNaLista(uso.get(outro.codigo))).toBe("Artigo");
    expect(usadaEmNaLista(undefined)).toBe("");
  });
});

describe("as repetidas e o filtro", () => {
  const { b } = montar([
    { r: livro("a", "Clínica e cuidado"), trabalho: T1 },
    { r: livro("b", "Costa", { autores: [{ sobrenome: "Costa", prenomes: "Ana" }], titulo: "Escuta no CAPS" }), trabalho: T1 },
    // A mesma, com um subtítulo a mais (só a marca solta a acha).
    { r: livro("c", "Clínica e cuidado em saúde mental", { subtitulo: "um estudo" }), trabalho: T2 },
    // O volume 2 do mesmo livro: não é repetida.
    { r: livro("d", "Clínica e cuidado", { volume: "2" }), trabalho: T2 },
  ]);

  it("acha a mesma obra com outro título, mas não junta volumes diferentes", () => {
    const grupos = gruposDeRepetidas(b);
    expect(grupos.map((g) => g.map((o) => o.obra.titulo))).toEqual([["Clínica e cuidado", "Clínica e cuidado em saúde mental"]]);
    expect(repetidaDe(b.obras[0].codigo, grupos)?.obra.titulo).toBe("Clínica e cuidado em saúde mental");
    expect(repetidaDe(b.obras[1].codigo, grupos)).toBeUndefined();
  });

  it("filtra por trabalho, sem trabalho e repetidas", () => {
    const uso = new Map([[b.obras[0].codigo, [{ arquivo: "R.apud", nome: "R" }]], [b.obras[1].codigo, [{ arquivo: "A.apud", nome: "A" }]]]);
    const grupos = gruposDeRepetidas(b);
    const titulos = (os: { obra: Referencia }[]) => os.map((o) => o.obra.titulo);
    expect(filtrarAsObras(b.obras, { tipo: "todas" }, uso, grupos)).toHaveLength(4);
    expect(titulos(filtrarAsObras(b.obras, { tipo: "trabalho", arquivo: "A.apud", nome: "A" }, uso, grupos))).toEqual(["Escuta no CAPS"]);
    expect(titulos(filtrarAsObras(b.obras, { tipo: "sem-trabalho" }, uso, grupos))).toEqual(["Clínica e cuidado em saúde mental", "Clínica e cuidado"]);
    expect(titulos(filtrarAsObras(b.obras, { tipo: "repetidas" }, uso, grupos))).toEqual(["Clínica e cuidado", "Clínica e cuidado em saúde mental"]);
    expect(filtrarAsObras(b.obras, { tipo: "sem-trabalho" }, null, grupos)).toEqual([]);
    expect(nomeDoFiltro({ tipo: "todas" })).toBe("Trabalho: todos");
    expect(nomeDoFiltro({ tipo: "trabalho", arquivo: "A.apud", nome: "Artigo" })).toBe("Trabalho: Artigo");
  });
});

describe("Juntar", () => {
  const { b } = montar([
    { r: livro("a", "Clínica e cuidado", { editora: "Ática" }), trabalho: T1 },
    { r: livro("b", "Clínica e cuidado.", { editora: "Vozes", cidade: "Petrópolis" }), trabalho: T2 },
  ]);
  const [x, y] = b.obras;

  it("fica a mais usada; empatadas, a que entrou primeiro", () => {
    const uso = new Map([[y.codigo, [{ arquivo: "A.apud", nome: "A" }]]]);
    expect(aQueFica(x, y, uso, b.obras).fica).toBe(y);
    expect(aQueFica(y, x, new Map(), b.obras).fica).toBe(x);
  });

  it("os dados: os da que fica, com os campos escolhidos da outra (um campo vazio na outra sai)", () => {
    const juntados = dadosJuntados(x.obra, y.obra, ["editora", "cidade"]);
    expect(juntados).toMatchObject({ titulo: "Clínica e cuidado", editora: "Vozes", cidade: "Petrópolis", id: x.obra.id });
    const semCidade = dadosJuntados(y.obra, x.obra, ["cidade"]);
    expect("cidade" in semCidade).toBe(false);
  });

  it("conta os trabalhos sem repetir e diz que não tem volta", () => {
    const uso = new Map([
      [x.codigo, [{ arquivo: "A.apud", nome: "A" }]],
      [y.codigo, [{ arquivo: "A.apud", nome: "A" }, { arquivo: "B.apud", nome: "B" }]],
    ]);
    expect(trabalhosDaJuntada(uso, [x.codigo, y.codigo])).toBe(2);
    expect(fraseDaJuntada(2)).toBe("Os 2 trabalhos passam a usar esta obra. Não dá para desfazer.");
    expect(fraseDaJuntada(1)).toBe("O trabalho passa a usar esta obra. Não dá para desfazer.");
    expect(fraseDaJuntada(0)).toBe("Não dá para desfazer.");
  });
});

describe("apagar uma obra em uso (M-45)", () => {
  it("diz quais trabalhos ficam com a cópia, só neles", () => {
    expect(fraseDeApagar(undefined, true)).toBe("Nenhum trabalho usa esta obra.");
    expect(fraseDeApagar([{ arquivo: "R.apud", nome: "Relatório" }], true)).toBe("“Relatório” usa esta obra e fica com uma cópia dela, só nele.");
    expect(fraseDeApagar([{ arquivo: "R.apud", nome: "Relatório" }, { arquivo: "A.apud", nome: "Artigo" }, { arquivo: "D.apud", nome: "Diário" }], true)).toBe("“Relatório”, “Artigo” e “Diário” usam esta obra e ficam com uma cópia, só em cada um.");
    expect(fraseDeApagar(undefined, false)).toContain("Não consegui ler os trabalhos");
  });
});
