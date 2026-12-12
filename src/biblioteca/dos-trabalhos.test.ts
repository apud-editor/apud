// Os trabalhos da pasta, lidos para a gaveta da biblioteca (5e-2).

import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { escreverArquivo, lerArquivo } from "../arquivos/formato";
import { ListaDosTrabalhos } from "../arquivos/lista-dos-trabalhos";
import type { Referencia } from "../documento/modelo";
import { comOTrabalhoAberto, lerOsTrabalhosDaPasta, type TrabalhoDaPasta } from "./dos-trabalhos";

const doDisco = lerArquivo(readFileSync(new URL("../../testes/artigos/univali-abnt/aqui-na-rua-nao-abnt.apud", import.meta.url), "utf8"));
if (!doDisco.ok) throw new Error(doDisco.erro);
const trabalho = doDisco.trabalho;
const silva: Referencia = { id: "s", tipo: "livro", autores: [{ sobrenome: "Silva", prenomes: "João" }], titulo: "Clínica", data: { ano: 2019 } };

describe("ler os trabalhos da pasta", () => {
  it("lê os que abrem, com o nome que a pessoa vê, e deixa de fora o estragado e o que não veio", async () => {
    const arquivos: Record<string, string | Error> = {
      "Pasta/Um.apud": escreverArquivo({ ...trabalho, nome: "Relato" }),
      "Dois.apud": "{ pela metade",
      "Tres.apud": new Error("sem permissão"),
    };
    const lista = new ListaDosTrabalhos({
      listar: async () => Object.keys(arquivos).map((arquivo, n) => ({ arquivo, modificado: n, tamanho: 1 })),
      ler: async (arquivo) => {
        const a = arquivos[arquivo];
        if (a instanceof Error) throw a;
        return a;
      },
    });
    const lidos = await lerOsTrabalhosDaPasta(lista);
    expect(lidos).toHaveLength(1);
    expect(lidos[0]).toMatchObject({ arquivo: "Pasta/Um.apud", nome: "Relato", criadoEm: trabalho.criadoEm });
    expect(lidos[0].referencias).toEqual(trabalho.documento.referencias);
  });
});

describe("o trabalho aberto no lugar do arquivo dele", () => {
  const lidos: TrabalhoDaPasta[] = [
    { arquivo: "A.apud", nome: "A", criadoEm: "2026-01-01", referencias: [] },
    { arquivo: "B.apud", nome: "B", criadoEm: "2026-01-02", referencias: [] },
  ];

  it("o que está na tela vale mais que o que está no disco", () => {
    const r = comOTrabalhoAberto(lidos, { arquivo: "B.apud", nome: "B novo", criadoEm: "2026-01-02", referencias: [silva] });
    expect(r.map((t) => t.nome)).toEqual(["A", "B novo"]);
    expect(r[1].referencias).toEqual([silva]);
  });

  it("um trabalho novo, que ainda não está na pasta, entra no fim", () => {
    const r = comOTrabalhoAberto(lidos, { arquivo: "C.apud", nome: "C", criadoEm: "2026-01-03", referencias: [silva] });
    expect(r.map((t) => t.nome)).toEqual(["A", "B", "C"]);
  });
});
