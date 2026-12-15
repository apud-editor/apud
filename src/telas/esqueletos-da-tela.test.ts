// Etapa 16d: a loja dos esqueletos (os do Apud e os da pessoa), o menu Inserir e o Novo trabalho com esqueleto.

import { beforeEach, describe, expect, it, vi } from "vitest";
import { esqueletosDoNavegador } from "../arquivos/armazenamento";
import { esqueletosDoApud } from "../esqueletos/disponiveis";
import { blocosDoEsqueleto, esqueletoDoTrabalho } from "../esqueletos/esqueleto";
import { textoDe } from "../documento/lista";
import type { Bloco } from "../documento/modelo";
import { LojaDeEsqueletos, problemaDoNomeDoEsqueleto } from "./esqueletos-disponiveis";
import { montarMenus, type ContextoDosMenus } from "./menus";
import { trabalhoNovo } from "./trabalho";
import { carregarModelo } from "../../scripts/prova-lib";

class Memoria {
  private dados = new Map<string, string>();
  getItem = (k: string) => this.dados.get(k) ?? null;
  setItem = (k: string, v: string) => void this.dados.set(k, v);
  removeItem = (k: string) => void this.dados.delete(k);
  keys = () => [...this.dados.keys()];
}

const titulo = (t: string, dica?: string): Bloco => ({ tipo: "titulo", nivel: 1, trechos: [{ texto: t }], ...(dica ? { dica } : {}) });
const vazio: Bloco = { tipo: "paragrafo", trechos: [] };

describe("a loja dos esqueletos (16d)", () => {
  let loja: LojaDeEsqueletos;
  beforeEach(() => {
    const m = new Memoria();
    (globalThis as { localStorage?: unknown }).localStorage = new Proxy(m, { ownKeys: () => m.keys(), getOwnPropertyDescriptor: () => ({ enumerable: true, configurable: true }) });
    loja = new LojaDeEsqueletos(esqueletosDoNavegador(), esqueletosDoApud);
  });

  it("começa com os sete do Apud e nenhum da pessoa", async () => {
    const e = await loja.carregar();
    expect(e.doApud).toHaveLength(7);
    expect(e.daPessoa).toEqual([]);
  });

  it("guarda os títulos e as orientações do trabalho, avisa quem ouve e apaga", async () => {
    const r = esqueletoDoTrabalho([titulo("Contexto", "Diga onde e quando."), vazio, titulo("Achados"), vazio], "Meu estudo");
    if ("erro" in r) throw new Error(r.erro);
    const ouvido = vi.fn();
    loja.ouvir(ouvido);
    const guardado = await loja.criar(r.esqueleto);
    expect(guardado.daPessoa).toBe(true);
    expect(guardado.esqueleto.nome).toBe("Meu estudo");
    expect(ouvido).toHaveBeenCalled();
    const lidos = await loja.carregar();
    expect(lidos.daPessoa.map((e) => e.esqueleto.nome)).toEqual(["Meu estudo"]);
    const blocos = blocosDoEsqueleto(lidos.daPessoa[0].esqueleto);
    expect(blocos.filter((b) => b.tipo === "titulo").map((b) => (b.tipo === "titulo" ? b.dica : null))).toEqual(["Diga onde e quando.", undefined]);
    await loja.apagar(guardado);
    expect((await loja.carregar()).daPessoa).toEqual([]);
  });

  it("não apaga um esqueleto que vem no Apud", async () => {
    const [primeiro] = (await loja.carregar()).doApud;
    await expect(loja.apagar(primeiro)).rejects.toThrow(/seus/);
  });

  it("recusa nome vazio e nome repetido (sem diferença entre maiúsculas e minúsculas)", async () => {
    const e = await loja.carregar();
    expect(problemaDoNomeDoEsqueleto("   ", e)).toMatch(/nome/);
    const nomeDoApud = e.doApud[0].esqueleto.nome;
    expect(problemaDoNomeDoEsqueleto(nomeDoApud.toUpperCase(), e)).toMatch(/Já existe/);
    expect(problemaDoNomeDoEsqueleto("Um nome novo", e)).toBeUndefined();
  });
});

describe("o menu Inserir (16d)", () => {
  const nada = () => {};
  const base = (p: Partial<ContextoDosMenus>): ContextoDosMenus => ({
    norma: "abnt",
    modelos: [{ id: "abnt", nome: "ABNT", grupo: "apud" }],
    temaEscolhido: "sistema",
    painelAberto: null,
    estruturaRecolhida: false,
    verElementos: false,
    modoFoco: false,
    aoAlternarEstrutura: nada,
    aoAlternarVerElementos: nada,
    aoAlternarModoFoco: nada,
    podeCitar: true,
    exportando: false,
    temEscolhasDoAutor: false,
    aoVoltar: nada,
    aoExportar: nada,
    aoAbrirConfiguracoes: nada,
    aoAdicionarAAbertura: nada,
    aoEscolherTema: nada,
    aoTrocarNorma: nada,
    aoAlternarPainel: nada,
    desfazer: nada,
    refazer: nada,
    colar: nada,
    inserir: nada,
    ...p,
  });
  const idsDoInserir = (p: Partial<ContextoDosMenus>) => {
    const inserir = montarMenus(base(p)).find((m) => m.id === "inserir");
    return (inserir?.itens ?? []).map((i) => i.id);
  };

  it("tem Esqueleto… e Salvar como esqueleto… quando a tela dá o que fazer", () => {
    const ids = idsDoInserir({ aoEscolherEsqueleto: nada, aoSalvarComoEsqueleto: nada });
    expect(ids).toContain("esqueleto");
    expect(ids).toContain("salvar-como-esqueleto");
  });

  it("não tem nenhum dos dois sem isso", () => {
    const ids = idsDoInserir({});
    expect(ids).not.toContain("esqueleto");
    expect(ids).not.toContain("salvar-como-esqueleto");
  });
});

describe("o Novo trabalho com esqueleto (16d)", () => {
  it("o trabalho começa com as seções do esqueleto; sem esqueleto, como sempre", () => {
    const [artigo] = esqueletosDoApud().filter((e) => e.esqueleto.nome.toLowerCase().includes("artigo"));
    const modelo = carregarModelo("abnt.txt");
    const dados = { tipo: "artigo" as const, idioma: "pt-BR", titulo: "T", autores: ["Ana"], ano: 2026 };
    const com = trabalhoNovo({ dados, resumo: null, esqueleto: artigo.esqueleto }, modelo);
    expect(textoDe(com.documento).some((b) => b.tipo === "titulo" && b.dica)).toBe(true);
    const sem = trabalhoNovo({ dados, resumo: null }, modelo);
    expect(textoDe(sem.documento).some((b) => b.tipo === "titulo")).toBe(false);
  });
});
