// O trecho colado de um PDF (R15c), com o texto que sai dos PDFs do artigo de teste (testes/colar/LEIA-ME.md).
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { remendar } from "./remendar";

const ler = (nome: string) => readFileSync(`testes/colar/${nome}`, "utf8");

describe("remendar o que veio de um PDF", () => {
  it.each(["pdf-em-coluna.txt", "pdf-em-pagina.txt"])("os parágrafos do artigo voltam inteiros: %s", (nome) => {
    const cru = ler(nome);
    expect(cru.match(/-\n/g)!.length).toBeGreaterThan(60);
    expect(remendar(cru).split("\n")).toEqual(ler("pdf-esperado.txt").trimEnd().split("\n"));
  });

  it.each([
    ["a popula-\nção em situação", "a população em situação"],
    ["o bem-\nestar social", "o bem-estar social"],
    ["tornou-\nse comum", "tornou-se comum"],
    ["para fazê-\nlo depois", "para fazê-lo depois"],
    ["na maior par-\nte dos casos", "na maior parte dos casos"],
    ["a clas-\nse média", "a classe média"],
    ["ex-\npresidente", "ex-presidente"],
    ["uma ex-\nperiência", "uma experiência"],
    ["sem-\nteto", "sem-teto"],
    ["um sem-\nblante", "um semblante"],
    ["histórico-\ncultural", "histórico-cultural"],
    ["teórico-\n-metodológico", "teórico-metodológico"],
    ["a histó-\nria", "a história"],
    ["pós-\ngraduação", "pós-graduação"],
    ["São Paulo-\nBrasil", "São Paulo-Brasil"],
    ["entre 2019-\n2020", "entre 2019-2020"],
    ["popu\u00ad\nlação", "população"],
    ["o guarda-chu-\nva", "o guarda-chuva"],
    ["médico-\nhospitalar e, no fim, médico-hospitalar", "médico-hospitalar e, no fim, médico-hospitalar"],
  ])("%j", (cru, certo) => expect(remendar(cru)).toBe(certo));

  it("a linha em branco separa parágrafos, e a virada de página não", () => {
    expect(remendar("Um parágrafo\r\nem duas linhas.\r\n\r\nOutro.")).toBe("Um parágrafo em duas linhas.\nOutro.");
    expect(remendar("antes da virada\n\fdepois dela")).toBe("antes da virada depois dela");
  });

  it("o número de nota grudado na palavra e o travessão ficam como estão", () => {
    expect(remendar("a política12 pública\nno Brasil –\ne fora")).toBe("a política12 pública no Brasil – e fora");
    expect(remendar("um travessão -\nassim")).toBe("um travessão - assim");
  });
  it("texto de uma linha só não muda", () => expect(remendar("O bem-estar social.")).toBe("O bem-estar social."));
});
