import { existsSync, readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { lerOEstilo } from "../estilo/ler-o-estilo";
import { FUNCOES } from "../pecas/funcoes";
import {
  CHAVE_DO_TEMA,
  ESCOLHAS_DE_TEMA,
  TEMA_PADRAO,
  aplicarTema,
  gravarEscolhaDeTema,
  lerEscolhaDeTema,
  temaAplicado,
  type ArmazemDoTema,
} from "./tema";

function armazem(inicial: Record<string, string> = {}): ArmazemDoTema & { dados: Record<string, string> } {
  const dados = { ...inicial };
  return {
    dados,
    getItem: (k) => (k in dados ? dados[k] : null),
    setItem: (k, v) => {
      dados[k] = v;
    },
  };
}

describe("escolha de tema", () => {
  it("o padrão é Sistema", () => {
    expect(TEMA_PADRAO).toBe("sistema");
    expect(lerEscolhaDeTema(armazem())).toBe("sistema");
    expect(lerEscolhaDeTema(null)).toBe("sistema");
  });

  it("lê e guarda a escolha, só neste computador (chave própria)", () => {
    const a = armazem();
    expect(gravarEscolhaDeTema("escuro", a)).toBe(true);
    expect(a.dados[CHAVE_DO_TEMA]).toBe("escuro");
    expect(lerEscolhaDeTema(a)).toBe("escuro");
    gravarEscolhaDeTema("claro", a);
    expect(lerEscolhaDeTema(a)).toBe("claro");
  });

  it("valor guardado que não faz sentido volta ao padrão", () => {
    expect(lerEscolhaDeTema(armazem({ [CHAVE_DO_TEMA]: "roxo" }))).toBe("sistema");
    expect(lerEscolhaDeTema(armazem({ [CHAVE_DO_TEMA]: "" }))).toBe("sistema");
  });

  it("se o computador recusar guardar, não quebra", () => {
    const recusa: ArmazemDoTema = {
      getItem: () => {
        throw new Error("bloqueado");
      },
      setItem: () => {
        throw new Error("bloqueado");
      },
    };
    expect(gravarEscolhaDeTema("escuro", recusa)).toBe(false);
    expect(gravarEscolhaDeTema("escuro", null)).toBe(false);
    expect(lerEscolhaDeTema(recusa)).toBe("sistema");
  });

  it("Sistema acompanha o Windows; Claro e Escuro ignoram", () => {
    expect(temaAplicado("sistema", true)).toBe("escuro");
    expect(temaAplicado("sistema", false)).toBe("claro");
    expect(temaAplicado("claro", true)).toBe("claro");
    expect(temaAplicado("escuro", false)).toBe("escuro");
  });

  it("o tema vai para o atributo data-tema da página", () => {
    const atributos: Record<string, string> = {};
    aplicarTema("escuro", { setAttribute: (n, v) => (atributos[n] = v) });
    expect(atributos["data-tema"]).toBe("escuro");
  });
});

describe("as três escolhas de tema (R6h-2)", () => {
  it("vêm na ordem Sistema, Claro, Escuro, cada uma com o seu ícone (monitor, sol, lua)", () => {
    expect(ESCOLHAS_DE_TEMA.map((e) => [e.valor, e.rotulo, e.icone])).toEqual([
      ["sistema", "Sistema", "tema-do-sistema"],
      ["claro", "Claro", "tema-claro"],
      ["escuro", "Escuro", "tema-escuro"],
    ]);
    expect(ESCOLHAS_DE_TEMA.map((e) => FUNCOES[e.icone].traco)).toEqual(["iconoir:computer", "iconoir:sun-light", "iconoir:half-moon"]);
  });

  it("o seletor antigo (SeletorDeTema e as regras .tema-*) saiu do programa", () => {
    expect(existsSync("src/tema/SeletorDeTema.tsx")).toBe(false);
    expect(lerOEstilo()).not.toMatch(/\.tema-(seletor|rotulo|opcao)/);
  });
});

// Valem para os dois temas, declaradas uma vez no :root: as medidas, as alturas de botão (R5d), a letra, o movimento, os contornos e as camadas (R6e).
const ehMedida = (v: string) => /^--(letra|canto|esp|altura|texto-(paragrafo|citacao-longa|tabela|fonte)|fonte-(interface|livro|nitida|maquina)|na-tela|tempo|curva|contorno|camada|(antes|depois)-da-virgula)(-|$)/.test(v);

describe("CSS: cores só nas variáveis dos temas", () => {
  const app = lerOEstilo();
  const tema = readFileSync("src/tema/tema.css", "utf-8");

  it("o estilo (src/estilo/) não tem cor solta: tudo vem de var(--nome)", () => {
    expect(app.match(/#[0-9a-fA-F]{3,8}\b/g) ?? []).toEqual([]);
    expect(app.match(/rgba?\(/g) ?? []).toEqual([]);
  });

  it("todas as variáveis usadas existem nos dois temas", () => {
    const usadas = new Set([...app.matchAll(/var\((--[a-z0-9-]+)\)/g)].map((m) => m[1]));
    const claro = tema.slice(tema.indexOf(':root[data-tema="claro"]'), tema.indexOf(':root[data-tema="escuro"]'));
    const escuro = tema.slice(tema.indexOf(':root[data-tema="escuro"]'));
    for (const v of usadas) {
      if (ehMedida(v)) continue; // as medidas valem para os dois temas: ver o teste de baixo
      expect(claro, `${v} no claro`).toContain(`${v}:`);
      expect(escuro, `${v} no escuro`).toContain(`${v}:`);
    }
  });

  it("a Prévia fica branca nos dois temas (a cor da página, --folha)", () => {
    expect(tema.match(/--folha: #ffffff;/g)?.length).toBe(2);
  });

  it("não usa mais a fonte Inter nem pede nada à internet", () => {
    expect(app).not.toMatch(/Inter/);
    expect(tema + app).not.toMatch(/https?:\/\//);
    // Desde a R6n-1 a letra de toda a interface é a IBM Plex Sans (nenhuma Open Sans sobra).
    expect(tema).toMatch(/--fonte-interface: "IBM Plex Sans"/);
    expect(tema).toMatch(/:root \{\s*font-family: var\(--fonte-interface\)/);
    expect(tema).not.toMatch(/Open Sans/);
  });
});

// As medidas (0e): o tamanho da letra, os cantos e os espaços de 1 a 28 px têm nome em tema.css,
// uma vez só (valem para os dois temas). A escala delas é do redesenho, depois da V2.
describe("CSS: medidas só nas variáveis do tema.css", () => {
  const tema = readFileSync("src/tema/tema.css", "utf-8");
  const arquivos = {
    "src/estilo": lerOEstilo(),
    "marca.css": readFileSync("src/marca/marca.css", "utf-8"),
    "abelha.css": readFileSync("src/marca/abelha.css", "utf-8"),
  };
  const semComentarios = (css: string) => css.replace(/\/\*[\s\S]*?\*\//g, "");

  /** Os valores (o que vem depois do ":") de cada declaração das propriedades pedidas. */
  function valoresDe(css: string, propriedade: RegExp): { propriedade: string; valor: string }[] {
    const achados: { propriedade: string; valor: string }[] = [];
    for (const m of semComentarios(css).matchAll(/([a-z-]+)\s*:\s*([^;{}]*)(?=[;}])/g)) {
      if (propriedade.test(m[1])) achados.push({ propriedade: m[1], valor: m[2].trim() });
    }
    return achados;
  }
  const letra = /^font-size$/;
  const canto = /^border(-(top|bottom)-(left|right))?-radius$/;
  const espaco = /^(padding|margin|gap|row-gap|column-gap)(-(top|right|bottom|left|inline|block))?$/;
  /** Um número em px escrito à mão (com sinal e decimais). */
  const pixels = (valor: string) => [...valor.matchAll(/(?<![\w.-])-?\d+(?:\.\d+)?px(?![\w-])/g)].map((m) => m[0]);

  it("o estilo (src/estilo/) não tem tamanho de letra nem canto escrito à mão: tudo vem de var(--nome)", () => {
    const soltos = [...valoresDe(arquivos["src/estilo"], letra), ...valoresDe(arquivos["src/estilo"], canto)].filter((d) => pixels(d.valor).length > 0);
    expect(soltos).toEqual([]);
    // Os tamanhos relativos (em, rem, %) e o 50% do círculo continuam: não são px.
  });

  it("os espaços de 1 a 28 px também não (os maiores são medidas de uma peça só)", () => {
    for (const nome of ["src/estilo", "marca.css", "abelha.css"] as const) {
      const soltos = valoresDe(arquivos[nome], espaco).filter((d) => pixels(d.valor).some((px) => Math.abs(parseFloat(px)) <= 28));
      expect(soltos, nome).toEqual([]);
    }
  });

  it("o marca.css e o abelha.css também não têm tamanho de letra nem canto em px (a abelha tem um de 1,5 px do desenho)", () => {
    for (const nome of ["marca.css", "abelha.css"] as const) {
      const soltos = [...valoresDe(arquivos[nome], letra), ...valoresDe(arquivos[nome], canto)].filter((d) => pixels(d.valor).length > 0 && d.valor !== "1.5px");
      expect(soltos, nome).toEqual([]);
    }
  });

  it("toda variável de medida usada existe no tema.css, uma vez só, no :root", () => {
    const raiz = tema.slice(tema.indexOf(":root {"), tema.indexOf(':root,\n:root[data-tema="claro"]'));
    const usadas = new Set<string>();
    for (const css of Object.values(arquivos)) for (const m of css.matchAll(/var\((--(?:letra|canto|esp)-[a-z0-9-]+)\)/g)) usadas.add(m[1]);
    expect(usadas.size).toBeGreaterThan(20);
    for (const v of usadas) {
      expect(raiz, `${v} no :root das medidas`).toContain(`${v}:`);
      expect(tema.match(new RegExp(`${v}:`, "g"))?.length, `${v} declarada uma vez só`).toBe(1);
    }
  });

  it("as medidas estão fora dos temas, e o número no nome é o valor", () => {
    const temas = tema.slice(tema.indexOf(':root,\n:root[data-tema="claro"]'), tema.lastIndexOf(":root {"));
    expect(temas).not.toMatch(/--(letra|canto|esp)-/);
    const declaradas = [...tema.matchAll(/--esp-(\d+): (\d+)px;/g)];
    expect(declaradas.length).toBeGreaterThan(0);
    for (const [, n, px] of declaradas) expect(px).toBe(n); // o número do nome é o valor
    const letras = [...tema.matchAll(/--letra-([\d-]+): ([\d.]+)px;/g)];
    for (const [, n, px] of letras) expect(parseFloat(n.replace("-", "."))).toBe(parseFloat(px));
    const cantos = [...tema.matchAll(/--canto-(\d+): (\d+)px;/g)];
    for (const [, n, px] of cantos) expect(px).toBe(n);
  });

  it("nenhum .tsx escreve tamanho de letra, canto ou espaço à mão num style (a conta de um recuo, por exemplo, fica)", () => {
    // Vigia só o que a 0e tirou: margin em número. O paddingLeft do Editor.tsx vem de uma conta.
    for (const arq of ["src/editor/Editor.tsx", "src/editor/JanelaDaNota.tsx", "src/telas/FormularioDeReferencia.tsx", "src/editor/JanelinhaDaCitacao.tsx"]) {
      expect(readFileSync(arq, "utf-8"), arq).not.toMatch(/style=\{\{[^}]*\b(margin|fontSize|borderRadius|gap)\s*:\s*\d/);
    }
  });
});

// R0a: a moldura parada. Só as áreas de conteúdo rolam, e só na vertical. O `overflow: hidden` esconde o que passa da
// janela mas deixa o código rolar (foco, scrollIntoView, a roda do mouse que chega ao fim do texto); o `overflow: clip` não.
// O comportamento foi conferido num Chrome de verdade (menu Inserir + setas, peça solta fora da janela, roda além do fim do
// texto); aqui o teste vigia as regras que o seguram, porque o vitest não desenha a tela.
describe("CSS: a moldura parada (R0a)", () => {
  const app = lerOEstilo().replace(/\/\*[\s\S]*?\*\//g, ""); // sem os comentários, que ficam em cima das regras

  /** As declarações de todas as regras cujo seletor é exatamente este (várias regras do mesmo seletor se juntam). */
  function regra(seletor: string): Record<string, string> {
    const declaracoes: Record<string, string> = {};
    for (const m of app.matchAll(/(^|\n)([^{}\n][^{}]*?)\s*\{([^{}]*)\}/g)) {
      if (m[2].trim() !== seletor) continue;
      for (const d of m[3].matchAll(/([a-z-]+)\s*:\s*([^;]+);/g)) declaracoes[d[1]] = d[2].trim();
    }
    return declaracoes;
  }

  it("a página não rola: html travado na janela, sem elástico, e o body preso nela", () => {
    const html = regra("html");
    expect(html.height).toBe("100%");
    expect(html.overflow).toBe("hidden");
    expect(html["overscroll-behavior"]).toBe("none");
    const body = regra("body");
    expect(body.position).toBe("fixed");
    expect(body.inset).toBe("0");
    expect(body.overflow).toBe("clip");
    expect(body["overscroll-behavior"]).toBe("none");
  });

  it("a .tela é o pai das peças soltas e corta o que passa dela, sem deixar rolar nem por código", () => {
    const tela = regra(".tela");
    expect(tela.position).toBe("relative");
    expect(tela.overflow).toBe("clip");
    expect(tela.height).toBe("100%"); // e não 100vh: a altura da janela, e não a da página
  });

  it("a lista do menu (a peça Menu: Inserir passa de 900 px) rola por dentro, e só na vertical", () => {
    const lista = regra(".ap-menu__lista");
    expect(lista["overflow-y"]).toBe("auto");
    expect(lista["overflow-x"]).toBe("hidden");
  });

  it("o conteúdo da tela Trabalhos e a gaveta não deixam nada deslizar para o lado", () => {
    // Nada é uma área de rolagem para o lado (hidden, auto ou scroll deixariam o conteúdo deslizar): o .tt-conteudo e a gaveta
    // seguram o lado com overflow-x: clip, e as peças soltas (o menu ⋯ das últimas linhas) abrem para fora delas.
    expect(regra(".tt-conteudo")["overflow-x"]).toBe("clip");
    expect(regra(".tt-conteudo")["overflow-y"]).toBe("auto");
    expect(regra(".gaveta")["overflow-x"]).toBe("clip");
  });
});
