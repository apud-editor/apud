// As peças da Abertura na lista de inserir (R8c, linha 58): a fonte é a mesma do "+ Adicionar".

import { describe, expect, it } from "vitest";
import { aberturaVazia, type Abertura } from "../documento/modelo";
import { carregarModelo } from "../../scripts/prova-lib";
import { opcoesDeAdicionar } from "./abertura";
import { pecasDaAbertura } from "./pecas-da-abertura";
import { buscarBlocos } from "../editor/blocos";
import { pecasDaBarra } from "../editor/lista-de-inserir";

const abnt = carregarModelo("abnt.txt");
const abertura = (parcial: Partial<Abertura>): Abertura => ({ ...aberturaVazia(), ...parcial });

describe("as peças da Abertura na lista de inserir", () => {
  it("têm a mesma fonte do “+ Adicionar”: cada opção que dá para pôr vira uma linha, na ordem da norma", () => {
    const a = abertura({ blocos: [{ tipo: "capa" }] });
    const pecas = pecasDaAbertura(a, abnt);
    const doMenu = pecas.filter((p) => p.onde !== "barra");
    const opcoes = opcoesDeAdicionar(a, abnt);
    // Uma linha do menu por opção (o Resumo e a Lista de ilustrações, uma linha só cada), mais a capa que já existe.
    expect(doMenu.map((p) => p.rotulo.replace("…", ""))).toEqual(["Capa", ...opcoes.map((o) => o.rotulo)]);
    expect(doMenu[0]).toMatchObject({ irAte: true, pedido: { acao: "ir", indice: 0 } });
    expect(doMenu.find((p) => p.rotulo === "Dedicatória")?.pedido).toEqual({ acao: "adicionar", tipo: "dedicatoria" });
  });

  it("o Resumo e a Lista de ilustrações: uma linha que abre as escolhas no menu; uma linha para cada escolha na “/”", () => {
    const a = abertura({ blocos: [{ tipo: "resumo", idioma: "pt-BR", paragrafos: [], palavrasChave: [] }] });
    const pecas = pecasDaAbertura(a, abnt);
    expect(pecas.find((p) => p.rotulo === "Resumo…")).toMatchObject({ onde: "menu", pedido: { acao: "escolher", segunda: "idiomas" } });
    expect(pecas.find((p) => p.rotulo === "Lista de ilustrações…")).toMatchObject({ onde: "menu", pedido: { acao: "escolher", segunda: "listas" } });
    const resumos = pecas.filter((p) => p.onde === "barra" && p.id.startsWith("abertura:resumo"));
    expect(resumos.map((p) => p.rotulo)).toContain("Resumo (Inglês)");
    expect(resumos.find((p) => p.rotulo === "Resumo (Português)")).toMatchObject({ irAte: true, pedido: { acao: "ir", indice: 0 } });
    expect(resumos.find((p) => p.rotulo === "Resumo (Inglês)")?.pedido).toMatchObject({ acao: "adicionar", tipo: "resumo", idioma: "en" });
    expect(resumos.find((p) => p.rotulo === "Resumo em outro idioma…")?.pedido).toEqual({ acao: "outro-idioma" });
    expect(pecas.find((p) => p.id === "abertura:listaDeIlustracoes:todas")).toMatchObject({ onde: "barra", pedido: { acao: "adicionar", tipo: "listaDeIlustracoes" } });
  });

  it("os ids não se repetem", () => {
    const ids = pecasDaAbertura(abertura({}), abnt).map((p) => p.id);
    expect(new Set(ids).size).toBe(ids.length);
  });

  it("na “/”, quem tem o nome começado pelo que se escreveu vem antes de quem só o acha por outra palavra (R8h: “/folha” trazia a Página em branco primeiro)", () => {
    const pecas = pecasDaAbertura(abertura({}), abnt);
    expect(buscarBlocos("folha", pecas)[0].rotulo).toBe("Folha de rosto");
    expect(buscarBlocos("folha", pecas).map((t) => t.rotulo)).toContain("Página em branco");
  });

  it("a “/” só mostra a Abertura para quem escreve o nome", () => {
    const pecas = pecasDaAbertura(abertura({}), abnt);
    expect(pecasDaBarra(pecas, "")).toEqual([]);
    expect(pecasDaBarra(pecas, "t")).toEqual([]);
    expect(pecasDaBarra(pecas, "resumo").map((p) => p.rotulo)).toContain("Resumo (Inglês)");
    expect(pecasDaBarra(pecas, "resumo").every((p) => p.onde !== "menu")).toBe(true);
    expect(pecasDaBarra(pecas, "capa").map((p) => p.rotulo)).toEqual(["Capa"]);
    expect(pecasDaBarra(pecas, "sumário").map((p) => p.rotulo)).toEqual(["Sumário"]);
    expect(pecasDaBarra(pecas, "xyz")).toEqual([]);
  });
});
