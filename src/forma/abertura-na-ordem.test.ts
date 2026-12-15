// R3g-1: o motor monta a Abertura na ordem dos blocos da lista do trabalho,
// com a quebra de página como bloco. Aqui, o PDF de verdade (o Typst):
// uma peça fora da ordem da norma sai onde está na lista; a quebra tirada
// entre dois resumos junta a página; a tirada depois da dedicatória ou da
// epígrafe não junta nada (pergunta (a) da R3g-1: essas quebras são fixas).

import { join } from "node:path";
import { NodeCompiler } from "@myriaddreamin/typst-ts-node-compiler";
import { describe, expect, it } from "vitest";
import { documentoParaTypstComLista } from "../conversor/com-lista";
import { documentoVazio, TITULO_REPETIDO, type BlocoDoTrabalho, type Documento } from "../documento/modelo";
import { modeloEmbutido } from "../modelos/embutidos";
import { elementosDaAbertura } from "./abertura";

const raiz = join(import.meta.dirname, "..", "..");
const compilador = NodeCompiler.create({ workspace: raiz, fontArgs: [{ fontPaths: [join(raiz, "public", "fontes")] }] });
const abnt = modeloEmbutido("ABNT");

const q: BlocoDoTrabalho = { tipo: "quebra" };
const paragrafo = (texto: string) => [[{ texto }]];
const dedicatoria: BlocoDoTrabalho = { tipo: "dedicatoria", paragrafos: paragrafo("À minha família.") };
const agradecimentos: BlocoDoTrabalho = { tipo: "agradecimentos", paragrafos: paragrafo("Aos colegas do estágio.") };
const epigrafe: BlocoDoTrabalho = { tipo: "epigrafe", paragrafos: paragrafo("Viver é muito perigoso."), autoria: "Guimarães Rosa" };
const resumo = (idioma: string, texto: string): BlocoDoTrabalho => ({ tipo: "resumo", idioma, trechos: [{ texto }], palavrasChave: ["estágio"] });
const texto: BlocoDoTrabalho[] = [
  { tipo: "titulo", nivel: 1, trechos: [{ texto: "Introdução" }] },
  { tipo: "paragrafo", trechos: [{ texto: "O texto começa aqui." }] },
];

function documento(abertura: BlocoDoTrabalho[]): Documento {
  const base = documentoVazio();
  return { ...base, dados: { ...base.dados, titulo: "O acolhimento", autores: ["Ana Souza"], instituicao: "Universidade", cidade: "Itajaí", ano: 2026 }, blocos: [...abertura, { ...TITULO_REPETIDO }, ...texto] };
}

/** Quantas páginas o PDF tem (a página do fim do texto, pelo Typst). */
function paginas(doc: Documento): number {
  const codigo = `${documentoParaTypstComLista(doc, abnt)}
#context [#metadata(here().page()) <apud-fim>]`;
  return (compilador.query({ mainFileContent: codigo }, { selector: "<apud-fim>", field: "value" }) as number[])[0];
}

describe("a Abertura na ordem dos blocos da lista (R3g-1)", () => {
  it("uma peça fora da ordem da norma sai onde está na lista: o sumário antes do resumo", () => {
    const doc = documento([{ tipo: "capa" }, q, { tipo: "sumario" }, q, resumo("pt-BR", "Este relato descreve o estágio.")]);
    expect(elementosDaAbertura(doc, abnt).map((e) => e.tipo)).toEqual(["capa", "sumario", "resumo"]);
    const codigo = documentoParaTypstComLista(doc, abnt);
    expect(codigo.indexOf("outline(")).toBeGreaterThan(-1);
    expect(codigo.indexOf("outline(")).toBeLessThan(codigo.indexOf("Este relato descreve"));
  });

  it("sem a quebra entre dois resumos, os dois dividem a página; com ela, cada um na sua", () => {
    const pt = resumo("pt-BR", "Este relato descreve o estágio.");
    const en = resumo("en", "This report describes the internship.");
    expect(paginas(documento([pt, q, en]))).toBe(paginas(documento([pt, en])) + 1);
  });

  it("sem a quebra depois da dedicatória ou da epígrafe, a página nova sai assim mesmo (a quebra é fixa)", () => {
    const comTodas = paginas(documento([dedicatoria, q, agradecimentos, q, epigrafe, q, resumo("pt-BR", "Este relato descreve o estágio.")]));
    // A dedicatória, os agradecimentos, a epígrafe, o resumo e o texto: cinco páginas.
    expect(comTodas).toBe(5);
    expect(paginas(documento([dedicatoria, agradecimentos, epigrafe, resumo("pt-BR", "Este relato descreve o estágio.")]))).toBe(comTodas);
  });
});
