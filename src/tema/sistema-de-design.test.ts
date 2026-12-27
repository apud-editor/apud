import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { VARIAVEIS_DE_ANTES } from "./variaveis-de-antes";

// R5d: o tema.css confere com a ficha do sistema de design (documentos/consulta/sistema-de-design.md).
// As seções 2 (as cores) e 3 (a escala e as sombras) da ficha têm um formato fixo: uma linha por nome, com o nome
// entre crases na primeira coluna. Se um valor mudar num lugar só (na ficha ou no tema.css), este teste avisa.

const ficha = readFileSync("documentos/consulta/sistema-de-design.md", "utf-8");
const tema = readFileSync("src/tema/tema.css", "utf-8").replace(/\/\*[\s\S]*?\*\//g, "");

/** O texto de uma seção da ficha, do título dela até o título da próxima. */
function secao(inicio: string, fim: string): string {
  const a = ficha.indexOf(inicio);
  const b = ficha.indexOf(fim);
  expect(a, inicio).toBeGreaterThan(-1);
  expect(b, fim).toBeGreaterThan(a);
  return ficha.slice(a, b);
}

/** As linhas de tabela que começam com um nome entre crases, já separadas em células. */
function linhas(texto: string): string[][] {
  return texto
    .split("\n")
    .filter((l) => /^\| `/.test(l))
    .map((l) =>
      l
        .split("|")
        .slice(1, -1)
        .map((c) => c.trim()),
    );
}

const semCrases = (c: string) => c.replace(/^`|`$/g, "");
/** Compara valores sem se importar com espaços (depois de vírgula, por exemplo) nem com maiúsculas. */
const normalizar = (v: string) => v.toLowerCase().replace(/\s+/g, " ").replace(/\s*,\s*/g, ",").replace(/\(\s+/g, "(").trim();

/** As variáveis de um trecho do tema.css, por nome. */
function variaveis(trecho: string): Map<string, string> {
  const mapa = new Map<string, string>();
  for (const m of trecho.matchAll(/(--[a-z0-9-]+)\s*:\s*([^;]+);/g)) mapa.set(m[1], normalizar(m[2]));
  return mapa;
}

const iniClaro = tema.indexOf(':root,\n:root[data-tema="claro"]');
const iniEscuro = tema.indexOf(':root[data-tema="escuro"]');
const iniFinal = tema.lastIndexOf(":root {");
const medidas = variaveis(tema.slice(tema.indexOf(":root {"), iniClaro));
const claro = variaveis(tema.slice(iniClaro, iniEscuro));
const escuro = variaveis(tema.slice(iniEscuro, iniFinal));

describe("tema.css contra a ficha do sistema de design (seção 2: as cores)", () => {
  const s2 = secao("## 2.", "## 3.");
  const cores = linhas(s2).filter((c) => c.length === 4);

  it("a ficha tem as cores que o teste espera ler", () => {
    expect(cores.length).toBeGreaterThan(50);
    const nomes = cores.map((c) => semCrases(c[0]));
    expect(new Set(nomes).size).toBe(nomes.length); // nenhum nome repetido
  });

  it("cada cor existe no claro e no escuro com o valor da ficha", () => {
    for (const [nome, vClaro, vEscuro] of cores.map((c) => [semCrases(c[0]), c[1], c[2]])) {
      expect(claro.get(`--${nome}`), `--${nome} no claro`).toBe(normalizar(vClaro));
      expect(escuro.get(`--${nome}`), `--${nome} no escuro`).toBe(normalizar(vEscuro));
    }
  });

  it("nenhuma cor de antes da reforma sobrou: nenhum sufixo -antes e nenhuma variável da lista das que saíram", () => {
    for (const nome of VARIAVEIS_DE_ANTES) {
      expect(claro.has(nome), `${nome} no claro`).toBe(false);
      expect(escuro.has(nome), `${nome} no escuro`).toBe(false);
    }
    expect([...claro.keys(), ...escuro.keys()].filter((n) => n.endsWith("-antes"))).toEqual([]);
    // O --mel é uma variável só, declarada uma vez em cada tema.
    expect(tema.match(/--mel\s*:/g)?.length).toBe(2);
  });
});

describe("tema.css contra a ficha do sistema de design (seção 3: a escala)", () => {
  const s3 = secao("## 3.", "## 4.");
  const trecho = (a: string, b?: string) => s3.slice(s3.indexOf(a), b ? s3.indexOf(b) : undefined);

  it("a letra: tamanho, entrelinha e peso de cada degrau", () => {
    const degraus = linhas(trecho("### A letra", "### Os cantos"));
    expect(degraus.length).toBe(10);
    for (const [nome, tamanho, entrelinha, peso] of degraus.map((c) => [semCrases(c[0]), c[1], c[2], c[3]])) {
      expect(medidas.get(`--${nome}`), `--${nome}`).toBe(normalizar(tamanho));
      expect(medidas.get(`--${nome}-linha`), `--${nome}-linha`).toBe(normalizar(entrelinha));
      expect(medidas.get(`--${nome}-peso`), `--${nome}-peso`).toBe(normalizar(peso));
    }
  });

  it("os cantos, as alturas de botão e os espaços", () => {
    for (const [inicio, fim] of [
      ["### Os cantos", "### As alturas"],
      ["### As alturas", "### Os espaços"],
      ["### Os espaços", "### As sombras"],
    ]) {
      const itens = linhas(trecho(inicio, fim));
      expect(itens.length, inicio).toBeGreaterThan(3);
      for (const [nome, valor] of itens.map((c) => [semCrases(c[0]), c[1]])) {
        expect(medidas.get(`--${nome}`), `--${nome}`).toBe(normalizar(valor));
      }
    }
  });

  it("as sete sombras, nos dois temas", () => {
    const sombras = linhas(trecho("### As sombras"));
    expect(sombras.map((c) => semCrases(c[0]))).toEqual(["sombra-relevo", "sombra-topo", "sombra-folha", "sombra-deitada", "sombra-ficha", "sombra-flutua", "sombra-janela"]);
    for (const [nome, vClaro, vEscuro] of sombras.map((c) => [semCrases(c[0]), semCrases(c[1]), semCrases(c[2])])) {
      expect(claro.get(`--${nome}`), `--${nome} no claro`).toBe(normalizar(vClaro));
      expect(escuro.get(`--${nome}`), `--${nome} no escuro`).toBe(normalizar(vEscuro));
    }
  });
});

describe("tema.css contra a ficha do sistema de design (movimento, letra e contornos)", () => {
  it("os dois tempos e a curva da seção 4", () => {
    expect(ficha).toContain("0,24 s");
    expect(ficha).toContain("0,36 s");
    expect(ficha).toContain("cubic-bezier(.2,.8,.2,1)");
    expect(medidas.get("--tempo-gaveta")).toBe("0.24s");
    expect(medidas.get("--tempo-foco")).toBe("0.36s");
    expect(medidas.get("--curva")).toBe("cubic-bezier(0.2,0.8,0.2,1)");
  });

  it("a família da letra e os oito arquivos que ela precisa vêm dentro do programa", () => {
    const familia = ficha.match(/A família: `([^`]+)`/)?.[1];
    expect(familia).toBe('"IBM Plex Sans", "Segoe UI", system-ui, sans-serif');
    expect(medidas.get("--fonte-interface")).toBe(normalizar(familia ?? ""));
    for (const peso of [400, 500, 600, 700]) {
      for (const estilo of ["normal", "italic"]) {
        const arquivo = `IBMPlexSans-${peso}-${estilo}.woff2`;
        expect(tema, arquivo).toContain(`/fontes/ibm-plex-sans/${arquivo}`);
        expect(() => readFileSync(`public/fontes/ibm-plex-sans/${arquivo}`), arquivo).not.toThrow();
      }
    }
    expect(readFileSync("public/fontes/ibm-plex-sans/LICENCA-IBMPlexSans.txt", "utf-8")).toContain("SIL Open Font License");
  });

  it("a letra do app é a IBM Plex Sans (a --fonte-interface), e nenhuma Open Sans sobrou", () => {
    expect(tema).toMatch(/:root \{\s*font-family: var\(--fonte-interface\)/);
    expect(tema).not.toMatch(/Open Sans/);
  });

  it("os contornos do bloco, de seleção, do campo e de foco existem (etapa 10: mel na moldura, tinta no foco)", () => {
    expect(medidas.get("--contorno-bloco")).toBe("0 0 0 1px var(--moldura-do-bloco)");
    expect(medidas.get("--contorno-selecao")).toBe("0 0 0 1.5px var(--texto),0 0 0 4.5px var(--halo)");
    expect(medidas.get("--contorno-campo")).toBe("0 0 0 3px var(--halo)");
    expect(medidas.get("--contorno-foco")).toBe("2px solid var(--texto)");
    expect(medidas.get("--contorno-foco-folga")).toBe("2px");
  });
});
