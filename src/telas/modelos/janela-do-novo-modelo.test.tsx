// @vitest-environment jsdom
// A janela "Novo modelo…" (R11a, de volta por decisão do Francisco em 21/12/2026): as bases na ordem, "Como citar" de
// cada base, o Em branco que pede o estilo da revista, e o modelo que ela entrega para gravar (de que base vem e com que
// forma de citar). Quem grava e abre o Editor é a tela Modelos (tela-modelos.test.tsx).

import { readFileSync } from "node:fs";
import { join } from "node:path";
import { brotliDecompressSync } from "node:zlib";
import { act } from "react";
import { describe, expect, it, vi } from "vitest";
import { CatalogoDoZotero, type FonteDoCatalogo, type IndiceDoCatalogo } from "../../citacoes/catalogo";
import { escreverArquivoDeModelo, modeloAPartirDe } from "../../modelos/arquivo-de-modelo";
import { conferirModelosDaPessoa } from "../../modelos/da-pessoa";
import { estilosEmbutidos, modeloEmbutido, textosDosModelos } from "../../modelos/embutidos";
import { problemaDoNome } from "../../modelos/galeria";
import { valorEfetivo, porCimaDe } from "../../modelos/herdar";
import type { Modelo, ModeloResolvido } from "../../modelos/tipos";
import { montagem } from "../../pecas/montar-no-teste";
import { estiloDeArquivo } from "../estilo-da-revista";
import { JanelaDoNovoModelo } from "./JanelaDoNovoModelo";
import { basesDoNovoModelo, DA_BASE, DA_REVISTA, ERRO_SEM_ESTILO, formaNaBaseNova, formasDaBase, modeloNovo } from "./novo-modelo";

vi.setConfig({ testTimeout: 60_000 });

const raiz = join(import.meta.dirname, "..", "..", "..");
const indice = JSON.parse(readFileSync(join(raiz, "public", "catalogo", "indice.json"), "utf8")) as IndiceDoCatalogo;
const pacote = new Uint8Array(readFileSync(join(raiz, "public", "catalogo", "estilos.bin")));
const fonte: FonteDoCatalogo = { indice: async () => "", pacote: async () => pacote, descomprimir: async (b) => new Uint8Array(brotliDecompressSync(b)) };
const catalogo = new CatalogoDoZotero(indice, fonte);
const abrirCatalogo = async () => catalogo;

const abnt = modeloEmbutido("ABNT");
const apa = modeloEmbutido("APA");
const emBranco = modeloEmbutido("Em branco");
const daPessoa = conferirModelosDaPessoa(textosDosModelos(), [
  { nome: "Zeta.apudmodelo", conteudo: escreverArquivoDeModelo(modeloAPartirDe(abnt, "Zeta", { codigo: "m-777777777777", data: "01/12/2026" })) },
  { nome: "Alfa.apudmodelo", conteudo: escreverArquivoDeModelo(modeloAPartirDe(apa, "Alfa", { codigo: "m-888888888888", data: "01/12/2026" })) },
  { nome: "Quebrado.apudmodelo", conteudo: "{" },
]);
const bases = basesDoNovoModelo([abnt, apa], emBranco, daPessoa);
const alfa = bases.find((b) => b.identificacao.nome === "Alfa")!;

/** O modelo, pela conta que a loja faz ao gravar: por cima da base. */
const somado = (m: Modelo, base: ModeloResolvido) => porCimaDe(base, m);
const sistema = (m: ModeloResolvido) => valorEfetivo(m, "citacoes", "sistema de chamada")?.texto;

describe("a conta da janela", () => {
  it("as bases na ordem: ABNT, APA, Em branco e os modelos da pessoa que abrem, pelo nome", () => {
    expect(bases.map((b) => b.identificacao.nome)).toEqual(["ABNT", "APA", "Em branco", "Alfa", "Zeta"]);
  });

  it("“Como citar” de cada base, com “O de uma revista” no fim; o Em branco só tem a da revista", () => {
    const daAbnt = formasDaBase(abnt);
    expect(daAbnt.formas.at(-1)).toEqual({ id: DA_REVISTA, rotulo: "O de uma revista" });
    expect(daAbnt.formas.map((f) => f.rotulo)).toContain("Numérico (ABNT)");
    expect(daAbnt.padrao).toBe("sistema:autor-data");
    expect(formasDaBase(apa).formas.map((f) => f.rotulo)).not.toContain("Numérico (APA)");
    expect(formasDaBase(emBranco)).toEqual({ formas: [{ id: DA_REVISTA, rotulo: "O de uma revista" }], padrao: DA_REVISTA });
    // Uma base sem formas para escolher (comoCitar não devolve nada): "O da base" e "O de uma revista".
    const semEstilo = { ...emBranco, identificacao: { ...emBranco.identificacao, nome: "Sem estilo" } };
    expect(formasDaBase(semEstilo).formas.map((f) => f.rotulo)).toEqual(["O da base", "O de uma revista"]);
    expect(formasDaBase(semEstilo).padrao).toBe(DA_BASE);
  });

  it("trocar a base: a forma que a base nova não tem volta para o padrão dela; a revista fica", () => {
    expect(formaNaBaseNova("sistema:numérico", apa)).toBe(formasDaBase(apa).padrao);
    expect(formaNaBaseNova("sistema:numérico", abnt)).toBe("sistema:numérico");
    expect(formaNaBaseNova(DA_REVISTA, apa)).toBe(DA_REVISTA);
  });

  it("o modelo vem da base certa (ABNT, APA, um modelo da pessoa)", () => {
    for (const base of [abnt, apa, alfa]) {
      const m = modeloNovo("  Novo   modelo ", base, formasDaBase(base).padrao, null, estilosEmbutidos());
      if (typeof m === "string") throw new Error(m);
      expect(m.identificacao.nome).toBe("Novo modelo");
      expect(m.identificacao.herdaDe?.nome).toBe(base.identificacao.nome);
      expect(somado(m, base).cadeia.map((c) => c.nome)).toEqual([...base.cadeia.map((c) => c.nome), "Novo modelo"]);
    }
  });

  it("a forma igual à da base não grava nada; a diferente fica gravada no modelo", () => {
    const igual = modeloNovo("Igual", abnt, "sistema:autor-data", null, estilosEmbutidos());
    if (typeof igual === "string") throw new Error(igual);
    expect(igual.diferencas.size).toBe(0);
    const numerico = modeloNovo("Numérico", abnt, "sistema:numérico", null, estilosEmbutidos());
    if (typeof numerico === "string") throw new Error(numerico);
    expect(numerico.diferencas.get("citacoes")?.get("sistema de chamada")).toBeTruthy();
    expect(sistema(somado(numerico, abnt))).toBe("numérico");
    const pronto = formasDaBase(abnt).formas.find((f) => f.id.startsWith("estilo:"))!;
    const comPronto = modeloNovo("Pronto", abnt, pronto.id, null, estilosEmbutidos());
    if (typeof comPronto === "string") throw new Error(comPronto);
    expect(comPronto.diferencas.get("citacoes")?.has("estilo csl")).toBe(true);
  });

  it("o Em branco (e a revista em qualquer base) pede o estilo; com ele, o modelo leva o estilo", async () => {
    expect(modeloNovo("Sem estilo", emBranco, DA_REVISTA, null, estilosEmbutidos())).toBe(ERRO_SEM_ESTILO);
    expect(modeloNovo("Sem estilo", abnt, DA_REVISTA, null, estilosEmbutidos())).toBe(ERRO_SEM_ESTILO);
    const r = await estiloDeArquivo("apa.csl", readFileSync(join(raiz, "testes", "estilos", "apa.csl"), "utf8"), catalogo);
    if (!r.ok) throw new Error(r.erro);
    const m = modeloNovo("Só o estilo", emBranco, DA_REVISTA, r.escolhido, estilosEmbutidos());
    if (typeof m === "string") throw new Error(m);
    expect(somado(m, emBranco).cadeia.map((c) => c.nome)).toEqual(["Em branco", "Só o estilo"]);
    expect(m.estilos).toHaveLength(1);
    expect(m.diferencas.get("citacoes")?.has("estilo csl")).toBe(true);
  });
});

describe("a janela", () => {
  const m = montagem();
  const dialogo = () => document.querySelector<HTMLElement>('[role="dialog"]')!;
  const grupo = (nome: string) => dialogo().querySelector<HTMLElement>(`[role="radiogroup"][aria-label="${nome}"]`)!;
  const nomes = (nome: string) => Array.from(grupo(nome).querySelectorAll(".ap-escolha-descrita__nome")).map((n) => n.textContent);
  const marcada = (nome: string) => grupo(nome).querySelector('[aria-checked="true"]')?.textContent;
  const opcao = (g: string, rotulo: string) => Array.from(grupo(g).querySelectorAll<HTMLElement>('[role="radio"]')).find((r) => r.querySelector(".ap-escolha-descrita__nome")?.textContent === rotulo)!;
  const botao = (nome: string) => Array.from(dialogo().querySelectorAll<HTMLButtonElement>("button")).find((b) => b.textContent?.trim() === nome)!;
  const escrever = (valor: string) =>
    act(async () => {
      const campo = dialogo().querySelector<HTMLInputElement>('input[aria-label="Nome do modelo"]')!;
      Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value")!.set!.call(campo, valor);
      campo.dispatchEvent(new Event("input", { bubbles: true }));
    });

  const abrir = async (baseInicial = abnt) => {
    const aoCriar = vi.fn(async () => {});
    await m.desenhar(<JanelaDoNovoModelo bases={bases} baseInicial={baseInicial} problema={(n) => problemaDoNome(n, ["ABNT", "APA"], ["Alfa", "Zeta"])} aoCriar={aoCriar} aoCancelar={() => {}} abrirCatalogo={abrirCatalogo} />);
    return aoCriar;
  };

  it("de cima para baixo: o nome, “Vem de” e “Como citar”; sem a frase de explicação; Cancelar, Só criar e Criar e editar", async () => {
    await abrir();
    const rotulos = Array.from(dialogo().querySelectorAll(".tm-novo__rotulo")).map((r) => r.textContent);
    expect(rotulos).toEqual(["Nome do modelo", "Vem de", "Como citar"]);
    expect(nomes("Vem de")).toEqual(["ABNT", "APA", "Em branco", "Alfa", "Zeta"]);
    expect(grupo("Vem de").textContent).toContain("sem estilo das referências");
    expect(marcada("Vem de")).toBe("ABNT");
    expect(marcada("Como citar")).toBe("Autor e data (ABNT)");
    expect(nomes("Como citar").at(-1)).toBe("O de uma revista");
    expect(dialogo().querySelector("p:not([role])")).toBeNull();
    expect(Array.from(dialogo().querySelectorAll(".ap-janela__acoes button")).map((b) => b.textContent)).toEqual(["Cancelar", "Só criar", "Criar e editar"]);
    expect(botao("Criar e editar").getAttribute("data-variante")).toBe("principal");
  });

  it("aberta por um modelo do Apud, ele vem marcado, com a forma de citar dele", async () => {
    await abrir(apa);
    expect(marcada("Vem de")).toBe("APA");
    expect(marcada("Como citar")).toBe(formasDaBase(apa).formas.find((f) => f.id === formasDaBase(apa).padrao)!.rotulo);
  });

  it("trocar a base troca “Como citar”; a forma que a base nova não tem volta para o padrão", async () => {
    await abrir();
    await m.clicar(opcao("Como citar", "Numérico (ABNT)"));
    expect(marcada("Como citar")).toBe("Numérico (ABNT)");
    await m.clicar(opcao("Vem de", "APA"));
    expect(nomes("Como citar")).not.toContain("Numérico (ABNT)");
    expect(marcada("Como citar")).toBe(formasDaBase(apa).formas.find((f) => f.id === formasDaBase(apa).padrao)!.rotulo);
  });

  it("o Em branco só tem “O de uma revista”, já escolhida, com a busca de estilos; criar sem estilo mostra o erro", async () => {
    const aoCriar = await abrir();
    await m.clicar(opcao("Vem de", "Em branco"));
    expect(nomes("Como citar")).toEqual(["O de uma revista"]);
    expect(marcada("Como citar")).toBe("O de uma revista");
    expect(dialogo().querySelector('input[aria-label*="revista" i], input[type="search"]')).not.toBeNull();
    await escrever("Revista sem estilo");
    await m.clicar(botao("Criar e editar"));
    expect(dialogo().textContent).toContain(ERRO_SEM_ESTILO);
    expect(aoCriar).not.toHaveBeenCalled();
  });

  it("“Só criar” e “Criar e editar” entregam o modelo, com ou sem o Editor", async () => {
    for (const [rotulo, editar] of [["Só criar", false], ["Criar e editar", true]] as const) {
      const aoCriar = await abrir();
      await escrever("Faculdade W");
      await m.clicar(opcao("Vem de", "Alfa"));
      await m.clicar(botao(rotulo));
      const chamadas = aoCriar.mock.calls as unknown as [Modelo, boolean][];
      expect(chamadas).toHaveLength(1);
      expect(chamadas[0][1]).toBe(editar);
      expect(chamadas[0][0].identificacao.herdaDe?.nome).toBe("Alfa");
      m.desmontar();
    }
  });
});
