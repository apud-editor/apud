import { readdirSync, readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

// R6e (pendência 30): as camadas da tela de escrita numa ordem só, escrita num lugar só (o bloco "As camadas" do
// tema.css, as variáveis --camada-*). O CSS de cada peça usa o nome da camada, e nunca um número solto (os números pequenos
// de dentro de uma peça só, de 1 a 3, continuam). Do fundo para a frente:
//   gaveta · tira · o Localizar · a Prévia ou a Estrutura por cima do texto · a barra · o cabeçalho
//   · o aviso · o véu e as janelas · menus, janelinhas e dicas.
// Por que nessa ordem:
// - o véu das janelas cobre a moldura toda, o cabeçalho e a barra também (pendência 30; antes eles ficavam por cima do véu);
// - a Prévia por cima do texto fica acima do Localizar (o Ctrl+F fecha a camada) e abaixo da barra (a sombra da barra cai
//   inteira, sem um corte onde a camada começa);
// - o aviso do canto fica acima da moldura que divide o canto com ele (o ✕ do erro nunca some, R6g) e abaixo da janela
//   (um aviso fica atrás do véu de uma janela aberta, R5e-2);
// - o menu, a janelinha e a dica abrem por cima da janela.

const ORDEM = ["gaveta", "tira", "localizar", "por-cima", "barra", "cabecalho", "aviso", "janela", "flutua"] as const;

const semComentarios = (css: string) => css.replace(/\/\*[\s\S]*?\*\//g, "");
const estilo = (arquivo: string) => semComentarios(readFileSync(`src/estilo/${arquivo}`, "utf-8"));
const tema = semComentarios(readFileSync("src/tema/tema.css", "utf-8"));

const numeroDe = (nome: string): number => {
  const m = new RegExp(`--camada-${nome}\\s*:\\s*(\\d+)\\s*;`).exec(tema);
  if (!m) throw new Error(`--camada-${nome} não está no tema.css`);
  return Number(m[1]);
};

/** O valor do z-index da regra, com o nome da camada resolvido para o número. */
function zDe(arquivo: string, seletor: string): number {
  const escapado = seletor.replace(/[.[\]()*="+:>~^$|\\]/g, "\\$&");
  const m = new RegExp(`(?:^|[\\n}])${escapado}\\s*\\{([^}]*)\\}`).exec(estilo(arquivo));
  const z = m && /z-index:\s*([^;]+);/.exec(m[1]);
  if (!z) throw new Error(`sem z-index em ${seletor} (${arquivo})`);
  const v = z[1].trim();
  const camada = /^var\(--camada-([a-z-]+)\)$/.exec(v);
  return camada ? numeroDe(camada[1]) : Number(v);
}

describe("as camadas da tela de escrita (R6e, pendência 30)", () => {
  it("o tema.css tem as nove camadas, uma vez só cada uma, em ordem crescente", () => {
    const numeros = ORDEM.map((nome) => {
      expect(tema.match(new RegExp(`--camada-${nome}\\s*:`, "g"))?.length, nome).toBe(1);
      return numeroDe(nome);
    });
    expect(numeros).toEqual([...numeros].sort((a, b) => a - b));
    expect(new Set(numeros).size).toBe(ORDEM.length);
    // Nenhuma camada a mais, escrita em outro lugar.
    expect([...tema.matchAll(/--camada-([a-z-]+)\s*:/g)].map((m) => m[1])).toEqual([...ORDEM]);
  });

  it("cada peça usa a camada dela pelo nome", () => {
    const usos: [string, string, (typeof ORDEM)[number]][] = [
      ["moldura.css", ".md-gaveta", "gaveta"],
      ["moldura.css", ".md-tira", "tira"],
      ["localizar.css", ".localizar-lugar", "localizar"],
      ["moldura.css", ".md-gaveta[data-por-cima]", "por-cima"],
      ["moldura.css", ".md-gaveta[data-camada]", "por-cima"],
      ["moldura.css", ".md-barra", "barra"],
      ["moldura.css", ".md-cabecalho", "cabecalho"],
      ["pecas-aviso.css", ".ap-aviso", "aviso"],
      // R6i: o cartãozinho "Tab transformar em citação" e as teclas da citação aberta (R14g) são um aviso; na nota, ficam por cima da janelinha dela.
      ["citar.css", ".citar-dica", "aviso"],
      ["citar.css", ".citar-dica[data-na-nota]", "flutua"],
      ["pecas-janela.css", ".ap-janela-veu", "janela"],
      ["pecas-menu.css", ".ap-menu", "flutua"],
      ["pecas-janelinha.css", ".ap-janelinha", "flutua"],
      ["pecas-dica.css", ".ap-ajuda-cartao", "flutua"],
    ];
    for (const [arquivo, seletor, camada] of usos) {
      expect(zDe(arquivo, seletor), `${seletor} em ${arquivo}`).toBe(numeroDe(camada));
    }
  });

  it("nenhum z-index solto em nenhum arquivo de src/estilo: o nome da camada, ou um número de dentro de uma peça (de 1 a 3)", () => {
    // Os que sobram acima de 3 são camadas de dentro de uma tela só, que não se misturam com as da moldura (o Trabalhos, o
    // modo foco e as marcas do texto); cada um está aqui com o motivo. Um z-index novo, de um arquivo qualquer, falha.
    const dentroDaTela: Record<string, number[]> = {
      "trabalhos.css": [6, 8], // a barra do alto (8) abaixo do véu das janelas e acima do cartão "Selecionar" (6)
      "modo-foco.css": [6, 7, 8], // o modo foco: a camada transparente, a barra de estado, o "Sair" e a alça de arrastar
      "texto-do-editor.css": [4, 5], // o ⚙ da margem e a linha de soltura, dentro da folha
    };
    const arquivos = readdirSync("src/estilo").filter((n) => n.endsWith(".css"));
    expect(arquivos.length).toBeGreaterThan(40);
    for (const arquivo of arquivos) {
      for (const m of estilo(arquivo).matchAll(/z-index:\s*([^;]+);/g)) {
        const v = m[1].trim();
        if (/^var\(--camada-[a-z-]+\)$/.test(v)) continue;
        const n = Number(v);
        expect(n <= 3 || (dentroDaTela[arquivo] ?? []).includes(n), `${arquivo}: z-index ${v}`).toBe(true);
      }
    }
  });

  it("o véu das janelas cobre o cabeçalho e a barra da tela de escrita, a Prévia por cima e as gavetas", () => {
    const veu = zDe("pecas-janela.css", ".ap-janela-veu");
    for (const nome of ["cabecalho", "barra", "por-cima", "tira", "gaveta", "localizar"] as const) expect(numeroDe(nome), nome).toBeLessThan(veu);
  });

  it("o aviso do canto fica acima da tira, das gavetas e da Prévia por cima, e abaixo da janela", () => {
    const aviso = zDe("pecas-aviso.css", ".ap-aviso");
    for (const nome of ["tira", "gaveta", "por-cima", "barra", "cabecalho"] as const) expect(aviso, nome).toBeGreaterThan(numeroDe(nome));
    expect(aviso).toBeLessThan(zDe("pecas-janela.css", ".ap-janela-veu"));
  });

  it("o menu, a janelinha e a dica abrem por cima da janela", () => {
    const veu = zDe("pecas-janela.css", ".ap-janela-veu");
    for (const [arquivo, seletor] of [["pecas-menu.css", ".ap-menu"], ["pecas-janelinha.css", ".ap-janelinha"], ["pecas-dica.css", ".ap-ajuda-cartao"]]) expect(zDe(arquivo, seletor)).toBeGreaterThan(veu);
  });

  it("a Prévia por cima do texto fica acima do Localizar e abaixo da barra", () => {
    expect(numeroDe("por-cima")).toBeGreaterThan(numeroDe("localizar"));
    expect(numeroDe("por-cima")).toBeLessThan(numeroDe("barra"));
  });

  it("a barra do alto da tela Trabalhos fica abaixo do véu das janelas: uma janela alta (Novo trabalho) não some por baixo dela", () => {
    expect(zDe("trabalhos.css", ".tt-barra")).toBeLessThan(zDe("pecas-janela.css", ".ap-janela-veu"));
    expect(zDe("trabalhos.css", ".tt-barra")).toBeGreaterThan(zDe("trabalhos.css", ".tt-selecionar"));
  });
});
