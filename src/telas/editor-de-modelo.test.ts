// O Editor de modelo (4b-6a): o índice, a busca, o "Alterado" e o documento de exemplo.

import { describe, expect, it } from "vitest";
import { carregarModelo, carregarNorma } from "../../scripts/prova-lib";
import { documentoParaTypstComLista } from "../conversor/com-lista";
import { modeloAPartirDe } from "../modelos/arquivo-de-modelo";
import { mudancasNaoSalvas, mudarNoModelo } from "../modelos/editar";
import { porCimaDe } from "../modelos/herdar";
import { painelDoElemento } from "../modelos/painel";
import { alvoDoElemento, explicacaoDoModeloNovo, assuntoDoItem, buscarRegras, documentoDeExemplo, elementosAlterados, itemDaRegra, ASSUNTOS, nomeNoIndice, REGRAS_DOS_AVISOS } from "./editor-de-modelo";
import { REGRAS_DE_CITACAO } from "../modelos/citacoes";
import { ehTabelaDeIdioma } from "./idiomas-do-modelo";
import { textoSimples } from "../documento/modelo";
import { pecasDe, textoDe } from "../documento/lista";

const abnt = carregarModelo("abnt.txt");
const apa = carregarModelo("apa.txt");
const revista = () => modeloAPartirDe(apa, "Revista X", { codigo: "m-1a2b3c4d", data: "01/12/2026" });

describe("o índice dos 7 módulos", () => {
  it("são os assuntos da R6l (os das Configurações, mais Depois do texto e Idiomas), na ordem, e cada elemento tem painel na ABNT e na APA (menos os idiomas, que são tabelas)", () => {
    expect(ASSUNTOS.map((m) => m.nome)).toEqual(["Página e texto", "Títulos", "Abertura", "Citações", "Ilustrações", "Notas", "Referências", "Depois do texto", "Idiomas"]);
    for (const modelo of [abnt, apa]) {
      for (const m of ASSUNTOS) for (const i of m.itens.filter((x) => !ehTabelaDeIdioma(x.elemento))) expect(() => painelDoElemento(modelo, modelo, i.elemento), `${modelo.identificacao.nome}: ${i.elemento}`).not.toThrow();
    }
    expect(nomeNoIndice("citacaoLonga")).toBe("Citação longa");
    expect(nomeNoIndice("d-ano")).toBe("Ano e página");
  });

  it("toda regra de citação com efeito (menos o estilo, que se troca à parte) está em uma parte só de D ou G (4b-6b)", () => {
    const nasPartes = ASSUNTOS.flatMap((m) => m.itens.filter((i) => i.elemento === "citacoes").flatMap((i) => i.linhas ?? []));
    const comEfeito = REGRAS_DE_CITACAO.filter((r) => r.aplicada && r.nome !== "estilo csl").map((r) => r.nome);
    expect([...nasPartes].sort()).toEqual([...comEfeito].sort());
    expect(new Set(nasPartes).size).toBe(nasPartes.length);
    expect(itemDaRegra("citação, ano")?.id).toBe("d-ano");
    expect(alvoDoElemento("d-avisos")).toMatchObject({ elemento: "citacoes", nome: "Avisos", linhas: [...REGRAS_DOS_AVISOS] });
  });

  it("o fundo da página (3n-4b): uma seção de A, logo depois de Página e margens, com as duas regras da imagem de fundo", () => {
    const a = ASSUNTOS[0]!.itens.map((i) => i.id);
    expect(a.slice(0, 3)).toEqual(["pagina", "a-fundo", "pagina.cabecalho"]);
    expect(nomeNoIndice("a-fundo")).toBe("Fundo da página");
    expect(alvoDoElemento("a-fundo")).toMatchObject({ elemento: "pagina", nome: "Fundo da página", linhas: ["imagem de fundo", "imagem de fundo, tamanho"] });
    // A busca leva à seção nova (a regra também continua em "Página e margens": duas portas para a mesma regra).
    expect(buscarRegras(abnt, abnt, "imagem de fundo").map((r) => `${r.onde} › ${r.rotulo}`)).toContain("Página e texto · Fundo da página › Imagem de fundo");
    expect(itemDaRegra("imagem de fundo")?.id).toBe("a-fundo");
    // Muda a regra: a seção acende "Alterado".
    const r = mudarNoModelo(apa, revista(), "pagina", [["imagem de fundo", "só a capa"]]);
    if (!r.ok) throw new Error(r.erro);
    expect(elementosAlterados(apa, porCimaDe(apa, r.modelo)).has("a-fundo")).toBe(true);
  });

  it("a busca acha a regra pelo nome, sem acento, e o elemento pelo nome dele", () => {
    const recuo = buscarRegras(apa, apa, "recuo a esquerda");
    expect(recuo.map((r) => `${r.onde} › ${r.rotulo}`)).toContain("Citações · Citação longa › Recuo à esquerda");
    expect(recuo.every((r) => r.linha === "recuo à esquerda")).toBe(true);
    const citacao = buscarRegras(apa, apa, "citação longa");
    expect(citacao[0]).toEqual({ elemento: "citacaoLonga", rotulo: "Citação longa", onde: "Citações" });
    expect(buscarRegras(apa, apa, "   ")).toEqual([]);
    // "et al." leva às regras dele (decisão 2), nas citações e nas mudanças por cima do estilo.
    expect(buscarRegras(apa, apa, "et al").map((r) => `${r.onde} › ${r.rotulo}`)).toEqual(
      expect.arrayContaining(["Citações · Autores na chamada › Obras iguais com et al.", "Referências · Estilo das referências › Et al. na citação", "Referências · Estilo das referências › Et al. na lista"]),
    );
    expect(buscarRegras(apa, apa, "xyzzy")).toEqual([]);
  });

  it("as regras da 5c na tela (5c-2): no lugar delas no índice, com o rótulo, e achadas pela busca (também pelas opções)", () => {
    const achar = (texto: string) => buscarRegras(abnt, abnt, texto).map((r) => `${r.onde} › ${r.rotulo}`);
    expect(achar("mesmo sobrenome e iniciais")).toContain("Citações · Autores na chamada › Mesmo sobrenome e iniciais");
    expect(achar("sigla")).toContain("Citações · Autores na chamada › Sigla da instituição");
    expect(achar("jurisdição")).toContain("Referências · Autores e títulos na lista › Jurisdição do órgão");
    expect(achar("revista")).toContain("Referências · Estilo das referências › Nome da revista");
    // Pelas opções e pelo nome das Escolhas do autor.
    expect(achar("maiúsculas")).toContain("Citações · Autores na chamada › Autor na chamada");
    expect(achar("sobrenome entre parênteses")).toContain("Citações · Autores na chamada › Autor na chamada");
    expect(achar("abreviado")).toContain("Referências · Estilo das referências › Nome da revista");
    // A forma da própria lista (5c-2): a fonte, o tamanho e o alinhamento.
    for (const p of ["Fonte", "Tamanho", "Alinhamento"]) expect(achar(`lista de referências ${p}`)).toContain(`Referências · Lista de referências › ${p}`);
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

describe("os assuntos do índice (R6l)", () => {
  const itens = (nome: string) => ASSUNTOS.find((a) => a.nome === nome)?.itens.map((i) => i.id) ?? [];

  it("o número da página fica em Página e texto, a citação longa em Citações e o Depois do texto tem assunto só dele", () => {
    expect(itens("Página e texto")).toContain("pagina.numero");
    expect(itens("Citações")).toContain("citacaoLonga");
    expect(itens("Depois do texto")).toEqual(["depois.glossario", "depois.apendice", "depois.anexo", "depois.indice"]);
    // Cada item mora em um assunto só.
    const todos = ASSUNTOS.flatMap((a) => a.itens.map((i) => i.id));
    expect(new Set(todos).size).toBe(todos.length);
  });

  it("Idiomas fica, e “Geral” não entra (as regras do trabalho são do trabalho, não do modelo)", () => {
    expect(ASSUNTOS.map((a) => a.id)).toContain("idiomas");
    expect(ASSUNTOS.map((a) => a.nome)).not.toContain("Geral");
    expect(itens("Idiomas").length).toBeGreaterThanOrEqual(5);
  });

  it("o assunto de um item e o assunto que a busca diz", () => {
    expect(assuntoDoItem("citacaoLonga")?.nome).toBe("Citações");
    expect(assuntoDoItem("depois.apendice")?.nome).toBe("Depois do texto");
    expect(assuntoDoItem("nada")).toBeUndefined();
  });
});

describe("o que o modelo muda, contado pelo que difere do modelo de cima (R6l)", () => {
  const copia = () => modeloAPartirDe(abnt, "Faculdade X", { codigo: "m-1a2b3c4d", data: "01/12/2026" });
  const mudar = (m: ReturnType<typeof copia>, elemento: string, propriedade: string, valor: string) => {
    const r = mudarNoModelo(abnt, m, elemento, [[propriedade, valor]]);
    if (!r.ok) throw new Error(r.erro);
    return r.modelo;
  };

  it("escrever o mesmo valor duas vezes é uma mudança só, e voltar ao valor de antes tira a mudança (não conta cliques)", () => {
    const salvo = copia();
    let atual = mudar(salvo, "citacaoLonga", "recuo à esquerda", "2 cm");
    expect(mudancasNaoSalvas(salvo, atual)).toHaveLength(1);
    atual = mudar(atual, "citacaoLonga", "recuo à esquerda", "3 cm");
    atual = mudar(atual, "citacaoLonga", "recuo à esquerda", "2 cm");
    expect(mudancasNaoSalvas(salvo, atual)).toHaveLength(1);
    // Uma regra de outro assunto soma.
    atual = mudar(atual, "paragrafo", "alinhamento", "à esquerda");
    expect(mudancasNaoSalvas(salvo, atual)).toHaveLength(2);
    // Voltar ao que o modelo salvo tinha tira a mudança.
    expect(mudancasNaoSalvas(salvo, salvo)).toEqual([]);
  });

  it("“como no texto” (R6k-3) é um valor comum: acende o item no índice, entra em “Só o que mudou” e na contagem", () => {
    const salvo = copia();
    const atual = mudar(salvo, "citacaoLonga", "tamanho", "como no texto");
    expect(mudancasNaoSalvas(salvo, atual).map((d) => `${d.elemento}/${d.propriedade}=${d.depois}`)).toEqual(["citacaoLonga/tamanho=como no texto"]);
    const resolvido = porCimaDe(abnt, atual);
    expect(elementosAlterados(abnt, resolvido).has("citacaoLonga")).toBe(true);
    // E é achado pela busca, como qualquer regra.
    expect(buscarRegras(abnt, resolvido, "tamanho").some((r) => r.elemento === "citacaoLonga")).toBe(true);
    // Entrelinha “como no texto” também.
    const comEntrelinha = mudar(salvo, "citacaoLonga", "entrelinha", "como no texto");
    expect(mudancasNaoSalvas(salvo, comEntrelinha)).toHaveLength(1);
    expect(elementosAlterados(abnt, porCimaDe(abnt, comEntrelinha)).has("citacaoLonga")).toBe(true);
  });

  it("uma regra de cada assunto, uma a uma: cada uma acende o item dela e soma 1; desfeitas, volta a zero", () => {
    const salvo = copia();
    const escolhas: Array<[string, string, string]> = [
      ["paragrafo", "alinhamento", "à esquerda"],
      ["titulos.nivel1", "posição", "centralizado"],
      ["citacaoLonga", "recuo à esquerda", "2 cm"],
      ["ilustracoes.figura", "alinhamento", "à esquerda"],
      ["nota", "tamanho", "9 pt"],
    ];
    let atual = salvo;
    let feitas = 0;
    for (const [e, p, v] of escolhas) {
      const antes = painelDoElemento(abnt, porCimaDe(abnt, atual), e).secoes.flatMap((s) => Object.values(s.abas).flat()).find((l) => l.propriedade === p);
      if (!antes) continue;
      atual = mudar(atual, e, p, v);
      feitas += 1;
      expect(mudancasNaoSalvas(salvo, atual)).toHaveLength(feitas);
      expect(elementosAlterados(abnt, porCimaDe(abnt, atual)).has(e), e).toBe(true);
    }
    expect(feitas).toBeGreaterThanOrEqual(3);
    // Descartar: a tela recomeça do salvo.
    expect(mudancasNaoSalvas(salvo, salvo)).toEqual([]);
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

describe("W30: a frase de \"Salvar como modelo novo\"", () => {
  it("concorda com o número de mudanças", () => {
    expect(explicacaoDoModeloNovo("ABNT", 1)).toBe("O modelo novo vem de ABNT, com a mudança que você fez. Fica em Seus modelos, para usar nos trabalhos.");
    expect(explicacaoDoModeloNovo("ABNT", 3)).toBe("O modelo novo vem de ABNT, com as 3 mudanças que você fez. Fica em Seus modelos, para usar nos trabalhos.");
    expect(explicacaoDoModeloNovo("ABNT", 0)).toBe("O modelo novo vem de ABNT. Fica em Seus modelos, para usar nos trabalhos.");
  });
});
