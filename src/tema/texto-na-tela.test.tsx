// @vitest-environment jsdom
// R20c: o "Texto na tela". O que se guarda, o que vai para a página e, sem nada escolhido, o texto de sempre.
import { readFileSync } from "node:fs";
import { beforeEach, describe, expect, it } from "vitest";
import { CORES, contraste, type Tema } from "../pecas/contraste";
import { COLUNA_DO_TEXTO, lugarDoTexto } from "../telas/moldura/lugar-do-texto";
import { CHAVE_DO_TEXTO_NA_TELA, TEXTO_PADRAO, atributosDoTexto, lerTextoEscolhido, lerTextoGuardado, lerTextoNaTela, mudarTextoNaTela, zerarTextoNaTela } from "./texto-na-tela";

const armazem = (valor: string | null) => ({ getItem: () => valor, setItem: () => {} });

describe("o que fica guardado", () => {
  beforeEach(() => {
    localStorage.clear();
    zerarTextoNaTela();
  });

  it("sem nada guardado, ou com o que não se lê, o padrão", () => {
    for (const v of [null, "", "nada", "3", "null"]) expect(lerTextoGuardado(armazem(v))).toEqual(TEXTO_PADRAO);
  });

  it("um valor que não faz sentido volta ao padrão só naquele ajuste", () => {
    const v = JSON.stringify({ letra: "comic", fundo: "papel", largura: "larga", afastadas: "sim", linhaNoMeio: true });
    expect(lerTextoGuardado(armazem(v))).toEqual({ ...TEXTO_PADRAO, fundo: "papel", largura: "larga", linhaNoMeio: true });
  });

  it("mudar guarda e põe na página; voltar ao padrão tira todos os atributos", () => {
    mudarTextoNaTela({ fundo: "papel", alinhamento: "justificado" });
    expect(JSON.parse(localStorage.getItem(CHAVE_DO_TEXTO_NA_TELA)!)).toMatchObject({ fundo: "papel", alinhamento: "justificado" });
    expect(document.documentElement.getAttribute("data-fundo")).toBe("papel");
    expect(document.documentElement.getAttribute("data-alinhar")).toBe("justificado");
    mudarTextoNaTela(TEXTO_PADRAO);
    expect(lerTextoNaTela()).toEqual(TEXTO_PADRAO);
    for (const nome of Object.keys(atributosDoTexto(TEXTO_PADRAO))) expect(document.documentElement.hasAttribute(nome), nome).toBe(false);
  });
});

describe("a letra que ainda está chegando", () => {
  beforeEach(() => {
    localStorage.clear();
    zerarTextoNaTela();
  });

  it("a escolha das Preferências já mostra o que foi pedido: a seta seguinte parte dali", async () => {
    let chegar = () => {};
    const chegada = new Promise<never[]>((r) => (chegar = () => r([])));
    Object.defineProperty(document, "fonts", { configurable: true, value: { load: () => chegada } });
    try {
      mudarTextoNaTela({ letra: "livro" });
      expect(lerTextoEscolhido().letra).toBe("livro");
      expect(lerTextoNaTela().letra).toBe("padrao"); // o texto só muda com a letra em mãos
      chegar();
      await new Promise((r) => setTimeout(r));
      expect(lerTextoNaTela().letra).toBe("livro");
    } finally {
      delete (document as { fonts?: unknown }).fonts;
    }
  });
});

describe("sem nada escolhido, o texto é o de antes", () => {
  const css = readFileSync("src/estilo/texto-na-tela.css", "utf-8").replace(/\/\*[\s\S]*?\*\//g, "");

  it("toda regra do texto pede um atributo do <html> (ou é só a escolha da letra nas Preferências)", () => {
    const seletores = [...css.matchAll(/(?<=^|\})\s*([^{}]+?)\s*\{/g)].map((m) => m[1]);
    expect(seletores.length).toBeGreaterThan(20);
    for (const s of seletores) expect(/html\[data-/.test(s) || /^\.pf \.ap-escolha__opcao/.test(s), s).toBe(true);
  });

  it("o padrão não põe atributo nenhum, e a coluna é a de 580 px", () => {
    expect(Object.values(atributosDoTexto(TEXTO_PADRAO)).every((v) => v === null)).toBe(true);
    const situacao = { janela: 1400, estrutura: true, direita: null };
    expect(lugarDoTexto({ ...situacao, larguraDaColuna: COLUNA_DO_TEXTO })).toEqual(lugarDoTexto(situacao));
  });

  it("a largura escolhida vale a 100% e cresce com o zoom; sem lugar, a coluna para na largura que há", () => {
    const situacao = { janela: 1600, estrutura: true, direita: null };
    expect(lugarDoTexto({ ...situacao, larguraDaColuna: 500 }).coluna).toBe(500);
    expect(lugarDoTexto({ ...situacao, larguraDaColuna: 660, zoom: 125 }).coluna).toBe(825);
    expect(lugarDoTexto({ ...situacao, janela: 1000, larguraDaColuna: 660, zoom: 150 }).coluna).toBeLessThan(990);
  });
});

describe("o contraste dos seis fundos", () => {
  const fundos = ["papel", "cinza", "contraste"];
  for (const tema of ["claro", "escuro"] as Tema[])
    for (const f of fundos)
      it(`${f}, ${tema}`, () => {
        const cor = (nome: string) => CORES[tema].get(`${f}-${nome}`)!;
        const razao = (a: string, b: string) => contraste(cor(a), cor(b));
        for (const letra of ["texto", "texto-2", "citacao"]) expect(razao(letra, "fundo"), letra).toBeGreaterThanOrEqual(f === "contraste" ? 7 : 4.5);
        for (const chao of ["citacao-marcada", "selecao", "etiqueta", "tabela-cabecalho"]) expect(razao("texto", chao), chao).toBeGreaterThanOrEqual(4.5);
        expect(razao("citacao", "citacao-marcada")).toBeGreaterThanOrEqual(4.5);
        expect(razao("citacao", "tabela-cabecalho")).toBeGreaterThanOrEqual(4.5);
        expect(razao("texto-2", "etiqueta")).toBeGreaterThanOrEqual(4.5);
        // A palavra achada pelo Localizar tem as cores do tema, e a letra é a do fundo.
        expect(contraste(cor("texto"), CORES[tema].get("achado")!)).toBeGreaterThanOrEqual(4.5);
        expect(razao("texto", "achado-atual")).toBeGreaterThanOrEqual(4.5);
      });
});

describe("o que é do programa e mora dentro da área do texto", () => {
  const css = readFileSync("src/estilo/texto-na-tela.css", "utf-8").replace(/\/\*[\s\S]*?\*\//g, "");
  const regra = (fim: string) => [...css.matchAll(/(?<=^|\})\s*([^{}]+?)\s*\{([^}]*)\}/g)].find((m) => m[1].endsWith(fim))!;

  it("o menu “Adicionar” da Abertura continua nas cores do tema: o fundo não troca as variáveis em nada que o contenha", () => {
    const [, seletor] = regra(".pf-amostra)");
    expect(seletor).toContain(".ab-dentro");
    expect(seletor).not.toMatch(/\.ab(?![-_\w])|\.ab-divisor|\.ab-menu/);
  });

  it("os avisos do programa no meio do texto ficam na letra do programa", () => {
    const [, , corpo] = regra(":is(.glossario-dica, .lr-dica)");
    expect(corpo).toContain("font-family: var(--fonte-interface)");
    expect(corpo).toContain("letter-spacing: normal");
  });
});

describe("a amostra mostra a largura escolhida", () => {
  it("Estreita, Normal e Larga têm larguras diferentes, na proporção da coluna", () => {
    const ler = (arquivo: string) => readFileSync(arquivo, "utf-8").replace(/\/\*[\s\S]*?\*\//g, "");
    const largura = (css: string, seletor: string) => Number(css.split(`${seletor} {`)[1]?.split("}")[0].match(/(?:^|;|\n)\s*width: (\d+)%/)?.[1]);
    const normal = largura(ler("src/estilo/preferencias.css"), ".pf-amostra");
    const daTela = ler("src/estilo/texto-na-tela.css");
    const estreita = largura(daTela, 'html[data-largura="estreita"] .pf-amostra');
    const larga = largura(daTela, 'html[data-largura="larga"] .pf-amostra');
    expect(larga).toBe(100);
    expect(normal).toBe(Math.round((580 / 660) * 100));
    expect(estreita).toBe(Math.round((500 / 660) * 100));
  });
});

describe("a letra escolhida chega ao texto", () => {
  it("a regra que a põe alcança o texto do trabalho e a Abertura, e nenhuma regra de largura da amostra se mistura a ela", () => {
    const css = readFileSync("src/estilo/texto-na-tela.css", "utf-8").replace(/\/\*[\s\S]*?\*\//g, "");
    const regras = [...css.matchAll(/(?<=^|\})\s*([^{}]+?)\s*\{([^}]*)\}/g)].map(([, seletor, corpo]) => ({ seletor, corpo }));
    const daLetra = regras.filter((r) => r.corpo.includes("font-family: var(--na-tela-letra)"));
    expect(daLetra.some((r) => r.seletor.includes("html[data-letra] .na-tela > .folha :is(.texto, .ab-corpo)"))).toBe(true);
    for (const r of regras.filter((r) => r.seletor.includes("data-largura"))) expect(r.seletor).not.toContain(".na-tela");
  });
});
