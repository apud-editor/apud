// @vitest-environment jsdom
// A atualização na tela (R12c): ao lado da versão na janela "Sobre".
import { readFileSync, readdirSync } from "node:fs";
import { join, sep } from "node:path";
import { act } from "react";
import { describe, expect, it, vi } from "vitest";
import type { Atualizador, EstadoDaAtualizacao } from "../atualizacao/atualizador";
import { montagem } from "../pecas/montar-no-teste";
import { JanelaSobre } from "./Sobre";
import { JanelaPreferencias } from "./preferencias/JanelaPreferencias";

/** O texto do código sem os comentários de linha inteira nem os de bloco. */
const semComentarios = (texto: string) => texto.replace(/\/\*[\s\S]*?\*\//g, "").replace(/^\s*\/\/.*$/gm, "");

function deMentira(inicial: EstadoDaAtualizacao) {
  let estado = inicial;
  const ouvintes = new Set<() => void>();
  return {
    estado: () => estado,
    ouvir: (f: () => void) => (ouvintes.add(f), () => void ouvintes.delete(f)),
    procurar: vi.fn(async () => {}),
    esquecerAResposta: vi.fn(),
    recebeTestes: vi.fn(async () => false),
    atualizar: vi.fn(async () => {}),
    ligar: () => () => {},
    mudar(e: EstadoDaAtualizacao) {
      estado = e;
      ouvintes.forEach((f) => f());
    },
  } satisfies Atualizador & { mudar(e: EstadoDaAtualizacao): void };
}

describe("na janela Sobre, ao lado da versão", () => {
  const m = montagem();
  const lugar = () => document.querySelector(".sb-atualizacao");
  const abrir = async (e: EstadoDaAtualizacao) => {
    const a = deMentira(e);
    await m.desenhar(<JanelaSobre aoFechar={() => {}} atualizador={a} />);
    return a;
  };

  it("“Procurar atualização” procura", async () => {
    const a = await abrir({ tipo: "parado" });
    expect(lugar()!.textContent).toBe("Procurar atualização");
    await m.clicar(lugar()!.querySelector("button")!);
    expect(a.procurar).toHaveBeenCalledExactlyOnceWith();
    expect(a.esquecerAResposta).toHaveBeenCalledOnce();
  });

  it("cada resposta, com a frase dela", async () => {
    const a = await abrir({ tipo: "em-dia" });
    expect(lugar()!.textContent).toBe("Você tem a versão mais nova");
    await act(async () => a.mudar({ tipo: "falhou" }));
    expect(lugar()!.textContent).toBe("Não consegui procurar: confira a internetProcurar de novo");
    await act(async () => a.mudar({ tipo: "procurando" }));
    expect(lugar()!.textContent).toBe("Procurando…");
    await act(async () => a.mudar({ tipo: "baixando", versao: "0.1.700", porcento: 42 }));
    expect(lugar()!.textContent).toBe("Baixando a 0.1.700: 42%…");
    await act(async () => a.mudar({ tipo: "fechando", versao: "0.1.700" }));
    expect(lugar()!.textContent).toBe("Salvando para atualizar…");
  });

  it("“Atualizar para a 0.1.N” atualiza", async () => {
    const a = await abrir({ tipo: "nova", versao: "0.1.700" });
    await m.clicar(Array.from(lugar()!.querySelectorAll("button")).find((b) => b.textContent === "Atualizar para a 0.1.700")!);
    expect(a.atualizar).toHaveBeenCalledOnce();
  });

  it("fora do programa instalado, nada", async () => {
    await m.desenhar(<JanelaSobre aoFechar={() => {}} atualizador={null} />);
    expect(lugar()).toBeNull();
  });
});

describe("quem recebe versões de teste", () => {
  const m = montagem();
  const linha = () => document.querySelector(".sb-versao")!.textContent;

  it("o “Sobre” diz ao lado da versão; para os outros, nada", async () => {
    const a = deMentira({ tipo: "parado" });
    await m.desenhar(<JanelaSobre aoFechar={() => {}} atualizador={a} />);
    expect(linha()).not.toContain("teste");
    a.recebeTestes.mockResolvedValue(true);
    await m.desenhar(<JanelaSobre key="outra" aoFechar={() => {}} atualizador={a} />);
    await act(async () => {});
    expect(linha()).toMatch(/^Versão [^C]*Recebe versões de testeCopiar/);
  });

  it("nenhum texto da interface oferece versões de teste, nem fala do arquivo que as liga", () => {
    const achados = readdirSync("src", { recursive: true, encoding: "utf8" })
      .filter((f) => /\.(ts|tsx|css|html)$/.test(f) && !/\.test\.tsx?$/.test(f))
      .flatMap((f) => semComentarios(readFileSync(join("src", f), "utf8")).split("\n").filter((l) => /vers(ão|ões) de teste(?!s)|receber-testes|canal de teste/i.test(l)).map((l) => `${f.split(sep).join("/")}: ${l.trim()}`));
    expect(achados).toEqual([expect.stringMatching(/^telas\/SituacaoDaAtualizacao\.tsx: .*Recebe versões de teste/)]);
  });

  it("as Preferências não têm o assunto “Atualizações”", async () => {
    await m.desenhar(<JanelaPreferencias temaEscolhido="sistema" aoEscolherTema={() => {}} pasta="" aoMostrarAPasta={() => {}} aoAbrirSobre={() => {}} aoFechar={() => {}} troca={null} />);
    const assuntos = Array.from(document.querySelectorAll(".pf-assunto__titulo")).map((t) => t.textContent);
    expect(assuntos).toEqual(["Aparência", "Texto na tela", "Escrever", "Arquivos", "Obras"]);
  });
});
