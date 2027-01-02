// O que o painel completo vai ler (etapa 3d).

import { describe, expect, it } from "vitest";
import { carregarModelo, carregarNorma } from "../../scripts/prova-lib";
import { normalizar } from "../perfis/texto";
import { ELEMENTOS, propriedade } from "./elementos";
import { propriedadesComExcecao } from "./excecoes";
import { valorEfetivo } from "./herdar";
import { ABAS, controleDoValor, ELEMENTOS_COM_PAINEL, linhasDoElemento, painelDoElemento, type LinhaDoPainel, type Painel } from "./painel";

const abnt = carregarModelo("abnt.txt");
const apa = carregarModelo("apa.txt");
const emBranco = carregarModelo("em-branco.txt");
const universidade = carregarModelo("abnt-universidade-exemplo.txt");

/** A linha de uma propriedade em qualquer aba da primeira seção (ou da seção dada). */
function linha(painel: Painel, propriedade: string, secao = 0): LinhaDoPainel {
  const achada = ABAS.flatMap((a) => painel.secoes[secao].abas[a]).find((l) => l.propriedade === propriedade);
  if (!achada) throw new Error(`o painel de ${painel.elemento} não tem “${propriedade}”`);
  return achada;
}

describe("as linhas da 3n-1a", () => {
  it("a página por dentro aparece no painel, com o valor de hoje em todos os modelos", () => {
    for (const m of [abnt, apa, emBranco, universidade]) {
      const pagina = painelDoElemento(m, m, "pagina");
      expect(linha(pagina, "numeração das linhas")).toMatchObject({ valor: "não", controle: "chave" });
      expect(linha(pagina, "numeração das linhas, contagem")).toMatchObject({ valor: "contínua", opcoes: ["contínua", "a cada página"] });
      expect(linha(pagina, "numeração das linhas, lado")).toMatchObject({ valor: "esquerdo", opcoes: ["esquerdo", "direito"] });
      expect(linha(pagina, "colunas")).toMatchObject({ valor: "uma", opcoes: ["uma", "duas"] });
      expect(linha(pagina, "espaço entre as colunas")).toMatchObject({ valor: "0,8 cm" });
      expect(linha(pagina, "imagem de fundo")).toMatchObject({ valor: "em nenhuma página" });
      expect(linha(pagina, "imagem de fundo, tamanho")).toMatchObject({ valor: "a página inteira", opcoes: ["a página inteira", "dentro das margens"] });
      expect(linha(painelDoElemento(m, m, "pagina.cabecalho"), "título da seção")).toMatchObject({ valor: "não", controle: "chave" });
    }
  });
});

describe("as linhas da 3n-2b", () => {
  // Sem as linhas no Painel, as regras novas só mudavam no arquivo do modelo:
  // não havia como testá-las no Apud antes das telas da 3n-4c.
  it("o sumário, as maiúsculas do apêndice e do anexo e o índice aparecem no painel, com o valor de hoje", () => {
    for (const m of [abnt, apa, emBranco, universidade]) {
      const sumario = painelDoElemento(m, m, "abertura.sumario");
      expect(linha(sumario, "entradas")).toMatchObject({ valor: "alinhadas pelo número mais longo", opcoes: ["alinhadas pelo número mais longo", "recuadas por nível"] });
      expect(linha(sumario, "recuo de cada nível")).toMatchObject({ valor: "0,5 cm" });
      for (const n of [1, 2, 3, 4, 5]) expect(linha(sumario, `destaque, nível ${n}`).valor).toBe("como no título");
      for (const parte of ["depois.apendice", "depois.anexo"])
        expect(linha(painelDoElemento(m, m, parte), "maiúsculas")).toMatchObject({ valor: "no título todo", opcoes: ["no título todo", "só no rótulo"] });
      const indice = painelDoElemento(m, m, "depois.indice");
      expect(linha(indice, "páginas seguidas")).toMatchObject({ valor: "juntas", opcoes: ["juntas", "uma por uma"] });
      expect(linha(indice, "recuo do subcabeçalho")).toMatchObject({ valor: "0,5 cm" });
      for (const p of ["título dos assuntos", "título dos nomes", "título do índice geral", "subtítulo dos assuntos", "subtítulo dos nomes", "destaque das remissivas", "página nova"]) linha(indice, p);
    }
    expect(linha(painelDoElemento(abnt, abnt, "depois.indice"), "título do índice geral").valor).toBe("Índice de assuntos e nomes");
  });
});

describe("as linhas da 3k-1b", () => {
  it("as marcas do MLA aparecem no painel: a página de título ocupa a página própria (na ABNT, não: R8f) e o cabeçalho não leva o sobrenome", () => {
    for (const m of [abnt, apa, emBranco]) {
      expect(linha(painelDoElemento(m, m, "abertura.paginaDeTitulo"), "ocupa uma página própria")).toMatchObject({ valor: m === abnt ? "não" : "sim", controle: "chave", aba: "opções" });
      expect(linha(painelDoElemento(m, m, "pagina.cabecalho"), "sobrenome do autor")).toMatchObject({ valor: "não", opcoes: ["não", "antes do número"] });
    }
  });

  it("a afiliação: a nota de rodapé na ABNT (ajustável, NBR 6022) e a lista com números na APA (fixa), para o trabalho todo (sem “só esta”)", () => {
    const forma = (base: typeof abnt, modelo: typeof abnt, el: string) => linha(painelDoElemento(base, modelo, el), "forma");
    expect(forma(abnt, abnt, "abertura.pecas.afiliacao")).toMatchObject({ valor: "nota de rodapé", situacao: { tipo: "ajustável", norma: "ABNT" } });
    expect(forma(abnt, abnt, "abertura.paginaDeTitulo.pecas.afiliacao")).toMatchObject({ valor: "nota de rodapé" });
    expect(forma(apa, apa, "abertura.paginaDeTitulo.pecas.afiliacao")).toMatchObject({ valor: "lista com números", situacao: { tipo: "fixa", norma: "APA" } });
    expect(linha(painelDoElemento(apa, apa, "abertura.paginaDeTitulo.pecas.afiliacao"), "números").situacao.tipo).toBe("ajustável");
    expect(linha(painelDoElemento(apa, apa, "abertura.paginaDeTitulo.pecas.afiliacao"), "forma").aceitaSoEste).toBe(false);
    // Na ABNT (ajustável), a lista com números para o trabalho todo não sai da norma.
    const lista = carregarNorma("abnt.txt", { "Abertura › Peças › Afiliação › forma": "lista com números" }).modelo;
    expect(forma(abnt, lista, "abertura.pecas.afiliacao")).toMatchObject({ valor: "lista com números", origem: "este trabalho" });
    expect(forma(abnt, lista, "abertura.pecas.afiliacao").foraDaNorma).toBeUndefined();
  });
});

describe("as linhas de cada elemento", () => {
  it("toda linha é uma propriedade de aparência, montagem ou opções, com valor nos modelos que vêm no Apud", () => {
    for (const modelo of [emBranco, abnt, apa, universidade]) {
      for (const elemento of ELEMENTOS_COM_PAINEL) {
        for (const l of linhasDoElemento(elemento)!) {
          const { p, em } = typeof l === "string" ? { p: l, em: elemento } : l;
          expect(propriedade(em, p), `${elemento}: ${p}`).toBeDefined();
          expect(valorEfetivo(modelo, em, p), `${modelo.identificacao.nome}, ${elemento}: ${p}`).toBeDefined();
        }
        expect(() => painelDoElemento(modelo, modelo, elemento)).not.toThrow();
      }
    }
  });

  it("toda propriedade com “só este” está no painel do elemento, marcada como aceita", () => {
    for (const elemento of [...ELEMENTOS_COM_PAINEL, "abertura.pecas.logo"]) {
      const painel = painelDoElemento(abnt, abnt, elemento);
      const aceitas = ABAS.flatMap((a) => painel.secoes[0].abas[a]).filter((l) => l.aceitaSoEste).map((l) => l.propriedade);
      // R6k-4: o tamanho do parágrafo e o da lista (que o motor aceita desde a R6k-3) também estão, com "só este".
      expect(aceitas.sort(), elemento).toEqual([...propriedadesComExcecao(elemento)].sort());
      expect(painel.aceitaSoEste, elemento).toBe(aceitas.length > 0);
    }
  });

  it("um elemento sem painel é recusado com o motivo", () => {
    expect(() => painelDoElemento(abnt, abnt, "idiomas")).toThrow("não tem painel");
  });
});

describe("o painel do parágrafo", () => {
  it("separa as abas, diz de onde vem cada valor e a situação na norma", () => {
    const p = painelDoElemento(abnt, abnt, "paragrafo");
    expect(p.secoes.map((s) => s.caminho)).toEqual(["Parágrafo"]);
    expect(p.secoes[0].abas.aparência.map((l) => l.propriedade)).toEqual(["alinhamento", "tamanho", "entrelinha", "recuo da primeira linha", "espaço antes", "espaço depois", "fonte"]);
    expect(linha(p, "alinhamento")).toMatchObject({
      rotulo: "Alinhamento",
      valor: "justificado",
      opcoes: ["à esquerda", "justificado", "centralizado", "à direita"],
      origem: "modelo",
      deOndeVem: "Do modelo ABNT (Texto)",
      situacao: { tipo: "ajustável", norma: "ABNT" },
      aceitaSoEste: true,
      temExcecao: false,
      todosEm: "paragrafo",
    });
    expect(linha(p, "entrelinha").situacao).toEqual({ tipo: "fixa", pedido: "1,5", norma: "ABNT", origem: "NBR 14724:2024 (UFV 2026)" });
    // A fonte vale para o trabalho todo: o "Iguais" escreve no Texto, e não há "só este". O tamanho é do parágrafo (R6k-4).
    expect(linha(p, "fonte")).toMatchObject({ todosEm: "texto", doTrabalho: true, aceitaSoEste: false, situacao: { tipo: "ajustável" } });
    expect(linha(p, "tamanho")).toMatchObject({ todosEm: "paragrafo", aceitaSoEste: true });
  });

  it("com “só este”, mostra o valor do bloco, de onde ele vem e se sai da norma", () => {
    const p = painelDoElemento(abnt, abnt, "paragrafo", { entrelinha: "simples", alinhamento: "centralizado" });
    expect(linha(p, "entrelinha")).toMatchObject({ valor: "simples", origem: "só este", deOndeVem: "Só neste parágrafo", temExcecao: true });
    expect(linha(p, "entrelinha").foraDaNorma).toMatchObject({ pedido: "1,5", veioDe: "só este" });
    // Centralizar é ajustável: dentro da norma.
    expect(linha(p, "alinhamento")).toMatchObject({ valor: "centralizado", origem: "só este" });
    expect(linha(p, "alinhamento").foraDaNorma).toBeUndefined();
  });

  it("com “Todos os iguais”, o valor vem deste trabalho, e sai da norma quando ela o fixa", () => {
    const modelo = carregarNorma("abnt.txt", { "Parágrafo › entrelinha": "duplo" }).modelo;
    const l = linha(painelDoElemento(abnt, modelo, "paragrafo"), "entrelinha");
    expect(l).toMatchObject({ valor: "duplo", origem: "este trabalho", deOndeVem: "Deste trabalho", situacao: { tipo: "fixa", pedido: "1,5" } });
    expect(l.foraDaNorma).toMatchObject({ veioDe: "todos os iguais", valor: "duplo" });
  });

  it("na APA, como na ABNT, a fonte é uma linha e o tamanho do parágrafo é outra, uma vez só (R22b)", () => {
    const l = linha(painelDoElemento(apa, apa, "paragrafo"), "fonte");
    expect(l).toMatchObject({ valor: "Times New Roman", situacao: { tipo: "ajustável" } });
    const linhas = ABAS.flatMap((a) => painelDoElemento(apa, carregarNorma("apa.txt", { "Texto › tamanho": "14 pt" }).modelo, "paragrafo").secoes[0].abas[a]);
    expect(linhas.filter((l) => l.propriedade === "tamanho")).toMatchObject([{ valor: "14 pt", todosEm: "paragrafo" }]);
    expect(linhas.every((l) => !l.foraDaNorma)).toBe(true);
  });

  it("a linha da fonte diz o que a norma diz dela: as combinações da APA são informação, não opções (R22b)", () => {
    const l = linha(painelDoElemento(apa, apa, "paragrafo"), "fonte");
    expect(l.aNormaDiz).toBe("A APA dá como exemplo Times New Roman e Aptos em 12 pt, Arial, Calibri e Georgia em 11 pt e a letra do LaTeX em 10 pt.");
    expect(painelDoElemento(apa, apa, "texto").secoes[0].oQueANormaDiz.some((x) => x.texto === l.aNormaDiz)).toBe(true);
  });

  it("no Em branco, nada é fixo: tudo é livre", () => {
    const p = painelDoElemento(emBranco, emBranco, "paragrafo");
    expect(ABAS.flatMap((a) => p.secoes[0].abas[a]).every((l) => l.situacao.tipo === "livre")).toBe(true);
  });
});

describe("os outros elementos", () => {
  it("títulos: o espaço antes é escrito em Títulos, sem “só este”; o destaque é do nível, com “só este”", () => {
    const p = painelDoElemento(abnt, abnt, "titulos.nivel2", { destaque: "negrito" });
    expect(linha(p, "espaço antes")).toMatchObject({ todosEm: "titulos", aceitaSoEste: false, deOndeVem: "Do modelo ABNT (Títulos)" });
    expect(linha(p, "destaque")).toMatchObject({ valor: "negrito", origem: "só este", deOndeVem: "Só neste título", todosEm: "titulos.nivel2" });
    expect(p.secoes[0].abas.opções.map((l) => l.propriedade)).toEqual(["texto depois", "numerar sozinho", "maiúsculas sozinho", "página nova", "final na mesma linha", "forma do número", "ponto depois do número"]);
  });

  it("lista, figura, tabela e nota: as linhas da 3d, com a Identificação e a Fonte e nota como seções da figura", () => {
    const lista = painelDoElemento(abnt, abnt, "listas", { "recuo à esquerda": "2 cm" });
    expect(linha(lista, "recuo à esquerda")).toMatchObject({ valor: "2 cm", deOndeVem: "Só nesta lista" });
    expect(linha(lista, "marcador em sequência")).toMatchObject({ valor: "a)", aba: "montagem" });
    // 3n-4a: o hífen é uma das opções do marcador da sub-lista (a ABNT fica no travessão).
    expect(linha(lista, "marcador da sub-lista")).toMatchObject({ valor: "travessão", opcoes: ["igual ao da lista", "travessão", "meia-risca", "hífen"] });
    const figura = painelDoElemento(abnt, abnt, "ilustracoes.figura");
    expect(figura.secoes.map((s) => s.nome)).toEqual(["Figura", "Identificação", "Fonte e nota"]);
    // 3n-2b (decisão A): a ABNT escreve a meia-risca na identificação (NBR 14724:2024, 5.8), e as duas formas são opções.
    expect(linha(figura, "separador", 1)).toMatchObject({ valor: "meia-risca", opcoes: ["travessão", "meia-risca", "hífen", "ponto", "dois-pontos", "barra"], aceitaSoEste: false });
    expect(linha(figura, "largura do título e da fonte")).toMatchObject({ todosEm: "ilustracoes", aceitaSoEste: false });
    const tabela = painelDoElemento(abnt, abnt, "ilustracoes.tabela", { fios: "todos os fios" });
    expect(linha(tabela, "fios")).toMatchObject({ deOndeVem: "Só nesta tabela", situacao: { tipo: "fixa" } });
    expect(linha(tabela, "fios").foraDaNorma?.aviso).toContain("sai da norma");
    expect(linha(painelDoElemento(abnt, abnt, "nota", { tamanho: "9 pt" }), "tamanho")).toMatchObject({ deOndeVem: "Só nesta nota", valor: "9 pt" });
  });

  it("o Quadro feito como tabela (3l-1): as linhas da tabela, com o que é dele (os fios) vindo do Quadro e o resto da Tabela", () => {
    const quadro = painelDoElemento(abnt, abnt, "ilustracoes.tabela.quadro");
    expect(quadro.secoes.map((s) => s.nome)).toEqual(["Quadro", "Identificação", "Fonte e nota"]);
    expect(linha(quadro, "fios")).toMatchObject({ valor: "todos os fios", deOndeVem: "Do modelo ABNT (Quadro)", todosEm: "ilustracoes.tabela.quadro" });
    expect(linha(quadro, "largura")).toMatchObject({ valor: "largura do texto", todosEm: "ilustracoes.tabela.quadro" });
    expect(linha(quadro, "entrelinha")).toMatchObject({ valor: "simples", deOndeVem: "Do modelo ABNT (Tabela)" });
    expect(linha(quadro, "espécies")).toMatchObject({ todosEm: "ilustracoes", aceitaSoEste: false });
    expect(linha(painelDoElemento(abnt, abnt, "ilustracoes.tabela.quadro", { fios: "acima e abaixo do cabeçalho e no fim, sem fios nas laterais" }), "fios")).toMatchObject({ deOndeVem: "Só neste quadro" });
    // Sem rótulo próprio: o "Quadro" vem das espécies.
    expect(() => linha(quadro, "rótulo")).toThrow();
  });

  it("peças da capa e “O que a norma diz”", () => {
    const peca = painelDoElemento(abnt, abnt, "abertura.pecas.titulo", { tamanho: "14 pt" });
    expect(linha(peca, "tamanho")).toMatchObject({ deOndeVem: "Só nesta peça", todosEm: "abertura.pecas.titulo" });
    const sumario = painelDoElemento(abnt, abnt, "abertura.sumario");
    expect(sumario.secoes[0].oQueANormaDiz.map((r) => r.propriedade)).toContain("sumário, grafia e destaque");
    // As regras do Texto ficam só no painel do Texto.
    expect(painelDoElemento(abnt, abnt, "paragrafo").secoes[0].oQueANormaDiz.map((r) => r.propriedade)).not.toContain("fonte menor, onde");
    expect(painelDoElemento(abnt, abnt, "texto").secoes[0].oQueANormaDiz.map((r) => r.propriedade)).toContain("fonte menor, onde");
  });
});

describe("o “ou” do destaque do sumário (3n-4c)", () => {
  it("as cinco linhas têm o controle do destaque, com “como no título” valendo", () => {
    for (const m of [abnt, apa, emBranco, universidade]) {
      const sumario = painelDoElemento(m, m, "abertura.sumario");
      for (const n of [1, 2, 3, 4, 5]) expect(linha(sumario, `destaque, nível ${n}`)).toMatchObject({ valor: "como no título", controle: "destaque" });
    }
  });

  it("o controle é o mesmo com a palavra e com um destaque escrito", () => {
    const tipo = "um destaque (maiúsculas, negrito, itálico, sublinhado ou normal) ou “como no título”";
    const livre = { tipo: "livre" } as never;
    expect(controleDoValor({ tipo: "opcao", valor: "como no título" } as never, undefined, livre, tipo)).toBe("destaque");
    expect(controleDoValor({ tipo: "destaque", maiusculas: false, negrito: true, italico: false, sublinhado: false } as never, undefined, livre, tipo)).toBe("destaque");
    // Outra palavra sem opções não vira botão de destaque.
    expect(controleDoValor({ tipo: "opcao", valor: "nenhum" } as never, undefined, livre, "um recuo, “nenhum” ou “como no título”")).not.toBe("destaque");
  });
});


describe("o valor da norma na linha (17b)", () => {
  it("a linha traz o valor que a norma dá, com o nome dela; o valor neutro do Em branco não conta", () => {
    expect(linha(painelDoElemento(abnt, abnt, "paragrafo"), "recuo da primeira linha").daNorma).toEqual({ texto: "1,25 cm", norma: "ABNT" });
    // Um valor que o trabalho mudou: a norma continua sendo a do modelo, e não o valor de agora.
    const mudado = carregarNorma("abnt.txt", { "Parágrafo › recuo da primeira linha": "2 cm" }).modelo;
    expect(linha(painelDoElemento(abnt, mudado, "paragrafo"), "recuo da primeira linha")).toMatchObject({ valor: "2 cm", daNorma: { texto: "1,25 cm", norma: "ABNT" } });
    // No Em branco, ninguém dá o valor: não há norma para marcar.
    expect(linha(painelDoElemento(emBranco, emBranco, "paragrafo"), "recuo da primeira linha").daNorma).toBeUndefined();
  });
});

describe("as opções de uma linha (R27o-3)", () => {
  it("nunca mudam só na maiúscula ou no acento: escolher uma não pode valer como a outra", () => {
    for (const e of ELEMENTOS)
      for (const p of e.propriedades) {
        const opcoes = p.tipo.opcoes ?? [];
        expect(new Set(opcoes.map(normalizar)).size, `${e.id} › ${p.nome}: ${opcoes.join(", ")}`).toBe(opcoes.length);
      }
  });
});
