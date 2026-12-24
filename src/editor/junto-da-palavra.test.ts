// R18a: o número da citação e o da nota de rodapé ficam na linha da palavra de antes. O jsdom não quebra linhas: aqui se
// confere o que a tela marca e o que o estilo diz; a quebra foi medida num Chrome de verdade (documentos/estado/R18a.md).

import { getSchema } from "@tiptap/core";
import { Node as NoPM } from "@tiptap/pm/model";
import { describe, expect, it } from "vitest";
import { ehNumeroDeChamada } from "../citacoes/sobrescrito";
import type { Bloco } from "../documento/modelo";
import { editorDosBlocos } from "../documento/tiptap";
import { lerOEstilo } from "../estilo/ler-o-estilo";
import { ControleDaBarra, extensoesDoApud } from "./extensoes";
import { espacosAntesDasChamadas } from "./junto-da-palavra";

const esquema = getSchema(extensoesDoApud(new ControleDaBarra()));
const texto = (blocos: Bloco[]) => NoPM.fromJSON(esquema, editorDosBlocos(blocos));

describe("o número não cai sozinho na linha de baixo", () => {
  it("marca o espaço logo antes de cada citação e de cada nota, e só ele", () => {
    const citacao = { citacao: { tipo: "parenteses" as const, obras: [{ referencia: "silva" }] } };
    const doc = texto([
      { tipo: "paragrafo", trechos: [{ texto: "A escuta " }, citacao, { texto: " e a fala" }, { nota: { trechos: [{ texto: "Nota." }] } }, { texto: "." }] },
      { tipo: "paragrafo", trechos: [citacao, { texto: " abre a frase  " }, { nota: { trechos: [{ texto: "Outra." }] } }] },
    ]);
    const marcados = espacosAntesDasChamadas(doc);
    expect(marcados.map(({ de, ate }) => doc.textBetween(de, ate))).toEqual([" ", "  "]);
    for (const { ate } of marcados) expect(["citacao", "notaDeRodape"]).toContain(doc.nodeAt(ate)?.type.name);
  });

  it("o número, sobrescrito ou na linha, é chamada; o autor e a data, e só o ano, não", () => {
    expect(ehNumeroDeChamada([{ texto: "12", sobrescrito: true }])).toBe(true);
    expect(ehNumeroDeChamada([{ texto: "(12, p. 4)" }])).toBe(true);
    expect(ehNumeroDeChamada([{ texto: "[1]" }])).toBe(true);
    expect(ehNumeroDeChamada([{ texto: "(2020)" }])).toBe(false);
    expect(ehNumeroDeChamada([{ texto: "(Silva, 2020)" }])).toBe(false);
    expect(ehNumeroDeChamada([])).toBe(false);
  });

  it("o estilo não deixa quebrar no espaço marcado, nem antes do número da nota", () => {
    const css = lerOEstilo();
    expect(css).toMatch(/\.espaco-antes-da-chamada:has\(\+ :is\(\.chamada, \.nota-de-rodape\)\) \{\s*white-space: nowrap;/);
    const nota = css.slice(css.indexOf(".texto .nota-de-rodape {"));
    expect(nota.slice(0, nota.indexOf("}"))).not.toMatch(/display:\s*inline-block/);
    expect(css).toMatch(/\.nota-de-rodape::before \{\s*content: "\\2060" counter\(nota-de-rodape\);/);
  });
});
