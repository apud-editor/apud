// R14c (30 e 31): uma busca só no programa inteiro (src/pecas/CampoDeBusca.tsx). Este teste barra uma feita à parte.
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

const codigo = (pasta: string): string[] =>
  readdirSync(pasta, { withFileTypes: true }).flatMap((e) => {
    const caminho = join(pasta, e.name);
    if (e.isDirectory()) return codigo(caminho);
    return /\.tsx?$/.test(e.name) && !/\.test\./.test(e.name) ? [caminho] : [];
  });

/** A peça, e a linha "Buscar na internet" da obra nova (não é um campo: é o botão com a lupa). */
const PODEM = ["src/pecas/CampoDeBusca.tsx", "src/telas/BuscaDeObra.tsx"];

describe("uma busca só", () => {
  const arquivos = codigo("src").map((nome) => ({ nome, texto: readFileSync(nome, "utf-8") }));

  it("nenhum campo de busca fora da peça, e a lupa só nela", () => {
    const fora = arquivos.filter((a) => !PODEM.includes(a.nome) && /type="search"|type: "search"|searchbox|nome="buscar"/.test(a.texto));
    expect(fora.map((a) => a.nome)).toEqual([]);
  });

  it("todo nome de busca é “Buscar …”, nunca “Procurar …” (o “Localizar” do texto fica de fora)", () => {
    const fora = arquivos.filter((a) => /(rotulo|placeholder|aria-label)=\{?"Procurar/.test(a.texto));
    expect(fora.map((a) => a.nome)).toEqual([]);
  });
});
