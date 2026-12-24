import { describe, expect, it } from "vitest";
import type { GuardaDaBiblioteca } from "../arquivos/armazenamento";
import type { Referencia } from "../documento/modelo";
import { escreverBiblioteca, lerBiblioteca, VERSAO_DA_BIBLIOTECA } from "./arquivo";
import { apagarDaBiblioteca, BIBLIOTECA_VAZIA, cadastrarNaBiblioteca, destinoDoCodigo, juntarNaBiblioteca, mudarNaBiblioteca, type Biblioteca } from "./biblioteca";
import { criarLojaDaBiblioteca } from "./guardada";
import { juntarAsBibliotecas } from "./juntar-de-fora";

const livro = (titulo: string, ano = 2019): Referencia => ({ id: titulo, tipo: "livro", autores: [{ sobrenome: "Silva", prenomes: "João" }], titulo, cidade: "São Paulo", editora: "Ática", data: { ano } });
const dia = (n: number) => `2026-12-${String(n).padStart(2, "0")}T12:00:00.000Z`;
const por = (b: Biblioteca, titulo: string) => cadastrarNaBiblioteca(b, livro(titulo), dia(1)).biblioteca;
const codigo = (b: Biblioteca, titulo: string) => b.obras.find((o) => o.obra.titulo === titulo)!.codigo;
const titulos = (b: Biblioteca) => b.obras.map((o) => o.obra.titulo).sort();
const mudar = (b: Biblioteca, c: string, titulo: string, quando: number) => mudarNaBiblioteca(b, c, livro(titulo), dia(quando));
const abre = (b: Biblioteca) => expect(lerBiblioteca(escreverBiblioteca(b))).toMatchObject({ ok: true });

describe("a biblioteca mudou nos dois computadores (R17a)", () => {
  const base = por(por(por(BIBLIOTECA_VAZIA, "A"), "B"), "C");
  const [a, b, c] = ["A", "B", "C"].map((t) => codigo(base, t));

  it("o que cada lado cadastrou fica, e o que um só mudou ou apagou vale", () => {
    const nossa = apagarDaBiblioteca(por(base, "Daqui"), a);
    const deles = mudar(por(base, "De lá"), b, "B corrigido", 5);
    const juntas = juntarAsBibliotecas(base, nossa, deles);
    expect(titulos(juntas)).toEqual(["B corrigido", "C", "Daqui", "De lá"]);
    expect(juntas.apagadas).toEqual([a]);
    expect(titulos(juntarAsBibliotecas(base, deles, nossa))).toEqual(titulos(juntas));
    abre(juntas);
  });

  it("a mesma obra mudada nos dois fica com a mudança mais nova, e numa revisão que nenhum trabalho viu", () => {
    const juntas = juntarAsBibliotecas(base, mudar(base, a, "A aqui", 5), mudar(base, a, "A lá", 6));
    expect(titulos(juntas)).toEqual(["A lá", "B", "C"]);
    expect(juntas.obras.find((o) => o.codigo === a)!.revisao).toBe(base.obras[0].revisao + 2);
  });

  it("a obra apagada de um lado e mudada do outro fica, e não consta mais como apagada", () => {
    for (const [x, y] of [[apagarDaBiblioteca(base, a), mudar(base, a, "A lá", 6)], [mudar(base, a, "A lá", 6), apagarDaBiblioteca(base, a)]]) {
      const juntas = juntarAsBibliotecas(base, x, y);
      expect(titulos(juntas)).toEqual(["A lá", "B", "C"]);
      expect(juntas.apagadas).toBeUndefined();
      abre(juntas);
    }
  });

  it("as juntadas dos dois lados: sem cadeia, sem volta, e a que recebeu a outra fica", () => {
    const emCadeia = juntarAsBibliotecas(base, juntarNaBiblioteca(base, a, b, dia(5)), juntarNaBiblioteca(base, b, c, dia(5)));
    expect(titulos(emCadeia)).toEqual(["C"]);
    expect(emCadeia.juntadas).toEqual({ [a]: c, [b]: c });
    const aoContrario = juntarAsBibliotecas(base, juntarNaBiblioteca(base, a, b, dia(5)), juntarNaBiblioteca(base, b, a, dia(5)));
    expect(titulos(aoContrario)).toEqual(["B", "C"]);
    expect(aoContrario.juntadas).toEqual({ [a]: b });
    const apagada = juntarAsBibliotecas(base, juntarNaBiblioteca(base, a, b, dia(5)), apagarDaBiblioteca(base, b));
    expect(destinoDoCodigo(apagada, a)).toMatchObject({ tipo: "obra", obra: { codigo: b } });
    for (const x of [emCadeia, aoContrario, apagada]) abre(x);
  });

  // O outro computador gravou antes de o OneDrive levar a ele o que este já tinha gravado: a base tem mais do que ele viu.
  it("o que já foi gravado aqui e o outro computador nunca viu não se perde: a obra nova, a correção, a apagada e a juntada", () => {
    const deles = por(base, "De lá");
    const conferir = (gravada: Biblioteca, esperados: string[]) => {
      const juntas = juntarAsBibliotecas(gravada, por(gravada, "Nova"), deles);
      expect(titulos(juntas)).toEqual([...esperados, "De lá", "Nova"].sort());
      abre(juntas);
      return juntas;
    };
    conferir(por(base, "X"), ["A", "B", "C", "X"]);
    const corrigida = mudar(base, a, "A corrigido", 5);
    // A que ficou não ganha uma revisão à toa: os trabalhos que já a têm não mudam.
    expect(conferir(corrigida, ["A corrigido", "B", "C"]).obras.find((o) => o.codigo === a)!.revisao).toBe(corrigida.obras.find((o) => o.codigo === a)!.revisao);
    expect(conferir(apagarDaBiblioteca(base, a), ["B", "C"]).apagadas).toEqual([a]);
    expect(conferir(juntarNaBiblioteca(base, a, b, dia(5)), ["B", "C"]).juntadas).toEqual({ [a]: b });
  });

  it("a obra que o “Desfazer” do colar tirou aqui não volta do arquivo", () => {
    const semA = { ...base, obras: base.obras.filter((o) => o.codigo !== a) };
    expect(titulos(juntarAsBibliotecas(base, semA, por(base, "De lá")))).toEqual(["B", "C", "De lá"]);
  });

  it("sem saber como era antes, fica tudo dos dois", () => {
    expect(titulos(juntarAsBibliotecas(null, por(BIBLIOTECA_VAZIA, "Daqui"), base))).toEqual(["A", "B", "C", "Daqui"]);
  });
});

describe("a gravação quando o arquivo mudou por fora (R17a)", () => {
  /** Como o programa: não grava por cima do que mudou por fora; devolve o texto e passa a conhecê-lo. */
  const disco = (inicial: string) => {
    const d = { texto: inicial, conhecido: "", dias: [] as string[] };
    const guarda: GuardaDaBiblioteca = {
      ler: async () => (d.conhecido = d.texto),
      salvar: async (t, dia) => {
        d.dias.push(dia);
        if (d.texto !== d.conhecido && d.texto !== t) return (d.conhecido = d.texto);
        d.texto = d.conhecido = t;
        return null;
      },
      guardarEstragada: async () => "",
    };
    return { d, loja: criarLojaDaBiblioteca(guarda) };
  };
  const cadastrar = (loja: ReturnType<typeof disco>["loja"], titulo: string) => loja.mudar((x) => ({ biblioteca: por(x, titulo), valor: null }));
  const noDisco = (t: string) => {
    const l = lerBiblioteca(t);
    return l.ok ? titulos(l.biblioteca) : l.erro;
  };

  it("junta as duas, grava o resultado e mostra na tela", async () => {
    const base = por(BIBLIOTECA_VAZIA, "A");
    const { d, loja } = disco(escreverBiblioteca(base));
    await loja.carregar();
    d.texto = escreverBiblioteca(por(base, "De lá"));
    const vistas: string[][] = [];
    loja.ouvir((x) => vistas.push(titulos(x)));
    cadastrar(loja, "Daqui");
    await loja.gravando();
    expect(noDisco(d.texto)).toEqual(["A", "Daqui", "De lá"]);
    expect(vistas.at(-1)).toEqual(["A", "Daqui", "De lá"]);
    expect(loja.erroAoGravar()).toBeNull();
    expect(d.dias[0]).toMatch(/^\d{4}-\d\d-\d\d$/);
    // A próxima mudança de fora parte do que ficou agora: a obra apagada lá não volta.
    d.texto = escreverBiblioteca(apagarDaBiblioteca(loja.atual()!, codigo(loja.atual()!, "A")));
    cadastrar(loja, "Mais uma");
    await loja.gravando();
    expect(noDisco(d.texto)).toEqual(["Daqui", "De lá", "Mais uma"]);
  });

  it("não grava por cima da biblioteca de um programa mais novo, e diz por quê", async () => {
    const { d, loja } = disco(escreverBiblioteca(por(BIBLIOTECA_VAZIA, "A")));
    await loja.carregar();
    const nova = JSON.stringify({ formato: "apud-biblioteca", versao: VERSAO_DA_BIBLIOTECA + 1, obras: [] });
    d.texto = nova;
    cadastrar(loja, "Daqui");
    await loja.gravando();
    expect(d.texto).toBe(nova);
    expect(loja.estado()).toMatchObject({ tipo: "indisponivel" });
    expect(await loja.gravarAoSair()).toContain("versão mais nova");
  });

  it("a de fora estragada: a daqui, inteira, é gravada", async () => {
    const { d, loja } = disco(escreverBiblioteca(por(BIBLIOTECA_VAZIA, "A")));
    await loja.carregar();
    d.texto = "{ pela metade";
    cadastrar(loja, "Daqui");
    await loja.gravando();
    expect(noDisco(d.texto)).toEqual(["A", "Daqui"]);
  });
});
