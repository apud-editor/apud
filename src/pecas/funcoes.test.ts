import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { FUNCOES, NOMES_DE_ICONE } from "./funcoes";
import { TRACOS } from "./tracos";

// A tabela "função → ícone" do documento da etapa 4 e os sete do menu Inserir da ficha do sistema de design:
// toda função da tabela tem ícone no código, e o ícone é o que o documento diz.

const visual = readFileSync("documentos/consulta/reforma-decisoes-visual.md", "utf-8");
const ficha = readFileSync("documentos/consulta/sistema-de-design.md", "utf-8");

/** As linhas de duas colunas de uma tabela, do título da seção até a próxima. */
function tabelaDe(texto: string, inicio: string, fim: string): string[][] {
  const a = texto.indexOf(inicio);
  const b = texto.indexOf(fim, a);
  expect(a, inicio).toBeGreaterThan(-1);
  expect(b, fim).toBeGreaterThan(a);
  return texto
    .slice(a, b)
    .split("\n")
    .filter((l) => l.startsWith("| ") && !l.startsWith("| ---") && !l.startsWith("| Função") && !l.startsWith("| Ação"))
    .map((l) => l.split("|").slice(1, -1).map((c) => c.trim()));
}

const nomesIconoir = (celula: string) => [...celula.matchAll(/`([a-z0-9-]+)`/g)].map((m) => m[1]);

describe("a tabela função → ícone (reforma-decisoes-visual.md, seção 4)", () => {
  const principal = tabelaDe(visual, "**Função → ícone", "**Os quatro da Lucide**");
  const lucide = tabelaDe(visual, "**Os quatro da Lucide**", "**Os quatro desenhados**");
  const inserir = tabelaDe(visual, "**Nota de 16/12/2026 (R5d): os sete ícones", "A Lista de referências usa");

  it("o teste leu as tabelas (e não zero linhas)", () => {
    expect(principal.length).toBeGreaterThan(45);
    expect(lucide.length).toBe(4);
    expect(inserir.length).toBe(8);
  });

  const porFuncao = (funcao: string) => NOMES_DE_ICONE.filter((n) => FUNCOES[n].funcao === funcao);

  it("toda função da tabela principal tem ícone, e é o que a tabela diz", () => {
    for (const [funcao, icone] of principal) {
      const nomes = porFuncao(funcao);
      expect(nomes.length, `função "${funcao}" sem ícone`).toBeGreaterThan(0);
      const tracos = nomes.map((n) => FUNCOES[n].traco);
      const esperados = nomesIconoir(icone);
      if (esperados.length) {
        for (const e of esperados) expect(tracos, `${funcao}: ${e}`).toContain(`iconoir:${e}`);
        expect(nomes.length, `${funcao}: quantidade`).toBe(esperados.length);
      } else {
        // "desenhado (abaixo)": o traço é do Apud
        expect(icone, funcao).toContain("desenhado");
        expect(tracos.every((t) => t.startsWith("desenhado:")), funcao).toBe(true);
      }
    }
  });

  it("as quatro funções da Lucide e os dois traços sem a haste do +", () => {
    for (const [funcao, icone] of lucide) {
      const nomes = porFuncao(funcao);
      expect(nomes.length, funcao).toBe(1);
      const lucideNome = nomesIconoir(icone)[0];
      const traco = FUNCOES[nomes[0]].traco;
      if (lucideNome) expect(traco).toBe(`lucide:${lucideNome}`);
      else expect(traco).toMatch(/^lucide:.+\/sem-haste$/); // "o mesmo, sem a haste do +"
    }
  });

  it("as quatro desenhadas existem (Destravado e Preferências estão na tabela principal)", () => {
    for (const funcao of ["Juntar células", "Separar células"]) expect(porFuncao(funcao).length, funcao).toBe(1);
    expect(visual).toContain("**Os quatro desenhados**");
  });

  it("os sete do menu Inserir, mais a Lista de referências (que usa o book)", () => {
    for (const [funcao, icone] of inserir) {
      if (icone.startsWith("desenhado")) {
        expect(porFuncao(funcao).every((n) => FUNCOES[n].traco.startsWith("desenhado:")), funcao).toBe(true);
        continue;
      }
      expect(porFuncao(funcao).map((n) => FUNCOES[n].traco), funcao).toEqual([`iconoir:${nomesIconoir(icone)[0]}`]);
    }
    expect(FUNCOES["lista-de-referencias"].traco).toBe("iconoir:book");
    // a ficha do sistema de design (seção 6) repete os mesmos sete
    for (const [funcao, icone] of inserir) if (!icone.startsWith("desenhado")) expect(ficha).toContain(`${funcao} \`${nomesIconoir(icone)[0]}\``);
  });

  it("os oito que faltavam no menu Inserir (R6n-2, conjunto A escolhido pelo Francisco em 19/12/2026)", () => {
    const oito = tabelaDe(visual, "**Nota de 19/12/2026 (R6n-2): os oito ícones", "Escolhidos entre três conjuntos");
    expect(oito.length).toBe(8);
    for (const [funcao, icone] of oito) {
      expect(porFuncao(funcao).map((n) => FUNCOES[n].traco), funcao).toEqual([`iconoir:${nomesIconoir(icone)[0]}`]);
      expect(ficha).toContain(`${funcao} \`${nomesIconoir(icone)[0]}\``);
    }
  });

  it("todo traço usado existe em tracos.ts, e nenhum traço sobra sem uso", () => {
    const usados = new Set(NOMES_DE_ICONE.map((n) => FUNCOES[n].traco));
    for (const t of usados) expect(TRACOS[t], t).toBeDefined();
    expect([...Object.keys(TRACOS)].filter((t) => !usados.has(t))).toEqual([]);
  });

  it("a alça do bloco são seis pontos cheios, como o ⠿ de antes (o Francisco gostava dele)", () => {
    expect(FUNCOES.mover.traco).toBe("desenhado:alca");
    expect(TRACOS["desenhado:alca"].filter((t) => t.t === "circle")).toHaveLength(6);
    expect(visual).toContain("**Alça**");
  });

  it("o “⋯” é desenhado pelo Apud (R8g): o desenho está no documento", () => {
    expect(FUNCOES.mais.traco).toBe("desenhado:mais");
    expect(visual).toContain("**Mais (⋯)**");
    expect(visual).toContain("raio 1,8 em x 4,8, 12 e 19,2");
  });

  it("o Modo foco é a barra de destaque (R8g, escolha do Francisco): três linhas, a do meio cheia, e o desenho está no documento", () => {
    expect(FUNCOES["modo-foco"].traco).toBe("desenhado:modo-foco");
    const tracos = TRACOS["desenhado:modo-foco"];
    expect(tracos).toHaveLength(3);
    expect(tracos.filter((t) => t.fill === "currentColor")).toHaveLength(1);
    expect(tracos.filter((t) => t.strokeOpacity)).toHaveLength(2);
    expect(visual).toContain("**Modo foco**");
    expect(visual).toContain(tracos[1].d!);
  });

  it("a Nota de rodapé e a Quebra de página são desenhos do Apud, diferentes um do outro (R14g), e estão no documento", () => {
    for (const nome of ["nota-de-rodape", "quebra-de-pagina", "pagina-deitada"] as const) {
      expect(FUNCOES[nome].traco).toBe(`desenhado:${nome}`);
      for (const t of TRACOS[FUNCOES[nome].traco]) expect(visual).toContain(t.d!);
    }
  });

  it("o desenho do Destravado e dos outros desenhados é o do documento", () => {
    expect(visual).toContain(TRACOS["desenhado:destravado"][0].d!);
    expect(visual).toContain("M4 6H6M11 6H20M4 12H13M18 12H20M4 18H8M13 18H20");
    expect(TRACOS["desenhado:preferencias"][0].d).toBe("M4 6H6M11 6H20M4 12H13M18 12H20M4 18H8M13 18H20");
  });
});

describe("a licença dos traços", () => {
  const origem = readFileSync("src/pecas/tracos.ts", "utf-8");
  const licencas = readFileSync("src/pecas/LICENCAS-DOS-ICONES.txt", "utf-8");

  it("diz de onde vêm os traços e que licença cada conjunto tem, e o texto das licenças está ao lado", () => {
    expect(origem).toContain("Iconoir");
    expect(origem).toContain("MIT");
    expect(origem).toContain("Lucide");
    expect(origem).toContain("ISC");
    expect(licencas).toContain("MIT License");
    expect(licencas).toContain("ISC License");
    expect(licencas).toContain("Luca Burgio");
  });
});
