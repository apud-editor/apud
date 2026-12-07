// O que o cartão da citação diz (5e-3), com as citações montadas de verdade pelo motor.

import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { conferirModelos, type Arquivo } from "../modelos/conferir";
import { normaDoTrabalho } from "../modelos/norma";
import { montarTodas } from "../citacoes/todas";
import { documentoVazio, type Documento, type Referencia } from "../documento/modelo";
import { conteudoDoCartao, OBRAS_NO_CARTAO } from "./cartao-da-citacao";

const PASTA = join(import.meta.dirname, "..", "..", "modelos");
const lerPasta = (p: string): Arquivo[] =>
  readdirSync(p)
    .filter((n) => n.endsWith(".txt"))
    .map((nome) => ({ nome, conteudo: readFileSync(join(p, nome), "utf8") }));
const MODELOS = [...lerPasta(PASTA), ...lerPasta(join(PASTA, "exemplos"))];
const ESTILOS = readdirSync(join(PASTA, "estilos"))
  .filter((n) => n.endsWith(".csl"))
  .map((nome) => ({ nome, conteudo: readFileSync(join(PASTA, "estilos", nome), "utf8") }));
const ABNT = normaDoTrabalho(conferirModelos(MODELOS).find((x) => x.arquivo === "abnt.txt")!.resolvido!, ESTILOS);

const obra = (id: string, sobrenome: string, ano: number, titulo: string): Referencia => ({ id, tipo: "livro", autores: [{ sobrenome, prenomes: "Ana" }], titulo, data: { ano }, editora: "Vozes", cidade: "Petrópolis" });

/** Um texto com uma citação em cada parágrafo, montadas na ordem. */
function montar(referencias: Referencia[], citacoes: Array<{ obras: Array<{ referencia: string; pagina?: string }>; direta?: boolean }>) {
  const doc: Documento = {
    ...documentoVazio(),
    referencias,
    blocos: citacoes.map((c) => ({
      tipo: "paragrafo" as const,
      trechos: [
        {
          citacao: {
            tipo: "parenteses" as const,
            ...(c.direta ? { direta: true } : {}),
            obras: c.obras.map((o) => ({ referencia: o.referencia, ...(o.pagina ? { localizador: { tipo: "pagina" as const, valor: o.pagina } } : {}) })),
          },
        },
      ],
    })),
  };
  return montarTodas(doc, ABNT.perfil);
}

describe("o cartão da citação", () => {
  it("diz o autor, o ano e o título da obra", () => {
    const livros = [obra("a", "Silva", 2019, "Psicologia das ruas")];
    const [m] = montar(livros, [{ obras: [{ referencia: "a" }] }]);
    expect(conteudoDoCartao(m, livros)).toEqual({ obras: [{ autores: expect.stringContaining("Silva"), ano: "2019", titulo: "Psicologia das ruas" }], mais: 0, avisos: [] });
  });

  it("mostra a letra do ano quando a citação a mostra (2020a)", () => {
    const livros = [obra("a", "Lima", 2020, "Primeiro livro"), obra("b", "Lima", 2020, "Segundo livro")];
    const montadas = montar(livros, [{ obras: [{ referencia: "a" }] }, { obras: [{ referencia: "b" }] }]);
    const anos = montadas.map((m) => conteudoDoCartao(m, livros)?.obras[0].ano);
    expect(anos).toEqual(["2020a", "2020b"]);
  });

  it("segue a ordem em que o texto da citação escreve as obras (a ABNT põe em ordem alfabética)", () => {
    const livros = [obra("z", "Zeni", 2001, "Último"), obra("a", "Abreu", 2002, "Primeiro")];
    const [m] = montar(livros, [{ obras: [{ referencia: "z" }, { referencia: "a" }] }]);
    expect(m.pedacos.map((p) => p.texto).join("").toLowerCase().indexOf("abreu")).toBeLessThan(m.pedacos.map((p) => p.texto).join("").toLowerCase().indexOf("zeni"));
    expect(conteudoDoCartao(m, livros)!.obras.map((o) => o.titulo)).toEqual(["Primeiro", "Último"]);
  });

  it("avisa quando a citação direta está sem página", () => {
    const livros = [obra("a", "Silva", 2019, "Psicologia das ruas")];
    const [m] = montar(livros, [{ obras: [{ referencia: "a" }], direta: true }]);
    const c = conteudoDoCartao(m, livros)!;
    expect(c.avisos.join(" ")).toMatch(/sem página/);
    expect(c.obras).toHaveLength(1);
  });

  it("uma citação de várias obras põe as primeiras e diz quantas ficaram de fora", () => {
    const livros = ["a", "b", "c", "d", "e"].map((id, i) => obra(id, `Autor${"abcde"[i]}`, 2000 + i, `Título ${id}`));
    const [m] = montar(livros, [{ obras: livros.map((l) => ({ referencia: l.id })) }]);
    const c = conteudoDoCartao(m, livros)!;
    expect(c.obras).toHaveLength(OBRAS_NO_CARTAO);
    expect(c.mais).toBe(2);
    // Várias obras: sem letra no ano (a letra é de uma obra só).
    expect(c.obras.every((o) => /^\d{4}$/.test(o.ano))).toBe(true);
  });

  it("uma obra apagada fica só com o aviso", () => {
    const livros = [obra("a", "Silva", 2019, "Psicologia das ruas")];
    const [m] = montar(livros, [{ obras: [{ referencia: "apagada" }] }]);
    const c = conteudoDoCartao(m, livros)!;
    expect(c.obras).toEqual([]);
    expect(c.avisos.length).toBeGreaterThan(0);
  });

  it("sem citação montada (o texto ainda não foi calculado), não há cartão", () => {
    expect(conteudoDoCartao(undefined, [])).toBeNull();
  });
});

describe("o cartão de uma citação numérica (14b-2)", () => {
  const livros = [obra("a", "Silva", 2019, "Psicologia das ruas"), obra("b", "Lima", 2018, "Outro livro")];
  const numerica = (forma: string) => normaDoTrabalho(conferirModelos(MODELOS).find((x) => x.arquivo === "abnt.txt")!.resolvido!, ESTILOS, { "sistema de chamada": "numérico", "citação, forma do número": forma });
  const montarNumerica = (forma: string, citacoes: Array<Array<{ referencia: string; pagina?: string }>>) => {
    const doc: Documento = {
      ...documentoVazio(),
      referencias: livros,
      blocos: citacoes.map((obras) => ({
        tipo: "paragrafo" as const,
        trechos: [{ citacao: { tipo: "parenteses" as const, obras: obras.map((o) => ({ referencia: o.referencia, ...(o.pagina ? { localizador: { tipo: "pagina" as const, valor: o.pagina } } : {}) })) } }],
      })),
    };
    return montarTodas(doc, numerica(forma).perfil);
  };

  for (const forma of ["entre parênteses", "entre colchetes", "sobrescrito"]) {
    it(`${forma}: o cartão diz qual obra é e o número dela, também com a página`, () => {
      const [um, dois, outraVez] = montarNumerica(forma, [[{ referencia: "a" }], [{ referencia: "b", pagina: "4" }], [{ referencia: "a", pagina: "7" }]]);
      expect(conteudoDoCartao(um, livros)?.obras).toEqual([{ autores: expect.stringContaining("Silva"), ano: "2019", titulo: "Psicologia das ruas", numero: "1" }]);
      expect(conteudoDoCartao(dois, livros)?.obras[0]).toMatchObject({ autores: expect.stringContaining("Lima"), numero: "2" });
      expect(conteudoDoCartao(outraVez, livros)?.obras[0]).toMatchObject({ autores: expect.stringContaining("Silva"), numero: "1" });
    });
  }

  it("uma citação de duas obras não diz qual número é de qual: o cartão lista as obras sem número", () => {
    const [m] = montarNumerica("entre parênteses", [[{ referencia: "a" }, { referencia: "b" }]]);
    const c = conteudoDoCartao(m, livros)!;
    expect(c.obras).toHaveLength(2);
    expect(c.obras.every((o) => o.numero === undefined)).toBe(true);
  });

  it("no autor e data, o cartão não tem número", () => {
    const [m] = montar(livros, [{ obras: [{ referencia: "a" }] }]);
    expect(conteudoDoCartao(m, livros)?.obras[0].numero).toBeUndefined();
  });
});
