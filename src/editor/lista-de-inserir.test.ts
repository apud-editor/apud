// R6b (M-20, M-69): o “Inserir ▾”, o menu Inserir do cabeçalho e a “/” mostram a mesma lista.
import { describe, expect, it } from "vitest";
import { getSchema } from "@tiptap/core";
import { Node as NoPM } from "@tiptap/pm/model";
import { EditorState } from "@tiptap/pm/state";
import { editorDosBlocos } from "../documento/tiptap";
import { ControleDaBarra, extensoesDoApud } from "./extensoes";
import { GRUPOS_DE_INSERIR, ITENS_DE_INSERIR, itensDoMenuDeInserir, jaExistem } from "./lista-de-inserir";
import { buscarBlocos, TIPOS_DE_BLOCO } from "./blocos";
import { aberturaVazia } from "../documento/modelo";
import { modeloEmbutido } from "../modelos/embutidos";
import { filtrarItens } from "../pecas/Menu";
import { pecasDaAbertura } from "../telas/pecas-da-abertura";

const esquema = getSchema(extensoesDoApud(new ControleDaBarra()));

describe("a lista de Inserir", () => {
  it("tem os três grupos da ficha, na ordem, e todo item pertence a um grupo", () => {
    expect(GRUPOS_DE_INSERIR.map((g) => g.rotulo)).toEqual(["Texto", "Tabelas e figuras", "Notas e remissões", "Página", "Partes do trabalho"]);
    for (const i of ITENS_DE_INSERIR) expect(GRUPOS_DE_INSERIR.some((g) => g.id === i.grupo)).toBe(true);
  });

  it("a “/” usa os mesmos itens: cada item de Inserir é um bloco da “/” com o mesmo nome e o mesmo id", () => {
    const daBarra = new Map(TIPOS_DE_BLOCO.map((t) => [t.id, t.rotulo]));
    for (const i of ITENS_DE_INSERIR) expect(daBarra.get(i.id)).toBe(i.rotulo);
  });

  it("a linha marcada vem marcada, e o que já existe e é único mostra “ir até” no lugar do atalho", () => {
    const itens = itensDoMenuDeInserir({ existentes: new Set(["glossario"]), marcado: "tabela", aoEscolher: () => {} });
    const linha = (id: string) => itens.find((i) => i.tipo === "item" && i.id === id) as { marcado?: boolean; irAte?: boolean; atalho?: string };
    expect(linha("tabela").marcado).toBe(true);
    expect(linha("glossario").irAte).toBe(true);
    expect(linha("glossario").atalho).toBeUndefined();
    expect(linha("referencias").irAte).toBeUndefined();
  });

  it("sem poder citar, a citação sai; “somente” deixa só o que a busca achou, e o grupo vazio some", () => {
    const sem = itensDoMenuDeInserir({ podeCitar: false, aoEscolher: () => {} });
    expect(sem.some((i) => i.tipo === "item" && i.id === "citacao-no-texto")).toBe(false);
    const so = itensDoMenuDeInserir({ somente: ["quebra"], aoEscolher: () => {} });
    expect(so.filter((i) => i.tipo === "grupo").map((g) => g.rotulo)).toEqual(["Página"]);
  });

  it("o grupo Abertura (R8c): no fim, só com a Abertura; no menu uma linha por peça e na “/” só o que a busca deixou", () => {
    const pecas = [
      { id: "abertura:capa", rotulo: "Capa", buscas: [], pedido: { acao: "ir" as const, indice: 0 }, irAte: true, onde: "ambos" as const },
      { id: "abertura:resumo", rotulo: "Resumo…", buscas: ["abstract"], pedido: { acao: "escolher" as const, segunda: "idiomas" as const }, onde: "menu" as const },
      { id: "abertura:resumo:en", rotulo: "Resumo (Inglês)", buscas: [], pedido: { acao: "adicionar" as const, tipo: "resumo" as const }, onde: "barra" as const },
    ];
    const escolhidas: string[] = [];
    const montar = (lugar: "menu" | "barra", somente?: string[]) =>
      itensDoMenuDeInserir({ somente, abertura: { pecas, lugar, aoEscolher: (p) => void escolhidas.push(p.id) }, aoEscolher: () => {} });
    const doMenu = filtrarItens(montar("menu"), "");
    expect(doMenu[doMenu.length - 3]).toMatchObject({ tipo: "grupo", rotulo: "Abertura" });
    expect(doMenu.slice(-2).map((i) => i.id)).toEqual(["abertura:capa", "abertura:resumo"]);
    expect(montar("barra", ["abertura:resumo:en"]).map((i) => i.id)).toEqual(["grupo-abertura", "abertura:resumo:en"]);
    expect(doMenu.find((i) => i.id === "abertura:capa")).toMatchObject({ irAte: true });
    expect(itensDoMenuDeInserir({ aoEscolher: () => {} }).some((i) => i.id === "grupo-abertura")).toBe(false);
  });

  it("na busca do Inserir, cada lista e cada idioma se acha pelo nome e vai direto (R27o-1: “lista de fig” dizia “Nada encontrado”)", () => {
    const escolhidas: string[] = [];
    const pecas = pecasDaAbertura(aberturaVazia(), modeloEmbutido("ABNT"));
    const itens = itensDoMenuDeInserir({ abertura: { pecas, lugar: "menu", aoEscolher: (p) => void escolhidas.push(p.id) }, aoEscolher: () => {} });
    const achados = (q: string) => filtrarItens(itens, q).filter((i) => i.tipo === "item");
    expect(achados("lista de fig").map((i) => i.rotulo)).toEqual(["Lista de figuras"]);
    achados("lista de fig")[0].aoEscolher();
    expect(pecas.find((p) => p.id === escolhidas[0])?.pedido).toEqual({ acao: "adicionar", tipo: "listaDeIlustracoes", especie: "Figura" });
    expect(achados("resumo (ing").map((i) => i.rotulo)).toEqual(["Resumo (Inglês)"]);
    // A Figura do texto continua antes das listas, e a linha que só abre as escolhas fica para quem não escreveu nada.
    expect(achados("figura")[0].rotulo).toBe("Figura");
    expect(achados("").map((i) => i.rotulo)).toContain("Lista de ilustrações…");
    expect(achados("").map((i) => i.rotulo)).not.toContain("Lista de figuras");
  });

  it("jaExistem lê a lista de referências e o glossário do texto", () => {
    const e = EditorState.create({ schema: esquema, doc: NoPM.fromJSON(esquema, editorDosBlocos([{ tipo: "paragrafo", trechos: [] }])) });
    expect(jaExistem(e).size).toBe(0);
  });
});

describe("os ícones do menu Inserir (R6n-2: os oito que faltavam, conjunto A escolhido pelo Francisco em 19/12/2026)", () => {
  it("todo item do menu tem ícone (nenhuma linha fica com o vão de quem não tem)", () => {
    expect(ITENS_DE_INSERIR.filter((i) => !i.icone).map((i) => i.rotulo)).toEqual([]);
  });

  it("os oito novos são os que ele escolheu", () => {
    const icone = (id: string) => ITENS_DE_INSERIR.find((i) => i.id === id)?.icone;
    expect(icone("quadro")).toBe("quadro");
    expect(icone("cronograma")).toBe("cronograma");
    expect(icone("epigrafe")).toBe("epigrafe");
    expect(icone("referencia-cruzada")).toBe("referencia-cruzada");
    expect(icone("referencia-da-obra")).toBe("referencia-da-obra");
    expect(icone("marcar-no-indice")).toBe("marcar-no-indice");
    expect(icone("marcar-idioma")).toBe("idioma-do-trecho");
    expect(icone("espaco")).toBe("espaco");
  });

  // R27o-6 (item 51): “/figura” trazia uma dezena de listas da Abertura.
  it("na “/”, as listas de ilustrações vêm numa linha só, no fim; quem escreve o nome de uma vai direto", () => {
    const pecas = pecasDaAbertura(aberturaVazia(), modeloEmbutido("ABNT"));
    const nomes = (busca: string) => buscarBlocos(busca, pecas).map((b) => b.rotulo);
    expect(nomes("figura")[0]).toBe("Figura");
    expect(nomes("figura").filter((n) => n.startsWith("Lista de"))).toEqual(["Lista de ilustrações…"]);
    expect(nomes("figura").at(-1)).toBe("Lista de ilustrações…");
    expect(nomes("grafico")[0]).toBe("Figura");
    expect(nomes("lista de fig")).toEqual(["Lista de figuras"]);
  });
});
