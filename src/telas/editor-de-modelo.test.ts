// O Editor de modelo (4b-6a): o índice, a busca, o "Alterado" e o documento de exemplo.

import { describe, expect, it } from "vitest";
import { carregarModelo, carregarNorma } from "../../scripts/prova-lib";
import { documentoParaTypstComLista } from "../conversor/com-lista";
import { modeloAPartirDe } from "../modelos/arquivo-de-modelo";
import { mudarNoModelo } from "../modelos/editar";
import { porCimaDe } from "../modelos/herdar";
import { painelDoElemento } from "../modelos/painel";
import { alvoDoElemento, buscarRegras, documentoDeExemplo, elementosAlterados, itemDaRegra, MODULOS, nomeNoIndice, REGRAS_DOS_AVISOS } from "./editor-de-modelo";
import { REGRAS_DE_CITACAO } from "../modelos/citacoes";
import { ehTabelaDeIdioma } from "./idiomas-do-modelo";
import { textoSimples } from "../documento/modelo";
import { pecasDe, textoDe } from "../documento/lista";

const abnt = carregarModelo("abnt.txt");
const apa = carregarModelo("apa.txt");
const revista = () => modeloAPartirDe(apa, "Revista X", { codigo: "m-1a2b3c4d", data: "01/12/2026" });

describe("o índice dos 7 módulos", () => {
  it("são os sete módulos do pedido e o H, dos idiomas (3n-4d), na ordem, e cada elemento tem painel na ABNT e na APA (menos os idiomas, que são tabelas)", () => {
    expect(MODULOS.map((m) => `${m.letra} ${m.nome}`)).toEqual(["A Página e tipografia", "B Abertura e paginação", "C Títulos", "D Citações", "E Ilustrações", "F Notas", "G Referências", "H Idiomas"]);
    for (const modelo of [abnt, apa]) {
      for (const m of MODULOS) for (const i of m.itens.filter((x) => !ehTabelaDeIdioma(x.elemento))) expect(() => painelDoElemento(modelo, modelo, i.elemento), `${modelo.identificacao.nome}: ${i.elemento}`).not.toThrow();
    }
    expect(nomeNoIndice("citacaoLonga")).toBe("Citação longa");
    expect(nomeNoIndice("d-ano")).toBe("Ano e página");
  });

  it("toda regra de citação com efeito (menos o estilo, que se troca à parte) está em uma parte só de D ou G (4b-6b)", () => {
    const nasPartes = MODULOS.flatMap((m) => m.itens.filter((i) => i.elemento === "citacoes").flatMap((i) => i.linhas ?? []));
    const comEfeito = REGRAS_DE_CITACAO.filter((r) => r.aplicada && r.nome !== "estilo csl").map((r) => r.nome);
    expect([...nasPartes].sort()).toEqual([...comEfeito].sort());
    expect(new Set(nasPartes).size).toBe(nasPartes.length);
    expect(itemDaRegra("citação, ano")?.id).toBe("d-ano");
    expect(alvoDoElemento("d-avisos")).toMatchObject({ elemento: "citacoes", nome: "Avisos", linhas: [...REGRAS_DOS_AVISOS] });
  });

  it("o fundo da página (3n-4b): uma seção de A, logo depois de Página e margens, com as duas regras da imagem de fundo", () => {
    const a = MODULOS[0]!.itens.map((i) => i.id);
    expect(a.slice(0, 3)).toEqual(["pagina", "a-fundo", "pagina.cabecalho"]);
    expect(nomeNoIndice("a-fundo")).toBe("Fundo da página");
    expect(alvoDoElemento("a-fundo")).toMatchObject({ elemento: "pagina", nome: "Fundo da página", linhas: ["imagem de fundo", "imagem de fundo, tamanho"] });
    // A busca leva à seção nova (a regra também continua em "Página e margens": duas portas para a mesma regra).
    expect(buscarRegras(abnt, abnt, "imagem de fundo").map((r) => `${r.onde} › ${r.rotulo}`)).toContain("A · Fundo da página › Imagem de fundo");
    expect(itemDaRegra("imagem de fundo")?.id).toBe("a-fundo");
    // Muda a regra: a seção acende "Alterado".
    const r = mudarNoModelo(apa, revista(), "pagina", [["imagem de fundo", "só a capa"]]);
    if (!r.ok) throw new Error(r.erro);
    expect(elementosAlterados(apa, porCimaDe(apa, r.modelo)).has("a-fundo")).toBe(true);
  });

  it("a busca acha a regra pelo nome, sem acento, e o elemento pelo nome dele", () => {
    const recuo = buscarRegras(apa, apa, "recuo a esquerda");
    expect(recuo.map((r) => `${r.onde} › ${r.rotulo}`)).toContain("A · Citação longa › Recuo à esquerda");
    expect(recuo.every((r) => r.linha === "recuo à esquerda")).toBe(true);
    const citacao = buscarRegras(apa, apa, "citação longa");
    expect(citacao[0]).toEqual({ elemento: "citacaoLonga", rotulo: "Citação longa", onde: "A · Página e tipografia" });
    expect(buscarRegras(apa, apa, "   ")).toEqual([]);
    // "et al." leva às regras dele (decisão 2), nas citações e nas mudanças por cima do estilo.
    expect(buscarRegras(apa, apa, "et al").map((r) => `${r.onde} › ${r.rotulo}`)).toEqual(
      expect.arrayContaining(["D · Autores na chamada › Obras iguais com et al.", "G · Estilo das referências › Et al. na citação", "G · Estilo das referências › Et al. na lista"]),
    );
    expect(buscarRegras(apa, apa, "xyzzy")).toEqual([]);
  });

  it("as regras da 5c na tela (5c-2): no lugar delas no índice, com o rótulo, e achadas pela busca (também pelas opções)", () => {
    const achar = (texto: string) => buscarRegras(abnt, abnt, texto).map((r) => `${r.onde} › ${r.rotulo}`);
    expect(achar("mesmo sobrenome e iniciais")).toContain("D · Autores na chamada › Mesmo sobrenome e iniciais");
    expect(achar("sigla")).toContain("D · Autores na chamada › Sigla da instituição");
    expect(achar("jurisdição")).toContain("G · Autores e títulos na lista › Jurisdição do órgão");
    expect(achar("revista")).toContain("G · Estilo das referências › Nome da revista");
    // Pelas opções e pelo nome das Escolhas do autor.
    expect(achar("maiúsculas")).toContain("D · Autores na chamada › Autor na chamada");
    expect(achar("sobrenome entre parênteses")).toContain("D · Autores na chamada › Autor na chamada");
    expect(achar("abreviado")).toContain("G · Estilo das referências › Nome da revista");
    // A forma da própria lista (5c-2): a fonte, o tamanho e o alinhamento.
    for (const p of ["Fonte", "Tamanho", "Alinhamento"]) expect(achar(`lista de referências ${p}`)).toContain(`G · Lista de referências › ${p}`);
  });

  it("“Alterado” acende só no elemento que o modelo muda, e não nos que só seguem o valor dele", () => {
    const r = mudarNoModelo(apa, revista(), "texto", [["alinhamento", "justificado"]]);
    if (!r.ok) throw new Error(r.erro);
    const somado = porCimaDe(apa, r.modelo);
    expect([...elementosAlterados(apa, somado)]).toEqual(["texto"]);
    // No painel do Parágrafo, a linha vem do modelo (no Texto): "este trabalho" é a camada do modelo.
    const linha = painelDoElemento(apa, somado, "paragrafo", undefined, "Revista X").secoes[0].abas.aparência.find((l) => l.propriedade === "alinhamento")!;
    expect(linha).toMatchObject({ origem: "este trabalho", onde: "texto", todosEm: "paragrafo" });
    expect(elementosAlterados(apa, porCimaDe(apa, revista())).size).toBe(0);
    // Uma regra de citação acende a parte dela; um estilo próprio acende "Estilo das referências".
    const ano = mudarNoModelo(apa, revista(), "citacoes", [["citação, ano", "não mostrar"]]);
    if (!ano.ok) throw new Error(ano.erro);
    expect([...elementosAlterados(apa, porCimaDe(apa, ano.modelo))]).toEqual(["d-ano"]);
  });
});

describe("o documento de exemplo", () => {
  it("tem um bloco de cada tipo e a Abertura que o modelo põe num TCC", () => {
    const tipos = (doc: ReturnType<typeof documentoDeExemplo>) => new Set(textoDe(doc).map((b) => (b.tipo === "titulo" ? `titulo${b.nivel}` : b.tipo === "lista" ? `lista${b.sequencia ? "-seq" : ""}` : b.tipo)));
    const naAbnt = documentoDeExemplo(abnt);
    expect([...tipos(naAbnt)].sort()).toEqual(["citacaoLonga", "figura", "lista", "lista-seq", "paragrafo", "referencias", "tabela", "titulo1", "titulo2", "titulo3", "titulo4", "titulo5"]);
    expect(pecasDe(naAbnt).map((b) => b.tipo)).toEqual(expect.arrayContaining(["capa", "folhaDeRosto", "resumo", "sumario"]));
    expect(pecasDe(documentoDeExemplo(apa)).map((b) => b.tipo)).toEqual(expect.arrayContaining(["paginaDeTitulo", "resumo"]));
    // As citações apontam para as obras que vão junto; a figura, para a imagem que vai junto.
    expect(naAbnt.referencias.map((r) => r.id).sort()).toEqual(["costa2021", "dias2025", "silva2019"]);
    expect(naAbnt.imagens.map((i) => i.id)).toEqual(["exemplo-fluxo-1"]);
  });

  it("17e-A: os títulos descem um nível de cada vez (o nível 4 não vem depois do 1: o número não sai “3.0.0.1”)", () => {
    for (const modelo of [abnt, apa]) {
      let anterior = 0;
      for (const b of textoDe(documentoDeExemplo(modelo))) {
        if (b.tipo !== "titulo") continue;
        expect(b.nivel, `“${textoSimples(b.trechos)}” depois de um título de nível ${anterior}`).toBeLessThanOrEqual(anterior + 1);
        anterior = b.nivel;
      }
      // E os cinco níveis aparecem em sequência no mesmo capítulo, um depois do outro.
      const niveis = textoDe(documentoDeExemplo(modelo)).flatMap((b) => (b.tipo === "titulo" ? [b.nivel] : []));
      expect(niveis.join("").includes("12345")).toBe(true);
    }
  });

  it("vira código Typst na ABNT e na APA (a Prévia do editor monta)", () => {
    for (const arquivo of ["abnt.txt", "apa.txt"]) {
      const { modelo: m, csl } = carregarNorma(arquivo);
      const typst = documentoParaTypstComLista(documentoDeExemplo(m), m, { csl });
      expect(typst).toContain("O acolhimento num serviço");
      expect(typst).toContain("Etapas do acolhimento");
      expect(typst).toContain("Psicologia clínica");
    }
  });
});
